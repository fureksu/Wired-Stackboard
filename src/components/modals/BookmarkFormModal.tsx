import { useEffect, useState } from 'react'
import { listContainers, PRIVATE_WINDOW, type Container } from '../../lib/containers'
import { Modal, PrimaryButton, SecondaryButton, TextInput, Label } from './Modal'
import { createBookmark, updateBookmark } from '../../lib/bookmarks'
import { useStackableStore } from '../../store/useStackableStore'

interface Props {
  mode: 'add' | 'edit'
  stackId: string
  bookmarkId?: string
  initialTitle?: string
  initialUrl?: string
  initialFaviconUrl?: string
  initialContainerId?: string
  initialOpenInNewTab?: boolean
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function normalizeUrl(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^chrome:\/\//i.test(trimmed)) return trimmed
  if (/^file:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function BookmarkFormModal({
  mode,
  stackId,
  bookmarkId,
  initialTitle = '',
  initialUrl = '',
  initialFaviconUrl = '',
  initialOpenInNewTab = false,
  initialContainerId = '',
}: Props) {
  const close = useStackableStore((s) => s.closeModal)
  const refresh = useStackableStore((s) => s.refresh)
  const reportError = useStackableStore((s) => s.reportError)
  const inHiddenSpace = useStackableStore((s) => !!s.tree?.spaces.some((space) => space.hidden && space.stacks.some((stack) => stack.id === stackId)))

  const [title, setTitle] = useState(initialTitle)
  const [url, setUrl] = useState(initialUrl)
  const [faviconUrl, setFaviconUrl] = useState(initialFaviconUrl)
  const [iconError, setIconError] = useState('')
  const [openInNewTab, setOpenInNewTab] = useState(initialOpenInNewTab)
  const [submitting, setSubmitting] = useState(false)
  const [containerId, setContainerId] = useState(initialContainerId)
  const [containers, setContainers] = useState<Container[] | null>(null)
  useEffect(() => { let live = true; if (mode === 'edit' || inHiddenSpace) listContainers().then((value) => { if (live) setContainers(value) }).catch(() => {}); return () => { live = false } }, [mode, inHiddenSpace])

  const onUrlBlur = () => {
    if (!title.trim() && url.trim()) {
      setTitle(hostnameOf(normalizeUrl(url)))
    }
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const u = normalizeUrl(url)
    if (!u) return
    const t = title.trim() || hostnameOf(u)
    let icon = ''
    if (faviconUrl.trim()) {
      try {
        const parsed = new URL(faviconUrl.trim(), u)
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported URL')
        icon = parsed.href
      } catch {
        setIconError('Enter an HTTP or HTTPS image URL.')
        return
      }
    }
    setSubmitting(true)
    try {
      if (mode === 'add') {
        await createBookmark(stackId, t, u, icon, containerId)
      } else if (bookmarkId) {
        await updateBookmark(bookmarkId, t, u, openInNewTab, containerId, icon)
      }
      await refresh()
      close()
    } catch (err) {
      reportError(mode === 'add' ? 'add the bookmark' : 'save the bookmark', err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={mode === 'add' ? 'New bookmark' : 'Edit bookmark'}
      onClose={close}
      footer={
        <>
          <SecondaryButton onClick={close}>Cancel</SecondaryButton>
          <PrimaryButton onClick={onSubmit} disabled={!url.trim() || submitting}>
            {mode === 'add' ? 'Add' : 'Save'}
          </PrimaryButton>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <div>
          <Label>URL</Label>
          <TextInput
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={onUrlBlur}
            placeholder="https://example.com"
          />
        </div>
        <div>
          <Label>Title</Label>
          <TextInput
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Auto from hostname if blank"
          />
        </div>
        <div>
          <label htmlFor="bookmark-favicon" className="mb-1 block text-sm text-fg">Custom icon URL <span className="text-muted">(optional)</span></label>
          <TextInput id="bookmark-favicon" value={faviconUrl} onChange={(e) => { setFaviconUrl(e.target.value); setIconError('') }} placeholder="https://example.com/favicon.ico" />
          <p className="mt-1 text-xs text-muted">Leave blank to use the automatic icon. A relative image path is resolved against the bookmark URL.</p>
          {iconError && <p role="alert" className="mt-1 text-xs text-danger">{iconError}</p>}
        </div>
        {(mode === 'edit' || inHiddenSpace) && (
          <div>
            <label htmlFor="bookmark-container" className="mb-1 block text-sm text-fg">Firefox container</label>
            <select id="bookmark-container" value={containerId} onChange={(e) => setContainerId(e.target.value)} className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-fg">
              <option value="">No specific container</option>
              {(inHiddenSpace || containerId === PRIVATE_WINDOW) && <option value={PRIVATE_WINDOW}>Private</option>}
              {containerId && containerId !== PRIVATE_WINDOW && !containers?.some((c) => c.id === containerId) && <option value={containerId}>Saved container (unavailable)</option>}
              {containers?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {containerId === PRIVATE_WINDOW && <p className="mt-1 text-xs text-muted">Opens in a private window. Requires companion version 1.1 and permission to run in private windows.</p>}
            {containers === null && <p className="mt-1 text-xs text-muted">Install the Firefox container companion to choose containers.</p>}
            {containers && containers.length === 0 && <p className="mt-1 text-xs text-muted">No Firefox containers found.</p>}
          </div>
        )}
        {mode === 'edit' && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-fg">
            <input type="checkbox" checked={openInNewTab} onChange={(e) => setOpenInNewTab(e.target.checked)} />
            Always open in new tab
          </label>
        )}
      </form>
    </Modal>
  )
}

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { MoreVertical, Pencil, Trash2 } from 'lucide-react'
import type { Bookmark } from '../lib/types'
import { parseBookmarkTitle } from '../lib/icon'
import { displayTitle, splitTitle } from '../lib/title'
import { findOpenTab } from '../lib/openTabs'
import { openHere } from '../lib/tabs'
import { glow } from '../lib/motion'
import { useStackableStore } from '../store/useStackableStore'
import { BookmarkIcon } from './BookmarkIcon'
import { openInContainer, PRIVATE_WINDOW } from '../lib/containers'
import { ContainerBadge, containerColor, useContainer } from './ContainerBadge'
import { useDisplayMode } from '../store/useDisplayMode'

const DAY = 24 * 60 * 60 * 1000

interface Props {
  bookmark: Bookmark
  /** Off in search results, where the card is only a launcher. */
  sortable?: boolean
  /** Marks the search result that Enter opens. */
  top?: boolean
  tile?: boolean
}

export function BookmarkCard({ bookmark, sortable = true, top = false, tile = false }: Props) {
  const container = useContainer(bookmark.containerId)
  const frameColor = containerColor(container)
  const tileSize = useDisplayMode((s) => s.size)
  const openModal = useStackableStore((s) => s.openModal)
  const removeWithUndo = useStackableStore((s) => s.removeWithUndo)
  const isOpen = useStackableStore((s) => findOpenTab(s.openTabs, bookmark.url) !== null)
  const flashSeq = useStackableStore((s) => (s.flash?.id === bookmark.id ? s.flash.seq : 0))
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 })
  const menuButtonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = () => setMenuOpen(false)
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !menuButtonRef.current?.contains(target)) close()
    }
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [menuOpen])

  const toggleMenu = () => {
    if (!menuOpen && menuButtonRef.current) {
      const rect = menuButtonRef.current.getBoundingClientRect()
      const width = 128, height = 70, margin = 8
      const left = Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin))
      const top = rect.bottom + height + margin <= window.innerHeight
        ? rect.bottom + 4 : Math.max(margin, rect.top - height - 4)
      setMenuPosition({ left, top })
    }
    setMenuOpen((open) => !open)
  }
  const nodeRef = useRef<HTMLDivElement | null>(null)

  // `attributes` (role="button", tabIndex=0) are deliberately not spread: the <a> below is
  // the focusable element, and only the pointer sensor drives dragging.
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `bm:${bookmark.id}`,
    data: { type: 'bookmark', bookmark },
    disabled: !sortable,
  })

  const { emoji, text } = parseBookmarkTitle(bookmark.title)
  const shown = displayTitle(text, bookmark.url)
  const [head, tail] = splitTitle(shown)
  const age = bookmark.dateAdded ? Date.now() - bookmark.dateAdded : Infinity
  const isNew = age < DAY && !bookmark.batch

  // Glow after a drop or an undo.
  useEffect(() => {
    if (flashSeq) glow(nodeRef.current, 120)
  }, [flashSeq])

  // Already open somewhere: a plain click switches to that tab. Modified clicks mean
  // "open another copy", so the browser keeps them.
  const onLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (bookmark.containerId && e.button === 0 && (bookmark.containerId === PRIVATE_WINDOW || (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey))) {
      e.preventDefault()
      void openInContainer(bookmark.url, bookmark.containerId).catch((err) => useStackableStore.getState().reportError('open in the selected container', err))
      return
    }
    if (bookmark.openInNewTab || !isOpen || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    void openHere(bookmark.url, useStackableStore.getState().openTabs)
  }

  const onEdit = () => {
    setMenuOpen(false)
    openModal({
      kind: 'bookmark-edit',
      id: bookmark.id,
      title: bookmark.title,
      url: bookmark.url,
      stackId: bookmark.parentStackId,
      openInNewTab: bookmark.openInNewTab,
      containerId: bookmark.containerId,
      faviconUrl: bookmark.faviconUrl,
    })
  }

  const onDelete = () => {
    setMenuOpen(false)
    void removeWithUndo('bookmark', bookmark.id, shown)
  }

  const tooltip = [
    bookmark.title,
    bookmark.url,
    isOpen && !bookmark.openInNewTab ? 'Already open in a tab. Click to switch to it.' : null,
    isNew ? 'Added in the last day.' : null,
  ]
    .filter(Boolean)
    .join('\n')

  const grab = sortable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'

  return (
    <div
      ref={(el) => {
        nodeRef.current = el
        setNodeRef(el)
      }}
      style={{ transform: CSS.Translate.toString(transform), transition, ...(tile ? { width: tileSize } : {}), ...(!tile && frameColor && !isDragging ? { borderColor: frameColor } : {}) }}
      {...(sortable ? listeners : {})}
      data-drop-slot={isDragging ? '' : undefined}
      className={`group/card relative rounded-lg border text-sm text-fg compact:text-[13px] ${tile ? 'shrink-0 text-center' : ''} ${grab} ${
        isDragging
          ? 'border-dashed border-accent-line bg-accent-soft/50' // the slot the card will drop into
          : `bg-card hover:border-line hover:bg-hover wallpaper:bg-card/70 wallpaper:hover:bg-hover/90 ${top ? 'border-accent-line' : 'border-transparent'}`
      }`}
    >
      {/* A real link, so the browser owns every open gesture: click (this tab), Ctrl/Cmd+click
          (background tab), Ctrl+Shift+click, middle-click, Shift+click (new window), the
          right-click link menu, Enter from the keyboard. draggable={false} keeps the native
          link drag from competing with dnd-kit. The kebab sits outside the link so opening
          the menu never navigates. */}
      <a
        href={bookmark.url}
        target={bookmark.openInNewTab ? '_blank' : '_top'}
        rel={bookmark.openInNewTab ? 'noopener noreferrer' : undefined}
        draggable={false}
        title={tooltip}
        onClick={onLinkClick}
        onAuxClick={bookmark.containerId === PRIVATE_WINDOW ? (event) => { if (event.button === 1) { event.preventDefault(); void openInContainer(bookmark.url, PRIVATE_WINDOW).catch((err) => useStackableStore.getState().reportError('open a private window', err)) } } : undefined}
        onContextMenu={bookmark.containerId === PRIVATE_WINDOW ? (event) => event.preventDefault() : undefined}
        className={`${tile ? 'flex flex-col items-center gap-1.5 rounded-lg px-2 py-2' : 'flex items-center gap-2 rounded-lg py-2 pl-2.5 pr-9.5'} ${grab} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus compact:py-1 ${
          isDragging ? 'invisible' : ''
        }`}
      >
        <span className={tile ? "relative flex shrink-0 items-center justify-center rounded-lg bg-well" : "relative shrink-0"} style={tile ? { width: tileSize * 7 / 12, height: tileSize * 7 / 12, ...(frameColor && !isDragging ? { outline: `2px solid ${frameColor}`, outlineOffset: '-2px' } : {}) } : undefined}>
          <BookmarkIcon emoji={emoji} title={shown} url={bookmark.url} customUrl={bookmark.faviconUrl} size={tile ? Math.round(tileSize / 3) : 16} />
          {isOpen && (
            <span
              aria-hidden
              className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-accent ring-2 ring-card"
            />
          )}
        </span>
        {/* Middle truncation: the start gets the ellipsis, the last word or two stay. */}
        <span className={tile ? "flex w-full min-w-0 justify-center text-xs" : "flex min-w-0"}>
          {container && <ContainerBadge container={container} />}
          <span className="truncate">{head}</span>
          {tail && <span className="shrink-0 whitespace-pre">{tail}</span>}
        </span>
        {isOpen && <span className="sr-only"> (open in a tab)</span>}
      </a>
      {top && !isDragging && (
        <kbd
          aria-hidden
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-sunken px-1 font-sans text-[10px] leading-4 text-faint group-hover/card:opacity-0"
        >
          ↵
        </kbd>
      )}
      <button
        ref={menuButtonRef}
        onClick={toggleMenu}
        className={`absolute ${tile ? 'right-1 top-1' : 'right-2.5 top-1/2 -translate-y-1/2'} rounded p-0.5 text-faint opacity-0 hover:bg-selected hover:text-fg focus-visible:opacity-100 group-hover/card:opacity-100 ${
          isDragging ? 'invisible' : ''
        }`}
        aria-label="Bookmark options"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {menuOpen && createPortal(
        <div
          ref={menuRef}
          style={menuPosition}
          className="fixed z-[100] w-32 overflow-hidden rounded-md border border-line bg-raised shadow-md"
          onMouseLeave={() => setMenuOpen(false)}
        >
          <button
            onClick={onEdit}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-fg hover:bg-hover"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            onClick={onDelete}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-danger hover:bg-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>, document.body
      )}
    </div>
  )
}

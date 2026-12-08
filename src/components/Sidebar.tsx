import { useEffect, useRef, useState } from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Settings as SettingsIcon,
  GripVertical,
  Columns3,
  Grid3X3,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import type { Space } from '../lib/types'
import { useStackableStore } from '../store/useStackableStore'
import { glow } from '../lib/motion'
import { topHit } from '../lib/search'
import { openInContainer } from '../lib/containers'
import { openHere, openInNewTab } from '../lib/tabs'
import { ensureHiddenSpace } from '../lib/bookmarks'
import { spaceIndexForKey, typingInField } from '../lib/shortcuts'
import { useDisplayMode } from '../store/useDisplayMode'

interface SortableSpaceProps {
  space: Space
  active: boolean
  onClick: () => void
}

function SortableSpaceRow({ space, active, onClick }: SortableSpaceProps) {
  const openModal = useStackableStore((s) => s.openModal)
  // A stack dropped onto this row glows it, so the move has somewhere visible to go.
  const flashSeq = useStackableStore((s) => (s.flash?.id === space.id ? s.flash.seq : 0))
  const [menuOpen, setMenuOpen] = useState(false)
  const rowRef = useRef<HTMLDivElement | null>(null)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
    active: dragActive,
  } = useSortable({
    id: `sp:${space.id}`,
    data: { type: 'space', space },
  })

  useEffect(() => {
    if (flashSeq) glow(rowRef.current, 80)
  }, [flashSeq])

  // A stack is being dragged over this space row — show it as a drop target.
  const stackIncoming = isOver && String(dragActive?.id ?? '').startsWith('st:')

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  const openEditEmoji = (e: React.MouseEvent) => {
    e.stopPropagation()
    openModal({
      kind: 'space-edit',
      id: space.id,
      name: space.name,
      emoji: space.emoji,
      focusField: 'emoji',
    })
  }

  const openEditName = (e: React.MouseEvent) => {
    e.stopPropagation()
    openModal({
      kind: 'space-edit',
      id: space.id,
      name: space.name,
      emoji: space.emoji,
      focusField: 'name',
    })
  }

  const openEdit = () => {
    setMenuOpen(false)
    openModal({
      kind: 'space-edit',
      id: space.id,
      name: space.name,
      emoji: space.emoji,
    })
  }

  const openDelete = () => {
    setMenuOpen(false)
    openModal({
      kind: 'confirm-delete',
      targetKind: 'space',
      id: space.id,
      name: space.name,
      childCount: space.stacks.length,
    })
  }

  return (
    <div
      ref={(el) => {
        rowRef.current = el
        setNodeRef(el)
      }}
      style={style}
      className={`group flex items-center rounded-md transition-colors ${
        stackIncoming ? 'bg-accent-soft ring-2 ring-accent-line' : ''
      } ${isDragging ? 'opacity-30' : ''}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab text-ghost opacity-0 group-hover:opacity-100 hover:text-muted active:cursor-grabbing"
        aria-label="Drag space"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onClick}
        className={`flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm compact:py-1 ${
          active
            ? 'bg-selected text-strong font-medium'
            : 'text-soft hover:bg-hover hover:text-strong'
        }`}
      >
        <span
          onDoubleClick={openEditEmoji}
          className="text-base leading-none cursor-pointer select-none"
          title="Double-click to change icon"
        >
          {space.emoji}
        </span>
        <span
          onDoubleClick={openEditName}
          className="truncate cursor-text select-none"
          title="Double-click to rename"
        >
          {space.name || 'Untitled'}
        </span>
      </button>
      <div className="relative">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
          className="rounded p-0.5 text-faint opacity-0 group-hover:opacity-100 hover:bg-hover hover:text-fg"
          aria-label="Space options"
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 top-6 z-30 w-32 overflow-hidden rounded-md border border-line bg-raised shadow-md"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button
              onClick={openEdit}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-fg hover:bg-hover"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              onClick={openDelete}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-danger hover:bg-danger-soft"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export function Sidebar() {
  const tree = useStackableStore((s) => s.tree)
  const selectedId = useStackableStore((s) => s.selectedSpaceId)
  const selectSpace = useStackableStore((s) => s.selectSpace)
  const search = useStackableStore((s) => s.search)
  const setSearch = useStackableStore((s) => s.setSearch)
  const openModal = useStackableStore((s) => s.openModal)
  const collapsed = useStackableStore((s) => s.sidebarCollapsed)
  const toggle = useStackableStore((s) => s.toggleSidebar)
  const displayMode = useDisplayMode((s) => s.mode)
  const toggleDisplay = useDisplayMode((s) => s.toggle)
  const tileSize = useDisplayMode((s) => s.size)
  const setTileSize = useDisplayMode((s) => s.setSize)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const [focusSearch, setFocusSearch] = useState(false)

  const spaces = tree?.spaces.filter((space) => !space.hidden) ?? []
  // "/" from anywhere on the page jumps to search (expanding the sidebar if needed); 1-9 jump
  // to that space (0.5.0). Neither fires while typing in a field or with a dialog open.
  useEffect(() => {
    let pendingSix: ReturnType<typeof setTimeout> | undefined
    let openingHidden = false
    const selectIndex = (index: number) => {
      const state = useStackableStore.getState()
      if (typingInField() || state.modal.kind !== 'none') return
      const target = state.tree?.spaces.filter((space) => !space.hidden)[index]
      if (!target) return
      state.setSearch('')
      state.selectSpace(target.id)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typingInField() || useStackableStore.getState().modal.kind !== 'none') {
        clearTimeout(pendingSix)
        pendingSix = undefined
        return
      }
      if (pendingSix) {
        clearTimeout(pendingSix)
        pendingSix = undefined
        if (e.key === '9') {
          e.preventDefault()
          if (openingHidden || !useStackableStore.getState().tree) return
          openingHidden = true
          void (async () => {
            try {
              const id = await ensureHiddenSpace()
              const state = useStackableStore.getState()
              await state.refresh()
              state.setSearch('')
              state.selectSpace(id)
            } catch (error) {
              useStackableStore.getState().reportError('open the hidden space', error)
            } finally { openingHidden = false }
          })()
          return
        }
        selectIndex(5)
      }
      if (e.key === '/') {
        e.preventDefault()
        if (collapsed) toggle()
        setFocusSearch(true)
        return
      }
      const index = spaceIndexForKey(e.key)
      if (index === null) return
      e.preventDefault()
      if (e.key === '6') {
        pendingSix = setTimeout(() => { pendingSix = undefined; selectIndex(5) }, 800)
      } else selectIndex(index)
    }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(pendingSix); window.removeEventListener('keydown', onKey) }
  }, [collapsed, toggle])

  useEffect(() => {
    if (!focusSearch || !searchRef.current) return
    searchRef.current.focus()
    setFocusSearch(false)
  })

  const goToSpace = (id: string) => {
    setSearch('')
    selectSpace(id)
  }

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setSearch('')
      e.currentTarget.blur()
      return
    }
    if (e.key !== 'Enter') return
    const hit = topHit(tree, search)
    if (!hit) return
    e.preventDefault()
    if (hit.containerId && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      void openInContainer(hit.url, hit.containerId).catch((err) => useStackableStore.getState().reportError('open in the selected container', err))
      return
    }
    if (hit.openInNewTab || e.ctrlKey || e.metaKey) void openInNewTab(hit.url, hit.openInNewTab || e.shiftKey)
    else void openHere(hit.url, useStackableStore.getState().openTabs)
  }

  const collapsedView = (
      <aside className="flex h-full w-12 shrink-0 flex-col items-center gap-3 border-r border-line bg-panel py-3 wallpaper:bg-panel/80 wallpaper:backdrop-blur-xl">
        <button
          onClick={toggle}
          className="rounded p-1 text-faint hover:bg-hover hover:text-fg"
          aria-label="Expand sidebar"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <div className="mt-2 flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {spaces.map((s, i) => (
            <button
              key={s.id}
              onClick={() => goToSpace(s.id)}
              title={i < 9 ? `${s.name} (${i + 1})` : s.name}
              className={`flex h-8 w-8 items-center justify-center rounded-md text-base ${
                s.id === selectedId ? 'bg-selected' : 'hover:bg-hover'
              }`}
            >
              {s.emoji}
            </button>
          ))}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={displayMode === 'list'}
          aria-label="Icon grid view"
          title={displayMode === 'list' ? 'Switch to board view' : 'Switch to icon grid view'}
          onClick={toggleDisplay}
          className="mt-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-card text-soft hover:bg-hover hover:text-strong"
        >
          {displayMode === 'list' ? <Columns3 className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
        </button>
      </aside>
  )

  return (
    <div className={`sidebar-transition shrink-0 overflow-hidden ${collapsed ? "w-12" : "w-[240px]"}`}>
    {collapsed ? collapsedView : <aside className="flex h-full w-[240px] shrink-0 flex-col border-r border-line bg-panel wallpaper:bg-panel/80 wallpaper:backdrop-blur-xl">
      <div className="relative flex items-center justify-end px-3 py-3">
        <span className="wired-logo text-strong pointer-events-none absolute left-1/2 -translate-x-1/2">Wired</span>
        <button
          onClick={toggle}
          className="rounded p-1 text-faint hover:bg-hover hover:text-fg"
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-1 flex items-center justify-between px-3 pb-1">
        <span
          className="text-xs font-semibold uppercase tracking-wide text-muted"
          title="Press 1-9 to jump to a space"
        >
          Spaces
        </span>
        <button
          onClick={() => openModal({ kind: 'space-add' })}
          className="rounded p-0.5 text-faint hover:bg-hover hover:text-fg"
          aria-label="Add space"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3">
        <SortableContext
          items={spaces.map((s) => `sp:${s.id}`)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-0.5">
            {spaces.map((s) => (
              <div key={s.id}>
                <SortableSpaceRow
                  space={s}
                  active={s.id === selectedId && !search.trim()}
                  onClick={() => goToSpace(s.id)}
                />
              </div>
            ))}
            {spaces.length === 0 && (
              <button
                onClick={() => openModal({ kind: 'space-add' })}
                className="rounded-md border border-dashed border-line-strong px-2 py-3 text-xs text-muted hover:border-accent-line hover:bg-accent-soft hover:text-accent-text"
              >
                + Create your first space
              </button>
            )}
          </div>
        </SortableContext>
      </div>
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            ref={searchRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={onSearchKey}
            placeholder="Search all spaces"
            aria-label="Search all spaces"
            className="peer w-full rounded-md border border-line bg-sunken py-1.5 pl-7 pr-7 text-sm text-fg placeholder:text-faint focus:border-focus focus:bg-card focus:outline-none"
          />
          {search ? (
            <button
              onClick={() => {
                setSearch('')
                searchRef.current?.focus()
              }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:bg-selected hover:text-fg"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-line bg-card px-1 font-sans text-[10px] leading-4 text-faint peer-focus:hidden">
              /
            </kbd>
          )}
        </div>
      </div>

      <div className="px-3 pb-3">
        <label htmlFor="tile-size" className="mb-1 flex justify-between text-xs text-muted">
          <span>Tile and row size</span><span>{Math.round(tileSize / 96 * 100)}%</span>
        </label>
        <input id="tile-size" type="range" min="48" max="128" step="4" value={tileSize}
          onChange={(event) => setTileSize(Number(event.target.value))}
          disabled={displayMode !== 'list'}
          title={displayMode === 'list' ? 'Adjust icon tile size' : 'Switch to icon grid view to adjust tile size'}
          className="w-full accent-current text-accent-text disabled:opacity-40" />
      </div>
      <div className="flex items-center gap-1 px-3 pb-2">
        <button
          onClick={() => openModal({ kind: 'settings' })}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-soft hover:bg-hover hover:text-strong compact:py-1"
        >
          <SettingsIcon className="h-3.5 w-3.5" />
          Settings
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={displayMode === 'list'}
          aria-label="Icon grid view"
          title={displayMode === 'list' ? 'Switch to board view' : 'Switch to icon grid view'}
          onClick={toggleDisplay}
          className="flex items-center gap-1 rounded-md border border-line bg-card px-2 py-1.5 text-soft hover:bg-hover hover:text-strong"
        >
          <Columns3 className={`h-3.5 w-3.5 ${displayMode === 'board' ? 'text-accent-text' : ''}`} />
          <Grid3X3 className={`h-3.5 w-3.5 ${displayMode === 'list' ? 'text-accent-text' : ''}`} />
        </button>
      </div>

    </aside>}
    </div>
  )
}

/** @jsxRuntime automatic */
/**
 * A grid of cells to pick from: a symbol table's characters, a shape gallery's icons, a table
 * style's or a layout's thumbnail. One tab stop, arrow keys between cells, a selected cell,
 * tooltips, a right-click hook and an optional corner action (delete a style of one's own).
 */
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref, type DragEvent as ReactDragEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { XIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { LayerPortal } from './layers'
import type { IconComponent } from './icon'
import { ICON_STROKE, type TooltipMode } from './ui'

export type GalleryItem = {
  key: string
  /** Its accessible name, and its tooltip unless `title` says otherwise. */
  label: string
  /** A character drawn in the cell (`kui-gallery-glyph`): a symbol, a special character. */
  glyph?: string
  /** An icon drawn in the cell. */
  icon?: IconComponent
  /** Anything drawn in the cell (a thumbnail, a preview); wins over `glyph` and `icon`. */
  preview?: ReactNode
  /** The cell's tooltip; `label` by default, `null` for none. */
  title?: string | null
  disabled?: boolean
  /** Shows the corner action (`onRemove`, `kui-gallery-remove`): a style of the kit's own that may be deleted. */
  removable?: boolean
  /** A small mark in the cell's other corner (`kui-gallery-mark`): the default style's star. */
  mark?: ReactNode
  /** The cell's inline style (a font for its glyph). */
  style?: CSSProperties
  className?: string
  testId?: string
  /** The corner action's test id; `${testId}-remove` by default. */
  removeTestId?: string
  /** `data-kit-ui-id` on the cell. */
  uiId?: string
  /** `data-*` attributes on the cell, named without the prefix: `{ symbol: '§' }` is `data-symbol="§"`. */
  data?: Record<string, string | number | boolean | undefined>
  /**
   * With the gallery's `cell="card"`: content under the preview (`div.kui-gallery-body`): a title
   * and a description. Buttons in it are their own (a press on one does not pick the cell).
   */
  body?: ReactNode
  /**
   * With `cell="card"`: buttons over the cell's preview, shown while the cell is hovered or holds
   * the focus (`div.kui-gallery-actions`): Preview, Use. Their presses and keys are their own.
   */
  actions?: ReactNode
  /**
   * With `cell="card"`: the preview is a pressable picture filling the card's preview box
   * (`button.kui-gallery-cover`): a record's cover photo that opens the attachment, not the
   * record. Its press is its own (the card is not picked); `content` is the picture (an `img`, a
   * canvas), `label` its accessible name and tooltip.
   */
  cover?: { content: ReactNode; label: string; onPress: (event: ReactMouseEvent<HTMLButtonElement>) => void; testId?: string }
  /** Whether the cell can be dragged (`pointerDrag`, `onDragStart`); true by default. */
  draggable?: boolean
  /**
   * With the gallery's `flow`: this cell's own width (px or a CSS length), its height still the
   * gallery's; `cellSize`'s width by default. A clip's thumbnail at its picture's shape.
   */
  width?: Length
}

/** A CSS length: a number is px. */
type Length = number | string

/**
 * Where cells dragged in a gallery would land: before or after the cell `key` (`null`: after the
 * last), or `inside` it (a `resolveDrop` that answers it: a page dropped onto a spread, a clip onto
 * a bin; `data-drop="inside"` draws a ring round the cell).
 */
export type GalleryDropTarget = { key: string | null; position: 'before' | 'after' | 'inside' }

/** A pointer drag's move (`GalleryPointerDragOptions.onMove`): where the pointer is, in the gallery or outside it. */
export type GalleryDragMove = GalleryPointerDrag & {
  x: number
  y: number
  /** The element under the pointer (the drag's preview not counted). */
  element: Element | null
  /** Where it would land in the gallery now; `null` outside it or where it cannot. */
  target: GalleryDropTarget | null
}

/** Cells as targets of the platform's drag and drop (files, items from another panel): `GalleryProps.cellDrop`. */
export type GalleryCellDrop = {
  /** Whether what is dragged (`event.dataTransfer.types`) may be dropped on the cell `key`; set `dropEffect` here. */
  canDrop: (key: string, event: ReactDragEvent<HTMLElement>) => boolean
  /** Dropped on the cell `key`. */
  onDrop: (key: string, event: ReactDragEvent<HTMLElement>) => void
  /** The drag left the cell (or ended) without a drop. */
  onLeave?: (key: string) => void
  /** `false`: the cell under the drag gets `data-drop="inside"` but Tessera draws no ring (the kit draws its own). True by default. */
  mark?: boolean
}

/** What a `Gallery`'s `handle` can do. */
export type GalleryHandle = {
  /** Scrolls the cell `key` into view (in a `virtual` gallery, also one not drawn yet). */
  scrollTo: (key: string) => void
  /** Gives the keyboard to the cell `key`, or to the gallery's tab stop. */
  focus: (key?: string) => void
}

/** A pointer drag of cells (`pointerDrag`): the cells it carries, the cell it started from, and the pointer event now. */
export type GalleryPointerDrag = {
  /** The cells moving: by default the selected cells when the pressed one is selected, else it alone. */
  keys: string[]
  /** The cell the press was on. */
  from: string
  /** The pointer event now (at a drop, the release: `altKey` for a copy). */
  event: PointerEvent
}

/** How a pointer drag of cells ended (`GalleryPointerDragOptions.onEnd`). */
export type GalleryDragEnd = {
  /** The cells it carried, and the cell it started from. */
  keys: string[]
  from: string
  /** Where the pointer was let go of, in the window. */
  x: number
  y: number
  /** The element under the pointer at the release (the drag's preview not counted); `null` when cancelled. */
  element: Element | null
  /** Escape, a cancelled pointer, or the window losing the focus. */
  cancelled: boolean
}

/** Dragging cells with the pointer to places the kit decides (a document's pages, a strip of thumbnails). */
export type GalleryPointerDragOptions = {
  /** What a drag from `key` carries; by default the selected cells when `key` is one of them, else `key`. */
  keys?: (key: string) => readonly string[]
  /**
   * Where the pointer is aiming, from the cell under it and how far across it (0–1, along the
   * row): by default before the cell in its first half and after it in the other; `null` for no
   * drop there. Past the last cell: `{ key: null, position: 'after' }`.
   */
  resolveDrop?: (over: { key: string | null; fraction: number; vertical: number }, drag: GalleryPointerDrag) => GalleryDropTarget | null
  /** Whether the cells may land at `target`. A target on a moving cell is never one. */
  canDrop?: (target: GalleryDropTarget, drag: GalleryPointerDrag) => boolean
  /** The cells let go at `target`; called before `onEnd`, so the kit's drag state is still there. */
  onDrop: (target: GalleryDropTarget, drag: GalleryPointerDrag) => void
  /** The press became a drag (past `threshold`). */
  onStart?: (drag: GalleryPointerDrag) => void
  /**
   * Each move of the drag, in the gallery or outside it: where the pointer is, the element under
   * it and where the cells would land, so a kit previews a drop on its canvas as the pointer goes.
   */
  onMove?: (move: GalleryDragMove) => void
  /**
   * The drag ended: `dropped` false when let go where nothing takes it, cancelled by Escape, or the
   * window lost the focus. `end` says where: the pointer's place and the element under it at the
   * release (`null` when cancelled), so a kit can take a cell let go outside the gallery (on its
   * canvas) itself. Called last, after `onDrop` (a kit clears its drag state here).
   */
  onEnd?: (dropped: boolean, end: GalleryDragEnd) => void
  /** How far the pointer moves before a press is a drag, px; 4 by default. */
  threshold?: number
  /** A floating copy under the pointer while dragging (`div.kui-gallery-drag-preview`): the cells moving. */
  preview?: (drag: GalleryPointerDrag) => ReactNode
  /** Held near the edges of the box that scrolls (the gallery, or the nearest one around it) it scrolls; true by default. */
  autoScroll?: boolean
  /** How long the pointer is held at an edge before it scrolls, ms (0 by default): a quick drop on an edge cell does not scroll. */
  scrollDelay?: number
  /**
   * The other cells move aside while dragging, showing where the cells would land (a slide
   * sorter): the moving cells stand in their new place (`data-dragging`), and no drop mark is drawn
   * (`data-drop` is still set on the target cell).
   */
  live?: boolean
}

/** What a cell is to assistive technology: a list's option (default), a menu's item, or a toggle button. */
export type GalleryCellRole = 'option' | 'menuitem' | 'button'

export type GalleryProps = {
  items: readonly GalleryItem[]
  /** The grid's accessible name. */
  label: string
  /**
   * The selected cell's key (`aria-selected`, `aria-pressed` or `aria-checked`, and `data-selected`);
   * several keys for a multiple selection (the kit picks with Shift and Ctrl/Cmd from `onPick`'s
   * event; a list's `aria-multiselectable`).
   */
  selected?: string | null | readonly string[]
  /** A click on a cell, or Enter or Space on it. */
  onPick?: (key: string, event: ReactMouseEvent | ReactKeyboardEvent) => void
  /** A double-click on a cell (insert the symbol, apply and close). */
  onActivate?: (key: string, event: ReactMouseEvent) => void
  /** A right-click on a cell, or the Context Menu key or Shift+F10 on it; the browser's menu does not open. */
  onContextMenu?: (key: string, event: ReactMouseEvent | ReactKeyboardEvent) => void
  /** The corner action of a `removable` cell, or Delete on it. */
  onRemove?: (key: string) => void
  /** The corner action's accessible name; "Remove {label}" by default. */
  removeLabel?: (item: GalleryItem) => string
  /** The pointer or the keys came onto a cell (`null`: off the grid): a live preview. */
  onHover?: (key: string | null) => void
  /** Columns; without it the grid fills its width with cells and counts the columns it drew. */
  columns?: number
  /**
   * A cell's size: a number for a square (px), or a width and height (a thumbnail); px or any CSS
   * length (`'4.5rem'`, `'calc(50% - 4px)'`). 32 by default.
   */
  cellSize?: Length | { width: Length; height: Length }
  /**
   * The cells stretch to fill each row: as many columns as fit at `cellSize`'s width at least (or
   * `columns` of them), sharing the room left over, so a narrow pane has no gap at its end.
   */
  fill?: boolean
  /** The space between cells, px or any CSS length (2 by default). */
  gap?: Length
  /**
   * Galleries given the same group (shape groups under their headings) are one grid for the arrow
   * keys: Down past the last row goes on into the next gallery at the same column, Up past the first
   * into the one before, Right at the end and Left at the start to the next and previous one.
   */
  group?: string
  /**
   * What a cell is: a `button` (the default) holding its preview, or a `card`: a focusable cell
   * (`div.kui-gallery-item[data-card]`) whose content may hold its own buttons, with the item's
   * `body` under its preview and `actions` over it (a template's card with Preview and Use; a
   * record's card).
   */
  cell?: 'button' | 'card'
  /** Cells dragged with the pointer and let go where the kit says (`GalleryPointerDragOptions`). */
  pointerDrag?: GalleryPointerDragOptions
  /**
   * Cells dragged out with the platform's drag and drop (to a timeline, another panel, another
   * window): each usable cell is `draggable`, and its drag starts here, with the cells it carries
   * (the selected ones when it is one of them, else it alone); put the kit's data on
   * `event.dataTransfer`. Not together with `pointerDrag` (which then wins). The moving cells carry
   * `data-dragging` until `onDragEnd`.
   */
  onDragStart?: (key: string, event: ReactDragEvent<HTMLElement>, keys: string[]) => void
  /** A drag from `onDragStart` ended, dropped anywhere or cancelled (`event.dataTransfer.dropEffect` says which). */
  onDragEnd?: (key: string, event: ReactDragEvent<HTMLElement>) => void
  /**
   * Cells in rows that wrap, each as wide as its item's `width` (`cellSize`'s width by default),
   * all as tall as `cellSize`'s height: thumbnails of different shapes. Up and Down go to the
   * nearest cell in the row above or below. `columns` and `fill` do not apply.
   */
  flow?: boolean
  /**
   * Only the rows in view are drawn (and a few around them), so a strip of thousands of thumbnails
   * scrolls as one of tens. The gallery is the box that scrolls: give it a height (`style`,
   * `className`). Needs a `cellSize` and `gap` in px; `columns`, or as many as fit its width. The
   * cells' `aria-posinset` and `aria-setsize` say where they are. Not with `flow`; a `live` drag
   * moves nothing aside in it.
   */
  virtual?: boolean
  cellRole?: GalleryCellRole
  /** `none`: no native tooltips (the kit draws its own from `aria-label`). */
  tooltip?: TooltipMode
  disabled?: boolean
  className?: string
  style?: CSSProperties
  testId?: string
  uiId?: string
  /** `data-*` attributes on the gallery, named without the prefix: `{ view: 'icons' }` is `data-view="icons"`. */
  data?: Record<string, string | number | boolean | undefined>
  /**
   * A press on a cell picks it but leaves the keyboard where it was (the editor's canvas, its
   * timeline), as a panel beside the work does; a right-click does not focus it either. A cell
   * reached with Tab still takes the keys. With platform drags (`onDragStart`), where preventing the
   * press would stop the drag, the keyboard is given back to what had it as the press began. Off by
   * default.
   */
  keepFocus?: boolean
  /**
   * `false`: the cells take no keys (the arrows, Home, End, Enter, Space, Delete, the Context Menu
   * key reach the editor, which moves its own selection). True by default.
   */
  keys?: boolean
  /**
   * A key on a cell, before the gallery's own: `event.preventDefault()` keeps the gallery from
   * acting on it (Delete with no corner action, Ctrl/Cmd+A, Escape: the kit's).
   */
  onKeyDown?: (key: string, event: ReactKeyboardEvent<HTMLElement>) => void
  /** The arrows, Home or End moved the keyboard to the cell `key` (with Shift held, a kit extends its selection). */
  onNavigate?: (key: string, event: ReactKeyboardEvent<HTMLElement>) => void
  /** Each cell a target of the platform's drag and drop (a bin taking clips and files). */
  cellDrop?: GalleryCellDrop
  /** Scrolls to and focuses a cell from the kit (a thumbnail strip following the page shown). */
  handle?: Ref<GalleryHandle>
  /**
   * The cells drawn changed: from index `from` up to (not including) `to` of `items` (all of them
   * unless `virtual`); a kit draws thumbnails for those only.
   */
  onRangeChange?: (from: number, to: number) => void
}

const css = (length: Length) => (typeof length === 'number' ? `${length}px` : length)

/** The galleries of one `group`, for the arrow keys across them. */
type GroupMember = { element: () => HTMLElement | null; enter: (from: 'above' | 'below' | 'start' | 'end', column: number) => boolean }
const groups = new Map<string, Set<GroupMember>>()

/** The other galleries of `group` in the page's order, and where this one is among them. */
function groupOrder(group: string, member: GroupMember): { members: GroupMember[]; at: number } {
  const members = [...(groups.get(group) ?? [])].filter((one) => one.element()?.isConnected)
  members.sort((a, b) => {
    const left = a.element()
    const right = b.element()
    if (!left || !right) return 0
    return left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  })
  return { members, at: members.indexOf(member) }
}

/** A press on one of the cell's own controls (an action, a field) is the control's. */
const ownControl = (target: EventTarget | null, cell: Element) => {
  if (!(target instanceof Element) || target === cell) return false
  const control = target.closest('button, a[href], input, select, textarea, [role="button"]')
  // A card that is itself a button (`cellRole="button"`) is not one of its own controls.
  return control !== null && control !== cell && cell.contains(control)
}

function dataAttributes(data: GalleryItem['data']): Record<string, string> | undefined {
  if (!data) return undefined
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(data)) if (value !== undefined && value !== false) out[`data-${name}`] = value === true ? '' : String(value)
  return out
}

/**
 * A grid of cells, each a character, an icon or a preview, to pick one from: Up, Down, Left and
 * Right move between cells (one tab stop, on the selected cell or the first), Home and End to the
 * ends, Enter or Space picks, Delete removes a `removable` cell, the Context Menu key opens the
 * kit's menu. A cell's corner action (`removable`) is its own button, outside the cell's.
 */
export function Gallery({ items, label, selected, onPick, onActivate, onContextMenu, onRemove, removeLabel, onHover, columns, cellSize = 32, fill, gap = 2, group, cell = 'button', pointerDrag, onDragStart, onDragEnd, flow = false, virtual = false, cellRole = 'option', tooltip = 'title', disabled, className, style, testId, uiId, data, keepFocus = false, keys = true, onKeyDown: kitKeyDown, onNavigate, cellDrop, handle, onRangeChange }: GalleryProps) {
  const t = useStrings()
  const grid = useRef<HTMLDivElement>(null)
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const usable = (item: GalleryItem) => !item.disabled && !disabled
  const chosen: readonly string[] = selected == null ? [] : typeof selected === 'string' ? [selected] : selected
  const chosenSet = new Set(chosen)
  const multiple = Array.isArray(selected)
  const stop = items.find((item) => item.key === focusKey && usable(item))?.key ?? items.find((item) => chosenSet.has(item.key) && usable(item))?.key ?? items.find(usable)?.key
  const size = typeof cellSize === 'object' ? cellSize : { width: cellSize, height: cellSize }
  const iconSize = typeof size.width === 'number' && typeof size.height === 'number' ? Math.max(12, Math.min(24, Math.round(Math.min(size.width, size.height) * 0.55))) : 16
  // `virtual`: the box's scroll and size, and the rows of cells in view.
  const windowed = virtual && !flow && typeof size.width === 'number' && typeof size.height === 'number' && typeof gap === 'number'
  const [view, setView] = useState({ top: 0, height: 0, width: 0 })
  useLayoutEffect(() => {
    const element = grid.current
    if (!windowed || !element) return undefined
    const measure = () => setView((was) => (was.top === element.scrollTop && was.height === element.clientHeight && was.width === element.clientWidth ? was : { top: element.scrollTop, height: element.clientHeight, width: element.clientWidth }))
    measure()
    element.addEventListener('scroll', measure, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(element)
    return () => {
      element.removeEventListener('scroll', measure)
      observer?.disconnect()
    }
  }, [windowed])
  const pitch = windowed ? { x: (size.width as number) + (gap as number), y: (size.height as number) + (gap as number) } : null
  const fitting = pitch && view.width > 0 ? Math.max(1, Math.floor((view.width + (gap as number)) / pitch.x)) : 0
  // Without `columns`, how many the grid drew in its first row (for Up and Down).
  const [measured, setMeasured] = useState(0)
  useLayoutEffect(() => {
    if (columns || flow || windowed || !grid.current) return
    const cells = [...grid.current.querySelectorAll<HTMLElement>(':scope > .kui-gallery-cell')]
    const top = cells[0]?.offsetTop
    const count = cells.filter((cell) => cell.offsetTop === top).length
    if (count !== measured) setMeasured(count)
  })
  const across = columns ?? (windowed ? fitting || 1 : measured || items.length || 1)
  const rowCount = Math.ceil(items.length / across)
  const firstRow = pitch ? Math.max(0, Math.floor(view.top / pitch.y) - 3) : 0
  const lastRow = pitch ? Math.min(rowCount, Math.ceil((view.top + (view.height || 600)) / pitch.y) + 3) : rowCount
  const drawnFrom = windowed ? firstRow * across : 0
  const drawnTo = windowed ? Math.min(items.length, lastRow * across) : items.length
  // The tab stop among the cells drawn: a `virtual` gallery scrolled away from it keeps one in view.
  const drawnItems = windowed ? items.slice(drawnFrom, drawnTo) : items
  const tabStop = !windowed || drawnItems.some((item) => item.key === stop) ? stop : drawnItems.find(usable)?.key
  // `onRangeChange`: the cells drawn, told when they change.
  const range = useRef<string>('')
  const latestRange = useRef(onRangeChange)
  latestRange.current = onRangeChange
  useEffect(() => {
    const now = `${drawnFrom}:${drawnTo}`
    if (range.current === now) return
    range.current = now
    latestRange.current?.(drawnFrom, drawnTo)
  }, [drawnFrom, drawnTo])

  /** A cell to focus once it is drawn (`virtual`: scrolled to first). */
  const pendingFocus = useRef<string | null>(null)
  const focus = (key: string) => {
    setFocusKey(key)
    const cells = grid.current?.querySelectorAll<HTMLElement>('.kui-gallery-item') ?? []
    for (const one of cells)
      if (one.dataset.galleryKey === key) {
        one.focus()
        return
      }
    const at = items.findIndex((item) => item.key === key)
    const element = grid.current
    if (!windowed || !pitch || at < 0 || !element) return
    // Not drawn: scroll its row into view, and focus it once it is.
    const top = Math.floor(at / across) * pitch.y
    if (top < element.scrollTop) element.scrollTop = top
    else if (top + pitch.y > element.scrollTop + element.clientHeight) element.scrollTop = top + pitch.y - element.clientHeight
    pendingFocus.current = key
    setView({ top: element.scrollTop, height: element.clientHeight, width: element.clientWidth })
  }
  useLayoutEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    const found = [...(grid.current?.querySelectorAll<HTMLElement>('.kui-gallery-item') ?? [])].find((one) => one.dataset.galleryKey === key)
    if (!found) return
    pendingFocus.current = null
    if (pendingScrollOnly.current) {
      pendingScrollOnly.current = false
      found.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    } else found.focus()
  })
  /** `handle.scrollTo`: the cell in view, focusing nothing. */
  const pendingScrollOnly = useRef(false)
  const scrollTo = (key: string) => {
    const found = [...(grid.current?.querySelectorAll<HTMLElement>('.kui-gallery-item') ?? [])].find((one) => one.dataset.galleryKey === key)
    if (found) {
      found.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      return
    }
    const at = items.findIndex((item) => item.key === key)
    const element = grid.current
    if (!windowed || !pitch || at < 0 || !element) return
    const top = Math.floor(at / across) * pitch.y
    if (top < element.scrollTop) element.scrollTop = top
    else if (top + pitch.y > element.scrollTop + element.clientHeight) element.scrollTop = top + pitch.y - element.clientHeight
    pendingFocus.current = key
    pendingScrollOnly.current = true
    setView({ top: element.scrollTop, height: element.clientHeight, width: element.clientWidth })
  }
  useImperativeHandle(handle, () => ({
    scrollTo,
    focus: (key) => {
      const target = key ?? tabStop
      if (target !== undefined) focus(target)
    },
  }))
  /** `flow`: the cell in the row above (`-1`) or below (`1`) nearest across to cell `index`. */
  const flowStep = (index: number, by: 1 | -1): number => {
    const cells = [...(grid.current?.querySelectorAll<HTMLElement>(':scope > .kui-gallery-cell') ?? [])]
    const from = cells[index]?.getBoundingClientRect()
    if (!from) return -1
    const middle = from.left + from.width / 2
    let rowTop: number | null = null
    let best = -1
    let distance = Infinity
    for (let at = index + by; at >= 0 && at < cells.length; at += by) {
      const rect = cells[at].getBoundingClientRect()
      if (by > 0 ? rect.top <= from.top : rect.top >= from.top) continue
      if (rowTop === null) rowTop = rect.top
      if (rect.top !== rowTop) break
      const away = Math.abs(rect.left + rect.width / 2 - middle)
      if (away < distance) {
        distance = away
        best = at
      }
    }
    return best
  }

  // One grid for the keys with the other galleries of its group.
  const latest = useRef({ items, across, usable, focus, onHover })
  latest.current = { items, across, usable, focus, onHover }
  const [member] = useState<GroupMember>(() => ({
    element: () => grid.current,
    enter: (from, column) => {
      const now = latest.current
      const count = now.items.length
      if (!count) return false
      const rows = Math.ceil(count / now.across)
      // The cell to start from, then the nearest usable one in the direction of travel.
      const start = from === 'start' ? 0 : from === 'end' ? count - 1 : from === 'above' ? Math.min(column, count - 1) : Math.min((rows - 1) * now.across + column, count - 1)
      const by = from === 'end' || from === 'below' ? -1 : 1
      for (let at = start; at >= 0 && at < count; at += by) {
        if (!now.usable(now.items[at])) continue
        now.focus(now.items[at].key)
        now.onHover?.(now.items[at].key)
        return true
      }
      return false
    },
  }))
  useEffect(() => {
    if (group === undefined) return undefined
    const set = groups.get(group) ?? new Set<GroupMember>()
    groups.set(group, set)
    set.add(member)
    return () => {
      set.delete(member)
      if (!set.size) groups.delete(group)
    }
  }, [group, member])
  /** Past this gallery's edge: on into the next or previous gallery of its group. */
  const cross = (direction: 1 | -1, from: 'above' | 'below' | 'start' | 'end', column: number): boolean => {
    if (group === undefined) return false
    const { members, at } = groupOrder(group, member)
    if (at < 0) return false
    for (let next = at + direction; next >= 0 && next < members.length; next += direction) if (members[next].enter(from, column)) return true
    return false
  }

  const keyDown = (item: GalleryItem, index: number, event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing) return
    // A card's own buttons keep their keys.
    if (event.target !== event.currentTarget) return
    kitKeyDown?.(item.key, event)
    if (event.defaultPrevented || !keys) return
    const column = index % across
    // The nearest usable cell from `to` on, `by` cells at a time (a disabled one is passed over);
    // past the gallery's edge, the next or previous gallery of its group.
    const move = (to: number, by: number, edge?: () => boolean) => {
      event.preventDefault()
      event.stopPropagation()
      for (let at = to; at >= 0 && at < items.length; at += by) {
        if (!usable(items[at])) continue
        focus(items[at].key)
        onHover?.(items[at].key)
        onNavigate?.(items[at].key, event)
        return
      }
      edge?.()
    }
    switch (event.key) {
      case 'ArrowRight':
        return move(index + 1, 1, () => cross(1, 'start', 0))
      case 'ArrowLeft':
        return move(index - 1, -1, () => cross(-1, 'end', 0))
      case 'ArrowDown':
        if (flow) {
          const below = flowStep(index, 1)
          return below >= 0 ? move(below, 1) : move(items.length, 1, () => cross(1, 'above', 0))
        }
        // A last row that is short: Down from above its end goes to the last cell, then on.
        if (group !== undefined && index + across >= items.length && Math.floor(index / across) < Math.floor((items.length - 1) / across)) return move(items.length - 1, -1)
        return move(index + across, across, () => cross(1, 'above', column))
      case 'ArrowUp':
        if (flow) {
          const above = flowStep(index, -1)
          return above >= 0 ? move(above, -1) : move(-1, -1, () => cross(-1, 'below', 0))
        }
        return move(index - across, -across, () => cross(-1, 'below', column))
      case 'Home':
        return move(0, 1)
      case 'End':
        return move(items.length - 1, -1)
      case 'Enter':
      case ' ':
        // A card is no button: Enter and Space pick it as a button's click does.
        if (cell !== 'card') return
        event.preventDefault()
        event.stopPropagation()
        if (usable(item)) onPick?.(item.key, event)
        return
      case 'Delete':
      case 'Backspace':
        if (!item.removable || !onRemove) return
        event.preventDefault()
        event.stopPropagation()
        onRemove(item.key)
        return
      case 'ContextMenu':
      case 'F10':
        if (!onContextMenu || (event.key === 'F10' && !event.shiftKey)) return
        event.preventDefault()
        event.stopPropagation()
        onContextMenu(item.key, event)
        return
      default:
    }
  }

  // Pointer drags: a press, then past the threshold a drag whose target follows the pointer.
  const [dragging, setDragging] = useState<{ keys: string[]; from: string; x: number; y: number; event: PointerEvent } | null>(null)
  const [drop, setDrop] = useState<GalleryDropTarget | null>(null)
  /** Every cell's place in the gallery when a live drag began, by index. */
  const slots = useRef<{ key: string; left: number; top: number; width: number; height: number }[]>([])
  const swallowClick = useRef(false)
  const endPress = useRef<(() => void) | null>(null)
  useEffect(() => () => endPress.current?.(), [])
  const latestDrag = useRef({ pointerDrag, chosen })
  latestDrag.current = { pointerDrag, chosen }
  /** The cell under the pointer and how far across it; `null` key past the last cell, `null` outside the gallery. */
  const pointerOver = (x: number, y: number): { key: string | null; fraction: number; vertical: number } | null => {
    const element = grid.current
    if (!element) return null
    const box = element.getBoundingClientRect()
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null
    // A live drag moves the cells aside: it aims at where they stood when it began.
    const live = latestDrag.current.pointerDrag?.live && slots.current.length > 0
    const boxes = live
      ? slots.current.map((slot) => ({ key: slot.key, rect: { left: box.left - element.scrollLeft + slot.left, top: box.top - element.scrollTop + slot.top, right: box.left - element.scrollLeft + slot.left + slot.width, bottom: box.top - element.scrollTop + slot.top + slot.height, width: slot.width, height: slot.height } }))
      : [...element.querySelectorAll<HTMLElement>(':scope > .kui-gallery-cell')].map((one) => ({ key: one.dataset.galleryKey, rect: one.getBoundingClientRect() }))
    let nearest: { key: string; fraction: number; vertical: number; distance: number } | null = null
    for (const { key, rect } of boxes) {
      if (!key || rect.width <= 0 || rect.height <= 0) continue
      const fraction = Math.max(0, Math.min(1, (x - rect.left) / rect.width))
      const vertical = Math.max(0, Math.min(1, (y - rect.top) / rect.height))
      if (x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom) return { key, fraction, vertical }
      // In a gap: the nearest cell on the pointer's row.
      if (y >= rect.top && y < rect.bottom) {
        const distance = x < rect.left ? rect.left - x : x - rect.right
        if (!nearest || distance < nearest.distance) nearest = { key, fraction, vertical, distance }
      }
    }
    if (nearest) return { key: nearest.key, fraction: nearest.fraction, vertical: nearest.vertical }
    return { key: null, fraction: 1, vertical: 0.5 }
  }
  /** The element under a point, past a drag's floating preview. */
  const underPointer = (x: number, y: number): Element | null => {
    if (typeof document === 'undefined') return null
    if (typeof document.elementsFromPoint === 'function') return document.elementsFromPoint(x, y).find((one) => !one.closest('.kui-gallery-drag-preview')) ?? null
    return typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null
  }
  // `keepFocus` with platform drags: what had the keyboard as a press began, given back as the cell takes it.
  const pressedFrom = useRef<HTMLElement | null>(null)
  const keepPress = (item: GalleryItem, event: ReactPointerEvent<HTMLElement>) => {
    if (!keepFocus || event.button !== 0 || ownControl(event.target, event.currentTarget)) return
    const now = document.activeElement
    pressedFrom.current = now instanceof HTMLElement && now !== document.body && !event.currentTarget.contains(now) ? now : null
  }
  const keepMouseDown = (item: GalleryItem, event: ReactMouseEvent<HTMLElement>) => {
    if (!keepFocus || ownControl(event.target, event.currentTarget)) return
    // A right press drags nothing: it never takes the focus.
    if (event.button === 2) {
      event.preventDefault()
      return
    }
    if (event.button !== 0) return
    // A press that drags nothing natively takes no focus at all.
    if (!(nativeDrags && usable(item) && item.draggable !== false)) event.preventDefault()
  }
  // Native drops on cells (`cellDrop`): the cell under the drag.
  const [nativeOver, setNativeOver] = useState<string | null>(null)
  const startPress = (item: GalleryItem, event: ReactPointerEvent<HTMLElement>) => {
    const options = pointerDrag
    if (!options || event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey || !usable(item) || item.draggable === false || ownControl(event.target, event.currentTarget)) return
    endPress.current?.()
    const pointer = event.pointerId
    const x0 = event.clientX
    const y0 = event.clientY
    let moving: string[] | null = null
    let target: GalleryDropTarget | null = null
    let at = { x: x0, y: y0 }
    let frame = 0
    const carry = () => {
      const now = latestDrag.current
      const own = now.pointerDrag?.keys?.(item.key)
      if (own) return [...own]
      return now.chosen.includes(item.key) ? [...now.chosen] : [item.key]
    }
    const dragOf = (pointerEvent: PointerEvent): GalleryPointerDrag => ({ keys: moving ?? [item.key], from: item.key, event: pointerEvent })
    const aim = (pointerEvent: PointerEvent) => {
      const now = latestDrag.current
      const found = pointerOver(pointerEvent.clientX, pointerEvent.clientY)
      const drag = dragOf(pointerEvent)
      let next: GalleryDropTarget | null = found ? (now.pointerDrag?.resolveDrop ? now.pointerDrag.resolveDrop(found, drag) : found.key === null ? { key: null, position: 'after' } : { key: found.key, position: found.fraction < 0.5 ? 'before' : 'after' }) : null
      if (next && next.key !== null && moving?.includes(next.key)) next = null
      if (next && now.pointerDrag?.canDrop && !now.pointerDrag.canDrop(next, drag)) next = null
      target = next
      setDrop((was) => (was?.key === next?.key && was?.position === next?.position ? was : next))
    }
    // Since when the pointer has been in an edge's band (`scrollDelay`).
    let edgeSince = 0
    const scrollStep = () => {
      frame = 0
      const element = grid.current
      if (!moving || !element || latestDrag.current.pointerDrag?.autoScroll === false) return
      // The box that scrolls: the gallery, or the nearest scrolling box around it.
      let scroller: HTMLElement | null = element
      while (scroller && scroller.scrollHeight <= scroller.clientHeight && scroller.scrollWidth <= scroller.clientWidth) scroller = scroller.parentElement
      if (!scroller) return
      const box = scroller.getBoundingClientRect()
      const zone = Math.min(24, box.height / 4, box.width / 4)
      const byY = at.y < box.top + zone ? -Math.ceil((box.top + zone - at.y) / 2) : at.y > box.bottom - zone ? Math.ceil((at.y - (box.bottom - zone)) / 2) : 0
      const byX = at.x < box.left + zone ? -Math.ceil((box.left + zone - at.x) / 2) : at.x > box.right - zone ? Math.ceil((at.x - (box.right - zone)) / 2) : 0
      if ((!byY && !byX) || zone < 4) {
        edgeSince = 0
        return
      }
      const delay = latestDrag.current.pointerDrag?.scrollDelay ?? 0
      const now = Date.now()
      if (!edgeSince) edgeSince = now
      if (now - edgeSince < delay) {
        frame = requestAnimationFrame(scrollStep)
        return
      }
      const before = { top: scroller.scrollTop, left: scroller.scrollLeft }
      scroller.scrollTop = before.top + byY
      scroller.scrollLeft = before.left + byX
      if (scroller.scrollTop === before.top && scroller.scrollLeft === before.left) return
      frame = requestAnimationFrame(scrollStep)
    }
    const finish = () => {
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('pointercancel', onCancel, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('blur', onCancel)
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      endPress.current = null
    }
    const end = (dropped: boolean, cancelled: boolean) => {
      setDrop(null)
      setDragging(null)
      slots.current = []
      // The click that follows the release is the drag's end, not a pick.
      swallowClick.current = true
      setTimeout(() => {
        swallowClick.current = false
      }, 0)
      // What is under the pointer, past the floating preview (it does not take the pointer, but say so).
      const element = cancelled ? null : underPointer(at.x, at.y)
      latestDrag.current.pointerDrag?.onEnd?.(dropped, { keys: moving ?? [item.key], from: item.key, x: at.x, y: at.y, element, cancelled })
    }
    function onMove(pointerEvent: PointerEvent) {
      if (pointerEvent.pointerId !== pointer) return
      at = { x: pointerEvent.clientX, y: pointerEvent.clientY }
      if (!moving) {
        if (Math.hypot(at.x - x0, at.y - y0) < (latestDrag.current.pointerDrag?.threshold ?? 4)) return
        moving = carry()
        if (latestDrag.current.pointerDrag?.live && grid.current) {
          const element = grid.current
          const base = element.getBoundingClientRect()
          slots.current = [...element.querySelectorAll<HTMLElement>(':scope > .kui-gallery-cell')].map((one) => {
            const rect = one.getBoundingClientRect()
            return { key: one.dataset.galleryKey ?? '', left: rect.left - base.left + element.scrollLeft, top: rect.top - base.top + element.scrollTop, width: rect.width, height: rect.height }
          })
        }
        latestDrag.current.pointerDrag?.onStart?.(dragOf(pointerEvent))
      }
      pointerEvent.preventDefault()
      setDragging({ keys: moving, from: item.key, x: at.x, y: at.y, event: pointerEvent })
      aim(pointerEvent)
      const onMoved = latestDrag.current.pointerDrag?.onMove
      if (onMoved) onMoved({ ...dragOf(pointerEvent), x: at.x, y: at.y, element: underPointer(at.x, at.y), target })
      if (!frame) frame = requestAnimationFrame(scrollStep)
    }
    function onUp(pointerEvent: PointerEvent) {
      if (pointerEvent.pointerId !== pointer) return
      finish()
      if (!moving) return
      at = { x: pointerEvent.clientX, y: pointerEvent.clientY }
      aim(pointerEvent)
      const landing = target
      // The drop first, then the end: a kit that clears its drag in `onEnd` still has it in `onDrop`.
      try {
        if (landing) latestDrag.current.pointerDrag?.onDrop(landing, dragOf(pointerEvent))
      } finally {
        end(landing !== null, false)
      }
    }
    function onCancel() {
      finish()
      if (moving) end(false, true)
    }
    function onKey(keyEvent: KeyboardEvent) {
      if (keyEvent.key !== 'Escape' || !moving) return
      keyEvent.preventDefault()
      keyEvent.stopPropagation()
      onCancel()
    }
    window.addEventListener('pointermove', onMove, true)
    window.addEventListener('pointerup', onUp, true)
    window.addEventListener('pointercancel', onCancel, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('blur', onCancel)
    endPress.current = finish
  }
  // A platform drag out of a cell (`onDragStart`): the cells it carries, until it ends.
  const [nativeDrag, setNativeDrag] = useState<string[] | null>(null)
  const nativeDrags = Boolean(onDragStart) && !pointerDrag
  const movingSet = new Set(dragging?.keys ?? nativeDrag ?? [])
  // A live drag: where every cell stands now, by the order the drop would give.
  const liveShift = new Map<string, { x: number; y: number }>()
  if (dragging && pointerDrag?.live && drop && slots.current.length === items.length) {
    // Slots are by index; `items` keep their order during the drag.
    const others = items.filter((item) => !movingSet.has(item.key))
    const moving = items.filter((item) => movingSet.has(item.key))
    let insert = drop.key === null ? others.length : others.findIndex((item) => item.key === drop.key)
    if (insert < 0) insert = others.length
    else if (drop.key !== null && drop.position === 'after') insert += 1
    const order = [...others.slice(0, insert), ...moving, ...others.slice(insert)]
    order.forEach((item, to) => {
      const from = items.indexOf(item)
      const a = slots.current[from]
      const b = slots.current[to]
      if (a && b && (a.left !== b.left || a.top !== b.top)) liveShift.set(item.key, { x: b.left - a.left, y: b.top - a.top })
    })
  }
  const dragPreview = dragging && pointerDrag?.preview ? pointerDrag.preview({ keys: dragging.keys, from: dragging.from, event: dragging.event }) : null

  const containerRole = cellRole === 'option' ? 'listbox' : 'group'
  const width = css(size.width)
  const template = windowed ? `repeat(${across}, ${width})` : fill ? (columns ? `repeat(${columns}, minmax(0, 1fr))` : `repeat(auto-fill, minmax(min(${width}, 100%), 1fr))`) : columns ? `repeat(${columns}, ${width})` : `repeat(auto-fill, ${width})`
  // `virtual`: room for the rows not drawn, above and below (a grid gap follows each spacer).
  const spacer = (rows: number, where: string) =>
    windowed && pitch && rows > 0 ? <div key={`spacer-${where}`} className="kui-gallery-spacer" aria-hidden="true" style={{ gridColumn: '1 / -1', height: rows * pitch.y - (gap as number) }} /> : null
  return (
    <div
      ref={grid}
      className={className ? `kui-gallery ${className}` : 'kui-gallery'}
      role={containerRole}
      aria-label={label}
      aria-disabled={disabled || undefined}
      aria-multiselectable={(multiple && cellRole === 'option') || undefined}
      style={
        flow
          ? { ...style, gap: css(gap) }
          : {
              ...style,
              gap: css(gap),
              gridTemplateColumns: template,
              gridAutoRows: css(size.height),
            }
      }
      data-flow={flow || undefined}
      data-virtual={windowed || undefined}
      onPointerLeave={onHover ? () => onHover(null) : undefined}
      onClickCapture={
        pointerDrag
          ? (event) => {
              // The click after a drag is no pick.
              if (!swallowClick.current) return
              event.preventDefault()
              event.stopPropagation()
            }
          : undefined
      }
      data-testid={testId}
      data-kit-ui-id={uiId}
      {...dataAttributes(data)}
      data-drop-mark={cellDrop && cellDrop.mark === false ? 'none' : undefined}
      data-fill={fill || undefined}
      data-group={group}
      data-dragging={dragging ? (pointerDrag?.live ? 'live' : true) : undefined}
      data-drop={drop && drop.key === null ? drop.position : undefined}
    >
      {spacer(firstRow, 'top')}
      {items.slice(drawnFrom, drawnTo).map((item, drawnAt) => {
        const index = drawnFrom + drawnAt
        const isSelected = chosenSet.has(item.key)
        const Icon = item.icon
        const tip = tooltip === 'none' || item.title === null ? undefined : (item.title ?? item.label)
        const state =
          selected === undefined
            ? {}
            : cellRole === 'option'
              ? { 'aria-selected': isSelected }
              : cellRole === 'button'
                ? { 'aria-pressed': isSelected }
                : { 'aria-checked': isSelected }
        const preview =
          item.preview !== undefined && item.preview !== null ? (
            item.preview
          ) : Icon ? (
            <Icon size={iconSize} strokeWidth={ICON_STROKE} aria-hidden="true" />
          ) : (
            <span className="kui-gallery-glyph" aria-hidden="true">
              {item.glyph}
            </span>
          )
        const common = {
          className: item.className ? `kui-gallery-item ${item.className}` : 'kui-gallery-item',
          role: cellRole === 'button' ? (cell === 'card' ? 'button' : undefined) : cellRole === 'menuitem' && selected !== undefined ? (multiple ? 'menuitemcheckbox' : 'menuitemradio') : cellRole,
          'aria-label': item.label,
          title: tip,
          tabIndex: item.key === tabStop ? 0 : -1,
          style: item.style,
          'data-gallery-key': item.key,
          'data-selected': isSelected || undefined,
          'data-testid': item.testId,
          'data-kit-ui-id': item.uiId,
          'data-dragging': movingSet.has(item.key) || undefined,
          'data-drop': drop && drop.key === item.key ? drop.position : nativeOver === item.key ? 'inside' : undefined,
          ...state,
          ...dataAttributes(item.data),
          onFocus: (event: { target: EventTarget; currentTarget: EventTarget }) => {
            if (event.target !== event.currentTarget) return
            setFocusKey(item.key)
            // `keepFocus`: a press that focused the cell (a platform drag's) gives the keyboard back.
            const back = pressedFrom.current
            pressedFrom.current = null
            if (back?.isConnected) back.focus({ preventScroll: true })
          },
          onPointerEnter: onHover && usable(item) ? () => onHover(item.key) : undefined,
          onPointerDown:
            pointerDrag || keepFocus
              ? (event: ReactPointerEvent<HTMLElement>) => {
                  keepPress(item, event)
                  if (pointerDrag) startPress(item, event)
                }
              : undefined,
          onMouseDown: keepFocus ? (event: ReactMouseEvent<HTMLElement>) => keepMouseDown(item, event) : undefined,
          onPointerUp: keepFocus
            ? () => {
                // The press is over: a focus after it is not the press's.
                setTimeout(() => {
                  pressedFrom.current = null
                }, 0)
              }
            : undefined,
          ...(cellDrop && usable(item)
            ? {
                onDragOver: (event: ReactDragEvent<HTMLElement>) => {
                  if (!cellDrop.canDrop(item.key, event)) {
                    if (nativeOver === item.key) setNativeOver(null)
                    return
                  }
                  event.preventDefault()
                  if (nativeOver !== item.key) setNativeOver(item.key)
                },
                onDragLeave: (event: ReactDragEvent<HTMLElement>) => {
                  if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                  if (nativeOver === item.key) setNativeOver(null)
                  cellDrop.onLeave?.(item.key)
                },
                onDrop: (event: ReactDragEvent<HTMLElement>) => {
                  setNativeOver(null)
                  if (!cellDrop.canDrop(item.key, event)) return
                  event.preventDefault()
                  cellDrop.onDrop(item.key, event)
                },
              }
            : null),
          onClick: (event: ReactMouseEvent<HTMLElement>) => {
            if (cell === 'card' && (!usable(item) || ownControl(event.target, event.currentTarget))) return
            onPick?.(item.key, event)
          },
          onDoubleClick: onActivate
            ? (event: ReactMouseEvent<HTMLElement>) => {
                if (cell === 'card' && (!usable(item) || ownControl(event.target, event.currentTarget))) return
                onActivate(item.key, event)
              }
            : undefined,
          onContextMenu: onContextMenu
            ? (event: ReactMouseEvent<HTMLElement>) => {
                event.preventDefault()
                // `keepFocus`: the cell becomes the tab stop without taking the keyboard.
                if (keepFocus) setFocusKey(item.key)
                else focus(item.key)
                onContextMenu(item.key, event)
              }
            : undefined,
          onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => keyDown(item, index, event),
          'aria-posinset': windowed ? index + 1 : undefined,
          'aria-setsize': windowed ? items.length : undefined,
          ...(nativeDrags && usable(item) && item.draggable !== false
            ? {
                draggable: true,
                onDragStart: (event: ReactDragEvent<HTMLElement>) => {
                  if (ownControl(event.target, event.currentTarget)) return
                  const keys = chosenSet.has(item.key) ? [...chosen] : [item.key]
                  setNativeDrag(keys)
                  onDragStart?.(item.key, event, keys)
                },
                onDragEnd: (event: ReactDragEvent<HTMLElement>) => {
                  setNativeDrag(null)
                  onDragEnd?.(item.key, event)
                },
              }
            : null),
        }
        return (
          <div
            key={item.key}
            className="kui-gallery-cell"
            data-selected={isSelected || undefined}
            data-gallery-key={pointerDrag ? item.key : undefined}
            style={
              liveShift.has(item.key)
                ? { transform: `translate(${liveShift.get(item.key)!.x}px, ${liveShift.get(item.key)!.y}px)` }
                : flow
                  ? { width: css(item.width ?? size.width), height: css(size.height) }
                  : undefined
            }
          >
            {cell === 'card' ? (
              <div {...common} data-card="" aria-disabled={disabled || item.disabled || undefined}>
                <div className="kui-gallery-preview" data-cover={item.cover ? true : undefined}>
                  {item.cover ? (
                    <button
                      type="button"
                      className="kui-gallery-cover"
                      aria-label={item.cover.label}
                      title={tooltip === 'none' ? undefined : item.cover.label}
                      disabled={disabled || item.disabled}
                      onClick={(event) => {
                        event.stopPropagation()
                        item.cover?.onPress(event)
                      }}
                      onDoubleClick={(event) => event.stopPropagation()}
                      data-testid={item.cover.testId}
                    >
                      {item.cover.content}
                    </button>
                  ) : (
                    preview
                  )}
                  {item.actions !== undefined && item.actions !== null ? <div className="kui-gallery-actions">{item.actions}</div> : null}
                </div>
                {item.body !== undefined && item.body !== null ? <div className="kui-gallery-body">{item.body}</div> : null}
              </div>
            ) : (
              <button type="button" {...common} disabled={disabled || item.disabled}>
                {preview}
              </button>
            )}
            {item.mark !== undefined && item.mark !== null ? <span className="kui-gallery-mark">{item.mark}</span> : null}
            {item.removable && onRemove ? (
              <button
                type="button"
                className="kui-gallery-remove"
                tabIndex={-1}
                data-keep-open=""
                aria-label={removeLabel ? removeLabel(item) : t('galleryRemove', { label: item.label })}
                title={tooltip === 'none' ? undefined : removeLabel ? removeLabel(item) : t('galleryRemove', { label: item.label })}
                disabled={disabled}
                onClick={(event) => {
                  event.stopPropagation()
                  onRemove(item.key)
                }}
                data-testid={item.removeTestId ?? (item.testId ? `${item.testId}-remove` : undefined)}
              >
                <XIcon size={10} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        )
      })}
      {spacer(rowCount - lastRow, 'bottom')}
      {dragging && dragPreview !== null && dragPreview !== undefined ? (
        <LayerPortal>
          <div className="kui-gallery-drag-preview" aria-hidden="true" style={{ left: dragging.x + 12, top: dragging.y + 12 }} data-testid={testId ? `${testId}-drag-preview` : undefined}>
            {dragPreview}
          </div>
        </LayerPortal>
      ) : null}
    </div>
  )
}

/** @jsxRuntime automatic */
/**
 * The header of a list whose rows the kit draws in columns (a project's Name, Media Type, Frame
 * Rate, Duration): a click on a column sorts by it, its edge resizes it, a right-click opens a menu
 * that shows and hides columns. The kit holds the columns, their widths and the sort; the header
 * reports gestures. `columnLayout` gives a row the same widths, so a `ListBox` or `TreeView` row's
 * `label` lines up under it. Styled only through the theme tokens (styles.css, "ColumnHeader").
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { ChevronDownIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { ContextMenu, ICON_STROKE, MenuItem, MenuSeparator, type ContextMenuPoint } from './ui'

/** One column of a `ColumnHeader`. */
export type ListColumn = {
  /** Its identity: what `sort`, `onSort`, `onResize` and `onColumnShown` name. */
  key: string
  /** What its header shows. */
  label: ReactNode
  /** Its name as text when `label` is not a string (the tooltip, the separator's and the menu's names). */
  text?: string
  /** Its width, px. */
  width: number
  /** The narrowest a resize makes it, px; 30 by default. */
  minWidth?: number
  /** The widest a resize makes it, px; 800 by default. */
  maxWidth?: number
  /** A click on it sorts by it (with `onSort`); true by default. */
  sortable?: boolean
  /** Its edge resizes it (with `onResize`); true by default. */
  resizable?: boolean
  /** Not drawn (the show/hide menu still lists it, unchecked). */
  hidden?: boolean
  /** It cannot be hidden from the menu (the Name column). */
  required?: boolean
  /**
   * Greyed (`data-disabled`): it neither sorts nor resizes, and its row in the show/hide menu
   * cannot be changed (a preview draws the list, so its columns are not the kit's to change).
   */
  disabled?: boolean
  /** Where its label sits: `start` (the default) or `end` (numbers). */
  align?: 'start' | 'end'
  title?: string
  className?: string
  /** The column's button test id; the resize handle's is `${testId}-resize`. */
  testId?: string
  /** `data-kit-ui-id` on the column's button. */
  uiId?: string
  /** A resize handle's test id, when it is not `${testId}-resize`. */
  resizeTestId?: string
  /** `data-kit-ui-id` on the resize handle. */
  resizeUiId?: string
  /** `data-*` on the column's element, named without the prefix. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
}

/** The sort the list is in: a column's key, and whether it is descending. */
export type ListSort = { key: string; descending: boolean }

export type ColumnHeaderProps = {
  /** The columns, in order (hidden ones included, for the menu). */
  columns: readonly ListColumn[]
  /** The sort shown (`aria-sort` and a chevron on that column); `null` for none. */
  sort?: ListSort | null
  /** A click on a sortable column. The kit sorts (the same column again usually reverses). */
  onSort?: (key: string, event: ReactMouseEvent | ReactKeyboardEvent) => void
  /**
   * A column's width while its edge is dragged (`final` false; the kit draws it, the rows follow)
   * and once let go (`final` true: keep it). Escape during a drag puts the width it began with back
   * (`final` false) and ends. Left and Right on a focused handle resize by 10px (Shift: 1px).
   */
  onResize?: (key: string, width: number, final: boolean) => void
  /**
   * A column shown or hidden from the header's menu (a right-click on the header, or the Context
   * Menu key): the menu lists every column with a check, and stays open. Without it a right-click
   * calls `onContextMenu` only.
   */
  onColumnShown?: (key: string, shown: boolean) => void
  /** More rows at the end of the header's menu (Metadata Display…), after a separator. */
  menuItems?: ReactNode
  /** A right-click on the header (`key`: the column under it, or `null`), when the kit opens its own menu instead. */
  onContextMenu?: (key: string | null, event: ReactMouseEvent) => void
  /** Room before the first column, px: the rows' lead (a label chip, a toggle) that has no header. */
  lead?: number
  /** The header row's height, px; 24 by default. */
  height?: number
  /** How far the rows under it are scrolled sideways: the header follows. */
  scrollLeft?: number
  /** The header row's accessible name; "Columns" by default. */
  label?: string
  /** The menu's accessible name and test id; "Columns" and `${testId}-menu` by default. */
  menuLabel?: string
  className?: string
  style?: CSSProperties
  /** On the header; the menu's is `${testId}-menu`, its rows `${testId}-menu-${key}`. */
  testId?: string
  /** The header's element. */
  headerRef?: RefObject<HTMLDivElement | null>
}

/** The widths a row's columns take under a `ColumnHeader`: each shown column's px, their total with `lead`, and a CSS grid template. */
export function columnLayout(columns: readonly ListColumn[], lead = 0): { columns: ListColumn[]; widths: number[]; total: number; template: string } {
  const shown = columns.filter((column) => !column.hidden)
  const widths = shown.map((column) => column.width)
  return { columns: shown, widths, total: lead + widths.reduce((sum, width) => sum + width, 0), template: widths.map((width) => `${width}px`).join(' ') }
}

const nameOf = (column: ListColumn) => column.text ?? (typeof column.label === 'string' ? column.label : column.key)
const clampWidth = (column: ListColumn, width: number) => Math.round(Math.max(column.minWidth ?? 30, Math.min(column.maxWidth ?? 800, width)))

/**
 * A header row over a list the kit draws in columns: sort by a click, resize by a column's edge,
 * show and hide columns from its menu. It reports; the kit holds the columns' widths, order, shown
 * state and the sort, and draws the rows (`columnLayout` gives them the same widths).
 */
export function ColumnHeader({ columns, sort, onSort, onResize, onColumnShown, menuItems, onContextMenu, lead = 0, height, scrollLeft, label, menuLabel, className, style, testId, headerRef }: ColumnHeaderProps) {
  const t = useStrings()
  const own = useRef<HTMLDivElement | null>(null)
  const header = headerRef ?? own
  const [menuAt, setMenuAt] = useState<ContextMenuPoint | null>(null)
  const [resizing, setResizing] = useState<string | null>(null)
  const drag = useRef<(() => void) | null>(null)
  useEffect(() => () => drag.current?.(), [])
  useLayoutEffect(() => {
    if (scrollLeft !== undefined && header.current && header.current.scrollLeft !== scrollLeft) header.current.scrollLeft = scrollLeft
  }, [scrollLeft, header])
  const layout = columnLayout(columns, lead)
  const latest = useRef(onResize)
  latest.current = onResize

  const startResize = (column: ListColumn, event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    drag.current?.()
    const startX = event.clientX
    const start = column.width
    const pointer = event.pointerId
    let width = start
    setResizing(column.key)
    const finish = () => {
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', cancel, true)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('blur', cancel)
      drag.current = null
      setResizing(null)
    }
    function move(next: PointerEvent) {
      if (next.pointerId !== pointer) return
      const to = clampWidth(column, start + next.clientX - startX)
      if (to === width) return
      width = to
      latest.current?.(column.key, width, false)
    }
    function up(next: PointerEvent) {
      if (next.pointerId !== pointer) return
      finish()
      if (width !== start) latest.current?.(column.key, width, true)
    }
    function cancel() {
      finish()
      if (width !== start) latest.current?.(column.key, start, false)
    }
    function key(next: KeyboardEvent) {
      if (next.key !== 'Escape') return
      next.preventDefault()
      next.stopPropagation()
      cancel()
    }
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', cancel, true)
    window.addEventListener('keydown', key, true)
    window.addEventListener('blur', cancel)
    drag.current = finish
  }
  const resizeKeys = (column: ListColumn, event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    event.stopPropagation()
    const by = (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 1 : 10)
    const width = clampWidth(column, column.width + by)
    if (width !== column.width) onResize?.(column.key, width, true)
  }
  const openMenu = (key: string | null, event: ReactMouseEvent) => {
    if (onColumnShown) {
      event.preventDefault()
      setMenuAt({ x: event.clientX, y: event.clientY })
    }
    if (onContextMenu) {
      event.preventDefault()
      onContextMenu(key, event)
    }
  }
  const columnAt = (event: ReactMouseEvent) => (event.target instanceof Element ? (event.target.closest<HTMLElement>('.kui-column')?.dataset.key ?? null) : null)
  const menuName = menuLabel ?? t('columnsMenu')
  const shownCount = columns.filter((column) => !column.hidden).length
  return (
    <div
      ref={header}
      className={className ? `kui-column-header ${className}` : 'kui-column-header'}
      role="row"
      aria-label={label ?? t('columnHeader')}
      data-resizing={resizing ?? undefined}
      style={{ ...style, ...(height === undefined ? null : { height }) }}
      onContextMenu={(event) => openMenu(columnAt(event), event)}
      onKeyDown={(event) => {
        if (!onColumnShown || !(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) return
        event.preventDefault()
        const box = (event.target as Element).getBoundingClientRect()
        setMenuAt({ x: box.left, y: box.bottom })
      }}
      data-testid={testId}
    >
      <div className="kui-column-header-row" style={{ width: layout.total, paddingInlineStart: lead || undefined }}>
        {layout.columns.map((column) => {
          const sorted = sort && sort.key === column.key ? sort : null
          const canSort = Boolean(onSort) && column.sortable !== false && !column.disabled
          const canResize = Boolean(onResize) && column.resizable !== false && !column.disabled
          const name = nameOf(column)
          return (
            <div
              key={column.key}
              className={column.className ? `kui-column ${column.className}` : 'kui-column'}
              role="columnheader"
              aria-sort={sorted ? (sorted.descending ? 'descending' : 'ascending') : canSort ? 'none' : undefined}
              data-key={column.key}
              data-align={column.align === 'end' ? 'end' : undefined}
              data-resizing={resizing === column.key || undefined}
              data-disabled={column.disabled || undefined}
              aria-disabled={column.disabled || undefined}
              style={{ width: column.width }}
              {...(column.data ? Object.fromEntries(Object.entries(column.data).map(([name, value]) => [`data-${name}`, value])) : null)}
            >
              <button
                type="button"
                className="kui-column-label"
                title={column.title ?? name}
                disabled={!canSort}
                data-sortable={canSort || undefined}
                onClick={(event) => {
                  if (canSort) onSort?.(column.key, event)
                }}
                data-kit-ui-id={column.uiId}
                data-testid={column.testId}
              >
                <span className="kui-column-text">{column.label}</span>
                {sorted ? <ChevronDownIcon className="kui-column-sort" data-descending={sorted.descending || undefined} size={12} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
              </button>
              {canResize ? (
                <span
                  className="kui-column-resize"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={t('columnResize', { label: name })}
                  aria-valuenow={column.width}
                  aria-valuemin={column.minWidth ?? 30}
                  aria-valuemax={column.maxWidth ?? 800}
                  tabIndex={-1}
                  onPointerDown={(event) => startResize(column, event)}
                  onKeyDown={(event) => resizeKeys(column, event)}
                  onClick={(event) => event.stopPropagation()}
                  data-kit-ui-id={column.resizeUiId}
                  data-testid={column.resizeTestId ?? (column.testId ? `${column.testId}-resize` : undefined)}
                />
              ) : null}
            </div>
          )
        })}
      </div>
      {onColumnShown ? (
        <ContextMenu at={menuAt} onClose={() => setMenuAt(null)} label={menuName} testId={testId ? `${testId}-menu` : undefined}>
          {columns.map((column) => (
            <MenuItem
              key={column.key}
              label={nameOf(column)}
              checked={!column.hidden}
              keepOpen
              // The last column shown, and a required one, stay.
              disabled={column.disabled || column.required || (!column.hidden && shownCount <= 1)}
              onSelect={() => onColumnShown(column.key, Boolean(column.hidden))}
              testId={testId ? `${testId}-menu-${column.key}` : undefined}
            />
          ))}
          {menuItems ? (
            <>
              <MenuSeparator />
              {menuItems}
            </>
          ) : null}
        </ContextMenu>
      ) : null}
    </div>
  )
}

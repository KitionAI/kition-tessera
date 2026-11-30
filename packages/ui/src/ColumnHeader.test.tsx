// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColumnHeader, columnLayout, type ListColumn, type ListSort } from './ColumnHeader'
import { MenuItem } from './ui'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let roots: Root[] = []
afterEach(() => {
  for (const root of roots) act(() => root.unmount())
  roots = []
  host?.remove()
  document.body.innerHTML = ''
})

function render(node: ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  roots.push(root)
  act(() => root.render(node))
  return root
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)

function fire(target: EventTarget, type: string, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

const COLUMNS: ListColumn[] = [
  { key: 'Name', label: 'Name', width: 160, required: true, testId: 'col-Name' },
  { key: 'Media Type', label: 'Media Type', width: 90, testId: 'col-Media Type' },
  { key: 'Duration', label: 'Duration', width: 80, align: 'end', testId: 'col-Duration', minWidth: 40 },
  { key: 'Tape', label: 'Tape Name', width: 100, hidden: true, testId: 'col-Tape' },
]

/** A kit's Project list header: it holds the columns, the sort and the widths. */
function Project({ onResize, onSortSpy }: { onResize?: (key: string, width: number, final: boolean) => void; onSortSpy?: (key: string) => void }) {
  const [columns, setColumns] = useState(COLUMNS)
  const [sort, setSort] = useState<ListSort>({ key: 'Name', descending: false })
  return (
    <ColumnHeader
      columns={columns}
      sort={sort}
      lead={24}
      onSort={(key) => {
        onSortSpy?.(key)
        setSort((was) => ({ key, descending: was.key === key ? !was.descending : false }))
      }}
      onResize={(key, width, final) => {
        onResize?.(key, width, final)
        setColumns((was) => was.map((column) => (column.key === key ? { ...column, width } : column)))
      }}
      onColumnShown={(key, shown) => setColumns((was) => was.map((column) => (column.key === key ? { ...column, hidden: !shown } : column)))}
      menuItems={<MenuItem label="Metadata Display…" onSelect={() => undefined} testId="metadata" />}
      testId="header"
    />
  )
}

describe('ColumnHeader', () => {
  it('draws the shown columns at their widths after the lead, with aria-sort and a chevron on the sorted one', () => {
    render(<Project />)
    const header = find('header')!
    expect(header.getAttribute('role')).toBe('row')
    const cells = [...header.querySelectorAll<HTMLElement>('[role="columnheader"]')]
    expect(cells.map((cell) => cell.dataset.key)).toEqual(['Name', 'Media Type', 'Duration'])
    expect(cells.map((cell) => cell.style.width)).toEqual(['160px', '90px', '80px'])
    expect((header.querySelector('.kui-column-header-row') as HTMLElement).style.width).toBe(`${24 + 160 + 90 + 80}px`)
    expect(cells[0].getAttribute('aria-sort')).toBe('ascending')
    expect(cells[1].getAttribute('aria-sort')).toBe('none')
    expect(cells[0].querySelector('.kui-column-sort')).not.toBeNull()
    expect(cells[2].dataset.align).toBe('end')
  })

  it('a click sorts; the same column again reverses (the kit decides)', () => {
    const onSortSpy = vi.fn()
    render(<Project onSortSpy={onSortSpy} />)
    fire(find('col-Name')!, 'click')
    expect(onSortSpy).toHaveBeenCalledWith('Name')
    expect(find('col-Name')!.parentElement!.getAttribute('aria-sort')).toBe('descending')
    fire(find('col-Duration')!, 'click')
    expect(find('col-Duration')!.parentElement!.getAttribute('aria-sort')).toBe('ascending')
    expect(find('col-Name')!.parentElement!.getAttribute('aria-sort')).toBe('none')
  })

  it('a column edge dragged resizes it live and once at the release, kept within its bounds; Escape puts it back', () => {
    const onResize = vi.fn()
    render(<Project onResize={onResize} />)
    const handle = find('col-Media Type-resize')!
    expect(handle.getAttribute('role')).toBe('separator')
    expect(handle.getAttribute('aria-label')).toBe('Resize Media Type')
    fire(handle, 'pointerdown', { clientX: 300 })
    fire(window, 'pointermove', { clientX: 340 })
    expect(onResize).toHaveBeenLastCalledWith('Media Type', 130, false)
    expect(find('col-Media Type')!.parentElement!.style.width).toBe('130px')
    expect(find('header')!.dataset.resizing).toBe('Media Type')
    fire(window, 'pointermove', { clientX: 1500 })
    expect(onResize).toHaveBeenLastCalledWith('Media Type', 800, false)
    fire(window, 'pointerup', { clientX: 1500 })
    expect(onResize).toHaveBeenLastCalledWith('Media Type', 800, true)
    expect(find('header')!.hasAttribute('data-resizing')).toBe(false)
    // Narrower than its minimum: kept at it; Escape restores where it began.
    const duration = find('col-Duration-resize')!
    fire(duration, 'pointerdown', { clientX: 300 })
    fire(window, 'pointermove', { clientX: 100 })
    expect(onResize).toHaveBeenLastCalledWith('Duration', 40, false)
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      document.body.dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(true)
    expect(onResize).toHaveBeenLastCalledWith('Duration', 80, false)
    expect(onResize.mock.calls.filter(([key, , final]) => key === 'Duration' && final)).toHaveLength(0)
    // A press on the edge does not sort.
    expect(find('col-Duration')!.parentElement!.getAttribute('aria-sort')).toBe('none')
  })

  it('Left and Right on a focused edge resize by 10px (Shift: 1px)', () => {
    const onResize = vi.fn()
    render(<Project onResize={onResize} />)
    const handle = find('col-Name-resize')!
    act(() => handle.focus())
    act(() => {
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    })
    expect(onResize).toHaveBeenLastCalledWith('Name', 170, true)
    act(() => {
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true, cancelable: true }))
    })
    expect(onResize).toHaveBeenLastCalledWith('Name', 169, true)
  })

  it('a right-click opens the menu of columns, which shows and hides them and stays open; the kit’s rows come after', () => {
    render(<Project />)
    fire(find('col-Duration')!, 'contextmenu', { clientX: 200, clientY: 10 })
    const menu = find('header-menu')!
    expect(menu).not.toBeNull()
    // The Name column is required: it cannot be hidden.
    expect((find('header-menu-Name') as HTMLButtonElement).disabled).toBe(true)
    expect(find('header-menu-Tape')!.getAttribute('aria-checked')).toBe('false')
    fire(find('header-menu-Tape')!, 'click')
    expect(find('col-Tape')).not.toBeNull()
    expect(find('header-menu')).not.toBeNull()
    fire(find('header-menu-Media Type')!, 'click')
    expect(find('col-Media Type')).toBeNull()
    expect(find('metadata')).not.toBeNull()
  })

  it('without onColumnShown a right-click goes to the kit with the column under it', () => {
    const onContextMenu = vi.fn()
    render(<ColumnHeader columns={COLUMNS} onContextMenu={onContextMenu} testId="header" />)
    const event = fire(find('col-Duration')!, 'contextmenu')
    expect(event.defaultPrevented).toBe(true)
    expect(onContextMenu).toHaveBeenCalledWith('Duration', expect.anything())
    expect(find('header-menu')).toBeNull()
    // Without onSort and onResize: no sorting, no handles.
    expect((find('col-Name') as HTMLButtonElement).disabled).toBe(true)
    expect(find('col-Name-resize')).toBeNull()
  })

  it('follows the rows’ sideways scroll', () => {
    render(<ColumnHeader columns={COLUMNS} scrollLeft={40} testId="header" />)
    expect(find('header')!.scrollLeft).toBe(40)
  })

  it('columnLayout gives the rows the shown columns’ widths, total and grid template', () => {
    expect(columnLayout(COLUMNS, 24)).toEqual({ columns: COLUMNS.slice(0, 3), widths: [160, 90, 80], total: 354, template: '160px 90px 80px' })
  })
})

describe('ColumnHeader: greyed columns', () => {
  it('a disabled column neither sorts nor resizes, and its menu row cannot be changed', () => {
    const onSort = vi.fn()
    const onShown = vi.fn()
    const columns = COLUMNS.map((column) => (column.key === 'Media Type' || column.key === 'Tape' ? { ...column, disabled: true } : column))
    render(<ColumnHeader columns={columns} onSort={onSort} onResize={() => undefined} onColumnShown={onShown} testId="header" />)
    const media = find('col-Media Type') as HTMLButtonElement
    expect(media.closest<HTMLElement>('.kui-column')!.dataset.disabled).toBe('true')
    expect(media.disabled).toBe(true)
    fire(media, 'click')
    expect(onSort).not.toHaveBeenCalled()
    expect(find('col-Media Type-resize')).toBeNull()
    expect(find('col-Duration-resize')).not.toBeNull()
    fire(find('header')!, 'contextmenu', { clientX: 10, clientY: 10 })
    expect((find('header-menu-Tape') as HTMLButtonElement).disabled).toBe(true)
    expect((find('header-menu-Duration') as HTMLButtonElement).disabled).toBe(false)
  })
})

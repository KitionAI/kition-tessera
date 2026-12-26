// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { Alert, Breadcrumb, Descriptions, Empty, Pagination, Result, SelectionBar, Table, Tag, pageList, valueAt, type TableColumn } from './data'
import type { Key } from 'react'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null

function render(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
  return host
}

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

type Row = { id: number; name: string; plan: { tier: string } }
const rows: Row[] = Array.from({ length: 25 }, (_, index) => ({ id: index + 1, name: `User ${index + 1}`, plan: { tier: index % 2 ? 'pro' : 'free' } }))
const columns: TableColumn<Row>[] = [
  { key: 'name', title: 'Name', dataIndex: 'name', width: 160, fixed: 'left' },
  { key: 'tier', title: 'Tier', dataIndex: ['plan', 'tier'], render: (tier: string) => <Tag tone={tier === 'pro' ? 'success' : 'neutral'}>{tier}</Tag> },
  { key: 'id', title: 'ID', dataIndex: 'id', align: 'right' },
]

const bodyRows = (out: HTMLElement) => [...out.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent))

describe('Table', () => {
  it('shows a page of records through their columns, nested fields and renders included', () => {
    const out = render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={{ defaultPageSize: 10 }} />)
    expect([...out.querySelectorAll('th')].map((cell) => cell.textContent)).toEqual(['Name', 'Tier', 'ID'])
    expect(bodyRows(out)).toHaveLength(10)
    expect(bodyRows(out)[1]).toEqual(['User 2', 'pro', '2'])
    expect(out.querySelector('tbody .kui-tag')?.getAttribute('data-tone')).toBe('neutral')
    expect((out.querySelector('td[data-fixed="left"]') as HTMLElement).style.left).toBe('0px')
    expect(out.querySelector('.kui-pagination-range')?.textContent).toBe('1–10 of 25')
  })

  it('turns pages and changes the page size', () => {
    const out = render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={{ defaultPageSize: 10, showSizeChanger: true }} />)
    act(() => (out.querySelector('[aria-label="Page 3"]') as HTMLButtonElement).click())
    expect(bodyRows(out).map((row) => row[0])).toEqual(['User 21', 'User 22', 'User 23', 'User 24', 'User 25'])
    const size = out.querySelector('.kui-pagination select') as HTMLSelectElement
    act(() => {
      size.value = '50'
      size.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(bodyRows(out)).toHaveLength(25)
    expect(out.querySelector('.kui-pagination')).toBeNull()
  })

  it('shows every row without pagination, the empty text without rows, and a spinner while loading', () => {
    expect(bodyRows(render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} />))).toHaveLength(25)
    act(() => root!.render(<Table columns={columns} dataSource={[]} rowKey="id" emptyText="No users yet" />))
    expect(host!.querySelector('.kui-table-empty')?.textContent).toBe('No users yet')
    act(() => root!.render(<Table columns={columns} dataSource={undefined} rowKey="id" loading />))
    expect(host!.querySelector('.kui-table-loading [role="status"]')).not.toBeNull()
    expect(host!.querySelector('.kui-table-scroll')?.getAttribute('aria-busy')).toBe('true')
  })

  it('merges a column’s cells down its rows through onCell', () => {
    type Metric = { id: string; section: string; metric: string }
    const metrics: Metric[] = [
      { id: 'a', section: 'Acquisition', metric: 'Visitors' },
      { id: 'b', section: 'Acquisition', metric: 'Sign-ups' },
      { id: 'c', section: 'Revenue', metric: 'Orders' },
    ]
    const out = render(
      <Table
        rowKey="id"
        pagination={false}
        dataSource={metrics}
        columns={[
          { key: 'section', dataIndex: 'section', onCell: (record, index) => (index > 0 && metrics[index - 1].section === record.section ? { rowSpan: 0 } : { rowSpan: metrics.filter((item) => item.section === record.section).length }) },
          { key: 'metric', dataIndex: 'metric' },
        ]}
      />,
    )
    expect(bodyRows(out)).toEqual([['Acquisition', 'Visitors'], ['Sign-ups'], ['Revenue', 'Orders']])
    expect(out.querySelector('td')?.getAttribute('rowspan')).toBe('2')
  })

  it('reads nested values by path', () => {
    expect(valueAt({ a: { b: [1, 2] } }, ['a', 'b', 1])).toBe(2)
    expect(valueAt({ a: 1 }, 'a')).toBe(1)
    expect(valueAt(null, 'a')).toBeUndefined()
  })
})

describe('Table with a maximum height', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8')

  it('scrolls its rows in its own box, under a header that sticks to that box', () => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    const header = (out: HTMLElement) => getComputedStyle(out.querySelectorAll('thead th')[1])
    try {
      const out = render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} maxHeight={320} />)
      const box = out.querySelector<HTMLElement>('.kui-table-scroll')!
      expect(box.contains(out.querySelector('thead'))).toBe(true)
      expect(getComputedStyle(box).maxHeight).toBe('320px')
      expect(getComputedStyle(box).overflow).toBe('auto')
      expect(header(out).position).toBe('sticky')
      expect(header(out).top).toBe('0px')
      act(() => root!.render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} maxHeight="60vh" />))
      expect(box.style.maxHeight).toBe('60vh')
      act(() => root!.render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} />))
      expect(box.style.maxHeight).toBe('')
      expect(header(out).position).not.toBe('sticky')
    } finally {
      style.remove()
    }
  })

  it('takes the focus in its box, which has a name, so the arrow keys reach every row', () => {
    const out = render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} maxHeight={320} />)
    const box = out.querySelector<HTMLElement>('.kui-table-scroll')!
    expect(box.tabIndex).toBe(0)
    expect([box.getAttribute('role'), box.getAttribute('aria-label')]).toEqual(['region', 'Table rows'])
    act(() => root!.render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} maxHeight={320} caption="Orders" />))
    expect(document.getElementById(box.getAttribute('aria-labelledby')!)?.textContent).toBe('Orders')
    expect(box.getAttribute('aria-label')).toBeNull()
    // A table that does not scroll in its box is no stop of Tab.
    act(() => root!.render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} caption="Orders" />))
    expect([box.getAttribute('tabindex'), box.getAttribute('role'), box.getAttribute('aria-labelledby')]).toEqual([null, null, null])
  })

  it('leaves room for its header over a control that Tab scrolls to', () => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    try {
      for (const size of ['middle', 'small'] as const) {
        const out = render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} maxHeight={320} size={size} />)
        const cell = parseFloat(getComputedStyle(out.querySelector('thead th')!).height)
        expect(parseFloat(getComputedStyle(out.querySelector('.kui-table-scroll')!).getPropertyValue('scroll-padding-top')), size).toBeGreaterThanOrEqual(cell)
        act(() => root!.unmount())
        host!.remove()
      }
    } finally {
      style.remove()
    }
  })

  it('keeps the loading layer over the rows in view, wherever they are scrolled to', () => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    try {
      const out = render(<Table columns={columns} dataSource={rows} rowKey="id" pagination={false} maxHeight={320} loading />)
      const layer = out.querySelector<HTMLElement>('.kui-table-loading')!
      const box = out.querySelector<HTMLElement>('.kui-table-scroll')!
      // Beside the box that scrolls, in a parent of the box's size that does not: it covers the box and never moves with the rows.
      expect(box.contains(layer)).toBe(false)
      expect(layer.parentElement).toBe(box.parentElement)
      expect([getComputedStyle(layer).position, getComputedStyle(layer.parentElement!).position]).toEqual(['absolute', 'relative'])
      expect([...layer.parentElement!.children]).toEqual([box, layer])
      // Above the header and the pinned columns, whose layers stay inside the box.
      expect(getComputedStyle(box).getPropertyValue('isolation')).toBe('isolate')
    } finally {
      style.remove()
    }
  })
})

describe('Table selection and row actions', () => {
  const box = (out: HTMLElement, label: string) => out.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement
  const select = (input: HTMLInputElement) => act(() => input.click())

  function Selectable({ initial = [] as Key[], seen }: { initial?: Key[]; seen: Key[][] }) {
    return (
      <Table
        columns={columns}
        dataSource={rows}
        rowKey="id"
        pagination={{ defaultPageSize: 10 }}
        rowSelection={{ selectedKeys: initial, rowLabel: (row) => `Select ${row.name}`, onChange: (keys) => seen.push(keys) }}
        rowActions={(row) => <button type="button">Open {row.name}</button>}
      />
    )
  }

  it('selects one row and every row of the page, keeping rows selected on other pages', () => {
    const seen: Key[][] = []
    const out = render(<Selectable initial={[25]} seen={seen} />)
    expect([...out.querySelectorAll('th')].map((cell) => cell.textContent)).toEqual(['', 'Name', 'Tier', 'ID', 'Actions'])
    select(box(out, 'Select User 2'))
    expect(seen.at(-1)).toEqual([25, 2])
    select(box(out, 'Select all rows on this page'))
    expect(seen.at(-1)).toEqual([25, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('marks selected rows, shows a mixed header box for part of a page, and clears the page', () => {
    const seen: Key[][] = []
    const out = render(<Selectable initial={[1, 2, 25]} seen={seen} />)
    const all = box(out, 'Select all rows on this page')
    expect(all.checked).toBe(false)
    expect(all.indeterminate).toBe(true)
    const marked = [...out.querySelectorAll('tbody tr[data-selected]')].map((row) => row.getAttribute('aria-selected'))
    expect(marked).toEqual(['true', 'true'])
    expect(out.querySelector('tbody tr:nth-child(3)')?.getAttribute('aria-selected')).toBe('false')
    act(() => root!.render(<Selectable initial={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25]} seen={seen} />))
    expect(all.checked).toBe(true)
    expect(all.indeterminate).toBe(false)
    select(all)
    expect(seen.at(-1)).toEqual([25])
  })

  it('puts each record’s actions at the end of its row, and spans the empty row over the extra columns', () => {
    const out = render(<Selectable seen={[]} />)
    expect(out.querySelector('tbody tr:nth-child(4) .kui-table-row-actions')?.textContent).toBe('Open User 4')
    act(() =>
      root!.render(<Table columns={columns} dataSource={[]} rowKey="id" rowSelection={{ selectedKeys: [], onChange: () => {} }} rowActions={() => null} />),
    )
    expect(host!.querySelector('.kui-table-empty td')?.getAttribute('colspan')).toBe('5')
    expect(box(host!, 'Select all rows on this page').disabled).toBe(true)
  })
})

describe('SelectionBar', () => {
  it('shows the count and actions, clears with its button and Escape, and is gone with nothing selected', () => {
    let cleared = 0
    const out = render(
      <SelectionBar count={2} onClear={() => (cleared += 1)}>
        <button type="button">Download</button>
      </SelectionBar>,
    )
    const bar = out.querySelector('[role="toolbar"]') as HTMLElement
    expect(bar.getAttribute('aria-label')).toBe('Selection actions')
    expect(bar.querySelector('.kui-selection-bar-count')?.textContent).toBe('2 selected')
    expect(bar.querySelector('.kui-selection-bar-actions')?.textContent).toBe('Download')
    act(() => (bar.querySelector('[aria-label="Clear selection"]') as HTMLButtonElement).click())
    act(() => bar.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(cleared).toBe(2)
    act(() => root!.render(<SelectionBar count={0} onClear={() => {}}>x</SelectionBar>))
    expect(host!.querySelector('[role="toolbar"]')).toBeNull()
  })
})

describe('Pagination', () => {
  it('lists the first, last, and neighbouring pages with gaps', () => {
    expect(pageList(1, 1)).toEqual([1])
    expect(pageList(1, 4)).toEqual([1, 2, 3, 4])
    expect(pageList(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12])
    expect(pageList(3, 12)).toEqual([1, 2, 3, 4, 'gap', 12])
  })

  it('disables the steps at either end and marks the current page', () => {
    const out = render(<Pagination page={1} pageSize={10} total={30} onChange={() => undefined} />)
    expect((out.querySelector('[aria-label="Previous page"]') as HTMLButtonElement).disabled).toBe(true)
    expect(out.querySelector('[aria-current="page"]')?.textContent).toBe('1')
  })
})

describe('display', () => {
  it('draws alerts in their tone with an optional close', () => {
    let closed = false
    const out = render(<Alert tone="danger" title="Payment failed" description="Card declined" onClose={() => (closed = true)} />)
    const alert = out.querySelector('.kui-alert')!
    expect(alert.getAttribute('role')).toBe('alert')
    expect(alert.getAttribute('data-tone')).toBe('danger')
    act(() => (out.querySelector('.kui-alert-close') as HTMLButtonElement).click())
    expect(closed).toBe(true)
  })

  it('draws empty states, results, breadcrumbs, and descriptions', () => {
    const out = render(
      <>
        <Empty />
        <Result status="notFound" title="Page not found" />
        <Breadcrumb items={[{ title: <a href="/users">Users</a> }, { title: 'Ada' }]} />
        <Descriptions columns={2} items={[{ label: 'Email', children: 'ada@example.com' }, { label: 'Notes', children: '—', span: 4 }]} />
      </>,
    )
    expect(out.querySelector('.kui-empty-title')?.textContent).toBe('No data')
    expect(out.querySelector('.kui-result h2')?.textContent).toBe('Page not found')
    expect(out.querySelector('.kui-breadcrumb [aria-current="page"]')?.textContent).toBe('Ada')
    const items = out.querySelectorAll<HTMLElement>('.kui-descriptions-item')
    expect(items[0].textContent).toBe('Emailada@example.com')
    expect(items[1].style.gridColumn).toBe('span 2')
  })
})

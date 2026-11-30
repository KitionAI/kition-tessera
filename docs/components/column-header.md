# ColumnHeader

The header of a list whose rows the kit draws in columns: a click sorts by a column, its edge resizes it, a right-click shows and hides columns.

Category: Data display · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/column-header/)

```ts
import { ColumnHeader } from '@kition/tessera/ui'
```

## When to use

- A project’s list of clips with Name, Media Type, Frame Rate, Duration over ListBox or TreeView rows.
- Any kit-drawn list whose columns are sorted and sized by hand.

## When not to

- Records the kit does not draw itself, paged and filtered: use Table.
- One column: a ListBox needs no header.

## Keyboard

| Keys | What they do |
| --- | --- |
| Enter, Space on a column | Sort by it (`onSort`). |
| Left, Right on a focused edge | Narrow or widen the column by 10px (Shift: 1px). |
| Escape while dragging an edge | Put the width back. |
| Context Menu, Shift+F10 | Open the menu of columns (with `onColumnShown`). |

## Example: A project list: sort, resize, show and hide

The kit holds the columns, their widths and the sort; the header reports. `onSort` gets the column clicked (`aria-sort` and a chevron show the sort given). `onResize` gets the width while an edge is dragged (`final` false) and once let go (`final` true), kept within `minWidth` and `maxWidth`. With `onColumnShown` a right-click opens a menu listing every column with a check that stays open (`required` columns stay); `menuItems` add the kit’s rows. `columnLayout(columns, lead)` gives the rows the same widths (`template` for a CSS grid, `total`), and `scrollLeft` keeps the header over a list scrolled sideways (ListBox’s `onScroll`).

```tsx
import { useState } from 'react'
import { ColumnHeader, ListBox, columnLayout, type ListColumn, type ListSort } from '@kition/tessera/ui'

const CLIPS = [
  { id: 'a', Name: 'interview.mov', Type: 'Movie', Rate: '25 fps', Duration: '00:04:12' },
  { id: 'b', Name: 'b-roll.mp4', Type: 'Movie', Rate: '50 fps', Duration: '00:01:03' },
  { id: 'c', Name: 'logo.png', Type: 'Still', Rate: '', Duration: '00:00:05' },
  { id: 'd', Name: 'music.wav', Type: 'Audio', Rate: '48 kHz', Duration: '00:03:40' },
]
type Clip = (typeof CLIPS)[number]

export default function Demo() {
  const [columns, setColumns] = useState<ListColumn[]>([
    { key: 'Name', label: 'Name', width: 150, required: true },
    { key: 'Type', label: 'Media Type', width: 90 },
    { key: 'Rate', label: 'Frame Rate', width: 80, hidden: true },
    { key: 'Duration', label: 'Duration', width: 90, align: 'end' },
  ])
  const [sort, setSort] = useState<ListSort>({ key: 'Name', descending: false })
  const [scroll, setScroll] = useState(0)
  const layout = columnLayout(columns)
  const sorted = [...CLIPS].sort((a, b) => a[sort.key as keyof Clip].localeCompare(b[sort.key as keyof Clip]) * (sort.descending ? -1 : 1))
  return (
    <div className="demo-frame" style={{ width: 340, display: 'flex', flexDirection: 'column' }}>
      <ColumnHeader
        columns={columns}
        sort={sort}
        lead={8}
        scrollLeft={scroll}
        onSort={(key) => setSort((was) => ({ key, descending: was.key === key ? !was.descending : false }))}
        onResize={(key, width) => setColumns((now) => now.map((column) => (column.key === key ? { ...column, width } : column)))}
        onColumnShown={(key, shown) => setColumns((now) => now.map((column) => (column.key === key ? { ...column, hidden: !shown } : column)))}
        testId="project-header"
      />
      <ListBox
        label="Project"
        selection="multiple"
        rows={sorted.map((clip) => ({
          key: clip.id,
          text: clip.Name,
          // The row's cells take the header's widths.
          label: (
            <span style={{ display: 'grid', gridTemplateColumns: layout.template, width: layout.total }}>
              {layout.columns.map((column) => (
                <span key={column.key} style={{ overflow: 'hidden', textOverflow: 'ellipsis', textAlign: column.align === 'end' ? 'end' : 'start', paddingInline: 6 }}>
                  {clip[column.key as keyof Clip]}
                </span>
              ))}
            </span>
          ),
        }))}
        onScroll={(event) => setScroll(event.currentTarget.scrollLeft)}
        style={{ maxHeight: 160, padding: 0 }}
      />
    </div>
  )
}
```

## ColumnHeader props

A header row over a list the kit draws in columns: sort by a click, resize by a column's edge,
show and hide columns from its menu. It reports; the kit holds the columns' widths, order, shown
state and the sort, and draws the rows (`columnLayout` gives them the same widths).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (required) | `readonly ListColumn[]` |  | The columns, in order (hidden ones included, for the menu). |
| `sort` | `ListSort \| null` |  | The sort shown (`aria-sort` and a chevron on that column); `null` for none. |
| `onSort` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A click on a sortable column. The kit sorts (the same column again usually reverses). |
| `onResize` | `(key: string, width: number, final: boolean) => void` |  | A column's width while its edge is dragged (`final` false; the kit draws it, the rows follow) and once let go (`final` true: keep it). Escape during a drag puts the width it began with back (`final` false) and ends. Left and Right on a focused handle resize by 10px (Shift: 1px). |
| `onColumnShown` | `(key: string, shown: boolean) => void` |  | A column shown or hidden from the header's menu (a right-click on the header, or the Context Menu key): the menu lists every column with a check, and stays open. Without it a right-click calls `onContextMenu` only. |
| `menuItems` | `ReactNode` |  | More rows at the end of the header's menu (Metadata Display…), after a separator. |
| `onContextMenu` | `(key: string \| null, event: ReactMouseEvent) => void` |  | A right-click on the header (`key`: the column under it, or `null`), when the kit opens its own menu instead. |
| `lead` | `number` | `0` | Room before the first column, px: the rows' lead (a label chip, a toggle) that has no header. |
| `height` | `number` |  | The header row's height, px; 24 by default. |
| `scrollLeft` | `number` |  | How far the rows under it are scrolled sideways: the header follows. |
| `label` | `string` |  | The header row's accessible name; "Columns" by default. |
| `menuLabel` | `string` |  | The menu's accessible name and test id; "Columns" and `${testId}-menu` by default. |
| `className` | `string` |  |  |
| `style` | `CSSProperties` |  |  |
| `testId` | `string` |  | On the header; the menu's is `${testId}-menu`, its rows `${testId}-menu-${key}`. |
| `headerRef` | `RefObject<HTMLDivElement \| null>` |  | The header's element. |

## See also

- [Table](table.md): Records in rows and columns: columns say what each shows, dataSource holds the records; pages, pinned columns, loading and empty states.
- [ListBox and TreeView](list-box.md): A list of rows of which one or several are selected: flat (ListBox) or in a hierarchy whose rows open and close (TreeView), with icons, row actions, group headings, editors in rows, rename in place, drops, and only the rows in view drawn.
- [SuggestionList](suggestion-list.md): The rows a field or a document offers while the keyboard stays there: the list never takes the focus, the kit forwards its keys, and the list moves its active row, activates it on Enter or a click, and reports it.
- [Tag](tag.md): A short status or category label on a soft tint of its tone.
- [Alert](alert.md): A message in the page, in its tone, with an optional action or close.
- [Descriptions](descriptions.md): Labelled values of one record, in columns; with Breadcrumb, Avatar, and Divider for a detail page.
- [Empty and Result](empty-result.md): Nothing to show yet, and the outcome of a whole page or flow, each with what to do next.
- [Skeleton](skeleton.md): A placeholder in the shape of content that is loading.
- [Charts](line-chart.md): LineChart and BarChart draw one or more series over ordered categories; PieChart draws parts of a whole, as a pie or a donut. A legend, a readout under the pointer, the chart palette tokens or a colour of yours; height="fill" takes the height of its box.

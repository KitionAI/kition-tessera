# TableSizePicker

Pick a table size by hovering a grid.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/table-size-picker/)

```ts
import { TableSizePicker } from '@kition/tessera/ui'
```

## Keyboard

| Keys | What they do |
| --- | --- |
| Arrows (with keys) | Move between cells, lighting the cells up to the focused one. |
| Enter, Space | Insert the table of the focused size. |

## Example: Insert a table

```tsx
import { useState } from 'react'
import { TableSizePicker } from '@kition/tessera/ui'

export default function Demo() {
  const [picked, setPicked] = useState('')
  return (
    <div className="demo-stack">
      <TableSizePicker onPick={(rows, columns) => setPicked(`${rows} × ${columns}`)} label={(rows, columns) => `${columns} × ${rows} table`} />
      <span>{picked ? `Inserted a ${picked} table` : 'Pick a size'}</span>
    </div>
  )
}
```

## Example: In a menu, by the keys

With `keys` the arrows move between cells and a focused cell lights the grid as the pointer does; `cellRole="menuitem"` names the cells as menu items; `testId` names the cells `${testId}-${row}x${column}`. Every cell carries `data-cell` (`3x4`).

```tsx
import { useState } from 'react'
import { MenuButton, Button, TableSizePicker } from '@kition/tessera/ui'

export default function Demo() {
  const [picked, setPicked] = useState('none')
  return (
    <div className="demo-row">
      <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Table</Button>}>
        <TableSizePicker rows={8} columns={10} keys cellRole="menuitem" testId="insert-table" onPick={(rows, columns) => setPicked(`${rows} × ${columns}`)} label={(rows, columns) => (rows ? `${columns} × ${rows} table` : 'Insert table')} />
      </MenuButton>
      <span>Inserted: {picked}</span>
    </div>
  )
}
```

## Example: A named size label, lit cells, a cell size

`labelTestId` and `labelClassName` name and style the size label; `cellMark="lit"` marks only the lit cells, with `data-lit` (in place of `data-on` on every cell); `cellSize` sets the cells’ size (16px by default).

```tsx
import { useState } from 'react'
import { TableSizePicker } from '@kition/tessera/ui'

export default function Demo() {
  const [inserted, setInserted] = useState<string | null>(null)
  return (
    <div className="demo-stack">
      <TableSizePicker
        rows={8}
        columns={10}
        keys
        cellSize={18}
        cellMark="lit"
        labelTestId="table-size"
        label={(rows, columns) => (rows ? `${rows} × ${columns} Table` : 'Table')}
        onPick={(rows, columns) => setInserted(`${rows} × ${columns}`)}
        testId="table-grid"
      />
      <span>{inserted ? `Inserted ${inserted}` : 'Point at the grid'}</span>
    </div>
  )
}
```

## TableSizePicker props

Choosing a table's size by pointing at a grid of cells (Insert > Table). Each cell carries
`data-cell="row x column"` (`3x4`).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `number` | `8` |  |
| `columns` | `number` | `10` |  |
| `onPick` (required) | `(rows: number, columns: number) => void` |  |  |
| `label` (required) | `(rows: number, columns: number) => string` |  | The label over the grid and each cell's name, for a size (`0, 0` before any cell is lit). |
| `keys` | `boolean` |  | The keyboard: the arrow keys move between cells (and keep their keys from a menu around it), Enter or Space picks, and a focused cell lights the cells up to it, as the pointer does. |
| `cellRole` | `'menuitem'` |  | The cells' role: `menuitem` inside a menu (assistive technology hears menu items); buttons by default. |
| `testId` | `string` |  | The cells' test ids are `${testId}-${row}x${column}` (and the grid's `testId`); `kui-table-${row}x${column}` by default. |
| `labelTestId` | `string` |  | The size label's test id (`div.kui-table-picker-label`). |
| `labelClassName` | `string` |  | Class names added to the size label (a menu heading's look). |
| `cellMark` | `'on' \| 'lit'` | `'on'` | How the lit cells are marked: `on` (the default) sets `data-on="true"` or `"false"` on every cell; `lit` sets `data-lit` on the lit cells only (`[data-lit]` counts them). |
| `cellSize` | `number` |  | A cell's size, px: 16 by default. |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; it collapses to Single line, and a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

# ReferencePointPicker

Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/reference-point-picker/)

```ts
import { ReferencePointPicker } from '@kition/tessera/ui'
```

## When to use

- Beside X, Y, W and H in a transform panel or a Move and Scale dialog: which point the numbers are of.

## When not to

- A choice of alignment that applies at once (align left, centre): use Segmented.

## Keyboard

| Keys | What they do |
| --- | --- |
| Left, Right, Up, Down | Choose the next point that way, within the box. |
| Home, End | Choose the top left or the bottom right point. |

## Example: X and Y of the point chosen

A radio group: each point a `radio` (`aria-checked`), named by Tessera (“Top left”, “Center”) or `pointLabel`, its test id `${testId}-${point}`; points go row by row, 0 top left to 8 bottom right. `size` sets a point’s size, `tooltip="none"` leaves the tooltips to the kit.

```tsx
import { useState } from 'react'
import { NumberField, ReferencePointPicker, type ReferencePoint } from '@kition/tessera/ui'

export default function Demo() {
  const [point, setPoint] = useState<ReferencePoint>(0)
  const [box] = useState({ x: 40, y: 20, width: 120, height: 80 })
  // X and Y of the point chosen on the box.
  const x = box.x + ((point % 3) * box.width) / 2
  const y = box.y + (Math.floor(point / 3) * box.height) / 2
  return (
    <div className="demo-row">
      <ReferencePointPicker value={point} onChange={setPoint} label="Reference point" testId="ref" />
      <NumberField label="X" value={x} size="2xs" width={88} onChange={() => {}} />
      <NumberField label="Y" value={y} size="2xs" width={88} onChange={() => {}} />
    </div>
  )
}
```

## ReferencePointPicker props

Nine points of a box to transform from, as design tools draw beside X, Y, W and H: a radio
group (`role="radiogroup"`, each point a `radio`), one tab stop, the arrows moving the choice.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `ReferencePoint` |  | The point chosen (0–8, row by row). |
| `onChange` (required) | `(point: ReferencePoint) => void` |  |  |
| `label` (required) | `string` |  | The group's accessible name ("Reference point"). |
| `pointLabel` | `(point: ReferencePoint) => string` |  | A point's name and tooltip; Tessera's ("Top left", "Center") by default. |
| `disabled` | `boolean` |  |  |
| `size` | `number` |  | A point's size, px: 12 by default. |
| `tooltip` | `TooltipMode`: `'none'`, `'title'` | `'title'` | `title` (the default) shows each point's name as the platform's tooltip; `none` leaves it to the kit. |
| `testId` | `string` |  | The group's test id; each point's is `${testId}-${point}`. |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; it collapses to Single line, and a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

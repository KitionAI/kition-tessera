# Ribbon

Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/ribbon/)

```ts
import { RibbonGroup, RibbonButton, RibbonSplit, RibbonSplitArrow, RibbonStack, RibbonRow, RibbonItem, RibbonGroupPanel } from '@kition/tessera/ui'
```

## When to use

- A kit’s Home, Insert, Format tabs.

## Example: Home tab

Give each group an icon: it is the button the group collapses to when the ribbon has no room.

```tsx
import { useState } from 'react'
import { ColorGrid, MenuButton, RibbonButton, RibbonGroup, RibbonStack } from '@kition/tessera/ui'
import { BoldIcon, ClipboardPasteIcon, CopyIcon, ItalicIcon, LayersIcon, ScissorsIcon, SquareIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [bold, setBold] = useState(false)
  const [fill, setFill] = useState('#5645d4')
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Clipboard">
        <RibbonButton icon={ClipboardPasteIcon} label="Paste" size="large" />
        <RibbonStack>
          <RibbonButton icon={ScissorsIcon} label="Cut" />
          <RibbonButton icon={CopyIcon} label="Copy" />
        </RibbonStack>
      </RibbonGroup>
      <RibbonGroup label="Font">
        <RibbonStack>
          <RibbonButton icon={BoldIcon} label="Bold" size="icon" pressed={bold} onClick={() => setBold(!bold)} />
          <RibbonButton icon={ItalicIcon} label="Italic" size="icon" />
        </RibbonStack>
      </RibbonGroup>
      <RibbonGroup label="Fill">
        <MenuButton trigger={({ toggle }) => <RibbonButton icon={SquareIcon} label="Fill" swatch={fill} onClick={toggle} />}>
          <ColorGrid onPick={setFill} />
        </MenuButton>
      </RibbonGroup>
      <RibbonGroup label="Arrange">
        <RibbonButton icon={LayersIcon} label="Layers" size="large" />
      </RibbonGroup>
    </div>
  )
}
```

## Example: Split buttons

RibbonSplit holds the main button and a RibbonSplitArrow: beside a small button, below a large one.

```tsx
import { useState } from 'react'
import { ColorGrid, MenuButton, RibbonButton, RibbonGroup, RibbonSplit, RibbonSplitArrow } from '@kition/tessera/ui'
import { BaselineIcon, CrosshairIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [color, setColor] = useState('#FF0000')
  const [focus, setFocus] = useState(false)
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Font">
        <RibbonSplit testId="font-color">
          <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch={color} onClick={() => undefined} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} />}>
            <ColorGrid selected={color} onPick={setColor} />
          </MenuButton>
        </RibbonSplit>
      </RibbonGroup>
      <RibbonGroup label="View">
        <RibbonSplit size="large">
          <RibbonButton icon={CrosshairIcon} label="Focus" size="large" pressed={focus} onClick={() => setFocus(!focus)} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Focus colours" open={open} onClick={toggle} />}>
            <ColorGrid colors={['#FFF2CC', '#DEEBF6', '#E2EFD9']} onPick={() => setFocus(true)} />
          </MenuButton>
        </RibbonSplit>
      </RibbonGroup>
    </div>
  )
}
```

## Example: A button that opens a panel

`dropdown` draws a chevron beside a large button’s icon (as a collapsed group’s button) or after a small button’s label; give it `aria-haspopup` and `aria-expanded`.

```tsx
import { useRef, useState } from 'react'
import { DropPanel, RibbonButton, RibbonGroup } from '@kition/tessera/ui'
import { EllipsisIcon, ShapesIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Draw">
        <span ref={anchor} style={{ display: 'inline-flex' }}>
          <RibbonButton icon={EllipsisIcon} label="More" size="large" dropdown aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)} />
        </span>
        <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="More drawing tools">
          <div style={{ padding: 12 }}>Spline, ellipse, donut, revision cloud…</div>
        </DropPanel>
        <RibbonButton icon={ShapesIcon} label="Shapes" dropdown aria-haspopup="menu" />
      </RibbonGroup>
    </div>
  )
}
```

## Example: A group in a kit’s own drop-down

`RibbonGroupPanel` draws a group’s content whole, at full size, with its name under it, as a one-row ribbon’s chevron does: for a drop-down the kit opens itself.

```tsx
import { useRef, useState } from 'react'
import { DropPanel, RibbonButton, RibbonGroupPanel } from '@kition/tessera/ui'
import { TextAlignCenterIcon, TextAlignEndIcon, TextAlignStartIcon, ChevronDownIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={anchor} style={{ display: 'inline-flex' }}>
      <RibbonButton icon={ChevronDownIcon} label="Paragraph" aria-expanded={open} onClick={() => setOpen((was) => !was)} />
      <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="Paragraph">
        <RibbonGroupPanel label="Paragraph">
          <RibbonButton icon={TextAlignStartIcon} label="Align left" />
          <RibbonButton icon={TextAlignCenterIcon} label="Center" />
          <RibbonButton icon={TextAlignEndIcon} label="Align right" />
        </RibbonGroupPanel>
      </DropPanel>
    </span>
  )
}
```

## RibbonGroup props

A ribbon group. With an `id` (`group:<tab>/<group>`, or an engine menu path `menu:<Menu>/<Group>`
for groups built from commands) it follows the UI configuration and ends with the host's
buttons for it. In the one-row ribbon (`line`) it shows its primary items and a popover with the rest; `icon`
marks the one button a group without primary items becomes there, and the button a Classic
group collapses to when the ribbon has no room for it (`RibbonFit`).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | `string` |  |  |
| `label` (required) | `string` |  |  |
| `icon` | `IconComponent` |  |  |
| `children` (required) | `ReactNode` |  |  |

## RibbonButton props

A ribbon command: an icon over or beside its label. Its ref reaches the button (a `MenuButton`'s
or a `TooltipTrigger`'s child); `className` adds to `kui-ribbon-button`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `IconComponent` |  |  |
| `label` (required) | `string` |  |  |
| `size` | `'large' \| 'small' \| 'icon'` | `'small'` |  |
| `pressed` | `boolean` |  |  |
| `swatch` | `string` |  | A colored mark under the icon (font color, fill). |
| `primary` | `boolean` |  | Shown, small, in the one-row ribbon (`line`); the group's other items wait in its popover. |
| `lineLabel` | `boolean` |  | In the one-row ribbon (`line`), keep the label beside the icon; a primary item with an icon otherwise shows the icon alone there (its label stays its name and tooltip). |
| `iconSize` | `number` |  | The icon's size in px; by default 28 for a large button, 16 otherwise. |
| `dropdown` | `boolean` |  | It opens something (a panel, a gallery, a menu): a chevron (`kui-ribbon-button-chevron`) beside a large button's icon, as a collapsed group's button draws it, or after a small one's label. Give it `aria-haspopup` and `aria-expanded` as what it opens needs. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## RibbonSplit props

A split button in a ribbon: its main button (a `RibbonButton` that acts at once, as Font Color
applies the last colour) and a `RibbonSplitArrow` that opens the choices, usually as the trigger
of a `MenuButton`. Beside a small or icon button the arrow is a narrow part on its right; under a
large one it is a strip below, as Office and WPS draw them. `size` is the main button's: the
split follows the size that button is drawn at (the one-row ribbon and a ribbon giving way draw a
large one small). For the one-row ribbon (`line`), give the split `primary` and its main button and arrow
too.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `'large' \| 'small' \| 'icon'` | `'small'` |  |
| `primary` | `boolean` |  |  |
| `className` | `string` |  |  |
| `children` (required) | `ReactNode` |  |  |
| `testId` | `string` |  |  |

## RibbonSplitArrow props

The arrow part of a split button (`RibbonSplit`), or any small arrow that opens a menu beside
a control (a tab's menu): a narrow button with a 12px chevron, as tall as the ribbon row.
Outside a `RibbonSplit` it is a 16px square.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Its accessible name and tooltip ("Font Color: more colours"). |
| `open` | `boolean` |  | Whether what it opens is open (`aria-expanded`, drawn pressed). |
| `primary` | `boolean` |  | Shown in the one-row ribbon (`line`), with the split's main button. |
| `popup` | `'menu' \| 'dialog' \| 'listbox' \| 'grid'` | `'menu'` | What it opens, for assistive technology (`aria-haspopup`); a menu by default. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## RibbonStack props

Small buttons stacked in up to three rows; in a one-row ribbon group, its primary buttons in the row.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |

## RibbonRow props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |

## RibbonItem props

Any content in a ribbon group that is not a ribbon button (a field, a gallery): `primary` shows
it in the one-row ribbon (`line`) too; otherwise it waits in the group's popover there.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `primary` | `boolean` |  |  |
| `children` (required) | `ReactNode` |  |  |

## RibbonGroupPanel props

A ribbon group's content shown whole, at full size, with its name under it: what the one-row ribbon's
chevron and a collapsed Classic group open in their panel. For a kit's own drop-down that shows
a group (put it in a `DropPanel`); a group in the ribbon itself is `RibbonGroup`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | `string` |  | The group's id (`group:<tab>/<group>`): the host's buttons for it are drawn at its end. |
| `label` (required) | `string` |  | The group's name, under its content. |
| `disabled` | `boolean` | `false` | Every control in it disabled (a `fieldset`). |
| `children` (required) | `ReactNode` |  |  |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

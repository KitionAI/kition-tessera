# Gallery

A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/gallery/)

```ts
import { Gallery } from '@kition/tessera/ui'
```

## When to use

- A Symbol dialog’s characters, a special-character list as cells, a shapes gallery in a ribbon menu.
- Style or layout thumbnails, with a corner action that deletes the kit’s own (`removable`) and a mark on the default one.

## When not to

- Rows of text to select: use ListBox.
- Colours: use ColorGrid.
- A table’s rows and columns: use TableSizePicker.

## Keyboard

| Keys | What they do |
| --- | --- |
| Left, Right, Up, Down | Move between cells (across a row, and down a column of `columns`, or of what the grid drew); a disabled cell is passed over. With `group`, past the edge into the next or previous gallery of the group, at the same column. |
| Escape (during a pointer drag) | Cancel the drag. |
| Home, End | The first and the last cell. |
| Enter, Space | Pick the cell. |
| Delete, Backspace | Remove a `removable` cell (`onRemove`). |
| Context Menu, Shift+F10 | The kit’s menu for the cell (`onContextMenu`). |

## Example: A symbol table

One tab stop, on the selected cell or the first; a click or Enter picks (`onPick`), a double-click inserts (`onActivate`), a right-click opens the kit’s menu, not the browser’s. Each cell is named by its `label` (also its tooltip, unless `title` or `tooltip="none"`), with its `testId` and `data-*`.

```tsx
import { useState } from 'react'
import { Gallery, ContextMenu, MenuItem, type ContextMenuPoint } from '@kition/tessera/ui'

const SYMBOLS = '§¶©®™°±×÷µ←↑→↓↔√∞≈≠≤≥∑∏∫'.split('')

export default function Demo() {
  const [chosen, setChosen] = useState<string | null>('©')
  const [inserted, setInserted] = useState('')
  const [menu, setMenu] = useState<{ at: ContextMenuPoint; key: string } | null>(null)
  return (
    <div className="demo-stack">
      <Gallery
        label="Symbols"
        columns={8}
        cellSize={30}
        selected={chosen}
        items={SYMBOLS.map((glyph) => ({ key: glyph, glyph, label: `U+${glyph.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')} ${glyph}`, data: { symbol: glyph } }))}
        onPick={(key) => setChosen(key)}
        onActivate={(key) => setInserted((text) => text + key)}
        onContextMenu={(key, event) => setMenu({ key, at: 'clientX' in event ? { x: event.clientX, y: event.clientY } : { x: 40, y: 40 } })}
        testId="symbols"
      />
      <span>Inserted: {inserted || 'double-click a symbol'}</span>
      <ContextMenu at={menu?.at ?? null} onClose={() => setMenu(null)} label="Symbol">
        <MenuItem label="Insert" onSelect={() => menu && setInserted((text) => text + menu.key)} />
      </ContextMenu>
    </div>
  )
}
```

## Example: Template cards with their own buttons, filling the row

`cell="card"` makes each cell a focusable card whose content holds its own buttons: the item’s `body` under its preview, its `actions` over the preview while the card is hovered or holds the focus. A press on those buttons is theirs; a click, Enter or Space on the card picks it. `cellSize` and `gap` take CSS lengths (`height: 'auto'` for cards as tall as their content), and `fill` stretches the cells to fill each row.

```tsx
import { useState } from 'react'
import { Button, Gallery } from '@kition/tessera/ui'

const TEMPLATES = [
  { id: 'crm', name: 'Client CRM', about: 'Contacts, deals and their stages.', color: '#5645d4' },
  { id: 'tasks', name: 'Tasks', about: 'A team’s work by owner and due date.', color: '#2f9e44' },
  { id: 'inventory', name: 'Inventory', about: 'Stock by place, with reorder levels.', color: '#e8590c' },
  { id: 'events', name: 'Events', about: 'Dates, places and who comes.', color: '#1c7ed6' },
]

export default function Demo() {
  const [chosen, setChosen] = useState<string | null>('crm')
  const [used, setUsed] = useState<string | null>(null)
  return (
    <div className="demo-stack" style={{ maxWidth: 640 }}>
      <Gallery
        label="Templates"
        cell="card"
        fill
        cellSize={{ width: 180, height: 'auto' }}
        gap={16}
        selected={chosen}
        onPick={(key) => setChosen(key)}
        onActivate={(key) => setUsed(key)}
        items={TEMPLATES.map((template) => ({
          key: template.id,
          label: template.name,
          title: null,
          testId: `template-${template.id}`,
          preview: <span style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', background: `color-mix(in srgb, ${template.color} 18%, var(--kit-surface))` }} />,
          body: (
            <>
              <strong>{template.name}</strong>
              <span style={{ color: "var(--kit-text-muted)" }}>{template.about}</span>
            </>
          ),
          actions: (
            <>
              <Button size="xs" variant="secondary" onClick={() => setChosen(template.id)}>Preview</Button>
              <Button size="xs" variant="primary" onClick={() => setUsed(template.id)}>Use</Button>
            </>
          ),
        }))}
      />
      <span style={{ color: "var(--kit-text-muted)" }}>{used ? `Using ${used}` : 'Hover a card for Preview and Use; a double-click uses it.'}</span>
    </div>
  )
}
```

## Example: Shape groups as one grid, pages dragged into order

Galleries with the same `group` are one grid for the arrows. `selected` takes several keys (the kit picks with Shift and Ctrl/Cmd from `onPick`’s event). `pointerDrag` drags the selection (or the pressed cell) to a place before or after a cell, which `resolveDrop` and `canDrop` may change or refuse; `live` moves the other cells aside, `preview` draws a copy under the pointer and `scrollDelay` waits at an edge before it scrolls.

```tsx
import { useState } from 'react'
import { Gallery } from '@kition/tessera/ui'
import { CircleIcon, MinusIcon, SquareIcon, TriangleIcon, StarIcon, HexagonIcon, ArrowRightIcon, SlashIcon } from '@kition/tessera/icons/react'

const LINES = [
  { key: 'line', label: 'Line', icon: MinusIcon },
  { key: 'arrow', label: 'Arrow', icon: ArrowRightIcon },
  { key: 'slash', label: 'Diagonal', icon: SlashIcon },
]
const SHAPES = [
  { key: 'rect', label: 'Rectangle', icon: SquareIcon },
  { key: 'oval', label: 'Oval', icon: CircleIcon },
  { key: 'triangle', label: 'Triangle', icon: TriangleIcon },
  { key: 'star', label: 'Star', icon: StarIcon },
  { key: 'hexagon', label: 'Hexagon', icon: HexagonIcon },
]

export default function Demo() {
  const [pages, setPages] = useState(['1', '2', '3', '4', '5', '6'])
  const [selected, setSelected] = useState<string[]>(['2'])
  const pick = (key: string, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => {
    if (event.metaKey || event.ctrlKey) setSelected((was) => (was.includes(key) ? was.filter((one) => one !== key) : [...was, key]))
    else if (event.shiftKey && selected.length) {
      const [from, to] = [pages.indexOf(selected[0]), pages.indexOf(key)].sort((a, b) => a - b)
      setSelected(pages.slice(from, to + 1))
    } else setSelected([key])
  }
  return (
    <div className="demo-stack">
      <div className="demo-stack" style={{ gap: 4 }}>
        <span style={{ color: "var(--kit-text-muted)" }}>Lines</span>
        <Gallery label="Lines" group="shapes" cellRole="menuitem" columns={4} cellSize={26} items={LINES} />
        <span style={{ color: "var(--kit-text-muted)" }}>Basic shapes</span>
        <Gallery label="Basic shapes" group="shapes" cellRole="menuitem" columns={4} cellSize={26} items={SHAPES} />
      </div>
      <Gallery
        label="Pages"
        columns={6}
        cellSize={{ width: 48, height: 64 }}
        gap={8}
        selected={selected}
        onPick={(key, event) => pick(key, event)}
        items={pages.map((page) => ({ key: page, label: `Page ${page}`, glyph: page }))}
        pointerDrag={{
          live: true,
          scrollDelay: 350,
          preview: (drag) => <span className="kui-badge">{drag.keys.length === 1 ? 'Page' : `${drag.keys.length} pages`}</span>,
          onDrop: (target, drag) =>
            setPages((was) => {
              const rest = was.filter((page) => !drag.keys.includes(page))
              const at = target.key === null ? rest.length : rest.indexOf(target.key) + (target.position === 'after' ? 1 : 0)
              return [...rest.slice(0, at), ...was.filter((page) => drag.keys.includes(page)), ...rest.slice(at)]
            }),
        }}
      />
    </div>
  )
}
```

## Example: Table styles in a menu, one of the kit’s own to delete

`preview` draws anything in a cell of `cellSize`; `cellRole="button"` makes cells toggle buttons (`aria-pressed`), `menuitem` menu rows. The corner action of a `removable` cell is its own button, which does not close the menu; a pick does.

```tsx
import { useState } from 'react'
import { Gallery, MenuButton, Button } from '@kition/tessera/ui'
import { StarIcon } from '@kition/tessera/icons/react'

const tint = (color: string) => (
  <span style={{ display: 'grid', gridTemplateRows: 'repeat(4, 1fr)', gap: 1, width: '100%', height: '100%' }}>
    <span style={{ background: color }} />
    <span style={{ background: `color-mix(in srgb, ${color} 25%, transparent)` }} />
    <span />
    <span style={{ background: `color-mix(in srgb, ${color} 25%, transparent)` }} />
  </span>
)

export default function Demo() {
  const [styles, setStyles] = useState(['Light 1', 'Medium 2', 'Dark 3', 'My style'])
  const [current, setCurrent] = useState('Medium 2')
  const colors: Record<string, string> = { 'Light 1': '#9aa5b1', 'Medium 2': '#5645d4', 'Dark 3': '#1a1a1a', 'My style': '#18794e' }
  return (
    <MenuButton portal trigger={({ toggle }) => <Button size="xs" onClick={toggle}>Table styles ▾</Button>}>
      <Gallery
        label="Table styles"
        cellRole="button"
        cellSize={{ width: 56, height: 40 }}
        gap={4}
        selected={current}
        onPick={(key) => setCurrent(key)}
        onRemove={(key) => setStyles((all) => all.filter((name) => name !== key))}
        items={styles.map((name) => ({ key: name, label: name, preview: tint(colors[name]), removable: name === 'My style', mark: name === 'Medium 2' ? <StarIcon size={10} /> : undefined }))}
      />
    </MenuButton>
  )
}
```

## Example: Clips of their own shape, dragged out

`flow` gives each cell its item’s `width`; `onDragStart` makes the cells draggable with the platform’s drag and drop, carrying the selection.

```tsx
import { useState } from 'react'
import { Gallery } from '@kition/tessera/ui'

const CLIPS = [
  { key: 'a', label: 'Interview.mov', width: 128 },
  { key: 'b', label: 'Phone.mp4', width: 40 },
  { key: 'c', label: 'Drone.mov', width: 128 },
  { key: 'd', label: 'Logo.png', width: 72 },
  { key: 'e', label: 'Square.mp4', width: 72 },
]

export default function Demo() {
  const [chosen, setChosen] = useState<string[]>(['a'])
  const [dropped, setDropped] = useState('Drag clips here')
  return (
    <div className="demo-stack">
      <Gallery
        label="Clips"
        flow
        cellSize={{ width: 72, height: 72 }}
        gap={6}
        selected={chosen}
        onPick={(key, event) => setChosen((was) => (event.shiftKey || event.metaKey || event.ctrlKey ? (was.includes(key) ? was.filter((one) => one !== key) : [...was, key]) : [key]))}
        items={CLIPS.map((clip) => ({ key: clip.key, label: clip.label, width: clip.width, preview: <span>{clip.label}</span> }))}
        onDragStart={(_key, event, keys) => event.dataTransfer.setData('text/plain', keys.join(','))}
      />
      <div
        className="demo-target"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          setDropped(`Dropped: ${event.dataTransfer.getData('text/plain')}`)
        }}
      >
        {dropped}
      </div>
    </div>
  )
}
```

## Example: Two thousand pages

`virtual` draws only the rows in view: give the gallery a height, and a `cellSize` and `gap` in px.

```tsx
import { useState } from 'react'
import { Gallery } from '@kition/tessera/ui'

const PAGES = Array.from({ length: 2000 }, (_, at) => ({ key: `p${at + 1}`, label: `Page ${at + 1}`, preview: <span>{at + 1}</span> }))

export default function Demo() {
  const [chosen, setChosen] = useState('p1')
  return <Gallery label="Pages" items={PAGES} virtual columns={1} cellSize={{ width: 120, height: 80 }} gap={8} selected={chosen} onPick={setChosen} style={{ height: 280 }} />
}
```

## Example: A project panel’s icon view

`keepFocus` picks on a press but leaves the keyboard where it was (with platform drags it is given back), `keys={false}` leaves the arrows to the editor, `cellDrop` makes cells drop targets of the platform’s drag and drop (`data-drop="inside"`), `onRangeChange` says which cells are drawn, and `handle.scrollTo` brings one into view. `onKeyDown` and `onNavigate` hear a cell’s keys first and the arrows’ moves; `pointerDrag.onMove` follows a drag outside the gallery; `resolveDrop` may answer `inside`.

```tsx
import { useRef, useState } from 'react'
import { Button, Gallery, type GalleryHandle } from '@kition/tessera/ui'

const ITEMS = [
  { key: 'bin-a', label: 'Bin A', bin: true },
  { key: 'bin-b', label: 'Bin B', bin: true },
  ...Array.from({ length: 10 }, (_, index) => ({ key: `clip-${index + 1}`, label: `Clip ${index + 1}.mov`, bin: false })),
]

export default function Demo() {
  const [chosen, setChosen] = useState<string[]>(['clip-1'])
  const [said, setSaid] = useState('A press picks; the keyboard stays on the editor (the frame).')
  const strip = useRef<GalleryHandle>(null)
  return (
    <div className="demo-stack">
      <div
        tabIndex={0}
        className="demo-frame"
        data-testid="demo-editor"
        onKeyDown={(event) => {
          if (event.key.startsWith('Arrow')) setSaid(`The editor heard ${event.key}`)
        }}
      >
        <Gallery
          label="Project"
          testId="demo-icons"
          data={{ view: 'icons' }}
          cell="card"
          keepFocus
          keys={false}
          cellSize={{ width: 96, height: 72 }}
          gap={6}
          style={{ maxHeight: 180, overflow: 'auto' }}
          selected={chosen}
          onPick={(key, event) => setChosen((was) => (event.shiftKey || event.metaKey || event.ctrlKey ? [...new Set([...was, key])] : [key]))}
          onContextMenu={(key) => setSaid(`Menu for ${key}; the focus did not move`)}
          onDragStart={(_key, event, keys) => event.dataTransfer.setData('text/plain', keys.join(','))}
          cellDrop={{
            canDrop: (key) => key.startsWith('bin-'),
            onDrop: (key, event) => setSaid(`Dropped ${event.dataTransfer.getData('text/plain') || 'files'} on ${key}`),
          }}
          onRangeChange={(from, to) => setSaid(`Drawing cells ${from}–${to - 1}`)}
          handle={strip}
          items={ITEMS.map((item) => ({ key: item.key, label: item.label, draggable: !item.bin, preview: <span>{item.bin ? '📁' : '▶'}</span>, body: <span>{item.label}</span> }))}
        />
      </div>
      <div className="demo-row">
        <Button size="sm" onClick={() => strip.current?.scrollTo('clip-10')}>
          Scroll to Clip 10
        </Button>
        <span style={{ color: 'var(--kit-text-muted)' }} data-testid="demo-icons-said">
          {said}
        </span>
      </div>
    </div>
  )
}
```

## Gallery props

A grid of cells, each a character, an icon or a preview, to pick one from: Up, Down, Left and
Right move between cells (one tab stop, on the selected cell or the first), Home and End to the
ends, Enter or Space picks, Delete removes a `removable` cell, the Context Menu key opens the
kit's menu. A cell's corner action (`removable`) is its own button, outside the cell's.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `readonly GalleryItem[]` |  |  |
| `label` (required) | `string` |  | The grid's accessible name. |
| `selected` | `string \| null \| readonly string[]` |  | The selected cell's key (`aria-selected`, `aria-pressed` or `aria-checked`, and `data-selected`); several keys for a multiple selection (the kit picks with Shift and Ctrl/Cmd from `onPick`'s event; a list's `aria-multiselectable`). |
| `onPick` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A click on a cell, or Enter or Space on it. |
| `onActivate` | `(key: string, event: ReactMouseEvent) => void` |  | A double-click on a cell (insert the symbol, apply and close). |
| `onContextMenu` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A right-click on a cell, or the Context Menu key or Shift+F10 on it; the browser's menu does not open. |
| `onRemove` | `(key: string) => void` |  | The corner action of a `removable` cell, or Delete on it. |
| `removeLabel` | `(item: GalleryItem) => string` |  | The corner action's accessible name; "Remove {label}" by default. |
| `onHover` | `(key: string \| null) => void` |  | The pointer or the keys came onto a cell (`null`: off the grid): a live preview. |
| `columns` | `number` |  | Columns; without it the grid fills its width with cells and counts the columns it drew. |
| `cellSize` | `Length \| { width: Length; height: Length }` | `32` | A cell's size: a number for a square (px), or a width and height (a thumbnail); px or any CSS length (`'4.5rem'`, `'calc(50% - 4px)'`). 32 by default. |
| `fill` | `boolean` |  | The cells stretch to fill each row: as many columns as fit at `cellSize`'s width at least (or `columns` of them), sharing the room left over, so a narrow pane has no gap at its end. |
| `gap` | `Length` | `2` | The space between cells, px or any CSS length (2 by default). |
| `group` | `string` |  | Galleries given the same group (shape groups under their headings) are one grid for the arrow keys: Down past the last row goes on into the next gallery at the same column, Up past the first into the one before, Right at the end and Left at the start to the next and previous one. |
| `cell` | `'button' \| 'card'` | `'button'` | What a cell is: a `button` (the default) holding its preview, or a `card`: a focusable cell (`div.kui-gallery-item[data-card]`) whose content may hold its own buttons, with the item's `body` under its preview and `actions` over it (a template's card with Preview and Use; a record's card). |
| `pointerDrag` | `GalleryPointerDragOptions` |  | Cells dragged with the pointer and let go where the kit says (`GalleryPointerDragOptions`). |
| `onDragStart` | `(key: string, event: ReactDragEvent<HTMLElement>, keys: string[]) => void` |  | Cells dragged out with the platform's drag and drop (to a timeline, another panel, another window): each usable cell is `draggable`, and its drag starts here, with the cells it carries (the selected ones when it is one of them, else it alone); put the kit's data on `event.dataTransfer`. Not together with `pointerDrag` (which then wins). The moving cells carry `data-dragging` until `onDragEnd`. |
| `onDragEnd` | `(key: string, event: ReactDragEvent<HTMLElement>) => void` |  | A drag from `onDragStart` ended, dropped anywhere or cancelled (`event.dataTransfer.dropEffect` says which). |
| `flow` | `boolean` | `false` | Cells in rows that wrap, each as wide as its item's `width` (`cellSize`'s width by default), all as tall as `cellSize`'s height: thumbnails of different shapes. Up and Down go to the nearest cell in the row above or below. `columns` and `fill` do not apply. |
| `virtual` | `boolean` | `false` | Only the rows in view are drawn (and a few around them), so a strip of thousands of thumbnails scrolls as one of tens. The gallery is the box that scrolls: give it a height (`style`, `className`). Needs a `cellSize` and `gap` in px; `columns`, or as many as fit its width. The cells' `aria-posinset` and `aria-setsize` say where they are. Not with `flow`; a `live` drag moves nothing aside in it. |
| `cellRole` | `GalleryCellRole`: `'button'`, `'menuitem'`, `'option'` | `'option'` |  |
| `tooltip` | `TooltipMode`: `'none'`, `'title'` | `'title'` | `none`: no native tooltips (the kit draws its own from `aria-label`). |
| `disabled` | `boolean` |  |  |
| `className` | `string` |  |  |
| `style` | `CSSProperties` |  |  |
| `testId` | `string` |  |  |
| `uiId` | `string` |  |  |
| `data` | `Record<string, string \| number \| boolean \| undefined>` |  | `data-*` attributes on the gallery, named without the prefix: `{ view: 'icons' }` is `data-view="icons"`. |
| `keepFocus` | `boolean` | `false` | A press on a cell picks it but leaves the keyboard where it was (the editor's canvas, its timeline), as a panel beside the work does; a right-click does not focus it either. A cell reached with Tab still takes the keys. With platform drags (`onDragStart`), where preventing the press would stop the drag, the keyboard is given back to what had it as the press began. Off by default. |
| `keys` | `boolean` | `true` | `false`: the cells take no keys (the arrows, Home, End, Enter, Space, Delete, the Context Menu key reach the editor, which moves its own selection). True by default. |
| `onKeyDown` | `(key: string, event: ReactKeyboardEvent<HTMLElement>) => void` |  | A key on a cell, before the gallery's own: `event.preventDefault()` keeps the gallery from acting on it (Delete with no corner action, Ctrl/Cmd+A, Escape: the kit's). |
| `onNavigate` | `(key: string, event: ReactKeyboardEvent<HTMLElement>) => void` |  | The arrows, Home or End moved the keyboard to the cell `key` (with Shift held, a kit extends its selection). |
| `cellDrop` | `GalleryCellDrop` |  | Each cell a target of the platform's drag and drop (a bin taking clips and files). |
| `handle` | `Ref<GalleryHandle>` |  | Scrolls to and focuses a cell from the kit (a thumbnail strip following the page shown). |
| `onRangeChange` | `(from: number, to: number) => void` |  | The cells drawn changed: from index `from` up to (not including) `to` of `items` (all of them unless `virtual`); a kit draws thumbnails for those only. |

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
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

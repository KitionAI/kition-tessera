# Panel parts

Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/panel-parts/)

```ts
import { EyeButton, RenameField, PanelFooter, Thumbnail, Panel, PanelSection } from '@kition/tessera/ui'
```

## When to use

- Layers, tracks, pages panels.

## When not to

- The list itself, its selection, keys and drops: use ListBox or TreeView (which rename with RenameField).

## Example: A layer row

```tsx
import { useState } from 'react'
import { EyeButton, PanelFooter, RenameField } from '@kition/tessera/ui'

export default function Demo() {
  const [visible, setVisible] = useState(true)
  const [locked, setLocked] = useState(false)
  const [name, setName] = useState('Background')
  const [editing, setEditing] = useState(false)
  return (
    <div className="demo-frame" style={{ width: 280 }}>
      <div className="demo-layer-row">
        <EyeButton visible={visible} label={`Show ${name}`} onPress={() => setVisible(!visible)} />
        <EyeButton kind="lock" visible={locked} label={`Lock ${name}`} onPress={() => setLocked(!locked)} />
        {editing ? (
          <RenameField value={name} label="Layer name" onChange={setName} onDone={() => setEditing(false)} />
        ) : (
          <span onDoubleClick={() => setEditing(true)}>{name}</span>
        )}
      </div>
      <div className="demo-layer-row">
        <EyeButton visible={false} inherited label="Show Shadow (hidden with its group)" onPress={() => undefined} />
        <EyeButton kind="lock" visible={false} inherited label="Lock Shadow (locked with its group)" onPress={() => undefined} />
        <span>Shadow</span>
      </div>
      <PanelFooter start={<span>2 layers</span>} end={<span>Double-click to rename</span>} />
    </div>
  )
}
```

## Example: Buttons above a panel’s header, an inspector’s sections

Panel’s `top` draws content above its header (the buttons choosing what it shows) and `headerProps` puts attributes on the header. PanelSection is an inspector’s section: a 40px header with its title, `extra` beside it and icon `actions` at its end, over its fields; an `empty` section’s title is muted and a press on its header runs `onEmptyPress`.

```tsx
import { useState } from 'react'
import { IconButton, NumberField, Panel, PanelSection } from '@kition/tessera/ui'
import { FileTextIcon, LayersIcon, MinusIcon, PlusIcon, SearchIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [shown, setShown] = useState('pages')
  const [effects, setEffects] = useState<string[]>([])
  const [opacity, setOpacity] = useState(100)
  return (
    <div style={{ display: 'flex', gap: 16, height: 300 }}>
      <Panel
        side="left"
        width={200}
        title={shown === 'pages' ? 'Pages' : shown === 'layers' ? 'Layers' : 'Search'}
        top={
          <div className="demo-row" role="tablist" aria-label="Panels" style={{ gap: 2, padding: 4 }}>
            {[
              { key: 'pages', icon: FileTextIcon, label: 'Pages' },
              { key: 'layers', icon: LayersIcon, label: 'Layers' },
              { key: 'search', icon: SearchIcon, label: 'Search' },
            ].map((tab) => (
              <IconButton key={tab.key} icon={tab.icon} label={tab.label} size="2xs" pressed={shown === tab.key} onClick={() => setShown(tab.key)} />
            ))}
          </div>
        }
        headerProps={{ 'data-testid': 'panel-header' }}
      >
        <p style={{ padding: 12 }}>The {shown} panel</p>
      </Panel>
      <div style={{ width: 240, border: '1px solid var(--kit-border)', borderRadius: 8 }}>
        <PanelSection title="Layer">
          <NumberField label="Opacity" unit="%" min={0} max={100} value={opacity} onChange={(next) => setOpacity(next)} size="2xs" />
        </PanelSection>
        <PanelSection
          title="Effects"
          empty={effects.length === 0}
          onEmptyPress={() => setEffects(['Drop shadow'])}
          actions={
            <>
              <IconButton icon={MinusIcon} label="Remove effect" size="2xs" disabled={!effects.length} onClick={() => setEffects((was) => was.slice(1))} />
              <IconButton icon={PlusIcon} label="Add effect" size="2xs" onClick={() => setEffects((was) => [...was, 'Drop shadow'])} />
            </>
          }
        >
          {effects.length ? effects.map((effect, at) => <div key={at}>{effect}</div>) : null}
        </PanelSection>
      </div>
    </div>
  )
}
```

## Example: A panel with header actions, a search above its body and a footer

Panel takes `actions` at its header’s end, `before` and `after` outside its scrolling body (a search field, a footer), `bodyProps` on the body (a list’s `role`, `tabIndex`, handlers, `data-*`) and `bodyRef`; `className`, `aria-label`, `data-*` and `style` go on the panel itself; `width` takes any CSS width, and without `side` it draws no border.

```tsx
import { useState } from 'react'
import { FolderPlusIcon, UploadIcon } from '@kition/tessera/icons/react'
import { IconButton, Panel, PanelFooter, TextInput } from '@kition/tessera/ui'

const ITEMS = ['Intro.mov', 'Logo.png', 'Music.wav', 'Title card']

export default function Demo() {
  const [search, setSearch] = useState('')
  const shown = ITEMS.filter((item) => item.toLowerCase().includes(search.toLowerCase()))
  return (
    <div style={{ display: 'flex', height: 260 }}>
      <Panel
        side="left"
        width={240}
        title="Project"
        aria-label="Project"
        className="demo-project"
        actions={
          <>
            <IconButton icon={UploadIcon} label="Import" size="2xs" />
            <IconButton icon={FolderPlusIcon} label="New folder" size="2xs" />
          </>
        }
        before={
          <div style={{ padding: '0 8px 8px' }}>
            <TextInput size="2xs" value={search} placeholder="Search" aria-label="Search" onChange={(event) => setSearch(event.target.value)} />
          </div>
        }
        bodyProps={{ role: 'list', 'aria-label': 'Items', 'data-panel': 'project' }}
        after={<PanelFooter start={<span>{shown.length} items</span>} />}
        testId="project"
      >
        {shown.map((item) => (
          <div key={item} role="listitem" style={{ padding: '4px 12px' }}>
            {item}
          </div>
        ))}
      </Panel>
    </div>
  )
}
```

## Example: Eyes named as their hidden state, a sweep as one step

`off="icon"` draws the crossed eye (and a lock’s open padlock under the pointer) while off; `role="switch"` with `checkedWhen="off"` names the eye as Hidden; `tooltip="none"`, `disabled`; `sweep.rows` finds the eye in the row under the pointer and `sweep.onEnd` hears the whole sweep once.

```tsx
import { useRef, useState } from 'react'
import { EyeButton } from '@kition/tessera/ui'

const LAYERS = ['Title', 'Logo', 'Photo', 'Background']

export default function Demo() {
  const [hidden, setHidden] = useState<Set<string>>(new Set(['Logo']))
  const [locked, setLocked] = useState<Set<string>>(new Set())
  const [steps, setSteps] = useState(0)
  // The sweep's preview: the visibility the first press set, given to every eye it reaches.
  const sweepTo = useRef(false)
  const toggle = (name: string, to: boolean) => setHidden((was) => {
    const next = new Set(was)
    if (to) next.add(name)
    else next.delete(name)
    return next
  })
  return (
    <div className="demo-frame" style={{ width: 280 }}>
      {LAYERS.map((name) => (
        <div key={name} className="demo-layer-row">
          <EyeButton
            visible={!hidden.has(name)}
            off="icon"
            role="switch"
            checkedWhen="off"
            tooltip="none"
            label={`Hidden: ${name}`}
            onPress={() => {
              sweepTo.current = !hidden.has(name)
              toggle(name, sweepTo.current)
            }}
            sweep={{ id: name, group: 'eyes', rows: '.demo-layer-row', onOver: (id) => toggle(id, sweepTo.current), onEnd: () => setSteps((was) => was + 1) }}
          />
          <EyeButton kind="lock" off="icon" visible={locked.has(name)} disabled={name === 'Background'} label={`Lock ${name}`} onPress={() => setLocked((was) => new Set(was.has(name) ? [...was].filter((one) => one !== name) : [...was, name]))} />
          <span>{name}</span>
        </div>
      ))}
      <span style={{ color: 'var(--kit-text-muted)' }}>{steps} undo steps (one per sweep)</span>
    </div>
  )
}
```

## EyeButton props

A row's eye: the eye icon while shown, an empty box while hidden (as Photoshop draws it).
A press toggles at once (`onPress` hears whether Alt was held); with `sweep`, dragging on from
the press down the eye column (mouse, pen, or touch) reaches every other eye of the group the
pointer crosses, through `sweep.onOver`, so the panel gives each the visibility the first press
set. A keyboard click toggles too. It is pressed while its row shows; `tabIndex` takes it out of
the tab order where a list moves the focus itself.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `visible` (required) | `boolean` |  | On: the eye shows (the row is shown), or with `kind="lock"` the padlock shows (the row is locked). |
| `label` (required) | `string` |  |  |
| `onPress` (required) | `(alt: boolean) => void` |  |  |
| `sweep` | `EyeSweep` |  |  |
| `tabIndex` | `number` |  |  |
| `testId` | `string` |  |  |
| `kind` | `'eye' \| 'lock'` | `'eye'` | `lock`: a layer's lock column, the padlock while on, an empty box while off (sweeps the same way). `eye` by default. |
| `inherited` | `boolean` |  | On because of a parent (a layer inside a hidden or locked group): drawn dimmed (`data-inherited`), its icon in the muted colour; a press still toggles the row's own state. |
| `off` | `'empty' \| 'icon'` | `'empty'` | What it draws while off: `empty` (the default, Photoshop's empty box) or `icon`: the crossed eye at all times, and for a lock the open padlock while the pointer is over its row's eye. |
| `disabled` | `boolean` |  | Not pressable (a read-only document, an inspect mode): dimmed, out of the sweep. |
| `checkedWhen` | `'on' \| 'off'` | `'on'` | Which state reads as pressed (or checked): `on` (the default: `aria-pressed` while shown or locked) or `off`, for a button named as the hidden state ("Hidden", pressed while hidden). |
| `role` | `'button' \| 'switch'` | `'button'` | `switch`: `role="switch"` with `aria-checked` in place of a toggle button's `aria-pressed`. |
| `tooltip` | `'title' \| 'none'` | `'title'` | `none`: no native `title` (the kit draws its own tooltip from `aria-label`). |

## RenameField props

A row name's in-place editor, focused with its text selected: Enter or leaving it commits,
Escape cancels (`onDone` once, with which); a composing input method keeps Enter for itself.
It keeps its presses and keys from the row (no selection change, no editor shortcut).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  |  |
| `label` (required) | `string` |  |  |
| `onChange` (required) | `(text: string) => void` |  |  |
| `onDone` (required) | `(commit: boolean, how: 'enter' \| 'escape' \| 'blur') => void` |  | The rename ends: `commit` whether the text is kept; `how`, by Enter, Escape or leaving the field. |
| `testId` | `string` |  |  |
| `check` | `(text: string) => boolean` |  | Whether `text` can be the new name: Enter on one it cannot keeps the field open (the kit says why), and leaving the field then ends it as Escape does (`onDone(false)`, the old name back). |
| `maxLength` | `number` |  | The most characters the name takes. |
| `grow` | `boolean` |  | The field grows with its text (wide characters count twice), as a tab fits its name. |
| `invalid` | `boolean` |  | Marked invalid (`aria-invalid`): the name typed cannot be used. |
| `describedBy` | `string` |  | The element that says why (`aria-describedby`). |
| `onRefused` | `(text: string) => void` |  | Enter on a name `check` refuses (the field stays open): the kit says why its own way. |
| `selection` | `readonly [number, number]` |  | The part of the name selected as the field opens, `[start, end]` (a file's name without its extension); all of it by default. |

## PanelFooter props

The buttons along a list panel's bottom, as Photoshop's: `start` on the left, `end` on the right.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `start` | `ReactNode` |  |  |
| `end` | `ReactNode` |  |  |

## Thumbnail props

A thumbnail: `image` fitted in a `size` × `size` cell at its own aspect, over a checkerboard
where it is transparent, with a thin frame; an empty cell while there is no image (not drawn
yet, or its source could not draw one).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `image` (required) | `ThumbnailImage \| null` |  |  |
| `size` (required) | `number` |  |  |
| `testId` | `string` |  |  |

## Panel props

A side panel: an optional header (its title and actions), content above the body, a scrolling
body, and content under it. Other attributes (`className`, `aria-label`, `data-*`, `style`) go on
its `aside`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `'left' \| 'right'` |  | The side of the window it stands on: its border faces the work. None: no border (a panel inside a dock). |
| `width` | `number \| string` |  | Its width: px or any CSS width. |
| `title` | `ReactNode` |  |  |
| `children` (required) | `ReactNode` |  |  |
| `testId` | `string` |  |  |
| `actions` | `ReactNode` |  | Controls at the header's end (Import, New Folder, Close); a header shows with `title` or `actions`. |
| `top` | `ReactNode` |  | Content above the header, at the panel's top: a row of buttons choosing what the panel shows. |
| `headerProps` | `HTMLAttributes<HTMLDivElement> & DataProps` |  | Attributes on the header (`kui-panel-header`): a test id, `data-*`; its `className` is added. |
| `before` | `ReactNode` |  | Content between the header and the body, outside the scrolling body: a search field, a row of actions. |
| `after` | `ReactNode` |  | Content after the body, outside it: a footer (`PanelFooter`), a status line. |
| `bodyProps` | `HTMLAttributes<HTMLDivElement> & DataProps` |  | Attributes on the scrolling body (`kui-panel-body`): a list's `role`, `tabIndex`, handlers, `data-*`; its `className` is added. |
| `bodyRef` | `Ref<HTMLDivElement>` |  | The body element. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## PanelSection props

A section of an inspector: a header (its title, content beside it, its icon actions at the end)
over its fields, divided from the next by a line. An empty section's header is muted and adds
on a press anywhere on it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The section's title, at its start. |
| `actions` | `ReactNode` |  | Icon buttons at the header's end (add, a menu): `IconButton size="2xs"`. |
| `extra` | `ReactNode` |  | Content between the title and the actions: a mode menu, a count. |
| `children` | `ReactNode` |  | The section's fields; none draws the header alone. |
| `empty` | `boolean` |  | Nothing set in it yet (no fill, no effects): the title is muted (`data-empty`), and a press anywhere on the header runs `onEmptyPress` (its add action), as an inspector's empty section does. |
| `onEmptyPress` | `() => void` |  |  |
| `onContextMenu` | `(event: ReactMouseEvent<HTMLElement>) => void` |  | A right-click on the header: the kit's menu. |
| `className` | `string` |  |  |
| `testId` | `string` |  | The section's test id; the header's is `${testId}-header`, the title's `${testId}-title`. |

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
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.

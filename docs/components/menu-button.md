# MenuButton

A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/menu-button/)

```ts
import { MenuButton, MenuItem, MenuSeparator, MenuGroup, MenuCountItem } from '@kition/tessera/ui'
```

## Example: Edit menu

```tsx
import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator, toast } from '@kition/tessera/ui'
import { ClipboardPasteIcon, CopyIcon, ScissorsIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [snap, setSnap] = useState(true)
  return (
    <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Edit ▾</Button>}>
      <MenuItem icon={ScissorsIcon} label="Cut" shortcut="⌘X" onSelect={() => toast('info', 'Cut')} />
      <MenuItem icon={CopyIcon} label="Copy" shortcut="⌘C" onSelect={() => toast('info', 'Copy')} />
      <MenuItem icon={ClipboardPasteIcon} label="Paste" shortcut="⌘V" onSelect={() => toast('info', 'Paste')} />
      <MenuSeparator />
      <MenuItem label="Snap to grid" checked={snap} onSelect={() => setSnap(!snap)} />
    </MenuButton>
  )
}
```

## Example: Headings, rows in their own face, a count box, a danger row

`MenuGroup` puts a heading over rows; `MenuItem` passes `style`, `title` and `className` through (each font in its own face) and takes `tone="danger"`; `MenuCountItem` holds a count box that typing never closes, and runs with its count on a press of the row or Enter. A kit row of its own closes the menu with `useMenuClose()`.

```tsx
import { Button, MenuButton, MenuCountItem, MenuGroup, MenuItem, MenuSeparator, toast } from '@kition/tessera/ui'
import { Rows3Icon, TrashIcon } from '@kition/tessera/icons/react'

const FONTS = ['Georgia', 'Courier New', 'Trebuchet MS']

export default function Demo() {
  return (
    <div className="demo-row">
      <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Font ▾</Button>}>
        <MenuGroup label="Recently Used">
          <MenuItem label="Georgia" style={{ fontFamily: 'Georgia' }} checked onSelect={() => toast('info', 'Georgia')} />
        </MenuGroup>
        <MenuGroup label="All Fonts">
          {FONTS.map((font) => (
            <MenuItem key={font} label={font} title={font} style={{ fontFamily: font }} onSelect={() => toast('info', font)} />
          ))}
        </MenuGroup>
      </MenuButton>
      <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Rows ▾</Button>}>
        <MenuCountItem icon={Rows3Icon} before="Insert" after="rows above" max={1000} onSelect={(count) => toast('info', `Insert ${count} rows above`)} />
        <MenuCountItem before="Insert" after="rows below" max={1000} onSelect={(count) => toast('info', `Insert ${count} rows below`)} />
        <MenuSeparator />
        <MenuItem icon={TrashIcon} label="Delete rows" tone="danger" onSelect={() => toast('info', 'Delete rows')} />
      </MenuButton>
    </div>
  )
}
```

## Example: Held open by the kit, above its button, at the end of the page

`open` and `onOpenChange` hold the menu; `menuTestId` and `label` name it. With `side` (below, above, start, end), `align`, `offset`, `flip` or `portal` it opens as an anchored ContextMenu: flipped when there is no room, `minWidth` and `maxHeight`, and drawn at the end of the page so it is placed right inside a transformed or clipped container. A press on the button while the menu is open is the button’s: its click closes the menu. `returnFocus` says where the keyboard goes as it closes (an editor’s canvas).

```tsx
import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [zoom, setZoom] = useState(100)
  return (
    <div className="demo-row">
      <MenuButton
        open={open}
        onOpenChange={setOpen}
        side="above"
        align="end"
        portal
        minWidth={180}
        label="Zoom"
        menuTestId="zoom-menu"
        trigger={({ toggle }) => (
          <Button size="xs" aria-expanded={open} onClick={toggle}>
            {zoom}% ▴
          </Button>
        )}
      >
        {[50, 100, 200].map((value) => (
          <MenuItem key={value} label={`${value}%`} checked={zoom === value} onSelect={() => setZoom(value)} />
        ))}
        <MenuSeparator />
        <MenuItem label="Zoom to fit" onSelect={() => setZoom(75)} />
      </MenuButton>
      <span>{open ? 'Open' : 'Closed'}</span>
    </div>
  )
}
```

## Example: A multi-choice list that stays open, a kit lead, data attributes

`keepOpen` lets a row choose without closing the menu (`data-keep-open`): rows with `checked` then make a multi-choice list, and a row without it still closes the menu. `lead` is kit content before the label, after the icon’s column (a status dot of the kit’s own); `swatch` is Tessera’s colour dot. A row and a ContextMenu pass `data-*` props through to their elements. Inside a `Modal` (or `PortalLayers`), a menu given no `portal` draws at the end of the page; `portal={false}` keeps it in place.

```tsx
import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator } from '@kition/tessera/ui'

const STATUSES = [
  { name: 'Not started', color: '#868e96' },
  { name: 'In progress', color: '#1c7ed6' },
  { name: 'Done', color: '#2f9e44' },
]

export default function Demo() {
  const [shown, setShown] = useState(['In progress', 'Done'])
  const toggle = (name: string) => setShown((now) => (now.includes(name) ? now.filter((one) => one !== name) : [...now, name]))
  return (
    <div className="demo-row">
      {/* Each row checks or unchecks a status and the menu stays open; Show all closes it. */}
      <MenuButton menuTestId="status-filter" trigger={({ open, toggle: openMenu }) => <Button aria-expanded={open} onClick={openMenu}>Status: {shown.length} ▾</Button>}>
        {STATUSES.map((status) => (
          <MenuItem
            key={status.name}
            label={status.name}
            checked={shown.includes(status.name)}
            keepOpen
            lead={<span style={{ display: 'block', width: 8, height: 8, borderRadius: '50%', background: status.color }} />}
            data-status={status.name}
            onSelect={() => toggle(status.name)}
          />
        ))}
        <MenuSeparator />
        <MenuItem label="Show all" onSelect={() => setShown(STATUSES.map((status) => status.name))} />
      </MenuButton>
    </div>
  )
}
```

## Example: A drawing on each row, a live preview, danger on hover

`art` draws at the row’s trailing edge, before the shortcut; `onHover` runs when the pointer comes onto the row or the keys move to it (not when a menu opened by the pointer focuses its first row, unless `hoverOnOpen`), for a preview; `onPointerLeave` hears the pointer go. `tone="danger-hover"` draws the row as any other until it is hovered or focused, then in the danger colour.

```tsx
import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator, toast } from '@kition/tessera/ui'
import { EraserIcon } from '@kition/tessera/icons/react'

const WIDTHS = [0.5, 1, 2, 4, 6]

export default function Demo() {
  const [width, setWidth] = useState(1)
  const [preview, setPreview] = useState<number | null>(null)
  return (
    <div className="demo-row">
      <svg width="120" height="24" role="img" aria-label={`A line ${preview ?? width} px wide`}>
        <line x1="4" y1="12" x2="116" y2="12" stroke="currentColor" strokeWidth={preview ?? width} />
      </svg>
      <MenuButton
        trigger={({ toggle }) => (
          <Button
            onClick={() => {
              setPreview(null)
              toggle()
            }}
          >
            Line Width ▾
          </Button>
        )}
      >
        {/* Each row draws its width; hovering it (or moving to it with the keys) previews it. */}
        {WIDTHS.map((each) => (
          <MenuItem
            key={each}
            label={`${each} px`}
            checked={each === width}
            art={
              <svg width="40" height="12" aria-hidden="true">
                <line x1="0" y1="6" x2="40" y2="6" stroke="currentColor" strokeWidth={each} />
              </svg>
            }
            onHover={() => setPreview(each)}
            onSelect={() => {
              setWidth(each)
              setPreview(null)
            }}
          />
        ))}
        <MenuSeparator />
        {/* Red only while hovered, as WPS draws it. */}
        <MenuItem icon={EraserIcon} label="Clear Line Style" tone="danger-hover" onSelect={() => toast('info', 'Line style cleared')} />
      </MenuButton>
    </div>
  )
}
```

## MenuButton props

A button that opens a menu below it; the menu takes the focus, and gives it back to the button
when it closes. With `placement` `auto` (a button along a panel's bottom), the menu opens above
the button when it does not fit below and there is more room above. A click on a button in the
menu closes it, unless the button is inside an element marked `data-keep-open` (a `SubMenu`'s
row); a field in it does not. A press on the button while the menu is open is the button's: its
click closes the menu (it does not close and open again). With `side` or `portal` it opens as an
anchored `ContextMenu` (sides, alignment, flipping, drawn at the end of the page).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` (required) | `(props: { open: boolean; toggle: () => void }) => ReactNode` |  | Draws the button: `open` while the menu shows, `toggle` opens or closes it. |
| `children` (required) | `ReactNode` |  |  |
| `align` | `'start' \| 'end' \| 'center'` | `'start'` | How the menu lines up with the button: its start (default), its end, or (with `side` or `portal`) centred. How it lines up with its anchor along that side: `start` (default), `center` or `end`. |
| `placement` | `'below' \| 'auto'` | `'below'` | `auto`: above the button when it does not fit below and there is more room above (a button along a panel's bottom). |
| `open` | `boolean` |  | Holds the menu open or closed (with `onOpenChange`); the button holds it by default. |
| `onOpenChange` | `(open: boolean) => void` |  | The menu opens or closes: by the trigger, a choice, Escape, or a press outside. |
| `menuTestId` | `string` |  | The menu's test id. |
| `label` | `string` |  | The menu's accessible name. |
| `returnFocus` | `MenuReturnFocus` |  | Where the focus goes as the menu closes; the button by default (see `MenuReturnFocus`). |
| `emptyText` | `ReactNode` |  | What the menu shows when `children` draws nothing (no items: `null`, `false`, an empty list): `div.kui-menu-empty`, `${menuTestId}-empty` ("No views yet"), as `MenuSelect` does. |
| `side` | `LayerSide`: `'below'`, `'above'`, `'start'`, `'end'` |  | The side of its anchor it opens on: `below` (default), `above`, `start` (left) or `end` (right). |
| `offset` | `number` |  | The gap to its anchor, px (4 by default). |
| `flip` | `boolean` |  | Opens on the other side or at the other end when there is no room (default true). |
| `minWidth` | `number` |  | Its width at least, px (a dropdown's menu as wide as its button). |
| `matchWidth` | `boolean` |  | At least as wide as its anchor element (a `MenuButton`'s button), measured as it opens, as `MenuSelect`'s menu is; with `minWidth`, the wider of the two. Off by default. |
| `maxHeight` | `number` |  | It scrolls past this height, px (it never grows past the room it has in the window). |
| `portal` | `boolean \| Element` |  | Draws it at the end of the page (`LayerPortal`), or into the element given: placed right when opened inside a transformed or clipped container (a modal, a scaled panel), above the editor's own windows, without the container's CSS, and counted inside a modal's focus trap. |

## MenuItem props

A menu row. With `checked` set (true or false) it is a toggle: a check mark shows in the icon's
place while it is on (the state wins over the icon), and assistive technology hears it as a
checkbox item. With `submenu` it is a row that opens another menu: a chevron at its trailing
edge, and assistive technology hears that it opens a menu. While a `ContextMenu`'s filter has
words, a row whose label and `keywords` do not hold them all is not drawn.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `IconComponent` |  |  |
| `label` (required) | `string` |  | The row's text; with `iconOnly`, its accessible name and tooltip. |
| `shortcut` | `string \| null` |  |  |
| `onSelect` (required) | `() => void` |  |  |
| `disabled` | `boolean` |  |  |
| `checked` | `boolean` |  |  |
| `submenu` | `boolean` |  | The row opens another menu: a chevron (`kui-menu-item-submenu`) at its trailing edge, dimmed with the row when it is disabled, and `aria-haspopup="menu"`. A click, Enter, Space or Right closes this menu and then calls `onSelect`, which opens the next menu at once (a `ContextMenu` at the same point, in this one's place); nothing closes it after `onSelect`. For a flyout beside the row, use `SubMenu`. |
| `tone` | `'danger' \| 'danger-hover'` |  | `danger`: the row destroys (Delete, Clear Table Style), drawn in the danger colour (`data-tone="danger"`). `danger-hover`: drawn as any row, taking the danger colour only while the pointer is on it or the keys moved to it (`data-tone="danger-hover"`), as WPS draws Clear Table Style. |
| `iconOnly` | `boolean` |  | Only the icon shows, in a square cell (`data-icon-only`); `label` is its accessible name and tooltip. For a `MenuRow` of icon actions (Copy, Cut, Paste) or a smaller second choice beside a row (Ungroup beside Group). |
| `title` | `string` |  | The row's tooltip (`label` for an icon-only row). |
| `className` | `string` |  | Added to `kui-menu-item`. |
| `style` | `CSSProperties` |  | The row's inline style: a font list draws each font's row in its own face (`fontFamily`). |
| `onPointerEnter` | `(event: ReactPointerEvent<HTMLButtonElement>) => void` |  | The pointer came onto the row: a kit's own submenu closes when another row is hovered. |
| `keywords` | `string` |  | More words a `ContextMenu`'s filter finds the row by (other names, the category). |
| `art` | `ReactNode` |  | A small drawing at the row's trailing edge, before the shortcut (`kui-menu-item-art`): a stroke's cap, a line's width, a colour. Decoration: the label names the row. |
| `onHover` | `() => void` |  | The pointer came onto the row or the keys moved to it: a live preview (a line width, a font). |
| `hoverOnOpen` | `boolean` |  | With `onHover`: the focus a menu gives its first row as it opens counts as a hover too, so the first row previews at once (a menu of freeze choices). Off by default: only the pointer and the keys preview. |
| `onPointerLeave` | `(event: ReactPointerEvent<HTMLButtonElement>) => void` |  | The pointer left the row: a kit's preview ends, or its own submenu closes. |
| `description` | `ReactNode` |  | A second, smaller line under the label (`kui-menu-item-description`): what the choice does. |
| `swatch` | `string` |  | A colour dot before the label (`kui-menu-item-swatch`): a layer colour, a status. |
| `lead` | `ReactNode` |  | Kit content before the label, after the icon's column (`kui-menu-item-lead`): a colour dot of the kit's own, an avatar. Decoration: the label names the row. |
| `keepOpen` | `boolean` |  | Choosing the row leaves the menu open (`data-keep-open`): a multi-choice list whose rows check and uncheck (`checked`), a filter's fields to show. |
| `testId` | `string` |  |  |
| `uiId` | `string` |  |  |

## MenuSeparator props

## MenuGroup props

A heading over some of a menu's rows (`kui-menu-heading`): Recently Used and All Fonts, a
category of an Add menu. While a `ContextMenu`'s filter has words, a group none of whose rows
match is hidden, heading and all.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  |  |
| `children` (required) | `ReactNode` |  |  |
| `testId` | `string` |  |  |

## MenuCountItem props

A menu row with a small count box in it (Insert [3] rows): a press anywhere on the row but the
box runs it with the count shown, and so does Enter in the box or on the row; then the menu
closes. Typing in the box never closes the menu, and the box keeps its keys (the arrows, Home
and End move in its text) except Escape. It takes digits only: anything else typed is refused
whole and the box keeps what it had.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `before` (required) | `string` |  | The text before the count box ("Insert"). |
| `after` | `string` |  | The text after it ("rows"). |
| `icon` | `IconComponent` |  |  |
| `defaultValue` | `number` | `1` | The count the box starts with; 1 by default. |
| `min` | `number` | `1` | The smallest count the row runs with; 1 by default. Below it (or empty) the row does nothing. |
| `max` (required) | `number` |  | The largest count: a larger one typed shows as `max`. |
| `onSelect` (required) | `(count: number) => void` |  | Runs the row with the count shown, then the menu closes. |
| `disabled` | `boolean` |  |  |
| `label` | `string` |  | The box's accessible name; `before` and `after` by default. |
| `testId` | `string` |  | The row's test id; the box's is `${testId}-count`. |
| `uiId` | `string` |  |  |

## See also

- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
- [ContextMenu](context-menu.md): A menu at a point, for right-clicks.
- [Dialog](dialog.md): A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.
- [PreviewDialog](preview-dialog.md): A dialog whose values preview live in the document: the kit supplies begin, update and end.
- [PropertiesDialog](properties-dialog.md): File ▸ Properties…: the facts of the file as read-only rows, the metadata a person may change as fields, and Cancel then Save.
- [ExportDialog](export-dialog.md): The one export dialog of every kit: format, scope, the format’s options and destination, a preview beside them, and Cancel then Export; it shows progress, Stop, and a failure inside it.
- [Toast](toast.md): A short notice at the top. Render Toaster once; call toast() or toast.success(), .error(), .loading(), .promise() anywhere, with an id to replace a notice and an action button.
- [NoticeCard](notice-card.md): A non-modal card in a corner of the window: a title, a body, a primary and a secondary action, and a close button; it takes no focus and stays until the person acts or closes it.
- [Modal](modal.md): A composable modal dialog for host apps: header, content, footer; it traps focus and closes on Escape or an outside press.
- [Tooltip](tooltip.md): A short label shown on hover or keyboard focus, for an icon or a status that needs a word.
- [Popover](popover.md): Floating content anchored to a trigger, positioned to stay on screen: filters, pickers, small forms.
- [Sheet](sheet.md): A panel that slides in from the right to edit one thing beside the work, guarding unsaved changes; from the left, it holds an app’s navigation on a phone.
- [Confirm](confirm.md): `useConfirm()` asks a yes-or-no question and resolves a promise; asks queue one at a time.
- [Command](command.md): A searchable list of commands or choices: type to filter, arrows and Enter to pick.
- [Layer stack and AnchoredPanel](layers.md): One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

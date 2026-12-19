# ContextMenu

A menu at a point, for right-clicks.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/context-menu/)

```ts
import { ContextMenu, MenuFocusDefaults } from '@kition/tessera/ui'
```

## When to use

- A right-click on a row, a shape, a node: what can be done to it.
- An Add menu of many items: `filter` puts a search field at the top.

## When not to

- A menu under a button: use MenuButton.

## Keyboard

| Keys | What they do |
| --- | --- |
| Up, Down, Home, End | Move through the rows; from the filter field, Down goes to the first row left. |
| Escape | Close the menu (a flyout closes on its own first). |
| A character (with `filter`) | Goes into the filter field; Enter there picks the first row left. |

## Example: Right-click

```tsx
import { useState } from 'react'
import { ContextMenu, MenuItem, type ContextMenuPoint } from '@kition/tessera/ui'
import { CopyIcon, TrashIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  return (
    <>
      <div
        className="demo-target"
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        Right-click here
      </div>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Layer">
        <MenuItem icon={CopyIcon} label="Duplicate layer" onSelect={() => setAt(null)} />
        <MenuItem icon={TrashIcon} label="Delete layer" onSelect={() => setAt(null)} />
      </ContextMenu>
    </>
  )
}
```

## Example: An Add menu to search

With `filter`, the field has the focus as the menu opens; rows whose label and `keywords` do not hold every word typed go, a SubMenu’s rows show in place under its label, a group with nothing left hides, and nothing left says so. `holdFocus` takes the focus back from an editor’s text field that grabs it while the menu is open.

```tsx
import { useState } from 'react'
import { ContextMenu, MenuItem, MenuSeparator, SubMenu, toast, type ContextMenuPoint } from '@kition/tessera/ui'

const CATEGORIES = [
  { label: 'Input', nodes: ['Image', 'Render Layers', 'Value', 'RGB'] },
  { label: 'Color', nodes: ['Mix', 'Invert Color', 'Hue/Saturation', 'Brightness/Contrast'] },
  { label: 'Filter', nodes: ['Blur', 'Glare', 'Sharpen'] },
]

export default function Demo() {
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  return (
    <>
      <div
        className="demo-target"
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        Right-click to add a node
      </div>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Add" filter={{ placeholder: 'Search nodes' }}>
        {CATEGORIES.map((category) => (
          <SubMenu key={category.label} label={category.label}>
            {category.nodes.map((node) => (
              <MenuItem key={node} label={node} keywords={category.label} onSelect={() => toast('info', `Add ${node}`)} />
            ))}
          </SubMenu>
        ))}
        <MenuSeparator />
        <MenuItem label="Frame" onSelect={() => toast('info', 'Add Frame')} />
      </ContextMenu>
    </>
  )
}
```

## Example: Opened from an element, beside it

With `anchor` (an element, a ref or a rectangle) in place of `at`, the menu opens on `side` of it at `align`, `offset` px away, flipping without room, as tall as the room it has, and follows the anchor as the page scrolls. A press on the anchor element is not outside (`anchorInside`), so the button’s own click closes it. `portal` draws it at the end of the page; `firstFocus="checked"` opens it at the checked row and `typeAhead` jumps by letters.

```tsx
import { useRef, useState } from 'react'
import { Button, ContextMenu, MenuItem } from '@kition/tessera/ui'

const FILLS = ['Solid', 'Linear gradient', 'Radial gradient', 'Image']

export default function Demo() {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [fill, setFill] = useState(FILLS[0])
  return (
    <div className="demo-frame" style={{ transform: 'scale(0.9)', overflow: 'hidden' }}>
      <Button ref={button} size="xs" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
        {fill}
      </Button>
      <ContextMenu
        anchor={open ? button : null}
        onClose={() => setOpen(false)}
        side="end"
        align="start"
        offset={6}
        minWidth={180}
        maxHeight={240}
        portal
        firstFocus="checked"
        typeAhead
        label="Fill type"
      >
        {FILLS.map((name) => (
          <MenuItem key={name} label={name} checked={fill === name} onSelect={() => setFill(name)} />
        ))}
      </ContextMenu>
    </div>
  )
}
```

## Example: A row that opens another menu

A MenuItem with submenu draws a chevron at its trailing edge and tells assistive technology it opens a menu. A click, Enter, Space or Right closes this menu and calls onSelect, which opens the next one at the same point; a disabled row dims its chevron too. For a flyout beside the row, use SubMenu.

```tsx
import { useState } from 'react'
import { ContextMenu, MenuItem, MenuSeparator, toast, type ContextMenuPoint } from '@kition/tessera/ui'
import { BringToFrontIcon, CopyIcon, SendToBackIcon, TrashIcon } from '@kition/tessera/icons/react'

type Menu = { at: ContextMenuPoint; rows: 'layer' | 'order' }

export default function Demo() {
  const [menu, setMenu] = useState<Menu | null>(null)
  const pick = (name: string) => toast('info', name)
  return (
    <>
      <div
        className="demo-target"
        onContextMenu={(event) => {
          event.preventDefault()
          setMenu({ at: { x: event.clientX, y: event.clientY }, rows: 'layer' })
        }}
      >
        Right-click here
      </div>
      {/* A key per menu: the next menu takes the focus as it opens. */}
      <ContextMenu key={menu?.rows} at={menu?.at ?? null} onClose={() => setMenu(null)} label={menu?.rows === 'order' ? 'Order' : 'Layer'}>
        {menu?.rows === 'order' ? (
          <>
            <MenuItem icon={BringToFrontIcon} label="Bring to front" onSelect={() => pick('Bring to front')} />
            <MenuItem icon={SendToBackIcon} label="Send to back" onSelect={() => pick('Send to back')} />
          </>
        ) : (
          <>
            <MenuItem icon={CopyIcon} label="Duplicate layer" onSelect={() => pick('Duplicate layer')} />
            <MenuItem label="Order" submenu onSelect={() => menu && setMenu({ ...menu, rows: 'order' })} />
            <MenuItem label="Recent commands" submenu disabled onSelect={() => {}} />
            <MenuSeparator />
            <MenuItem icon={TrashIcon} label="Delete layer" onSelect={() => pick('Delete layer')} />
          </>
        )}
      </ContextMenu>
    </>
  )
}
```

## Example: A canvas kit’s menus

`MenuFocusDefaults` gives every ContextMenu inside it the `holdFocus` and `returnFocus` it does not give itself: here the canvas’s hidden text field.

```tsx
import { useRef, useState } from 'react'
import { ContextMenu, MenuFocusDefaults, MenuItem, type ContextMenuPoint } from '@kition/tessera/ui'

export default function Demo() {
  // A canvas kit's keyboard lives in a hidden text field: every menu gives the keyboard back to it.
  const sink = useRef<HTMLTextAreaElement>(null)
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  const [said, setSaid] = useState('Right-click the canvas; Escape gives the keyboard back to its text field.')
  return (
    <MenuFocusDefaults holdFocus={(element) => element === sink.current} returnFocus={() => sink.current}>
      <div
        className="demo-frame"
        style={{ height: 120 }}
        data-testid="demo-canvas"
        onPointerDown={() => queueMicrotask(() => sink.current?.focus())}
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        <textarea ref={sink} aria-label="Canvas text" data-testid="demo-sink" style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} onFocus={() => setSaid('The canvas has the keyboard')} />
        <span>{said}</span>
      </div>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Canvas" testId="demo-canvas-menu">
        <MenuItem label="Cut" onSelect={() => setSaid('Cut')} />
        <MenuItem label="Copy" onSelect={() => setSaid('Copy')} />
      </ContextMenu>
    </MenuFocusDefaults>
  )
}
```

## ContextMenu props

A menu at a point (a row's right-click menu): open while `at` is set, kept inside the window,
its first row focused (Up, Down, Home, and End move through the rows; the focus goes back where
it was when it closes), and closed through `onClose` by a press outside it, Escape, or a choice
in it (a `MenuItem`, any button not inside an element marked `data-keep-open`, such as a
`SubMenu`'s row). Its rows are `MenuItem`s, `MenuSeparator`s, `SubMenu`s, `MenuRow`s,
`MenuGroup`s and `MenuCountItem`s, as in `MenuButton`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `at` | `ContextMenuPoint \| null` | `null` | Where it opens: a point; `null` while it is closed (or give `anchor`). |
| `anchor` | `LayerAnchor` |  | What it opens beside, in place of `at`: an element (a button), a ref to one, or a rectangle; open while set. It goes on `side` of it at `align`, `offset` px away, flipping when there is no room, as tall as the room it has (scrolling), and follows the anchor as the page scrolls or resizes. A press on an anchor element is not a press outside (`anchorInside`): the button that opened the menu closes it with its own click. |
| `anchorInside` | `boolean` | `true` | With an element `anchor`: a press on it does not close the menu (default true). |
| `onClose` (required) | `() => void` |  |  |
| `label` | `string` |  | Its accessible name. |
| `children` (required) | `ReactNode` |  |  |
| `testId` | `string` |  |  |
| `filter` | `boolean \| ContextMenuFilter` |  | A filter field at the top (a node editor's Add menu): it has the focus as the menu opens, and a character typed on a row goes into it. Rows whose label and `keywords` do not hold every word typed are not drawn; a `SubMenu`'s rows show in place under its label, a `MenuGroup` with nothing left hides, separators go. Up and Down move from the field to the rows, Enter in it picks the first row left. |
| `holdFocus` | `boolean \| ((element: Element) => boolean)` |  | While open, the menu takes the focus back from an element outside it that grabs it (an editor's hidden text field taking the keyboard after a pointer release): `true` for any element, or a test of which. The focus goes back to the row that had it last. |
| `closeOnViewChange` | `boolean` |  | Also closes on a scroll of the wheel outside it, on the window resizing, and on the window losing the focus. |
| `ownKeys` | `boolean` |  | No key pressed in the menu reaches the page around it (the editor's shortcuts, the tool's keys), not only the keys it uses. |
| `firstFocus` | `'first' \| 'checked'` | `'first'` | Which row has the focus as it opens: the first (default), or the first checked one (a list of choices opening at the current one; a `MenuSelect`'s current choice). |
| `typeAhead` | `boolean` |  | Letters typed on a row move to the next row whose text starts with them (not with `filter`, whose field takes them). |
| `returnFocus` | `MenuReturnFocus` |  | Where the focus goes as it closes; what had it as it opened by default (see `MenuReturnFocus`). |
| `side` | `LayerSide`: `'below'`, `'above'`, `'start'`, `'end'` |  | The side of its anchor it opens on: `below` (default), `above`, `start` (left) or `end` (right). |
| `align` | `LayerAlign`: `'start'`, `'end'`, `'center'` |  | How it lines up with its anchor along that side: `start` (default), `center` or `end`. |
| `offset` | `number` |  | The gap to its anchor, px (4 by default). |
| `flip` | `boolean` |  | Opens on the other side or at the other end when there is no room (default true). |
| `minWidth` | `number` |  | Its width at least, px (a dropdown's menu as wide as its button). |
| `matchWidth` | `boolean` |  | At least as wide as its anchor element (a `MenuButton`'s button), measured as it opens, as `MenuSelect`'s menu is; with `minWidth`, the wider of the two. Off by default. |
| `maxHeight` | `number` |  | It scrolls past this height, px (it never grows past the room it has in the window). |
| `portal` | `boolean \| Element` |  | Draws it at the end of the page (`LayerPortal`), or into the element given: placed right when opened inside a transformed or clipped container (a modal, a scaled panel), above the editor's own windows, without the container's CSS, and counted inside a modal's focus trap. |

## MenuFocusDefaults props

Focus rules for every `ContextMenu` inside it that gives none of its own: a canvas kit whose
keyboard lives in a hidden text field wraps its editor once, rather than passing `holdFocus` and
`returnFocus` to each menu. A menu's own props win; `MenuButton`'s menu keeps going back to its
button. Without it, nothing changes.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `holdFocus` | `boolean \| ((element: Element) => boolean)` |  | `ContextMenu`'s `holdFocus` for every menu inside that gives none (a canvas's hidden text field: `(element) => element === textSink`). |
| `returnFocus` | `MenuReturnFocus` |  | `ContextMenu`'s `returnFocus` for every menu inside that gives none: where the keyboard goes as it closes (the canvas's text field), in place of what had it as the menu opened. |
| `children` (required) | `ReactNode` |  |  |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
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

# Layer stack and AnchoredPanel

One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/layers/)

```ts
import { AnchoredPanel, LayerPortal, PortalLayers } from '@kition/tessera/ui'
```

## When to use

- A kit’s own floating window or popup that should close on Escape after the menus opened over it, and before what lies under it: `useLayer`.
- A picker, a settings panel or an options panel beside a button or a point, that is not a menu: AnchoredPanel.
- Placing a layer of your own beside an anchor: `placeLayer`, or `useAnchoredPlacement(open, anchor, ref, placement)`, which places it again as it resizes and the page scrolls; drawing it out of a transformed container: `LayerPortal`.

## When not to

- A list of commands under a button: use MenuButton.
- A panel inside the ribbon’s flow (a one-row ribbon group’s More): use DropPanel.

## How the stack decides

Every layer registers while it is open, in the order it opened. Escape goes to the topmost layer that takes it, and to it alone. With the focus inside that layer its own controls hear the key first: a field that puts its text back and prevents the default keeps it. With the focus elsewhere (an editor’s canvas, a layer below) the topmost layer takes it before the page does; a control that takes Escape for itself on the window during a drag still hears it first.

A press closes every layer it is outside of, counting the layers opened above a layer as inside it (a press in a menu opened from a popover does not close the popover) and a layer’s `inside` elements (the button that opened it).

Radix-based layers (Popover, Modal) are on the stack too: a Tessera layer above them takes Escape and its presses first. A layer drawn with `LayerPortal` (a menu or dialog with `portal`, an AnchoredPanel) sits above the editor’s own windows (`--kui-z-layer`, 1000 by default) and counts as part of a Modal’s focus trap.

```tsx
const box = useRef<HTMLDivElement>(null)
useLayer(open, box, { onEscape: close, onPressOutside: close, inside: () => [button.current] })
```

## Example: Type settings beside a button

AnchoredPanel opens on `side` of its anchor at `align`, flipping without room, drawn at the end of the page. It leaves the keyboard where it is (`takeFocus` moves it in and back). A press on the anchor is the anchor’s; Escape closes a menu opened from the panel first, then the panel. An Escape pressed in the panel closes it there, before the editor’s frame around it (in the component tree) can take the key; `ownKeys` keeps every key in it. `initialFocus` (a ref or a selector) takes the focus once the panel is placed and shown, where `autoFocus` inside could not. A kit’s own window gets the same from `useLayer`: put the handle’s `onKeyDown` on its element; `isTopFor('escape' | 'press')` says whether it is the topmost layer taking either.

```tsx
import { useRef, useState } from 'react'
import { AnchoredPanel, Button, MenuButton, MenuItem, NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [tracking, setTracking] = useState(0)
  const [weight, setWeight] = useState('Regular')
  return (
    <>
      <Button ref={button} size="xs" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
        Type settings
      </Button>
      <AnchoredPanel open={open} anchor={button} side="below" align="start" width={240} label="Type settings" onClose={() => setOpen(false)}>
        <div className="demo-stack">
          <NumberField label="Tracking" value={tracking} min={-100} max={100} unit="%" size="xs" onChange={(value) => setTracking(value)} />
          <MenuButton portal trigger={({ toggle }) => <Button size="xs" onClick={toggle}>{weight}</Button>}>
            {['Light', 'Regular', 'Bold'].map((name) => (
              <MenuItem key={name} label={name} checked={weight === name} onSelect={() => setWeight(name)} />
            ))}
          </MenuButton>
        </div>
      </AnchoredPanel>
    </>
  )
}
```

## Example: A kit’s own window on the stack

`useLayer(open, ref, { onEscape, onPressOutside, inside, escapeFrom })` registers it; it answers `isTop()`.

```tsx
import { useRef, useState } from 'react'
import { Button, MenuButton, MenuItem, useLayer } from '@kition/tessera/ui'

/** A kit's own floating window: on Tessera's layer stack, Escape closes it before what lies under it. */
function KitWindow({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useLayer(true, box, { onEscape: onClose })
  return (
    <div ref={box} className="demo-frame" role="dialog" aria-label="Variables">
      <div className="demo-row">
        <strong>Variables</strong>
        <MenuButton portal trigger={({ toggle }) => <Button size="xs" onClick={toggle}>Mode ▾</Button>}>
          <MenuItem label="Light" onSelect={() => {}} />
          <MenuItem label="Dark" onSelect={() => {}} />
        </MenuButton>
        <Button size="xs" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <div className="demo-stack">
      <Button size="xs" onClick={() => setOpen(true)}>
        Open the window
      </Button>
      {open ? <KitWindow onClose={() => setOpen(false)} /> : <span>Escape closes an open menu first, then the window.</span>}
    </div>
  )
}
```

## AnchoredPanel props

A panel opened beside an element or a point, that is not a menu: a font picker, type settings,
an export's options, a comment thread. Placed by `placeLayer` (flipping, kept in the window,
following its anchor), drawn at the end of the page (`LayerPortal`), and on the layer stack:
Escape and a press outside close the topmost layer first; a press on its anchor element is the
anchor's (its click toggles the panel). By default it leaves the keyboard where it is.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  | Shown while true. |
| `anchor` (required) | `LayerAnchor` |  | What it opens beside: an element, a ref to one, or a rectangle (a point on the canvas). |
| `onClose` (required) | `() => void` |  | Escape, or a press outside it, its anchor element and the layers above it. |
| `closeOnPressOutside` | `boolean` | `true` | A press outside closes it (default true); Escape always does. |
| `takeFocus` | `boolean` |  | It takes the focus as it opens (its first control) and gives it back as it closes; by default the keyboard stays where it is. |
| `initialFocus` | `RefObject<HTMLElement \| null> \| string` |  | What takes the focus as it opens, once it is placed and shown (an element under `visibility: hidden` cannot take it, so `autoFocus` inside does nothing): a ref, or a selector inside the panel (`input[type=search]`). It then gives the focus back as it closes, as with `takeFocus`. |
| `ownKeys` | `boolean` |  | No key pressed in the panel reaches the page around it (the editor's shortcuts), not only Escape. |
| `escapeToAnchor` | `boolean` | `false` | Escape pressed while the keyboard is inside the panel (a field in it) closes it and gives the keyboard to its anchor element (the button that opened it), when nothing else took it. Off by default: the focus goes with the panel (to the page), unless `takeFocus` gives it back. |
| `portal` | `boolean \| Element` | `true` | Draws it at the end of the page (default true), or into the element given; `false`: where it is rendered. |
| `width` | `number \| string` |  | Its width, px or any CSS width. |
| `role` | `string` | `'dialog'` |  |
| `label` | `string` |  | Its accessible name. |
| `className` | `string` |  |  |
| `style` | `CSSProperties` |  |  |
| `testId` | `string` |  |  |
| `panelRef` | `RefObject<HTMLDivElement \| null>` |  | The panel's element. |
| `children` (required) | `ReactNode` |  |  |
| `side` | `LayerSide`: `'below'`, `'above'`, `'start'`, `'end'` |  |  |
| `align` | `LayerAlign`: `'start'`, `'end'`, `'center'` |  |  |
| `offset` | `number` |  | The gap between the anchor and the layer, px (4 by default). |
| `flip` | `boolean` |  | When the layer does not fit on its side and the other side has more room, it opens there; when it does not fit at its alignment, it tries the other end before it is pushed inside the window. True by default. |
| `margin` | `number` |  | How far it stays inside the window's edges, px (8 by default). |
| `follow` | `boolean` |  | Follows its anchor every frame while open, not only when the window resizes or scrolls: an anchor that moves on its own (a caret marker as the text is typed, an object on a canvas). Read by `AnchoredPanel`, `SuggestionList` and `useAnchoredPlacement`. Off by default. |

## LayerPortal props

Draws a floating layer at the end of the page (or into `container`), so a menu or dialog opened
inside a transformed, clipped or styled container is placed in the window and does not take that
container's CSS. Its box (`kui-layer`) covers the window without taking presses and stacks above
the editor's windows (`--kui-z-layer`, 1000 by default) and above the layers opened before it.
Inside a modal it counts as part of the modal's focus trap.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |
| `container` | `Element \| null` |  |  |

## PortalLayers props

Inside it, Tessera's menus and anchored panels that are given no `portal` draw through
`LayerPortal` (or into the element given): for a container that is transformed or clips, where a
menu placed in the window's coordinates would land elsewhere. A `Modal`'s content is one.
`portal={false}` on a menu still keeps it in place.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `portal` | `boolean \| Element` | `true` |  |
| `children` (required) | `ReactNode` |  |  |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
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
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

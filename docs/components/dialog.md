# Dialog

A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/dialog/)

Implements `KitCommon 1.0`: CM-S5 (buttons right-aligned, Cancel before the primary button).

```ts
import { Dialog } from '@kition/tessera/ui'
```

## When to use

- A short task that needs values before it runs.
- An editor’s modeless window (Find and replace, Keyboard shortcuts): `modal={false}` with `escapeFrom="anywhere"`, a close button, a fold to its title band.

## When not to

- Long forms: use a panel or a page.
- Resizable windows with stored places: use FloatingPanels.

## Example: Image size

```tsx
import { useState } from 'react'
import { Button, Dialog, NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [width, setWidth] = useState(1920)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Image size…</Button>
      {open ? (
        <Dialog
          title="Image size"
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setOpen(false)}>OK</Button>
            </>
          }
        >
          <NumberField label="Width" value={width} min={1} max={10000} unit="px" onChange={(value) => setWidth(value)} />
        </Dialog>
      ) : null}
    </>
  )
}
```

## Example: In place of a Modal

A kit moving from Modal: render the Dialog while it is open (no `open` prop); `width` in place of `size`; `dismissible={false}` in place of ModalContent’s; `description` in place of ModalDescription; `takeFocus` and `returnFocus` (a function puts the keyboard back in the document) in place of `onOpenAutoFocus` and `onCloseAutoFocus`; `closeButton` with `closeDisabled` in place of ModalCloseButton; `panelProps` for handlers on the panel. The body scrolls between the title and the buttons, as a `fixed` modal’s.

```tsx
import { useState } from 'react'
import { Button, Dialog } from '@kition/tessera/ui'

// What a Modal did, as a Dialog: a description, no close on a press outside, the keyboard back to the document.
export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Delete Sheet…</Button>
      {open ? (
        <Dialog
          title="Delete Sheet"
          description="The sheet and everything on it are deleted."
          dismissible={false}
          takeFocus
          returnFocus={() => document.querySelector<HTMLElement>('[data-demo-document]')?.focus()}
          width={360}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => setOpen(false)}>
                Delete Sheet
              </Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>Sheet 2 holds 1,204 cells.</p>
        </Dialog>
      ) : null}
      <div data-demo-document tabIndex={-1} />
    </>
  )
}
```

## Example: A modeless editor window

`closeButton` and `foldable` draw a close and a fold button in the title band (`${testId}-close`, `${testId}-fold`); `width` sets its content’s width without the 560 px cap; `placement="bottom"` puts it along the window’s bottom edge; `actions` may be left out. `escapeFrom="anywhere"` lets it take Escape while the canvas has the keyboard (by default a modeless dialog takes it only from inside or from nowhere); `portal` draws it at the end of the page.

```tsx
import { useState } from 'react'
import { Button, Dialog, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [find, setFind] = useState('')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Find and replace…</Button>
      {open ? (
        <Dialog
          title="Find and replace"
          modal={false}
          escapeFrom="anywhere"
          closeButton
          foldable
          width={320}
          placement="bottom"
          portal
          onClose={() => setOpen(false)}
          testId="find-dialog"
        >
          <TextInput size="xs" aria-label="Find" placeholder="Find" value={find} onChange={(event) => setFind(event.target.value)} />
        </Dialog>
      ) : null}
    </>
  )
}
```

## Example: A dialog that takes the keyboard

`takeFocus` (a selector, or `true` for the first control) moves the keyboard into the dialog as it opens and back to the button as it closes; a modal one keeps Tab inside it.

```tsx
import { useState } from 'react'
import { Button, Dialog, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Untitled')
  return (
    <div className="demo-row">
      <Button onClick={() => setOpen(true)} data-testid="demo-focus-open">
        Rename note…
      </Button>
      <span>{name}</span>
      {open ? (
        <Dialog
          title="Rename note"
          testId="demo-focus-dialog"
          takeFocus="[data-testid=demo-focus-name]"
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                OK
              </Button>
            </>
          }
        >
          <TextInput data-testid="demo-focus-name" value={name} onChange={(event) => setName(event.target.value)} />
        </Dialog>
      ) : null}
    </div>
  )
}
```

## Dialog props

A dialog with a title, content, and actions. Every open dialog is on Tessera's layer stack:
Escape closes the newest one only, after any menu or popover open above it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `string` |  |  |
| `children` (required) | `ReactNode` |  |  |
| `actions` | `ReactNode` |  | The buttons at the bottom (`kui-dialog-actions`); absent: no buttons row. |
| `onClose` (required) | `() => void` |  |  |
| `onEscape` | `(event: KeyboardEvent) => void` |  | Called for Escape in place of `onClose` (a dialog that lets a field keep its own Escape). |
| `modal` | `boolean` | `true` | Blocks the page behind a backdrop (the default), where a press outside closes it. With `false` the page stays usable: no backdrop, and the editor keeps its keys. |
| `previewsBehind` | `boolean` | `false` | What the dialog changes shows on the page behind it while it is open (a colour adjustment on the canvas): its backdrop blocks the page as ever and does not dim it, so the page has the colours OK gives. With `modal={false}` there is no backdrop, and this changes nothing. |
| `uiId` | `string` |  |  |
| `testId` | `string` |  | Its test id; its parts take `${testId}-close` and `${testId}-fold`. |
| `position` | `{ x: number; y: number } \| null` |  | Where the dialog's top left sits in the window (with `onMove`); null or absent: where the layout puts it. |
| `onMove` | `(position: { x: number; y: number }) => void` |  | Makes the dialog movable by its title: a drag moves it, and its place is reported once, on release (keep it, and give it back as `position`). Absent, the title does not move it. |
| `closeButton` | `boolean` |  | A close button at the end of the title (`kui-dialog-close`, `${testId}-close`), calling `onClose`. |
| `closeTestId` | `string` |  | The close button's test id; `${testId}-close` by default. |
| `foldable` | `boolean` |  | A fold button at the start of the title (`kui-dialog-fold`, `${testId}-fold`): folded, only the title band shows (`data-folded`). The dialog holds it, or the kit (`folded`, `onFoldChange`). |
| `folded` | `boolean` |  |  |
| `onFoldChange` | `(folded: boolean) => void` |  |  |
| `width` | `number \| string` |  | The width of its content (its 20 px padding is outside it), px or any CSS width; it lifts the 560 px cap (it stays inside the window). |
| `placement` | `'center' \| 'top' \| 'bottom'` |  | Where the layout puts it: centred (default), or along the window's top or bottom edge (`placementMargin` from it). |
| `placementMargin` | `number` | `16` | How far a `top` or `bottom` dialog stays from that edge, px (16 by default). |
| `escapeFrom` | `'inside' \| 'anywhere'` |  | Where Escape may come from to close a modeless dialog: `inside` (the default: the focus in it or on nothing; elsewhere, Escape is that place's) or `anywhere` (an editor's dialog takes Escape while the canvas has the keyboard). Only the newest open dialog closes, after any menu or popover open above it. A modal dialog takes Escape from anywhere. |
| `portal` | `boolean \| Element` |  | Draws it at the end of the page (`LayerPortal`), or into the element given, above the editor's own windows. |
| `className` | `string` |  | Added to `kui-dialog`. |
| `takeFocus` | `boolean \| string` | `false` | Takes the keyboard as it opens: the element a selector given names (`'[data-testid=name]'`), else one marked `data-dialog-initial-focus`, else its first control; a modal one keeps Tab inside it; as it closes the keyboard goes back to what had it. Off by default: the keyboard stays where it was (the document, a menu's button). |
| `returnFocus` | `boolean \| (() => void)` | `true` | With `takeFocus`, where the keyboard goes as it closes: back to what had it (true, the default), nowhere (`false`), or where a function puts it (the document's text). |
| `dismissible` | `boolean` | `true` | A modal dialog: `false` keeps it open on a press outside (Escape and its buttons still close it). True by default. |
| `description` | `ReactNode` |  | A sentence under the title, read with it (`aria-describedby`). |
| `closeDisabled` | `boolean` | `false` | The close button (`closeButton`) is disabled (while an import runs). |
| `panelProps` | `HTMLAttributes<HTMLDivElement> & DataProps` |  | Attributes on the dialog's panel (`div.kui-dialog`): handlers (`onKeyDown`, `onPointerUp`), `data-*`, `aria-*`. Its own role, name, class, test id and style win. |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
- [ContextMenu](context-menu.md): A menu at a point, for right-clicks.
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

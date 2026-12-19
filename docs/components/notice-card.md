# NoticeCard

A non-modal card in a corner of the window: a title, a body, a primary and a secondary action, and a close button; it takes no focus and stays until the person acts or closes it.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/notice-card/)

```ts
import { NoticeCard } from '@kition/tessera/ui'
```

## When to use

- A prompt the person may take up or leave: a tip, what is new in this version, a request for feedback.

## When not to

- A short confirmation after an action: use a toast.
- A question that must be answered before going on: use Confirm or Modal.
- A state of the page itself: use Alert.

## Keyboard

| Keys | What they do |
| --- | --- |
| Escape | Close it (`onClose`), unless a menu, a dialog or a field took the key first (`preventDefault`) or an input method is composing. |

## Example: A prompt in the corner

Bottom right by default; `placement` picks another corner and `offset` (a number, or `{ x, y }`) its distance from the edges, so a host keeps it clear of a tab strip or a status bar. `busy` on an action shows a spinner and holds its clicks while the work runs. It is a `complementary` landmark named by its title.

```tsx
import { useState } from 'react'
import { Button, NoticeCard } from '@kition/tessera/ui'
import { SparklesIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const update = () => {
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      setShown(false)
    }, 1500)
  }
  return (
    <div className="demo-row">
      <Button onClick={() => setShown(true)} disabled={shown}>
        Show the notice
      </Button>
      {shown ? (
        <NoticeCard
          title="A new version is ready"
          icon={SparklesIcon}
          primary={{ label: 'Restart to update', onClick: update, busy }}
          secondary={{ label: 'Later', onClick: () => setShown(false) }}
          onClose={() => setShown(false)}
          offset={{ x: 16, y: 40 }}
        >
          It brings comments to every kit. Your open documents come back as they are.
        </NoticeCard>
      ) : null}
    </div>
  )
}
```

## NoticeCard props

A non-modal card in a corner of the window (bottom right by default): a title, a body, a primary
and a secondary action, and a close button. It is a `complementary` landmark named by its title.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  |  |
| `children` | `ReactNode` |  | The body under the title. |
| `icon` | `IconComponent` |  | Drawn before the title. |
| `primary` | `NoticeCardAction` |  | The main action, as a primary button. |
| `secondary` | `NoticeCardAction` |  | A second action, as a secondary button before the primary one. |
| `onClose` | `() => void` |  | Shows a close button, and Escape calls it (unless something else took the key, or an IME is composing). |
| `placement` | `NoticeCardPlacement`: `'bottom-end'`, `'bottom-start'`, `'top-end'`, `'top-start'` | `'bottom-end'` | The corner it sits in. |
| `offset` | `number \| { x?: number; y?: number }` | `DEFAULT_OFFSET` | Its distance in px from the window's edges: one number for both, or `{ x, y }` (y from the top or bottom edge, x from the side), so a host keeps it clear of a tab strip or a status bar. |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` | `'sm'` | The size of its buttons, on the control scale. |
| `className` | `string` |  |  |
| `testId` | `string` |  |  |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
- [ContextMenu](context-menu.md): A menu at a point, for right-clicks.
- [Dialog](dialog.md): A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.
- [PreviewDialog](preview-dialog.md): A dialog whose values preview live in the document: the kit supplies begin, update and end.
- [PropertiesDialog](properties-dialog.md): File ▸ Properties…: the facts of the file as read-only rows, the metadata a person may change as fields, and Cancel then Save.
- [ExportDialog](export-dialog.md): The one export dialog of every kit: format, scope, the format’s options and destination, a preview beside them, and Cancel then Export; it shows progress, Stop, and a failure inside it.
- [Toast](toast.md): A short notice at the top. Render Toaster once; call toast() or toast.success(), .error(), .loading(), .promise() anywhere, with an id to replace a notice and an action button.
- [Modal](modal.md): A composable modal dialog for host apps: header, content, footer; it traps focus and closes on Escape or an outside press.
- [Tooltip](tooltip.md): A short label shown on hover or keyboard focus, for an icon or a status that needs a word.
- [Popover](popover.md): Floating content anchored to a trigger, positioned to stay on screen: filters, pickers, small forms.
- [Sheet](sheet.md): A panel that slides in from the right to edit one thing beside the work, guarding unsaved changes; from the left, it holds an app’s navigation on a phone.
- [Confirm](confirm.md): `useConfirm()` asks a yes-or-no question and resolves a promise; asks queue one at a time.
- [Command](command.md): A searchable list of commands or choices: type to filter, arrows and Enter to pick.
- [Layer stack and AnchoredPanel](layers.md): One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

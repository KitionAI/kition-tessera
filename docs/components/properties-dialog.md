# PropertiesDialog

File ▸ Properties…: the facts of the file as read-only rows, the metadata a person may change as fields, and Cancel then Save.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/properties-dialog/)

Implements `KitCommon 1.0`: CM-S10, CM-S5.

```ts
import { PropertiesDialog } from '@kition/tessera/ui'
```

## When to use

- The last row of every kit’s File menu, over the kit’s `file.properties` command.

## Keyboard

| Keys | What they do |
| --- | --- |
| Enter | In a one-line field: Save. |
| Escape | Cancel. |

## Example: Facts and metadata

Without `fields` (or `onSave`) the dialog only shows the facts, with one Close button. `error` shows a failure to save inside the dialog.

```tsx
import { useState } from 'react'
import { Button, PropertiesDialog } from '@kition/tessera/ui'

// The facts and metadata come from `file.properties`; Save sends the changed metadata as its `set`.
export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<Record<string, string>>({ title: 'Annual report', author: 'Robin', keywords: 'finance, 2026' })
  return (
    <>
      <Button onClick={() => setOpen(true)}>Properties…</Button>
      {open ? (
        <PropertiesDialog
          facts={[
            { label: 'Size', value: '2.4 MB' },
            { label: 'Pages', value: '12' },
            { label: 'Words', value: '3,418' },
            { label: 'Modified', value: '1 December 2026, 09:40' },
          ]}
          fields={[
            { name: 'title', label: 'Title' },
            { name: 'author', label: 'Author' },
            { name: 'keywords', label: 'Keywords' },
            { name: 'description', label: 'Description', kind: 'multiline' },
          ]}
          value={value}
          onChange={setValue}
          onSave={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}
```

## PropertiesDialog props

The file's properties (CM-S10): facts, then the metadata a person may change; Cancel then Save.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `facts` (required) | `readonly PropertiesFact[]` |  |  |
| `fields` | `readonly PropertiesField[]` | `[]` | The metadata fields; none: the dialog only shows the facts, with one Close button. |
| `value` | `Readonly<Record<string, string>>` | `{}` |  |
| `onChange` | `(value: Record<string, string>) => void` |  | The new values, whole. |
| `onSave` | `() => void` |  | Save, or Enter in a one-line field. |
| `onClose` (required) | `() => void` |  | Cancel, Close, Escape, a press outside. |
| `saveDisabled` | `boolean` | `false` | Save is disabled (nothing changed, a value that does not fit). |
| `error` | `string` |  | Why saving failed: shown in the dialog, which keeps the values. |
| `labels` | `Partial<PropertiesDialogLabels>` |  |  |
| `uiId` | `string` |  |  |
| `testId` | `string` | `'properties-dialog'` | The dialog's test id; its parts take `${testId}-fact-${index}`, `-field-${name}`, `-cancel`, `-save`, `-close`, `-error`. |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
- [ContextMenu](context-menu.md): A menu at a point, for right-clicks.
- [Dialog](dialog.md): A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.
- [PreviewDialog](preview-dialog.md): A dialog whose values preview live in the document: the kit supplies begin, update and end.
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

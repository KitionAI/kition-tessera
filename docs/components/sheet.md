# Sheet

A panel that slides in from the right to edit one thing beside the work, guarding unsaved changes; from the left, it holds an app’s navigation on a phone.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/sheet/)

```ts
import { Sheet } from '@kition/tessera/ui'
```

## When to use

- Editing a record’s field, a connection, a rule.

## When not to

- A quick question: use Modal or Confirm.

## Example: Edit a field

With unsaved changes, Escape, the backdrop, and the close button ask first. Once it has slid in the panel has no transform, so a MenuButton inside it opens under its button without `portal`. `actions` sit in the header before the close button (`${testId}-actions`); `className` goes on the panel.

```tsx
import { useState } from 'react'
import { Button, Field, IconButton, Sheet, TextInput } from '@kition/tessera/ui'
import { RotateCcwIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState('Status')
  const [saved, setSaved] = useState('Status')
  const dirty = label !== saved
  return (
    <>
      <Button variant="secondary" size="md" onClick={() => setOpen(true)}>Edit field…</Button>
      <Sheet
        open={open}
        title="Edit field"
        dirty={dirty}
        onRequestClose={() => {
          if (window.confirm('Discard your changes?')) {
            setLabel(saved)
            setOpen(false)
          }
        }}
        onClose={() => setOpen(false)}
        actions={<IconButton icon={RotateCcwIcon} label="Revert" size="xs" disabled={!dirty} onClick={() => setLabel(saved)} />}
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setOpen(false)}>Close</Button>
            <Button variant="primary" size="md" disabled={!dirty} onClick={() => setSaved(label)}>Save</Button>
          </>
        }
      >
        <Field label="Field name">{({ id }) => <TextInput id={id} size="lg" value={label} onChange={(event) => setLabel(event.target.value)} />}</Field>
      </Sheet>
    </>
  )
}
```

## Example: A record’s drawer beside a table

`modal={false}`: no backdrop or dimming, the page behind stays usable, Tab goes on out of it, and Escape pressed in it closes it (Escape on the page stays the page’s); it still takes the focus as it opens and gives it back. `within="container"` places it in its nearest positioned ancestor.

```tsx
import { useState } from 'react'
import { Button, Field, Sheet, TextInput } from '@kition/tessera/ui'

const RECORDS = ['Acme', 'Globex', 'Initech']

export default function Demo() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div style={{ position: 'relative', height: 240, overflow: 'hidden', border: '1px solid var(--kit-border)', borderRadius: 8 }}>
      <div className="demo-stack" style={{ padding: 12 }}>
        {RECORDS.map((name) => (
          <Button key={name} variant="secondary" size="xs" onClick={() => setOpen(name)}>
            Open {name}
          </Button>
        ))}
      </div>
      <Sheet open={open !== null} modal={false} within="container" width={240} title={open ?? ''} onClose={() => setOpen(null)} testId="record">
        <Field label="Name">
          <TextInput defaultValue={open ?? ''} key={open} />
        </Field>
      </Sheet>
    </div>
  )
}
```

## Sheet props

A panel that slides in from the right over a dimmed page, for editing one thing beside the work.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  |  |
| `onClose` (required) | `() => void` |  |  |
| `title` (required) | `ReactNode` |  |  |
| `children` (required) | `ReactNode` |  |  |
| `footer` | `ReactNode` |  | Actions at the bottom, right-aligned. |
| `dirty` | `boolean` | `false` | With unsaved changes, closing (Escape, the backdrop, the close button) calls `onRequestClose` instead. |
| `onRequestClose` | `() => void` |  |  |
| `width` | `number` | `400` | Its width in pixels. |
| `label` | `string` |  | Its accessible name, when `title` is not plain text (a logo and a name). |
| `side` | `'left' \| 'right'` | `'right'` | The edge it slides in from: `right` (default, editing beside the work) or `left` (an app's navigation on a phone). |
| `testId` | `string` | `'sheet'` | Test id of the sheet; its parts take `${testId}-backdrop`, `-header`, `-close`, `-footer`, `-actions`. |
| `actions` | `ReactNode` |  | Actions in the header, before the close button (`div.kui-sheet-actions`, `${testId}-actions`): Save, a menu. |
| `className` | `string` |  | Class names added to the sheet's panel (`aside.kui-sheet`). |
| `modal` | `boolean` | `true` | `false`: a panel beside the work, not over it (a record's drawer beside a table): no dimming and no backdrop, the page behind stays usable, Tab goes on out of it, no `aria-modal`. It takes the focus as it opens and gives it back as it closes; Escape pressed in it closes it. True by default. |
| `within` | `'window' \| 'container'` | `'window'` | `container`: placed in its nearest positioned ancestor (`position: absolute`, the editor's area) rather than the window (`window`, the default). |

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
- [Confirm](confirm.md): `useConfirm()` asks a yes-or-no question and resolves a promise; asks queue one at a time.
- [Command](command.md): A searchable list of commands or choices: type to filter, arrows and Enter to pick.
- [Layer stack and AnchoredPanel](layers.md): One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

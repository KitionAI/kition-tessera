# ExportDialog

The one export dialog of every kit: format, scope, the format’s options and destination, a preview beside them, and Cancel then Export; it shows progress, Stop, and a failure inside it.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/export-dialog/)

Implements `KitCommon 1.0`: CM-F7, CM-F8, CM-F11 (Choose… only with the host’s save dialog), CM-F12 (the failure inside the dialog), CM-F13, CM-F14, CM-S5.

```ts
import { ExportDialog } from '@kition/tessera/ui'
```

## When to use

- File ▸ Export… and the editor frame’s export button: a form over the kit’s `file.export` command, whose values are its parameters by name.

## When not to

- Save a Copy and Save As: they write the kit’s own format and belong to the host.
- A filter people tune by eye: use PreviewDialog.

## Keyboard

| Keys | What they do |
| --- | --- |
| Enter | In a one-line field: Export, once the field has committed its value. |
| Escape | Cancel; while an export runs, the first stops it and the second closes. |

## Example: Formats, scopes and options

More than six formats or four scopes use a drop-down. A field’s `formats` limits where it appears. `scale` offers 1×, 2×, 3× and Custom, with linked resolution for `ppi`. The SDK’s `useExport` remembers values and writes the file.

```tsx
import { useState } from 'react'
import { Button, ExportDialog, type ExportField, type ExportValue } from '@kition/tessera/ui'

// The kit's formats, scopes and the options of each format; the values are the parameters of `file.export`.
const FORMATS = [
  { id: 'png', label: 'PNG', extension: 'png' },
  { id: 'jpg', label: 'JPEG', extension: 'jpg' },
  { id: 'pdf', label: 'PDF', extension: 'pdf' },
  { id: 'svg', label: 'SVG', extension: 'svg' },
]
const SCOPES = [
  { id: 'all', label: 'All artboards' },
  { id: 'current', label: 'Current artboard' },
  { id: 'selection', label: 'Selection' },
]
const FIELDS: ExportField[] = [
  { kind: 'scale', name: 'scale', label: 'Scale', formats: ['png', 'jpg'], ppi: 72 },
  { kind: 'slider', name: 'quality', label: 'Quality', formats: ['jpg'], min: 1, default: 85 },
  { kind: 'color', name: 'background', label: 'Background', formats: ['png', 'jpg', 'svg'] },
  { kind: 'boolean', name: 'outlineText', label: 'Text as outlines', formats: ['svg', 'pdf'] },
]

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'png', scale: 2, background: 'transparent' })
  const [scope, setScope] = useState('all')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button>
      {open ? (
        <ExportDialog
          formats={FORMATS}
          scopes={SCOPES}
          scope={scope}
          onScopeChange={setScope}
          fields={FIELDS}
          value={value}
          onChange={setValue}
          destination={{ label: 'Documents/Brochure', onChoose: () => undefined }}
          onExport={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}
```

## Example: Text, an optional check box, and fields by scope

A text field suggests its `options`. An optional boolean cycles unset → on → off → unset. While unset it shows a mixed box and `unsetLabel` (“Document default”) and omits its key. A `fields` function receives the values and scope.

```tsx
import { useState } from 'react'
import { Button, ExportDialog, type ExportField, type ExportValue } from '@kition/tessera/ui'

// Options that depend on the scope, free text with suggestions, and a check box that may stay unset.
function fields(value: ExportValue, scope: string | undefined): ExportField[] {
  return [
    { kind: 'text', name: 'paper', label: 'Paper', placeholder: 'A4', options: ['A4', 'A3', 'Letter'] },
    { kind: 'boolean', name: 'marks', label: 'Crop marks', optional: true },
    { kind: 'scale', name: 'scale', label: 'Scale', formats: ['png'], default: 2 },
    ...(scope === 'range' ? [{ kind: 'boolean' as const, name: 'collate', label: `Collate the ${value.format.toUpperCase()} pages` }] : []),
  ]
}

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'pdf' })
  const [scope, setScope] = useState('all')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button>
      {open ? (
        <ExportDialog
          formats={[
            { id: 'pdf', label: 'PDF', extension: 'pdf' },
            { id: 'png', label: 'PNG', extension: 'png' },
          ]}
          scopes={[
            { id: 'all', label: 'All sheets' },
            { id: 'range', label: 'Sheets', range: true },
          ]}
          scope={scope}
          onScopeChange={setScope}
          fields={fields}
          value={value}
          onChange={setValue}
          onExport={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}
```

## Example: A size, a clearable number, a starting scope and a kit button

```tsx
import { useState } from 'react'
import { Button, ExportDialog, type ExportValue } from '@kition/tessera/ui'

// A kit with a render queue: Add to Queue before Cancel, a size in pixels, and a clearable frame rate.
export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'mp4', width: 1920, height: 1080 })
  const [queued, setQueued] = useState<string[]>([])
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button> {queued.length ? `${queued.length} in the queue` : null}
      {open ? (
        <ExportDialog
          formats={[
            { id: 'mp4', label: 'MP4', extension: 'mp4' },
            { id: 'gif', label: 'GIF', extension: 'gif' },
          ]}
          scopes={[
            { id: 'all', label: 'Whole film' },
            { id: 'selection', label: 'Selected clips' },
          ]}
          defaultScope="selection"
          fields={[
            { kind: 'size', name: 'size', label: 'Size' },
            { kind: 'number', name: 'fps', label: 'Frame rate', unit: 'fps', clearable: true, default: 30 },
          ]}
          value={value}
          onChange={setValue}
          extraActions={(current) => (
            <Button
              onClick={() => {
                setQueued((now) => [...now, `${current.format} ${current.scope}`])
                setOpen(false)
              }}
            >
              Add to Queue
            </Button>
          )}
          onExport={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}
```

## Example: Progress, Stop and a failure

`state` is `running` (a fraction, a phrase), `stopped` after Stop, or `error` (“Export failed: {reason}”). Stop needs `onStop`; Cancel and Escape wait while it runs. `preview` shows the result’s pixel and byte size.

```tsx
import { useEffect, useState } from 'react'
import { Button, ExportDialog, type ExportState, type ExportValue } from '@kition/tessera/ui'

// A slow export: the dialog shows its progress and a phrase for the step, and Stop because it can be stopped.
// A failure stays in the dialog with the values.
export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'mp4' })
  const [state, setState] = useState<ExportState>({ status: 'idle' })
  useEffect(() => {
    if (state.status !== 'running') return
    const timer = setTimeout(() => {
      const done = (state.progress ?? 0) + 0.1
      if (done >= 1) setState({ status: 'error', reason: 'the disk is full' })
      else setState({ status: 'running', progress: done, phrase: `Rendering frame ${Math.round(done * 240)} of 240` })
    }, 300)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button>
      {open ? (
        <ExportDialog
          formats={[
            { id: 'mp4', label: 'MP4', extension: 'mp4' },
            { id: 'gif', label: 'GIF', extension: 'gif' },
          ]}
          value={value}
          onChange={setValue}
          preview={{ content: <span>Frame 1</span>, width: 1920, height: 1080, bytes: 48_200_000 }}
          state={state}
          onExport={() => setState({ status: 'running', progress: 0, phrase: 'Starting' })}
          onStop={() => setState({ status: 'stopped' })}
          onClose={() => {
            setOpen(false)
            setState({ status: 'idle' })
          }}
        />
      ) : null}
    </>
  )
}
```

## ExportDialog props

The export dialog of KitCommon 1.0 (CM-F7, CM-F8): format, scope, options, destination; Cancel, then Export.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `formats` (required) | `readonly ExportFormat[]` |  | The formats, in the manifest's order. Up to 6 show as a segmented choice, more as a drop-down. |
| `scopes` | `readonly ExportScope[]` | `[]` | The scopes the kit has; none (or one) draws no scope row. |
| `scope` | `string` |  | The chosen scope's id, when the kit holds it; absent, the dialog holds it, starting at `defaultScope`. |
| `defaultScope` | `string` |  | The scope at first while the dialog holds it (the selection, when there is one). |
| `onScopeChange` | `(scope: string) => void` |  |  |
| `fields` | `readonly ExportField[] \| ((value: ExportValue, scope: string \| undefined) => readonly ExportField[])` | `[]` | The options; a field whose `formats` does not name `value.format` is not shown. A function gives the fields for the values and scope now. A size field accepts `presets` of `{ id, label, width, height }`. Editing either dimension selects Custom. A slider takes `min`, `max` and `step` (0, 100 and 1 by default); its field keeps a typed value within them. |
| `formatDefaults` | `Readonly<Record<string, Readonly<Record<string, unknown>>>>` |  | Defaults by format and parameter. Switching formats keeps valid values, then tries these defaults. |
| `value` (required) | `ExportValue` |  |  |
| `onChange` (required) | `(value: ExportValue) => void` |  | The edited values. Switching formats removes unsupported fields and clears choices without a valid default. |
| `preview` | `ExportPreview` |  |  |
| `destination` | `{ label: string; onChoose?: () => void; suggestedName?: string; onFileNameChange?: (stem: string) => void }` |  | Destination folder and optional Choose… action. `suggestedName` enables editing the stem and may include a listed extension. `onFileNameChange` receives the valid stem, using the suggestion when empty. An illegal character blocks Export until corrected. |
| `state` | `ExportState` | `{ status: 'idle' }` |  |
| `extraActions` | `(current: { format: string; scope: string \| undefined; fields: ExportValue }) => ReactNode` |  | The kit's own buttons, at the bottom before Cancel (Add to Queue), given what the dialog holds now: the format, the scope and every value. |
| `onExport` (required) | `(value: ExportValue) => void` |  | Export or Enter submits the selected format's fields. With an editable name, `value.fileName` includes the format's extension. |
| `onStop` | `() => void` |  | Stops a running export (Stop, and the first Escape while it runs; a second Escape closes the dialog); absent: the export cannot be stopped and no Stop shows. The kit then sets `state` to `stopped`, which says so until the next export. |
| `onClose` (required) | `() => void` |  | Cancel, Escape, a press outside. Not while an export runs. |
| `exportDisabled` | `boolean` | `false` | Export is disabled (a value that does not read). |
| `labels` | `Partial<ExportDialogLabels>` |  |  |
| `uiId` | `string` |  | The dialog's Kit UI id. |
| `testId` | `string` | `'export-dialog'` | The dialog's test id; its parts take `${testId}-format`, `-scope`, `-pages`, `-field-${name}`, `-destination`, `-choose`, `-preview`, `-progress`, `-stopped`, `-error`, `-cancel`, `-export`, `-stop`. |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
- [ContextMenu](context-menu.md): A menu at a point, for right-clicks.
- [Dialog](dialog.md): A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.
- [PreviewDialog](preview-dialog.md): A dialog whose values preview live in the document: the kit supplies begin, update and end.
- [PropertiesDialog](properties-dialog.md): File ▸ Properties…: the facts of the file as read-only rows, the metadata a person may change as fields, and Cancel then Save.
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

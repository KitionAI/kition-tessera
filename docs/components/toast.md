# Toast

A short notice at the top. Render Toaster once; call toast() or toast.success(), .error(), .loading(), .promise() anywhere, with an id to replace a notice and an action button.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/toast/)

```ts
import { Toaster } from '@kition/tessera/ui'
```

## Example: Levels

```tsx
import { Button, toast } from '@kition/tessera/ui'

// Render <Toaster /> once near the root of the editor; toast() can then be called from anywhere.
export default function Demo() {
  return (
    <div className="demo-row">
      <Button onClick={() => toast('success', 'Saved', 'Budget 2027.xlsx')}>Success</Button>
      <Button onClick={() => toast('info', 'Agent is working', 'Rewriting slide 3')}>Info</Button>
      <Button onClick={() => toast('error', 'Could not save', 'The disk is full')}>Error</Button>
    </div>
  )
}
```

## Example: Actions, promises, sticky notices

```tsx
import { Button, toast } from '@kition/tessera/ui'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default function Demo() {
  return (
    <div className="demo-row">
      <Button onClick={() => toast.info('Row deleted', { action: { label: 'Undo', onClick: () => toast.success('Row restored') } })}>With an action</Button>
      <Button onClick={() => void toast.promise(wait(1500).then(() => 3), { loading: 'Exporting…', success: (count) => `Exported ${count} files`, error: 'Export failed' })}>A promise</Button>
      <Button onClick={() => toast.error('Offline', { id: 'network', duration: Number.POSITIVE_INFINITY, description: 'Changes are kept until you reconnect.' })}>Sticky</Button>
      <Button variant="ghost" onClick={() => toast.dismiss()}>Dismiss all</Button>
    </div>
  )
}
```

## Example: Placement and one at a time

`toast.configure({ placement, offset, single, testId, closeButton })` sets them for every Toaster, including one an editor frame mounts that the kit cannot pass props to; a Toaster’s own props win. `single` lets a new notice replace the one showing.

```tsx
import { useEffect } from 'react'
import { Button, toast } from '@kition/tessera/ui'

export default function Demo() {
  // A kit sets this once for the Toaster its editor frame mounts; here it is put back on leaving.
  useEffect(() => {
    const before = toast.configuration()
    return () => toast.configure({ placement: undefined, offset: undefined, single: undefined, testId: undefined, ...before })
  }, [])
  return (
    <div className="demo-row">
      <Button onClick={() => toast.configure({ placement: 'bottom', offset: 36, single: true, testId: 'design-toasts' })}>At the bottom, one at a time</Button>
      <Button onClick={() => toast.configure({ placement: 'top', offset: 12, single: false })}>Back to the top</Button>
      <Button variant="primary" onClick={() => toast.success(`Exported at ${new Date().toLocaleTimeString()}`)}>
        Show a notice
      </Button>
    </div>
  )
}
```

## Toaster props

Where notices appear: centred at the top, `offset` px down (below a host's tab strip), unless
its props or `toast.configure` say otherwise (`ToasterOptions`).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `placement` | `'top' \| 'bottom' \| 'top-start' \| 'top-end' \| 'bottom-start' \| 'bottom-end'` |  | `top` (centred, the default), `bottom` (centred), or a corner: `top-end`, `bottom-end`, `top-start`, `bottom-start`. |
| `offset` | `number` |  | The distance from that edge in px (12 by default): below a host's tab strip, above a status bar. |
| `single` | `boolean` |  | One notice at a time: a new notice replaces the one showing. |
| `testId` | `string` |  | The notices' container's test id; each notice's is `${testId}-item`. |
| `closeButton` | `boolean` |  | Each notice has a close button (true by default). |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
- [SubMenu and MenuRow](submenu.md): A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).
- [ContextMenu](context-menu.md): A menu at a point, for right-clicks.
- [Dialog](dialog.md): A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.
- [PreviewDialog](preview-dialog.md): A dialog whose values preview live in the document: the kit supplies begin, update and end.
- [PropertiesDialog](properties-dialog.md): File ▸ Properties…: the facts of the file as read-only rows, the metadata a person may change as fields, and Cancel then Save.
- [ExportDialog](export-dialog.md): The one export dialog of every kit: format, scope, the format’s options and destination, a preview beside them, and Cancel then Export; it shows progress, Stop, and a failure inside it.
- [NoticeCard](notice-card.md): A non-modal card in a corner of the window: a title, a body, a primary and a secondary action, and a close button; it takes no focus and stays until the person acts or closes it.
- [Modal](modal.md): A composable modal dialog for host apps: header, content, footer; it traps focus and closes on Escape or an outside press.
- [Tooltip](tooltip.md): A short label shown on hover or keyboard focus, for an icon or a status that needs a word.
- [Popover](popover.md): Floating content anchored to a trigger, positioned to stay on screen: filters, pickers, small forms.
- [Sheet](sheet.md): A panel that slides in from the right to edit one thing beside the work, guarding unsaved changes; from the left, it holds an app’s navigation on a phone.
- [Confirm](confirm.md): `useConfirm()` asks a yes-or-no question and resolves a promise; asks queue one at a time.
- [Command](command.md): A searchable list of commands or choices: type to filter, arrows and Enter to pick.
- [Layer stack and AnchoredPanel](layers.md): One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

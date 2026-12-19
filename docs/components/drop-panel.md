# DropPanel

A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/drop-panel/)

```ts
import { DropPanel } from '@kition/tessera/ui'
```

## When to use

- A few settings or a group of buttons under a button: a one-row ribbon group’s More panel, a collapsed ribbon group.

## When not to

- A list of actions: use MenuButton.
- A form that needs OK and Cancel: use Dialog.

## Example: A setting under a button

```tsx
import { useRef, useState } from 'react'
import { Button, DropPanel, NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [radius, setRadius] = useState(8)
  return (
    <span ref={anchor}>
      <Button onClick={() => setOpen(!open)}>Corner radius ▾</Button>
      <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="Corner radius">
        <div style={{ padding: 12, width: 220 }}>
          <NumberField label="Radius" value={radius} min={0} max={64} unit="px" onChange={(value) => setRadius(value)} />
        </div>
      </DropPanel>
    </span>
  )
}
```

## Example: A choice closes it

A command, tool or host button in the panel closes it, and so does a click on an element marked `data-closes-panel`. A choice the panel cannot see as a press (a row of a menu inside it, a click that waits for a double-click) calls the function `useDropPanelClose()` returns; it is null outside a panel.

```tsx
import { useRef, useState } from 'react'
import { Button, DropPanel, MenuButton, MenuItem, useDropPanelClose } from '@kition/tessera/ui'

/** A menu inside the panel: picking a row is the choice, so the panel closes too. */
function FreezeMenu({ onPick }: { onPick: (rows: number) => void }) {
  const close = useDropPanelClose()
  return (
    <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Freeze Panes ▾</Button>}>
      {[1, 2, 3].map((rows) => (
        <MenuItem
          key={rows}
          label={`Freeze to Row ${rows + 1}`}
          onSelect={() => {
            onPick(rows)
            close?.()
          }}
        />
      ))}
    </MenuButton>
  )
}

export default function Demo() {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('nothing yet')
  return (
    <span ref={anchor}>
      <Button onClick={() => setOpen(!open)}>View ▾</Button>
      <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="View">
        <div style={{ padding: 12, display: 'flex', gap: 8 }}>
          <Button data-closes-panel="" onClick={() => setPicked('gridlines')}>
            Gridlines
          </Button>
          <FreezeMenu onPick={(rows) => setPicked(`${rows} frozen rows`)} />
        </div>
      </DropPanel>
      <span style={{ marginLeft: 12 }}>Picked: {picked}</span>
    </span>
  )
}
```

## DropPanel props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  |  |
| `anchor` (required) | `RefObject<HTMLElement \| null>` |  |  |
| `onClose` (required) | `() => void` |  |  |
| `label` (required) | `string` |  |  |
| `className` | `string` | `''` |  |
| `testId` | `string` |  |  |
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
- [Layer stack and AnchoredPanel](layers.md): One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.

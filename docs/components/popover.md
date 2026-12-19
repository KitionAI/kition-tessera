# Popover

Floating content anchored to a trigger, positioned to stay on screen: filters, pickers, small forms.

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/popover/)

```ts
import { Popover, PopoverContent, PopoverAnchor } from '@kition/tessera/ui'
```

## When to use

- Filter, sort, and group controls of a table.
- A picker under a button.

## When not to

- A list of commands: use MenuButton.

## Example: A filter

```tsx
import { Button, Popover, PopoverContent, PopoverTrigger, Select, Switch } from '@kition/tessera/ui'
import { FunnelIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="secondary" size="sm">
          <FunnelIcon /> Filter
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start">
        <div style={{ display: 'grid', gap: 12, padding: 14 }}>
          <strong style={{ fontSize: 13 }}>Show records where</strong>
          <Select size="md" defaultValue="open">
            <option value="open">Status is Open</option>
            <option value="done">Status is Done</option>
          </Select>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
            Include archived <Switch aria-label="Include archived" />
          </label>
        </div>
      </PopoverContent>
    </Popover>
  )
}
```

## Example: Beside an anchor, the keyboard left where it was

`keepFocus` leaves the focus where it is as the popover opens and closes (an editor’s canvas keeps the keyboard). With `anchorInside`, a press on the `PopoverAnchor` is not outside, so the anchor’s own click closes the popover rather than the press closing it and the click opening it again. A menu or kit window opened above the popover takes Escape and its own presses first (the layer stack).

```tsx
import { useState } from 'react'
import { Popover, PopoverAnchor, PopoverContent, SwatchButton, ColorGrid } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [color, setColor] = useState('#5645D4')
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <SwatchButton color={color} label={color} aria-label="Stroke colour" aria-expanded={open} onClick={() => setOpen((was) => !was)} />
      </PopoverAnchor>
      <PopoverContent keepFocus anchorInside align="start" style={{ width: 'auto', padding: 8 }}>
        <ColorGrid
          selected={color}
          onPick={(picked) => {
            setColor(picked)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
```

## Popover props

Floating content anchored to a trigger: filters, pickers, small forms.

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## PopoverContent props

The popover's panel: 12px radius, a hairline, the floating shadow; 288px wide unless `className`
says otherwise. It is on Tessera's layer stack: with a menu, a popover or a kit window
(`useLayer`) opened above it, Escape and a press in that layer go to it first.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keepFocus` | `boolean` |  | Leaves the focus where it is as the popover opens and closes (the keyboard stays with the editor's canvas or the field that opened it), in place of moving it into the panel and back to the trigger. |
| `anchorInside` | `boolean` |  | A press on the `PopoverAnchor`'s element is not a press outside (the anchor's own click opens and closes the popover, rather than the press closing it and the click opening it again). |
| `returnFocus` | `boolean` | `true` | As it closes, the keyboard goes back to the element that had it when the popover opened, when nothing else has it then (a popover opened from state at a `PopoverAnchor`, with no trigger). Not with `keepFocus`. `false`: the page keeps it. True by default. |
| `onPlaced` | `() => void` |  | Called once the popover is placed beside its anchor, before its fade-in starts. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## PopoverAnchor props

Places the popover beside this element in place of its trigger (a field, a row).

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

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
- [Sheet](sheet.md): A panel that slides in from the right to edit one thing beside the work, guarding unsaved changes; from the left, it holds an app’s navigation on a phone.
- [Confirm](confirm.md): `useConfirm()` asks a yes-or-no question and resolves a promise; asks queue one at a time.
- [Command](command.md): A searchable list of commands or choices: type to filter, arrows and Enter to pick.
- [Layer stack and AnchoredPanel](layers.md): One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

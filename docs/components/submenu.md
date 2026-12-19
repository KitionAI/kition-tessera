# SubMenu and MenuRow

A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).

Category: Menus and overlays · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/submenu/)

```ts
import { SubMenu, MenuRow } from '@kition/tessera/ui'
```

## When to use

- A desktop menu’s nested choices: Order, Insert, a Fill colour grid.
- A context menu’s top row of icon actions (Copy, Cut, Paste), or Ungroup as an icon beside Group.

## When not to

- A menu whose next level replaces it at the same point: use a MenuItem with `submenu`.
- Many choices of one kind: use a grid or a list in a Popover.

## Keyboard

| Keys | What they do |
| --- | --- |
| Right, Enter, Space (on the row) | Open the flyout and move into its first row. |
| Left, Escape (in the flyout) | Close only the flyout, back to its row. |
| Left, Right (in a MenuRow) | Move between the row’s items; Up and Down treat the row as one stop. |

## Example: A shape’s context menu

The flyout opens when the pointer rests on its row, on a click (which moves the focus in; a second click closes it) and on Right; it stays open when the pointer leaves for the page and closes when another row is hovered, except a row the pointer crosses on its way into the flyout (the safe triangle), which takes over only once the pointer rests there 300 ms or turns away. A disabled row opens nothing. `closeOnViewChange` closes the menu on a scroll outside, a resize or the window losing the focus; `ownKeys` keeps every key in it from the editor.

```tsx
import { useState } from 'react'
import { ColorGrid, ContextMenu, MenuItem, MenuRow, MenuSeparator, SubMenu, toast, type ContextMenuPoint } from '@kition/tessera/ui'
import { BringToFrontIcon, ClipboardPasteIcon, CopyIcon, GroupIcon, LayersIcon, PaintBucketIcon, ScissorsIcon, SendToBackIcon, TypeIcon, UngroupIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  const pick = (name: string) => toast('info', name)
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
      <ContextMenu at={at} onClose={() => setAt(null)} label="Shape" closeOnViewChange ownKeys testId="shape-menu">
        <MenuRow label="Clipboard">
          <MenuItem icon={CopyIcon} label="Copy" iconOnly onSelect={() => pick('Copy')} />
          <MenuItem icon={ScissorsIcon} label="Cut" iconOnly onSelect={() => pick('Cut')} />
          <MenuItem icon={ClipboardPasteIcon} label="Paste" iconOnly onSelect={() => pick('Paste')} />
          <MenuItem icon={TypeIcon} label="Paste Text Only" iconOnly onSelect={() => pick('Paste Text Only')} />
        </MenuRow>
        <MenuSeparator />
        <MenuRow>
          <MenuItem icon={GroupIcon} label="Group" onSelect={() => pick('Group')} />
          <MenuItem icon={UngroupIcon} label="Ungroup" iconOnly onSelect={() => pick('Ungroup')} />
        </MenuRow>
        <SubMenu label="Order" icon={LayersIcon} testId="shape-order">
          <MenuItem icon={BringToFrontIcon} label="Bring to Front" onSelect={() => pick('Bring to Front')} />
          <MenuItem icon={SendToBackIcon} label="Send to Back" onSelect={() => pick('Send to Back')} />
        </SubMenu>
        <SubMenu label="Fill" icon={PaintBucketIcon} testId="shape-fill">
          <ColorGrid onPick={(color) => pick(`Fill ${color}`)} />
        </SubMenu>
        <SubMenu label="Hyperlink" disabled>
          <MenuItem label="Edit Link" onSelect={() => undefined} />
        </SubMenu>
      </ContextMenu>
    </>
  )
}
```

## SubMenu props

A row that opens a menu beside it (a flyout, `kui-submenu-popover`), as desktop menus do: the
row is a real `button` (`role="menuitem"`, `aria-haspopup`, `aria-expanded`) with an icon and a
chevron, and may be disabled. The flyout opens when the pointer comes onto the row, on a click
(which also moves the focus into it; a second click closes it), and on Right, Enter or Space
(the focus goes to its first row). It stays open when the pointer leaves for the page, and
closes when the pointer or the focus goes to another row of the same menu, on Left or Escape
(back to its row), and with the menu. It opens on the row's right, on its left when the right has
no room, kept inside the window (scrolling when taller). A click on the row never closes the
menu around it; a choice in the flyout closes the whole menu. Inside a `MenuButton` or a
`ContextMenu`; while a `ContextMenu`'s filter has words, its rows show in place under its label
as a heading (a `MenuGroup` with the flyout's test id).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The row's text, and the flyout's accessible name. |
| `icon` | `IconComponent` |  |  |
| `disabled` | `boolean` |  | Dims the row and its chevron; it opens nothing. |
| `children` (required) | `ReactNode` |  | The flyout's rows: `MenuItem`s, separators, `SubMenu`s to any depth, or any control (a `ColorGrid`). |
| `testId` | `string` |  | The row's test id. |
| `menuTestId` | `string` |  | The flyout's test id; `${testId}-menu` by default. |
| `uiId` | `string` |  | A Kit UI id on the row. |
| `className` | `string` |  | Added to the row's `kui-menu-item`. |

## MenuRow props

Menu items side by side, as one row of the menu (`kui-menu-row`): a top row of icon actions
(Copy, Cut, Paste, Paste Text Only), or a row with a smaller second choice beside it (Group,
and Ungroup as an icon-only item). An item that is not icon-only takes the room left. Up and
Down treat the row as one stop; Left and Right move between its items.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |
| `label` | `string` |  |  |
| `testId` | `string` |  |  |

## See also

- [MenuButton](menu-button.md): A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).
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
- [DropPanel](drop-panel.md): A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.

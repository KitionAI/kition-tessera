# Tabs

Sections of one page under a row of tabs; arrow keys move between them.

Category: Navigation · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/tabs/)

```ts
import { Tabs } from '@kition/tessera/ui'
```

## When not to

- Two or three views of the same data: use Segmented.

## Keyboard

| Keys | What they do |
| --- | --- |
| Left, Right | Open the previous or the next tab, wrapping at the ends; disabled tabs are skipped. |
| Home, End | Open the first or the last tab. |
| Delete (with onClose) | Close the focused tab. |
| Context Menu, Shift+F10 (with onContextMenu) | Open the focused tab’s menu. |
| F2, a double-click (with onRenameRequest) | Ask to rename the tab. |
| Enter in the rename field | Rename; on a name `renameCheck` refuses, the field stays open and says why. |
| Up, Down (orientation="vertical") | Open the previous or the next tab, as Left and Right do. |
| Escape while dragging a tab | Put it back where it was (with `reorderLive`, `onReorder` gets its first index again). |
| Left, Right with `navigation` | Nothing: each tab is in the Tab order, as page links are. |
| Any of these (with `keys={false}`) | Nothing: the keys reach the editor (an NLE’s sequence tabs leave the arrows to the playhead). Keys the row does take never reach the page around it. |

## Example: With a range control

`label` names the tab row; `selectOn="press"` opens a tab as it is pressed rather than on the click.

```tsx
import { Segmented, Tabs } from '@kition/tessera/ui'
import { useState } from 'react'

export default function Demo() {
  const [range, setRange] = useState<'24h' | '7d' | '30d'>('7d')
  return (
    <Tabs
      extra={<Segmented label="Range" value={range} onChange={setRange} segments={[{ value: '24h', label: '24h' }, { value: '7d', label: '7d' }, { value: '30d', label: '30d' }]} />}
      items={[
        { key: 'usage', label: 'Usage', children: `Generations in the last ${range}.` },
        { key: 'ledger', label: 'Credit ledger', children: 'Every credit added and spent.' },
        { key: 'keys', label: 'API keys', children: 'Keys this account created.' },
        { key: 'audit', label: 'Audit log', disabled: true },
      ]}
    />
  )
}
```

## Example: A panel the kit draws

With `panelId` the tabs name the kit’s own panel and draw none; each tab takes its test id.

```tsx
import { useState } from 'react'
import { Tabs, tabIdOf } from '@kition/tessera/ui'

const PAGES = { number: 'Number', alignment: 'Alignment', font: 'Font', border: 'Border' } as const
type Page = keyof typeof PAGES

export default function Demo() {
  const [page, setPage] = useState<Page>('number')
  return (
    <div>
      <Tabs panelId="format-page" activeKey={page} onChange={(key) => setPage(key as Page)} items={Object.entries(PAGES).map(([key, label]) => ({ key, label, testId: `fc-tab-${key}` }))} />
      <div id="format-page" role="tabpanel" aria-labelledby={tabIdOf('format-page', page)} data-testid={`fc-page-${page}`} style={{ padding: '12px 0' }}>
        The {PAGES[page]} page, drawn by the dialog itself.
      </div>
    </div>
  )
}
```

## Example: Closable tabs dragged into order

With `onClose`, each tab (but `closable: false` ones) gets a close button out of the tab order, and a middle click or Delete closes it; `closeButton` shows it on `every` tab, the `active` one, or on `hover`, and `closeSide` puts it before the label. With `onReorder`, a tab dragged along the row reports the index it lands at; a press without a drag still opens it. A tab takes its own `title`, `uiId` and `data`. Without these props the tabs are as before.

```tsx
import { useState } from 'react'
import { Tabs, type TabItem } from '@kition/tessera/ui'

export default function Demo() {
  const [tabs, setTabs] = useState(['Sequence 01', 'Sequence 02', 'Interview', 'B-roll'])
  const [active, setActive] = useState('Sequence 01')
  const items: TabItem[] = tabs.map((name) => ({ key: name, label: name, testId: `seq-tab-${name}`, uiId: 'control:timeline.tab', closeUiId: 'control:timeline.tab.close', data: { sequence: name } }))
  return (
    <Tabs
      items={items}
      activeKey={active}
      onChange={setActive}
      onClose={(key) => {
        const at = tabs.indexOf(key)
        const rest = tabs.filter((name) => name !== key)
        setTabs(rest)
        if (key === active) setActive(rest[Math.min(at, rest.length - 1)] ?? '')
      }}
      closeButton="hover"
      onReorder={(key, index) => {
        const rest = tabs.filter((name) => name !== key)
        rest.splice(index, 0, key)
        setTabs(rest)
      }}
      extra={<span>{tabs.length} open</span>}
    />
  )
}
```

## Example: A status bar’s tabs with a menu and rename in place

`size` (`2xs`, `3xs`) draws compact boxed tabs for a status bar or a panel strip. `onContextMenu` gets a right-click on a tab (or the Context Menu key) with its key. `renaming` puts a RenameField in a tab’s place, starting from its text; `onRename` gets the text on Enter or a blur, `null` on Escape.

```tsx
import { useState } from 'react'
import { ContextMenu, MenuItem, Tabs, type ContextMenuPoint } from '@kition/tessera/ui'

export default function Demo() {
  const [layouts, setLayouts] = useState(['Model', 'Layout1', 'Layout2'])
  const [space, setSpace] = useState('Model')
  const [menu, setMenu] = useState<(ContextMenuPoint & { key: string }) | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  return (
    <div className="demo-row" style={{ padding: 4, background: 'var(--kit-surface-muted)' }}>
      <Tabs
        size="3xs"
        items={layouts.map((name) => ({ key: name, label: name, title: name, testId: `layout-${name}` }))}
        activeKey={space}
        onChange={setSpace}
        onContextMenu={(key, event) => {
          const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
          setMenu({ key, x: 'clientX' in event ? event.clientX : box.left, y: 'clientY' in event ? event.clientY : box.bottom })
        }}
        renaming={renaming}
        onRename={(key, text) => {
          setRenaming(null)
          const name = text?.trim()
          if (!name || name === key || layouts.includes(name)) return
          setLayouts(layouts.map((one) => (one === key ? name : one)))
          if (space === key) setSpace(name)
        }}
        renameLabel="Rename layout"
      />
      <ContextMenu at={menu} onClose={() => setMenu(null)} label="Layout">
        <MenuItem label="Rename" disabled={menu?.key === 'Model'} onSelect={() => setRenaming(menu?.key ?? null)} />
        <MenuItem label="Copy" disabled={menu?.key === 'Model'} onSelect={() => menu && setLayouts([...layouts, `${menu.key} (2)`])} />
        <MenuItem label="Delete" disabled={menu?.key === 'Model'} onSelect={() => menu && setLayouts(layouts.filter((one) => one !== menu.key))} />
      </ContextMenu>
    </div>
  )
}
```

## Example: A workbook’s sheet tabs

A tab’s `action` is kit content inside it (the open sheet’s menu arrow), drawn in one box with it; a press there neither opens nor drags the tab. Its `style` and `className` go on its outer element (a colour stripe). `dragPreview="live"` draws a copy of the tab under the pointer (`${testId}-drag-ghost`) and moves the others aside, with an insertion mark (`${testId}-drop-mark`, `data-slot` the index `onReorder` gets); `mark` keeps the others put. `dragScroll` scrolls the row while a tab is held at its end; `dropBand` refuses a drop that far above or below the row (`data-drop="none"`). Escape, the window losing the focus, or a release outside the page puts the tab back. `onRenameRequest` asks for a rename on a double-click or F2; `renameCheck` keeps the field open on a name the kit refuses and says why under it; `renameMaxLength` and `renameGrow` fit the field to the name.

```tsx
import { useState, type CSSProperties } from 'react'
import { MenuButton, MenuItem, RibbonSplitArrow, Tabs } from '@kition/tessera/ui'

type Sheet = { name: string; color?: string }

export default function Demo() {
  const [sheets, setSheets] = useState<Sheet[]>([{ name: 'Budget', color: '#2f9e44' }, { name: 'Q1' }, { name: 'Q2', color: '#e8590c' }, { name: 'Q3' }, { name: 'Q4' }, { name: 'Notes' }])
  const [active, setActive] = useState('Budget')
  const [renaming, setRenaming] = useState<string | null>(null)
  const move = (name: string, index: number) => {
    const rest = sheets.filter((sheet) => sheet.name !== name)
    rest.splice(index, 0, sheets.find((sheet) => sheet.name === name) as Sheet)
    setSheets(rest)
  }
  return (
    <div style={{ maxWidth: 420, padding: 4, background: 'var(--kit-surface-muted)' }}>
      <Tabs
        size="2xs"
        label="Sheets"
        items={sheets.map((sheet) => ({
          key: sheet.name,
          label: sheet.name,
          testId: `sheet-tab-${sheet.name}`,
          // A colour stripe under the name, through the tab's own style.
          style: sheet.color ? ({ boxShadow: `inset 0 -3px 0 ${sheet.color}` } as CSSProperties) : undefined,
          // The open sheet's menu arrow, inside its tab.
          action:
            sheet.name === active ? (
              <MenuButton portal label="Sheet" trigger={({ open, toggle }) => <RibbonSplitArrow label="Sheet menu" open={open} onClick={toggle} data-testid="sheet-menu-arrow" />}>
                <MenuItem label="Rename" onSelect={() => setRenaming(sheet.name)} />
                <MenuItem label="Delete" disabled={sheets.length === 1} onSelect={() => setSheets(sheets.filter((one) => one.name !== sheet.name))} />
              </MenuButton>
            ) : undefined,
        }))}
        activeKey={active}
        onChange={setActive}
        // Drag a tab: a copy follows the pointer and the others move aside; held at the row's end it
        // scrolls; let go far below the row and it stays where it was.
        onReorder={move}
        dragPreview="live"
        dragScroll
        dropBand={12}
        // Double-click or F2 to rename; a name in use or one with : \ / ? * [ ] keeps the field open.
        onRenameRequest={setRenaming}
        renaming={renaming}
        renameMaxLength={31}
        renameGrow
        renameCheck={(key, text) => {
          const name = text.trim()
          if (!name) return 'A sheet needs a name.'
          if (/[:\\/?*[\]]/.test(name)) return 'A sheet name cannot hold : \\ / ? * [ or ].'
          if (sheets.some((sheet) => sheet.name !== key && sheet.name.toLowerCase() === name.toLowerCase())) return 'Another sheet has this name.'
          return null
        }}
        onRename={(key, text) => {
          setRenaming(null)
          const name = text?.trim()
          if (!name || name === key) return
          setSheets(sheets.map((sheet) => (sheet.name === key ? { ...sheet, name } : sheet)))
          if (active === key) setActive(name)
        }}
        renameTestId="sheet-rename"
        testId="sheet-tabs"
      />
    </div>
  )
}
```

## Example: Navigation between pages, with a menu button in the open tab

`navigation` draws the row as a `navigation` landmark of plain buttons in the Tab order, the open one `aria-current="page"`, with no tab roles and no panel: for a document’s tables and dashboards, or a table’s views. The open view’s menu button is its `action`, with its own test id. A rename that ends with the keyboard in its field gives it back to the renamed tab.

```tsx
import { useState } from 'react'
import { EllipsisIcon } from '@kition/tessera/icons/react'
import { IconButton, MenuButton, MenuItem, Tabs } from '@kition/tessera/ui'

export default function Demo() {
  const [views, setViews] = useState(['Grid', 'Kanban', 'Gallery'])
  const [shown, setShown] = useState('Grid')
  const [renaming, setRenaming] = useState<string | null>(null)
  return (
    <Tabs
      navigation
      label="Views"
      size="2xs"
      items={views.map((view) => ({
        key: view,
        label: view,
        testId: `view-tab-${view}`,
        // The open view's menu button, inside its tab, with its own test id.
        action:
          view === shown ? (
            <MenuButton portal label={`Options for ${view}`} trigger={({ open, toggle }) => <IconButton icon={EllipsisIcon} label="View options" size="4xs" aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid={`view-menu-${view}`} />}>
              <MenuItem label="Rename" onSelect={() => setRenaming(view)} />
              <MenuItem label="Duplicate" onSelect={() => setViews([...views, `${view} copy`])} />
              <MenuItem label="Delete" tone="danger" disabled={views.length === 1} onSelect={() => setViews(views.filter((one) => one !== view))} />
            </MenuButton>
          ) : undefined,
      }))}
      activeKey={shown}
      onChange={setShown}
      renaming={renaming}
      onRename={(key, text) => {
        setRenaming(null)
        const name = text?.trim()
        if (!name || views.includes(name)) return
        setViews(views.map((view) => (view === key ? name : view)))
        if (shown === key) setShown(name)
      }}
    />
  )
}
```

## Example: A rail of panels that closes on its open tab

`orientation="vertical"` stands the tabs in a column (`aria-orientation`, Up and Down). `onReselect` hears a click on the open tab, which a rail uses to close its panel; `activeKey={null}` opens none, the first tab keeping the tab stop.

```tsx
import { useState } from 'react'
import { Tabs } from '@kition/tessera/ui'

const PANELS = [
  { key: 'file', label: 'File' },
  { key: 'assets', label: 'Assets' },
  { key: 'layers', label: 'Layers' },
]

export default function Demo() {
  const [open, setOpen] = useState<string | null>('layers')
  return (
    <div style={{ display: 'flex', gap: 12, height: 180 }}>
      <Tabs
        orientation="vertical"
        size="2xs"
        label="Left panels"
        items={PANELS}
        activeKey={open}
        onChange={setOpen}
        onReselect={() => setOpen(null)}
        testId="rail"
      />
      <div style={{ flex: 1, padding: 12, border: '1px solid var(--kit-border)', borderRadius: 8 }}>
        {open ? `The ${open} panel` : 'Panel closed: press a tab to open it.'}
      </div>
    </div>
  )
}
```

## Example: Sheet tabs that swap while dragged, renamed and dragged from the field

`reorderLive` reorders the kit’s items as the tab passes the others (Escape or a lost focus puts it back). `dropBand={{ block, inline }}` refuses a drop past the first tab’s start or the last tab’s end (`inline: 0`: let go on New Sheet, nothing moves). `renameDrag`: a press in the rename field dragged out of the tab ends the rename with what was typed and drags the tab. `renameFocus="none"` leaves the keyboard to the kit after a rename (here, the grid).

```tsx
import { useRef, useState } from 'react'
import { IconButton, Tabs } from '@kition/tessera/ui'
import { PlusIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [sheets, setSheets] = useState(['Sheet1', 'Sheet2', 'Sheet3'])
  const [active, setActive] = useState('Sheet1')
  const [renaming, setRenaming] = useState<string | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const move = (name: string, index: number) =>
    setSheets((was) => {
      const rest = was.filter((one) => one !== name)
      return [...rest.slice(0, index), name, ...rest.slice(index)]
    })
  return (
    <div className="demo-stack" style={{ maxWidth: 460 }}>
      <div ref={grid} tabIndex={-1} style={{ height: 60, border: '1px solid var(--kit-border)', borderRadius: 8, padding: 8 }}>
        The grid (it takes the keyboard after a rename)
      </div>
      <div className="demo-row" style={{ gap: 4 }}>
        <Tabs
          size="2xs"
          label="Sheets"
          items={sheets.map((name) => ({ key: name, label: name, text: name }))}
          activeKey={active}
          onChange={setActive}
          onReorder={move}
          reorderLive
          dropBand={{ block: 12, inline: 0 }}
          onRenameRequest={setRenaming}
          renaming={renaming}
          renameDrag
          renameFocus="none"
          onRename={(from, to) => {
            setRenaming(null)
            if (to && to.trim() && to !== from) {
              setSheets((was) => was.map((one) => (one === from ? to.trim() : one)))
              if (active === from) setActive(to.trim())
            }
            grid.current?.focus()
          }}
        />
        <IconButton icon={PlusIcon} label="New sheet" size="2xs" onClick={() => setSheets((was) => [...was, `Sheet${was.length + 1}`])} />
      </div>
    </div>
  )
}
```

## Example: A board’s pages

`activation="manual"`: the arrows move the focus, Enter or Space opens the tab; `keepFocus` leaves the keyboard on the canvas after a press; `onEscape` hands it back; `keepActiveInView` and `wheelScroll` for a long strip.

```tsx
import { useRef, useState } from 'react'
import { Tabs } from '@kition/tessera/ui'

const PAGES = ['Page 1', 'Page 2', 'Page 3'].map((label, at) => ({ key: `p${at + 1}`, label, text: label }))

export default function Demo() {
  const [open, setOpen] = useState('p1')
  const canvas = useRef<HTMLDivElement>(null)
  return (
    <div className="demo-stack">
      <div ref={canvas} className="demo-target" tabIndex={0}>
        Canvas ({PAGES.find((page) => page.key === open)?.label})
      </div>
      <Tabs items={PAGES} activeKey={open} onChange={setOpen} size="2xs" activation="manual" keepFocus onEscape={() => canvas.current?.focus()} keepActiveInView wheelScroll label="Pages" />
    </div>
  )
}
```

## Example: A strip that leaves the keys to the editor

`keepFocus` covers the close buttons too; `pressEndsEdit` ends the typing in a field outside the row as a tab is pressed; `passModifiedKeys` leaves Cmd/Ctrl/Alt keys to the page; `onChange` says whether the pointer or the keyboard opened the tab. The open tab carries its menu arrow (`action`): Enter on another tab moves it there and the tab keeps the keyboard. `keepActiveInView` follows a reorder too. `--kui-tabs-max-width`, `--kui-tabs-no-drop-cursor` and `--kui-tabs-selected-mark` let a kit change the compact width, the cursor off the drop band and the open tab's mark.

```tsx
import { useState } from 'react'
import { IconButton, Tabs, TextInput } from '@kition/tessera/ui'
import { ChevronDownIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [tabs, setTabs] = useState(['Sequence 01', 'Sequence 02', 'Rough cut', 'Final'])
  const [open, setOpen] = useState('Sequence 01')
  const [said, setSaid] = useState('Click a tab: the keys stay in the box below.')
  const [note, setNote] = useState('')
  return (
    <div className="demo-stack" style={{ maxWidth: 360 }}>
      <Tabs
        size="2xs"
        label="Sequences"
        testId="demo-sequences"
        listTestId="demo-sequences-list"
        keepFocus
        pressEndsEdit
        passModifiedKeys
        keepActiveInView
        activeKey={open}
        onChange={(key, how) => {
          setOpen(key)
          setSaid(`${key} opened by the ${how}`)
        }}
        onClose={(key) => setTabs((was) => was.filter((one) => one !== key))}
        onReorder={(key, index) =>
          setTabs((was) => {
            const rest = was.filter((one) => one !== key)
            return [...rest.slice(0, index), key, ...rest.slice(index)]
          })
        }
        items={tabs.map((name) => ({
          key: name,
          label: name,
          // The open tab's menu arrow: Enter on another tab moves it there and keeps the keyboard.
          action: name === open ? <IconButton size="4xs" icon={ChevronDownIcon} label={`${name} menu`} tabIndex={-1} /> : undefined,
        }))}
      />
      <TextInput size="xs" placeholder="A field being edited" value={note} onChange={(event) => setNote(event.target.value)} />
      <span style={{ color: 'var(--kit-text-muted)' }}>{said}</span>
    </div>
  )
}
```

## Tabs props

Sections of one page under a row of tabs; arrow keys move between tabs.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `readonly TabItem[]` |  |  |
| `activeKey` | `string \| null` |  | The open tab, when the screen holds it (with `onChange`); otherwise `defaultActiveKey` or the first. `null`: no tab is open (a rail whose panel is closed); the first tab takes the Tab key. |
| `defaultActiveKey` | `string` |  |  |
| `onChange` | `(key: string, how: TabChangeHow) => void` |  | A tab opens; `how` says whether by the pointer (a click, a press with `selectOn="press"`) or the keyboard (the arrows, Home, End, Enter, Space), for a kit that sends the keys on after a click but leaves them on the tab after Enter. |
| `onReselect` | `(key: string, how: TabChangeHow) => void` |  | A click (or Enter, Space) on the tab that is already open: a rail's tab closes its panel (the kit then gives `activeKey={null}`). `onChange` is not called for it. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | `vertical`: the tabs stand in a column (a left rail), `aria-orientation="vertical"`, Up and Down move between them (Left and Right too), and a drag moves them up and down. `horizontal` by default. |
| `reorderLive` | `boolean` | `false` | With `onReorder`: the kit's items reorder while the tab is dragged, as it passes the others (`onReorder` on each pass; the tabs swap places live); Escape or the window losing the focus calls `onReorder` once more with the tab's first index, putting it back. |
| `renameDrag` | `boolean` | `false` | A press inside the rename field that is dragged out of the tab's box drags the tab: the rename ends first, keeping what was typed (`onRename` with the text, or `null` when `renameCheck` refuses it). Inside the box the press selects text as usual. |
| `extra` | `ReactNode` |  | Content at the end of the tab row (a filter, an action). |
| `className` | `string` |  |  |
| `testId` | `string` |  |  |
| `panelId` | `string` |  | The id of a panel the kit draws itself, under or beside the tab row (a dialog whose pages are its own): every tab's `aria-controls` names it, and each tab's id is `${panelId}-tab-${key}`, for the panel's `aria-labelledby`. Give the panel `role="tabpanel"`. Tabs then draws no panel of its own, whatever the items hold. |
| `navigation` | `boolean` |  | The row moves between pages (a document's tables and dashboards) rather than showing a panel: a `navigation` landmark named by `label`, its tabs plain buttons in the Tab order, the open one `aria-current="page"`; no `role="tab"`, `aria-selected`, `aria-controls` or panel, and the arrows do not move between them. The look is the same. |
| `onClose` | `(key: string) => void` |  | Closable tabs: each tab (but those with `closable: false`) gets a close button (`kui-tabs-close`, out of the tab order), and a middle click or Delete on the tab closes it. The kit removes the item (and picks the next tab: `onChange` is not called). |
| `closeButton` | `'every' \| 'active' \| 'hover'` | `'every'` | Which closable tabs show their close button: `every` (the default), only the `active` one, or each on `hover` and while active. |
| `closeSide` | `'start' \| 'end'` | `'end'` | The close button's side of the label: `end` (the default) or `start`. |
| `onReorder` | `(key: string, index: number) => void` |  | Tabs dragged along the row with the pointer: the tab `key` dropped so that it ends at `index` of `items` (counted without it). The kit reorders the items. A press without a drag still opens the tab. Escape, the window losing the focus, or a button let go of outside the page puts it back. |
| `dragPreview` | `'line' \| 'mark' \| 'live'` | `'line'` | How a drag shows where the tab goes: `line` (the default) marks the tab it would land beside; `mark` draws a copy of the tab under the pointer (`${testId}-drag-ghost`) and an insertion mark in the gap (`span.kui-tabs-drop-mark`, `${testId}-drop-mark`, `data-slot` the index `onReorder` would get), the other tabs staying put, as a spreadsheet's sheet tabs do; `live` also moves the other tabs aside as the copy passes them. |
| `dropBand` | `number \| { block?: number; inline?: number; inlineFrom?: 'tabs' \| 'row' }` |  | How far above and below the row (CSS pixels) a dragged tab can still be dropped; further away the row is marked `data-drop="none"`, no mark shows, and letting go puts the tab back. Anywhere by default. `{ block, inline }`: `block` is that distance, `inline` how far past the first tab's start and the last tab's end (a New Sheet button beside them takes no drop). In a vertical row `block` is the distance beside it and `inline` past its top and bottom tabs. `inlineFrom: 'row'` counts `inline` from the row's own box instead of the tabs' ends (0 by default then): the row's empty end takes a drop (as the last place), only past the row's box is none. |
| `dragScroll` | `boolean` |  | A tab dragged to either end of a row that scrolls scrolls it, bringing the next tabs into view. |
| `onContextMenu` | `(key: string, event: MouseEvent<HTMLElement> \| KeyboardEvent<HTMLElement>) => void` |  | A right-click on a tab (or the Context Menu key on it): open the kit's `ContextMenu` at the event's point. |
| `size` | `'2xs' \| '3xs'` |  | Compact tabs on the control scale, for a status bar or a panel's strip: boxed, the open one raised, `2xs` (24px) or `3xs` (18px) tall, in the small type. Without it, a page's 40px tabs. |
| `renaming` | `string \| null` |  | The tab being renamed in place: it shows a `RenameField` (starting from its text) instead of its label. |
| `onRename` | `(key: string, text: string \| null, refused?: { text: string; problem: string \| true }) => void` |  | The rename's end: the text on Enter or a blur, `null` on Escape. Set `renaming` back to `null`. A blur on a name `renameCheck` refuses ends it with `null` too, and `refused` says what was typed and why (`problem`, `renameCheck`'s answer), for the kit's own message. |
| `onRenameRequest` | `(key: string) => void` |  | A double-click on a tab, or F2 on the focused one, asks for its rename: the kit sets `renaming`. |
| `renameCheck` | `(key: string, text: string) => string \| boolean \| null \| undefined` |  | Why `text` cannot be the tab's new name: a message, shown under the field (`div.kui-tabs-rename-message`, `role="alert"`, `${renameTestId}-message`), or `true` for no message; nothing when it can. Enter on such a name keeps the field open, marked invalid, until the name is one the kit takes; leaving the field then puts the old name back (`onRename(key, null)`). |
| `renameMaxLength` | `number` |  | The most characters a new name takes. |
| `renameGrow` | `boolean` |  | The rename field grows with the name typed (wide characters count twice), as the tab fits its name. |
| `renameLabel` | `string` |  | The rename field's accessible name ("Rename" by default) and test id. |
| `renameTestId` | `string` |  |  |
| `renameFocus` | `'tab' \| 'none'` | `'tab'` | Where the keyboard goes when a rename ends with it in the field (Enter, Escape): `tab` (the default) back to the renamed tab once it is drawn again (in a tab list, the open tab); `none`: nowhere, the kit moves it in `onRename` (a spreadsheet sends it to the grid). |
| `keys` | `boolean` | `true` | `false`: the row takes no keys (Left, Right, Home, End, Delete, Context Menu reach the editor, as an NLE's sequence tabs leave the arrows to the playhead). Keys the row takes do not reach the page around it. |
| `label` | `string` |  | The tab row's accessible name (`aria-label` on the tablist, or the `nav` with `navigation`). |
| `selectOn` | `'click' \| 'press'` | `'click'` | When a tab opens: on `click` (the default), or as it is `press`ed (pointer down), as an NLE's sequence tabs do. |
| `keepFocus` | `boolean` | `false` | A press on a tab leaves the keyboard where it was (the timeline, the grid): the tab opens but takes no focus, so Space and Enter stay the editor's. The keys still move between tabs once a tab has the focus (Tab into the row). Off by default. |
| `pressEndsEdit` | `boolean \| ((field: HTMLElement) => void)` |  | With `keepFocus`: a press on a tab while a text field outside the row holds the keyboard (a value being typed) ends that edit as a click elsewhere would: the field is blurred (it commits on its own blur), and a function given is then called with it, to give the keyboard to the editor. Without it the field keeps the keyboard. Off by default. |
| `passModifiedKeys` | `boolean` | `false` | Keys pressed with Ctrl, Cmd or Alt held are left to the page (the editor's Cmd/Ctrl+Arrow, Alt+Delete): the row takes only unmodified keys (and Shift+F10). Off by default: the row takes the arrows, Home, End and Delete with any modifier. |
| `listTestId` | `string` |  | The test id of the row of tabs that scrolls (`div.kui-tabs-list`). |
| `renameKeepsTab` | `boolean` | `false` | While a tab is renamed it keeps its item's `action`, `style`, `className`, `data` and `uiId` (a sheet tab's menu arrow and colour band stay beside the field). Off by default: the rename field stands alone. |
| `onRenameRefused` | `(key: string, text: string, problem: string \| true) => void` |  | Enter on a name `renameCheck` refuses: the field stays open, and the kit hears why (`problem`, what `renameCheck` answered) to say it its own way (a toast). |
| `keepActiveInView` | `boolean` | `false` | The open tab is scrolled into view in a row that scrolls, whenever it changes (and as the row first shows). |
| `wheelScroll` | `boolean` | `false` | The wheel over a row that scrolls along its length scrolls it (a vertical wheel moves a horizontal row). |
| `activation` | `'auto' \| 'manual'` | `'auto'` | `manual`: the arrows, Home and End move the focus between the tabs without opening them; Enter or Space opens the focused tab (a board's pages, where opening one is costly). `auto` (the default): the arrows open the tab they reach. |
| `onEscape` | `(key: string, event: KeyboardEvent<HTMLElement>) => void` |  | Escape on a focused tab (not while renaming): the kit gives the keyboard back to its canvas. |

## See also

- [AppRail](app-rail.md): A suite’s app switcher on the left edge: each app’s icon over its name, the open one marked, badges, the product mark above and the account below; compact shows icons only, each name as its tooltip.
- [NavMenu](nav-menu.md): An app’s sidebar: its pages as links under headings, the current one marked; collapses to icons.
- [Pagination](pagination.md): The pages of a long list on the server: the range shown, page buttons, and a page size.

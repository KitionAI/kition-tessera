# SuggestionList

The rows a field or a document offers while the keyboard stays there: the list never takes the focus, the kit forwards its keys, and the list moves its active row, activates it on Enter or a click, and reports it.

Category: Data display · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/suggestion-list/)

```ts
import { SuggestionList } from '@kition/tessera/ui'
```

## When to use

- A slash menu or tag completions at the caret of a note, where typing goes on into the text: `anchor` at the caret’s box, `keysFrom="window"` or the editor’s field.
- A command palette or an effect browser under its own search field: forward the field’s keys with `handle.handleKey`.
- Any list driven by Up, Down and Enter while the keyboard is elsewhere (`aria-activedescendant`).

## When not to

- A list the person moves through with the focus in it: use ListBox.
- A box to type a value into with a list under it: use ComboInput.
- A searchable picker whose search field is part of it: use Command.
- Commands under a button: use MenuButton.

## The handle

`handleKey(event)` takes a React or a page key event; a key the list used is prevented and goes no further. `move(by)`, `activate()`, `active()`, `setActive(key)` and `optionId(key)` (the row element’s id, `${id}-${index}`, for a field’s `aria-activedescendant` when the kit sets it itself).

The active row carries `data-active` and `aria-selected="true"`; while the list has usable rows one of them is active.

```tsx
const list = useRef<SuggestionListHandle>(null)
<TextInput value={typed} onChange={…} onKeyDown={(event) => list.current?.handleKey(event)} />
<SuggestionList handle={list} label="Commands" rows={found} resetKey={typed} onActivate={run} />
```

## Keyboard

| Keys | What they do |
| --- | --- |
| Down, Up (forwarded) | Move the active row, past disabled rows and folded groups; with `wrap`, past the ends to the other end. |
| Page Down, Page Up | Move a page of rows. |
| Home, End (with `homeEnd`) | Move to the first or last row; without it they stay the field’s (the caret). |
| Enter; Tab with `tabActivates` | Activate the active row (`onActivate`); a disabled one is never activated. |
| Escape (with `onClose`) | Close: `onClose("escape")`. |

## Example: A slash menu in a note

Typing `/` at a line’s start opens the list beside the text (`anchor`), drawn at the end of the page on the layer stack. `keysFrom` names the field the keys come from: the list listens there, takes Up, Down, Enter, Tab (`tabActivates`) and Escape, and gives the field `aria-controls` and `aria-activedescendant`; every other key types on. `resetKey` makes the first row active again as the query changes. A press on the list leaves the keyboard where it is. For a canvas that keeps the caret itself, `keysFrom="window"` hears the keys before the editor’s; `anchor` then takes the caret’s box (`{ left, top, right, bottom }`).

```tsx
import { useRef, useState } from 'react'
import { SuggestionList, type ListRow } from '@kition/tessera/ui'
import { CodeIcon, ListIcon, ListOrderedIcon, MinusIcon, QuoteIcon, TableIcon, TypeIcon } from '@kition/tessera/icons/react'

const BLOCKS: ListRow[] = [
  { key: 'heading', label: 'Heading', icon: TypeIcon, description: 'A section title', shortcut: '#', data: { command: 'format.heading1' } },
  { key: 'bullet', label: 'Bulleted list', icon: ListIcon, shortcut: '-', data: { command: 'list.bullet' } },
  { key: 'numbered', label: 'Numbered list', icon: ListOrderedIcon, shortcut: '1.', data: { command: 'list.numbered' } },
  { key: 'quote', label: 'Quote', icon: QuoteIcon, shortcut: '>', data: { command: 'format.quote' } },
  { key: 'code', label: 'Code block', icon: CodeIcon, shortcut: '```', data: { command: 'codeBlock.insert' } },
  { key: 'table', label: 'Table', icon: TableIcon, description: 'Not in this note', disabled: true, data: { command: 'table.insert' } },
  { key: 'divider', label: 'Divider', icon: MinusIcon, shortcut: '---', data: { command: 'rule.insert' } },
]

/** `/` at a line's start, then letters: the query the list is filtered by. */
const SLASH = /(?:^|\n)\/(\w*)$/

export default function Demo() {
  const note = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('Type / at the start of a line.\n')
  const [caret, setCaret] = useState(text.length)
  const [dismissed, setDismissed] = useState<number | null>(null)
  const query = SLASH.exec(text.slice(0, caret))?.[1]
  const rows = query === undefined ? [] : BLOCKS.filter((row) => String(row.label).toLowerCase().includes(query.toLowerCase()))
  const open = rows.length > 0 && dismissed !== caret
  const insert = (key: string) => {
    const row = BLOCKS.find((block) => block.key === key)
    if (!row || query === undefined) return
    // The `/query` goes; the block's mark takes its place, and the keyboard never left the note.
    const start = caret - query.length - 1
    const next = `${text.slice(0, start)}${row.shortcut} ${text.slice(caret)}`
    setText(next)
    setCaret(start + String(row.shortcut).length + 1)
  }
  return (
    <div className="demo-stack">
      <textarea
        ref={note}
        className="kui-textarea"
        rows={6}
        value={text}
        aria-label="Note"
        onChange={(event) => {
          setText(event.target.value)
          setCaret(event.target.selectionStart)
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
        style={{ width: 360 }}
      />
      {open ? (
        <SuggestionList
          label="Blocks"
          rows={rows}
          anchor={note}
          side="below"
          width={240}
          keysFrom={note}
          resetKey={query}
          wrap
          tabActivates
          onActivate={insert}
          onClose={() => setDismissed(caret)}
          testId="slash"
        />
      ) : null}
    </div>
  )
}
```

## Example: An effect browser under its search field

The field forwards its keys with `handle.handleKey(event)`, which answers whether the list took the key. Rows have a `description` and a star in `trailing` (a press on it does not activate); `groups` give headings, the categories folding (`expanded: false`, a count in `trailing`). The pointer over a row makes it active; `onActiveChange` reports it.

```tsx
import { useRef, useState } from 'react'
import { IconButton, SuggestionList, TextInput, type ListGroup, type ListRow, type SuggestionListHandle } from '@kition/tessera/ui'
import { SearchIcon, StarIcon } from '@kition/tessera/icons/react'

const EFFECTS = [
  { id: 'gaussian', name: 'Gaussian Blur', category: 'Blur & Sharpen', about: 'Softens the layer evenly' },
  { id: 'radial', name: 'Radial Blur', category: 'Blur & Sharpen', about: 'Blurs around a centre' },
  { id: 'sharpen', name: 'Sharpen', category: 'Blur & Sharpen', about: 'Brings out edges' },
  { id: 'curves', name: 'Curves', category: 'Color Correction', about: 'Tone by a curve per channel' },
  { id: 'levels', name: 'Levels', category: 'Color Correction', about: 'Black, grey and white points' },
  { id: 'glow', name: 'Glow', category: 'Stylize', about: 'Light around bright areas' },
]

export default function Demo() {
  const list = useRef<SuggestionListHandle>(null)
  const [typed, setTyped] = useState('')
  const [favourites, setFavourites] = useState<string[]>(['curves'])
  const [active, setActive] = useState<string | null>(null)
  const [applied, setApplied] = useState('')
  const query = typed.trim().toLowerCase()
  const star = (id: string) => (
    <IconButton
      icon={StarIcon}
      size="3xs"
      tabIndex={-1}
      label={favourites.includes(id) ? 'Remove from favourites' : 'Add to favourites'}
      pressed={favourites.includes(id)}
      onClick={() => setFavourites((now) => (now.includes(id) ? now.filter((each) => each !== id) : [...now, id]))}
    />
  )
  const row = (effect: (typeof EFFECTS)[number], group: string): ListRow => ({ key: `${group}:${effect.id}`, label: effect.name, description: effect.about, group, trailing: star(effect.id), testId: `effect-${effect.id}` })
  // With nothing typed: the favourites, then every category (folded); typed: the matches, flat.
  const rows: ListRow[] = query
    ? EFFECTS.filter((effect) => effect.name.toLowerCase().includes(query)).map((effect) => ({ ...row(effect, 'matches'), group: undefined }))
    : [...EFFECTS.filter((effect) => favourites.includes(effect.id)).map((effect) => row(effect, 'favourites')), ...EFFECTS.map((effect) => row(effect, effect.category))]
  const groups: ListGroup[] = [{ key: 'favourites', label: 'Favourites' }, ...[...new Set(EFFECTS.map((effect) => effect.category))].map((category) => ({ key: category, label: category, expanded: false, trailing: EFFECTS.filter((effect) => effect.category === category).length }))]
  const apply = (key: string) => setApplied(EFFECTS.find((effect) => key.endsWith(`:${effect.id}`))?.name ?? '')
  return (
    <div className="demo-stack" style={{ width: 340 }}>
      <TextInput
        prefix={<SearchIcon size={14} aria-hidden="true" />}
        placeholder="Find an effect"
        aria-label="Find an effect"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        // The field keeps the keyboard; the list hears Up, Down, Enter.
        onKeyDown={(event) => {
          list.current?.handleKey(event)
        }}
      />
      <SuggestionList handle={list} label="Effects" rows={rows} groups={query ? undefined : groups} resetKey={query} onActivate={apply} onActiveChange={setActive} maxHeight={220} empty="No effect has that name." testId="effects" />
      <span>{applied ? `Applied ${applied}` : `Active: ${active ?? 'none'}`}</span>
    </div>
  )
}
```

## SuggestionList props

The rows a field or a document offers while the keyboard stays there: a slash menu at the caret,
tag completions, a command palette under its search field, an effect browser. The list never
takes the focus (`aria-activedescendant`): the kit forwards its keys (`handle.handleKey`, or
`keysFrom`), and the list moves its active row (`data-active`, `aria-selected`), activates it on
Enter or a click, and reports it (`onActiveChange`). The pointer over a row makes it active; a
press on the list leaves the keyboard where it is. With `anchor` it opens beside an element or a
point, on the layer stack.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` (required) | `readonly ListRow[]` |  | The rows, in display order: icon, label, `description`, `shortcut`, `trailing` actions, `group`, `testId`, `data`. |
| `label` (required) | `string` |  | The list's accessible name. |
| `onActivate` (required) | `(key: string, event: SuggestionEvent) => void` |  | A row chosen: a click, or Enter (Tab with `tabActivates`) on the active row. Disabled rows are never activated. |
| `onClose` | `(reason: 'escape' \| 'outside') => void` |  | Escape (forwarded, from `keysFrom`, or heard by the layer stack when it is anchored) and, when anchored, a press outside the list and its anchor element. Without it the list does not take Escape. |
| `active` | `string \| null` |  | The active row, when the kit holds it (with `onActiveChange`). |
| `defaultActive` | `string \| null` |  | The active row first; by default the first usable row. |
| `onActiveChange` | `(key: string \| null) => void` |  | The active row changed: a key, the pointer moving over a row, the rows changing. |
| `resetKey` | `unknown` |  | A value whose change makes the first usable row active again: the text typed. |
| `keysFrom` | `'window' \| RefObject<HTMLElement \| null>` |  | Where the list hears keys by itself while it is drawn: `window` (in the capture phase, before the editor's own keys: a canvas that keeps the caret), or the kit's field (a ref), which then also gets `aria-controls` and `aria-activedescendant`. Without it, forward keys through `handle.handleKey`. |
| `handle` | `Ref<SuggestionListHandle>` |  | `handleKey`, `move`, `activate`, `active`, `setActive`, `optionId`. |
| `wrap` | `boolean` |  | Down past the last row goes to the first, Up past the first to the last. |
| `tabActivates` | `boolean` |  | Tab activates the active row too (completions). |
| `homeEnd` | `boolean` | `false` | Home and End move to the first and last row (off by default: in a field they move the caret). |
| `groups` | `readonly ListGroup[]` |  | Headings the rows are listed under, by key (rows name theirs in `group`); a group with `expanded` folds. |
| `onGroupToggle` | `(key: string, expanded: boolean) => void` |  | A foldable heading pressed; without it the list folds groups itself. |
| `anchor` | `LayerAnchor` |  | Where it opens: beside an element, a ref, or a point (`{ left, top, right, bottom }` in the window, the caret's box). It is then drawn at the end of the page (`LayerPortal`), on the layer stack, in a panel (`div.kui-suggestion-panel`, `${testId}-panel`) that flips and stays in the window. Without it, the list is drawn where it is rendered (under a dialog's field). |
| `width` | `number \| string` |  | The panel's width (px or CSS); at least as wide as an element anchor by default. |
| `maxHeight` | `number \| string` |  | The panel's or the list's greatest height: px, or any CSS length (`40vh`, `calc(100% - 8px)`); the room there is, at most. |
| `portal` | `boolean \| Element` | `true` | With `anchor`: draw it at the end of the page (the default), into the element given, or where it is rendered (`false`). |
| `empty` | `ReactNode` |  | What shows when there are no rows (nothing by default: a kit usually draws no list then). |
| `rowHeight` | `number` |  | Every row's height, px. |
| `onHover` | `(key: string \| null) => void` |  | The pointer came onto a row (its key), or left the list (`null`). |
| `id` | `string` |  | The list element's id; its rows' ids are `${id}-${index}`. |
| `className` | `string` |  |  |
| `style` | `CSSProperties` |  |  |
| `testId` | `string` |  | The list's test id; the anchored panel's is `${testId}-panel`. |
| `uiId` | `string` |  |  |
| `data` | `Readonly<Record<string, string \| number \| boolean \| undefined>>` |  | `data-*` on the list element, named without the prefix. |
| `side` | `LayerSide`: `'below'`, `'above'`, `'start'`, `'end'` |  |  |
| `align` | `LayerAlign`: `'start'`, `'end'`, `'center'` |  |  |
| `offset` | `number` |  | The gap between the anchor and the layer, px (4 by default). |
| `flip` | `boolean` |  | When the layer does not fit on its side and the other side has more room, it opens there; when it does not fit at its alignment, it tries the other end before it is pushed inside the window. True by default. |
| `margin` | `number` |  | How far it stays inside the window's edges, px (8 by default). |
| `follow` | `boolean` |  | Follows its anchor every frame while open, not only when the window resizes or scrolls: an anchor that moves on its own (a caret marker as the text is typed, an object on a canvas). Read by `AnchoredPanel`, `SuggestionList` and `useAnchoredPlacement`. Off by default. |

## See also

- [Table](table.md): Records in rows and columns: columns say what each shows, dataSource holds the records; pages, pinned columns, loading and empty states.
- [ListBox and TreeView](list-box.md): A list of rows of which one or several are selected: flat (ListBox) or in a hierarchy whose rows open and close (TreeView), with icons, row actions, group headings, editors in rows, rename in place, drops, and only the rows in view drawn.
- [ColumnHeader](column-header.md): The header of a list whose rows the kit draws in columns: a click sorts by a column, its edge resizes it, a right-click shows and hides columns.
- [Tag](tag.md): A short status or category label on a soft tint of its tone.
- [Alert](alert.md): A message in the page, in its tone, with an optional action or close.
- [Descriptions](descriptions.md): Labelled values of one record, in columns; with Breadcrumb, Avatar, and Divider for a detail page.
- [Empty and Result](empty-result.md): Nothing to show yet, and the outcome of a whole page or flow, each with what to do next.
- [Skeleton](skeleton.md): A placeholder in the shape of content that is loading.
- [Charts](line-chart.md): LineChart and BarChart draw one or more series over ordered categories; PieChart draws parts of a whole, as a pie or a donut. A legend, a readout under the pointer, the chart palette tokens or a colour of yours; height="fill" takes the height of its box.

# ListBox and TreeView

A list of rows of which one or several are selected: flat (ListBox) or in a hierarchy whose rows open and close (TreeView), with icons, row actions, group headings, editors in rows, rename in place, drops, and only the rows in view drawn.

Category: Data display · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/list-box/)

```ts
import { ListBox, TreeView } from '@kition/tessera/ui'
```

## When to use

- The lists of a panel: an outliner, bones, vertex groups, particle systems, saved presets, workspaces, markers, a history.
- A choice from a list in a dialog (Unhide Sheet), where a double-click or Enter also confirms.
- A project’s bins and items, as a TreeView whose bins open and take drops.
- A layers panel of thousands of rows (`virtual`), dragged with the pointer (`pointerDrag`), with an eye and a lock before the indent (`start`).
- A list whose rows apply something when chosen (swatches, styles, fonts): `selectionFollowsFocus={false}` so the arrows do not apply every row they pass.

## When not to

- Records compared across many columns, sorted and paged: use Table.
- One choice of a few in a form: use RadioGroup or Select.
- Commands: use MenuButton or ContextMenu.
- A list under a field to type into: use ComboInput.
- Rows offered while the keyboard stays in a field or a document (a slash menu, a command palette): use SuggestionList.

## A row (ListRow)

`key` (unique; what `selected` and the callbacks name), `label` (text or the kit’s own content), and `text` when the label is not a string (type-ahead, the rename’s start, the accessible name).

`icon` (an IconComponent) or `lead` (any content) before the label; `trailing` after it, marks and actions; `description`, a muted second line; `shortcut`, a key at the row’s end; `disabled`; `current` (`aria-current`, a history’s state).

`start` (content before a tree’s indent: eye and lock columns), `detail` (content under the row’s line: an editor whose presses and keys are its own), `group` (the heading it is listed under), `kind` (`data-kind`; runs and drags stay within a kind).

For a TreeView: `depth` from 0 and `expanded` on a row with children (left out on a leaf). `draggable` over the list’s.

The kit’s hooks: `testId`, `toggleTestId`, `uiId` (`data-kit-ui-id`), `data` (`data-*` without the prefix), `title`, `className`, `labelClassName` (a test clicking the name finds it), `style`.

Rows are an array in display order, addressed by index; `rowHeight` gives every row one height, and `virtual` then draws only the rows in view (a list with `groups` draws them all).

## Who holds the keyboard

`focus="rows"` (the default): the rows, one of them in the Tab order. `focus="list"`: the list element (`tabIndex=0`), with `aria-activedescendant` naming the active row. The active row is reported by `onActiveChange` and can be held by the kit (`active`).

A list whose keyboard stays in a field or a document is a SuggestionList: the same rows and keys, forwarded.

`handle` reaches the list: `focus()`, `active()`, `setActive(key)`, `scrollTo(key)` (drawing it first in a virtual list).

## Keyboard

| Keys | What they do |
| --- | --- |
| Up, Down, Home, End | Move to the row and select it (past disabled rows, and past the rows of a folded group); with Shift (multiple), select the run; with Ctrl/Cmd, move only the focus. With `selectionFollowsFocus={false}`, move only the focus. With `wrap`, past the ends to the other end. |
| Page Up, Page Down (focus="list") | Move a page of rows. |
| Space | Select the focused row; with Ctrl/Cmd (multiple), add or remove it. |
| Ctrl/Cmd+A (multiple) | Select every row. |
| Right, Left (TreeView) | Open a closed row, then move into it; close an open row, then move to its parent. |
| Enter | Activate the row (`onActivate`); with `selectionFollowsFocus={false}`, select it as a click does. |
| Escape (during a pointer drag) | Cancel the drag. |
| Left (with foldKeys) | Fold the row’s group and move to its heading; on a heading, Left folds and Right unfolds it, Down and Up go on to the rows. |
| F2 | Ask to rename the row (`onRenameRequest`); in the field, Enter keeps the name and Escape puts it back. |
| Letters (with typeAhead) | Move to the next row whose text starts with them. |

## Example: One row of a dialog’s list

Rows are `role="option"` with `aria-selected` and `data-selected`; one row holds the tab stop. A double-click or Enter activates a row. The kit holds the selection (`selected`, `onSelect`) or the list holds its own (`defaultSelected`). `data` puts the kit’s `data-*` on the list; `onHover` hears the row under the pointer (`null` as it leaves).

```tsx
import { useState } from 'react'
import { Button, ListBox } from '@kition/tessera/ui'

const HIDDEN = ['Q1 Budget', 'Q2 Budget', 'Archive', 'Notes']

export default function Demo() {
  const [selected, setSelected] = useState<string[]>([HIDDEN[0]])
  const [shown, setShown] = useState<string | null>(null)
  return (
    <div className="demo-stack">
      <div className="demo-frame">
        <ListBox
          label="Unhide sheet"
          rows={HIDDEN.map((name) => ({ key: name, label: name, testId: `unhide-option-${name}` }))}
          selected={selected}
          onSelect={setSelected}
          onActivate={(key) => setShown(key)}
          typeAhead
          style={{ maxHeight: 160 }}
          testId="unhide-list"
        />
      </div>
      <div className="demo-row">
        <Button variant="primary" size="xs" disabled={!selected.length} onClick={() => setShown(selected[0])}>
          Unhide
        </Button>
        <span>{shown ? `Unhid ${shown}` : 'Double-click or Enter unhides too.'}</span>
      </div>
    </div>
  )
}
```

## Example: Several rows, actions on each, rename in place

With `selection="multiple"` Ctrl/Cmd adds a row and Shift a run (`shiftSelect="toggle"` makes Shift add, as editors where Shift extends do). `onSelect` says how (`replace`, `toggle`, `range`, `all`, `clear`). A press on a button in `trailing` does not select the row. `renaming` puts a RenameField in the row; `onRename` gets the text, or `null` on Escape. `rowHeight` fixes every row’s height.

```tsx
import { useState } from 'react'
import { IconButton, ListBox, type ListRow } from '@kition/tessera/ui'
import { GroupIcon, TrashIcon } from '@kition/tessera/icons/react'

type Group = { id: string; name: string; count: number }

export default function Demo() {
  const [groups, setGroups] = useState<Group[]>([
    { id: 'g1', name: 'Arm.L', count: 412 },
    { id: 'g2', name: 'Arm.R', count: 409 },
    { id: 'g3', name: 'Spine', count: 1280 },
    { id: 'g4', name: 'Head', count: 960 },
  ])
  const [selected, setSelected] = useState<string[]>(['g1'])
  const [renaming, setRenaming] = useState<string | null>(null)
  const rows: ListRow[] = groups.map((group) => ({
    key: group.id,
    label: group.name,
    icon: GroupIcon,
    testId: 'group-item',
    data: { name: group.name },
    trailing: (
      <>
        <span>{group.count}</span>
        <IconButton icon={TrashIcon} label={`Delete ${group.name}`} size="4xs" tabIndex={-1} onClick={() => setGroups((all) => all.filter((one) => one.id !== group.id))} />
      </>
    ),
  }))
  return (
    <div className="demo-frame" style={{ width: 280 }}>
      <ListBox
        label="Vertex groups"
        selection="multiple"
        rows={rows}
        selected={selected}
        onSelect={setSelected}
        renaming={renaming}
        onRenameRequest={setRenaming}
        onActivate={setRenaming}
        onRename={(key, text) => {
          if (text) setGroups((all) => all.map((one) => (one.id === key ? { ...one, name: text } : one)))
          setRenaming(null)
        }}
        rowHeight={24}
        empty="No vertex groups"
      />
    </div>
  )
}
```

## Example: An outliner: levels, toggles, drops

Rows come in display order with `depth`; a row with children has `expanded`, and the rows under a closed row are not drawn. The kit holds what is open (`onToggle`), or the tree does. Drags are the platform’s: `onDragStart` puts the kit’s data on `dataTransfer`, `canDrop` says where it may land, `onDrop` gets the row and `before`, `after` or `inside` (by `dropPositions`), or `key: null` for the empty space; the target shows `data-drop`.

```tsx
import { useState } from 'react'
import { IconButton, TreeView, type ListRow } from '@kition/tessera/ui'
import { BoxIcon, CameraIcon, EyeIcon, EyeOffIcon, LightbulbIcon } from '@kition/tessera/icons/react'

type Item = { id: string; name: string; parent: string | null; kind: 'mesh' | 'light' | 'camera' }

const START: Item[] = [
  { id: 'cube', name: 'Cube', parent: null, kind: 'mesh' },
  { id: 'bevel', name: 'Bevel', parent: 'cube', kind: 'mesh' },
  { id: 'light', name: 'Light', parent: null, kind: 'light' },
  { id: 'camera', name: 'Camera', parent: null, kind: 'camera' },
]
const ICONS = { mesh: BoxIcon, light: LightbulbIcon, camera: CameraIcon }
const MIME = 'application/x-outliner-object'

export default function Demo() {
  const [items, setItems] = useState(START)
  const [open, setOpen] = useState<Record<string, boolean>>({ cube: true })
  const [hidden, setHidden] = useState<string[]>([])
  const [selected, setSelected] = useState<string[]>([])
  // Rows in display order: each object, then its children, one level deeper.
  const rows: ListRow[] = []
  const add = (parent: string | null, depth: number) => {
    for (const item of items.filter((one) => one.parent === parent)) {
      const children = items.some((one) => one.parent === item.id)
      const off = hidden.includes(item.id)
      rows.push({
        key: item.id,
        label: item.name,
        icon: ICONS[item.kind],
        depth,
        expanded: children ? (open[item.id] ?? true) : undefined,
        testId: 'outliner-item',
        data: { name: item.name, hidden: off || undefined },
        trailing: <IconButton icon={off ? EyeOffIcon : EyeIcon} label={off ? `Show ${item.name}` : `Hide ${item.name}`} size="4xs" tabIndex={-1} onClick={() => setHidden((all) => (off ? all.filter((id) => id !== item.id) : [...all, item.id]))} />,
      })
      add(item.id, depth + 1)
    }
  }
  add(null, 0)
  const within = (id: string, ancestor: string): boolean => {
    const parent = items.find((one) => one.id === id)?.parent
    return parent != null && (parent === ancestor || within(parent, ancestor))
  }
  return (
    <div className="demo-frame" style={{ width: 280, height: 180 }}>
      <TreeView
        label="Outliner"
        selection="multiple"
        shiftSelect="toggle"
        rows={rows}
        selected={selected}
        onSelect={setSelected}
        onToggle={(key, expanded) => setOpen((was) => ({ ...was, [key]: expanded }))}
        draggable
        onDragStart={(key, event) => event.dataTransfer.setData(MIME, key)}
        canDrop={(target, event) => event.dataTransfer.types.includes(MIME)}
        onDrop={(target, event) => {
          const id = event.dataTransfer.getData(MIME)
          // Onto an object: it becomes the parent (never one inside the object); onto the empty space: no parent.
          if (!id || target.key === id || (target.key && within(target.key, id))) return
          setItems((all) => all.map((one) => (one.id === id ? { ...one, parent: target.key } : one)))
        }}
        clearOnBackground
        style={{ height: '100%' }}
        testId="outliner"
      />
    </div>
  )
}
```

## Example: Rows under headings, a click that applies

`groups` gives headings by key and rows name theirs in `group`; a heading shows where its run of rows begins, in a `role="group"` element. A group with `expanded` folds from its heading (`onGroupToggle`, or the list folds it itself) and the keys pass its rows. With `selectionFollowsFocus={false}` the arrows move only the focus and Space or Enter applies, as a click does: a font list, swatches, styles.

```tsx
import { useState } from 'react'
import { ListBox, type ListRow } from '@kition/tessera/ui'

const DOCUMENT = ['Inter', 'Source Serif', 'Noto Sans SC']
const COMPUTER = ['Georgia', 'Helvetica', 'Menlo', 'Palatino', 'Verdana']

export default function Demo() {
  const [font, setFont] = useState('Inter')
  const rows: ListRow[] = [
    ...DOCUMENT.map((name) => ({ key: name, label: name, group: 'document', style: { fontFamily: name } })),
    ...COMPUTER.map((name) => ({ key: name, label: name, group: 'computer', style: { fontFamily: name } })),
  ]
  return (
    <div className="demo-stack">
      <div className="demo-frame" style={{ width: 240 }}>
        <ListBox
          label="Fonts"
          rows={rows}
          groups={[
            { key: 'document', label: 'In this document' },
            { key: 'computer', label: 'On this computer', expanded: true, trailing: COMPUTER.length },
          ]}
          selected={[font]}
          // A click applies the font; the arrows only move, Space or Enter applies.
          selectionFollowsFocus={false}
          onSelect={([key]) => key && setFont(key)}
          style={{ maxHeight: 220 }}
          testId="fonts"
        />
      </div>
      <span style={{ fontFamily: font }}>The quick brown fox, in {font}</span>
    </div>
  )
}
```

## Example: A row holding its editor

A row’s `detail` is drawn under its line, inside the row (`div.kui-list-detail`): a comment’s text box, its status, a reply field. Presses and keys in it are its own: they do not select or activate the row, open its menu or start a drag, and Space, Enter and the arrows type into its fields. `description` is a second, muted line under the label.

```tsx
import { useState } from 'react'
import { Button, ListBox, Select, Textarea, type ListRow } from '@kition/tessera/ui'

type Comment = { id: string; page: number; author: string; text: string; status: string }

const START: Comment[] = [
  { id: 'c1', page: 1, author: 'Ana', text: 'Move the logo up.', status: 'none' },
  { id: 'c2', page: 2, author: 'Bo', text: 'Typo in the second line.', status: 'accepted' },
  { id: 'c3', page: 4, author: 'Ana', text: 'Is this the final figure?', status: 'none' },
]

export default function Demo() {
  const [comments, setComments] = useState(START)
  const [chosen, setChosen] = useState<string | null>('c1')
  const [draft, setDraft] = useState<string | null>(null)
  const change = (id: string, patch: Partial<Comment>) => setComments((now) => now.map((comment) => (comment.id === id ? { ...comment, ...patch } : comment)))
  const rows: ListRow[] = comments.map((comment) => ({
    key: comment.id,
    label: comment.text,
    description: `Page ${comment.page} · ${comment.author}`,
    // The chosen comment holds its editor: its keys and presses are its own, not the list's.
    detail:
      comment.id === chosen ? (
        <div className="demo-stack" style={{ gap: 6 }}>
          {draft !== null ? (
            <Textarea size="xs" rows={2} aria-label="Edit comment" value={draft} autoFocus onChange={(event) => setDraft(event.target.value)} />
          ) : null}
          <div className="demo-row">
            <Select size="xs" aria-label="Status" value={comment.status} onChange={(event) => change(comment.id, { status: event.target.value })}>
              <option value="none">No status</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </Select>
            {draft === null ? (
              <Button size="xs" onClick={() => setDraft(comment.text)}>Edit</Button>
            ) : (
              <Button
                size="xs"
                variant="primary"
                onClick={() => {
                  change(comment.id, { text: draft })
                  setDraft(null)
                }}
              >
                Save
              </Button>
            )}
          </div>
        </div>
      ) : undefined,
    testId: `comment-${comment.id}`,
  }))
  return (
    <div className="demo-frame" style={{ width: 320 }}>
      <ListBox
        label="Comments"
        rows={rows}
        selected={chosen ? [chosen] : []}
        onSelect={([key]) => {
          setChosen(key ?? null)
          setDraft(null)
        }}
        onActivate={(key) => {
          setChosen(key)
          setDraft(comments.find((comment) => comment.id === key)?.text ?? '')
        }}
        testId="comments"
      />
    </div>
  )
}
```

## Example: A layers panel: 400 rows, eyes before the indent, dragged with the pointer

Delete removes the object with the keyboard, and `onFocusLost` gives the keyboard to the row that took its place (`handle.focus()`). `virtual` with `rowHeight` draws only the rows in view (and a few around them), with room kept above and below; the keys reach rows not drawn yet. `start` puts the eye before the indent and toggle, so the eyes line up at every depth. `kind` marks a row as a layer or an object: a run or an added row stays within one kind. `pointerDrag` drags with pointer events (every browser and a test’s mouse alike): past 4px the rows move (the selection, when the pressed row is in it), `resolveDrop` turns the place under the pointer into where it lands, `canDrop` refuses, and `onDrop` gets the target and the keys (`drag.event.altKey` for a copy). Escape cancels; the click after a drag is no click. Alt on a toggle opens every row under it (`onToggle` gets `{ deep: true }`).

```tsx
import { useMemo, useRef, useState } from 'react'
import { EyeButton, TreeView, type ListDropPosition, type ListHandle, type ListRow } from '@kition/tessera/ui'
import { CircleIcon, LayersIcon, SquareIcon } from '@kition/tessera/icons/react'

type Node = { id: string; name: string; kind: 'layer' | 'object'; visible: boolean; children: string[] }

/** Two layers, the first holding 400 objects: the list draws only the rows in view. */
function start(): Record<string, Node> {
  const nodes: Record<string, Node> = {}
  const objects = Array.from({ length: 400 }, (_, index) => `o${index}`)
  for (const [index, id] of objects.entries()) nodes[id] = { id, name: `${index % 2 ? 'Ellipse' : 'Rectangle'} ${index + 1}`, kind: 'object', visible: true, children: [] }
  nodes.l1 = { id: 'l1', name: 'Artwork', kind: 'layer', visible: true, children: objects }
  nodes.l2 = { id: 'l2', name: 'Guides', kind: 'layer', visible: true, children: [] }
  return nodes
}

export default function Demo() {
  const [nodes, setNodes] = useState(start)
  const [layers, setLayers] = useState(['l1', 'l2'])
  const [open, setOpen] = useState<Record<string, boolean>>({ l1: true, l2: true })
  const [selected, setSelected] = useState<string[]>([])
  const tree = useRef<ListHandle>(null)
  const parentOf = (id: string) => layers.find((layer) => nodes[layer].children.includes(id))
  const rows = useMemo(() => {
    const out: ListRow[] = []
    for (const layer of layers) {
      const node = nodes[layer]
      const eye = (target: Node) => <EyeButton visible={target.visible} label={target.visible ? 'Hide' : 'Show'} tabIndex={-1} onPress={() => setNodes((now) => ({ ...now, [target.id]: { ...target, visible: !target.visible } }))} />
      out.push({ key: layer, label: node.name, kind: 'layer', icon: LayersIcon, expanded: open[layer] ?? true, start: eye(node), testId: `layer-${layer}` })
      if (open[layer] === false) continue
      for (const id of node.children) {
        const child = nodes[id]
        out.push({ key: id, label: child.name, kind: 'object', depth: 1, icon: child.name.startsWith('Ellipse') ? CircleIcon : SquareIcon, muted: !child.visible || !node.visible, start: eye(child) })
      }
    }
    return out
  }, [layers, nodes, open])
  // A layer goes before or after another layer; objects go into a layer or between objects.
  const move = (keys: string[], target: string | null, position: ListDropPosition) => {
    if (target === null) return
    if (nodes[keys[0]].kind === 'layer') {
      const rest = layers.filter((layer) => !keys.includes(layer))
      const at = rest.indexOf(target) + (position === 'after' ? 1 : 0)
      setLayers([...rest.slice(0, at), ...keys, ...rest.slice(at)])
      return
    }
    setNodes((now) => {
      const next = { ...now }
      for (const layer of layers) next[layer] = { ...next[layer], children: next[layer].children.filter((id) => !keys.includes(id)) }
      const into = now[target].kind === 'layer' ? target : parentOf(target)!
      const children = next[into].children
      const at = now[target].kind === 'layer' ? 0 : children.indexOf(target) + (position === 'after' ? 1 : 0)
      next[into] = { ...next[into], children: [...children.slice(0, at), ...keys, ...children.slice(at)] }
      return next
    })
  }
  return (
    <div className="demo-frame" style={{ width: 300 }}>
      <TreeView
        label="Layers"
        rows={rows}
        rowHeight={26}
        virtual
        selection="multiple"
        selected={selected}
        onSelect={setSelected}
        onToggle={(key, expanded) => setOpen((now) => ({ ...now, [key]: expanded }))}
        // Where a row may land depends on what is dragged and what it is over.
        dropPositions="any"
        resolveDrop={({ key, position }) => (key === null ? null : { key, position: nodes[key].kind === 'layer' && position === 'inside' ? 'inside' : position === 'inside' ? 'after' : position })}
        pointerDrag={{
          canDrop: (target, drag) => nodes[drag.keys[0]].kind === nodes[target.key!].kind || (target.position === 'inside' && nodes[target.key!].kind === 'layer'),
          onDrop: (target, drag) => move(drag.keys, target.key, target.position),
        }}
        // Delete removes the object with the keyboard; the row that takes its place gets the keyboard.
        handle={tree}
        onKeyDown={(event) => {
          const key = tree.current?.active()
          if (event.key !== 'Delete' || !key || nodes[key]?.kind !== 'object') return
          event.preventDefault()
          setNodes((now) => {
            const next = { ...now }
            for (const layer of layers) next[layer] = { ...next[layer], children: next[layer].children.filter((id) => id !== key) }
            return next
          })
        }}
        onFocusLost={() => tree.current?.focus()}
        data={{ rows: rows.length }}
        style={{ height: 280 }}
        testId="layers"
      />
    </div>
  )
}
```

## Example: A font list: 400 families under folding headings, rows apart

`virtual` works with `groups`: only the headings and rows in view are drawn (`groupHeight` is a heading’s height). `rowPitch` sets rows `rowHeight` tall a pitch apart; the gap is the row above’s (a pointer drag over it aims at that row). `foldKeys`: Left folds a row’s group and moves to its heading, Right unfolds it, Down and Up pass the heading. `selectionFollowsFocus={false}` lets the arrows move without choosing: Enter or a click applies.

```tsx
import { useState } from 'react'
import { ListBox, type ListRow } from '@kition/tessera/ui'

const FAMILIES = ['Inter', 'Roboto', 'Source Serif', 'IBM Plex Mono', 'Noto Sans', 'Merriweather', 'Lato', 'Fira Code', 'Playfair Display', 'Work Sans']
const ALL = Array.from({ length: 400 }, (_, at) => `${FAMILIES[at % FAMILIES.length]} ${Math.floor(at / FAMILIES.length) + 1}`)
const RECENT = ['Inter 1', 'Fira Code 2', 'Lato 3']

export default function Demo() {
  const [font, setFont] = useState('Inter 1')
  const [open, setOpen] = useState({ recent: true, all: true })
  const rows: ListRow[] = [
    ...RECENT.map((name) => ({ key: `recent:${name}`, label: name, group: 'recent', style: { fontFamily: name.replace(/ \d+$/, '') } })),
    ...ALL.map((name) => ({ key: `all:${name}`, label: name, group: 'all', style: { fontFamily: name.replace(/ \d+$/, '') } })),
  ]
  return (
    <ListBox
      label="Fonts"
      rows={rows}
      groups={[
        { key: 'recent', label: 'Recent', expanded: open.recent },
        { key: 'all', label: 'All fonts', expanded: open.all, trailing: ALL.length },
      ]}
      onGroupToggle={(key, expanded) => setOpen((was) => ({ ...was, [key]: expanded }))}
      foldKeys
      virtual
      rowHeight={26}
      rowPitch={30}
      groupHeight={28}
      selectionFollowsFocus={false}
      selected={[`all:${font}`, `recent:${font}`]}
      onSelect={(_keys, { key }) => key && setFont(key.slice(key.indexOf(':') + 1))}
      style={{ height: 260, width: 260 }}
      testId="font-families"
    />
  )
}
```

## Example: A slide list whose rows move aside while dragging

`pointerDrag.live` moves the other rows aside as the drag passes them (no line), aiming at where they stood when it began; `preview` draws a copy under the pointer (`${testId}-drag-preview`), and `scrollDelay` waits that long at an edge before scrolling the list, or the panel around it. For a sorter of thumbnails in a grid, use Gallery with `pointerDrag`.

```tsx
import { useState } from 'react'
import { ListBox } from '@kition/tessera/ui'

export default function Demo() {
  const [slides, setSlides] = useState(['Title', 'Agenda', 'Results', 'Roadmap', 'Team', 'Questions'])
  const [selected, setSelected] = useState<string[]>(['Results'])
  return (
    <ListBox
      label="Slides"
      selection="multiple"
      selected={selected}
      onSelect={(keys) => setSelected(keys)}
      rows={slides.map((name, at) => ({ key: name, label: `${at + 1}  ${name}` }))}
      rowHeight={40}
      rowPitch={46}
      dropPositions="between"
      pointerDrag={{
        live: true,
        scrollDelay: 350,
        preview: (drag) => <span>{drag.keys.length === 1 ? drag.keys[0] : `${drag.keys.length} slides`}</span>,
        onDrop: (target, drag) =>
          setSlides((was) => {
            const rest = was.filter((name) => !drag.keys.includes(name))
            const at = target.key === null ? rest.length : rest.indexOf(target.key) + (target.position === 'after' ? 1 : 0)
            return [...rest.slice(0, at), ...was.filter((name) => drag.keys.includes(name)), ...rest.slice(at)]
          }),
      }}
      style={{ width: 220, height: 300 }}
    />
  )
}
```

## Example: A project panel: the list holds the focus, a selection in click order, a drop on the folder

With `focus="list"` the list element holds the keyboard and names its active row with `aria-activedescendant` (`data-active`): a click leaves `document.activeElement` on the list. `selectionOrder="click"` reports the keys in the order they were added (a run from where it began). `resolveDrop` sends a drop over an item to its folder, which is the row marked `data-drop="inside"`. `data` puts the selection on the list for a test (`data-selection`).

```tsx
import { useState } from 'react'
import { TreeView, type ListRow } from '@kition/tessera/ui'
import { ClapperboardIcon, FolderIcon, ImageIcon, VideoIcon } from '@kition/tessera/icons/react'

type Item = { id: string; name: string; type: 'folder' | 'comp' | 'video' | 'image'; parent: string | null }

const START: Item[] = [
  { id: 'f1', name: 'Footage', type: 'folder', parent: null },
  { id: 'v1', name: 'interview.mov', type: 'video', parent: 'f1' },
  { id: 'v2', name: 'b-roll.mp4', type: 'video', parent: 'f1' },
  { id: 'f2', name: 'Stills', type: 'folder', parent: null },
  { id: 'i1', name: 'logo.png', type: 'image', parent: 'f2' },
  { id: 'c1', name: 'Main Comp', type: 'comp', parent: null },
]
const ICONS = { folder: FolderIcon, comp: ClapperboardIcon, video: VideoIcon, image: ImageIcon }

export default function Demo() {
  const [items, setItems] = useState(START)
  const [open, setOpen] = useState<Record<string, boolean>>({ f1: true, f2: true })
  const [selected, setSelected] = useState<string[]>([])
  const byId = (id: string | null) => items.find((item) => item.id === id)
  // Tree order: each folder's items under it.
  const rows: ListRow[] = []
  const walk = (parent: string | null, depth: number) => {
    for (const item of items.filter((each) => each.parent === parent)) {
      rows.push({ key: item.id, label: item.name, icon: ICONS[item.type], depth, expanded: item.type === 'folder' ? (open[item.id] ?? true) : undefined, testId: `item-${item.id}` })
      if (item.type === 'folder' && open[item.id] !== false) walk(item.id, depth + 1)
    }
  }
  walk(null, 0)
  return (
    <div className="demo-stack">
      <div className="demo-frame" style={{ width: 280 }}>
        <TreeView
          label="Project"
          rows={rows}
          // The list itself holds the keyboard, and the selection keeps the order it was made in.
          focus="list"
          selection="multiple"
          selectionOrder="click"
          selected={selected}
          onSelect={setSelected}
          onToggle={(key, expanded) => setOpen((now) => ({ ...now, [key]: expanded }))}
          clearOnBackground
          // A drop over an item lands in its folder, which is marked.
          resolveDrop={({ key }) => {
            const over = byId(key)
            const folder = over ? (over.type === 'folder' ? over.id : over.parent) : null
            return { key: folder, position: 'inside' }
          }}
          pointerDrag={{
            canDrop: (target, drag) => !drag.keys.includes(target.key ?? ''),
            onDrop: (target, drag) => setItems((now) => now.map((item) => (drag.keys.includes(item.id) ? { ...item, parent: target.key } : item))),
          }}
          data={{ selection: selected.join(' ') }}
          style={{ height: 200 }}
          testId="project"
        />
      </div>
      <span>Selected in order: {selected.map((id) => byId(id)?.name).join(', ') || 'nothing'}</span>
    </div>
  )
}
```

## ListBox props

A flat list of rows of which one or several are selected (`role="listbox"`).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` (required) | `readonly ListRow[]` |  | The rows, in display order. |
| `label` (required) | `string` |  | The list's accessible name. |
| `selection` | `'single' \| 'multiple' \| 'none'` |  | `single` (the default): one row at a time; `multiple`: Ctrl/Cmd and Shift add rows; `none`: rows are not selected. |
| `selected` | `readonly string[]` |  | The selected rows' keys, when the kit holds them (with `onSelect`). |
| `defaultSelected` | `readonly string[]` |  | The rows selected first, when the list holds its own selection. |
| `onSelect` | `(keys: string[], detail: { key: string \| null; how: ListSelectHow }) => void` |  | The selection a click or a key asks for: `keys` in display order (or in click order, with `selectionOrder="click"`), `key` the row it started from (`null` for `clear`), `how` the gesture, so a kit with its own "extend" can map it. |
| `shiftSelect` | `'range' \| 'toggle'` |  | With `multiple`: what Shift adds. `range` (the default) selects the run from the last row clicked; `toggle` adds or removes the row, as Ctrl/Cmd do (editors where Shift extends). |
| `selectionOrder` | `'display' \| 'click'` |  | The order `onSelect` gives the keys in: `display` (the default, the rows' order) or `click` (the order they were added in: a row Ctrl/Cmd adds goes last, a run goes from the row it began at to the row it ends at), for an editor where the first chosen is the key object. |
| `selectionFollowsFocus` | `boolean` |  | Whether the arrows select the row they move to (the default). `false`: they move the focus only, and Space or Enter selects the row, as a click does: a list whose rows apply something when chosen (a swatch, a style, a font). A double-click still activates. |
| `onActivate` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A double-click or Enter on a row: open it, apply it, step to it. |
| `onContextMenu` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A right-click on a row (an unselected row is selected first) or the Context Menu key; open your `ContextMenu` at the event's point. |
| `contextMenuSelects` | `boolean` |  | Whether a right-click on an unselected row selects it before `onContextMenu` (the default). `false`: the selection stays as it is (the row becomes the active one); the kit decides, as an editor whose menu acts on the row under the pointer does. |
| `keepFocus` | `boolean` |  | A press on a row leaves the keyboard where it was (the canvas, a field), as a panel next to the work does: the row is selected and becomes the active one, but takes no focus. Presses on controls in a row, and the rename field, still take it. Off by default. |
| `onFocusLost` | `(key: string) => void` |  | The row that held the keyboard left the list (deleted, folded under its parent, filtered out) and the focus went with it (to the page). The kit gives the keyboard where it belongs (its canvas; `handle.focus()` for the row that took its place: the next one, or the one before it at the end, unless the kit made another row active). Called once the handle knows the rows drawn now, so `handle.focus()` works right inside it. Without it the focus stays on the page. |
| `renameSelect` | `(text: string, key: string) => readonly [number, number]` |  | The part of the name a rename selects as it opens, `[start, end]` in the text (`renameStem` keeps a file's extension out); the whole name by default. |
| `renaming` | `string \| null` |  | The row being renamed in place (a `RenameField` in its label), when the kit says so. |
| `onRename` | `(key: string, text: string \| null) => void` |  | The rename's end: the text on Enter or a blur, `null` on Escape. Set `renaming` back to `null`. |
| `onRenameRequest` | `(key: string) => void` |  | F2 on a row: the kit starts its rename (sets `renaming`), as it does on its own Rename command. |
| `renameTestId` | `string` |  | The rename field's test id. |
| `renameLabel` | `string` |  | The rename field's accessible name; "Rename" by default. |
| `keys` | `boolean` |  | The list's own keys (arrows, Home, End, Enter, F2, Ctrl/Cmd+A, type-ahead). `false` leaves every key to the kit. |
| `pageKeys` | `readonly string[]` |  | Keys (`KeyboardEvent.key`; `' '` is Space) the list leaves to the page: it neither acts on them nor stops them, so an editor's shortcut hears them (Space pans the canvas). None by default. |
| `focus` | `'rows' \| 'list'` |  | What holds the keyboard. `rows` (the default): the rows, one of them in the Tab order (a roving tab stop). `list`: the list element itself (`tabIndex=0`), naming its active row with `aria-activedescendant` (`data-active` on the row); a click on a row leaves the focus on the list, so `document.activeElement` is the list. |
| `active` | `string \| null` |  | The active row (focused, or named by `aria-activedescendant`), when the kit holds it (with `onActiveChange`). |
| `defaultActive` | `string \| null` |  | The active row first, when the list holds it. |
| `onActiveChange` | `(key: string \| null) => void` |  | The active row changed: an arrow, a click, the pointer (in a `SuggestionList`), a row leaving the list. |
| `wrap` | `boolean` |  | Up past the last row goes to the first, and Down past the first to the last. |
| `typeAhead` | `boolean` |  | Typing letters moves to the next row whose text starts with them. Off by default. |
| `groups` | `readonly ListGroup[]` |  | Headings the rows are listed under, by key (rows name theirs in `group`). A heading shows where a run of rows of its group begins; a group with `expanded` folds (`onGroupToggle`). Rows and headings are in `div.kui-list-group` elements (`role="group"`). With `virtual` (and `rowHeight`), only the headings and rows in view are drawn (a heading is `groupHeight` tall). |
| `groupHeight` | `number` |  | With `groups` and `virtual`: a heading's height, px; `rowHeight` by default. |
| `foldKeys` | `boolean` |  | The keys fold groups: Left on a row of an open foldable group folds it and moves the focus to its heading's toggle; on the toggle, Left folds, Right unfolds (Enter and Space press it), and Down and Up go on to the rows. In a list whose focus stays elsewhere (`SuggestionList`) the kit folds groups itself (`onGroupToggle`). |
| `onGroupToggle` | `(key: string, expanded: boolean) => void` |  | A foldable heading pressed: the kit sets the group's `expanded`. Without it the list folds groups itself. |
| `virtual` | `boolean` |  | With `rowHeight`: only the rows in view are drawn (and a few around them), so a list of thousands scrolls as one of tens. Give the list a height (`style`, `className`). Rows carry `aria-setsize` and `aria-posinset`. |
| `draggable` | `boolean` |  | Whether rows can be dragged (`onDragStart`, `pointerDrag`); a row's own `draggable` wins. With `pointerDrag`, true by default. |
| `onDragStart` | `(key: string, event: ReactDragEvent) => void` |  | A row's drag starts: put the kit's data on `event.dataTransfer`. |
| `onDragEnd` | `(key: string, event: ReactDragEvent) => void` |  | A drag the list let go of (dropped anywhere or cancelled). |
| `dropPositions` | `'inside' \| 'between' \| 'any'` |  | Where a drop may land: `inside` rows only (the default: into a bin, onto a parent), `between` rows (reordering), or `any` (the top and bottom quarters between, the middle inside). |
| `resolveDrop` | `(over: ListDropOver) => ListDropTarget \| null` |  | Where a drag over a row really lands, or `null` for nowhere: an item's folder (the folder is marked `data-drop="inside"`, not the item), a place that depends on the row's kind (a layer takes `inside`, an object only `before` and `after`). Before `canDrop`; both drag kinds. |
| `canDrop` | `(target: ListDropTarget, event: ReactDragEvent) => boolean` |  | Whether what is dragged may drop at `target` (read `event.dataTransfer.types`). Without it, nothing drops. |
| `onDrop` | `(target: ListDropTarget, event: ReactDragEvent) => void` |  | A drop at `target`: read the kit's data from `event.dataTransfer`. |
| `pointerDrag` | `ListPointerDragOptions` |  | Rows dragged with the pointer (down, move, up) instead of the platform's drag and drop: every browser and a test's mouse drive it alike, and the drop is the kit's own (`onDrop` gets the keys). The moving rows and the list carry `data-dragging`, the target `data-drop`; the click after a drag is not a click; Escape cancels. A press with Shift or Ctrl/Cmd selects, it does not drag. |
| `clearOnBackground` | `boolean` |  | A press on the list's empty space clears the selection. |
| `onBackgroundClick` | `(event: ReactMouseEvent) => void` |  |  |
| `onBackgroundDoubleClick` | `(event: ReactMouseEvent) => void` |  |  |
| `onBackgroundContextMenu` | `(event: ReactMouseEvent) => void` |  |  |
| `rowHeight` | `number` |  | Every row's height in px (dense, fixed-height lists); without it, at least 24px and as tall as its content. |
| `rowPitch` | `number` |  | With `rowHeight`: the distance from one row's top to the next one's, px, when it is more than `rowHeight` (a layers panel's 32 px rows 38 px apart). The gap belongs to the row above it: a pointer drag over the gap aims at that row (no drop zone of its own), and `virtual` counts it. |
| `empty` | `ReactNode` |  | What shows when there are no rows. |
| `disabled` | `boolean` |  | No row can be selected, focused or dragged; drawn muted. |
| `onKeyDown` | `(event: ReactKeyboardEvent<HTMLDivElement>) => void` |  | Keys pressed in the list, before its own; `preventDefault` keeps the list from acting. |
| `handle` | `Ref<ListHandle>` |  | Reaches the list: `focus()`, the active row, `scrollTo`. |
| `id` | `string` |  | The list element's id (with `focus="list"` its rows' ids are `${id}-${index}`). |
| `className` | `string` |  |  |
| `style` | `CSSProperties` |  |  |
| `testId` | `string` |  |  |
| `uiId` | `string` |  | `data-kit-ui-id` on the list. |
| `data` | `Readonly<Record<string, string \| number \| boolean \| undefined>>` |  | `data-*` on the list element, named without the prefix: `{ panel: 'project' }` is `data-panel="project"`. |
| `onHover` | `(key: string \| null) => void` |  | The pointer came onto a row (its key), or left the list (`null`): a preview, a hover card. |
| `onScroll` | `(event: ReactUIEvent<HTMLDivElement>) => void` |  | The list scrolled: a `ColumnHeader` over it follows its `scrollLeft`. |

## TreeView props

A list of rows in a hierarchy, each level indented, rows with children opening and closing (`role="tree"`).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` (required) | `readonly ListRow[]` |  | The rows, in display order. |
| `label` (required) | `string` |  | The list's accessible name. |
| `selection` | `'single' \| 'multiple' \| 'none'` |  | `single` (the default): one row at a time; `multiple`: Ctrl/Cmd and Shift add rows; `none`: rows are not selected. |
| `selected` | `readonly string[]` |  | The selected rows' keys, when the kit holds them (with `onSelect`). |
| `defaultSelected` | `readonly string[]` |  | The rows selected first, when the list holds its own selection. |
| `onSelect` | `(keys: string[], detail: { key: string \| null; how: ListSelectHow }) => void` |  | The selection a click or a key asks for: `keys` in display order (or in click order, with `selectionOrder="click"`), `key` the row it started from (`null` for `clear`), `how` the gesture, so a kit with its own "extend" can map it. |
| `shiftSelect` | `'range' \| 'toggle'` |  | With `multiple`: what Shift adds. `range` (the default) selects the run from the last row clicked; `toggle` adds or removes the row, as Ctrl/Cmd do (editors where Shift extends). |
| `selectionOrder` | `'display' \| 'click'` |  | The order `onSelect` gives the keys in: `display` (the default, the rows' order) or `click` (the order they were added in: a row Ctrl/Cmd adds goes last, a run goes from the row it began at to the row it ends at), for an editor where the first chosen is the key object. |
| `selectionFollowsFocus` | `boolean` |  | Whether the arrows select the row they move to (the default). `false`: they move the focus only, and Space or Enter selects the row, as a click does: a list whose rows apply something when chosen (a swatch, a style, a font). A double-click still activates. |
| `onActivate` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A double-click or Enter on a row: open it, apply it, step to it. |
| `onContextMenu` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A right-click on a row (an unselected row is selected first) or the Context Menu key; open your `ContextMenu` at the event's point. |
| `contextMenuSelects` | `boolean` |  | Whether a right-click on an unselected row selects it before `onContextMenu` (the default). `false`: the selection stays as it is (the row becomes the active one); the kit decides, as an editor whose menu acts on the row under the pointer does. |
| `keepFocus` | `boolean` |  | A press on a row leaves the keyboard where it was (the canvas, a field), as a panel next to the work does: the row is selected and becomes the active one, but takes no focus. Presses on controls in a row, and the rename field, still take it. Off by default. |
| `onFocusLost` | `(key: string) => void` |  | The row that held the keyboard left the list (deleted, folded under its parent, filtered out) and the focus went with it (to the page). The kit gives the keyboard where it belongs (its canvas; `handle.focus()` for the row that took its place: the next one, or the one before it at the end, unless the kit made another row active). Called once the handle knows the rows drawn now, so `handle.focus()` works right inside it. Without it the focus stays on the page. |
| `renameSelect` | `(text: string, key: string) => readonly [number, number]` |  | The part of the name a rename selects as it opens, `[start, end]` in the text (`renameStem` keeps a file's extension out); the whole name by default. |
| `renaming` | `string \| null` |  | The row being renamed in place (a `RenameField` in its label), when the kit says so. |
| `onRename` | `(key: string, text: string \| null) => void` |  | The rename's end: the text on Enter or a blur, `null` on Escape. Set `renaming` back to `null`. |
| `onRenameRequest` | `(key: string) => void` |  | F2 on a row: the kit starts its rename (sets `renaming`), as it does on its own Rename command. |
| `renameTestId` | `string` |  | The rename field's test id. |
| `renameLabel` | `string` |  | The rename field's accessible name; "Rename" by default. |
| `keys` | `boolean` |  | The list's own keys (arrows, Home, End, Enter, F2, Ctrl/Cmd+A, type-ahead). `false` leaves every key to the kit. |
| `pageKeys` | `readonly string[]` |  | Keys (`KeyboardEvent.key`; `' '` is Space) the list leaves to the page: it neither acts on them nor stops them, so an editor's shortcut hears them (Space pans the canvas). None by default. |
| `focus` | `'rows' \| 'list'` |  | What holds the keyboard. `rows` (the default): the rows, one of them in the Tab order (a roving tab stop). `list`: the list element itself (`tabIndex=0`), naming its active row with `aria-activedescendant` (`data-active` on the row); a click on a row leaves the focus on the list, so `document.activeElement` is the list. |
| `active` | `string \| null` |  | The active row (focused, or named by `aria-activedescendant`), when the kit holds it (with `onActiveChange`). |
| `defaultActive` | `string \| null` |  | The active row first, when the list holds it. |
| `onActiveChange` | `(key: string \| null) => void` |  | The active row changed: an arrow, a click, the pointer (in a `SuggestionList`), a row leaving the list. |
| `wrap` | `boolean` |  | Up past the last row goes to the first, and Down past the first to the last. |
| `typeAhead` | `boolean` |  | Typing letters moves to the next row whose text starts with them. Off by default. |
| `groups` | `readonly ListGroup[]` |  | Headings the rows are listed under, by key (rows name theirs in `group`). A heading shows where a run of rows of its group begins; a group with `expanded` folds (`onGroupToggle`). Rows and headings are in `div.kui-list-group` elements (`role="group"`). With `virtual` (and `rowHeight`), only the headings and rows in view are drawn (a heading is `groupHeight` tall). |
| `groupHeight` | `number` |  | With `groups` and `virtual`: a heading's height, px; `rowHeight` by default. |
| `foldKeys` | `boolean` |  | The keys fold groups: Left on a row of an open foldable group folds it and moves the focus to its heading's toggle; on the toggle, Left folds, Right unfolds (Enter and Space press it), and Down and Up go on to the rows. In a list whose focus stays elsewhere (`SuggestionList`) the kit folds groups itself (`onGroupToggle`). |
| `onGroupToggle` | `(key: string, expanded: boolean) => void` |  | A foldable heading pressed: the kit sets the group's `expanded`. Without it the list folds groups itself. |
| `virtual` | `boolean` |  | With `rowHeight`: only the rows in view are drawn (and a few around them), so a list of thousands scrolls as one of tens. Give the list a height (`style`, `className`). Rows carry `aria-setsize` and `aria-posinset`. |
| `draggable` | `boolean` |  | Whether rows can be dragged (`onDragStart`, `pointerDrag`); a row's own `draggable` wins. With `pointerDrag`, true by default. |
| `onDragStart` | `(key: string, event: ReactDragEvent) => void` |  | A row's drag starts: put the kit's data on `event.dataTransfer`. |
| `onDragEnd` | `(key: string, event: ReactDragEvent) => void` |  | A drag the list let go of (dropped anywhere or cancelled). |
| `dropPositions` | `'inside' \| 'between' \| 'any'` |  | Where a drop may land: `inside` rows only (the default: into a bin, onto a parent), `between` rows (reordering), or `any` (the top and bottom quarters between, the middle inside). |
| `resolveDrop` | `(over: ListDropOver) => ListDropTarget \| null` |  | Where a drag over a row really lands, or `null` for nowhere: an item's folder (the folder is marked `data-drop="inside"`, not the item), a place that depends on the row's kind (a layer takes `inside`, an object only `before` and `after`). Before `canDrop`; both drag kinds. |
| `canDrop` | `(target: ListDropTarget, event: ReactDragEvent) => boolean` |  | Whether what is dragged may drop at `target` (read `event.dataTransfer.types`). Without it, nothing drops. |
| `onDrop` | `(target: ListDropTarget, event: ReactDragEvent) => void` |  | A drop at `target`: read the kit's data from `event.dataTransfer`. |
| `pointerDrag` | `ListPointerDragOptions` |  | Rows dragged with the pointer (down, move, up) instead of the platform's drag and drop: every browser and a test's mouse drive it alike, and the drop is the kit's own (`onDrop` gets the keys). The moving rows and the list carry `data-dragging`, the target `data-drop`; the click after a drag is not a click; Escape cancels. A press with Shift or Ctrl/Cmd selects, it does not drag. |
| `clearOnBackground` | `boolean` |  | A press on the list's empty space clears the selection. |
| `onBackgroundClick` | `(event: ReactMouseEvent) => void` |  |  |
| `onBackgroundDoubleClick` | `(event: ReactMouseEvent) => void` |  |  |
| `onBackgroundContextMenu` | `(event: ReactMouseEvent) => void` |  |  |
| `rowHeight` | `number` |  | Every row's height in px (dense, fixed-height lists); without it, at least 24px and as tall as its content. |
| `rowPitch` | `number` |  | With `rowHeight`: the distance from one row's top to the next one's, px, when it is more than `rowHeight` (a layers panel's 32 px rows 38 px apart). The gap belongs to the row above it: a pointer drag over the gap aims at that row (no drop zone of its own), and `virtual` counts it. |
| `empty` | `ReactNode` |  | What shows when there are no rows. |
| `disabled` | `boolean` |  | No row can be selected, focused or dragged; drawn muted. |
| `onKeyDown` | `(event: ReactKeyboardEvent<HTMLDivElement>) => void` |  | Keys pressed in the list, before its own; `preventDefault` keeps the list from acting. |
| `handle` | `Ref<ListHandle>` |  | Reaches the list: `focus()`, the active row, `scrollTo`. |
| `id` | `string` |  | The list element's id (with `focus="list"` its rows' ids are `${id}-${index}`). |
| `className` | `string` |  |  |
| `style` | `CSSProperties` |  |  |
| `testId` | `string` |  |  |
| `uiId` | `string` |  | `data-kit-ui-id` on the list. |
| `data` | `Readonly<Record<string, string \| number \| boolean \| undefined>>` |  | `data-*` on the list element, named without the prefix: `{ panel: 'project' }` is `data-panel="project"`. |
| `onHover` | `(key: string \| null) => void` |  | The pointer came onto a row (its key), or left the list (`null`): a preview, a hover card. |
| `onScroll` | `(event: ReactUIEvent<HTMLDivElement>) => void` |  | The list scrolled: a `ColumnHeader` over it follows its `scrollLeft`. |
| `onToggle` | `(key: string, expanded: boolean, detail: { deep: boolean }) => void` |  | A toggle's press, or Right on a closed row and Left on an open one: the kit sets the row's `expanded`. `deep` is true for an Alt-press on the toggle (open or close every row under it too). Without it the tree opens and closes rows itself (Alt: the rows under it too). |
| `indent` | `number` |  | The indent per level in px; 14 by default. |

## See also

- [Table](table.md): Records in rows and columns: columns say what each shows, dataSource holds the records; pages, pinned columns, loading and empty states.
- [SuggestionList](suggestion-list.md): The rows a field or a document offers while the keyboard stays there: the list never takes the focus, the kit forwards its keys, and the list moves its active row, activates it on Enter or a click, and reports it.
- [ColumnHeader](column-header.md): The header of a list whose rows the kit draws in columns: a click sorts by a column, its edge resizes it, a right-click shows and hides columns.
- [Tag](tag.md): A short status or category label on a soft tint of its tone.
- [Alert](alert.md): A message in the page, in its tone, with an optional action or close.
- [Descriptions](descriptions.md): Labelled values of one record, in columns; with Breadcrumb, Avatar, and Divider for a detail page.
- [Empty and Result](empty-result.md): Nothing to show yet, and the outcome of a whole page or flow, each with what to do next.
- [Skeleton](skeleton.md): A placeholder in the shape of content that is loading.
- [Charts](line-chart.md): LineChart and BarChart draw one or more series over ordered categories; PieChart draws parts of a whole, as a pie or a donut. A legend, a readout under the pointer, the chart palette tokens or a colour of yours; height="fill" takes the height of its box.

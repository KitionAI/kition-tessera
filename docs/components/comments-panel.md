# CommentsPanel

The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/comments-panel/)

Implements `KitCommon 1.0`: CM-C3 (the anchor), CM-C4 (a thread whose place is gone keeps its quote and label), CM-C10, CM-C11, CM-S9.

```ts
import { CommentsPanel } from '@kition/tessera/ui'
```

## When to use

- A kit’s comments, toggled by the editor frame’s comments button (`view.comments`); the kit runs the `comment.*` commands from its callbacks.

## Example: Threads

A thread pressed, Previous and Next call `onSelect`: the kit selects the thread and shows its anchor (`comment.goto`). `isOrphaned` marks a thread whose place was deleted. `newThread` shows a field for a thread at an anchor the kit chose.

```tsx
import { useState } from 'react'
import { CommentsPanel, type CommentThreadData } from '@kition/tessera/ui'

const START: CommentThreadData[] = [
  {
    id: 't1',
    anchor: { ids: ['title'], label: 'Slide 2' },
    resolved: false,
    comments: [
      { id: 'c1', author: 'user:me', name: 'Robin', body: 'Make the title larger?', created: '2026-12-01T09:15:00Z' },
      { id: 'c2', author: 'user:kai', name: 'Kai', body: 'Done, 44 pt now.', created: '2026-12-01T09:40:00Z' },
    ],
  },
  {
    id: 't2',
    anchor: { ids: ['p-4'], quote: 'grew by a third', label: 'Slide 5' },
    resolved: false,
    comments: [{ id: 'c3', author: 'user:kai', name: 'Kai', body: 'Is this figure from Q3?', created: '2026-12-01T10:05:00Z' }],
  },
]

// The kit holds the threads and runs comment.reply, comment.edit, comment.resolve and comment.delete.
export default function Demo() {
  const [threads, setThreads] = useState(START)
  const [selected, setSelected] = useState<string | null>('t1')
  const change = (id: string, edit: (thread: CommentThreadData) => CommentThreadData) => setThreads((all) => all.map((thread) => (thread.id === id ? edit(thread) : thread)))
  return (
    <div style={{ height: 460, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel
        threads={threads}
        me="user:me"
        selected={selected}
        onSelect={setSelected}
        onNew={() => undefined}
        isOrphaned={(thread) => thread.id === 't2'}
        formatTime={(created) => created.slice(11, 16)}
        onReply={(id, body) => change(id, (thread) => ({ ...thread, comments: [...thread.comments, { id: `c${Date.now()}`, author: 'user:me', name: 'Robin', body, created: new Date().toISOString() }] }))}
        onEdit={(id, comment, body) => change(id, (thread) => ({ ...thread, comments: thread.comments.map((each) => (each.id === comment ? { ...each, body, edited: new Date().toISOString() } : each)) }))}
        onResolve={(id, resolved) => change(id, (thread) => ({ ...thread, resolved }))}
        onDelete={(id, comment) => change(id, (thread) => ({ ...thread, comments: thread.comments.filter((each) => each.id !== comment) }))}
      />
    </div>
  )
}
```

## Example: No comments yet

```tsx
import { CommentsPanel } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div style={{ height: 320, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel threads={[]} me="user:me" onNew={() => undefined} />
    </div>
  )
}
```

## CommentsPanel props

The list of threads, on the right (CM-C10): "Comments" and the count, a filter, Previous and Next, the threads, and an empty state.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `threads` (required) | `readonly CommentThreadData[]` |  |  |
| `me` (required) | `string \| null` |  |  |
| `canComment` | `boolean` | `true` |  |
| `filter` | `CommentFilter`: `'resolved'`, `'open'`, `'all'` |  | The filter, when the kit holds it (with `onFilterChange`); open threads at first otherwise. |
| `onFilterChange` | `(filter: CommentFilter) => void` |  |  |
| `selected` | `string \| null` | `null` | The selected thread: drawn whole, with its reply field, and scrolled into view. |
| `onSelect` | `(thread: string) => void` |  | A thread pressed, or Previous and Next: the kit selects it and shows its anchor (`comment.goto`). |
| `onNew` | `() => void` |  | New Comment (the empty panel's button and the header's): the kit starts a thread on the selection (`comment.add`). |
| `newThread` | `CommentAnchor \| null` | `null` | Where a new thread goes: its field shows first, with the anchor's label. |
| `onAdd` | `(anchor: CommentAnchor, body: string) => void` |  |  |
| `onCancelNew` | `() => void` |  |  |
| `onReply` | `(thread: string, body: string) => void` |  |  |
| `onEdit` | `(thread: string, comment: string, body: string) => void` |  |  |
| `onDelete` | `(thread: string, comment: string) => void` |  |  |
| `onResolve` | `(thread: string, resolved: boolean) => void` |  |  |
| `isOrphaned` | `(thread: CommentThreadData) => boolean` |  | Whether a thread's place is gone (CM-C4): it stays listed with its quote and label. |
| `formatTime` | `(created: string) => string` |  |  |
| `people` | `readonly CommentPerson[]` |  |  |
| `renderReactions` | `(thread: CommentThreadData, comment: CommentData) => ReactNode` |  |  |
| `renderMentions` | `(insert: (text: string) => void) => ReactNode` |  |  |
| `labels` | `Partial<CommentLabels>` |  |  |
| `width` | `number \| string` | `320` | Its width, px or any CSS width; 320 by default. |
| `testId` | `string` | `'comments-panel'` |  |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; it collapses to Single line, and a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

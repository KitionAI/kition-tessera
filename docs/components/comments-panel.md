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

A press, Previous and Next call `onSelect`: the kit selects the thread and shows its anchor (`comment.goto`). `isOrphaned` marks a thread whose place is gone; `newThread` shows a field at the kit’s anchor; with a `draft`, a key of its own for every New Comment, each keeps its text until it is written. All threads show at first, so a file of resolved threads does not look empty. A thread selected from outside scrolls into view; if the filter or search hides it, they are reset. A filter or search the person picks holds, and deselects (`onSelect(null)`) the thread it hides.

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

## Example: Who may edit and delete, and the kit’s own actions

`canEdit` and `canDelete` decide per comment (own comments only by default). `threadActions` adds buttons after Resolve (shown on hover or selection); `threadDetail` adds content under the first comment, always shown; `threadMenu` gives `MenuItem`s for a right-click and More. `onActivate` runs on a double-click on a row (with the comment, on one of its comments) and on Enter while the row has the keyboard; without it a double-click does nothing. CommentThread takes the same props.

```tsx
import { useState } from 'react'
import { CommentsPanel, IconButton, MenuItem, type CommentThreadData } from '@kition/tessera/ui'
import { ArrowRightIcon } from '@kition/tessera/icons/react'

const THREADS: CommentThreadData[] = [
  {
    id: 't1',
    anchor: { page: '2', label: 'Page 2' },
    resolved: true,
    comments: [{ id: 'c1', author: 'user:kai', name: 'Kai', body: 'Fixed the caption.', created: '2026-12-01T09:15:00Z' }],
  },
  {
    id: 't2',
    anchor: { page: '4', label: 'Page 4' },
    resolved: false,
    comments: [{ id: 'c2', author: 'user:kai', name: 'Kai', body: 'Swap these two figures?', created: '2026-12-01T10:05:00Z' }],
  },
  {
    id: 't3',
    anchor: { page: '5', label: 'Page 5', quote: 'in the first half' },
    resolved: false,
    comments: [{ id: 'c3', author: 'user:kai', name: 'Kai', body: 'Say when.', created: '2026-12-01T11:30:00Z' }],
  },
]

/** The kit's suggested changes, by thread: shown under the first comment, always. */
const SUGGESTED: Record<string, { quote: string; text: string }> = { t3: { quote: 'in the first half', text: 'by June' } }

// A reviewer may delete anyone's comment; each thread has the kit's Go To button and menu, and a thread with a suggested change shows it.
export default function Demo() {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div style={{ height: 360, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel
        threads={THREADS}
        me="user:me"
        selected={selected}
        onSelect={setSelected}
        onDelete={() => undefined}
        onResolve={() => undefined}
        canDelete={() => true}
        formatTime={(created) => created.slice(11, 16)}
        threadActions={(thread) => <IconButton icon={ArrowRightIcon} label={`Go to ${thread.anchor.label}`} size="2xs" onClick={() => setSelected(thread.id)} />}
        threadDetail={(thread) => {
          const change = SUGGESTED[thread.id]
          return change ? (
            <span>
              <del>{change.quote}</del> <ins>{change.text}</ins>
            </span>
          ) : null
        }}
        threadMenu={(thread) => <MenuItem label="Copy Link" onSelect={() => void navigator.clipboard?.writeText(`#comment-${thread.id}`)} />}
      />
    </div>
  )
}
```

## Example: Mine, Unread, a sort and a search

```tsx
import { useState } from 'react'
import { CommentsPanel, type CommentSort, type CommentThreadData } from '@kition/tessera/ui'

const THREADS: CommentThreadData[] = [
  { id: 't1', anchor: { label: 'Frame 1' }, resolved: false, comments: [{ id: 'c1', author: 'user:me', name: 'Robin', body: 'Tighten the header spacing.', created: '2026-12-01T09:15:00Z' }] },
  { id: 't2', anchor: { label: 'Frame 2' }, resolved: false, comments: [{ id: 'c2', author: 'user:kai', name: 'Kai', body: 'New icon for the menu?', created: '2026-12-01T11:05:00Z' }] },
  { id: 't3', anchor: { label: 'Frame 3' }, resolved: true, comments: [{ id: 'c3', author: 'user:kai', name: 'Kai', body: 'Colours match the brand now.', created: '2026-12-01T10:30:00Z' }] },
]

export default function Demo() {
  const [sort, setSort] = useState<CommentSort>('position')
  return (
    <div style={{ height: 440, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel threads={THREADS} me="user:me" filters={['all', 'open', 'mine', 'unread']} unreadIds={['t2']} sort={sort} onSortChange={setSort} searchable formatTime={(created) => created.slice(11, 16)} />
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
More than 50 threads: only those in view and a margin are drawn (the selected thread and the one with
the keyboard stay drawn, and Tab goes on to threads not drawn yet), so 2,000 threads open, filter and scroll as a few do.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `threads` (required) | `readonly CommentThreadData[]` |  |  |
| `me` (required) | `string \| null` |  |  |
| `canComment` | `boolean` | `true` |  |
| `filter` | `CommentFilter`: `'resolved'`, `'open'`, `'all'`, `'mine'`, `'unread'` |  | The filter, when the kit holds it (with `onFilterChange`); `defaultFilter` at first otherwise. |
| `onFilterChange` | `(filter: CommentFilter) => void` |  |  |
| `selected` | `string \| null` | `null` | The selected thread: drawn whole, with its reply field, and scrolled into view (drawn first in a long list); it takes the keyboard when the keyboard was in the list. A thread selected from outside the panel (its marker pressed, `comment.goto`) that the filter or the search hides is shown: the filter turns to All (`onFilterChange` hears it) and the search is cleared. So is the selected thread that itself changes so the filter hides it (resolved under Open), and it stays selected. |
| `onSelect` | `(thread: string \| null) => void` |  | A thread pressed, or Previous and Next: the kit selects it and shows its anchor (`comment.goto`); a press on the selected thread calls it again (back to its place). `null`: a filter or a search the person chose hides the selected thread, and the kit deselects it (the filter the person pressed stays). |
| `onHover` | `(thread: string \| null) => void` |  | The pointer moved onto a thread's row (its id), or off it (`null`): the kit marks the thread's place while it is hovered. |
| `focusReply` | `boolean` | `false` | The selected thread's reply field takes the keyboard (New Comment on a place that has a thread opens it for a reply). |
| `onNew` | `() => void` |  | New Comment (the empty panel's button and the header's): the kit starts a thread on the selection (`comment.add`). |
| `newThread` | `NewThread \| null` | `null` | Where a new thread goes: its field shows first, with the anchor's label. Its `draft` tells which start of a comment it is: another one has a field of its own, and this one keeps its text below it. Without `draft` the object itself tells it: the same object for as long as it is one start. |
| `newPlaces` | `readonly NewThread[]` | `NO_PLACES` | The places of new comments that are not `newThread` any more, where the kit found one meanwhile, each told by its `draft`: the field kept for its text shows that place, and a suggested change in it is one of the text there. Give the same array until a place changes. |
| `cancelledNew` | `NewThread \| null` | `null` | The new comment the person cancelled somewhere else than in its field, such as with Escape while the document waits for the press that gives its place: told as `newThread` tells it (its `draft`), its field goes with the text. A comment that only stops being `newThread` keeps its text, and so does one that was sent when the person cancelled: do not give that one here. |
| `onAdd` | `(anchor: NewThread, body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite` |  | A new thread's first comment sent; `mentions` (the names picked after `@`, at their places in `body`) only when there are any; `suggestion` with `suggestions`, when the person changed it. With a promise the field keeps the text until it is written (`CommentWrite`): the kit takes `newThread` away once it is, when it is still the one with the `draft` of `anchor`. `anchor` is the `newThread` of the comment sent, which need not be the one now: the comment goes there. |
| `onCancelNew` | `(cancelled: NewThread) => void` |  | The person cancelled a new comment in its field, which is gone with its text: `cancelled` is that comment, by its `draft` as in `onAdd`. It need not be the `newThread` of now: the kit takes that away only when it is the one, and ends what it still does for the other (a place it looks for). A host that gives no `draft` hears of the `newThread` of now alone. |
| `onDropNew` | `(dropped: NewThread) => void` |  | The field of a new comment went because nothing was typed in it: another one is `newThread` now, or none is. A host that keeps something by `draft` lets it go; given as `newThread` again, the comment goes on. A panel that closes ends no comment: the next one, inside the same `CommentDrafts`, has the field again, or tells that it went when `newThread` is another by then. A new comment ends once: this does not follow for one that was written or cancelled. |
| `onReply` | `(thread: string, body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite` |  | A reply sent; `mentions` only when there are any; `suggestion` and the promise as `onAdd`'s. |
| `suggestions` | `boolean \| 'new'` | `false` | The new thread's field and the reply fields have a second field for a suggested change: the text the anchor's `quote` should become, holding the quote at first (`CommentComposer`'s `suggestion`); `'new'`: the new thread's field only. Off by default. |
| `onEdit` | `(thread: string, comment: string, body: string, mentions?: CommentMention[]) => CommentWrite` |  | A comment's text changed; `mentions` passed when there are any or the comment had `mentions` (`[]`: none left). With a promise the edit stays open until it is written (`CommentWrite`). |
| `onDelete` | `(thread: string, comment: string) => void` |  |  |
| `onResolve` | `(thread: string, resolved: boolean) => void` |  |  |
| `isOrphaned` | `(thread: CommentThreadData) => boolean` |  | Whether a thread's place is gone (CM-C4): it stays listed with its quote and label. |
| `formatTime` | `(created: string) => string` |  |  |
| `people` | `readonly CommentPerson[]` |  | The document's people (CM-C11): offered after `@` in the fields, and the reactions shown. |
| `searchPeople` | `(query: string) => Promise<CommentPerson[]>` |  | The document's people as a search (CM-C11), for the names offered after `@`: asked once the typing pauses, with "Loading" until it answers and "No matches" for none. Over `people` when both are given. |
| `renderReactions` | `(thread: CommentThreadData, comment: CommentData) => ReactNode` |  |  |
| `renderMentions` | `(insert: (text: string) => void) => ReactNode` |  |  |
| `labels` | `Partial<CommentLabels>` |  |  |
| `defaultFilter` | `CommentFilter`: `'resolved'`, `'open'`, `'all'`, `'mine'`, `'unread'` | `'all'` | The filter at first while the panel holds it (`filter` absent): `all` by default, so a file whose threads are all resolved does not look empty. |
| `canEdit` | `(comment: CommentData, thread: CommentThreadData) => boolean` |  |  |
| `canDelete` | `(comment: CommentData, thread: CommentThreadData) => boolean` |  |  |
| `threadActions` | `(thread: CommentThreadData) => ReactNode` |  |  |
| `threadDetail` | `(thread: CommentThreadData) => ReactNode` |  | The kit's content of a thread, under its first comment's text, always shown (`CommentThread`'s `threadDetail`). |
| `threadMenu` | `(thread: CommentThreadData) => ReactNode` |  |  |
| `onActivate` | `(thread: CommentThreadData, comment?: CommentData) => void` |  | A double-click (or Enter) on a thread row or one of its comments; a double-click does nothing without it. With it the rows take the keyboard: Up, Down, Home and End move between them. |
| `filters` | `readonly CommentFilter[]` | `DEFAULT_FILTERS` | The filter buttons, in order; `['open', 'resolved', 'all']` by default. `mine` lists the threads `me` wrote in or that mention them (a comment's `mentions` naming `me`; for a comment without `mentions`, `@Name` in its text, their name in `people`), `unread` those in `unreadIds`. |
| `unreadIds` | `ReadonlySet<string> \| readonly string[]` |  | The ids of the threads with something the person has not read (for the `unread` filter). |
| `sort` | `CommentSort`: `'position'`, `'newest'` |  | Shows a sort choice (in the document's order, as `threads` comes, or newest first), starting at this value. The panel holds it unless `onSortChange` is given. Absent: no sort choice. |
| `onSortChange` | `(sort: CommentSort) => void` |  |  |
| `searchable` | `boolean` | `false` | A search field over the comments' text, their authors' names, and the anchor's `label` and `quote` (a frame's name). |
| `width` | `number \| string` | `320` | Its width, px or any CSS width; 320 by default. |
| `testId` | `string` | `'comments-panel'` |  |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

# CommentThread and CommentComposer

A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/comment-thread/)

Implements `KitCommon 1.0`: CM-C5 (the author’s name as the host gives it), CM-C9, CM-C11 (mentions and reactions only with `people`).

```ts
import { CommentThread, CommentComposer, CommentDrafts } from '@kition/tessera/ui'
```

## When to use

- Beside a marker when it is pressed, and (compact) in CommentsPanel.

## Keyboard

| Keys | What they do |
| --- | --- |
| Enter | Breaks the line. |
| Mod+Enter | Sends the reply (or saves an edit), as the Send button does. |
| Escape | Closes the thread (`onClose`); in an edit, leaves the edit. |

## Example: A thread beside its marker

`onReply`, `onEdit` and `onSubmit` may give back a promise: the field keeps its text and shows itself busy until it resolves; when it rejects, the text stays in the field with the error’s message under it. `CommentDrafts` around an editor keeps the text and the write of a thread that closes meanwhile.

```tsx
import { useState } from 'react'
import { CommentThread, type CommentThreadData } from '@kition/tessera/ui'

// A thread beside its marker: Enter breaks the line, Mod+Enter sends, Escape closes.
export default function Demo() {
  const [thread, setThread] = useState<CommentThreadData>({
    id: 't1',
    anchor: { ids: ['B4'], label: 'B4' },
    resolved: false,
    comments: [{ id: 'c1', author: 'user:kai', name: 'Kai', body: 'Should this total include tax?', created: '2026-12-01T09:15:00Z' }],
  })
  return (
    <div style={{ width: 300 }}>
      <CommentThread
        thread={thread}
        me="user:me"
        autoFocus
        formatTime={(created) => created.slice(11, 16)}
        onReply={(body) => setThread((now) => ({ ...now, comments: [...now.comments, { id: `c${now.comments.length + 1}`, author: 'user:me', name: 'Robin', body, created: new Date().toISOString() }] }))}
        onEdit={(comment, body) => setThread((now) => ({ ...now, comments: now.comments.map((each) => (each.id === comment ? { ...each, body, edited: new Date().toISOString() } : each)) }))}
        onDelete={(comment) => setThread((now) => ({ ...now, comments: now.comments.filter((each) => each.id !== comment) }))}
        onResolve={(resolved) => setThread((now) => ({ ...now, resolved }))}
      />
    </div>
  )
}
```

## CommentThread props

A thread (CM-C9): each comment's author, time and text, the replies, and a reply field; reply, edit and delete (own), resolve and reopen.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `thread` (required) | `CommentThreadData` |  |  |
| `me` (required) | `string \| null` |  | The person's identity: their own comments can be edited and deleted. `null`: none are theirs. |
| `canComment` | `boolean` | `true` | False: the thread is shown and nothing can be written (a viewer, a read-only file). |
| `compact` | `boolean` | `false` | The panel's row: the first comment and the count of replies, no reply field. |
| `selected` | `boolean` | `false` |  |
| `onSelect` | `() => void` |  | A press on the thread (in the panel: select it and show its anchor). |
| `onReply` | `(body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite` |  | A reply sent; `mentions` as `CommentComposer` passes them (only when there are any), and `suggestion` with `suggestions`, when the person changed it. With a promise the field keeps the text until it is written (`CommentWrite`). |
| `onEdit` | `(comment: string, body: string, mentions?: CommentMention[]) => CommentWrite` |  | A comment's text changed; `mentions` passed when there are any or the comment had `mentions` (`[]`: none left). With a promise the edit stays open until it is written (`CommentWrite`). |
| `onDelete` | `(comment: string) => void` |  | Deletes one comment (the kit deletes the thread with its first comment, if it does so). |
| `onResolve` | `(resolved: boolean) => void` |  |  |
| `onClose` | `() => void` |  | Escape: the thread beside its marker closes. |
| `orphaned` | `boolean` | `false` | The thread's place was deleted: its `quote` and `label` show with a note (CM-C4). |
| `showAnchor` | `boolean` | `false` | Shows the anchor's `label` and `quote` above the comments (in the panel). |
| `autoFocus` | `boolean` | `false` | The reply field takes the keyboard as the thread opens. |
| `suggestions` | `boolean` | `false` | The reply field has a second field for a suggested change (`CommentComposer`'s `suggestion`), holding the anchor's `quote` at first. Off by default. |
| `formatTime` | `(created: string) => string` | `formatCommentTime` |  |
| `people` | `readonly CommentPerson[]` |  | The document's people (CM-C11): without them (or `searchPeople`) no mentions show, and without them no reactions. |
| `searchPeople` | `(query: string) => Promise<CommentPerson[]>` |  | The document's people as a search, over `people`, for the names offered after `@` in the reply and edit fields. |
| `renderReactions` | `(comment: CommentData) => ReactNode` |  | A comment's reactions, drawn under it while `people` is given. |
| `renderMentions` | `(insert: (text: string) => void) => ReactNode` |  | Mentions beside the reply field while `people` is given: `insert` adds text at the caret's end. |
| `canEdit` | `(comment: CommentData, thread: CommentThreadData) => boolean` |  | Whether the person may edit a comment; by default their own comments only. |
| `canDelete` | `(comment: CommentData, thread: CommentThreadData) => boolean` |  | Whether the person may delete a comment; by default their own comments only. |
| `threadActions` | `(thread: CommentThreadData) => ReactNode` |  | The kit's own actions for the thread, in its action row after Resolve (icon buttons). The row shows only while the thread is selected, hovered or has the keyboard: what must always show goes in `threadDetail`. |
| `threadDetail` | `(thread: CommentThreadData) => ReactNode` |  | The kit's content of the thread, under its first comment's text, always shown (the panel's compact row too), such as a suggested change: the text it would replace and the new text. Nothing is drawn for `null`. A press in it selects the thread as a press on the text does; a control in it stops its own presses. |
| `threadMenu` | `(thread: CommentThreadData) => ReactNode` |  | The kit's menu for the thread (`MenuItem`s): opened by a right-click on the thread and by its More button. |
| `onActivate` | `(thread: CommentThreadData, comment?: CommentData) => void` |  | A double-click on the thread (with `comment`, on one of its comments), or Enter on the thread while it has the keyboard (it then takes Tab): the kit's own action, such as editing the annotation. Without it a double-click does nothing. |
| `labels` | `Partial<CommentLabels>` |  |  |
| `testId` | `string` | `'comment-thread'` |  |

## CommentComposer props

A field for a comment: Enter breaks the line, Mod+Enter (Cmd or Ctrl) sends, as the Send button does; Escape cancels (CM-C9).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onSubmit` (required) | `(body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite` |  | Sends the text (trimmed, not empty); the field empties, with a promise once it resolves (`CommentWrite`). `mentions` are the names picked after `@` that are still whole in the text, at their places in the text sent; it is passed when there are any, or when `initialMentions` was given (an edit: `[]` when none are left). `suggestion` is the suggested change's text, passed when the person changed it (see `suggestion`). |
| `onCancel` | `() => void` |  | Escape; not while a comment sent is being written. |
| `placeholder` | `string` |  |  |
| `submitLabel` | `string` |  | The send button's label ("Send", "Save"). |
| `cancelButton` | `boolean` | `false` | A Cancel button beside it (a new thread, an edit). |
| `initialValue` | `string` | `''` | The text at first (an edit). |
| `initialMentions` | `readonly CommentMention[]` |  | The mentions of `initialValue` (an edit): kept, and moved with the text, as the text is edited. |
| `autoFocus` | `boolean` | `false` |  |
| `disabled` | `boolean` | `false` |  |
| `mentions` | `(insert: (text: string) => void) => ReactNode` |  | Mentions beside the buttons, given `insert` (adds text to the field): only when the host gives the document's people (CM-C11). |
| `people` | `readonly CommentPerson[]` |  | The document's people (CM-C11): `@` typed at a word's start lists those whose name holds what follows; Up, Down, Enter or Tab (or a click) writes `@Name ` in its place, Escape keeps the text. |
| `searchPeople` | `(query: string) => Promise<CommentPerson[]>` |  | The document's people as a search (CM-C11), over `people`: asked for what follows `@` once the typing pauses; the list says it is searching until the answer, and an answer to a query typed over since is dropped. |
| `suggestion` | `string` |  | A second field, for the text the commented text should become (a suggested change), holding this text at first (the commented text): `onSubmit` gets its text when the person changed it (empty: delete the text). Absent: no second field. |
| `labels` | `Partial<CommentLabels>` |  |  |
| `testId` | `string` | `'comment-composer'` | Its test id; the field takes `${testId}-input`, the list of people `${testId}-people`, the suggested change's field `${testId}-suggestion`, why a comment was not saved `${testId}-error`. |

## CommentDrafts props

Keeps what is typed in the comment fields inside it, by discussion, for as long as it is on the
page itself: put one around an editor (one document). Each person (`me`) has only what they
typed themselves. A thread that closes, or that shows both in
the panel and beside its marker, has its text, the write that is going on and why one was refused;
the panel has the text about a thread that was deleted, to copy.
`CommentsPanel` and `CommentMarker` keep them for the threads they show without it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  |  |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

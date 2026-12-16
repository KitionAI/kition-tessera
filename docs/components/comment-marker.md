# CommentMarker

The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/comment-marker/)

Implements `KitCommon 1.0`: CM-C8 (and CM-C9: a press opens the thread).

```ts
import { CommentMarker } from '@kition/tessera/ui'
```

## When not to

- Markup a file format draws itself (a page archive’s highlight): it keeps its own look.
- Resolved threads, unless the person chose to show them.

## Example: Pin, range and cell

```tsx
import { useState } from 'react'
import { CommentMarker } from '@kition/tessera/ui'

// The marker follows the anchor's kind: a pin for points and objects, a tint and a flag for text, a corner for cells.
export default function Demo() {
  const [selected, setSelected] = useState<string | null>(null)
  const pick = (id: string) => setSelected((now) => (now === id ? null : id))
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
      <CommentMarker variant="pin" name="Kai" selected={selected === 'pin'} onPress={() => pick('pin')} />
      <CommentMarker variant="pin" count={3} selected={selected === 'cluster'} onPress={() => pick('cluster')} />
      <CommentMarker variant="pin" name="Robin" resolved />
      <p style={{ margin: 0 }}>
        Revenue{' '}
        <CommentMarker variant="range" name="Kai" selected={selected === 'range'} onPress={() => pick('range')}>
          grew by a third
        </CommentMarker>{' '}
        this year.
      </p>
      <div style={{ position: 'relative', width: 80, height: 24, border: '1px solid var(--kit-border)', padding: '2px 6px' }}>
        1,250
        <CommentMarker variant="cell" name="Kai" selected={selected === 'cell'} onPress={() => pick('cell')} />
      </div>
    </div>
  )
}
```

## Example: Hovered, selected, pending

```tsx
import { CommentMarker } from '@kition/tessera/ui'

// The same range and pin at rest, hovered (its thread's row in the panel has the pointer), selected, and pending (a comment being written there).
export default function Demo() {
  const states = [
    { title: 'At rest', props: {} },
    { title: 'Hovered', props: { hovered: true } },
    { title: 'Selected', props: { selected: true } },
    { title: 'Pending', props: { pending: true } },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto', alignItems: 'center', gap: '12px 24px' }}>
      {states.map(({ title, props }) => (
        <div key={title} style={{ display: 'contents' }}>
          <span style={{ color: 'var(--kit-text-muted)' }}>{title}</span>
          <p style={{ margin: 0 }}>
            Revenue{' '}
            <CommentMarker variant="range" name="Kai" {...props}>
              grew by a third
            </CommentMarker>{' '}
            this year.
          </p>
          <CommentMarker variant="pin" name="Kai" {...props} />
        </div>
      ))}
    </div>
  )
}
```

## Example: The thread beside a range over several lines

```tsx
import { useState } from 'react'
import { CommentMarker, CommentThread, type CommentThreadData } from '@kition/tessera/ui'

// A range over two lines, drawn from the kit's rectangles; a press opens the thread beside it.
export default function Demo() {
  const [thread, setThread] = useState<CommentThreadData>({
    id: 't1',
    anchor: { label: 'Page 1' },
    resolved: false,
    comments: [{ id: 'c1', author: 'user:kai', name: 'Kai', body: 'Can we cite the source here?', created: '2026-12-01T09:15:00Z' }],
  })
  return (
    <div style={{ position: 'relative', height: 120, lineHeight: '20px', padding: 16 }}>
      Revenue in the third quarter grew by a third over the same quarter last year, driven by the
      new product line and two large contracts signed in the spring.
      <CommentMarker
        variant="range"
        name="Kai"
        rects={[
          { x: 300, y: 18, width: 260, height: 20 },
          { x: 16, y: 38, width: 180, height: 20 },
        ]}
        renderThread={(close) => (
          <CommentThread
            thread={thread}
            me="user:me"
            onClose={close}
            autoFocus
            formatTime={(created) => created.slice(11, 16)}
            onReply={(body) => setThread((now) => ({ ...now, comments: [...now.comments, { id: `c${now.comments.length + 1}`, author: 'user:me', name: 'Robin', body, created: new Date().toISOString() }] }))}
          />
        )}
      />
    </div>
  )
}
```

## CommentMarker props

The mark of a comment's anchor on the content (CM-C8): a pin, a range's tint and flag, or a cell's corner; with `renderThread`, the thread beside it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` (required) | `'pin' \| 'range' \| 'cell'` |  | The anchor's kind (CM-C8): `pin` (a round pin with an initial, or a count) for points and objects, `range` (a tint with a flag at its start) for text, `cell` (a corner triangle) for cells. |
| `name` | `string` |  | The first author's display name: the pin's letter is its initial, and the marker's name says whose it is. |
| `initial` | `string` |  | The pin's letter, over `name`'s initial. |
| `count` | `number` |  | Several threads at one place: the pin shows the count in place of the initial, a range's flag beside the flag. One marker stands for them all (`renderThread` draws them). |
| `resolved` | `boolean` | `false` |  |
| `selected` | `boolean` | `false` | Its thread is open or selected: drawn strongest (a range's tint deeper and underlined). |
| `hovered` | `boolean` | `false` | Its thread's row in the panel has the pointer (`CommentsPanel`'s `onHover`): drawn stronger than at rest, as the marker is under the pointer. |
| `pending` | `boolean` | `false` | The place of a comment being written, before it has a thread: drawn dashed, with nothing to press or open (no flag on a range); `onPress` and `renderThread` are not used. Its name is "New Comment" unless `label` gives one. |
| `label` | `string` |  | Its accessible name; by default "Comment by {name}", or "{count} comments". |
| `onPress` | `(event: ReactMouseEvent<HTMLElement>) => void` |  | Opens the thread (CM-C9). |
| `children` | `ReactNode` |  | A range's text: drawn tinted, with the flag at its start. Without it the flag alone shows (a kit that tints its own text). |
| `rects` | `readonly CommentRect[]` |  | A range drawn over the kit's content: one tint per rectangle (a range over several lines), the flag at the first one's start, each placed absolutely in the nearest positioned box (the kit's overlay). Over `children`. |
| `renderThread` | `(close: () => void) => ReactNode` |  | The thread beside the marker: a press opens a popover anchored to it with what this draws (`close` closes it), as well as calling `onPress`. |
| `threadOpen` | `boolean` |  | Whether the thread's popover is open, when the kit holds it (with `onThreadOpenChange`). |
| `onThreadOpenChange` | `(open: boolean) => void` |  |  |
| `clear` | `readonly CommentRect[]` |  | What the thread beside the marker must not cover, besides a range's own `rects`: rectangles in the coordinates of `rects` (for a pin or a cell, of the box it is placed in). A range's thread opens below them, or above them when there is no room below; a pin's or a cell's beside them. Without it a range's thread opens below its `rects` (or its text), a pin's beside the pin. |
| `passThrough` | `boolean` | `false` | A range's tint lets presses through to the content under it (text the person edits there); the flag still opens the thread. |
| `flag` | `boolean` | `true` | A range's flag; `false` draws its tint alone, for a thread whose place starts where another's does (that marker's flag has the `count` and opens them all). |
| `keepFocus` | `boolean` | `false` | Opening the thread leaves the keyboard where it is (the document's caret): a press on the marker does not take it, the thread does not take it as it opens, and the keyboard going back to the document does not close the thread. Escape and a press elsewhere close it. |
| `unread` | `boolean` | `false` | A dot for a comment the person has not read: only when the host gives the document's people (CM-C11). |
| `style` | `CSSProperties` |  | Where the kit places it (a pin's `left`/`top`, a cell's corner). |
| `className` | `string` |  |  |
| `testId` | `string` |  | Its test id; its parts take `${testId}-flag`, `-rect-${index}` and `-popover`. The popover has `data-shown` once it is placed and its fade-in has ended: what a test waits for. |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

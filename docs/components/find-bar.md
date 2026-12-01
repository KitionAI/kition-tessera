# FindBar

Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/find-bar/)

Implements `KitCommon 1.0`: CM-S7 (the keys Mod+F, Mod+Alt+F and Ctrl+H are the editor frame’s).

```ts
import { FindBar } from '@kition/tessera/ui'
```

## When to use

- A kit with text: the parameters of `edit.find` and `edit.replace` (`text`, `replacement`, `matchCase`, `wholeWord`, `all`) are its values.

## Keyboard

| Keys | What they do |
| --- | --- |
| Enter | In the find field: the next match. In the Replace field: Replace. |
| Shift+Enter | The previous match. |
| Up, Down | In the find field, with `history`: an earlier or a later query. |
| Alt+Enter | In the Replace field: Replace All. |
| Escape | Closes the bar. |

## Example: Find and replace

Place it inside the content’s positioned box. With `onReplace` or `onReplaceAll` the bar has a toggle for its Replace row; `replaceOpen` holds it open (Mod+Alt+F). `count` and `current` say “3 of 12”, or “No results”.

```tsx
import { useMemo, useState } from 'react'
import { FindBar, type FindOptions } from '@kition/tessera/ui'

const TEXT = 'The colour of the cover and the colour of the spine match. Colour proofs follow.'

// The kit holds the text, the options and the matches; the bar sits at the top right of the content.
export default function Demo() {
  const [query, setQuery] = useState('colour')
  const [replacement, setReplacement] = useState('color')
  const [options, setOptions] = useState<FindOptions>({ matchCase: false, wholeWord: false })
  const [current, setCurrent] = useState(1)
  const count = useMemo(() => {
    if (!query) return null
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(options.wholeWord ? `\\b${escaped}\\b` : escaped, options.matchCase ? 'g' : 'gi')
    return TEXT.match(pattern)?.length ?? 0
  }, [query, options])
  const step = (by: number) => count && setCurrent((now) => ((now - 1 + by + count) % count) + 1)
  return (
    <div style={{ position: 'relative', height: 160, padding: '72px 16px 0', border: '1px solid var(--kit-border)' }}>
      {TEXT}
      <FindBar
        query={query}
        onQueryChange={(next) => {
          setQuery(next)
          setCurrent(1)
        }}
        count={count}
        current={count ? Math.min(current, count) : null}
        onNext={() => step(1)}
        onPrevious={() => step(-1)}
        options={options}
        onOptionsChange={setOptions}
        replacement={replacement}
        onReplacementChange={setReplacement}
        onReplace={() => undefined}
        onReplaceAll={() => undefined}
        onClose={() => undefined}
        autoFocus={false}
      />
    </div>
  )
}
```

## Example: History, keys and focus for the caller

`history` (oldest first, kept by the caller) is recalled with Up and Down in the find field. `onKeyDown` sees the keys of both fields first; a key it prevents is not the bar’s. `handleRef` gives `focus()` (the query selected, for Mod+F again) and `focusReplace()`; `inputRef` the find field; `selectOnFocus` selects the query whenever the field takes the keyboard. Enter while an input method composes does not step. The bar keeps no text of its own: a `query` the caller sets (empty, as it opens) is what the field shows.

```tsx
import { useEffect, useRef, useState } from 'react'
import { Button, FindBar, type FindBarHandle } from '@kition/tessera/ui'

// The caller keeps the history and adds a key of its own (F3); a button focuses the bar's query.
export default function Demo() {
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<string[]>(['revenue', 'total'])
  const [said, setSaid] = useState('')
  const bar = useRef<FindBarHandle>(null)
  useEffect(() => bar.current?.focus(), [])
  const remember = () => query && setHistory((now) => [...now.filter((entry) => entry !== query), query])
  return (
    <div style={{ position: 'relative', height: 140, padding: '64px 16px 0', border: '1px solid var(--kit-border)' }}>
      <Button size="xs" onClick={() => bar.current?.focus()}>
        Find…
      </Button>{' '}
      {said}
      <FindBar
        handleRef={bar}
        query={query}
        onQueryChange={setQuery}
        history={history}
        selectOnFocus
        autoFocus={false}
        onKeyDown={(event, field) => {
          if (event.key === 'F3' && field === 'find') {
            event.preventDefault()
            setSaid(`F3: next "${query}"`)
          }
        }}
        onNext={() => {
          remember()
          setSaid(`Next "${query}"`)
        }}
        onPrevious={() => setSaid(`Previous "${query}"`)}
        onClose={() => setSaid('Closed')}
      />
    </div>
  )
}
```

## FindBar props

The find bar of KitCommon 1.0 (CM-S7): Enter goes to the next match, Shift+Enter to the previous, Escape closes.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `query` (required) | `string` |  | The text to find (`text`). |
| `onQueryChange` (required) | `(query: string) => void` |  |  |
| `count` | `number \| null` | `null` | How many matches there are; absent or null: nothing counted yet (no text, or counting). |
| `current` | `number \| null` | `null` | The match shown now, from 1; absent: none chosen. |
| `onNext` (required) | `() => void` |  | Enter, and the Next button. |
| `onPrevious` (required) | `() => void` |  | Shift+Enter, and the Previous button. |
| `options` | `FindOptions` | `{ matchCase: false, wholeWord: false }` |  |
| `onOptionsChange` | `(options: FindOptions) => void` |  | Match Case and Whole Word; absent: those buttons do not show. |
| `replacement` | `string` | `''` | The replacement (`replacement`); with `onReplace`, the bar has a Replace row. |
| `onReplacementChange` | `(replacement: string) => void` |  |  |
| `onReplace` | `() => void` |  | Replaces the match shown now (Enter in the Replace field). |
| `onReplaceAll` | `() => void` |  | Replaces every match (`all`). |
| `replaceOpen` | `boolean` |  | The Replace row shows, when the kit holds it (Mod+Alt+F opens the bar with it); otherwise the bar's toggle does. |
| `onReplaceOpenChange` | `(open: boolean) => void` |  |  |
| `onClose` (required) | `() => void` |  | Escape, and the close button. The kit gives the keyboard back to the document. |
| `autoFocus` | `boolean` | `true` | The find field takes the keyboard as the bar opens, its text selected. True by default. |
| `selectOnFocus` | `boolean` | `false` | The find field selects its text whenever it takes the keyboard. |
| `history` | `readonly string[]` |  | Earlier queries, oldest first (the caller keeps the list): Up in the find field recalls the one before, Down the one after, and Down past the newest gives back what was typed. |
| `onKeyDown` | `(event: ReactKeyboardEvent<HTMLInputElement>, field: 'find' \| 'replace') => void` |  | Keys in either field, before the bar's own: `preventDefault()` keeps the bar from handling the key. `field` says which field has it. |
| `inputRef` | `Ref<HTMLInputElement>` |  | The find field's element. |
| `handleRef` | `Ref<FindBarHandle>` |  | `focus()` and `focusReplace()` for the caller. |
| `labels` | `Partial<FindBarLabels>` |  |  |
| `testId` | `string` | `'find-bar'` | The bar's test id; its parts take `${testId}-input`, `-count`, `-previous`, `-next`, `-match-case`, `-whole-word`, `-toggle`, `-replace-input`, `-replace`, `-replace-all`, `-close`. |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [StatusBar](status-bar.md): The bottom bar: document facts on the left, zoom on the right.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

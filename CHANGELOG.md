# Changelog

Notable changes to Kition Tessera's npm package and Rust crates, which share one version. New
changes go under **Unreleased**; before 1.0 a minor version may change an API, and such a change
is listed under **Changed** with how to move.

## Unreleased

## 0.2.2026123015

### Changed

- The comment components, `layers.tsx` and their texts are those of 0.2.2026122817: a new comment has one text field,
  and what is typed in it stays when its place comes as another `newThread`. What 0.2.2026123007 added is gone:
  `CommentDrafts`, `CommentDraftsProps`, `CommentWrite` and `NewThread`; `newPlaces`, `cancelledNew` and `onDropNew` of
  `CommentsPanel`; `notSaved` of `CommentLabels`; the class `kui-comment-composer-error`. To move: leave the wrapper,
  these props, the label and the class out, and take `CommentAnchor` for `NewThread`. `onCancelNew` takes no argument:
  it cancels the `newThread` the host gave. The handlers that write a comment give nothing back.

## 0.2.2026123007

### Added

- The handlers that write a comment (`CommentComposer` `onSubmit`, `CommentThread` and `CommentsPanel`
  `onReply` and `onEdit`, `CommentsPanel` `onAdd`) may give back a promise (`CommentWrite`): the field
  keeps its text and shows itself busy until the comment is written, and sends it once. When the write
  is refused, the text stays in the field with the reason under it, to be sent again. A handler that
  gives back nothing works as before.
- What is typed in a comment field belongs to its discussion: another thread, edit or new comment opened
  meanwhile has a field of its own, and the first has its text, the write that goes on and its answer
  when the person comes back. `CommentsPanel` and `CommentMarker` keep it for the threads they show;
  `CommentDrafts` around an editor keeps it for both, also while neither is on the page. It is kept for
  the person (`me`) who typed it: another person has fields of their own. A suggested change typed in the
  panel shows with the reply wherever it is shown, and is sent with it. People are offered in the field the
  person writes in.
- `CommentsPanel` `newThread` takes a `draft` (`NewThread`): the key of one start of a comment, the same
  while its place is looked for. The text and the write of each start are kept by it, and `onAdd` gets it
  back with the anchor of the comment that was sent. Without `draft` the object is the start: give the
  same one for as long as the comment is written. Its field is the first of the new comments' fields.
- `CommentsPanel` `cancelledNew`: the new comment the person cancelled outside its field (Escape while the
  document waits for its place). Its field goes with its text.
- `CommentsPanel` `onCancelNew` gets the new comment that was cancelled (its anchor with its `draft`), one
  written before the `newThread` of now too, so a host ends the search for its place. A host that gives no
  `draft` hears of the `newThread` of now alone.
- `CommentsPanel` `onDropNew`: the new comment whose field went because nothing was typed in it, for a host
  that keeps something by its `draft`. A new comment ends once: one that was written or cancelled is not
  dropped as well. A panel that closes ends none: the next one inside the same `CommentDrafts` has the empty
  field again, or tells that it went.
- `CommentsPanel` `newPlaces`: the places found for new comments that are not `newThread` any more, by their
  `draft`. The field kept for a comment's text shows its place, and a change suggested in it is one of the
  text there.
- A suggested change in a new comment that gets another place is a change of the text at that place.
- A reply cancelled in the panel after its thread was deleted leaves a thread that still shows beside its
  marker with a new, empty field, whose text is kept as any other.
- An open edit nothing is typed in shows the comment's text as it is now, when it changes meanwhile.
- Text typed before stays in its field, to read and copy, while a person may not comment, edit or reply,
  and when the comment or the thread it is about was deleted.
- The kit icons and colors `mockup` and `music`: `KIT_ICONS`, `KIT_COLORS` and `icons/kit/` have the 16 kits.

### Changed

- The kit icon and colors `design` are those of Kition Design, a pink poster. The green screens that had the
  name are `mockup`: an app that shows them for Kition Mockup takes that name.

### Fixed

- The Escape that closes an input method's candidates leaves the thread, the popover and the dialog
  around the field open.

### Removed

- The kit icons and colors `layout` and `vector`.

## 0.2.2026122817

### Fixed

- `FindBar` takes the words as they are typed: the system no longer corrects, capitalizes or underlines
  them.

## 0.2.2026122801

### Added

- `Dialog` `previewsBehind`: the page behind is blocked and not dimmed, for a dialog whose effect
  shows on the canvas while it is open.
- `Table` `maxHeight`: past it the rows scroll in the table's own box and the header stays in view. The
  box takes the focus, so the arrow keys scroll it, and has the caption for its name.

### Changed

- `Table` has no `sticky`: it never kept the header in view, since the table's own box took the
  header along when the page scrolled. Give the table a `maxHeight`.
- The six chart colours (`--kui-chart-1` to `--kui-chart-6`, light and dark) are told apart by their
  neighbours, also with red-green colour blindness: orange and red were nearly one colour.

### Fixed

- `PreviewDialog` with a `preview` does not dim the page behind it: the preview on the canvas was a
  fifth darker than what OK gives.
- `LineChart` and `BarChart` leave room for their longest value label: "2,000,000" lost its first
  digits. Where the labels would take more than half of a narrow chart, they are written short (`2M`).
  Values that would read the same written short (0.001 and 0.002), and short labels that do not fit either, stay as
  the caller writes them, from the chart's edge on.
- A `Table`'s loading layer stays over the rows in view. It was among the rows and scrolled away.
- `PreviewDialog`: Preview off, OK and Cancel no longer wait for the preview being computed. `begin`
  and `update` take an `AbortSignal` that aborts at once; `end` still runs after the call in flight.
  A preview that began again after one that was told to stop stays on, and one turned off before it
  could begin does not begin.
- `PreviewDialog` ends the preview it began when the kit takes `preview` away. It called the `end` of
  a preview that was no longer there, and the effect stayed in the document. A preview that was turned off ends
  through its own calls too when the kit gives another before that end runs.
- `PreviewDialog`: Preview cannot be turned on while OK runs, and no preview the kit gives meanwhile begins. It was
  drawn over what the command wrote. A failed OK shows the preview again, as before.

## 0.2.2026122601

### Added

- `--kui-primary-strong`: the primary color as text or an icon on `--kit-primary-soft`, readable
  (4.5:1) for every kit's brand in both color schemes.

### Fixed

- Pressed buttons, the open half of a split button, the current navigation item, a mention, an
  avatar and a bound number field draw their text in `--kui-primary-strong`. In the brand color
  itself the text was under 4.5:1 on its tint for most kits (as low as 3.8:1).

## 0.2.7

### Fixed

- `PreviewDialog`: the line that says a preview is being updated has a place of its own in the button
  row. It was drawn under the fields, so the dialog, which is centred, grew and shrank with every
  update, and a press could land on the next field or on nothing. A failed update is still told
  under the fields.
- `NumberField`: an undo right after a run of arrow or wheel steps shows at once, and the next step goes
  on from it. For a second the box kept the last step's value and stepped from that. A step the kit
  refuses (`onChange` answers `false`) ends the run the same way.

## 0.2.6

### Added

- `NoticeCard`: a non-modal card in a corner of the window (bottom right by default; `placement`
  and `offset` move it clear of a tab strip or a status bar) with a title, a body, an optional
  icon, a primary and a secondary action (`busy` shows a spinner and holds clicks) and a close
  button. Escape closes it unless something else took the key first (`preventDefault`) or an
  input method is composing. A `complementary` landmark named by its title.

## 0.2.5

- Changes since 0.2.4.

## 0.2.4

### Fixed

- `CommentsPanel`: a selected thread that itself changes so the filter hides it (the person
  resolves it while the filter is Open, or reopens it under Resolved) stays selected and shown: the
  filter turns to All, as for a thread selected from outside. A filter or a search the person
  chooses still takes effect and deselects the thread it hides (0.2.3).

## 0.2.3

### Added

- `CommentThread` and `CommentsPanel` take `threadDetail(thread)`: the kit's content of a thread,
  drawn under its first comment's text and always shown, also in the panel's compact rows (a
  suggested change: the text it would replace and the new text). `threadActions` stays as it was,
  in the action row that shows only while the thread is selected, hovered or has the keyboard.
- `CommentsPanel`'s `onHover(thread | null)`: the thread whose row has the pointer, and `null` as
  it leaves or as the row goes (filtered out, deleted, the panel closed).
- `CommentsPanel`'s `focusReply`: the selected thread's reply field takes the keyboard.
- `CommentMarker`'s `hovered` (drawn as the pointer over it does, for its thread's row hovered in
  the panel) and `pending` (the place of a comment being written: dashed, nothing to press, no
  flag). A `range` mark now has three looks: at rest, hovered (a deeper tint) and selected (deeper
  still, and underlined); a pin and a cell are drawn hovered too.
- `CommentMarker`'s `clear` (rectangles the thread beside it keeps clear, besides a range's own
  `rects`), `passThrough` (a range's tint lets presses through to the text under it; the flag still
  opens the thread) and `keepFocus` (the thread opens and the keyboard stays in the document: a
  press on the marker does not take it, the thread does not take it, and the document taking it
  back does not close the thread). A range's flag shows `count` beside it, as a pin shows it, and
  `flag={false}` draws a range's tint alone (another marker at the same start has the flag).
- The thread beside a marker has `data-shown` once it is placed and its fade-in has ended: what a
  test waits for before it looks or takes a picture.
- A suggested change in the comment fields: `CommentComposer`'s `suggestion` (a second field
  holding the commented text, sent as `onSubmit`'s third argument when the person changed it; empty
  means delete the text), `CommentThread`'s and `CommentsPanel`'s `suggestions` (the reply fields
  and the new thread's field have it, holding the anchor's `quote`; the panel's `suggestions="new"`:
  the new thread's field only), passed as the last argument of `onReply` and `onAdd`. Off unless asked for. Its label is `labels.suggestion` ("Replace with").
- `PopoverContent`'s `onPlaced`: called once the popover is placed, before its fade-in.

### Fixed

- `CommentMarker`: a `range` thread opened beside the flag, over the rest of the commented line.
  It opens below the range's rectangles (above when there is no room below), a pin's and a cell's
  beside them.
- `CommentMarker`: a range's flag took presses only on its small triangle; a press elsewhere in
  its box went through to the document. The flag is pressed anywhere in a box around it that
  reaches no lower than the flag, so the commented line keeps its presses.

- `CommentsPanel`: with a thread selected, the Open and Resolved filters the person pressed snapped
  back to All. The switch to All is now only for a thread selected from outside (its marker
  pressed, `comment.goto`); a filter or a search the person chooses takes effect, and the selected
  thread it hides is deselected through `onSelect(null)`.
- `CommentsPanel`: a thread selected from outside that the search hid stayed hidden. The search is
  now cleared, as the filter turns to All.

### Changed

- `CommentsPanel`'s `onSelect` is `(thread: string | null) => void`: `null` asks the kit to
  deselect the thread a filter or a search the person chose hides. A handler typed
  `(thread: string) => void` takes `string | null` now (or ignores `null` to keep the selection).

## 0.2.2

### Added

- Comments record mentions. A name picked after `@` is kept as a `CommentMention`
  (`{ person, name, start, length }`, `start` and `length` in UTF-16 code units of the text) and
  moves with the text as it is edited; a mention whose own text is changed or deleted is dropped.
  `CommentsPanel` passes them last: `onAdd(anchor, body, mentions?)`,
  `onReply(thread, body, mentions?)` and `onEdit(thread, comment, body, mentions?)` (the same on
  `CommentThread` and `CommentComposer`'s `onSubmit`). They are passed only when there are any, or,
  for an edit, when the comment had `mentions` (`[]` when none are left), so a caller that takes
  the text alone works as before.
- `CommentData.mentions`: the comment's text is drawn with each mention marked
  (`span.kui-comment-mention`, named "Mention: Name"); an edit keeps them.
- `searchPeople` on `CommentsPanel`, `CommentThread` and `CommentComposer`: the names offered after
  `@` come from the host's search, asked once the typing pauses, with "Loading" and "No matches";
  the answer to a query typed over is dropped. It is used over `people` when both are given.

### Changed

- The panel's Mine filter reads a comment's `mentions` when it has them: a comment mentions the
  person when its `mentions` name `me`. The `@Name` text is read only for comments without
  `mentions`.

## 0.2.1

### Changed

- The npm package and the two crates are version 0.2.0: Kition's vocabulary unification is an
  incompatible change, so every Kition package moves from 0.1.x to 0.2.0 together.
- `ExportDialog` passes the selected format’s fields to `onExport(value)`. The destination can
  offer an editable file name, and size fields can offer named width and height presets.
- `ExportDialog`: a slider field takes `min`, `max` and `step` (0, 100 and 1 by default); its
  number field keeps a typed value within them, and a value outside them is not exported.
  `state` may be `{ status: 'stopped' }`, which says “Export stopped” and keeps the values.
- Comments: `CommentComposer` takes `people` and lists them after `@` (Enter or Tab writes
  `@Name `); the thread's reply field and the panel's new thread pass theirs. The panel's Mine
  filter also lists threads that mention the person, and its search reads the anchor's `label` and
  `quote`.
- `CommentsPanel` with more than 50 threads draws only the threads in view and a margin around
  them (measured once drawn, estimated until then), so 2,000 threads open, filter, search and
  select as a few do; the threads are a list (`role="list"`, with `aria-setsize` and
  `aria-posinset` while windowed). The selected thread and the one with the keyboard stay drawn,
  a selected thread scrolls into view though it was not drawn, and it takes the keyboard when the
  keyboard was in the list. Up, Down, Home and End move between threads that take the keyboard
  (`onActivate`). Filtering, search and sorting are worked out only when the threads, the filter,
  the search or the sort change. No prop changed.
- `ListBox`/`TreeView` and `Gallery` pointer drags call `pointerDrag.onDrop` before
  `pointerDrag.onEnd` (it was the other way round), so a kit that clears its drag state in `onEnd`
  still has it in `onDrop`. A kit that kept the ended drag for `onDrop` can read its live state
  there instead. Escape and other cancels still call only `onEnd`.

### Fixed

- `Tabs` with `renameDrag`: after a rename ended by dragging its field, the next rename of that
  tab ignored Enter in WebKit, which sends no blur to a removed field.
- `MenuItem`: its label is no box of its own (`.kui-menu-item-label` is `display: contents`), so in
  WebKit the `innerText` of a row without a shortcut or description no longer ends with a line break.
- Compact `Tabs` (`size`) without an action button: the open tab keeps its surface under the
  pointer; the hover tint, which outweighed the open tab's look, now applies to the other tabs only.

## 0.1.0

First public version.

- `@kition/tessera`: Tessera in one package, the one kits install. Its three parts are at
  subpaths:
  - `@kition/tessera/tokens`: the Kit Harness Protocol theme tokens, Tessera's component tokens,
    and the Paper and Graphite skins, as CSS variables and TypeScript.
  - `@kition/tessera/icons`: Tessera Icons as SVG path data, React components, canvas drawing and
    SVG markup, with search words and the kit app icons.
  - `@kition/tessera/ui`: React components for editors, from base controls and forms to ribbons,
    docks, colour controls, curves and timeline controls, styled only through the theme tokens,
    with English and Chinese strings.
- `kition-tessera-tokens` and `kition-tessera-icons`: the same tokens and icons as Rust crates,
  for engines that draw on the canvas.

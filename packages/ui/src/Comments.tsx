/** @jsxRuntime automatic */
/**
 * Comment threads in every kit (KitCommon 1.0, CM-C3 to CM-C11): the marker on the content
 * (`CommentMarker`), a thread with its comments, actions and reply field (`CommentThread`), the
 * field itself (`CommentComposer`), and the list of threads on the right (`CommentsPanel`). They
 * know no host and no engine: they take the threads (`CommentThreadData`, the model's thread with
 * its anchor) and the person (`me`), and call back; the kit runs the `comment.*` commands.
 *
 * Mentions and reactions appear only when the host gives the document's people (CM-C11), as a
 * list (`people`) or a search (`searchPeople`). A name picked after `@` is recorded with the person
 * and its place in the text (`CommentMention`), and passed with the text to `onAdd`, `onReply` and
 * `onEdit`; a comment's `mentions` are drawn marked.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ReactElement, type RefObject, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type FocusEvent as ReactFocusEvent, type ReactNode } from 'react'
import { CheckIcon, EllipsisIcon, ChevronDownIcon, ChevronUpIcon, MessageSquareIcon, MessageSquarePlusIcon, PencilIcon, RotateCcwIcon, TrashIcon } from '@kition/tessera/icons/react'
import { Segmented } from './BarControls'
import { Draft, DraftsProvider, sameMentions, useDraft, useDrafts, useNewComments, usePeopleDrafts, useReply, type NewComment } from './commentDrafts'
import { useStrings } from './context'
import { Avatar, Empty } from './data'
import { Select, Textarea, TextInput } from './forms'
import { SuggestionList } from './List'
import { Popover, PopoverAnchor, PopoverContent } from './overlays'
import { Button, ContextMenu, ICON_STROKE, IconButton, MenuButton, Panel } from './ui'

/** Where a thread is (CM-C3): the same structure in every kit and in the host. */
export type CommentAnchor = {
  /** The objects the thread is on. */
  ids?: readonly string[]
  /** The field of the object, when the anchor is inside one. */
  field?: string
  /** A range of text or cells in that field. */
  range?: { start: number; end: number }
  /** A point, in document units, relative to the object or the page. */
  point?: { x: number; y: number }
  /** The page, slide, sheet or artboard. */
  page?: string
  /** The anchored text, shown when the anchor is gone (CM-C4). */
  quote?: string
  /** A short name of the place ("B4", "Slide 3"). */
  label?: string
}

/**
 * Where a new comment goes, in the panel. `draft` is the key of this one start of a comment: a new
 * one for every New Comment, the same while its place is looked for or changes. The panel keeps the
 * text, the write and its answer by it, and gives it back to `onAdd`; it is no part of the anchor to store.
 */
export type NewThread = CommentAnchor & { draft?: string }

/** One comment of a thread. */
export type CommentData = {
  id: string
  /** The author's identity, as the host gives it (CM-C5). */
  author: string
  /** The author's display name. */
  name?: string
  body: string
  /** When it was written (ISO 8601). */
  created: string
  /** When its text was last changed (ISO 8601). */
  edited?: string
  /** The people its text mentions, and where; the text is drawn with each of them marked. */
  mentions?: readonly CommentMention[]
}

/**
 * A person mentioned in a comment's text, and where: `start` and `length` are in UTF-16 code units
 * of the text (JavaScript string indices) and cover the `@Name` written there.
 */
export type CommentMention = {
  /** The person's identity, as the host gives it (`CommentPerson.id`). */
  person: string
  /** The person's display name when the mention was written. */
  name: string
  start: number
  length: number
}

/** A thread (CM-C3): its anchor, whether it is resolved, and its comments, oldest first. */
export type CommentThreadData = {
  id: string
  anchor: CommentAnchor
  resolved: boolean
  comments: readonly CommentData[]
}

/** A person of the document, given by a host with several people (CM-C11). */
export type CommentPerson = { id: string; name: string }

export type CommentLabels = {
  title: string
  newComment: string
  placeholder: string
  replyPlaceholder: string
  send: string
  reply: string
  save: string
  cancel: string
  edit: string
  delete: string
  resolve: string
  reopen: string
  resolved: string
  edited: string
  /** `{count}` replies. */
  replies: string
  oneReply: string
  /** The thread's place was deleted (CM-C4). */
  orphaned: string
  filterOpen: string
  filterResolved: string
  filterAll: string
  filter: string
  previous: string
  next: string
  empty: string
  emptyOpen: string
  emptyResolved: string
  /** The thread's More button and menu. */
  more: string
  filterMine: string
  filterUnread: string
  sort: string
  sortPosition: string
  sortNewest: string
  search: string
  /** A filter or a search leaves nothing. */
  emptyMatch: string
  /** The list of people offered after `@`. */
  mention: string
  /** A mention's accessible name ("Mention: {name}"): `{name}`, the person's. */
  mentionOf: string
  /** The list of people while `searchPeople` looks. */
  peopleSearching: string
  /** `searchPeople` found nobody. */
  peopleNone: string
  /** The field of a suggested change: the text the commented text should become. */
  suggestion: string
  /** Under a field whose text could not be written, before the reason given. */
  notSaved: string
}

function useCommentLabels(given: Partial<CommentLabels> | undefined): CommentLabels {
  const t = useStrings()
  return {
    title: t('commentsTitle'),
    newComment: t('commentsNew'),
    placeholder: t('commentsPlaceholder'),
    replyPlaceholder: t('commentsReplyPlaceholder'),
    send: t('commentsSend'),
    reply: t('commentsReply'),
    save: t('commentsSave'),
    cancel: t('cancel'),
    edit: t('commentsEdit'),
    delete: t('commentsDelete'),
    resolve: t('commentsResolve'),
    reopen: t('commentsReopen'),
    resolved: t('commentsResolved'),
    edited: t('commentsEdited'),
    replies: t('commentsReplies'),
    oneReply: t('commentsOneReply'),
    orphaned: t('commentsOrphaned'),
    filterOpen: t('commentsFilterOpen'),
    filterResolved: t('commentsFilterResolved'),
    filterAll: t('commentsFilterAll'),
    filter: t('commentsFilter'),
    previous: t('commentsPrevious'),
    next: t('commentsNext'),
    empty: t('commentsEmpty'),
    emptyOpen: t('commentsEmptyOpen'),
    emptyResolved: t('commentsEmptyResolved'),
    more: t('commentsMore'),
    filterMine: t('commentsFilterMine'),
    filterUnread: t('commentsFilterUnread'),
    sort: t('commentsSort'),
    sortPosition: t('commentsSortPosition'),
    sortNewest: t('commentsSortNewest'),
    search: t('commentsSearch'),
    emptyMatch: t('commentsEmptyMatch'),
    mention: t('commentsMention'),
    mentionOf: `${t('commentsMention')}: {name}`,
    peopleSearching: t('loading'),
    peopleNone: t('noMatches'),
    suggestion: t('findBarReplaceWith'),
    notSaved: t('commentsNotSaved'),
    ...given,
  }
}

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))

/** When a comment was written, for people: the date and time in the page's locale. */
export function formatCommentTime(created: string): string {
  const date = new Date(created)
  if (Number.isNaN(date.getTime())) return created
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

const authorName = (comment: CommentData) => comment.name?.trim() || comment.author

/** What mentions `name` in a text: `@name`, not followed by a letter or digit. */
const mentionOf = (name: string) => new RegExp(`@${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu')

/** `@` at the start or after a space, then what is typed up to the caret: the query of a mention. */
const MENTION_QUERY = /(?:^|\s)@([^\s@]*)$/

/** How long the typing pauses before `searchPeople` is asked, ms. */
const SEARCH_DELAY = 200

/**
 * The mentions after the text from `from` to `to` was replaced by `inserted` units: those before it
 * stay, those after it move, and those whose own text it touched are dropped.
 */
function shiftMentions(mentions: readonly CommentMention[], from: number, to: number, inserted: number): CommentMention[] {
  const by = inserted - (to - from)
  const kept: CommentMention[] = []
  for (const mention of mentions) {
    if (mention.start + mention.length <= from) kept.push(mention)
    else if (mention.start >= to) kept.push(by ? { ...mention, start: mention.start + by } : mention)
  }
  return kept
}

/**
 * What an edit of the field replaced: `from` to `to` of the text before, by `inserted` units. Of the
 * two readings of an ambiguous edit (`ab` to `abb`), the one that ends at the caret.
 */
function editOf(before: string, after: string, caret: number | null): { from: number; to: number; inserted: number } {
  const most = Math.min(before.length, after.length)
  const same = (a: number, b: number) => before.charCodeAt(a) === after.charCodeAt(b)
  // The longest common start first, then the longest common end of what is left; and the other way round.
  let start = 0
  while (start < most && same(start, start)) start++
  let end = 0
  while (end < most - start && same(before.length - 1 - end, after.length - 1 - end)) end++
  if (caret !== null && after.length - end !== caret) {
    let otherEnd = 0
    while (otherEnd < most && same(before.length - 1 - otherEnd, after.length - 1 - otherEnd)) otherEnd++
    let otherStart = 0
    while (otherStart < most - otherEnd && same(otherStart, otherStart)) otherStart++
    if (after.length - otherEnd === caret) {
      start = otherStart
      end = otherEnd
    }
  }
  return { from: start, to: before.length - end, inserted: after.length - end - start }
}

/** A comment's text with its mentions marked; the rest stays plain text. Mentions out of the text or over another are left out. */
function commentText(body: string, mentions: readonly CommentMention[] | undefined, label: string): ReactNode {
  if (!mentions?.length) return body
  const parts: ReactNode[] = []
  let at = 0
  for (const mention of [...mentions].sort((a, b) => a.start - b.start)) {
    const end = mention.start + mention.length
    if (mention.start < at || mention.length <= 0 || end > body.length) continue
    if (mention.start > at) parts.push(body.slice(at, mention.start))
    parts.push(
      <span key={mention.start} className="kui-comment-mention" role="group" aria-label={fill(label, { name: mention.name })} data-person={mention.person}>
        {body.slice(mention.start, end)}
      </span>,
    )
    at = end
  }
  if (at < body.length) parts.push(body.slice(at))
  return parts
}

/* CommentMarker */

/** A rectangle in the coordinates of the box the kit draws markers in (already transformed by the kit). */
export type CommentRect = { x: number; y: number; width: number; height: number }

export type CommentMarkerProps = {
  /**
   * The anchor's kind (CM-C8): `pin` (a round pin with an initial, or a count) for points and
   * objects, `range` (a tint with a flag at its start) for text, `cell` (a corner triangle) for cells.
   */
  variant: 'pin' | 'range' | 'cell'
  /** The first author's display name: the pin's letter is its initial, and the marker's name says whose it is. */
  name?: string
  /** The pin's letter, over `name`'s initial. */
  initial?: string
  /**
   * Several threads at one place: the pin shows the count in place of the initial, a range's flag
   * beside the flag. One marker stands for them all (`renderThread` draws them).
   */
  count?: number
  resolved?: boolean
  /** Its thread is open or selected: drawn strongest (a range's tint deeper and underlined). */
  selected?: boolean
  /**
   * Its thread's row in the panel has the pointer (`CommentsPanel`'s `onHover`): drawn stronger
   * than at rest, as the marker is under the pointer.
   */
  hovered?: boolean
  /**
   * The place of a comment being written, before it has a thread: drawn dashed, with nothing to
   * press or open (no flag on a range); `onPress` and `renderThread` are not used. Its name is
   * "New Comment" unless `label` gives one.
   */
  pending?: boolean
  /** Its accessible name; by default "Comment by {name}", or "{count} comments". */
  label?: string
  /** Opens the thread (CM-C9). */
  onPress?: (event: ReactMouseEvent<HTMLElement>) => void
  /** A range's text: drawn tinted, with the flag at its start. Without it the flag alone shows (a kit that tints its own text). */
  children?: ReactNode
  /**
   * A range drawn over the kit's content: one tint per rectangle (a range over several lines), the
   * flag at the first one's start, each placed absolutely in the nearest positioned box (the kit's
   * overlay). Over `children`.
   */
  rects?: readonly CommentRect[]
  /**
   * The thread beside the marker: a press opens a popover anchored to it with what this draws
   * (`close` closes it), as well as calling `onPress`.
   */
  renderThread?: (close: () => void) => ReactNode
  /** Whether the thread's popover is open, when the kit holds it (with `onThreadOpenChange`). */
  threadOpen?: boolean
  onThreadOpenChange?: (open: boolean) => void
  /**
   * What the thread beside the marker must not cover, besides a range's own `rects`: rectangles in
   * the coordinates of `rects` (for a pin or a cell, of the box it is placed in). A range's thread
   * opens below them, or above them when there is no room below; a pin's or a cell's beside them.
   * Without it a range's thread opens below its `rects` (or its text), a pin's beside the pin.
   */
  clear?: readonly CommentRect[]
  /**
   * A range's tint lets presses through to the content under it (text the person edits there);
   * the flag still opens the thread.
   */
  passThrough?: boolean
  /**
   * A range's flag; `false` draws its tint alone, for a thread whose place starts where another's
   * does (that marker's flag has the `count` and opens them all).
   */
  flag?: boolean
  /**
   * Opening the thread leaves the keyboard where it is (the document's caret): a press on the
   * marker does not take it, the thread does not take it as it opens, and the keyboard going back
   * to the document does not close the thread. Escape and a press elsewhere close it.
   */
  keepFocus?: boolean
  /** A dot for a comment the person has not read: only when the host gives the document's people (CM-C11). */
  unread?: boolean
  /** Where the kit places it (a pin's `left`/`top`, a cell's corner). */
  style?: CSSProperties
  className?: string
  /**
   * Its test id; its parts take `${testId}-flag`, `-rect-${index}` and `-popover`. The popover has
   * `data-shown` once it is placed and its fade-in has ended: what a test waits for.
   */
  testId?: string
}

/** The box around `rects`, or null for none. */
function boxOf(rects: readonly CommentRect[]): CommentRect | null {
  if (!rects.length) return null
  const left = Math.min(...rects.map((rect) => rect.x))
  const top = Math.min(...rects.map((rect) => rect.y))
  const right = Math.max(...rects.map((rect) => rect.x + rect.width))
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** The element a Radix outside event is about: what was pressed or focused. */
const outsideTarget = (event: Event) => (event as CustomEvent<{ originalEvent?: Event }>).detail?.originalEvent?.target ?? event.target

/** The mark of a comment's anchor on the content (CM-C8): a pin, a range's tint and flag, or a cell's corner; with `renderThread`, the thread beside it. */
export function CommentMarker({ variant, name, initial, count, resolved = false, selected = false, hovered = false, pending = false, label: givenLabel, onPress, children, rects, renderThread, threadOpen, onThreadOpenChange, clear, passThrough = false, flag: flagged = true, keepFocus = false, unread = false, style, className, testId }: CommentMarkerProps) {
  const t = useStrings()
  const drafts = usePeopleDrafts()
  const [ownOpen, setOwnOpen] = useState(false)
  const open = threadOpen ?? ownOpen
  const setOpen = (next: boolean) => {
    if (threadOpen === undefined) setOwnOpen(next)
    onThreadOpenChange?.(next)
  }
  // The popover is shown once it is placed and its fade-in has ended (`data-shown`); `opening`
  // counts the openings, so a fade-in that ends after the popover closed shows nothing.
  const panel = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(false)
  const opening = useRef(0)
  useEffect(() => {
    opening.current += 1
    if (!open) setShown(false)
  }, [open])
  const placed = () => {
    const now = opening.current
    const show = () => {
      if (opening.current === now) setShown(true)
    }
    const fading = panel.current?.getAnimations?.() ?? []
    if (!fading.length) show()
    else void Promise.all(fading.map((animation) => animation.finished)).then(show, show)
  }
  const many = count !== undefined && count > 1
  const classes = className ? `kui-comment-marker ${className}` : 'kui-comment-marker'
  const part = (name: string) => (testId ? `${testId}-${name}` : undefined)
  if (pending) {
    // The place of a comment being written: marked, with nothing to press or open.
    const mark = { className: classes, 'data-variant': variant, 'data-pending': true, style, 'data-testid': testId }
    if (variant === 'range' && rects?.length) {
      return (
        <span {...mark} data-rects="true" aria-hidden="true">
          {rects.map((rect, index) => (
            <span key={index} className="kui-comment-tint kui-comment-rect" style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }} data-testid={part(`rect-${index}`)} />
          ))}
        </span>
      )
    }
    if (variant === 'range') return <span {...mark}>{children === undefined ? null : <span className="kui-comment-tint">{children}</span>}</span>
    return <span {...mark} role="img" aria-label={givenLabel ?? t('commentsNew')} />
  }
  const label = givenLabel ?? (many ? t('commentsMarkerCount', { count }) : t('commentsMarker', { name: name ?? '' }))
  const letter = (initial ?? name?.trim() ?? '').slice(0, 1).toUpperCase()
  const state = { 'data-variant': variant, 'data-resolved': resolved || undefined, 'data-selected': selected || undefined, 'data-hovered': hovered || undefined, 'data-unread': unread || undefined, 'data-pass-through': (variant === 'range' && passThrough) || undefined }
  // With `keepFocus` a press on the marker leaves the keyboard where it is.
  const keep = keepFocus ? (event: ReactMouseEvent<HTMLElement>) => event.preventDefault() : undefined
  const press = (event: ReactMouseEvent<HTMLElement>) => {
    event.stopPropagation()
    onPress?.(event)
    if (renderThread) setOpen(!open)
  }
  // A press on the tint opens the thread (it is not the anchor, so it does not toggle).
  const pressTint = (event: ReactMouseEvent<HTMLElement>) => {
    event.stopPropagation()
    onPress?.(event)
    if (renderThread && !open) setOpen(true)
  }
  // What the thread keeps clear: a range's rectangles and the kit's, else the marker itself.
  const keptClear = boxOf([...(variant === 'range' && rects ? rects : []), ...(clear ?? [])])
  const anchor = (node: ReactElement) => (renderThread && !keptClear ? <PopoverAnchor asChild>{node}</PopoverAnchor> : node)
  const clearBox = keptClear && renderThread ? (
    <PopoverAnchor asChild>
      <span className="kui-comment-clear" aria-hidden="true" style={{ left: keptClear.x, top: keptClear.y, width: keptClear.width, height: keptClear.height }} data-testid={part('clear')} />
    </PopoverAnchor>
  ) : null
  const flag = (place?: CSSProperties) => (
    <button type="button" className="kui-comment-flag" aria-label={label} aria-pressed={selected} aria-expanded={renderThread ? open : undefined} data-count={many || undefined} style={place} onMouseDown={keep} onClick={press} data-testid={part('flag')}>
      {many ? <span className="kui-comment-flag-count">{count}</span> : null}
    </button>
  )
  let drawn: ReactNode
  if (variant === 'range' && rects?.length) {
    const first = rects[0]
    drawn = (
      <span ref={root} className={classes} {...state} data-rects="true" style={style} data-testid={testId}>
        {rects.map((rect, index) => (
          <span key={index} className="kui-comment-tint kui-comment-rect" style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }} onMouseDown={keep} onClick={pressTint} data-testid={part(`rect-${index}`)} />
        ))}
        {flagged ? flag({ position: 'absolute', left: first.x, top: first.y - 10 }) : null}
        {clearBox}
      </span>
    )
  } else if (variant === 'range') {
    drawn = (
      <>
        {anchor(
          <span ref={root} className={classes} {...state} style={style} data-testid={testId}>
            {flagged ? flag() : null}
            {children === undefined ? null : (
              <span className="kui-comment-tint" onMouseDown={keep} onClick={pressTint}>
                {children}
              </span>
            )}
          </span>,
        )}
        {clearBox}
      </>
    )
  } else {
    drawn = (
      <>
        {anchor(
          <button ref={root as RefObject<HTMLButtonElement>} type="button" className={classes} {...state} aria-label={label} aria-pressed={selected} aria-expanded={renderThread ? open : undefined} style={style} onMouseDown={keep} onClick={press} data-testid={testId}>
            {variant === 'pin' ? <span className="kui-comment-pin-face">{many ? count : letter}</span> : null}
          </button>,
        )}
        {clearBox}
      </>
    )
  }
  if (!renderThread) return drawn
  // A range's thread goes below what it is about (above when there is no room), a pin's and a cell's beside it.
  const below = variant === 'range'
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {drawn}
      <PopoverContent
        ref={panel}
        className="kui-comment-popover"
        side={below ? 'bottom' : 'right'}
        align="start"
        sideOffset={6}
        keepFocus={keepFocus}
        onPlaced={placed}
        // A press on the marker is its own (it opens and closes the thread), not one outside.
        onInteractOutside={(event) => {
          const target = outsideTarget(event)
          if (target instanceof Node && root.current?.contains(target)) event.preventDefault()
        }}
        onFocusOutside={keepFocus ? (event) => event.preventDefault() : undefined}
        onClick={(event) => event.stopPropagation()}
        data-shown={(open && shown) || undefined}
        data-testid={part('popover')}
      >
        {open ? <DraftsProvider value={drafts}>{renderThread(() => setOpen(false))}</DraftsProvider> : null}
      </PopoverContent>
    </Popover>
  )
}

/* CommentComposer */

/**
 * What a handler that writes a comment gives back: nothing, or a promise that resolves once the
 * comment is written and rejects when it is refused. Until then the field keeps its text, shows
 * itself busy and sends nothing more; refused, the text stays, with the error's message under it.
 * A thread or a panel keeps both by discussion, also while the field is not shown (`CommentDrafts`).
 */
export type CommentWrite = void | Promise<unknown>

export type CommentComposerProps = {
  /**
   * Sends the text (trimmed, not empty); the field empties, with a promise once it resolves
   * (`CommentWrite`). `mentions` are the names picked after `@` that are still whole in the text,
   * at their places in the text sent; it is passed when there are any, or when `initialMentions`
   * was given (an edit: `[]` when none are left). `suggestion` is the suggested change's text,
   * passed when the person changed it (see `suggestion`).
   */
  onSubmit: (body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite
  /** Escape; not while a comment sent is being written. */
  onCancel?: () => void
  placeholder?: string
  /** The send button's label ("Send", "Save"). */
  submitLabel?: string
  /** A Cancel button beside it (a new thread, an edit). */
  cancelButton?: boolean
  /** The text at first (an edit). */
  initialValue?: string
  /** The mentions of `initialValue` (an edit): kept, and moved with the text, as the text is edited. */
  initialMentions?: readonly CommentMention[]
  autoFocus?: boolean
  disabled?: boolean
  /** Mentions beside the buttons, given `insert` (adds text to the field): only when the host gives the document's people (CM-C11). */
  mentions?: (insert: (text: string) => void) => ReactNode
  /**
   * The document's people (CM-C11): `@` typed at a word's start lists those whose name holds what
   * follows; Up, Down, Enter or Tab (or a click) writes `@Name ` in its place, Escape keeps the text.
   */
  people?: readonly CommentPerson[]
  /**
   * The document's people as a search (CM-C11), over `people`: asked for what follows `@` once the
   * typing pauses; the list says it is searching until the answer, and an answer to a query typed
   * over since is dropped.
   */
  searchPeople?: (query: string) => Promise<CommentPerson[]>
  /**
   * A second field, for the text the commented text should become (a suggested change), holding
   * this text at first (the commented text): `onSubmit` gets its text when the person changed it
   * (empty: delete the text). Absent: no second field.
   */
  suggestion?: string
  labels?: Partial<CommentLabels>
  /**
   * Its test id; the field takes `${testId}-input`, the list of people `${testId}-people`, the
   * suggested change's field `${testId}-suggestion`, why a comment was not saved `${testId}-error`.
   */
  testId?: string
}

/** A field for a comment: Enter breaks the line, Mod+Enter (Cmd or Ctrl) sends, as the Send button does; Escape cancels (CM-C9). */
export function CommentComposer({ initialValue = '', initialMentions, cancelButton = false, autoFocus = false, disabled = false, testId = 'comment-composer', ...props }: CommentComposerProps) {
  const [draft] = useState(() => new Draft(initialValue, initialMentions))
  return <CommentField {...props} draft={draft} initialMentions={initialMentions} cancelButton={cancelButton} autoFocus={autoFocus} disabled={disabled} testId={testId} />
}

type CommentFieldProps = Omit<CommentComposerProps, 'initialValue' | 'testId'> & {
  testId: string
  draft: Draft
  /** The person may not send it now: the text stays, to read and copy. */
  locked?: boolean
  /** The text sent is written. */
  onWritten?: () => void
}

/** `CommentComposer`'s field on a draft that outlives it. */
function CommentField({ draft, locked = false, onWritten, onSubmit, onCancel, placeholder, submitLabel, cancelButton = false, initialMentions, autoFocus = false, disabled = false, mentions, people, searchPeople, suggestion: offeredChange, labels: given, testId }: CommentFieldProps) {
  const labels = useCommentLabels(given)
  const { body, suggested, original, marked, busy, refused, caret: put } = useDraft(draft)
  // The commented text is known to every field of the draft once one of them gives it.
  useLayoutEffect(() => {
    if (offeredChange) draft.knows(offeredChange)
  }, [draft, offeredChange, suggested])
  // A change typed where one can be suggested is shown, and sent, wherever the draft is.
  const suggestion = offeredChange !== undefined || suggested !== null ? original || (offeredChange ?? '') : undefined
  const root = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  // Names are offered in the field the person writes in: another one that shows the draft has no caret.
  const caret = put?.field === field ? put.at : null
  const moveCaret = (at: number) => {
    if (caret !== at) draft.set({ caret: { field, at } })
  }
  // Escape closes the list until the caret moves; a chosen name puts the caret after it.
  const [dismissed, setDismissed] = useState<number | null>(null)
  if (dismissed !== null && !body) setDismissed(null)
  const placeCaret = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (placeCaret.current === null) return
    field.current?.setSelectionRange(placeCaret.current, placeCaret.current)
    placeCaret.current = null
  })
  const query = (searchPeople || people?.length) && !disabled && !busy && !locked && caret !== null ? MENTION_QUERY.exec(body.slice(0, caret))?.[1] : undefined
  const asking = query !== undefined && dismissed !== caret
  // A search: asked once the typing pauses; its answer counts only while its query is the one typed.
  const [answer, setAnswer] = useState<{ query: string; people: readonly CommentPerson[] } | null>(null)
  const search = useRef(searchPeople)
  search.current = searchPeople
  const searching = searchPeople !== undefined && asking
  useEffect(() => {
    if (!searching || query === undefined) return undefined
    let current = true
    const timer = setTimeout(() => {
      const settle = (found: readonly CommentPerson[]) => {
        if (current) setAnswer({ query, people: found })
      }
      // A search that fails, or throws, found nobody.
      try {
        search.current?.(query).then(settle, () => settle([]))
      } catch {
        settle([])
      }
    }, SEARCH_DELAY)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [searching, query])
  const answered = searchPeople !== undefined && answer !== null && answer.query === query
  const offered = !asking ? [] : searchPeople ? (answered ? answer.people : []) : people!.filter((person) => person.name.toLowerCase().includes(query.toLowerCase()))
  const mention = (id: string) => {
    const person = offered.find((each) => each.id === id)
    if (!person || query === undefined || caret === null || draft.now().body !== body || field.current?.selectionStart !== caret) return
    const start = caret - query.length - 1
    const text = `@${person.name} `
    const next = `${body.slice(0, start)}${text}${body.slice(caret)}`
    draft.set({
      body: next,
      marked: [...shiftMentions(marked, start, caret, text.length), { person: person.id, name: person.name, start, length: person.name.length + 1 }].sort((a, b) => a.start - b.start),
      caret: { field, at: start + text.length },
    })
    placeCaret.current = start + text.length
  }
  useEffect(() => {
    if (!autoFocus) return
    const element = field.current
    element?.focus()
    // An edit starts with the caret after the text.
    element?.setSelectionRange(element.value.length, element.value.length)
  }, [autoFocus])
  const send = () => {
    const text = body.trim()
    if (!text || disabled || busy || locked) return
    // The spaces trimmed from the start move the mentions with the text.
    const lead = body.length - body.trimStart().length
    const sent = marked.map((each) => ({ ...each, start: each.start - lead })).filter((each) => each.start >= 0 && each.length > 0 && each.start + each.length <= text.length)
    const named = sent.length || initialMentions !== undefined
    const write = () => (suggested !== null && suggested !== suggestion ? onSubmit(text, named ? sent : undefined, suggested) : named ? onSubmit(text, sent) : onSubmit(text))
    // The button that was pressed takes nothing meanwhile: the keyboard waits in the field, from before the
    // handler is called (what holds the keyboard then is what the host looks for once the comment is written).
    if (document.activeElement instanceof HTMLButtonElement && root.current?.contains(document.activeElement)) field.current?.focus()
    draft.send(write, onWritten)
  }
  /** The suggested change is `text` now: the commented text itself is none (a field that is there only for the change keeps it). */
  const change = (text: string) => draft.set({ suggested: text === suggestion && offeredChange !== undefined ? null : text, refused: null })
  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || event.defaultPrevented) return
    // Enter (with or without Shift) is the textarea's own new line; Mod+Enter sends.
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.altKey) {
      event.preventDefault()
      send()
    } else if (event.key === 'Escape' && (onCancel || busy)) {
      event.preventDefault()
      event.stopPropagation()
      if (!busy) onCancel?.()
    }
  }
  const name = placeholder ?? labels.placeholder
  return (
    <div ref={root} className="kui-comment-composer" data-testid={testId}>
      <Textarea ref={field} value={body} placeholder={name} aria-label={name} rows={1} autoSize={{ minRows: 1, maxRows: 8 }} disabled={disabled} readOnly={busy || locked} onChange={(event) => {
          const next = event.target.value
          const edit = marked.length ? editOf(body, next, event.target.selectionStart) : null
          draft.set({ body: next, refused: null, caret: { field, at: event.target.selectionStart }, ...(edit ? { marked: shiftMentions(marked, edit.from, edit.to, edit.inserted) } : {}) })
        }} onSelect={(event) => moveCaret(event.currentTarget.selectionStart)} onKeyDown={onKeyDown} data-testid={`${testId}-input`} />
      {suggestion !== undefined ? <Textarea className="kui-comment-suggestion" value={suggested ?? suggestion} placeholder={labels.suggestion} aria-label={labels.suggestion} rows={1} autoSize={{ minRows: 1, maxRows: 4 }} disabled={disabled} readOnly={busy || locked} onChange={(event) => change(event.target.value)} onKeyDown={onKeyDown} data-testid={`${testId}-suggestion`} /> : null}
      {offered.length || searching ? (
        <SuggestionList label={labels.mention} rows={offered.map((person) => ({ key: person.id, label: person.name }))} empty={answered ? labels.peopleNone : labels.peopleSearching} anchor={field} side="below" align="start" keysFrom={field} resetKey={query} wrap tabActivates maxHeight={200} onActivate={mention} onClose={() => setDismissed(caret)} testId={`${testId}-people`} />
      ) : null}
      {refused !== null ? (
        <div className="kui-comment-composer-error" role="alert" data-testid={`${testId}-error`}>
          {refused ? `${labels.notSaved} ${refused}` : labels.notSaved}
        </div>
      ) : null}
      <div className="kui-comment-composer-actions">
        {mentions?.((text) => {
          if (busy || locked) return
          draft.set({ body: draft.now().body + text, refused: null, caret: null })
          field.current?.focus()
        })}
        {cancelButton && onCancel ? (
          <Button size="xs" disabled={busy} onClick={onCancel} data-testid={`${testId}-cancel`}>
            {labels.cancel}
          </Button>
        ) : null}
        <Button size="xs" variant="primary" loading={busy} disabled={disabled || busy || locked || !body.trim()} onClick={send} data-testid={`${testId}-send`}>
          {submitLabel ?? labels.send}
        </Button>
      </div>
    </div>
  )
}

/** The text typed about a comment or a thread that was deleted meanwhile: to read and copy, until the person closes it. */
function LeftText({ draft, onClose, labels, testId }: { draft: Draft; onClose: () => void; labels?: Partial<CommentLabels>; testId: string }) {
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <CommentField draft={draft} locked cancelButton onSubmit={() => undefined} onCancel={onClose} labels={labels} testId={testId} />
    </div>
  )
}

/* CommentThread */

/** The subscription to nothing. */
const unwatched = () => () => undefined

export type CommentThreadProps = {
  thread: CommentThreadData
  /** The person's identity: their own comments can be edited and deleted. `null`: none are theirs. */
  me: string | null
  /** False: the thread is shown and nothing can be written (a viewer, a read-only file). */
  canComment?: boolean
  /** The panel's row: the first comment and the count of replies, no reply field. */
  compact?: boolean
  selected?: boolean
  /** A press on the thread (in the panel: select it and show its anchor). */
  onSelect?: () => void
  /**
   * A reply sent; `mentions` as `CommentComposer` passes them (only when there are any), and
   * `suggestion` with `suggestions`, when the person changed it. With a promise the field keeps
   * the text until it is written (`CommentWrite`).
   */
  onReply?: (body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite
  /**
   * A comment's text changed; `mentions` passed when there are any or the comment had `mentions`
   * (`[]`: none left). With a promise the edit stays open until it is written (`CommentWrite`).
   */
  onEdit?: (comment: string, body: string, mentions?: CommentMention[]) => CommentWrite
  /** Deletes one comment (the kit deletes the thread with its first comment, if it does so). */
  onDelete?: (comment: string) => void
  onResolve?: (resolved: boolean) => void
  /** Escape: the thread beside its marker closes. */
  onClose?: () => void
  /** The thread's place was deleted: its `quote` and `label` show with a note (CM-C4). */
  orphaned?: boolean
  /** Shows the anchor's `label` and `quote` above the comments (in the panel). */
  showAnchor?: boolean
  /** The reply field takes the keyboard as the thread opens. */
  autoFocus?: boolean
  /**
   * The reply field has a second field for a suggested change (`CommentComposer`'s `suggestion`),
   * holding the anchor's `quote` at first. Off by default.
   */
  suggestions?: boolean
  formatTime?: (created: string) => string
  /** The document's people (CM-C11): without them (or `searchPeople`) no mentions show, and without them no reactions. */
  people?: readonly CommentPerson[]
  /** The document's people as a search, over `people`, for the names offered after `@` in the reply and edit fields. */
  searchPeople?: (query: string) => Promise<CommentPerson[]>
  /** A comment's reactions, drawn under it while `people` is given. */
  renderReactions?: (comment: CommentData) => ReactNode
  /** Mentions beside the reply field while `people` is given: `insert` adds text at the caret's end. */
  renderMentions?: (insert: (text: string) => void) => ReactNode
  /** Whether the person may edit a comment; by default their own comments only. */
  canEdit?: (comment: CommentData, thread: CommentThreadData) => boolean
  /** Whether the person may delete a comment; by default their own comments only. */
  canDelete?: (comment: CommentData, thread: CommentThreadData) => boolean
  /**
   * The kit's own actions for the thread, in its action row after Resolve (icon buttons). The row
   * shows only while the thread is selected, hovered or has the keyboard: what must always show
   * goes in `threadDetail`.
   */
  threadActions?: (thread: CommentThreadData) => ReactNode
  /**
   * The kit's content of the thread, under its first comment's text, always shown (the panel's
   * compact row too), such as a suggested change: the text it would replace and the new text.
   * Nothing is drawn for `null`. A press in it selects the thread as a press on the text does; a
   * control in it stops its own presses.
   */
  threadDetail?: (thread: CommentThreadData) => ReactNode
  /** The kit's menu for the thread (`MenuItem`s): opened by a right-click on the thread and by its More button. */
  threadMenu?: (thread: CommentThreadData) => ReactNode
  /**
   * A double-click on the thread (with `comment`, on one of its comments), or Enter on the thread
   * while it has the keyboard (it then takes Tab): the kit's own action, such as editing the
   * annotation. Without it a double-click does nothing.
   */
  onActivate?: (thread: CommentThreadData, comment?: CommentData) => void
  labels?: Partial<CommentLabels>
  testId?: string
}

/** A thread (CM-C9): each comment's author, time and text, the replies, and a reply field; reply, edit and delete (own), resolve and reopen. */
export function CommentThread({ thread, me, canComment = true, compact = false, selected = false, onSelect, onReply, onEdit, onDelete, onResolve, onClose, orphaned = false, showAnchor = false, autoFocus = false, suggestions = false, formatTime = formatCommentTime, people, searchPeople, renderReactions, renderMentions, canEdit, canDelete, threadActions, threadDetail, threadMenu, onActivate, labels: given, testId = 'comment-thread' }: CommentThreadProps) {
  const labels = useCommentLabels(given)
  const drafts = useDrafts(usePeopleDrafts(), me)
  // The edit opened here takes the keyboard; one that was open already does not.
  const opened = useRef<Draft | null>(null)
  const canReply = canComment && onReply !== undefined && !thread.resolved
  // Made for a field that shows, not for every thread listed; one that has text shows without `canReply` too.
  const reply = useReply(drafts, compact ? null : thread.id, canReply)
  const hasReply = () => reply !== undefined && !reply.untouched
  const replyTyped = useSyncExternalStore(reply?.subscribe ?? unwatched, hasReply, hasReply)
  // An open edit nothing is typed in has the comment's text as it is now (undone, or changed elsewhere).
  useLayoutEffect(() => {
    for (const { id, body, mentions } of thread.comments) drafts.edit(thread.id, id)?.follow(body, mentions)
  }, [drafts, thread])
  const detail = threadDetail?.(thread)
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null)
  const menuItems = threadMenu?.(thread)
  const hasMenu = menuItems !== undefined && menuItems !== null && menuItems !== false
  const social = people !== undefined && people.length > 0
  // Names are offered after `@` from a search too.
  const naming = social || searchPeople !== undefined
  const shown = compact ? thread.comments.slice(0, 1) : thread.comments
  const replies = thread.comments.length - 1
  /** A double-click in a field selects a word; anywhere else in the thread it activates. */
  const inField = (target: EventTarget) => target instanceof Element && target.closest('textarea, input, button, [role="menu"]') !== null
  const onDoubleClick = onActivate
    ? (event: ReactMouseEvent<HTMLElement>) => {
        if (inField(event.target)) return
        const element = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-comment]') : null
        const comment = element ? thread.comments.find((each) => each.id === element.dataset.comment) : undefined
        onActivate(thread, comment)
      }
    : undefined
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (onActivate && event.key === 'Enter' && event.target === event.currentTarget && !event.nativeEvent.isComposing) {
      event.preventDefault()
      onActivate(thread)
      return
    }
    if (event.key === 'Escape' && onClose && !event.defaultPrevented && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      event.preventDefault()
      onClose()
    }
  }
  const anchor = thread.anchor
  return (
    <div
      className="kui-comment-thread"
      role="group"
      aria-label={anchor.label ? `${labels.title}: ${anchor.label}` : labels.title}
      data-thread={thread.id}
      data-resolved={thread.resolved || undefined}
      data-selected={selected || undefined}
      data-compact={compact || undefined}
      data-orphaned={orphaned || undefined}
      data-testid={testId}
      onClick={onSelect ? () => onSelect() : undefined}
      onKeyDown={onKeyDown}
      onDoubleClick={onDoubleClick}
      tabIndex={onActivate ? 0 : undefined}
      onContextMenu={
        hasMenu
          ? (event) => {
              // A field keeps its own menu (spelling, paste).
              if (event.target instanceof Element && event.target.closest('textarea, input')) return
              event.preventDefault()
              event.stopPropagation()
              setMenuAt({ x: event.clientX, y: event.clientY })
            }
          : undefined
      }
    >
      {hasMenu && menuAt ? (
        <span onClick={(event) => event.stopPropagation()} onContextMenu={(event) => event.stopPropagation()}>
          <ContextMenu at={menuAt} onClose={() => setMenuAt(null)} label={labels.more} testId={`${testId}-menu`}>
            {menuItems}
          </ContextMenu>
        </span>
      ) : null}
      {showAnchor || orphaned ? (
        anchor.label || anchor.quote || orphaned ? (
          <div className="kui-comment-anchor" data-testid={`${testId}-anchor`}>
            {anchor.label ? <span className="kui-comment-anchor-label">{anchor.label}</span> : null}
            {anchor.quote ? <q className="kui-comment-quote">{anchor.quote}</q> : null}
            {orphaned ? (
              <span className="kui-comment-orphaned" data-testid={`${testId}-orphaned`}>
                {labels.orphaned}
              </span>
            ) : null}
          </div>
        ) : null
      ) : null}
      {shown.map((comment, index) => {
        const own = me !== null && comment.author === me
        const editable = canComment && (canEdit ? canEdit(comment, thread) : own)
        const deletable = canComment && (canDelete ? canDelete(comment, thread) : own)
        const name = authorName(comment)
        const edit = drafts.edit(thread.id, comment.id)
        return (
          <div key={comment.id} className="kui-comment" data-comment={comment.id} data-author={comment.author} data-testid={`${testId}-comment`}>
            <div className="kui-comment-byline">
              <Avatar name={name} size={24} />
              <span className="kui-comment-author">{name}</span>
              <time className="kui-comment-time" dateTime={comment.created}>
                {formatTime(comment.created)}
              </time>
              {comment.edited ? <span className="kui-comment-edited">{labels.edited}</span> : null}
              <span className="kui-comment-tools">
                {index === 0 && canComment && onResolve ? (
                  <IconButton
                    icon={thread.resolved ? RotateCcwIcon : CheckIcon}
                    label={thread.resolved ? labels.reopen : labels.resolve}
                    size="2xs"
                    onClick={(event) => {
                      event.stopPropagation()
                      onResolve(!thread.resolved)
                    }}
                    data-testid={`${testId}-resolve`}
                  />
                ) : null}
                {index === 0 && threadActions ? (
                  <span className="kui-comment-thread-actions" onClick={(event) => event.stopPropagation()}>
                    {threadActions(thread)}
                  </span>
                ) : null}
                {editable && onEdit && !compact ? (
                  <IconButton
                    icon={PencilIcon}
                    label={labels.edit}
                    size="2xs"
                    onClick={(event) => {
                      event.stopPropagation()
                      opened.current = drafts.openEdit(thread.id, comment)
                    }}
                    data-testid={`${testId}-edit`}
                  />
                ) : null}
                {deletable && onDelete ? (
                  <IconButton
                    icon={TrashIcon}
                    label={labels.delete}
                    size="2xs"
                    onClick={(event) => {
                      event.stopPropagation()
                      onDelete(comment.id)
                    }}
                    data-testid={`${testId}-delete`}
                  />
                ) : null}
                {index === 0 && hasMenu ? (
                  <span onClick={(event) => event.stopPropagation()}>
                    <MenuButton align="end" placement="auto" label={labels.more} menuTestId={`${testId}-more-menu`} trigger={({ open, toggle }) => <IconButton icon={EllipsisIcon} label={labels.more} size="2xs" aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid={`${testId}-more`} />}>
                      {menuItems}
                    </MenuButton>
                  </span>
                ) : null}
              </span>
            </div>
            {edit ? (
              <div onClick={(event) => event.stopPropagation()}>
                <CommentField
                  key={edit.id}
                  draft={edit}
                  locked={!editable || !onEdit}
                  initialMentions={comment.mentions}
                  autoFocus={opened.current === edit}
                  cancelButton
                  submitLabel={labels.save}
                  labels={given}
                  onCancel={() => drafts.close(edit)}
                  onSubmit={(body, mentions) => {
                    if (body === comment.body && sameMentions(mentions, comment.mentions)) return
                    return mentions ? onEdit?.(comment.id, body, mentions) : onEdit?.(comment.id, body)
                  }}
                  onWritten={() => drafts.close(edit)}
                  people={social ? people : undefined}
                  searchPeople={searchPeople}
                  testId={`${testId}-editor`}
                />
              </div>
            ) : (
              <div className="kui-comment-body" data-testid={`${testId}-body`}>
                {commentText(comment.body, comment.mentions, labels.mentionOf)}
              </div>
            )}
            {index === 0 && detail !== undefined && detail !== null && detail !== false ? (
              <div className="kui-comment-detail" data-testid={`${testId}-detail`}>
                {detail}
              </div>
            ) : null}
            {social && renderReactions ? <div className="kui-comment-reactions">{renderReactions(comment)}</div> : null}
          </div>
        )
      })}
      {compact ? null : drafts.editsLeft(thread).map((draft) => <LeftText key={draft.id} draft={draft} onClose={() => drafts.close(draft)} labels={given} testId={`${testId}-left`} />)}
      {compact && replies > 0 ? (
        <div className="kui-comment-replies" data-testid={`${testId}-replies`}>
          {replies === 1 ? labels.oneReply : fill(labels.replies, { count: replies })}
        </div>
      ) : null}
      {thread.resolved && !compact ? <div className="kui-comment-status">{labels.resolved}</div> : null}
      {reply && (canReply || replyTyped) ? (
        <div onClick={(event) => event.stopPropagation()}>
          <CommentField
            key={reply.id}
            draft={reply}
            locked={!canReply}
            placeholder={labels.replyPlaceholder}
            autoFocus={autoFocus}
            labels={given}
            onSubmit={(body, mentions, suggestion) => (suggestion !== undefined ? onReply?.(body, mentions, suggestion) : mentions ? onReply?.(body, mentions) : onReply?.(body))}
            onCancel={onClose}
            suggestion={suggestions ? (anchor.quote ?? '') : undefined}
            mentions={naming ? renderMentions : undefined}
            people={social ? people : undefined}
            searchPeople={searchPeople}
            testId={`${testId}-reply`}
          />
        </div>
      ) : null}
    </div>
  )
}

/* CommentsPanel */

const DEFAULT_FILTERS: readonly CommentFilter[] = ['open', 'resolved', 'all']

function filterLabel(labels: CommentLabels, filter: CommentFilter): string {
  return { open: labels.filterOpen, resolved: labels.filterResolved, all: labels.filterAll, mine: labels.filterMine, unread: labels.filterUnread }[filter]
}

/** Which threads the panel lists. */
export type CommentFilter = 'open' | 'resolved' | 'all' | 'mine' | 'unread'

/** How the panel orders threads: as given (their place in the document), or by their newest comment, newest first. */
export type CommentSort = 'position' | 'newest'

export type CommentsPanelProps = {
  threads: readonly CommentThreadData[]
  me: string | null
  canComment?: boolean
  /** The filter, when the kit holds it (with `onFilterChange`); `defaultFilter` at first otherwise. */
  filter?: CommentFilter
  onFilterChange?: (filter: CommentFilter) => void
  /**
   * The selected thread: drawn whole, with its reply field, and scrolled into view (drawn first in a
   * long list); it takes the keyboard when the keyboard was in the list. A thread selected from
   * outside the panel (its marker pressed, `comment.goto`) that the filter or the search hides is
   * shown: the filter turns to All (`onFilterChange` hears it) and the search is cleared. So is the
   * selected thread that itself changes so the filter hides it (resolved under Open), and it stays selected.
   */
  selected?: string | null
  /**
   * A thread pressed, or Previous and Next: the kit selects it and shows its anchor
   * (`comment.goto`); a press on the selected thread calls it again (back to its place). `null`: a filter or a search the person chose hides the selected thread, and
   * the kit deselects it (the filter the person pressed stays).
   */
  onSelect?: (thread: string | null) => void
  /** The pointer moved onto a thread's row (its id), or off it (`null`): the kit marks the thread's place while it is hovered. */
  onHover?: (thread: string | null) => void
  /** The selected thread's reply field takes the keyboard (New Comment on a place that has a thread opens it for a reply). */
  focusReply?: boolean
  /** New Comment (the empty panel's button and the header's): the kit starts a thread on the selection (`comment.add`). */
  onNew?: () => void
  /**
   * Where a new thread goes: its field shows first, with the anchor's label. Its `draft` tells which
   * start of a comment it is: another one has a field of its own, and this one keeps its text below
   * it. Without `draft` the object itself tells it: the same object for as long as it is one start.
   */
  newThread?: NewThread | null
  /**
   * The places of new comments that are not `newThread` any more, where the kit found one meanwhile, each
   * told by its `draft`: the field kept for its text shows that place, and a suggested change in it is one
   * of the text there. Give the same array until a place changes.
   */
  newPlaces?: readonly NewThread[]
  /**
   * The new comment the person cancelled somewhere else than in its field, such as with Escape while
   * the document waits for the press that gives its place: told as `newThread` tells it (its `draft`),
   * its field goes with the text. A comment that only stops being `newThread` keeps its text, and
   * so does one that was sent when the person cancelled: do not give that one here.
   */
  cancelledNew?: NewThread | null
  /**
   * A new thread's first comment sent; `mentions` (the names picked after `@`, at their places in
   * `body`) only when there are any; `suggestion` with `suggestions`, when the person changed it.
   * With a promise the field keeps the text until it is written (`CommentWrite`): the kit takes
   * `newThread` away once it is, when it is still the one with the `draft` of `anchor`. `anchor` is
   * the `newThread` of the comment sent, which need not be the one now: the comment goes there.
   */
  onAdd?: (anchor: NewThread, body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite
  /**
   * The person cancelled a new comment in its field, which is gone with its text: `cancelled` is that
   * comment, by its `draft` as in `onAdd`. It need not be the `newThread` of now: the kit takes that away
   * only when it is the one, and ends what it still does for the other (a place it looks for). A host
   * that gives no `draft` hears of the `newThread` of now alone.
   */
  onCancelNew?: (cancelled: NewThread) => void
  /**
   * The field of a new comment went because nothing was typed in it: another one is `newThread` now, or none
   * is. A host that keeps something by `draft` lets it go; given as `newThread` again, the comment goes on. A panel that closes ends no comment: the next one, inside
   * the same `CommentDrafts`, has the field again, or tells that it went when `newThread` is another by then.
   * A new comment ends once: this does not follow for one that was written or cancelled.
   */
  onDropNew?: (dropped: NewThread) => void
  /** A reply sent; `mentions` only when there are any; `suggestion` and the promise as `onAdd`'s. */
  onReply?: (thread: string, body: string, mentions?: CommentMention[], suggestion?: string) => CommentWrite
  /**
   * The new thread's field and the reply fields have a second field for a suggested change: the
   * text the anchor's `quote` should become, holding the quote at first (`CommentComposer`'s
   * `suggestion`); `'new'`: the new thread's field only. Off by default.
   */
  suggestions?: boolean | 'new'
  /**
   * A comment's text changed; `mentions` passed when there are any or the comment had `mentions`
   * (`[]`: none left). With a promise the edit stays open until it is written (`CommentWrite`).
   */
  onEdit?: (thread: string, comment: string, body: string, mentions?: CommentMention[]) => CommentWrite
  onDelete?: (thread: string, comment: string) => void
  onResolve?: (thread: string, resolved: boolean) => void
  /** Whether a thread's place is gone (CM-C4): it stays listed with its quote and label. */
  isOrphaned?: (thread: CommentThreadData) => boolean
  formatTime?: (created: string) => string
  /** The document's people (CM-C11): offered after `@` in the fields, and the reactions shown. */
  people?: readonly CommentPerson[]
  /**
   * The document's people as a search (CM-C11), for the names offered after `@`: asked once the
   * typing pauses, with "Loading" until it answers and "No matches" for none. Over `people`
   * when both are given.
   */
  searchPeople?: (query: string) => Promise<CommentPerson[]>
  renderReactions?: (thread: CommentThreadData, comment: CommentData) => ReactNode
  renderMentions?: (insert: (text: string) => void) => ReactNode
  labels?: Partial<CommentLabels>
  /** The filter at first while the panel holds it (`filter` absent): `all` by default, so a file whose threads are all resolved does not look empty. */
  defaultFilter?: CommentFilter
  canEdit?: (comment: CommentData, thread: CommentThreadData) => boolean
  canDelete?: (comment: CommentData, thread: CommentThreadData) => boolean
  threadActions?: (thread: CommentThreadData) => ReactNode
  /** The kit's content of a thread, under its first comment's text, always shown (`CommentThread`'s `threadDetail`). */
  threadDetail?: (thread: CommentThreadData) => ReactNode
  threadMenu?: (thread: CommentThreadData) => ReactNode
  /**
   * A double-click (or Enter) on a thread row or one of its comments; a double-click does nothing
   * without it. With it the rows take the keyboard: Up, Down, Home and End move between them.
   */
  onActivate?: (thread: CommentThreadData, comment?: CommentData) => void
  /**
   * The filter buttons, in order; `['open', 'resolved', 'all']` by default. `mine` lists the
   * threads `me` wrote in or that mention them (a comment's `mentions` naming `me`; for a comment
   * without `mentions`, `@Name` in its text, their name in `people`), `unread` those in `unreadIds`.
   */
  filters?: readonly CommentFilter[]
  /** The ids of the threads with something the person has not read (for the `unread` filter). */
  unreadIds?: ReadonlySet<string> | readonly string[]
  /**
   * Shows a sort choice (in the document's order, as `threads` comes, or newest first), starting
   * at this value. The panel holds it unless `onSortChange` is given. Absent: no sort choice.
   */
  sort?: CommentSort
  onSortChange?: (sort: CommentSort) => void
  /** A search field over the comments' text, their authors' names, and the anchor's `label` and `quote` (a frame's name). */
  searchable?: boolean
  /** Its width, px or any CSS width; 320 by default. */
  width?: number | string
  testId?: string
}

/** More threads than this: the panel draws only those in view, and a margin around them. */
const WINDOW_FROM = 50
/** How far beyond the view, above and below, a windowed list draws threads, px. */
const OVERSCAN = 600
/** The room between two threads (`.kui-comments-list`'s gap), px. */
const THREAD_GAP = 10
/** The view's height before the panel is laid out, px. */
const VIEW_AT_FIRST = 600

/** What the panel reads from a thread, once per thread object (a changed thread is a new object). */
type ThreadFacts = { text: string; newest: number }
const threadFacts = new WeakMap<CommentThreadData, ThreadFacts>()
function factsOf(thread: CommentThreadData): ThreadFacts {
  let facts = threadFacts.get(thread)
  if (!facts) {
    facts = {
      text: [thread.anchor.label, thread.anchor.quote, ...thread.comments.map((comment) => `${comment.body} ${authorName(comment)}`)].join(' ').toLowerCase(),
      newest: Math.max(...thread.comments.map((comment) => Date.parse(comment.created) || 0), 0),
    }
    threadFacts.set(thread, facts)
  }
  return facts
}

/** What the filters read besides the thread: the person, the name that mentions them, the unread threads. */
type FilterContext = { me: string | null; mention: RegExp | null; unread: ReadonlySet<string> }

/** Whether `filter` lists the thread. */
function passesFilter(thread: CommentThreadData, filter: CommentFilter, { me, mention, unread }: FilterContext): boolean {
  switch (filter) {
    case 'open':
      return !thread.resolved
    case 'resolved':
      return thread.resolved
    case 'mine':
      return me !== null && thread.comments.some((comment) => comment.author === me || (comment.mentions ? comment.mentions.some((each) => each.person === me) : mention !== null && mention.test(comment.body)))
    case 'unread':
      return unread.has(thread.id)
    default:
      return true
  }
}

/** The words of a search (lower case, trimmed). */
const searchWords = (query: string) => query.split(/\s+/).filter(Boolean)

/** Whether the thread holds every word of the search. */
const matchesSearch = (thread: CommentThreadData, words: readonly string[]) => !words.length || words.every((word) => factsOf(thread).text.includes(word))

/** A thread card's height before it is drawn, px: its parts as styles.css lays them out, its text at about 7 px a character. */
function estimateHeight(thread: CommentThreadData, open: boolean, width: number, replyField: boolean): number {
  const perLine = Math.max(12, Math.floor(((width || 320) - 84) / 7))
  const parts: number[] = []
  if (thread.anchor.label || thread.anchor.quote) parts.push((thread.anchor.quote?.length ?? 0) > perLine ? 38 : 20)
  for (const comment of open ? thread.comments : thread.comments.slice(0, 1)) {
    const lines = comment.body.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / perLine)), 0)
    parts.push(28 + lines * 20)
  }
  if (!open && thread.comments.length > 1) parts.push(18)
  if (open && thread.resolved) parts.push(18)
  if (open && replyField && !thread.resolved) parts.push(66)
  return 26 + parts.reduce((sum, part) => sum + part, 0) + THREAD_GAP * Math.max(0, parts.length - 1)
}

/** The first thread whose bottom is below `y` (`offsets[i]` is thread i's top; a gap follows each). */
function firstEndingBelow(offsets: Float64Array, y: number): number {
  let low = 0
  let high = offsets.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (offsets[middle + 1] - THREAD_GAP > y) high = middle
    else low = middle + 1
  }
  return low
}

/** The first thread whose top is at or below `y`. */
function firstStartingBelow(offsets: Float64Array, y: number): number {
  let low = 0
  let high = offsets.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (offsets[middle] >= y) high = middle
    else low = middle + 1
  }
  return low
}

const TABBABLE = 'button, [href], input, select, textarea, [tabindex]'
/** What takes Tab in a row, in order: the thread itself (with `onActivate`), then its controls. */
const tabbablesIn = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>(TABBABLE)].filter((element) => element.tabIndex >= 0 && !(element as HTMLButtonElement).disabled && !element.closest('[aria-hidden="true"], [inert]'))

/** Where the keyboard goes in a row: the thread, its first control, or its last. */
type FocusPlace = 'row' | 'first' | 'last'
function focusInRow(row: HTMLElement, place: FocusPlace): boolean {
  const thread = row.querySelector<HTMLElement>('[data-thread]')
  const tabbables = tabbablesIn(row)
  const target = place === 'row' ? (thread && thread.tabIndex >= 0 ? thread : tabbables[0]) : place === 'first' ? tabbables[0] : tabbables[tabbables.length - 1]
  target?.focus()
  return target !== undefined
}

/** `newPlaces` when there is none. */
const NO_PLACES: readonly NewThread[] = []

/**
 * The list of threads, on the right (CM-C10): "Comments" and the count, a filter, Previous and Next, the threads, and an empty state.
 * More than 50 threads: only those in view and a margin are drawn (the selected thread and the one with
 * the keyboard stay drawn, and Tab goes on to threads not drawn yet), so 2,000 threads open, filter and scroll as a few do.
 */
export function CommentsPanel({ threads, me, canComment = true, filter: heldFilter, onFilterChange, selected = null, onSelect, onNew, newThread = null, newPlaces = NO_PLACES, cancelledNew = null, onAdd, onCancelNew, onDropNew, onReply, suggestions = false, onEdit, onDelete, onResolve, isOrphaned, formatTime, people, searchPeople, renderReactions, renderMentions, defaultFilter = 'all', canEdit, canDelete, threadActions, threadDetail, threadMenu, onActivate, onHover, focusReply = false, filters = DEFAULT_FILTERS, unreadIds, sort: givenSort, onSortChange, searchable = false, labels: given, width = 320, testId = 'comments-panel' }: CommentsPanelProps) {
  const labels = useCommentLabels(given)
  const everyone = usePeopleDrafts()
  const drafts = useDrafts(everyone, me)
  const [ownSort, setOwnSort] = useState<CommentSort>(givenSort ?? 'position')
  const sort = onSortChange ? (givenSort ?? 'position') : ownSort
  const setSort = (next: CommentSort) => {
    if (!onSortChange) setOwnSort(next)
    onSortChange?.(next)
  }
  const [search, setSearch] = useState('')
  const unread = useMemo(() => new Set(unreadIds ?? []), [unreadIds])
  const [ownFilter, setOwnFilter] = useState<CommentFilter>(defaultFilter)
  const filter = heldFilter ?? ownFilter
  const setFilter = (next: CommentFilter) => {
    if (heldFilter === undefined) setOwnFilter(next)
    onFilterChange?.(next)
  }
  const myName = people?.find((person) => person.id === me)?.name
  const query = searchable ? search.trim().toLowerCase() : ''
  const context = useMemo<FilterContext>(() => ({ me, mention: myName !== undefined ? mentionOf(myName) : null, unread }), [me, myName, unread])
  // The threads listed: worked out again only when the threads, the filter, the search or the sort change.
  const listed = useMemo(() => {
    const words = searchWords(query)
    const filtered = threads.filter((thread) => passesFilter(thread, filter, context) && matchesSearch(thread, words))
    return sort === 'newest' ? [...filtered].sort((a, b) => factsOf(b).newest - factsOf(a).newest) : filtered
  }, [threads, filter, context, query, sort])
  const indexOf = useMemo(() => new Map(listed.map((thread, index) => [thread.id, index])), [listed])
  const body = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)

  // A thread selected from outside (its marker pressed, `comment.goto`) that the filter or the
  // search hides is shown: the filter turns to All and the search is cleared. Only a change of the
  // selection does this (also once its thread arrives in `threads`); a filter or a search the
  // person chose takes effect, and the selected thread it hides is deselected.
  const toReveal = useRef<string | null>(null)
  const lastSelected = useRef<string | null>(null)
  // Counts the reveals, so the selected thread scrolls into view once it is listed.
  const [revealed, setRevealed] = useState(0)
  if (lastSelected.current !== selected) {
    lastSelected.current = selected
    toReveal.current = selected
  }
  // So is the selected thread that itself changed so that the list would hide it (resolved under
  // Open, reopened under Resolved, read under Unread) while the filter and the search stayed as the
  // person left them; it stays selected. `shownAs` names the selected thread, filter and search
  // while the thread was listed.
  const shownAs = useRef<string | null>(null)
  useEffect(() => {
    const thread = selected === null ? undefined : threads.find((each) => each.id === selected)
    if (!thread) return
    const hiddenByFilter = !passesFilter(thread, filter, context)
    const hiddenBySearch = !matchesSearch(thread, searchWords(query))
    const as = `${selected}\n${filter}\n${query}`
    const changed = shownAs.current === as
    shownAs.current = hiddenByFilter || hiddenBySearch ? null : as
    if (toReveal.current !== selected && !changed) return
    toReveal.current = null
    if (hiddenByFilter) setFilter('all')
    if (hiddenBySearch) setSearch('')
    if (hiddenByFilter || hiddenBySearch) setRevealed((count) => count + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, threads, filter, context, query])
  /** The person chose what the list shows: the selected thread it hides is deselected. */
  const chosen = (shows: (thread: CommentThreadData) => boolean) => {
    toReveal.current = null
    const thread = selected === null ? undefined : threads.find((each) => each.id === selected)
    if (thread && !shows(thread)) onSelect?.(null)
  }
  const pressFilter = (next: CommentFilter) => {
    chosen((thread) => passesFilter(thread, next, context) && matchesSearch(thread, searchWords(query)))
    setFilter(next)
  }
  const typeSearch = (text: string) => {
    chosen((thread) => passesFilter(thread, filter, context) && matchesSearch(thread, searchWords(text.trim().toLowerCase())))
    setSearch(text)
  }
  const at = selected === null ? -1 : (indexOf.get(selected) ?? -1)

  // A long list is windowed: the threads in view are drawn, with room kept for the others above and
  // below. A thread's height is measured once it is drawn, and estimated until then.
  const windowed = listed.length > WINDOW_FROM
  const [view, setView] = useState({ top: 0, height: 0, width: 0 })
  const readView = useCallback(() => {
    const scroller = body.current
    const element = list.current
    if (!scroller || !element) return
    const next = { top: scroller.scrollTop - element.offsetTop, height: scroller.clientHeight, width: scroller.clientWidth }
    setView((was) => (was.top === next.top && was.height === next.height && was.width === next.width ? was : next))
  }, [])
  useLayoutEffect(() => {
    const scroller = body.current
    if (!windowed || !scroller) return undefined
    readView()
    scroller.addEventListener('scroll', readView, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(readView)
    observer?.observe(scroller)
    return () => {
      scroller.removeEventListener('scroll', readView)
      observer?.disconnect()
    }
  }, [windowed, readView])
  // Measured heights, per thread object and form (compact or whole); a new width measures again.
  const heights = useRef({ width: 0, of: new WeakMap<CommentThreadData, { compact?: number; open?: number }>() })
  if (heights.current.width !== view.width) heights.current = { width: view.width, of: new WeakMap() }
  const [, setMeasured] = useState(0)
  const replyField = canComment && onReply !== undefined
  const heightOf = (thread: CommentThreadData, open: boolean) => heights.current.of.get(thread)?.[open ? 'open' : 'compact'] ?? estimateHeight(thread, open, view.width, replyField)
  let offsets: Float64Array | null = null
  if (windowed) {
    offsets = new Float64Array(listed.length + 1)
    for (let index = 0; index < listed.length; index++) offsets[index + 1] = offsets[index] + heightOf(listed[index], index === at) + THREAD_GAP
  }
  // The thread with the keyboard, and one the keys go to: drawn wherever they are, so the focus stays.
  const [focusId, setFocusId] = useState<string | null>(null)
  const pendingFocus = useRef<{ id: string; place: FocusPlace; direction: 1 | -1 } | null>(null)
  /** The selected thread to bring into view once drawn, and whether it takes the keyboard. */
  const pendingReveal = useRef<{ id: string; focus: boolean } | null>(null)
  let first = 0
  let last = listed.length
  if (offsets) {
    const height = view.height || VIEW_AT_FIRST
    first = firstEndingBelow(offsets, view.top - OVERSCAN)
    last = Math.max(first + 1, firstStartingBelow(offsets, view.top + height + OVERSCAN))
    if (first >= listed.length) first = Math.max(0, listed.length - 1)
    last = Math.min(listed.length, last)
  }
  const focusAt = focusId === null ? -1 : (indexOf.get(focusId) ?? -1)
  const drawnIndexes = useMemo(() => {
    if (!windowed) return []
    const kept = [...new Set([at, focusAt])].filter((index) => index >= 0 && (index < first || index >= last))
    const indexes: number[] = []
    for (let index = first; index < last; index++) indexes.push(index)
    return kept.concat(indexes).sort((a, b) => a - b)
  }, [windowed, first, last, at, focusAt])

  /** Scrolls the list so the thread at `index` is in view (nearest edge), from the offsets; it is drawn in the next render. */
  const scrollToIndex = (index: number) => {
    const scroller = body.current
    const element = list.current
    if (!scroller || !element || !offsets) return
    const top = element.offsetTop + offsets[index]
    const bottom = element.offsetTop + offsets[index + 1] - THREAD_GAP
    const height = scroller.clientHeight || VIEW_AT_FIRST
    if (top < scroller.scrollTop) scroller.scrollTop = top
    else if (bottom > scroller.scrollTop + height) scroller.scrollTop = Math.min(top, bottom - height)
    readView()
  }
  const rowAt = (index: number) => list.current?.querySelector<HTMLElement>(`:scope > [data-index="${index}"]`) ?? null
  /** The keyboard to the thread at `index`: at once if it is drawn, otherwise once it is scrolled to and drawn. */
  const moveFocus = (index: number, place: FocusPlace, direction: 1 | -1) => {
    const row = rowAt(index)
    if (row) {
      // A thread with nothing that takes Tab is passed over, as the browser does.
      if (!focusInRow(row, place) && place !== 'row' && index + direction >= 0 && index + direction < listed.length) moveFocus(index + direction, place, direction)
      return
    }
    pendingFocus.current = { id: listed[index].id, place, direction }
    setFocusId(listed[index].id)
    scrollToIndex(index)
  }

  // The selected thread scrolls into view, once it is drawn whole; it takes the keyboard when the
  // keyboard was in the list (a key or a press there chose it).
  useEffect(() => {
    if (!selected || windowed) return
    const shown = [...(body.current?.querySelectorAll<HTMLElement>('[data-thread]') ?? [])].find((element) => element.dataset.thread === selected)
    shown?.scrollIntoView?.({ block: 'nearest' })
    const row = shown?.parentElement
    if (row && list.current?.contains(document.activeElement) && !row.contains(document.activeElement)) focusInRow(row, 'row')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, filter, revealed])
  // Windowed: scrolled to from the offsets first (it may not have been drawn), then exactly once drawn.
  useLayoutEffect(() => {
    if (!selected || !windowed || at < 0) return
    const focus = Boolean(list.current?.contains(document.activeElement)) && !rowAt(at)?.contains(document.activeElement)
    pendingReveal.current = { id: selected, focus }
    scrollToIndex(at)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, filter, windowed, revealed])

  // After each render of a windowed list: measure the threads drawn, keep the threads in view where
  // they were when threads above them change height, and finish a pending reveal or focus.
  const latest = useRef({ listed, at })
  latest.current = { listed, at }
  const rowObserver = useRef<ResizeObserver | null>(null)
  useLayoutEffect(() => {
    const element = list.current
    const scroller = body.current
    if (!windowed || !offsets || !element || !scroller) {
      rowObserver.current?.disconnect()
      return
    }
    readView()
    const rows = [...element.querySelectorAll<HTMLElement>(':scope > [data-index]')]
    const viewTop = scroller.scrollTop - element.offsetTop
    let changed = false
    let shift = 0
    for (const row of rows) {
      const index = Number(row.dataset.index)
      const thread = listed[index]
      const height = row.getBoundingClientRect().height
      if (!thread || !(height > 0)) continue
      const open = index === at
      const form = open ? 'open' : 'compact'
      const stored = heights.current.of.get(thread)
      const known = stored?.[form] ?? estimateHeight(thread, open, view.width, replyField)
      if (stored?.[form] === undefined || Math.abs(stored[form] - height) >= 0.5) heights.current.of.set(thread, { ...stored, [form]: height })
      if (Math.abs(height - known) < 0.5) continue
      changed = true
      // Wholly above the view: what is in view moved by the difference; the scroll follows it.
      if (offsets[index + 1] - THREAD_GAP <= viewTop) shift += height - known
    }
    if (shift) scroller.scrollTop += shift
    if (changed) setMeasured((count) => count + 1)
    if (typeof ResizeObserver !== 'undefined') {
      // A drawn thread that changes height later (a reply field growing, fonts): measured again.
      rowObserver.current ??= new ResizeObserver((entries) => {
        const now = latest.current
        const stale = entries.some((entry) => {
          const row = entry.target as HTMLElement
          const index = Number(row.dataset.index)
          const thread = now.listed[index]
          const height = row.getBoundingClientRect().height
          if (!thread || !(height > 0)) return false
          const known = heights.current.of.get(thread)?.[index === now.at ? 'open' : 'compact']
          return known === undefined || Math.abs(height - known) >= 0.5
        })
        if (stale) setMeasured((count) => count + 1)
      })
      rowObserver.current.disconnect()
      for (const row of rows) rowObserver.current.observe(row)
    }
    const reveal = pendingReveal.current
    const revealRow = reveal ? rowAt(indexOf.get(reveal.id) ?? -1) : null
    if (reveal && revealRow) {
      pendingReveal.current = null
      revealRow.querySelector<HTMLElement>('[data-thread]')?.scrollIntoView?.({ block: 'nearest' })
      if (reveal.focus) focusInRow(revealRow, 'row')
    }
    const pending = pendingFocus.current
    const focusRow = pending ? rowAt(indexOf.get(pending.id) ?? -1) : null
    if (pending && focusRow) {
      pendingFocus.current = null
      focusRow.querySelector<HTMLElement>('[data-thread]')?.scrollIntoView?.({ block: 'nearest' })
      moveFocus(Number(focusRow.dataset.index), pending.place, pending.direction)
    }
  })
  useEffect(() => () => rowObserver.current?.disconnect(), [])

  // The keys in the list: Up, Down, Home and End move between threads that take the keyboard
  // (`onActivate`); Tab at a drawn edge goes on to the next thread, drawing it first.
  const onListKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as HTMLElement
    const row = target.closest<HTMLElement>('[data-index]')
    if (!row || row.parentElement !== list.current) return
    const index = Number(row.dataset.index)
    const onThread = target.parentElement === row && target.hasAttribute('data-thread')
    if (onThread && !event.shiftKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End')) {
      event.preventDefault()
      const next = event.key === 'ArrowDown' ? Math.min(index + 1, listed.length - 1) : event.key === 'ArrowUp' ? Math.max(index - 1, 0) : event.key === 'Home' ? 0 : listed.length - 1
      if (next !== index) moveFocus(next, 'row', next > index ? 1 : -1)
      return
    }
    if (event.key !== 'Tab' || !windowed) return
    const tabbables = tabbablesIn(row)
    const forward = !event.shiftKey
    if (target !== (forward ? tabbables[tabbables.length - 1] : tabbables[0])) return
    const next = index + (forward ? 1 : -1)
    // The browser moves to a drawn thread itself; past the list's ends Tab leaves the list.
    if (next < 0 || next >= listed.length || rowAt(next)) return
    event.preventDefault()
    moveFocus(next, forward ? 'first' : 'last', forward ? 1 : -1)
  }
  const onListFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-index]')
    const id = row ? listed[Number(row.dataset.index)]?.id : undefined
    if (id !== undefined && id !== focusId) setFocusId(id)
  }
  const onListBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (focusId !== null && !(event.relatedTarget instanceof Node && list.current?.contains(event.relatedTarget))) setFocusId(null)
  }

  // The thread whose row has the pointer: told as it changes, and as its row goes (filtered out,
  // deleted, scrolled out of a long list, the panel closed) with the pointer still on it.
  const hoveredId = useRef<string | null>(null)
  const hoverTo = useRef(onHover)
  hoverTo.current = onHover
  const hover = (id: string | null) => {
    if (hoveredId.current === id) return
    hoveredId.current = id
    hoverTo.current?.(id)
  }
  useEffect(() => {
    const id = hoveredId.current
    if (id === null) return
    const index = indexOf.get(id)
    if (index === undefined || (windowed && !drawnIndexes.includes(index))) hover(null)
  })
  useEffect(
    () => () => {
      if (hoveredId.current !== null) hoverTo.current?.(null)
    },
    [],
  )

  const step = (direction: 1 | -1) => {
    if (!listed.length || !onSelect) return
    const next = at < 0 ? (direction > 0 ? 0 : listed.length - 1) : (at + direction + listed.length) % listed.length
    onSelect(listed[next].id)
  }
  const title = (
    <span className="kui-comments-title">
      {labels.title}
      <span className="kui-comments-count" data-testid={`${testId}-count`}>
        {listed.length}
      </span>
    </span>
  )
  const actions = (
    <>
      <IconButton icon={ChevronUpIcon} label={labels.previous} size="2xs" disabled={!listed.length || !onSelect} onClick={() => step(-1)} data-testid={`${testId}-previous`} />
      <IconButton icon={ChevronDownIcon} label={labels.next} size="2xs" disabled={!listed.length || !onSelect} onClick={() => step(1)} data-testid={`${testId}-next`} />
      {onNew && canComment ? <IconButton icon={MessageSquarePlusIcon} label={labels.newComment} size="2xs" onClick={onNew} data-testid={`${testId}-new`} /> : null}
    </>
  )
  const filterRow = (
    <div className="kui-comments-filter">
      <Segmented
        label={labels.filter}
        value={filter}
        fill
        size="2xs"
        segments={filters.map((value) => ({ value, label: filterLabel(labels, value) }))}
        onChange={pressFilter}
        testId={`${testId}-filter`}
        groupTestId={`${testId}-filter`}
      />
      {givenSort !== undefined ? (
        <Select size="2xs" aria-label={labels.sort} value={sort} onChange={(event) => setSort(event.target.value as CommentSort)} data-testid={`${testId}-sort`}>
          <option value="position">{labels.sortPosition}</option>
          <option value="newest">{labels.sortNewest}</option>
        </Select>
      ) : null}
      {searchable ? <TextInput size="2xs" type="search" aria-label={labels.search} placeholder={labels.search} value={search} onChange={(event) => typeSearch(event.target.value)} data-testid={`${testId}-search`} /> : null}
    </div>
  )
  const canAdd = canComment && onAdd !== undefined
  const { all, current } = useNewComments(drafts, newThread, newPlaces, cancelledNew, onDropNew)
  // One that may not be sent now is shown for its text alone.
  const news = all.filter(({ draft }) => canAdd || !draft.untouched)
  const left = drafts.textLeft(threads)
  const writing = newThread !== null || news.length > 0 || left.length > 0
  const empty = threads.length === 0 && !writing
  const row = (thread: CommentThreadData, index: number) => {
    const open = index === at
    return (
      <div key={thread.id} role="listitem" className="kui-comments-item" data-index={index} aria-setsize={windowed ? listed.length : undefined} aria-posinset={windowed ? index + 1 : undefined} onMouseEnter={onHover ? () => hover(thread.id) : undefined} onMouseLeave={onHover ? () => hover(null) : undefined}>
        <CommentThread
          thread={thread}
          me={me}
          canComment={canComment}
          compact={!open}
          selected={open}
          autoFocus={open && focusReply}
          showAnchor
          orphaned={isOrphaned?.(thread) ?? false}
          onSelect={onSelect ? () => onSelect(thread.id) : undefined}
          onReply={onReply ? (text, mentions, suggestion) => (suggestion !== undefined ? onReply(thread.id, text, mentions, suggestion) : mentions ? onReply(thread.id, text, mentions) : onReply(thread.id, text)) : undefined}
          suggestions={suggestions === true}
          onEdit={onEdit ? (comment, text, mentions) => (mentions ? onEdit(thread.id, comment, text, mentions) : onEdit(thread.id, comment, text)) : undefined}
          onDelete={onDelete ? (comment) => onDelete(thread.id, comment) : undefined}
          onResolve={onResolve ? (resolved) => onResolve(thread.id, resolved) : undefined}
          formatTime={formatTime}
          people={people}
          searchPeople={searchPeople}
          renderReactions={renderReactions ? (comment) => renderReactions(thread, comment) : undefined}
          renderMentions={renderMentions}
          onActivate={onActivate}
          canEdit={canEdit}
          canDelete={canDelete}
          threadActions={threadActions}
          threadDetail={threadDetail}
          threadMenu={threadMenu}
          labels={given}
          testId={`${testId}-thread`}
        />
      </div>
    )
  }
  /** Room for the threads from `from` up to `to` (not drawn): their heights and the gaps between them. */
  const spacer = (from: number, to: number) => (offsets && to > from ? <div key={`room-${from}`} className="kui-comments-spacer" aria-hidden="true" style={{ height: offsets[to] - offsets[from] - THREAD_GAP }} /> : null)
  let rows: ReactNode[]
  if (offsets) {
    rows = []
    let next = 0
    for (const index of drawnIndexes) {
      rows.push(spacer(next, index), row(listed[index], index))
      next = index + 1
    }
    rows.push(spacer(next, listed.length))
  } else rows = listed.map(row)
  /** The field of a new comment: the one `newThread` is about, or one started before that has text. */
  const newField = (comment: NewComment) => {
    const { anchor, draft } = comment
    const now = comment === current
    return (
      <div key={draft.id} className="kui-comment-thread" data-new="true" data-testid={`${testId}-new-thread`}>
        {anchor.label || anchor.quote ? (
          <div className="kui-comment-anchor">
            {anchor.label ? <span className="kui-comment-anchor-label">{anchor.label}</span> : null}
            {anchor.quote ? <q className="kui-comment-quote">{anchor.quote}</q> : null}
          </div>
        ) : null}
        <CommentField
          draft={draft}
          locked={!canAdd}
          autoFocus={now}
          cancelButton
          labels={given}
          onSubmit={(text, mentions, suggestion) => (suggestion !== undefined ? onAdd?.(anchor, text, mentions, suggestion) : mentions ? onAdd?.(anchor, text, mentions) : onAdd?.(anchor, text))}
          onWritten={() => drafts.added(anchor)}
          onCancel={
            now && !onCancelNew
              ? undefined
              : () => {
                  drafts.close(draft)
                  if (now || anchor.draft !== undefined) onCancelNew?.(anchor)
                }
          }
          suggestion={suggestions ? (anchor.quote ?? '') : undefined}
          mentions={people?.length || searchPeople ? renderMentions : undefined}
          people={people}
          searchPeople={searchPeople}
          testId={`${testId}-composer`}
        />
      </div>
    )
  }
  return (
    <DraftsProvider value={everyone}>
      <Panel side="right" width={width} title={title} actions={actions} before={filterRow} testId={testId} className="kui-comments-panel" aria-label={labels.title} bodyRef={body} bodyProps={{ className: 'kui-comments-body', 'data-virtual': windowed || undefined }}>
        {left.map((draft) => (
          <div key={draft.id} className="kui-comment-thread" data-left="true">
            <LeftText draft={draft} onClose={() => drafts.close(draft)} labels={given} testId={`${testId}-left`} />
          </div>
        ))}
        {news.map(newField)}
        {empty ? (
          <Empty title={labels.empty} image={<MessageSquareIcon size={32} strokeWidth={ICON_STROKE} />} className="kui-comments-empty">
            {onNew && canComment ? (
              <Button variant="primary" onClick={onNew} data-testid={`${testId}-empty-new`}>
                {labels.newComment}
              </Button>
            ) : null}
          </Empty>
        ) : listed.length === 0 && !writing ? (
          <div className="kui-comments-none" data-testid={`${testId}-none`}>
            {query || (filter !== 'open' && filter !== 'resolved') ? labels.emptyMatch : filter === 'resolved' ? labels.emptyResolved : labels.emptyOpen}
          </div>
        ) : listed.length ? (
          <div ref={list} role="list" className="kui-comments-list" data-testid={`${testId}-list`} onKeyDown={onListKeyDown} onFocus={onListFocus} onBlur={onListBlur}>
            {rows}
          </div>
        ) : null}
      </Panel>
    </DraftsProvider>
  )
}

/** @jsxRuntime automatic */
import { createContext, useContext, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { CommentData, CommentMention, CommentThreadData, CommentWrite, NewThread } from './Comments'

const isPending = (write: CommentWrite): write is Promise<unknown> => typeof write === 'object' && typeof write?.then === 'function'

/** Why a write was refused, for people: the error's message; empty when it gives none. */
const reasonOf = (error: unknown) => (error instanceof Error ? error.message : typeof error === 'string' ? error : '').trim()

/** Whether two texts have the same mentions (absent and none alike). */
export function sameMentions(a: readonly CommentMention[] | undefined, b: readonly CommentMention[] | undefined): boolean {
  const left = a ?? []
  const right = b ?? []
  return left.length === right.length && left.every((each, index) => each.person === right[index].person && each.name === right[index].name && each.start === right[index].start && each.length === right[index].length)
}

/** What one comment field holds. */
export type DraftState = {
  body: string
  /** The suggested change's text, while the person has changed it (`null`: as the field gives it). */
  suggested: string | null
  /** The commented text, from a field that knows it: what `suggested` is a change of, in every field. */
  original: string
  /** The names picked (and an edit's own), at their places in `body`. */
  marked: readonly CommentMention[]
  /** The text was sent and is not written yet. */
  busy: boolean
  /** Why the last write was refused (`null`: it was not). */
  refused: string | null
  /** Where the caret is in `body`, and the field the person last put it in; `null` after the text changed otherwise. */
  caret: { readonly field: object; readonly at: number } | null
}

/** Something a component shows as it is now, and again when it changes. */
class Watched {
  readonly #listeners = new Set<() => void>()
  readonly subscribe = (listener: () => void) => {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }
  protected changed() {
    for (const listener of [...this.#listeners]) listener()
  }
}

let made = 0

/** The text of one field, and the write of what was sent from it: both outlive the field on the page. */
export class Draft extends Watched {
  /** The field's identity: another opening of the same place is another one. */
  readonly id = `draft-${++made}`
  /** How many components show it. */
  shown = 0
  /** Its field was closed: what is typed next in that place is another draft's. */
  closed = false
  #first: Pick<DraftState, 'body' | 'marked'>
  /** What the comment being edited held when it was last looked at. */
  #source: Pick<DraftState, 'body' | 'marked'>
  #state: DraftState

  constructor(body = '', marked: readonly CommentMention[] = []) {
    super()
    this.#first = this.#source = { body, marked }
    this.#state = { body, suggested: null, original: '', marked, busy: false, refused: null, caret: null }
  }

  readonly now = () => this.#state

  set(change: Partial<DraftState>) {
    this.#state = { ...this.#state, ...change }
    this.changed()
  }

  /** Whether the field is as it opened: nothing is lost with it. */
  get untouched() {
    const { body, suggested, marked, busy, refused } = this.#state
    return body === this.#first.body && sameMentions(marked, this.#first.marked) && suggested === null && !busy && refused === null
  }

  /** The commented text is this: a change made before it was known is one of it, another one stays a change of its own. */
  knows(original: string) {
    if (original && original !== this.#state.original && (this.#state.suggested === null || !this.#state.original)) this.set({ original })
  }

  /** The comment goes to another place, whose text is this: a change typed before stays, and is one of this text now. */
  moved(original: string) {
    if (original !== this.#state.original) this.set({ original })
  }

  /** The comment being edited holds this now: an edit nothing was typed in shows it too, and one with text keeps its own. */
  follow(body: string, marked: readonly CommentMention[] = []) {
    if (body === this.#source.body && sameMentions(marked, this.#source.marked)) return
    this.#source = { body, marked }
    if (!this.untouched) return
    this.#first = this.#source
    this.set({ body, marked, caret: null })
  }

  /**
   * Sends the text once with `write`; `written` hears that it is written, whatever the page shows by
   * then, and the text goes. Refused, it stays. Whether the write goes on.
   */
  send(write: () => CommentWrite, written?: () => void): boolean {
    if (this.#state.busy) return true
    this.set({ refused: null })
    const sent = write()
    const end = () => {
      this.set({ body: '', suggested: null, marked: [], busy: false, caret: null })
      written?.()
    }
    if (!isPending(sent)) {
      end()
      return false
    }
    this.set({ busy: true })
    sent.then(end, (error: unknown) => this.set({ busy: false, refused: reasonOf(error) }))
    return true
  }
}

export function useDraft(draft: Draft): DraftState {
  return useSyncExternalStore(draft.subscribe, draft.now, draft.now)
}

/** A comment that starts a thread: where it goes, and its field. */
export type NewComment = { readonly anchor: NewThread; readonly draft: Draft }

/** Whether both are one start of a comment: told by its `draft`, without one by the object itself, never by the place. */
const startOf = (comment: NewThread) => comment.draft ?? comment
const sameStart = (a: NewThread, b: NewThread) => startOf(a) === startOf(b)

/** What is typed about a thread: a reply, or the edit of its `comment`. */
type Typed = { thread: string; comment?: string; draft: Draft }

/** What one person typed in the comment fields of one document, by the discussion it is for. */
export class Drafts extends Watched {
  readonly #replies = new Map<string, { draft: Draft; stop: () => void }>()
  #edits: readonly Typed[] = []
  #news: readonly NewComment[] = []
  /** The last new comment a component began to draw: it is one of `#news` once the page shows it. */
  #begun: NewComment | null = null
  /** The new comments that ended: written, cancelled, or dropped with nothing typed in them, whichever came first. */
  readonly #ended = new Set<string | NewThread>()
  /** The one that was `newThread` as the panel closed, until a panel shows again. */
  #left: Draft | undefined
  /** Those of them that were dropped. */
  readonly #gone = new Set<string | NewThread>()
  /** The dropped ones, until the host hears it (`takeDropped`). */
  #dropped: readonly NewThread[] = []
  /** The last new comment the host told that the person cancelled. */
  #cancelled: NewThread | null = null
  #version = 0

  /** Changes as an edit or a new comment's field opens or closes. */
  readonly now = () => this.#version

  protected override changed() {
    this.#version += 1
    super.changed()
  }

  /** The reply being written in `thread`, if there is one. */
  replyTo(thread: string): Draft | undefined {
    return this.#replies.get(thread)?.draft
  }

  /**
   * The page shows the reply `draft` in `thread`, until what this gives back is called: an empty one that
   * nothing shows is let go. Of two that are shown first at once, the later draws again with the other's.
   * What lists the texts left (`textLeft`) hears it when the reply begins to have text, and when it is empty again.
   */
  show(thread: string, draft: Draft): () => void {
    draft.shown += 1
    if (!this.#replies.has(thread)) {
      let { untouched } = draft
      const look = () => {
        if (draft.untouched === untouched) return
        untouched = !untouched
        if (!this.#letGo(thread, draft)) this.changed()
      }
      this.#replies.set(thread, { draft, stop: draft.subscribe(look) })
    } else if (this.replyTo(thread) !== draft) this.changed()
    return () => {
      draft.shown -= 1
      this.#letGo(thread, draft)
    }
  }

  /** Whether the reply went. */
  #letGo(thread: string, draft: Draft): boolean {
    if (draft.shown || !draft.untouched || this.replyTo(thread) !== draft) return false
    this.#drop(thread)
    this.changed()
    return true
  }

  #drop(thread: string) {
    this.#replies.get(thread)?.stop()
    this.#replies.delete(thread)
  }

  /** The open edit of a comment. */
  edit(thread: string, comment: string): Draft | undefined {
    return this.#edits.find((each) => each.thread === thread && each.comment === comment)?.draft
  }

  /** Opens an edit of `comment`; the thread's other edits close when nothing was typed in them. */
  openEdit(thread: string, comment: CommentData): Draft {
    const open = this.edit(thread, comment.id)
    if (open) return open
    const draft = new Draft(comment.body, comment.mentions)
    this.#edits = [...this.#edits.filter((each) => each.thread !== thread || !each.draft.untouched), { thread, comment: comment.id, draft }]
    this.changed()
    return draft
  }

  /** The edits with text in them whose comment was deleted from `thread`. */
  editsLeft(thread: CommentThreadData): readonly Draft[] {
    return this.#edits.filter((each) => each.thread === thread.id && !each.draft.untouched && !thread.comments.some((comment) => comment.id === each.comment)).map(({ draft }) => draft)
  }

  /** The replies and edits with text in them whose thread is none of `threads`: it was deleted. */
  textLeft(threads: readonly CommentThreadData[]): readonly Draft[] {
    const typed: Typed[] = [...[...this.#replies].map(([thread, { draft }]) => ({ thread, draft })), ...this.#edits].filter(({ draft }) => !draft.untouched)
    if (!typed.length) return []
    const there = new Set(threads.map((thread) => thread.id))
    return typed.filter(({ thread }) => !there.has(thread)).map(({ draft }) => draft)
  }

  /**
   * The new comments to show while the panel's `newThread` is `start`, and which of them is about it.
   * Each start of one has a field of its own (`sameStart`). Only what is on the page changes what is
   * kept (`placeNew`, `showNew`): a drawing that is given up leaves every field as it is. The one it is
   * about comes first: a kit that finds the field of a new comment finds that one.
   */
  news(start: NewThread | null): { all: readonly NewComment[]; current: NewComment | null } {
    if (!start) return { all: this.#news, current: null }
    const same = (each: NewComment) => sameStart(each.anchor, start)
    const known = this.#news.find(same) ?? (this.#begun && same(this.#begun) ? this.#begun : (this.#begun = { anchor: start, draft: new Draft() }))
    const current = { anchor: start, draft: known.draft }
    return { all: [current, ...this.#news.filter((each) => each !== known)], current }
  }

  /**
   * The new comment `start` ends; whether it had not yet. A host that still gives it as `newThread` has an empty
   * field for it, and hears of no other end.
   */
  #end(start: NewThread): boolean {
    const first = !this.#ended.has(startOf(start))
    this.#ended.add(startOf(start))
    return first
  }

  /** The host took the new comment `start` away with nothing typed in it and gives it again, as when a press gave its place: it goes on. */
  #resume(start: NewThread) {
    if (!this.#gone.delete(startOf(start))) return
    this.#ended.delete(startOf(start))
    this.#dropped = this.#dropped.filter((each) => !sameStart(each, start))
  }

  /** The page shows the field of `comment`, for the place it has now: a change suggested in it is one of the text there. */
  placeNew(comment: NewComment) {
    this.#begun = null
    const before = this.#news.find(({ draft }) => draft === comment.draft)
    if (before && before.anchor.quote !== comment.anchor.quote) comment.draft.moved(comment.anchor.quote ?? '')
    if (!before) this.#resume(comment.anchor)
    this.#news = before ? this.#news.map((each) => (each.draft === comment.draft ? comment : each)) : [...this.#news, comment]
  }

  /** The places of new comments that are not the panel's `newThread`, found meanwhile, each told by its `draft`. */
  placed(places: readonly NewThread[]) {
    let moved = false
    this.#news = this.#news.map((each) => {
      const anchor = places.find((place) => place.draft !== undefined && place.draft === each.anchor.draft)
      if (!anchor || anchor === each.anchor) return each
      moved = true
      each.draft.moved(anchor.quote ?? '')
      return { anchor, draft: each.draft }
    })
    if (moved) this.changed()
  }

  /** The panel's `newThread` is about `draft` (`undefined`: there is none), until what this gives back is called; after that the next panel says what it is about. */
  showNew(draft: Draft | undefined): (() => void) | undefined {
    this.#left = undefined
    if (!draft) return undefined
    draft.shown += 1
    return () => {
      draft.shown -= 1
      this.#left = draft
    }
  }

  /**
   * The person cancelled the new comment `start` outside its field: the field goes with its text, once
   * for each start. The text of one that is being written stays, as its field's own Escape leaves it.
   */
  cancelNew(start: NewThread) {
    if (this.#cancelled && sameStart(this.#cancelled, start)) return
    this.#cancelled = start
    const comment = this.#news.find(({ anchor }) => sameStart(anchor, start))
    if (comment?.draft.now().busy) return
    this.#end(start)
    if (comment) this.close(comment.draft)
  }

  /** The new comment `start` is written: its field is empty, and goes unless it is still the one `newThread` is about. */
  added(start: NewThread) {
    this.#end(start)
    this.dropEmpty()
  }

  /** The new comments nothing is typed in go, but for the one `newThread` is about. */
  dropEmpty() {
    const empty = this.#news.filter(({ draft }) => !draft.shown && draft !== this.#left && draft.untouched)
    if (!empty.length) return
    this.#news = this.#news.filter((each) => !empty.includes(each))
    for (const { anchor } of empty) {
      if (!this.#end(anchor)) continue
      this.#gone.add(startOf(anchor))
      this.#dropped = [...this.#dropped, anchor]
    }
    this.changed()
  }

  /** The new comments that were dropped since this was asked last: each is told to the host once. */
  takeDropped(): readonly NewThread[] {
    const dropped = this.#dropped
    this.#dropped = []
    return dropped
  }

  /**
   * The field of `draft` closes: its text is written, or the person cancelled it. No other field of that
   * place does. A component that still shows it (a thread beside its marker) has a new one from then on.
   */
  close(draft: Draft) {
    draft.closed = true
    for (const each of this.#news) if (each.draft === draft) this.#end(each.anchor)
    for (const [thread, each] of this.#replies) if (each.draft === draft) this.#drop(thread)
    this.#edits = this.#edits.filter((each) => each.draft !== draft)
    this.#news = this.#news.filter((each) => each.draft !== draft)
    if (this.#begun?.draft === draft) this.#begun = null
    this.changed()
  }
}

/** What is typed in the comment fields of one document, by person: nobody sees or sends the text of another. */
export class PeopleDrafts {
  readonly #people = new Map<string | null, Drafts>()

  /** What `me` typed; it stays while another person is here, and while `me` may only read. */
  of(me: string | null): Drafts {
    let drafts = this.#people.get(me)
    if (!drafts) this.#people.set(me, (drafts = new Drafts()))
    return drafts
  }
}

const DraftsContext = createContext<PeopleDrafts | null>(null)

/** Gives the drafts to the comment fields inside. */
export const DraftsProvider = DraftsContext.Provider

/** The drafts of the `CommentDrafts` around, or ones of the component's own. */
export function usePeopleDrafts(): PeopleDrafts {
  const given = useContext(DraftsContext)
  const [own] = useState(() => new PeopleDrafts())
  return given ?? own
}

/** The drafts of `me` in `people`; the component draws again as fields open and close. */
export function useDrafts(people: PeopleDrafts, me: string | null): Drafts {
  const drafts = people.of(me)
  useSyncExternalStore(drafts.subscribe, drafts.now, drafts.now)
  return drafts
}

/** The reply that is written in `thread` (`null`: none is shown), or with `wanted` a new one, kept once it is on the page. */
export function useReply(drafts: Drafts, thread: string | null, wanted: boolean): Draft | undefined {
  // Made when it is asked for: a thread that is only listed has none.
  const fresh = useMemo(() => {
    let draft: Draft | undefined
    return { of: drafts, in: thread, draft: () => (draft && !draft.closed ? draft : (draft = new Draft())) }
  }, [drafts, thread])
  const reply = thread === null ? undefined : (drafts.replyTo(thread) ?? (wanted ? fresh.draft() : undefined))
  useLayoutEffect(() => (thread !== null && reply ? drafts.show(thread, reply) : undefined), [drafts, reply, thread])
  return reply
}

/**
 * The new comments to show while the panel's `newThread` is `start` (`Drafts.news`), kept once they are
 * on the page; `places` are the places found for the others meanwhile, `cancelled` is the one the person
 * cancelled elsewhere, and `onDrop` hears of each that went because nothing was typed in it. The one that is
 * `newThread` as the panel closes is still there for the next panel, which has it again or lets it go.
 */
export function useNewComments(drafts: Drafts, start: NewThread | null, places: readonly NewThread[], cancelled: NewThread | null, onDrop?: (dropped: NewThread) => void): ReturnType<Drafts['news']> {
  const news = drafts.news(start)
  const { current } = news
  const draft = current?.draft
  useLayoutEffect(() => {
    if (current) drafts.placeNew(current)
  })
  useLayoutEffect(() => drafts.showNew(draft), [drafts, draft])
  // The place the panel has for the one that is `newThread` is its own.
  const now = start?.draft
  useLayoutEffect(() => {
    drafts.placed(now === undefined ? places : places.filter((place) => place.draft !== now))
  }, [drafts, places, now])
  useLayoutEffect(() => {
    if (cancelled) drafts.cancelNew(cancelled)
  }, [drafts, cancelled])
  // What is left empty ends once the drawing's own cancel did: a comment that is cancelled is not dropped too.
  useLayoutEffect(() => drafts.dropEmpty(), [drafts, draft])
  useLayoutEffect(() => {
    for (const each of drafts.takeDropped()) onDrop?.(each)
  })
  return news
}

export type CommentDraftsProps = { children?: ReactNode }

/**
 * Keeps what is typed in the comment fields inside it, by discussion, for as long as it is on the
 * page itself: put one around an editor (one document). Each person (`me`) has only what they
 * typed themselves. A thread that closes, or that shows both in
 * the panel and beside its marker, has its text, the write that is going on and why one was refused;
 * the panel has the text about a thread that was deleted, to copy.
 * `CommentsPanel` and `CommentMarker` keep them for the threads they show without it.
 */
export function CommentDrafts({ children }: CommentDraftsProps) {
  const [drafts] = useState(() => new PeopleDrafts())
  return <DraftsProvider value={drafts}>{children}</DraftsProvider>
}

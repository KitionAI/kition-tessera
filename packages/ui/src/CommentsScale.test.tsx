// @vitest-environment jsdom
/**
 * The comments panel with 2,000 threads (a third with replies, a quarter resolved): what it draws,
 * and how long the first render, a filter change, a search and a selection take. The times print
 * with KITION_COMMENTS_TIMING=1; the assertions are on what is drawn and where the focus goes.
 */
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { CommentsPanel, type CommentsPanelProps, type CommentThreadData } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLDivElement | null = null
afterEach(() => {
  if (root) act(() => root!.unmount())
  root = null
  host?.remove()
  host = null
  document.body.innerHTML = ''
})

function render(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
}

const byTest = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const drawn = () => [...document.querySelectorAll<HTMLElement>('[data-testid="comments-panel-thread"]')]
const time = (created: string) => created.slice(11, 16)
const timing = Boolean(process.env.KITION_COMMENTS_TIMING)
function measure<T>(name: string, run: () => T): T {
  const start = performance.now()
  const result = run()
  if (timing) console.log(`${name}: ${(performance.now() - start).toFixed(1)} ms, ${drawn().length} threads drawn`)
  return result
}

/** 2,000 threads: every third has replies, every fourth is resolved. */
function bigList(count = 2000): CommentThreadData[] {
  return Array.from({ length: count }, (_, at) => {
    const minute = String(at % 60).padStart(2, '0')
    const replies = at % 3 === 0 ? 1 + (at % 4) : 0
    return {
      id: `t${at}`,
      anchor: { ids: [`p-${at}`], label: `Page ${Math.floor(at / 10) + 1}`, quote: at % 2 ? `paragraph ${at}` : undefined },
      resolved: at % 4 === 0,
      comments: Array.from({ length: 1 + replies }, (_, n) => ({
        id: `c${at}-${n}`,
        author: n % 2 ? 'user:bo' : 'user:ann',
        name: n % 2 ? 'Bo' : 'Ann',
        body: n ? `Reply ${n} to thread ${at}` : `Comment number ${at}${at % 7 === 0 ? ' about the budget' : ''}`,
        created: `2026-12-01T${String(9 + (at % 10)).padStart(2, '0')}:${minute}:00Z`,
      })),
    }
  })
}

const BIG = bigList()

/** Selects a thread from outside the panel (a marker pressed). */
let selectOutside: (id: string | null) => void = () => undefined

function Harness(props: Partial<CommentsPanelProps> & { start?: string | null }) {
  const { start = null, ...rest } = props
  const [selected, setSelected] = useState<string | null>(start)
  selectOutside = setSelected
  return <CommentsPanel threads={BIG} me="user:ann" selected={selected} onSelect={setSelected} formatTime={time} filters={['all', 'open', 'resolved', 'mine']} searchable onActivate={() => undefined} onReply={() => undefined} onResolve={() => undefined} {...rest} />
}

function search(text: string) {
  const field = byTest('comments-panel-search') as HTMLInputElement
  act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const scroller = () => byTest('comments-panel')!.querySelector<HTMLElement>('.kui-comments-body')!
const listEl = () => byTest('comments-panel-list')!
const threadEl = (id: string) => document.querySelector<HTMLElement>(`[data-thread="${id}"]`)
const drawnIds = () => drawn().map((thread) => thread.dataset.thread)
function scrollTo(top: number) {
  act(() => {
    scroller().scrollTop = top
    scroller().dispatchEvent(new Event('scroll'))
  })
}
function key(target: EventTarget, name: string, init: KeyboardEventInit = {}) {
  let event!: KeyboardEvent
  act(() => {
    event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(event)
  })
  return event
}
const tabbables = (row: Element) => [...row.querySelectorAll<HTMLElement>('button, [tabindex]')].filter((element) => element.tabIndex >= 0)

describe('CommentsPanel with 2,000 threads', () => {
  it('draws a window of the threads, and counts them all', () => {
    measure('first render', () => render(<Harness />))
    expect(byTest('comments-panel-count')?.textContent).toBe('2000')
    expect(drawn().length).toBeGreaterThan(0)
    expect(drawn().length).toBeLessThan(60)
    measure('filter: resolved', () => act(() => byTest('comments-panel-filter-resolved')!.click()))
    expect(byTest('comments-panel-count')?.textContent).toBe('500')
    expect(drawn().every((thread) => thread.hasAttribute('data-resolved'))).toBe(true)
    measure('filter: mine', () => act(() => byTest('comments-panel-filter-mine')!.click()))
    measure('filter: all', () => act(() => byTest('comments-panel-filter-all')!.click()))
    measure('search: budget', () => search('budget'))
    // Every seventh thread says "budget".
    expect(byTest('comments-panel-count')?.textContent).toBe(String(Math.ceil(2000 / 7)))
    expect(drawn().length).toBeLessThan(60)
    expect(drawn().every((thread) => thread.textContent!.includes('budget'))).toBe(true)
    measure('search: cleared', () => search(''))
    measure('select t1500', () => act(() => selectOutside('t1500')))
    expect(document.querySelector('[data-thread="t1500"]')?.hasAttribute('data-selected')).toBe(true)
  })

  it('is a list whose items say their place in all 2,000, with room kept for the threads not drawn', () => {
    render(<Harness />)
    const list = listEl()
    expect(list.getAttribute('role')).toBe('list')
    expect(scroller().hasAttribute('data-virtual')).toBe(true)
    const items = [...list.querySelectorAll<HTMLElement>(':scope > [role="listitem"]')]
    expect(items.length).toBe(drawn().length)
    expect(items[0].getAttribute('aria-setsize')).toBe('2000')
    expect(items[0].getAttribute('aria-posinset')).toBe('1')
    expect(drawnIds()[0]).toBe('t0')
    const spacers = list.querySelectorAll<HTMLElement>('.kui-comments-spacer')
    expect(spacers).toHaveLength(1)
    expect(spacers[0].getAttribute('aria-hidden')).toBe('true')
    expect(parseFloat(spacers[0].style.height)).toBeGreaterThan(100_000)
    // Scrolled to the middle: the threads there, with room above and below.
    scrollTo(120_000)
    const ids = drawnIds().map((id) => Number(id!.slice(1)))
    expect(ids.length).toBeLessThan(60)
    expect(ids[0]).toBeGreaterThan(500)
    expect(ids.at(-1)! - ids[0]).toBe(ids.length - 1)
    expect(list.querySelectorAll('.kui-comments-spacer')).toHaveLength(2)
    expect(list.querySelector(`[data-index="${ids[0]}"]`)?.getAttribute('aria-posinset')).toBe(String(ids[0] + 1))
  })

  it('draws every thread of a list of 50 or fewer', () => {
    render(<Harness threads={BIG.slice(0, 50)} />)
    expect(drawn()).toHaveLength(50)
    expect(scroller().hasAttribute('data-virtual')).toBe(false)
    expect(listEl().querySelector('.kui-comments-spacer')).toBeNull()
    expect(listEl().querySelector('[aria-setsize]')).toBeNull()
  })

  it('filters and searches the whole list, scrolled or not, and draws a window of what is left', () => {
    render(<Harness />)
    scrollTo(60_000)
    act(() => byTest('comments-panel-filter-open')!.click())
    expect(byTest('comments-panel-count')?.textContent).toBe('1500')
    expect(drawn().length).toBeGreaterThan(0)
    expect(drawn().length).toBeLessThan(60)
    expect(drawn().every((thread) => !thread.hasAttribute('data-resolved'))).toBe(true)
    act(() => byTest('comments-panel-filter-mine')!.click())
    // Ann wrote the first comment of every thread.
    expect(byTest('comments-panel-count')?.textContent).toBe('2000')
    search('number 1999')
    expect(byTest('comments-panel-count')?.textContent).toBe('1')
    expect(drawnIds()).toEqual(['t1999'])
    search('budget reply')
    // Threads with "budget" (every 7th) and a reply (every 3rd): every 21st.
    expect(byTest('comments-panel-count')?.textContent).toBe(String(Math.ceil(2000 / 21)))
    expect(drawn().length).toBeLessThan(60)
    search('zebra')
    expect(byTest('comments-panel-none')?.textContent).toBe('No comments match.')
  })

  it('scrolls a thread selected from outside into view though it was not drawn, and keeps it drawn while scrolled away', () => {
    render(<Harness />)
    expect(threadEl('t1501')).toBeNull()
    act(() => selectOutside('t1501'))
    const selected = threadEl('t1501')!
    expect(selected.hasAttribute('data-selected')).toBe(true)
    expect(selected.hasAttribute('data-compact')).toBe(false)
    expect(scroller().scrollTop).toBeGreaterThan(100_000)
    expect(threadEl('t1500')).not.toBeNull()
    expect(threadEl('t1502')).not.toBeNull()
    expect(threadEl('t0')).toBeNull()
    // The keyboard was not in the list: it stays where it was.
    expect(document.activeElement).toBe(document.body)
    // A reply being written stays while the list scrolls away from it.
    const field = byTest('comments-panel-thread-reply-input') as HTMLTextAreaElement
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(field, 'Half a reply')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    scrollTo(0)
    expect(threadEl('t0')).not.toBeNull()
    expect(threadEl('t1501')).not.toBeNull()
    expect((byTest('comments-panel-thread-reply-input') as HTMLTextAreaElement).value).toBe('Half a reply')
    expect(drawn().length).toBeLessThan(60)
  })

  it('gives the keyboard to a thread selected while the keyboard is in the list, drawing it first', () => {
    render(<Harness />)
    act(() => threadEl('t0')!.focus())
    act(() => selectOutside('t1800'))
    expect(document.activeElement).toBe(threadEl('t1800'))
    expect(threadEl('t1800')!.hasAttribute('data-selected')).toBe(true)
    expect(scroller().scrollTop).toBeGreaterThan(100_000)
  })

  it('moves between threads with Up, Down, Home and End across the drawn window', () => {
    render(<Harness />)
    act(() => threadEl('t0')!.focus())
    const lastDrawn = Number(drawnIds().at(-1)!.slice(1))
    for (let at = 1; at <= lastDrawn + 3; at++) {
      key(document.activeElement!, 'ArrowDown')
      expect(document.activeElement).toBe(threadEl(`t${at}`))
    }
    key(document.activeElement!, 'End')
    expect(document.activeElement).toBe(threadEl('t1999'))
    expect(threadEl('t1999')!.parentElement!.getAttribute('aria-posinset')).toBe('2000')
    expect(threadEl('t0')).toBeNull()
    key(document.activeElement!, 'ArrowUp')
    expect(document.activeElement).toBe(threadEl('t1998'))
    // Down at the end stays.
    key(threadEl('t1998')!, 'ArrowDown')
    key(document.activeElement!, 'ArrowDown')
    expect(document.activeElement).toBe(threadEl('t1999'))
    key(document.activeElement!, 'Home')
    expect(document.activeElement).toBe(threadEl('t0'))
    expect(threadEl('t1999')).toBeNull()
    // In a field the keys are the field's.
    const event = key(threadEl('t0')!.querySelector('button')!, 'ArrowDown')
    expect(event.defaultPrevented).toBe(false)
  })

  it('takes Tab on from the last thread drawn to the next one, and Shift+Tab back from the first', () => {
    render(<Harness />)
    const lastDrawn = Number(drawnIds().at(-1)!.slice(1))
    const lastRow = threadEl(`t${lastDrawn}`)!.parentElement!
    const end = tabbables(lastRow).at(-1)!
    act(() => end.focus())
    expect(threadEl(`t${lastDrawn + 1}`)).toBeNull()
    expect(key(end, 'Tab').defaultPrevented).toBe(true)
    // The next thread's first stop is the thread itself (it takes Enter).
    expect(document.activeElement).toBe(threadEl(`t${lastDrawn + 1}`))
    // Tab inside a thread is the browser's.
    const inside = tabbables(threadEl(`t${lastDrawn + 1}`)!.parentElement!)
    expect(key(inside[0], 'Tab').defaultPrevented).toBe(false)
    // Scrolled down: Shift+Tab on the first thread drawn goes to the one above, drawn first.
    scrollTo(150_000)
    const firstDrawn = Number(drawnIds()[0]!.slice(1))
    const firstThread = threadEl(`t${firstDrawn}`)!
    act(() => firstThread.focus())
    expect(threadEl(`t${firstDrawn - 1}`)).toBeNull()
    expect(key(firstThread, 'Tab', { shiftKey: true }).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(tabbables(threadEl(`t${firstDrawn - 1}`)!.parentElement!).at(-1))
  })

  it('keeps the threads in view where they were when threads above them are measured taller', () => {
    const tall = { value: 120 }
    const rect = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const height = this.classList.contains('kui-comments-item') ? tall.value : 0
      return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: height, width: 0, height, toJSON: () => ({}) } as DOMRect
    }
    try {
      render(<Harness />)
      scrollTo(90_000)
      /** Each drawn thread's top in the list, from the spacers and the threads before it (10 px apart). */
      const tops = () => {
        const found = new Map<string, number>()
        let y = 0
        for (const child of listEl().children as HTMLCollectionOf<HTMLElement>) {
          if (child.classList.contains('kui-comments-spacer')) y += parseFloat(child.style.height) + 10
          else {
            found.set(child.querySelector<HTMLElement>('[data-thread]')!.dataset.thread!, y)
            y += tall.value + 10
          }
        }
        return found
      }
      const top = scroller().scrollTop
      const before = tops()
      const anchor = [...before].find(([, y]) => y + tall.value > top)![0]
      const offset = before.get(anchor)! - top
      // Every thread drawn grows; the ones above the view move what is in view, and the scroll follows.
      tall.value = 180
      act(() => root!.render(<Harness />))
      const after = tops()
      expect(scroller().scrollTop).toBeGreaterThan(top)
      expect(after.get(anchor)! - scroller().scrollTop).toBe(offset)
    } finally {
      HTMLElement.prototype.getBoundingClientRect = rect
    }
  })
})

describe('CommentsPanel with 2,000 threads whose comments carry mentions (office-comments-1214 N1)', () => {
  /** Every fifth thread mentions Cy (by id, in `mentions`); the others mention Bo. */
  const MENTIONING: CommentThreadData[] = BIG.map((thread, at) => {
    const [first, ...rest] = thread.comments
    const name = at % 5 === 0 ? 'Cy' : 'Bo'
    const body = `@${name} ${first.body}`
    return { ...thread, comments: [{ ...first, body, mentions: [{ person: `user:${name.toLowerCase()}`, name, start: 0, length: name.length + 1 }] }, ...rest] }
  })

  it('lists under Mine the threads that mention the person, windowed, each mention marked', () => {
    render(<Harness threads={MENTIONING} me="user:cy" />)
    measure('filter: mine by mentions', () => act(() => byTest('comments-panel-filter-mine')!.click()))
    expect(byTest('comments-panel-count')?.textContent).toBe('400')
    expect(scroller().hasAttribute('data-virtual')).toBe(true)
    expect(drawn().length).toBeGreaterThan(0)
    expect(drawn().length).toBeLessThan(60)
    expect(drawnIds().every((id) => Number(id!.slice(1)) % 5 === 0)).toBe(true)
    const marks = drawn().map((thread) => thread.querySelector('.kui-comment-mention')?.getAttribute('aria-label'))
    expect(marks.every((mark) => mark === 'Mention: Cy')).toBe(true)
    scrollTo(40_000)
    expect(drawnIds()[0]).not.toBe('t0')
    expect(drawn().every((thread) => thread.querySelector('.kui-comment-mention')?.textContent === '@Cy')).toBe(true)
  })
})

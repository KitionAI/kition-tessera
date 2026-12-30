// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStrings, StringsProvider, TESSERA_CATALOGS } from './context'
import { CommentComposer, CommentMarker, CommentsPanel, CommentThread, MenuItem, type CommentAnchor, type CommentFilter, type CommentsPanelProps, type CommentThreadData } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const here = dirname(fileURLToPath(import.meta.url))
const nativeTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!

let root: Root | null = null
let host: HTMLDivElement | null = null
afterEach(() => {
  if (root) act(() => root!.unmount())
  root = null
  host?.remove()
  host = null
  document.body.innerHTML = ''
})

function render(node: ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
}

const byTest = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const allByTest = (id: string) => [...document.querySelectorAll(`[data-testid="${id}"]`)] as HTMLElement[]
const press = (element: Element | null) => act(() => (element as HTMLElement).click())
function type(field: HTMLTextAreaElement, text: string) {
  act(() => {
    nativeTextareaValue.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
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

const time = (created: string) => created.slice(11, 16)

const THREADS: CommentThreadData[] = [
  {
    id: 't1',
    anchor: { ids: ['shape-1'], label: 'Slide 2' },
    resolved: false,
    comments: [
      { id: 'c1', author: 'user:ann', name: 'Ann', body: 'Make the title larger', created: '2026-12-01T09:15:00Z' },
      { id: 'c2', author: 'user:bo', name: 'Bo', body: 'Done', created: '2026-12-01T09:20:00Z', edited: '2026-12-01T09:21:00Z' },
    ],
  },
  {
    id: 't2',
    anchor: { ids: ['p-7'], field: 'text', range: { start: 4, end: 12 }, quote: 'quarterly results', label: 'Page 3' },
    resolved: true,
    comments: [{ id: 'c3', author: 'user:bo', name: 'Bo', body: 'Check the figure', created: '2026-12-01T10:00:00Z' }],
  },
  {
    id: 't3',
    anchor: { ids: ['gone'], quote: 'an old paragraph', label: 'Page 1' },
    resolved: false,
    comments: [{ id: 'c4', author: 'user:ann', name: 'Ann', body: 'Cut this?', created: '2026-12-01T11:00:00Z' }],
  },
]

describe('CommentMarker', () => {
  it('draws a pin with the author’s initial, or the count of threads at one place (CM-C8)', () => {
    const onPress = vi.fn()
    render(
      <>
        <CommentMarker variant="pin" name="ann" onPress={onPress} testId="one" />
        <CommentMarker variant="pin" name="Ann" count={3} testId="many" />
      </>,
    )
    const one = byTest('one')!
    expect(one.tagName).toBe('BUTTON')
    expect(one.dataset.variant).toBe('pin')
    expect(one.textContent).toBe('A')
    expect(one.getAttribute('aria-label')).toBe('Comment by ann')
    expect(byTest('many')!.textContent).toBe('3')
    expect(byTest('many')!.getAttribute('aria-label')).toBe('3 comments')
    press(one)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('marks resolved and selected markers, and does not pass the press to the content under it', () => {
    const under = vi.fn()
    render(
      <div onClick={under}>
        <CommentMarker variant="pin" initial="B" resolved selected label="Bo's comment" testId="pin" />
      </div>,
    )
    const pin = byTest('pin')!
    expect(pin.hasAttribute('data-resolved')).toBe(true)
    expect(pin.hasAttribute('data-selected')).toBe(true)
    expect(pin.getAttribute('aria-pressed')).toBe('true')
    expect(pin.getAttribute('aria-label')).toBe("Bo's comment")
    press(pin)
    expect(under).not.toHaveBeenCalled()
  })

  it('draws a range as a tint with a flag at its start, and a cell as a corner triangle', () => {
    const onPress = vi.fn()
    render(
      <>
        <CommentMarker variant="range" name="Ann" onPress={onPress} testId="range">
          quarterly results
        </CommentMarker>
        <CommentMarker variant="range" name="Ann" testId="flag" />
        <CommentMarker variant="cell" name="Ann" testId="cell" />
      </>,
    )
    const range = byTest('range')!
    expect(range.firstElementChild).toBe(byTest('range-flag'))
    expect(range.querySelector('.kui-comment-tint')?.textContent).toBe('quarterly results')
    press(range.querySelector('.kui-comment-tint'))
    press(byTest('range-flag'))
    expect(onPress).toHaveBeenCalledTimes(2)
    expect(byTest('flag')!.querySelector('.kui-comment-tint')).toBeNull()
    expect(byTest('cell')!.dataset.variant).toBe('cell')
    expect(byTest('cell')!.textContent).toBe('')
  })
})

describe('CommentComposer', () => {
  it('breaks the line on Enter, sends on Mod+Enter and on Send, cancels on Escape (CM-C9)', () => {
    const onSubmit = vi.fn()
    const onCancel = vi.fn()
    render(<CommentComposer onSubmit={onSubmit} onCancel={onCancel} cancelButton />)
    const field = byTest('comment-composer-input') as HTMLTextAreaElement
    type(field, '  First line  ')
    // Enter is the field's own new line.
    expect(key(field, 'Enter').defaultPrevented).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()
    key(field, 'Enter', { metaKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('First line')
    expect(field.value).toBe('')
    type(field, 'Second')
    key(field, 'Enter', { ctrlKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('Second')
    // The Send button, after Cancel.
    expect([...byTest('comment-composer')!.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Cancel', 'Send'])
    type(field, 'Third')
    press(byTest('comment-composer-send'))
    expect(onSubmit).toHaveBeenLastCalledWith('Third')
    key(field, 'Escape')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('sends nothing empty, and nothing while an input method composes', () => {
    const onSubmit = vi.fn()
    render(<CommentComposer onSubmit={onSubmit} />)
    const field = byTest('comment-composer-input') as HTMLTextAreaElement
    key(field, 'Enter', { metaKey: true })
    type(field, '   ')
    key(field, 'Enter', { metaKey: true })
    expect((byTest('comment-composer-send') as HTMLButtonElement).disabled).toBe(true)
    type(field, '批注')
    key(field, 'Enter', { metaKey: true, isComposing: true })
    expect(onSubmit).not.toHaveBeenCalled()
    press(byTest('comment-composer-send'))
    expect(onSubmit).toHaveBeenCalledWith('批注')
  })
})

describe('CommentThread', () => {
  it('shows each comment’s author, time and text, and the person’s own actions only on their comments', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" formatTime={time} onReply={() => undefined} onEdit={() => undefined} onDelete={() => undefined} onResolve={() => undefined} />)
    const comments = allByTest('comment-thread-comment')
    expect(comments.map((comment) => comment.querySelector('.kui-comment-author')?.textContent)).toEqual(['Ann', 'Bo'])
    expect(comments.map((comment) => comment.querySelector('time')?.textContent)).toEqual(['09:15', '09:20'])
    expect(allByTest('comment-thread-body').map((body) => body.textContent)).toEqual(['Make the title larger', 'Done'])
    expect(comments[1].querySelector('.kui-comment-edited')?.textContent).toBe('(edited)')
    // Edit and delete on Ann's comment only; resolve on the thread's first comment.
    expect(comments[0].querySelector('[data-testid="comment-thread-edit"]')).not.toBeNull()
    expect(comments[0].querySelector('[data-testid="comment-thread-delete"]')).not.toBeNull()
    expect(comments[1].querySelector('[data-testid="comment-thread-edit"]')).toBeNull()
    expect(comments[1].querySelector('[data-testid="comment-thread-delete"]')).toBeNull()
    expect(allByTest('comment-thread-resolve')).toHaveLength(1)
    expect(byTest('comment-thread-reply-input')).not.toBeNull()
  })

  it('replies, resolves, reopens and deletes through its callbacks', () => {
    const onReply = vi.fn()
    const onResolve = vi.fn()
    const onDelete = vi.fn()
    render(<CommentThread thread={THREADS[0]} me="user:ann" onReply={onReply} onResolve={onResolve} onDelete={onDelete} />)
    const field = byTest('comment-thread-reply-input') as HTMLTextAreaElement
    expect(field.placeholder).toBe('Reply…')
    type(field, 'Thanks')
    key(field, 'Enter', { ctrlKey: true })
    expect(onReply).toHaveBeenCalledWith('Thanks')
    expect(byTest('comment-thread-resolve')?.getAttribute('aria-label')).toBe('Resolve')
    press(byTest('comment-thread-resolve'))
    expect(onResolve).toHaveBeenCalledWith(true)
    press(byTest('comment-thread-delete'))
    expect(onDelete).toHaveBeenCalledWith('c1')
    act(() => root!.unmount())
    render(<CommentThread thread={THREADS[1]} me="user:bo" onReply={onReply} onResolve={onResolve} />)
    expect(byTest('comment-thread-resolve')?.getAttribute('aria-label')).toBe('Reopen')
    press(byTest('comment-thread-resolve'))
    expect(onResolve).toHaveBeenLastCalledWith(false)
    // A resolved thread takes no replies until it is reopened.
    expect(byTest('comment-thread-reply-input')).toBeNull()
  })

  it('edits the person’s own comment in place: Mod+Enter saves, Escape keeps the text and the thread open', () => {
    const onEdit = vi.fn()
    const onClose = vi.fn()
    render(<CommentThread thread={THREADS[0]} me="user:ann" onEdit={onEdit} onClose={onClose} onReply={() => undefined} />)
    press(byTest('comment-thread-edit'))
    const editor = byTest('comment-thread-editor-input') as HTMLTextAreaElement
    expect(editor.value).toBe('Make the title larger')
    expect(document.activeElement).toBe(editor)
    key(editor, 'Escape')
    expect(byTest('comment-thread-editor-input')).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
    expect(onEdit).not.toHaveBeenCalled()
    press(byTest('comment-thread-edit'))
    const again = byTest('comment-thread-editor-input') as HTMLTextAreaElement
    type(again, 'Make the title much larger')
    key(again, 'Enter', { metaKey: true })
    expect(onEdit).toHaveBeenCalledWith('c1', 'Make the title much larger')
    expect(byTest('comment-thread-editor-input')).toBeNull()
  })

  it('closes on Escape (CM-C9)', () => {
    const onClose = vi.fn()
    render(<CommentThread thread={THREADS[0]} me="user:ann" onClose={onClose} onReply={() => undefined} autoFocus />)
    const field = byTest('comment-thread-reply-input') as HTMLTextAreaElement
    expect(document.activeElement).toBe(field)
    key(field, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('writes nothing when the person cannot comment', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" canComment={false} onReply={() => undefined} onDelete={() => undefined} onEdit={() => undefined} onResolve={() => undefined} />)
    expect(byTest('comment-thread-reply-input')).toBeNull()
    expect(byTest('comment-thread-delete')).toBeNull()
    expect(byTest('comment-thread-edit')).toBeNull()
    expect(byTest('comment-thread-resolve')).toBeNull()
  })

  it('shows the first comment and the count of replies in its compact form', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" compact onReply={() => undefined} />)
    expect(allByTest('comment-thread-comment')).toHaveLength(1)
    expect(byTest('comment-thread-replies')?.textContent).toBe('1 reply')
    expect(byTest('comment-thread-reply-input')).toBeNull()
  })

  it('shows mentions and reactions only when the host gives the document’s people (CM-C11)', () => {
    const reactions = () => <span data-testid="reactions">+1</span>
    const mentions = (insert: (text: string) => void) => (
      <button type="button" data-testid="mention" onClick={() => insert('@Bo ')}>
        @
      </button>
    )
    render(<CommentThread thread={THREADS[0]} me="user:ann" onReply={() => undefined} renderReactions={reactions} renderMentions={mentions} />)
    expect(byTest('reactions')).toBeNull()
    expect(byTest('mention')).toBeNull()
    act(() => root!.unmount())
    render(<CommentThread thread={THREADS[0]} me="user:ann" onReply={() => undefined} renderReactions={reactions} renderMentions={mentions} people={[{ id: 'user:bo', name: 'Bo' }]} />)
    expect(allByTest('reactions')).toHaveLength(2)
    press(byTest('mention'))
    expect((byTest('comment-thread-reply-input') as HTMLTextAreaElement).value).toBe('@Bo ')
  })
})

type PanelHarnessProps = Partial<CommentsPanelProps> & { onPick?: (id: string | null) => void }

function PanelHarness({ onPick, ...props }: PanelHarnessProps) {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <CommentsPanel
      threads={THREADS}
      me="user:ann"
      selected={selected}
      onSelect={(id) => {
        onPick?.(id)
        setSelected(id)
      }}
      formatTime={time}
      defaultFilter="open"
      {...props}
    />
  )
}

describe('CommentsPanel', () => {
  it('has the title "Comments" with the count, a filter of open threads at first, and Previous and Next (CM-C10)', () => {
    render(<PanelHarness />)
    const panel = byTest('comments-panel')!
    expect(panel.tagName).toBe('ASIDE')
    expect(panel.dataset.side).toBe('right')
    expect(panel.style.width).toBe('320px')
    expect(panel.querySelector('.kui-panel-header')?.textContent).toContain('Comments')
    expect(byTest('comments-panel-count')?.textContent).toBe('2')
    expect([...byTest('comments-panel-filter')!.querySelectorAll('button')].map((button) => [button.textContent, button.getAttribute('aria-pressed')])).toEqual([
      ['Open', 'true'],
      ['Resolved', 'false'],
      ['All', 'false'],
    ])
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t1', 't3'])
    expect(byTest('comments-panel-previous')?.getAttribute('aria-label')).toBe('Previous Comment')
    expect(byTest('comments-panel-next')?.getAttribute('aria-label')).toBe('Next Comment')
  })

  it('filters open, resolved and all threads', () => {
    const changes: CommentFilter[] = []
    render(<PanelHarness onFilterChange={(filter) => changes.push(filter)} />)
    press(byTest('comments-panel-filter-resolved'))
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t2'])
    expect(byTest('comments-panel-count')?.textContent).toBe('1')
    press(byTest('comments-panel-filter-all'))
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t1', 't2', 't3'])
    expect(changes).toEqual(['resolved', 'all'])
  })

  it('goes to the next and previous thread of the list, round', () => {
    const picked: (string | null)[] = []
    render(<PanelHarness onPick={(id) => picked.push(id)} />)
    press(byTest('comments-panel-next'))
    press(byTest('comments-panel-next'))
    press(byTest('comments-panel-next'))
    press(byTest('comments-panel-previous'))
    expect(picked).toEqual(['t1', 't3', 't1', 't3'])
  })

  it('lists threads compact and draws the selected one whole, with its reply field', () => {
    const onReply = vi.fn()
    render(<PanelHarness onReply={onReply} />)
    const [first] = allByTest('comments-panel-thread')
    expect(first.hasAttribute('data-compact')).toBe(true)
    expect(first.querySelector('[data-testid="comments-panel-thread-anchor"]')?.textContent).toBe('Slide 2')
    press(first)
    const selected = document.querySelector('[data-thread="t1"]') as HTMLElement
    expect(selected.hasAttribute('data-selected')).toBe(true)
    expect(selected.hasAttribute('data-compact')).toBe(false)
    const field = byTest('comments-panel-thread-reply-input') as HTMLTextAreaElement
    type(field, 'On it')
    key(field, 'Enter', { metaKey: true })
    expect(onReply).toHaveBeenCalledWith('t1', 'On it')
  })

  it('keeps a thread whose place is gone, with its quote and label (CM-C4)', () => {
    render(<PanelHarness isOrphaned={(thread) => thread.id === 't3'} />)
    const orphan = document.querySelector('[data-thread="t3"]') as HTMLElement
    expect(orphan.hasAttribute('data-orphaned')).toBe(true)
    const anchor = orphan.querySelector('[data-testid="comments-panel-thread-anchor"]')!
    expect(anchor.querySelector('.kui-comment-anchor-label')?.textContent).toBe('Page 1')
    expect(anchor.querySelector('q')?.textContent).toBe('an old paragraph')
    expect(orphan.querySelector('[data-testid="comments-panel-thread-orphaned"]')?.textContent).toBe('Its place was deleted')
  })

  it('says so in one sentence when there are no comments, with a New Comment button (CM-C10)', () => {
    const onNew = vi.fn()
    render(<CommentsPanel threads={[]} me="user:ann" onNew={onNew} />)
    const panel = byTest('comments-panel')!
    expect(panel.querySelector('.kui-empty-title')?.textContent).toBe('No comments yet. Select something and add one.')
    expect(byTest('comments-panel-empty-new')?.textContent).toBe('New Comment')
    press(byTest('comments-panel-empty-new'))
    expect(onNew).toHaveBeenCalledTimes(1)
    expect(byTest('comments-panel-count')?.textContent).toBe('0')
  })

  it('says when the filter leaves nothing', () => {
    render(<CommentsPanel threads={[THREADS[1]]} me="user:ann" defaultFilter="open" />)
    expect(byTest('comments-panel-none')?.textContent).toBe('No open comments.')
  })

  it('starts a thread at the anchor the kit gives, and cancels it on Escape', () => {
    const onAdd = vi.fn()
    const onCancelNew = vi.fn()
    const anchor = { ids: ['cell-B4'], label: 'B4' }
    render(<CommentsPanel threads={[]} me="user:ann" newThread={anchor} onAdd={onAdd} onCancelNew={onCancelNew} />)
    expect(byTest('comments-panel-new-thread')?.textContent).toContain('B4')
    const field = byTest('comments-panel-composer-input') as HTMLTextAreaElement
    expect(document.activeElement).toBe(field)
    type(field, 'Is this total right?')
    key(field, 'Enter', { metaKey: true })
    expect(onAdd).toHaveBeenCalledWith(anchor, 'Is this total right?')
    key(field, 'Escape')
    expect(onCancelNew).toHaveBeenCalledTimes(1)
  })

  it('keeps the one field and what is typed in it when the place comes as another newThread, and closes it without one', () => {
    const onAdd = vi.fn()
    const draw = (newThread: CommentAnchor | null) => <CommentsPanel threads={[]} me="user:ann" newThread={newThread} onAdd={onAdd} onCancelNew={() => undefined} />
    const field = () => byTest('comments-panel-composer-input') as HTMLTextAreaElement
    render(draw({}))
    type(field(), 'Typed before the place came')
    const place = { ids: ['cell-B4'], label: 'B4' }
    act(() => root!.render(draw(place)))
    expect(allByTest('comments-panel-composer-input')).toHaveLength(1)
    expect(field().value).toBe('Typed before the place came')
    expect(byTest('comments-panel-new-thread')?.textContent).toContain('B4')
    key(field(), 'Enter', { metaKey: true })
    expect(onAdd.mock.calls).toEqual([[place, 'Typed before the place came']])
    act(() => root!.render(draw(null)))
    expect(allByTest('comments-panel-composer-input')).toHaveLength(0)
  })

  it('takes its labels from the editor’s strings', () => {
    render(
      <StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
        <PanelHarness />
      </StringsProvider>,
    )
    expect(byTest('comments-panel')!.querySelector('.kui-panel-header')?.textContent).toContain('批注')
    expect([...byTest('comments-panel-filter')!.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['未解决', '已解决', '全部'])
  })

  it('knows no host and no engine: it imports React and Tessera only', () => {
    const source = readFileSync(join(here, 'Comments.tsx'), 'utf8')
    const imports = ts.preProcessFile(source, true, true).importedFiles.map((file) => file.fileName)
    for (const name of imports) expect(name === 'react' || name.startsWith('./') || name === '@kition/tessera/icons/react', name).toBe(true)
  })
})

describe('Comments: policies, the kit’s own actions, the filter at first, and selection from outside', () => {
  it('lets a policy decide who edits and deletes; own comments only by default', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" onEdit={() => undefined} onDelete={() => undefined} canEdit={() => false} canDelete={(comment) => comment.author === 'user:bo'} />)
    const comments = allByTest('comment-thread-comment')
    expect(byTest('comment-thread-edit')).toBeNull()
    expect(comments[0].querySelector('[data-testid="comment-thread-delete"]')).toBeNull()
    expect(comments[1].querySelector('[data-testid="comment-thread-delete"]')).not.toBeNull()
  })

  it('passes the policies through the panel', () => {
    const onDelete = vi.fn()
    render(<CommentsPanel threads={THREADS} me="user:zed" selected="t1" canDelete={() => true} onDelete={onDelete} />)
    const deletes = allByTest('comments-panel-thread-delete')
    expect(deletes.length).toBeGreaterThan(1)
    press(deletes[0])
    expect(onDelete).toHaveBeenCalledWith('t1', 'c1')
  })

  it('draws the kit’s thread actions after Resolve, and its menu on a right-click and on More', () => {
    const onPin = vi.fn()
    const onSelect = vi.fn()
    render(
      <CommentThread
        thread={THREADS[0]}
        me="user:ann"
        onSelect={onSelect}
        onResolve={() => undefined}
        threadActions={(thread) => <button type="button" data-testid="go" onClick={() => onPin(thread.id)} />}
        threadMenu={(thread) => <MenuItem label="Copy Link" onSelect={() => onPin(`link:${thread.id}`)} testId="copy-link" />}
      />,
    )
    const tools = allByTest('comment-thread-comment')[0].querySelector('.kui-comment-tools')!
    const order = [...tools.querySelectorAll('[data-testid]')].map((element) => element.getAttribute('data-testid'))
    expect(order.indexOf('comment-thread-resolve')).toBeLessThan(order.indexOf('go'))
    press(byTest('go'))
    expect(onPin).toHaveBeenLastCalledWith('t1')
    expect(onSelect).not.toHaveBeenCalled()
    act(() => {
      byTest('comment-thread-body')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 30 }))
    })
    expect(byTest('comment-thread-menu')).not.toBeNull()
    press(byTest('copy-link'))
    expect(onPin).toHaveBeenLastCalledWith('link:t1')
    expect(byTest('comment-thread-menu')).toBeNull()
    press(byTest('comment-thread-more'))
    expect(byTest('comment-thread-more-menu')).not.toBeNull()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('has no More button and no menu without threadMenu', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" />)
    expect(byTest('comment-thread-more')).toBeNull()
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    act(() => {
      byTest('comment-thread-body')!.dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(false)
  })

  it('passes the kit’s actions and menu through the panel, per thread', () => {
    render(<CommentsPanel threads={THREADS} me="user:ann" threadActions={(thread) => <span data-testid={`act-${thread.id}`} />} threadMenu={() => <MenuItem label="Copy Link" onSelect={() => undefined} />} />)
    expect(byTest('act-t1')).not.toBeNull()
    expect(byTest('act-t2')).not.toBeNull()
    expect(allByTest('comments-panel-thread-more')).toHaveLength(3)
  })

  it('lists all threads at first, so a file whose threads are resolved does not look empty; defaultFilter chooses', () => {
    render(<CommentsPanel threads={[THREADS[1]]} me="user:ann" />)
    expect(byTest('comments-panel-filter-all')?.getAttribute('aria-pressed')).toBe('true')
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t2'])
    act(() => root!.unmount())
    render(<CommentsPanel threads={THREADS} me="user:ann" defaultFilter="resolved" />)
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t2'])
  })

  it('scrolls a thread selected from outside into view, and shows it when the filter hides it', () => {
    const scrolled: string[] = []
    const scroll = vi.fn(function (this: HTMLElement) {
      scrolled.push(this.dataset.thread ?? '')
    })
    ;(HTMLElement.prototype as unknown as { scrollIntoView: unknown }).scrollIntoView = scroll
    try {
      const changes: CommentFilter[] = []
      function Outside({ selected }: { selected: string | null }) {
        return <CommentsPanel threads={THREADS} me="user:ann" selected={selected} defaultFilter="open" onFilterChange={(filter) => changes.push(filter)} />
      }
      render(<Outside selected={null} />)
      expect(scroll).not.toHaveBeenCalled()
      act(() => root!.render(<Outside selected="t3" />))
      expect(scrolled.at(-1)).toBe('t3')
      expect(document.querySelector('[data-thread="t3"]')?.hasAttribute('data-selected')).toBe(true)
      // t2 is resolved: the open filter hides it, so the panel shows all threads and scrolls to it.
      act(() => root!.render(<Outside selected="t2" />))
      expect(changes).toEqual(['all'])
      expect(document.querySelector('[data-thread="t2"]')?.hasAttribute('data-selected')).toBe(true)
      expect(scrolled.at(-1)).toBe('t2')
    } finally {
      delete (HTMLElement.prototype as unknown as { scrollIntoView?: unknown }).scrollIntoView
    }
  })
})

describe('Comments: activating a thread or a comment', () => {
  const dblclick = (element: Element) => act(() => void element.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })))

  it('activates the thread or the comment double-clicked, and the thread on Enter', () => {
    const onActivate = vi.fn()
    render(<CommentThread thread={THREADS[0]} me="user:ann" onActivate={onActivate} onReply={() => undefined} />)
    const thread = byTest('comment-thread')!
    expect(thread.tabIndex).toBe(0)
    dblclick(allByTest('comment-thread-body')[1])
    expect(onActivate).toHaveBeenLastCalledWith(THREADS[0], THREADS[0].comments[1])
    dblclick(thread)
    expect(onActivate).toHaveBeenLastCalledWith(THREADS[0], undefined)
    key(thread, 'Enter')
    expect(onActivate).toHaveBeenCalledTimes(3)
    // A double-click or Enter in the reply field is the field's.
    const field = byTest('comment-thread-reply-input')!
    dblclick(field)
    key(field, 'Enter')
    expect(onActivate).toHaveBeenCalledTimes(3)
  })

  it('does nothing on a double-click without onActivate, and is not in the tab order', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" />)
    const thread = byTest('comment-thread')!
    expect(thread.hasAttribute('tabindex')).toBe(false)
    const event = new MouseEvent('dblclick', { bubbles: true, cancelable: true })
    act(() => void thread.dispatchEvent(event))
    expect(event.defaultPrevented).toBe(false)
  })

  it('passes onActivate through the panel, for compact rows too', () => {
    const onActivate = vi.fn()
    render(<CommentsPanel threads={THREADS} me="user:ann" onActivate={onActivate} />)
    const row = document.querySelector('[data-thread="t2"]')!
    expect(row.hasAttribute('data-compact')).toBe(true)
    dblclick(row.querySelector('[data-testid="comments-panel-thread-body"]')!)
    expect(onActivate).toHaveBeenCalledWith(THREADS[1], THREADS[1].comments[0])
  })
})

describe('CommentsPanel: more filters, a sort and a search, only when asked for', () => {
  const UNREAD = ['t3']

  it('looks as before without them: three filters, no sort, no search', () => {
    render(<CommentsPanel threads={THREADS} me="user:ann" />)
    expect([...byTest('comments-panel-filter')!.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Open', 'Resolved', 'All'])
    expect(byTest('comments-panel-sort')).toBeNull()
    expect(byTest('comments-panel-search')).toBeNull()
  })

  it('lists the threads the person wrote in (Mine) and those not read yet (Unread)', () => {
    render(<CommentsPanel threads={THREADS} me="user:bo" filters={['all', 'mine', 'unread']} unreadIds={UNREAD} />)
    expect([...byTest('comments-panel-filter')!.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['All', 'Mine', 'Unread'])
    press(byTest('comments-panel-filter-mine'))
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t1', 't2'])
    press(byTest('comments-panel-filter-unread'))
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t3'])
  })

  it('sorts in the document’s order or newest first', () => {
    const changes: string[] = []
    render(<CommentsPanel threads={THREADS} me="user:ann" sort="position" onSortChange={(sort) => changes.push(sort)} />)
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t1', 't2', 't3'])
    act(() => root!.unmount())
    render(<CommentsPanel threads={THREADS} me="user:ann" sort="position" />)
    const select = byTest('comments-panel-sort') as HTMLSelectElement
    act(() => {
      select.value = 'newest'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    // t3's comment is the newest (11:00), then t2 (10:00), then t1 (09:20).
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t3', 't2', 't1'])
  })

  it('searches the comments’ text and their authors, and says when nothing matches', () => {
    render(<CommentsPanel threads={THREADS} me="user:ann" searchable />)
    const search = byTest('comments-panel-search') as HTMLInputElement
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(search, 'figure')
      search.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t2'])
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(search, 'bo done')
      search.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t1'])
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(search, 'zebra')
      search.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(byTest('comments-panel-none')?.textContent).toBe('No comments match.')
  })
})

describe('CommentMarker: the thread beside it, and a range over several lines', () => {
  it('opens the thread in a popover beside the marker, and closes it from inside', () => {
    const onPress = vi.fn()
    render(
      <CommentMarker variant="range" name="Ann" onPress={onPress} testId="m" renderThread={(close) => <button data-testid="inside" onClick={close} />}>
        quarterly results
      </CommentMarker>,
    )
    expect(byTest('m-popover')).toBeNull()
    press(byTest('m-flag'))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(byTest('m-popover')).not.toBeNull()
    expect(byTest('m-flag')?.getAttribute('aria-expanded')).toBe('true')
    press(byTest('inside'))
    expect(byTest('m-popover')).toBeNull()
    // A press on the tinted text opens it too.
    press(byTest('m')!.querySelector('.kui-comment-tint'))
    expect(byTest('m-popover')).not.toBeNull()
  })

  it('takes the popover’s open state from the kit', () => {
    const onThreadOpenChange = vi.fn()
    render(<CommentMarker variant="pin" name="Ann" testId="p" threadOpen renderThread={() => <span data-testid="thread" />} onThreadOpenChange={onThreadOpenChange} />)
    expect(byTest('thread')).not.toBeNull()
    press(byTest('p'))
    expect(onThreadOpenChange).toHaveBeenCalledWith(false)
  })

  it('draws a tint per rectangle and the flag at the first one’s start', () => {
    const onPress = vi.fn()
    render(
      <CommentMarker
        variant="range"
        name="Ann"
        onPress={onPress}
        testId="r"
        rects={[
          { x: 120, y: 40, width: 300, height: 16 },
          { x: 20, y: 58, width: 140, height: 16 },
        ]}
      />,
    )
    const first = byTest('r-rect-0')!
    expect([first.style.left, first.style.top, first.style.width, first.style.height]).toEqual(['120px', '40px', '300px', '16px'])
    expect(byTest('r-rect-1')!.style.left).toBe('20px')
    expect([byTest('r-flag')!.style.left, byTest('r-flag')!.style.top]).toEqual(['120px', '30px'])
    press(byTest('r-rect-1'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})


describe('Comments: mentions in Mine, a search over the anchor, and names after @ (kc-tessera7)', () => {
  const PEOPLE = [
    { id: 'user:ann', name: 'Ann' },
    { id: 'user:bo', name: 'Bo' },
    { id: 'user:cy', name: 'Cy Lane' },
  ]
  const MENTIONED: CommentThreadData[] = [
    ...THREADS,
    { id: 't4', anchor: { ids: ['frame-9'], label: 'Login screen' }, resolved: false, comments: [{ id: 'c5', author: 'user:ann', name: 'Ann', body: '@Cy Lane can you check the spacing?', created: '2026-12-01T12:00:00Z' }] },
    { id: 't5', anchor: { ids: ['frame-10'] }, resolved: false, comments: [{ id: 'c6', author: 'user:ann', name: 'Ann', body: '@Cy Lanes is another person', created: '2026-12-01T12:10:00Z' }] },
  ]
  const field = (id: string) => byTest(id) as HTMLTextAreaElement
  const names = () => [...document.querySelectorAll('[data-testid="comment-composer-people"] [role="option"]')].map((row) => row.textContent)

  it('lists under Mine the threads that mention the person by the name the host gives', () => {
    render(<CommentsPanel threads={MENTIONED} me="user:cy" people={PEOPLE} filters={['all', 'mine']} />)
    press(byTest('comments-panel-filter-mine'))
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t4'])
  })

  it('lists under Mine only the threads the person wrote in without the document’s people', () => {
    render(<CommentsPanel threads={MENTIONED} me="user:cy" filters={['all', 'mine']} />)
    press(byTest('comments-panel-filter-mine'))
    expect(byTest('comments-panel-none')?.textContent).toBe('No comments match.')
  })

  it('searches the anchor’s label and quote too (a frame’s name)', () => {
    render(<CommentsPanel threads={MENTIONED} me="user:ann" searchable />)
    const search = byTest('comments-panel-search') as HTMLInputElement
    const find = (text: string) =>
      act(() => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(search, text)
        search.dispatchEvent(new Event('input', { bubbles: true }))
      })
    find('login')
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t4'])
    find('quarterly')
    expect(allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)).toEqual(['t2'])
  })

  it('offers the people whose name holds what follows @, and writes the chosen name in its place', () => {
    const onSubmit = vi.fn()
    render(<CommentComposer people={PEOPLE} onSubmit={onSubmit} />)
    const input = field('comment-composer-input')
    act(() => input.focus())
    type(input, 'Thanks @')
    expect(names()).toEqual(['Ann', 'Bo', 'Cy Lane'])
    expect(byTest('comment-composer-people')?.getAttribute('aria-label')).toBe('Mention')
    type(input, 'Thanks @la')
    expect(names()).toEqual(['Cy Lane'])
    key(input, 'Enter')
    expect(input.value).toBe('Thanks @Cy Lane ')
    expect(input.selectionStart).toBe('Thanks @Cy Lane '.length)
    expect(byTest('comment-composer-people')).toBeNull()
    // Enter went to the list, not the field: nothing was sent.
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('moves through the people with Down, takes Tab, and keeps the text on Escape', () => {
    const onCancel = vi.fn()
    render(<CommentComposer people={PEOPLE} onSubmit={() => undefined} onCancel={onCancel} />)
    const input = field('comment-composer-input')
    act(() => input.focus())
    type(input, '@')
    key(input, 'ArrowDown')
    key(input, 'Tab')
    expect(input.value).toBe('@Bo ')
    type(input, '@Bo and @a')
    expect(names()).toEqual(['Ann', 'Cy Lane'])
    key(input, 'Escape')
    expect(byTest('comment-composer-people')).toBeNull()
    expect(input.value).toBe('@Bo and @a')
    // The first Escape closed the list only; the next one cancels.
    expect(onCancel).not.toHaveBeenCalled()
    key(input, 'Escape')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('offers nobody without the document’s people, for an @ inside a word, or when no name matches', () => {
    render(<CommentComposer onSubmit={() => undefined} />)
    type(field('comment-composer-input'), '@')
    expect(byTest('comment-composer-people')).toBeNull()
    act(() => root!.unmount())
    render(<CommentComposer people={PEOPLE} onSubmit={() => undefined} />)
    type(field('comment-composer-input'), 'mail@a')
    expect(byTest('comment-composer-people')).toBeNull()
    type(field('comment-composer-input'), '@zz')
    expect(byTest('comment-composer-people')).toBeNull()
  })

  it('offers the people in a thread’s reply field and the panel’s new thread', () => {
    render(<CommentThread thread={THREADS[0]} me="user:ann" onReply={() => undefined} people={PEOPLE} />)
    type(field('comment-thread-reply-input'), '@b')
    expect([...document.querySelectorAll('[data-testid="comment-thread-reply-people"] [role="option"]')].map((row) => row.textContent)).toEqual(['Bo'])
    act(() => root!.unmount())
    render(<CommentsPanel threads={[]} me="user:ann" people={PEOPLE} newThread={{ ids: ['x'] }} onAdd={() => undefined} />)
    type(field('comments-panel-composer-input'), '@c')
    expect([...document.querySelectorAll('[data-testid="comments-panel-composer-people"] [role="option"]')].map((row) => row.textContent)).toEqual(['Cy Lane'])
  })
})

describe('Comments: mentions recorded with who and where, and people found as typed (office-comments-1214 N1)', () => {
  const PEOPLE = [
    { id: 'user:ann', name: 'Ann' },
    { id: 'user:bo', name: 'Bo' },
    { id: 'user:cy', name: 'Cy Lane' },
  ]
  const field = (id: string) => byTest(id) as HTMLTextAreaElement
  const names = (testId = 'comment-composer') => [...document.querySelectorAll(`[data-testid="${testId}-people"] [role="option"]`)].map((row) => row.textContent)
  /** Types `text` with the caret at `caret` afterwards, as a key press or a paste leaves it. */
  function typeAt(input: HTMLTextAreaElement, text: string, caret: number) {
    act(() => {
      nativeTextareaValue.call(input, text)
      input.setSelectionRange(caret, caret)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }
  /** Types `text` (the caret after it) and picks `name` from the list of people. */
  function pick(input: HTMLTextAreaElement, text: string, name: string, testId = 'comment-composer') {
    type(input, text)
    const row = [...document.querySelectorAll<HTMLElement>(`[data-testid="${testId}-people"] [role="option"]`)].find((each) => each.textContent === name)
    press(row!)
  }

  it('records the person and the place of each name picked after @, in UTF-16 units of the text sent', () => {
    const onSubmit = vi.fn()
    render(<CommentComposer people={PEOPLE} onSubmit={onSubmit} />)
    const input = field('comment-composer-input')
    act(() => input.focus())
    pick(input, 'Thanks @la', 'Cy Lane')
    expect(input.value).toBe('Thanks @Cy Lane ')
    pick(input, 'Thanks @Cy Lane and 😀 @b', 'Bo')
    key(input, 'Enter', { metaKey: true })
    // The emoji is two UTF-16 units: Bo's mention starts at 23.
    expect(onSubmit).toHaveBeenCalledWith('Thanks @Cy Lane and 😀 @Bo', [
      { person: 'user:cy', name: 'Cy Lane', start: 7, length: 8 },
      { person: 'user:bo', name: 'Bo', start: 23, length: 3 },
    ])
    // A text without a picked name is sent alone, as before.
    type(input, 'No names @Bo ')
    key(input, 'Enter', { metaKey: true })
    expect(onSubmit.mock.calls[1]).toEqual(['No names @Bo'])
  })

  it('moves a mention when the text before it changes, keeps it when the text after it does, and drops it when its own text changes', () => {
    const onSubmit = vi.fn()
    render(<CommentComposer people={PEOPLE} onSubmit={onSubmit} />)
    const input = field('comment-composer-input')
    act(() => input.focus())
    pick(input, 'ok @b', 'Bo')
    expect(input.value).toBe('ok @Bo ')
    // Typed before it: it moves.
    typeAt(input, 'Yes ok @Bo ', 4)
    // An @ typed just before its @ (the caret says where): it moves by one.
    typeAt(input, 'Yes ok @@Bo ', 8)
    // Typed after it.
    type(input, 'Yes ok @@Bo please')
    key(input, 'Enter', { metaKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('Yes ok @@Bo please', [{ person: 'user:bo', name: 'Bo', start: 8, length: 3 }])

    pick(input, '@b', 'Bo')
    pick(input, '@Bo @c', 'Cy Lane')
    expect(input.value).toBe('@Bo @Cy Lane ')
    // A letter deleted inside Bo's mention: it is dropped; Cy Lane's moves back by one.
    typeAt(input, '@B @Cy Lane ', 2)
    // The caret after `@B` offers Bo again: Escape closes the list, then the text is sent.
    key(input, 'Escape')
    key(input, 'Enter', { metaKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('@B @Cy Lane', [{ person: 'user:cy', name: 'Cy Lane', start: 3, length: 8 }])

    // Spaces trimmed from the start move the mentions with the text.
    type(input, '   ')
    pick(input, '   @a', 'Ann')
    key(input, 'Enter', { metaKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('@Ann', [{ person: 'user:ann', name: 'Ann', start: 0, length: 4 }])

    // A name picked in place of a mention's own text replaces that mention.
    pick(input, '@a', 'Ann')
    typeAt(input, '@Ann', 4)
    pick(input, '@Ann', 'Ann')
    key(input, 'Enter', { metaKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('@Ann', [{ person: 'user:ann', name: 'Ann', start: 0, length: 4 }])
  })

  it('draws each mention marked, with its name for assistive technology, and the rest as plain text', () => {
    const thread: CommentThreadData = {
      id: 't9',
      anchor: { ids: ['x'] },
      resolved: false,
      comments: [
        {
          id: 'c9',
          author: 'user:ann',
          name: 'Ann',
          body: '<b>bold?</b> @Bo and @Cy Lane, see',
          created: '2026-12-01T12:00:00Z',
          mentions: [
            { person: 'user:cy', name: 'Cy Lane', start: 21, length: 8 },
            { person: 'user:bo', name: 'Bo', start: 13, length: 3 },
            // Out of the text, and over another mention: not drawn.
            { person: 'user:ann', name: 'Ann', start: 30, length: 40 },
            { person: 'user:ann', name: 'Ann', start: 14, length: 4 },
          ],
        },
        { id: 'c10', author: 'user:bo', name: 'Bo', body: 'Plain @Ann', created: '2026-12-01T12:05:00Z' },
      ],
    }
    render(<CommentThread thread={thread} me="user:ann" />)
    const [first, second] = allByTest('comment-thread-body')
    expect(first.textContent).toBe('<b>bold?</b> @Bo and @Cy Lane, see')
    expect(first.querySelector('b')).toBeNull()
    const marks = [...first.querySelectorAll<HTMLElement>('.kui-comment-mention')]
    expect(marks.map((mark) => [mark.textContent, mark.getAttribute('aria-label'), mark.dataset.person])).toEqual([
      ['@Bo', 'Mention: Bo', 'user:bo'],
      ['@Cy Lane', 'Mention: Cy Lane', 'user:cy'],
    ])
    expect(second.textContent).toBe('Plain @Ann')
    expect(second.querySelector('.kui-comment-mention')).toBeNull()
  })

  it('keeps a comment’s mentions through an edit, and sends none left when their text is gone', () => {
    const onEdit = vi.fn()
    const thread: CommentThreadData = {
      id: 't9',
      anchor: { ids: ['x'] },
      resolved: false,
      comments: [{ id: 'c9', author: 'user:ann', name: 'Ann', body: 'Ask @Bo', created: '2026-12-01T12:00:00Z', mentions: [{ person: 'user:bo', name: 'Bo', start: 4, length: 3 }] }],
    }
    render(<CommentThread thread={thread} me="user:ann" onEdit={onEdit} people={PEOPLE} />)
    press(byTest('comment-thread-edit'))
    const editor = field('comment-thread-editor-input')
    typeAt(editor, 'Please ask @Bo', 8)
    key(editor, 'Enter', { metaKey: true })
    expect(onEdit).toHaveBeenLastCalledWith('c9', 'Please ask @Bo', [{ person: 'user:bo', name: 'Bo', start: 11, length: 3 }])
    press(byTest('comment-thread-edit'))
    const again = field('comment-thread-editor-input')
    typeAt(again, 'Ask', 3)
    key(again, 'Enter', { metaKey: true })
    expect(onEdit).toHaveBeenLastCalledWith('c9', 'Ask', [])
    // The edit's field offers the people too, and records a name picked there.
    press(byTest('comment-thread-edit'))
    pick(field('comment-thread-editor-input'), 'Ask @Bo and @c', 'Cy Lane', 'comment-thread-editor')
    key(field('comment-thread-editor-input'), 'Enter', { metaKey: true })
    expect(onEdit).toHaveBeenLastCalledWith('c9', 'Ask @Bo and @Cy Lane', [
      { person: 'user:bo', name: 'Bo', start: 4, length: 3 },
      { person: 'user:cy', name: 'Cy Lane', start: 12, length: 8 },
    ])
  })

  it('passes the mentions of a new thread, a reply and an edit through the panel, and calls as before without any', () => {
    const onAdd = vi.fn()
    const onReply = vi.fn()
    const onEdit = vi.fn()
    const anchor = { ids: ['cell-B4'], label: 'B4' }
    render(<PanelHarness people={PEOPLE} newThread={anchor} onAdd={onAdd} onReply={onReply} onEdit={onEdit} />)
    pick(field('comments-panel-composer-input'), 'Check @b', 'Bo', 'comments-panel-composer')
    key(field('comments-panel-composer-input'), 'Enter', { metaKey: true })
    expect(onAdd).toHaveBeenLastCalledWith(anchor, 'Check @Bo', [{ person: 'user:bo', name: 'Bo', start: 6, length: 3 }])
    type(field('comments-panel-composer-input'), 'Check this')
    key(field('comments-panel-composer-input'), 'Enter', { metaKey: true })
    expect(onAdd.mock.calls[1]).toEqual([anchor, 'Check this'])

    press(allByTest('comments-panel-thread')[0])
    pick(field('comments-panel-thread-reply-input'), '@cy', 'Cy Lane', 'comments-panel-thread-reply')
    key(field('comments-panel-thread-reply-input'), 'Enter', { metaKey: true })
    expect(onReply).toHaveBeenLastCalledWith('t1', '@Cy Lane', [{ person: 'user:cy', name: 'Cy Lane', start: 0, length: 8 }])
    type(field('comments-panel-thread-reply-input'), 'Thanks')
    key(field('comments-panel-thread-reply-input'), 'Enter', { metaKey: true })
    expect(onReply.mock.calls[1]).toEqual(['t1', 'Thanks'])

    press(byTest('comments-panel-thread-edit'))
    pick(field('comments-panel-thread-editor-input'), 'Make the title larger, @b', 'Bo', 'comments-panel-thread-editor')
    key(field('comments-panel-thread-editor-input'), 'Enter', { metaKey: true })
    expect(onEdit).toHaveBeenLastCalledWith('t1', 'c1', 'Make the title larger, @Bo', [{ person: 'user:bo', name: 'Bo', start: 23, length: 3 }])
  })

  it('lists under Mine the threads whose mentions name the person, and reads the text only of comments without mentions', () => {
    const threads: CommentThreadData[] = [
      { id: 'm1', anchor: {}, resolved: false, comments: [{ id: 'k1', author: 'user:ann', body: 'Over to @Cy', created: '2026-12-01T12:00:00Z', mentions: [{ person: 'user:cy', name: 'Cy', start: 8, length: 3 }] }] },
      // The text names Cy Lane but the mentions say Bo: not Cy's.
      { id: 'm2', anchor: {}, resolved: false, comments: [{ id: 'k2', author: 'user:ann', body: '@Cy Lane and @Bo', created: '2026-12-01T12:01:00Z', mentions: [{ person: 'user:bo', name: 'Bo', start: 13, length: 3 }] }] },
      { id: 'm3', anchor: {}, resolved: false, comments: [{ id: 'k3', author: 'user:ann', body: '@Cy Lane by name only', created: '2026-12-01T12:02:00Z' }] },
      { id: 'm4', anchor: {}, resolved: false, comments: [{ id: 'k4', author: 'user:ann', body: 'Nobody', created: '2026-12-01T12:03:00Z', mentions: [] }] },
    ]
    const listed = () => allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)
    render(<CommentsPanel threads={threads} me="user:cy" people={PEOPLE} filters={['all', 'mine']} />)
    press(byTest('comments-panel-filter-mine'))
    expect(listed()).toEqual(['m1', 'm3'])
    act(() => root!.unmount())
    // Without the document's people a mention still names the person.
    render(<CommentsPanel threads={threads} me="user:cy" filters={['all', 'mine']} />)
    press(byTest('comments-panel-filter-mine'))
    expect(listed()).toEqual(['m1'])
  })

  describe('searchPeople', () => {
    afterEach(() => {
      vi.useRealTimers()
    })
    /** A search the test answers: each call waits for `answer`. */
    function searcher() {
      const calls: { query: string; resolve: (people: { id: string; name: string }[]) => void; reject: (error: Error) => void }[] = []
      const search = vi.fn(
        (query: string) =>
          new Promise<{ id: string; name: string }[]>((resolve, reject) => {
            calls.push({ query, resolve, reject })
          }),
      )
      return { search, calls }
    }
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
    const answer = async (call: { resolve: (people: { id: string; name: string }[]) => void }, people: { id: string; name: string }[]) => {
      await act(async () => {
        call.resolve(people)
        await Promise.resolve()
      })
    }
    const state = (testId = 'comment-composer') => byTest(`${testId}-people`)?.querySelector('.kui-list-empty')?.textContent ?? null

    it('asks once the typing pauses, shows that it is searching, and lists what comes back', async () => {
      vi.useFakeTimers()
      const { search, calls } = searcher()
      const onSubmit = vi.fn()
      render(<CommentComposer searchPeople={search} onSubmit={onSubmit} />)
      const input = field('comment-composer-input')
      act(() => input.focus())
      type(input, 'Hi @')
      type(input, 'Hi @c')
      type(input, 'Hi @cy')
      expect(state()).toBe('Loading')
      expect(search).not.toHaveBeenCalled()
      wait(300)
      expect(search).toHaveBeenCalledTimes(1)
      expect(search).toHaveBeenCalledWith('cy')
      await answer(calls[0], [{ id: 'user:cy', name: 'Cy Lane' }])
      expect(names()).toEqual(['Cy Lane'])
      key(input, 'Enter')
      expect(input.value).toBe('Hi @Cy Lane ')
      key(input, 'Enter', { metaKey: true })
      expect(onSubmit).toHaveBeenCalledWith('Hi @Cy Lane', [{ person: 'user:cy', name: 'Cy Lane', start: 3, length: 8 }])
    })

    it('drops the answer of a query typed over, and says when nobody is found or the search fails', async () => {
      vi.useFakeTimers()
      const { search, calls } = searcher()
      render(<CommentComposer searchPeople={search} onSubmit={() => undefined} />)
      const input = field('comment-composer-input')
      act(() => input.focus())
      type(input, '@a')
      wait(300)
      type(input, '@an')
      wait(300)
      expect(calls.map((call) => call.query)).toEqual(['a', 'an'])
      await answer(calls[1], [{ id: 'user:ann', name: 'Ann' }])
      // The older query answers late: it is not shown.
      await answer(calls[0], [{ id: 'user:al', name: 'Al' }])
      expect(names()).toEqual(['Ann'])
      type(input, '@zz')
      wait(300)
      await answer(calls[2], [])
      expect(names()).toEqual([])
      expect(state()).toBe('No matches')
      type(input, '@q')
      wait(300)
      await act(async () => {
        calls[3].reject(new Error('offline'))
        await Promise.resolve()
      })
      expect(state()).toBe('No matches')
      // Escape closes it, and no query is asked without an @.
      key(input, 'Escape')
      expect(byTest('comment-composer-people')).toBeNull()
      type(input, 'plain text')
      wait(300)
      expect(search).toHaveBeenCalledTimes(4)
    })

    it('wins over the static people, and reaches the reply field and the panel’s new thread', async () => {
      vi.useFakeTimers()
      const { search, calls } = searcher()
      render(<CommentComposer people={PEOPLE} searchPeople={search} onSubmit={() => undefined} />)
      type(field('comment-composer-input'), '@')
      expect(state()).toBe('Loading')
      wait(300)
      await answer(calls[0], [{ id: 'user:dee', name: 'Dee' }])
      expect(names()).toEqual(['Dee'])
      act(() => root!.unmount())

      render(<CommentThread thread={THREADS[0]} me="user:ann" onReply={() => undefined} searchPeople={search} />)
      type(field('comment-thread-reply-input'), '@d')
      wait(300)
      await answer(calls[1], [{ id: 'user:dee', name: 'Dee' }])
      expect(names('comment-thread-reply')).toEqual(['Dee'])
      act(() => root!.unmount())

      render(<CommentsPanel threads={[]} me="user:ann" searchPeople={search} newThread={{ ids: ['x'] }} onAdd={() => undefined} />)
      type(field('comments-panel-composer-input'), '@d')
      wait(300)
      await answer(calls[2], [{ id: 'user:dee', name: 'Dee' }])
      expect(names('comments-panel-composer')).toEqual(['Dee'])
    })
  })
})

describe('Comments by hand: filters with a selection, the thread’s detail, hover, and the marks (comments-by-hand-1216)', () => {
  const listedIds = () => allByTest('comments-panel-thread').map((thread) => thread.dataset.thread)
  const pressedFilter = () => [...byTest('comments-panel-filter')!.querySelectorAll('button')].find((button) => button.getAttribute('aria-pressed') === 'true')?.textContent
  const search = (text: string) =>
    act(() => {
      const field = byTest('comments-panel-search') as HTMLInputElement
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(field, text)
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })

  it('applies a filter the person presses while a thread is selected, and deselects the thread it hides', () => {
    const picks: (string | null)[] = []
    render(<PanelHarness defaultFilter="all" onPick={(id) => picks.push(id)} />)
    press(document.querySelector('[data-thread="t1"]'))
    expect(document.querySelector('[data-thread="t1"]')?.hasAttribute('data-selected')).toBe(true)
    // Resolved hides the selected open thread: the filter holds, and the thread is deselected.
    press(byTest('comments-panel-filter-resolved'))
    expect(pressedFilter()).toBe('Resolved')
    expect(listedIds()).toEqual(['t2'])
    expect(picks).toEqual(['t1', null])
    press(document.querySelector('[data-thread="t2"]'))
    press(byTest('comments-panel-filter-open'))
    expect(pressedFilter()).toBe('Open')
    expect(listedIds()).toEqual(['t1', 't3'])
    expect(picks).toEqual(['t1', null, 't2', null])
    // A filter that keeps the selected thread keeps the selection.
    press(document.querySelector('[data-thread="t3"]'))
    press(byTest('comments-panel-filter-all'))
    expect(picks).toEqual(['t1', null, 't2', null, 't3'])
    expect(document.querySelector('[data-thread="t3"]')?.hasAttribute('data-selected')).toBe(true)
  })

  it('keeps the filter the person presses when the selection does not follow (a kit that keeps it)', () => {
    render(<CommentsPanel threads={THREADS} me="user:ann" selected="t1" defaultFilter="all" />)
    press(byTest('comments-panel-filter-resolved'))
    expect(pressedFilter()).toBe('Resolved')
    expect(listedIds()).toEqual(['t2'])
  })

  it('keeps a selected thread chosen and shown when the person resolves it under Open: the filter turns to All', () => {
    const picks: (string | null)[] = []
    const changes: CommentFilter[] = []
    function Resolving() {
      const [threads, setThreads] = useState(THREADS)
      const [selected, setSelected] = useState<string | null>(null)
      return (
        <CommentsPanel
          threads={threads}
          me="user:ann"
          selected={selected}
          defaultFilter="open"
          onFilterChange={(filter) => changes.push(filter)}
          onSelect={(id) => {
            picks.push(id)
            setSelected(id)
          }}
          onResolve={(id, resolved) => setThreads((all) => all.map((thread) => (thread.id === id ? { ...thread, resolved } : thread)))}
        />
      )
    }
    render(<Resolving />)
    expect(listedIds()).toEqual(['t1', 't3'])
    press(document.querySelector('[data-thread="t1"]'))
    press(document.querySelector('[data-thread="t1"] [data-testid="comments-panel-thread-resolve"]'))
    // The thread changed, not the person's filter: it stays selected and listed, under All.
    expect(picks).toEqual(['t1'])
    expect(changes).toEqual(['all'])
    expect(pressedFilter()).toBe('All')
    expect(listedIds()).toEqual(['t1', 't2', 't3'])
    const thread = document.querySelector('[data-thread="t1"]')!
    expect(thread.hasAttribute('data-selected')).toBe(true)
    expect(thread.querySelector('[data-testid="comments-panel-thread-resolve"]')?.getAttribute('aria-label')).toBe('Reopen')
    // A filter the person presses afterwards still takes effect and deselects the thread it hides.
    press(byTest('comments-panel-filter-open'))
    expect(pressedFilter()).toBe('Open')
    expect(picks).toEqual(['t1', null])
  })

  it('still shows a thread selected from outside that the filter hides, also one that comes after its selection', () => {
    const changes: CommentFilter[] = []
    function Outside({ selected, threads = THREADS }: { selected: string | null; threads?: CommentThreadData[] }) {
      return <CommentsPanel threads={threads} me="user:ann" selected={selected} defaultFilter="open" onFilterChange={(filter) => changes.push(filter)} />
    }
    render(<Outside selected="t2" threads={THREADS.slice(0, 1)} />)
    expect(changes).toEqual([])
    act(() => root!.render(<Outside selected="t2" />))
    expect(changes).toEqual(['all'])
    expect(document.querySelector('[data-thread="t2"]')?.hasAttribute('data-selected')).toBe(true)
  })

  it('clears the search when a thread selected from outside does not match it, so the thread shows', () => {
    const scrolled: string[] = []
    ;(HTMLElement.prototype as unknown as { scrollIntoView: unknown }).scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this.dataset.thread ?? '')
    }
    try {
      function Outside({ selected }: { selected: string | null }) {
        return <CommentsPanel threads={THREADS} me="user:ann" selected={selected} searchable />
      }
      render(<Outside selected={null} />)
      search('figure')
      expect(listedIds()).toEqual(['t2'])
      act(() => root!.render(<Outside selected="t1" />))
      expect((byTest('comments-panel-search') as HTMLInputElement).value).toBe('')
      expect(listedIds()).toEqual(['t1', 't2', 't3'])
      expect(document.querySelector('[data-thread="t1"]')?.hasAttribute('data-selected')).toBe(true)
      expect(scrolled.at(-1)).toBe('t1')
      // A thread the search matches keeps the search.
      search('check')
      act(() => root!.render(<Outside selected="t2" />))
      expect((byTest('comments-panel-search') as HTMLInputElement).value).toBe('check')
    } finally {
      delete (HTMLElement.prototype as unknown as { scrollIntoView?: unknown }).scrollIntoView
    }
  })

  it('deselects the selected thread when the person’s search hides it', () => {
    const picks: (string | null)[] = []
    render(<PanelHarness defaultFilter="all" searchable onPick={(id) => picks.push(id)} />)
    press(document.querySelector('[data-thread="t1"]'))
    search('title')
    expect(picks).toEqual(['t1'])
    search('figure')
    expect(listedIds()).toEqual(['t2'])
    expect(picks).toEqual(['t1', null])
  })

  it('draws the kit’s detail of a thread under its first comment, always: compact, selected, and beside a marker', () => {
    const detail = (thread: CommentThreadData) => (thread.id === 't2' ? null : <span data-testid={`detail-${thread.id}`}>Replace “x” with “y”</span>)
    render(<PanelHarness defaultFilter="all" threadDetail={detail} />)
    const compact = document.querySelector('[data-thread="t1"]')!
    const shown = compact.querySelector('[data-testid="comments-panel-thread-detail"]')!
    expect(shown.textContent).toBe('Replace “x” with “y”')
    // Under the first comment's text, inside that comment.
    expect(shown.previousElementSibling?.getAttribute('data-testid')).toBe('comments-panel-thread-body')
    expect(shown.closest('[data-comment]')?.getAttribute('data-comment')).toBe('c1')
    // Nothing drawn for a thread the kit has no detail for.
    expect(document.querySelector('[data-thread="t2"] [data-testid="comments-panel-thread-detail"]')).toBeNull()
    press(compact)
    expect(document.querySelectorAll('[data-thread="t1"] [data-testid="comments-panel-thread-detail"]')).toHaveLength(1)
    act(() => root!.unmount())
    render(<CommentThread thread={THREADS[0]} me="user:ann" threadDetail={detail} />)
    expect(byTest('detail-t1')).not.toBeNull()
  })

  it('tells which thread’s row the pointer is over, and null as it leaves or the row goes', () => {
    const hovers: (string | null)[] = []
    const over = (element: Element, related: Element | null) => act(() => void element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: related })))
    const out = (element: Element, related: Element | null) => act(() => void element.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: related })))
    function Hovered({ threads = THREADS }: { threads?: CommentThreadData[] }) {
      return <CommentsPanel threads={threads} me="user:ann" onHover={(id) => hovers.push(id)} />
    }
    render(<Hovered />)
    const first = document.querySelector('[data-thread="t1"]')!
    const second = document.querySelector('[data-thread="t2"]')!
    over(first, document.body)
    expect(hovers).toEqual(['t1'])
    out(first, second)
    over(second, first)
    expect(hovers).toEqual(['t1', null, 't2'])
    out(second, document.body)
    expect(hovers).toEqual(['t1', null, 't2', null])
    over(second, document.body)
    // The hovered thread is gone from the list: the pointer is over no thread.
    act(() => root!.render(<Hovered threads={[THREADS[0]]} />))
    expect(hovers).toEqual(['t1', null, 't2', null, 't2', null])
  })

  it('gives the selected thread’s reply field the keyboard when asked (a place that has a thread)', () => {
    render(<CommentsPanel threads={THREADS} me="user:ann" selected="t1" onReply={() => undefined} focusReply />)
    expect(document.activeElement).toBe(byTest('comments-panel-thread-reply-input'))
  })

  it('marks a hovered and a selected range, pin and cell, and a pending place without a press', () => {
    const onPress = vi.fn()
    render(
      <>
        <CommentMarker variant="range" name="Ann" hovered testId="h" rects={[{ x: 0, y: 0, width: 10, height: 10 }]} />
        <CommentMarker variant="pin" name="Ann" hovered testId="hp" />
        <CommentMarker variant="cell" name="Ann" hovered testId="hc" />
        <CommentMarker variant="range" pending onPress={onPress} testId="pr" rects={[{ x: 0, y: 0, width: 10, height: 10 }]} />
        <CommentMarker variant="range" pending testId="pt">
          the text
        </CommentMarker>
        <CommentMarker variant="pin" pending onPress={onPress} testId="pp" />
      </>,
    )
    expect(byTest('h')?.hasAttribute('data-hovered')).toBe(true)
    expect(byTest('hp')?.hasAttribute('data-hovered')).toBe(true)
    expect(byTest('hc')?.hasAttribute('data-hovered')).toBe(true)
    // A pending place: marked, nothing to open or press, no flag.
    for (const id of ['pr', 'pt', 'pp']) expect(byTest(id)?.hasAttribute('data-pending')).toBe(true)
    expect(byTest('pr-flag')).toBeNull()
    expect(byTest('pt-flag')).toBeNull()
    expect(byTest('pt')?.textContent).toBe('the text')
    expect(byTest('pp')?.tagName).toBe('SPAN')
    expect(byTest('pp')?.getAttribute('aria-label')).toBe('New Comment')
    press(byTest('pr-rect-0'))
    press(byTest('pp'))
    expect(onPress).not.toHaveBeenCalled()
  })

  it('styles the hovered, selected and pending marks with the theme’s tokens only', () => {
    const css = readFileSync(join(here, 'styles.css'), 'utf8')
    for (const rule of ["[data-variant='range'][data-hovered] .kui-comment-tint", "[data-variant='range'][data-pending] .kui-comment-tint", "[data-variant='pin'][data-hovered]", "[data-variant='pin'][data-pending]", "[data-variant='cell'][data-hovered]"]) expect(css).toContain(`.kui-comment-marker${rule}`)
    const marks = css.slice(css.indexOf('/* Comments: markers'), css.indexOf('.kui-comment-thread {'))
    expect(marks).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i)
  })
})

describe('Comments by hand, the second batch: the thread beside its mark, the flag, a place with several threads, a suggested change (comments-by-hand-1216 shared-2)', () => {
  /** Lets the popover be placed (its position is worked out after it mounts). */
  const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))))
  const pointerDown = (element: Element) => act(() => void element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })))
  const RECTS = [
    { x: 120, y: 40, width: 300, height: 16 },
    { x: 20, y: 58, width: 140, height: 16 },
  ]
  // A window of a real size, so the popover is placed as in a browser (jsdom's is 0 by 0).
  beforeEach(() => {
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 })
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 768 })
  })
  afterEach(() => {
    delete (document.documentElement as { clientWidth?: number }).clientWidth
    delete (document.documentElement as { clientHeight?: number }).clientHeight
  })

  it('opens a range’s thread below its rectangles and the kit’s, not beside the line it covers', async () => {
    render(<CommentMarker variant="range" name="Ann" testId="r" rects={RECTS} clear={[{ x: 10, y: 30, width: 50, height: 60 }]} renderThread={() => <span data-testid="thread" />} />)
    press(byTest('r-flag'))
    await settle()
    expect(byTest('r-popover')?.getAttribute('data-side')).toBe('bottom')
    expect(byTest('r-popover')?.getAttribute('data-align')).toBe('start')
    // It is placed by the box around what it keeps clear: the range's lines and the kit's rectangle.
    const box = byTest('r-clear')!
    expect([box.style.left, box.style.top, box.style.width, box.style.height]).toEqual(['10px', '30px', '410px', '60px'])
    expect(box.getAttribute('aria-hidden')).toBe('true')
    // A press on the flag of the open thread closes it (it is the marker's, not a press outside).
    pointerDown(byTest('r-flag')!)
    press(byTest('r-flag'))
    expect(byTest('r-popover')).toBeNull()
  })

  it('opens an in-line range’s thread below its text, and a pin’s beside it, also beside what the kit keeps clear', async () => {
    render(
      <>
        <CommentMarker variant="range" name="Ann" testId="t" renderThread={() => <span />}>
          quarterly results
        </CommentMarker>
        <CommentMarker variant="pin" name="Ann" testId="p" renderThread={() => <span />} />
        <CommentMarker variant="pin" name="Ann" testId="q" clear={[{ x: 5, y: 6, width: 70, height: 80 }]} renderThread={() => <span />} />
      </>,
    )
    press(byTest('t-flag'))
    await settle()
    expect(byTest('t-popover')?.getAttribute('data-side')).toBe('bottom')
    press(byTest('p'))
    await settle()
    expect(byTest('p-popover')?.getAttribute('data-side')).toBe('right')
    expect(byTest('p-clear')).toBeNull()
    press(byTest('q'))
    await settle()
    expect(byTest('q-popover')?.getAttribute('data-side')).toBe('right')
    expect(byTest('q-clear')?.style.width).toBe('70px')
  })

  it('makes the whole box around the flag pressable, no lower than the flag, and draws the triangle inside it', () => {
    const css = readFileSync(join(here, 'styles.css'), 'utf8')
    const rule = (selector: string) => {
      const at = css.indexOf(`${selector} {`)
      expect(at, selector).toBeGreaterThanOrEqual(0)
      return css.slice(at, css.indexOf('}', at))
    }
    // The flag itself is not clipped to its triangle (a clip takes the presses with it).
    expect(rule('.kui-comment-flag')).not.toContain('clip-path')
    expect(rule('.kui-comment-flag::before')).toContain('clip-path')
    // The press area reaches beyond the flag on three sides and not below it, over the line.
    const area = rule('.kui-comment-flag::after')
    expect(area).toMatch(/inset: -\d+px -\d+px 0 -\d+px;/)
  })

  it('shows one mark with the count for several threads at a place: the pin’s face, beside a range’s flag', () => {
    render(
      <>
        <CommentMarker variant="range" name="Ann" count={3} testId="r" rects={RECTS} />
        <CommentMarker variant="range" name="Ann" count={1} testId="one" rects={RECTS} />
      </>,
    )
    const flag = byTest('r-flag')!
    expect(flag.textContent).toBe('3')
    expect(flag.getAttribute('aria-label')).toBe('3 comments')
    expect(flag.hasAttribute('data-count')).toBe(true)
    expect(byTest('one-flag')!.textContent).toBe('')
    expect(byTest('one-flag')!.getAttribute('aria-label')).toBe('Comment by Ann')
  })

  it('draws a range’s tint without its flag when another marker at the same start has it', () => {
    const onPress = vi.fn()
    render(
      <>
        <CommentMarker variant="range" name="Ann" flag={false} onPress={onPress} testId="r" rects={RECTS} />
        <CommentMarker variant="range" name="Ann" flag={false} testId="t">
          quarterly results
        </CommentMarker>
      </>,
    )
    expect(byTest('r-flag')).toBeNull()
    expect(byTest('t-flag')).toBeNull()
    expect(byTest('t')!.textContent).toBe('quarterly results')
    press(byTest('r-rect-0'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('lets presses through a range’s tint when asked, and opens the thread from the flag', () => {
    const onPress = vi.fn()
    render(<CommentMarker variant="range" name="Ann" passThrough onPress={onPress} testId="r" rects={RECTS} renderThread={() => <span />} />)
    expect(byTest('r')!.hasAttribute('data-pass-through')).toBe(true)
    const css = readFileSync(join(here, 'styles.css'), 'utf8')
    const at = css.indexOf(".kui-comment-marker[data-pass-through] .kui-comment-tint {")
    expect(at).toBeGreaterThanOrEqual(0)
    expect(css.slice(at, css.indexOf('}', at))).toContain('pointer-events: none')
    press(byTest('r-flag'))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(byTest('r-popover')).not.toBeNull()
  })

  it('with keepFocus, opens the thread and leaves the keyboard in the document, which may take it back without closing the thread', async () => {
    render(
      <>
        <textarea data-testid="document" />
        <button data-testid="elsewhere" />
        <CommentMarker variant="range" name="Ann" keepFocus testId="r" rects={RECTS} renderThread={() => <button data-testid="inside">Reply</button>} />
      </>,
    )
    const text = byTest('document')!
    act(() => text.focus())
    // A press on the tint does not take the keyboard.
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => void byTest('r-rect-0')!.dispatchEvent(down))
    expect(down.defaultPrevented).toBe(true)
    press(byTest('r-rect-0'))
    await settle()
    expect(byTest('r-popover')).not.toBeNull()
    expect(document.activeElement).toBe(text)
    // The document takes the keyboard back: the thread stays.
    act(() => byTest('elsewhere')!.focus())
    act(() => text.focus())
    await settle()
    expect(byTest('r-popover')).not.toBeNull()
  })

  it('without keepFocus, the thread takes the keyboard as it opens, as before', async () => {
    render(
      <>
        <textarea data-testid="document" />
        <CommentMarker variant="pin" name="Ann" testId="p" renderThread={() => <button data-testid="inside">Reply</button>} />
      </>,
    )
    act(() => byTest('document')!.focus())
    press(byTest('p'))
    await settle()
    expect(document.activeElement).toBe(byTest('inside'))
  })

  it('marks the thread beside its marker shown once it is placed and its fade-in has ended, and not after it closes', async () => {
    render(<CommentMarker variant="pin" name="Ann" testId="p" renderThread={(close) => <button data-testid="inside" onClick={close} />} />)
    press(byTest('p'))
    await settle()
    expect(byTest('p-popover')?.getAttribute('data-shown')).toBe('true')
    press(byTest('inside'))
    press(byTest('p'))
    // Shown again only once placed again.
    expect(byTest('p-popover')?.hasAttribute('data-shown')).toBe(false)
    await settle()
    expect(byTest('p-popover')?.getAttribute('data-shown')).toBe('true')
  })

  it('calls onSelect again when the person presses the thread that is selected (to go back to its place)', () => {
    const onSelect = vi.fn()
    render(<CommentsPanel threads={THREADS} me="user:ann" selected="t1" onSelect={onSelect} />)
    press(document.querySelector('[data-thread="t1"] [data-testid="comments-panel-thread-body"]'))
    expect(onSelect).toHaveBeenCalledWith('t1')
  })

  it('has a field for a suggested change only when asked: the commented text at first, sent when the person changed it', () => {
    const onSubmit = vi.fn()
    render(<CommentComposer onSubmit={onSubmit} suggestion="quarterly results" testId="c" />)
    const field = byTest('c-suggestion') as HTMLTextAreaElement
    expect(field.value).toBe('quarterly results')
    expect(field.getAttribute('aria-label')).toBe('Replace with')
    // Unchanged: no suggestion goes with the comment.
    type(byTest('c-input') as HTMLTextAreaElement, 'Fine as it is')
    press(byTest('c-send'))
    expect(onSubmit).toHaveBeenLastCalledWith('Fine as it is')
    type(field, 'yearly results')
    type(byTest('c-input') as HTMLTextAreaElement, 'Say yearly')
    key(field, 'Enter', { metaKey: true })
    expect(onSubmit).toHaveBeenLastCalledWith('Say yearly', undefined, 'yearly results')
    // The field starts again from the commented text; emptied, it suggests deleting the text.
    expect((byTest('c-suggestion') as HTMLTextAreaElement).value).toBe('quarterly results')
    type(byTest('c-suggestion') as HTMLTextAreaElement, '')
    type(byTest('c-input') as HTMLTextAreaElement, 'Cut it')
    press(byTest('c-send'))
    expect(onSubmit).toHaveBeenLastCalledWith('Cut it', undefined, '')
    act(() => root!.unmount())
    render(<CommentComposer onSubmit={onSubmit} testId="c" />)
    expect(byTest('c-suggestion')).toBeNull()
  })

  it('passes a suggested change from the panel’s new thread and a reply, with the quote at first', () => {
    const onAdd = vi.fn()
    const onReply = vi.fn()
    const anchor = { ids: ['p-7'], quote: 'quarterly results' }
    render(<CommentsPanel threads={THREADS} me="user:ann" selected="t3" newThread={anchor} onAdd={onAdd} onReply={onReply} suggestions />)
    expect((byTest('comments-panel-composer-suggestion') as HTMLTextAreaElement).value).toBe('quarterly results')
    type(byTest('comments-panel-composer-suggestion') as HTMLTextAreaElement, 'yearly results')
    type(byTest('comments-panel-composer-input') as HTMLTextAreaElement, 'Say yearly')
    press(byTest('comments-panel-composer-send'))
    expect(onAdd).toHaveBeenCalledWith(anchor, 'Say yearly', undefined, 'yearly results')
    expect((byTest('comments-panel-thread-reply-suggestion') as HTMLTextAreaElement).value).toBe('an old paragraph')
    type(byTest('comments-panel-thread-reply-suggestion') as HTMLTextAreaElement, 'a new paragraph')
    type(byTest('comments-panel-thread-reply-input') as HTMLTextAreaElement, 'Rewrite')
    press(byTest('comments-panel-thread-reply-send'))
    expect(onReply).toHaveBeenCalledWith('t3', 'Rewrite', undefined, 'a new paragraph')
    act(() => root!.unmount())
    render(<CommentsPanel threads={THREADS} me="user:ann" selected="t3" newThread={anchor} onAdd={onAdd} onReply={onReply} />)
    expect(byTest('comments-panel-composer-suggestion')).toBeNull()
    expect(byTest('comments-panel-thread-reply-suggestion')).toBeNull()
    // The new thread's field only.
    act(() => root!.unmount())
    render(<CommentsPanel threads={THREADS} me="user:ann" selected="t3" newThread={anchor} onAdd={onAdd} onReply={onReply} suggestions="new" />)
    expect(byTest('comments-panel-composer-suggestion')).not.toBeNull()
    expect(byTest('comments-panel-thread-reply-suggestion')).toBeNull()
  })
})

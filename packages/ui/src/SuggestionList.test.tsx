// @vitest-environment jsdom
import { act, useRef, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HashIcon, StarIcon } from '@kition/tessera/icons/react'
import { SuggestionList, type ListRow, type SuggestionListHandle } from './List'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let roots: Root[] = []
afterEach(() => {
  for (const root of roots) act(() => root.unmount())
  roots = []
  host?.remove()
  document.body.innerHTML = ''
})

function render(node: ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  roots.push(root)
  act(() => root.render(node))
  return root
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
const rowOf = (key: string) => document.querySelector<HTMLElement>(`.kui-list-row[data-key="${key}"]`)!
const activeKey = () => document.querySelector<HTMLElement>('.kui-list-row[data-active]')?.dataset.key

function key(target: EventTarget, name: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

function mouse(target: Element, type: string, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

const COMMANDS: ListRow[] = [
  { key: 'format.heading1', label: 'Heading 1', icon: HashIcon, description: 'A big title', shortcut: '/h1', testId: 'slash-item', data: { command: 'format.heading1' } },
  { key: 'list.bullet', label: 'Bulleted list', testId: 'slash-item', data: { command: 'list.bullet' } },
  { key: 'table.insert', label: 'Table', disabled: true, testId: 'slash-item', data: { command: 'table.insert' } },
  { key: 'rule.insert', label: 'Divider', testId: 'slash-item', data: { command: 'rule.insert' } },
]

/** A field that keeps the keyboard and forwards its keys, as a palette's search field does. */
function Palette({ onActivate, onClose, wrap, rows = COMMANDS }: { onActivate: (key: string) => void; onClose?: () => void; wrap?: boolean; rows?: ListRow[] }) {
  const list = useRef<SuggestionListHandle>(null)
  const [typed, setTyped] = useState('')
  const [active, setActive] = useState<string | null>(null)
  return (
    <div>
      <input
        data-testid="field"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          list.current?.handleKey(event)
        }}
      />
      <span data-testid="reported">{active ?? ''}</span>
      <SuggestionList
        handle={list}
        label="Commands"
        rows={rows.filter((row) => textOf(row).toLowerCase().includes(typed.toLowerCase()))}
        resetKey={typed}
        onActivate={(row) => onActivate(row)}
        onActiveChange={setActive}
        onClose={onClose}
        wrap={wrap}
        testId="palette"
      />
    </div>
  )
}
const textOf = (row: ListRow) => (typeof row.label === 'string' ? row.label : '')

describe('SuggestionList', () => {
  it('never takes the focus: the field forwards Up, Down and Enter, and the list moves its active row past disabled rows', () => {
    const onActivate = vi.fn()
    render(<Palette onActivate={onActivate} />)
    const field = find('field') as HTMLInputElement
    act(() => field.focus())
    const list = find('palette')!
    expect(list.getAttribute('role')).toBe('listbox')
    expect(list.getAttribute('tabindex')).toBeNull()
    expect([...list.querySelectorAll('.kui-list-row')].every((row) => !row.hasAttribute('tabindex'))).toBe(true)
    // The first usable row is active from the start, and reported.
    expect(activeKey()).toBe('format.heading1')
    expect(rowOf('format.heading1').getAttribute('aria-selected')).toBe('true')
    expect(rowOf('list.bullet').getAttribute('aria-selected')).toBe('false')
    expect(find('reported')!.textContent).toBe('format.heading1')
    const down = key(field, 'ArrowDown')
    expect(down.defaultPrevented).toBe(true)
    expect(activeKey()).toBe('list.bullet')
    // The disabled row is passed.
    key(field, 'ArrowDown')
    expect(activeKey()).toBe('rule.insert')
    expect(find('reported')!.textContent).toBe('rule.insert')
    // No wrap by default: Down on the last row is not taken.
    expect(key(field, 'ArrowDown').defaultPrevented).toBe(false)
    expect(activeKey()).toBe('rule.insert')
    key(field, 'ArrowUp')
    expect(activeKey()).toBe('list.bullet')
    const enter = key(field, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(onActivate).toHaveBeenCalledWith('list.bullet')
    // The keyboard never left the field, and the row ids name the active row for it.
    expect(document.activeElement).toBe(field)
    expect(rowOf('list.bullet').id).toMatch(/.+-1$/)
    // Keys the list does not use are the field's.
    expect(key(field, 'a').defaultPrevented).toBe(false)
    expect(key(field, 'Home').defaultPrevented).toBe(false)
    expect(key(field, 'Escape').defaultPrevented).toBe(false)
  })

  it('wraps with wrap; Escape closes with onClose; typing (resetKey) makes the first row active again', () => {
    const onClose = vi.fn()
    render(<Palette onActivate={() => undefined} onClose={onClose} wrap />)
    const field = find('field') as HTMLInputElement
    act(() => field.focus())
    key(field, 'ArrowUp')
    expect(activeKey()).toBe('rule.insert')
    key(field, 'ArrowDown')
    expect(activeKey()).toBe('format.heading1')
    key(field, 'ArrowDown')
    expect(activeKey()).toBe('list.bullet')
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    act(() => {
      setter.call(field, 'd')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    // Three rows hold a "d"; the first of them is active again, though the active row is still there.
    expect([...document.querySelectorAll('.kui-list-row')].map((row) => (row as HTMLElement).dataset.key)).toEqual(['format.heading1', 'list.bullet', 'rule.insert'])
    expect(activeKey()).toBe('format.heading1')
    key(field, 'ArrowDown')
    expect(activeKey()).toBe('list.bullet')
    act(() => {
      setter.call(field, 'div')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(activeKey()).toBe('rule.insert')
    const escape = key(field, 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledWith('escape')
  })

  it('the pointer over a row makes it active; a press leaves the keyboard where it is; a click activates; a click on a row action does not', () => {
    const onActivate = vi.fn()
    const star = vi.fn()
    const rows: ListRow[] = COMMANDS.map((row) => ({ ...row, trailing: <button type="button" aria-label="Favourite" data-testid={`star-${row.key}`} onClick={star}><StarIcon size={12} /></button> }))
    render(<Palette onActivate={onActivate} rows={rows} />)
    const field = find('field') as HTMLInputElement
    act(() => field.focus())
    mouse(rowOf('rule.insert'), 'pointermove', { clientX: 10, clientY: 40 })
    expect(activeKey()).toBe('rule.insert')
    // The pointer over a disabled row leaves the active row.
    mouse(rowOf('table.insert'), 'pointermove', { clientX: 10, clientY: 30 })
    expect(activeKey()).toBe('rule.insert')
    const down = mouse(rowOf('list.bullet'), 'mousedown')
    expect(down.defaultPrevented).toBe(true)
    mouse(rowOf('list.bullet'), 'click')
    expect(onActivate).toHaveBeenCalledWith('list.bullet')
    expect(mouse(find('star-rule.insert')!, 'mousedown').defaultPrevented).toBe(true)
    mouse(find('star-rule.insert')!, 'click')
    expect(star).toHaveBeenCalledTimes(1)
    expect(onActivate).toHaveBeenCalledTimes(1)
    // A click on a disabled row activates nothing.
    mouse(rowOf('table.insert'), 'click')
    expect(onActivate).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(field)
  })

  it('draws an icon, a description and a shortcut on a row, its test id and data', () => {
    render(<SuggestionList label="Commands" rows={COMMANDS} onActivate={() => undefined} testId="slash" />)
    const row = rowOf('format.heading1')
    expect(row.querySelector('.kui-list-icon')).not.toBeNull()
    expect(row.querySelector('.kui-list-body > .kui-list-label')?.textContent).toBe('Heading 1')
    expect(row.querySelector('.kui-list-description')?.textContent).toBe('A big title')
    expect(row.querySelector('kbd.kui-list-shortcut')?.textContent).toBe('/h1')
    expect([...document.querySelectorAll('[data-testid="slash-item"]')].map((item) => item.getAttribute('data-command'))).toEqual(['format.heading1', 'list.bullet', 'table.insert', 'rule.insert'])
    // A row without them draws as a ListBox row does.
    expect(rowOf('list.bullet').querySelector('.kui-list-body')).toBeNull()
  })

  it('keysFrom="window" hears the keys before the editor (a canvas keeps the caret); Tab activates with tabActivates', () => {
    const onActivate = vi.fn()
    const editor = vi.fn()
    window.addEventListener('keydown', editor)
    render(<SuggestionList label="Slash" rows={COMMANDS} keysFrom="window" wrap tabActivates onActivate={onActivate} onClose={() => undefined} testId="slash" />)
    const canvas = document.createElement('canvas')
    canvas.tabIndex = 0
    document.body.append(canvas)
    act(() => canvas.focus())
    key(canvas, 'ArrowUp')
    expect(activeKey()).toBe('rule.insert')
    key(canvas, 'Tab')
    expect(onActivate).toHaveBeenCalledWith('rule.insert', expect.anything())
    // Keys the list took never reached the editor; a letter did.
    expect(editor).not.toHaveBeenCalled()
    key(canvas, 'x')
    expect(editor).toHaveBeenCalledTimes(1)
    window.removeEventListener('keydown', editor)
  })

  it('keysFrom a field: the field gets aria-controls and aria-activedescendant, and they go with the list', () => {
    function Field() {
      const field = useRef<HTMLInputElement>(null)
      const [open, setOpen] = useState(true)
      return (
        <>
          <input ref={field} data-testid="field" />
          <button type="button" data-testid="close" onClick={() => setOpen(false)} />
          {open ? <SuggestionList label="Tags" id="tags" rows={COMMANDS} keysFrom={field} onActivate={() => undefined} /> : null}
        </>
      )
    }
    render(<Field />)
    const field = find('field') as HTMLInputElement
    expect(field.getAttribute('aria-controls')).toBe('tags')
    expect(document.getElementById('tags')?.getAttribute('role')).toBe('listbox')
    expect(field.getAttribute('aria-activedescendant')).toBe('tags-0')
    key(field, 'ArrowDown')
    expect(field.getAttribute('aria-activedescendant')).toBe('tags-1')
    expect(document.getElementById('tags-1')?.dataset.key).toBe('list.bullet')
    mouse(find('close')!, 'click')
    expect(field.hasAttribute('aria-activedescendant')).toBe(false)
    expect(field.hasAttribute('aria-controls')).toBe(false)
  })

  it('groups: headings, a folded group whose rows the keys pass, opened by its heading', () => {
    render(
      <SuggestionList
        label="Effects"
        rows={[
          { key: 'fav:blur', label: 'Gaussian Blur', group: 'favourites' },
          { key: 'blur:blur', label: 'Gaussian Blur', group: 'blur' },
          { key: 'blur:radial', label: 'Radial Blur', group: 'blur' },
          { key: 'color:curves', label: 'Curves', group: 'color' },
        ]}
        groups={[
          { key: 'favourites', label: 'Favourites' },
          { key: 'blur', label: 'Blur & Sharpen', expanded: false, trailing: 2, testId: 'group-blur' },
          { key: 'color', label: 'Color Correction', expanded: true, testId: 'group-color' },
        ]}
        keysFrom="window"
        onActivate={() => undefined}
      />,
    )
    expect([...document.querySelectorAll('.kui-list-heading')].map((heading) => heading.textContent)).toEqual(['Favourites', 'Blur & Sharpen2', 'Color Correction'])
    expect(find('group-blur')!.getAttribute('role')).toBe('group')
    expect(find('group-blur')!.getAttribute('data-folded')).toBe('true')
    expect(rowOf('blur:blur')).toBeNull()
    expect(find('group-blur-toggle')!.getAttribute('aria-expanded')).toBe('false')
    key(document.body, 'ArrowDown')
    expect(activeKey()).toBe('color:curves')
    mouse(find('group-blur-toggle')!, 'click')
    expect(find('group-blur-toggle')!.getAttribute('aria-expanded')).toBe('true')
    key(document.body, 'ArrowUp')
    expect(activeKey()).toBe('blur:radial')
  })

  it('anchored at a point: drawn at the end of the page in a panel; Escape and a press outside close it through the layer stack', () => {
    const onClose = vi.fn()
    render(
      <div data-testid="canvas">
        <SuggestionList label="Slash" rows={COMMANDS} anchor={{ left: 40, top: 60, right: 40, bottom: 78 }} onActivate={() => undefined} onClose={onClose} testId="slash" />
      </div>,
    )
    const panel = find('slash-panel')!
    expect(panel.classList.contains('kui-suggestion-panel')).toBe(true)
    expect(find('canvas')!.contains(panel)).toBe(false)
    expect(panel.closest('.kui-layer')).not.toBeNull()
    expect(panel.contains(find('slash'))).toBe(true)
    // The keyboard is on the page (a canvas): the stack gives Escape to the list.
    key(document.body, 'Escape')
    expect(onClose).toHaveBeenCalledWith('escape')
    act(() => {
      document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    })
    expect(onClose).toHaveBeenCalledWith('outside')
    expect(mouse(panel, 'mousedown').defaultPrevented).toBe(true)
  })

  it('handle: move, activate, setActive, optionId', () => {
    const onActivate = vi.fn()
    const handle: { current: SuggestionListHandle | null } = { current: null }
    render(<SuggestionList handle={handle} label="Commands" id="cmds" rows={COMMANDS} onActivate={onActivate} />)
    act(() => handle.current!.move(2))
    expect(handle.current!.active()).toBe('rule.insert')
    act(() => {
      handle.current!.activate()
    })
    expect(onActivate).toHaveBeenCalledWith('rule.insert', expect.anything())
    act(() => handle.current!.setActive('list.bullet'))
    expect(activeKey()).toBe('list.bullet')
    expect(handle.current!.optionId('rule.insert')).toBe('cmds-3')
  })
})

describe('SuggestionList, a row the kit makes active', () => {
  it('scrolls the row the kit sets active into view', () => {
    const scrolled: string[] = []
    const original = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push((this as HTMLElement).dataset.key ?? '')
    }
    try {
      const rows: ListRow[] = Array.from({ length: 40 }, (_, at) => ({ key: `F${at}`, label: `FUNCTION${at}` }))
      function Kit() {
        const [active, setActive] = useState<string | null>('F0')
        return (
          <>
            <SuggestionList label="Functions" rows={rows} active={active} onActiveChange={setActive} onActivate={() => {}} testId="fns" />
            <button type="button" data-testid="engine" onClick={() => setActive('F30')} />
          </>
        )
      }
      render(<Kit />)
      scrolled.length = 0
      act(() => find('engine')!.click())
      expect(activeKey()).toBe('F30')
      expect(scrolled).toContain('F30')
    } finally {
      Element.prototype.scrollIntoView = original
    }
  })
})

describe('SuggestionList: CSS maxHeight, following a moving anchor', () => {
  it('takes a CSS maxHeight, kept within the room there is', () => {
    render(<SuggestionList label="Slash" rows={COMMANDS} anchor={{ left: 40, top: 60, right: 40, bottom: 78 }} maxHeight="40vh" onActivate={() => undefined} testId="slash" />)
    expect(find('slash-panel')!.style.maxHeight).toMatch(/^min\(40vh, \d+px\)$/)
    render(<SuggestionList label="Plain" rows={COMMANDS} maxHeight="12em" onActivate={() => undefined} testId="plain" />)
    expect(find('plain')!.style.maxHeight).toBe('12em')
  })

  it('follow: the panel moves with an anchor element that moves on its own', () => {
    const frames: FrameRequestCallback[] = []
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    const caret = document.createElement('span')
    document.body.append(caret)
    let x = 100
    vi.spyOn(caret, 'getBoundingClientRect').mockImplementation(() => ({ left: x, right: x + 1, top: 50, bottom: 66, width: 1, height: 16, x, y: 50, toJSON: () => ({}) }) as DOMRect)
    try {
      render(<SuggestionList label="Slash" rows={COMMANDS} anchor={caret} follow align="start" onActivate={() => undefined} testId="slash" />)
      const panel = find('slash-panel')!
      const before = panel.style.left
      x = 160
      act(() => {
        frames.splice(0).forEach((callback) => callback(0))
      })
      expect(panel.style.left).not.toBe(before)
      expect(parseFloat(panel.style.left) - parseFloat(before)).toBe(60)
    } finally {
      raf.mockRestore()
      caf.mockRestore()
    }
  })
})

// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ComboInput } from './ComboInput'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

if (typeof PointerEvent === 'undefined') {
  globalThis.PointerEvent = class extends MouseEvent {} as unknown as typeof PointerEvent
}

const nativeInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!

let container: HTMLDivElement
let roots: Root[] = []
afterEach(() => {
  for (const root of roots) act(() => root.unmount())
  roots = []
  container?.remove()
})

function render(node: ReactNode) {
  container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push(root)
  act(() => root.render(node))
  return root
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)

function pressKey(key: string, target: Element | null = document.activeElement) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  act(() => {
    ;(target ?? document.body).dispatchEvent(event)
  })
  return event
}

function type(field: HTMLInputElement, text: string) {
  act(() => {
    nativeInputValue.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function click(element: Element) {
  act(() => {
    ;(element as HTMLElement).click()
  })
}

const FONTS = [
  { value: 'Arial', group: 'Recently Used', style: { fontFamily: 'Arial' }, testId: 'font-recent-arial' },
  { value: 'Arial', group: 'All Fonts', style: { fontFamily: 'Arial' }, testId: 'font-arial' },
  { value: 'Georgia', group: 'All Fonts', style: { fontFamily: 'Georgia' }, testId: 'font-georgia' },
  { value: 'SimSun', label: 'SimSun', keywords: '宋体 songti', group: 'All Fonts', testId: 'font-simsun' },
]

describe('ComboInput', () => {
  it('shows the value, commits a typed value on Enter, and says typing is done', () => {
    const onCommit = vi.fn()
    const onDone = vi.fn()
    render(<ComboInput value="11" options={['8', '9', '10', '11', '12']} onCommit={onCommit} onDone={onDone} label="Font Size" width={40} testId="size" />)
    const box = find('size') as HTMLInputElement
    expect(box.value).toBe('11')
    expect(box.getAttribute('role')).toBe('combobox')
    expect(box.closest('.kui-combo-input')?.getAttribute('data-size')).toBe('2xs')
    expect((box.closest('.kui-combo-input') as HTMLElement).style.width).toBe('40px')
    type(box, '13.5')
    const enter = pressKey('Enter', box)
    expect(onCommit).toHaveBeenCalledWith('13.5')
    expect(onDone).toHaveBeenCalledOnce()
    expect(enter.defaultPrevented).toBe(true)
    expect(box.value).toBe('11')
  })

  it('keeps its keys from the editor and drops what is typed on Escape', () => {
    const onPage = vi.fn()
    window.addEventListener('keydown', onPage)
    const onCommit = vi.fn()
    render(<ComboInput value="Arial" options={FONTS} onCommit={onCommit} label="Font" testId="font" />)
    const box = find('font') as HTMLInputElement
    type(box, 'Geo')
    pressKey('b', box)
    pressKey('Escape', box)
    window.removeEventListener('keydown', onPage)
    expect(onPage).not.toHaveBeenCalled()
    expect(box.value).toBe('Arial')
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('opens its list under headings, the current row checked, and picks a row', () => {
    const onCommit = vi.fn()
    render(<ComboInput value="arial" options={FONTS} onCommit={onCommit} label="Font" testId="font" />)
    click(find('font-arrow')!)
    const list = find('font-list')!
    expect(list.getAttribute('role')).toBe('listbox')
    expect([...list.querySelectorAll('.kui-combo-input-heading')].map((heading) => heading.textContent)).toEqual(['Recently Used', 'All Fonts'])
    expect(find('font-arial')!.getAttribute('aria-selected')).toBe('true')
    expect(find('font-georgia')!.getAttribute('aria-selected')).toBe('false')
    expect(find('font-georgia')!.style.fontFamily).toBe('Georgia')
    expect(find('font-arrow')!.getAttribute('aria-expanded')).toBe('true')
    click(find('font-georgia')!)
    expect(onCommit).toHaveBeenCalledWith('Georgia')
    expect(find('font-list')).toBeNull()
  })

  it('Down and Up move through the list from the current row; Enter picks it', () => {
    const onCommit = vi.fn()
    render(<ComboInput value="10" options={['8', '9', '10', '11']} onCommit={onCommit} label="Font Size" testId="size" />)
    const box = find('size') as HTMLInputElement
    act(() => box.focus())
    pressKey('ArrowDown', box)
    expect(find('size-list')).not.toBeNull()
    const active = () => document.getElementById(box.getAttribute('aria-activedescendant') ?? '')?.textContent
    expect(active()).toBe('10')
    pressKey('ArrowDown', box)
    expect(active()).toBe('11')
    pressKey('ArrowUp', box)
    pressKey('ArrowUp', box)
    expect(active()).toBe('9')
    pressKey('Enter', box)
    expect(onCommit).toHaveBeenCalledWith('9')
  })

  it('filters by value, label and keywords as the person types', () => {
    render(<ComboInput value="Arial" options={FONTS} onCommit={() => undefined} filter label="Font" testId="font" emptyText="No fonts" />)
    const box = find('font') as HTMLInputElement
    type(box, 'song')
    expect(find('font-simsun')).not.toBeNull()
    expect(find('font-georgia')).toBeNull()
    type(box, 'zzz')
    expect(find('font-list')?.textContent).toBe('No fonts')
  })

  it('with keepFocus, the arrow and the list leave the keyboard where it was', () => {
    const onCommit = vi.fn()
    render(
      <>
        <textarea data-testid="document" />
        <ComboInput value="Arial" options={FONTS} onCommit={onCommit} keepFocus label="Font" testId="font" />
      </>,
    )
    const doc = find('document')!
    act(() => doc.focus())
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      find('font-arrow')!.dispatchEvent(down)
    })
    expect(down.defaultPrevented).toBe(true)
    click(find('font-arrow')!)
    expect(document.activeElement).toBe(doc)
    const onList = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      find('font-georgia')!.dispatchEvent(onList)
    })
    expect(onList.defaultPrevented).toBe(true)
    click(find('font-georgia')!)
    expect(onCommit).toHaveBeenCalledWith('Georgia')
    expect(document.activeElement).toBe(doc)
  })

  it('with keepFocus and listKeys, the open list takes Down, Up and Enter from the document; other keys stay the document\'s', () => {
    const onCommit = vi.fn()
    const typed = vi.fn()
    render(
      <>
        <textarea data-testid="document" onKeyDown={(event) => typed(event.key)} />
        <ComboInput value="Arial" options={FONTS} onCommit={onCommit} keepFocus listKeys label="Font" testId="font" />
      </>,
    )
    const doc = find('document')!
    act(() => doc.focus())
    // Closed: the keys are the document's.
    expect(pressKey('ArrowDown', doc).defaultPrevented).toBe(false)
    click(find('font-arrow')!)
    expect(document.activeElement).toBe(doc)
    // Enter before any row is moved to is the document's, and closes the list.
    expect(pressKey('Enter', doc).defaultPrevented).toBe(false)
    expect(find('font-list')).toBeNull()
    click(find('font-arrow')!)
    const down = pressKey('ArrowDown', doc)
    expect(down.defaultPrevented).toBe(true)
    // The first Down goes to the current value's row, the next one past it.
    const active = () => find('font-list')!.querySelector<HTMLElement>('[data-active]')?.textContent
    expect(active()).toBe('Arial')
    pressKey('ArrowDown', doc)
    pressKey('ArrowDown', doc)
    expect(active()).toBe('Georgia')
    pressKey('ArrowUp', doc)
    pressKey('ArrowDown', doc)
    expect(pressKey('a', doc).defaultPrevented).toBe(false)
    expect(typed.mock.calls.map(([key]) => key)).toEqual(['ArrowDown', 'Enter', 'a'])
    const enter = pressKey('Enter', doc)
    expect(enter.defaultPrevented).toBe(true)
    expect(onCommit).toHaveBeenCalledWith('Georgia')
    expect(find('font-list')).toBeNull()
    expect(document.activeElement).toBe(doc)
  })

  it('with keepFocus alone, the open list still takes no key but Escape', () => {
    render(
      <>
        <textarea data-testid="document" />
        <ComboInput value="Arial" options={FONTS} onCommit={() => undefined} keepFocus label="Font" testId="font" />
      </>,
    )
    const doc = find('document')!
    act(() => doc.focus())
    click(find('font-arrow')!)
    expect(pressKey('ArrowDown', doc).defaultPrevented).toBe(false)
    expect(find('font-list')!.querySelector('[data-active]')).toBeNull()
  })

  it('Escape anywhere and a press outside close the list', () => {
    render(
      <>
        <button type="button" data-testid="outside" />
        <ComboInput value="Arial" options={FONTS} onCommit={() => undefined} keepFocus label="Font" testId="font" />
      </>,
    )
    click(find('font-arrow')!)
    const escape = pressKey('Escape', document.body)
    expect(escape.defaultPrevented).toBe(true)
    expect(find('font-list')).toBeNull()
    click(find('font-arrow')!)
    act(() => {
      find('outside')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    })
    expect(find('font-list')).toBeNull()
  })

  it('a disabled box opens nothing', () => {
    render(<ComboInput value="Arial" options={FONTS} onCommit={() => undefined} disabled label="Font" testId="font" />)
    expect((find('font') as HTMLInputElement).disabled).toBe(true)
    click(find('font-arrow')!)
    expect(find('font-list')).toBeNull()
  })

  it('a search field of its own lists counted results, flat, and Enter picks the first', () => {
    const onCommit = vi.fn()
    render(<ComboInput value="Georgia" options={FONTS} label="Font" search={{ placeholder: 'Search fonts' }} groupTestIds={{ 'Recently Used': 'font-recent', 'All Fonts': 'font-all' }} onCommit={onCommit} testId="font" />)
    click(find('font-arrow')!)
    const search = find('font-search') as HTMLInputElement
    expect(search.placeholder).toBe('Search fonts')
    expect(document.activeElement).toBe(search)
    // The panel holds the field and the list; the groups carry their test ids.
    expect(find('font-panel')!.contains(find('font-list'))).toBe(true)
    expect(find('font-list')!.contains(search)).toBe(false)
    expect(find('font-recent')!.getAttribute('role')).toBe('group')
    expect(find('font-recent')!.querySelectorAll('[role="option"]')).toHaveLength(1)
    expect(find('font-all')!.querySelector('.kui-combo-input-heading')!.textContent).toBe('All Fonts')
    expect(find('font-all')!.querySelectorAll('[role="option"]')).toHaveLength(3)
    type(search, 'songti')
    expect(find('font-results')!.textContent).toBe('Results (1)')
    expect(find('font-all')).toBeNull()
    expect([...find('font-list')!.querySelectorAll('[role="option"]')].map((row) => row.textContent)).toEqual(['SimSun'])
    type(search, 'ar')
    // Arial is under two groups; a search lists it once.
    expect(find('font-results')!.textContent).toBe('Results (1)')
    type(search, 'zzz')
    expect(find('font-results')!.textContent).toBe('Results (0)')
    expect(find('font-empty')!.textContent).toBe('No matches')
    type(search, '')
    expect(find('font-results')).toBeNull()
    expect(find('font-all')).not.toBeNull()
    expect(document.activeElement).toBe(search)
    type(search, 'geo')
    pressKey('Enter', search)
    expect(onCommit).toHaveBeenCalledWith('Georgia')
    expect(find('font-panel')).toBeNull()
  })

  it("a search takes the kit's own results and heading; Down moves through them", () => {
    const onCommit = vi.fn()
    render(
      <ComboInput
        value=""
        options={FONTS}
        label="Font"
        search={{ results: (query) => (query === 'st' ? [{ value: 'SimSun', testId: 'font-result-SimSun' }] : []), heading: (count) => `Found ${count}` }}
        onCommit={onCommit}
        testId="font"
      />,
    )
    click(find('font-arrow')!)
    const search = find('font-search') as HTMLInputElement
    type(search, 'st')
    expect(find('font-results')!.textContent).toBe('Found 1')
    expect(find('font-result-SimSun')).not.toBeNull()
    pressKey('ArrowDown', search)
    expect(find('font-result-SimSun')!.getAttribute('data-active')).toBe('true')
    pressKey('Enter', search)
    expect(onCommit).toHaveBeenCalledWith('SimSun')
  })

  it('Escape in the search field closes the list and gives the keyboard back to the box', () => {
    render(<ComboInput value="Arial" options={FONTS} label="Font" search onCommit={() => undefined} testId="font" />)
    click(find('font-arrow')!)
    expect(document.activeElement).toBe(find('font-search'))
    pressKey('Escape', find('font-search'))
    expect(find('font-panel')).toBeNull()
    expect(document.activeElement).toBe(find('font'))
  })

  it('the search field takes the keyboard once the panel is placed, not while it is still hidden', () => {
    // A browser does not focus an element under `visibility: hidden`; jsdom does. Do as a browser.
    const focus = HTMLElement.prototype.focus
    const spy = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
      for (let at: HTMLElement | null = this; at; at = at.parentElement) if (at.style.visibility === 'hidden') return
      focus.call(this, options)
    })
    try {
      render(<ComboInput value="Arial" options={FONTS} label="Font" search onCommit={() => undefined} testId="font" />)
      click(find('font-arrow')!)
      expect(find('font-panel')!.style.visibility).toBe('')
      expect(document.activeElement).toBe(find('font-search'))
    } finally {
      spy.mockRestore()
    }
  })

  it('the empty state carries a test id without a search too', () => {
    render(<ComboInput value="" options={['8', '9']} label="Size" filter onCommit={() => undefined} testId="size" />)
    type(find('size') as HTMLInputElement, '7')
    expect(find('size-empty')!.textContent).toBe('No matches')
  })
})


describe('ComboInput footer and loading rows', () => {
  it('draws a row of actions under the list that can close it, and a spinner on a row being loaded', () => {
    const load = vi.fn()
    render(
      <ComboInput
        value="Inter"
        label="Font"
        options={[{ value: 'Inter' }, { value: 'Lora', loading: true, testId: 'font-lora' }]}
        onCommit={() => {}}
        footer={(close) => (
          <button
            type="button"
            data-testid="load-font"
            onClick={() => {
              load()
              close()
            }}
          >
            Load Font…
          </button>
        )}
        testId="font"
      />,
    )
    click(find('font-arrow')!)
    expect(find('font-panel')).not.toBeNull()
    expect(find('font-footer')!.textContent).toBe('Load Font…')
    expect(find('font-lora')!.getAttribute('aria-busy')).toBe('true')
    expect(find('font-lora')!.querySelector('.kui-combo-input-loading')).not.toBeNull()
    click(find('load-font')!)
    expect(load).toHaveBeenCalledTimes(1)
    expect(find('font-list')).toBeNull()
  })
})

describe('ComboInput for a form field', () => {
  it('commitOnBlur: leaving the box commits what was typed; Escape first drops it', () => {
    const onCommit = vi.fn()
    render(
      <>
        <ComboInput value="Draft" options={['Draft', 'Final']} onCommit={onCommit} commitOnBlur label="Status" testId="status" />
        <button type="button" data-testid="elsewhere" />
      </>,
    )
    const field = find('status') as HTMLInputElement
    act(() => field.focus())
    type(field, 'Approved')
    act(() => find('elsewhere')!.focus())
    expect(onCommit).toHaveBeenCalledWith('Approved')
    act(() => field.focus())
    type(field, 'Other')
    pressKey('Escape', field)
    act(() => find('elsewhere')!.focus())
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commitOnBlur: an onDone that moves the focus at once commits nothing more (Enter, a pick, Escape)', () => {
    const onCommit = vi.fn()
    const away = () => find('elsewhere')!.focus()
    render(
      <>
        <ComboInput value="Draft" options={['Draft', 'Final']} onCommit={onCommit} onDone={away} commitOnBlur filter label="Status" testId="status" />
        <button type="button" data-testid="elsewhere" />
      </>,
    )
    const field = find('status') as HTMLInputElement
    // Escape drops what is typed: the blur that onDone causes commits nothing.
    act(() => field.focus())
    type(field, 'Dropped')
    pressKey('Escape', field)
    if (document.activeElement === field) pressKey('Escape', field)
    expect(document.activeElement).toBe(find('elsewhere'))
    expect(onCommit).not.toHaveBeenCalled()
    // Enter commits once, not again on the blur.
    act(() => field.focus())
    type(field, 'Approved')
    pressKey('Enter', field)
    expect(onCommit.mock.calls).toEqual([['Approved']])
    // A picked row is the value, not the filter text typed before it.
    onCommit.mockClear()
    act(() => field.focus())
    type(field, 'Fi')
    act(() => document.querySelector<HTMLElement>('.kui-combo-input-option')!.click())
    expect(onCommit.mock.calls).toEqual([['Final']])
  })

  it('commitOnBlur commits the text typed last, even when the blur comes before a render', () => {
    const onCommit = vi.fn()
    render(
      <>
        <ComboInput value="Draft" options={['Draft']} onCommit={onCommit} commitOnBlur label="Status" testId="status" />
        <button type="button" data-testid="elsewhere" />
      </>,
    )
    const field = find('status') as HTMLInputElement
    act(() => field.focus())
    act(() => {
      nativeInputValue.call(field, 'Ab')
      field.dispatchEvent(new Event('input', { bubbles: true }))
      nativeInputValue.call(field, 'Abc')
      field.dispatchEvent(new Event('input', { bubbles: true }))
      find('elsewhere')!.focus()
    })
    expect(onCommit.mock.calls).toEqual([['Abc']])
  })

  it('without it, leaving the box drops the typed text', () => {
    const onCommit = vi.fn()
    render(
      <>
        <ComboInput value="Draft" options={['Draft']} onCommit={onCommit} label="Status" testId="status" />
        <button type="button" data-testid="elsewhere" />
      </>,
    )
    const field = find('status') as HTMLInputElement
    act(() => field.focus())
    type(field, 'Approved')
    act(() => find('elsewhere')!.focus())
    expect(onCommit).not.toHaveBeenCalled()
  })
})

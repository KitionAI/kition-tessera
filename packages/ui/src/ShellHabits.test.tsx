// @vitest-environment jsdom
// The shell habits of KitCommon 1.0: ZoomControl's percentage menu (CM-S2), FindBar (CM-S7),
// PropertiesDialog (CM-S10), and what Dialog takes over from Modal (CM-S5).
import { act, createRef, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStrings, StringsProvider, TESSERA_CATALOGS } from './context'
import { Button, Dialog, FindBar, parseZoomPercent, PropertiesDialog, ZoomControl, type FindBarHandle, type FindBarProps, type FindOptions } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const nativeInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!

let root: Root | null = null
let host: HTMLDivElement | null = null
beforeEach(() => {
  // jsdom lays nothing out: give every element a box, so focus helpers find the controls.
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(() => [{}] as unknown as DOMRectList)
})
afterEach(() => {
  if (root) act(() => root!.unmount())
  root = null
  host?.remove()
  host = null
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function render(node: ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
}

const byTest = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const press = (element: Element | null) => act(() => (element as HTMLElement).click())
function type(input: HTMLInputElement, text: string) {
  act(() => {
    nativeInputValue.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
function key(target: EventTarget, name: string, init: KeyboardEventInit = {}) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }))
  })
}

describe('ZoomControl with its percentage menu (CM-S2)', () => {
  const labels = { out: 'Zoom Out', in: 'Zoom In', fit: 'Fit' }

  it('draws zoom out, the slider, zoom in, and the percentage as a field with an arrow', () => {
    render(<ZoomControl zoom={1.25} onZoom={() => undefined} onFit={() => undefined} labels={labels} parts={['out', 'slider', 'in', 'value']} menu testId="zoom" />)
    const order = [...byTest('zoom')!.children].map((child) => child.getAttribute('data-testid') ?? child.className)
    expect(order).toEqual(['zoom-out', 'zoom-slider', 'zoom-in', 'kui-zoom-percent'])
    const field = byTest('kit-zoom') as HTMLInputElement
    expect(field.tagName).toBe('INPUT')
    expect(field.value).toBe('125%')
    expect(field.getAttribute('aria-label')).toBe('Zoom')
    expect(byTest('zoom-menu')?.getAttribute('aria-haspopup')).toBe('menu')
  })

  it('zooms to a typed value on Enter, within min and max, and puts the zoom back on Escape', () => {
    const onZoom = vi.fn()
    render(<ZoomControl zoom={1} onZoom={onZoom} min={0.1} max={4} labels={labels} menu />)
    const field = byTest('kit-zoom') as HTMLInputElement
    type(field, '150')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenLastCalledWith(1.5)
    type(field, '75 %')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenLastCalledWith(0.75)
    type(field, '9000')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenLastCalledWith(4)
    expect(onZoom).toHaveBeenCalledTimes(3)
    type(field, 'big')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenCalledTimes(3)
    expect(field.value).toBe('100%')
    type(field, '300')
    key(field, 'Escape')
    expect(field.value).toBe('100%')
    expect(onZoom).toHaveBeenCalledTimes(3)
  })

  it('opens a menu of Fit, Fit Width, Actual Size and the presets, the zoom now checked', () => {
    const onZoom = vi.fn()
    const onFit = vi.fn()
    const onFitWidth = vi.fn()
    render(<ZoomControl zoom={0.5} onZoom={onZoom} onFit={onFit} onFitWidth={onFitWidth} min={0.1} max={2} labels={labels} menu />)
    press(byTest('kit-zoom-menu'))
    const rows = [...byTest('kit-zoom-list')!.querySelectorAll('[role^="menuitem"]')]
    expect(rows.map((row) => row.textContent)).toEqual(['Fit', 'Fit Width', 'Actual Size', '25%', '50%', '75%', '100%', '150%', '200%'])
    expect(byTest('kit-zoom-menu-50')?.getAttribute('aria-checked')).toBe('true')
    press(byTest('kit-zoom-menu-fit-width'))
    expect(onFitWidth).toHaveBeenCalledTimes(1)
    press(byTest('kit-zoom-menu'))
    press(byTest('kit-zoom-menu-actual'))
    expect(onZoom).toHaveBeenLastCalledWith(1)
    press(byTest('kit-zoom-menu'))
    press(byTest('kit-zoom-menu-150'))
    expect(onZoom).toHaveBeenLastCalledWith(1.5)
    press(byTest('kit-zoom-menu'))
    press(byTest('kit-zoom-menu-fit'))
    expect(onFit).toHaveBeenCalledTimes(1)
  })

  it('has no Fit without onFit, no Fit Width without onFitWidth, and takes its own presets and Actual Size', () => {
    const onActualSize = vi.fn()
    render(<ZoomControl zoom={1} onZoom={() => undefined} onActualSize={onActualSize} presets={[0.5, 1]} labels={{ ...labels, actualSize: '100%' }} menu testId="z" />)
    press(byTest('z-menu'))
    expect([...byTest('z-list')!.querySelectorAll('[role^="menuitem"]')].map((row) => row.textContent)).toEqual(['100%', '50%', '100%'])
    press(byTest('z-menu-actual'))
    expect(onActualSize).toHaveBeenCalledTimes(1)
  })

  it('keeps the percentage as text without `menu`, and renderValue wins over it', () => {
    render(<ZoomControl zoom={1} onZoom={() => undefined} labels={labels} />)
    expect(byTest('kit-zoom')?.tagName).toBe('SPAN')
    act(() => root!.unmount())
    render(<ZoomControl zoom={1} onZoom={() => undefined} labels={labels} menu renderValue={(text) => <b data-testid="own">{text}</b>} />)
    expect(byTest('own')?.textContent).toBe('100%')
    expect(byTest('kit-zoom')).toBeNull()
  })

  it('reads typed zooms', () => {
    expect([parseZoomPercent('150'), parseZoomPercent('150%'), parseZoomPercent(' 12,5 % '), parseZoomPercent('.5'), parseZoomPercent('0'), parseZoomPercent('-20'), parseZoomPercent('x')]).toEqual([1.5, 1.5, 0.125, 0.005, null, null, null])
  })

  it('names the menu in the editor’s language', () => {
    render(
      <StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
        <ZoomControl zoom={1} onZoom={() => undefined} onFit={() => undefined} onFitWidth={() => undefined} labels={{ out: '缩小', in: '放大' }} menu />
      </StringsProvider>,
    )
    press(byTest('kit-zoom-menu'))
    expect([...byTest('kit-zoom-list')!.querySelectorAll('[role^="menuitem"]')].slice(0, 3).map((row) => row.textContent)).toEqual(['适合窗口', '适合宽度', '实际大小'])
  })
})

type FindHarnessProps = Partial<FindBarProps> & { matches?: number }

/** The bar with its text, options and replacement held as a kit holds them; `matches` per query. */
function FindHarness({ matches = 4, ...props }: FindHarnessProps) {
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<FindOptions>({ matchCase: false, wholeWord: false })
  const [replacement, setReplacement] = useState('')
  return (
    <div style={{ position: 'relative' }}>
      <FindBar
        query={query}
        onQueryChange={setQuery}
        count={query ? matches : null}
        current={query && matches ? 1 : null}
        options={options}
        onOptionsChange={setOptions}
        replacement={replacement}
        onReplacementChange={setReplacement}
        onNext={() => undefined}
        onPrevious={() => undefined}
        onClose={() => undefined}
        {...props}
      />
    </div>
  )
}

describe('FindBar (CM-S7)', () => {
  it('takes the keyboard in its find field, and counts the matches', () => {
    render(<FindHarness />)
    const bar = byTest('find-bar')!
    expect(bar.getAttribute('role')).toBe('search')
    const field = byTest('find-bar-input') as HTMLInputElement
    expect(document.activeElement).toBe(field)
    expect(byTest('find-bar-count')?.textContent).toBe('')
    expect((byTest('find-bar-next') as HTMLButtonElement).disabled).toBe(true)
    type(field, 'total')
    expect(byTest('find-bar-count')?.textContent).toBe('1 of 4')
    expect((byTest('find-bar-next') as HTMLButtonElement).disabled).toBe(false)
  })

  it('takes the words as they are typed, in both fields', () => {
    render(<FindHarness onReplace={() => undefined} replaceOpen />)
    for (const id of ['find-bar-input', 'find-bar-replace-input']) {
      const field = byTest(id)!
      expect(['autocorrect', 'autocapitalize', 'autocomplete', 'spellcheck'].map((name) => field.getAttribute(name)), id).toEqual(['off', 'off', 'off', 'false'])
    }
  })

  it('says when nothing matches', () => {
    render(<FindHarness matches={0} />)
    type(byTest('find-bar-input') as HTMLInputElement, 'zebra')
    expect(byTest('find-bar-count')?.textContent).toBe('No results')
    expect(byTest('find-bar-count')?.hasAttribute('data-none')).toBe(true)
    expect((byTest('find-bar-previous') as HTMLButtonElement).disabled).toBe(true)
  })

  it('goes to the next match on Enter, the previous on Shift+Enter, and closes on Escape', () => {
    const onNext = vi.fn()
    const onPrevious = vi.fn()
    const onClose = vi.fn()
    render(<FindHarness onNext={onNext} onPrevious={onPrevious} onClose={onClose} />)
    const field = byTest('find-bar-input') as HTMLInputElement
    type(field, 'total')
    key(field, 'Enter')
    key(field, 'Enter', { shiftKey: true })
    key(field, 'Enter', { isComposing: true })
    expect(onNext).toHaveBeenCalledTimes(1)
    expect(onPrevious).toHaveBeenCalledTimes(1)
    press(byTest('find-bar-next'))
    press(byTest('find-bar-previous'))
    expect([onNext.mock.calls.length, onPrevious.mock.calls.length]).toEqual([2, 2])
    key(field, 'Escape')
    press(byTest('find-bar-close'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('turns Match Case and Whole Word on and off', () => {
    const seen: FindOptions[] = []
    function Options() {
      const [options, setOptions] = useState<FindOptions>({ matchCase: false, wholeWord: false })
      return (
        <FindBar
          query="a"
          onQueryChange={() => undefined}
          options={options}
          onOptionsChange={(next) => {
            seen.push(next)
            setOptions(next)
          }}
          onNext={() => undefined}
          onPrevious={() => undefined}
          onClose={() => undefined}
        />
      )
    }
    render(<Options />)
    expect(byTest('find-bar-match-case')?.getAttribute('aria-label')).toBe('Match Case')
    press(byTest('find-bar-match-case'))
    press(byTest('find-bar-whole-word'))
    expect(seen).toEqual([
      { matchCase: true, wholeWord: false },
      { matchCase: true, wholeWord: true },
    ])
    expect(byTest('find-bar-match-case')?.getAttribute('aria-pressed')).toBe('true')
  })

  it('has no Replace row without replace callbacks, and opens it on demand with them', () => {
    render(<FindHarness />)
    expect(byTest('find-bar-toggle')).toBeNull()
    act(() => root!.unmount())
    const onReplace = vi.fn()
    const onReplaceAll = vi.fn()
    render(<FindHarness onReplace={onReplace} onReplaceAll={onReplaceAll} />)
    expect(byTest('find-bar-replace-input')).toBeNull()
    expect(byTest('find-bar-toggle')?.getAttribute('aria-expanded')).toBe('false')
    type(byTest('find-bar-input') as HTMLInputElement, 'colour')
    press(byTest('find-bar-toggle'))
    const replaceField = byTest('find-bar-replace-input') as HTMLInputElement
    expect(document.activeElement).toBe(replaceField)
    type(replaceField, 'color')
    key(replaceField, 'Enter')
    expect(onReplace).toHaveBeenCalledTimes(1)
    press(byTest('find-bar-replace'))
    press(byTest('find-bar-replace-all'))
    expect([onReplace.mock.calls.length, onReplaceAll.mock.calls.length]).toEqual([2, 1])
    expect(byTest('find-bar-replace')?.textContent).toBe('Replace')
    expect(byTest('find-bar-replace-all')?.textContent).toBe('Replace All')
  })

  it('shows the Replace row when the kit holds it open (Mod+Alt+F)', () => {
    const onReplaceOpenChange = vi.fn()
    render(<FindHarness onReplace={() => undefined} replaceOpen onReplaceOpenChange={onReplaceOpenChange} />)
    expect(byTest('find-bar-replace-input')).not.toBeNull()
    press(byTest('find-bar-toggle'))
    expect(onReplaceOpenChange).toHaveBeenCalledWith(false)
    // The kit holds it: still open until it says otherwise.
    expect(byTest('find-bar-replace-input')).not.toBeNull()
  })
})

describe('PropertiesDialog (CM-S10)', () => {
  const facts = [
    { label: 'Size', value: '2.4 MB' },
    { label: 'Pages', value: '12' },
  ]
  const fields = [
    { name: 'title', label: 'Title' },
    { name: 'author', label: 'Author' },
    { name: 'description', label: 'Description', kind: 'multiline' as const },
  ]

  function Harness({ onSave = () => undefined, onClose = () => undefined, error }: { onSave?: () => void; onClose?: () => void; error?: string }) {
    const [value, setValue] = useState<Record<string, string>>({ title: 'Report', author: 'Kai' })
    return <PropertiesDialog facts={facts} fields={fields} value={value} onChange={setValue} onSave={() => onSave()} onClose={onClose} error={error} />
  }

  it('shows the facts read only, then the metadata fields, and Cancel then Save', () => {
    render(<Harness />)
    expect(byTest('properties-dialog')?.getAttribute('aria-label')).toBe('Properties')
    expect([byTest('properties-dialog-fact-0')?.textContent, byTest('properties-dialog-fact-1')?.textContent]).toEqual(['Size2.4 MB', 'Pages12'])
    expect((byTest('properties-dialog-field-title') as HTMLInputElement).value).toBe('Report')
    expect(byTest('properties-dialog-field-description')?.tagName).toBe('TEXTAREA')
    const buttons = [...document.querySelectorAll('.kui-dialog-actions button')]
    expect(buttons.map((button) => button.textContent)).toEqual(['Cancel', 'Save'])
    expect(buttons[1].getAttribute('data-variant')).toBe('primary')
  })

  it('edits a field, saves on Save and on Enter in a one-line field, and cancels on Escape', () => {
    const onSave = vi.fn()
    const onClose = vi.fn()
    render(<Harness onSave={onSave} onClose={onClose} />)
    const title = byTest('properties-dialog-field-title') as HTMLInputElement
    type(title, 'Annual report')
    expect(title.value).toBe('Annual report')
    key(title, 'Enter')
    expect(onSave).toHaveBeenCalledTimes(1)
    press(byTest('properties-dialog-save'))
    expect(onSave).toHaveBeenCalledTimes(2)
    key(document.body, 'Escape')
    press(byTest('properties-dialog-cancel'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('shows a failure to save inside the dialog', () => {
    render(<Harness error="The file is read only" />)
    expect(byTest('properties-dialog-error')?.textContent).toBe('The file is read only')
    expect(byTest('properties-dialog-error')?.getAttribute('role')).toBe('alert')
  })

  it('has one Close button when there is nothing to change', () => {
    const onClose = vi.fn()
    render(<PropertiesDialog facts={facts} onClose={onClose} />)
    expect([...document.querySelectorAll('.kui-dialog-actions button')].map((button) => button.textContent)).toEqual(['Close'])
    press(byTest('properties-dialog-close'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('Dialog takes over what Modal’s users need (CM-S5)', () => {
  it('stays open on a press outside with dismissible false; Escape still closes', () => {
    const onClose = vi.fn()
    render(
      <Dialog title="Sort" onClose={onClose} dismissible={false} testId="d">
        body
      </Dialog>,
    )
    const backdrop = document.querySelector('.kui-dialog-backdrop')!
    act(() => backdrop.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })))
    expect(onClose).not.toHaveBeenCalled()
    key(document.body, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('reads a description with its title', () => {
    render(
      <Dialog title="Delete sheet" description="The sheet and its data go." onClose={() => undefined} testId="d">
        body
      </Dialog>,
    )
    const dialog = byTest('d')!
    const description = dialog.querySelector('.kui-dialog-description')!
    expect(description.textContent).toBe('The sheet and its data go.')
    expect(dialog.getAttribute('aria-describedby')).toBe(description.id)
  })

  it('gives the keyboard to a function of the kit as it closes, in place of the opener', () => {
    const back = vi.fn()
    function Open() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button data-testid="opener" />
          {open ? (
            <Dialog title="Paste Special" onClose={() => setOpen(false)} takeFocus returnFocus={back} actions={<Button data-testid="ok" onClick={() => setOpen(false)}>OK</Button>}>
              <input data-testid="first" />
            </Dialog>
          ) : null}
        </>
      )
    }
    render(<Open />)
    expect(document.activeElement).toBe(byTest('first'))
    press(byTest('ok'))
    expect(back).toHaveBeenCalledTimes(1)
  })

  it('disables its close button while work runs, and passes the kit’s handlers to its panel', () => {
    const onKeyDown = vi.fn()
    render(
      <Dialog title="Import" onClose={() => undefined} closeButton closeDisabled panelProps={{ onKeyDown, 'data-kind': 'import' }} testId="d">
        <input data-testid="field" />
      </Dialog>,
    )
    expect((byTest('d-close') as HTMLButtonElement).disabled).toBe(true)
    expect(byTest('d')?.getAttribute('data-kind')).toBe('import')
    expect(byTest('d')?.getAttribute('role')).toBe('dialog')
    key(byTest('field')!, 'a')
    expect(onKeyDown).toHaveBeenCalledTimes(1)
  })
})

describe('ZoomControl: limits, steps, presets, part test ids, and the keyboard after a typed zoom', () => {
  const labels = { out: 'Zoom Out', in: 'Zoom In', fit: 'Fit' }

  it('keeps zoom in, zoom out and a typed zoom within min and max, steps by `step`, and lists only presets inside them', () => {
    const onZoom = vi.fn()
    render(<ZoomControl zoom={0.5} onZoom={onZoom} min={0.5} max={2} step="tens" presets={[0.25, 0.5, 1, 3]} labels={labels} menu testId="z" />)
    press(byTest('z-out'))
    expect(onZoom).toHaveBeenLastCalledWith(0.5)
    press(byTest('z-in'))
    expect(onZoom).toHaveBeenLastCalledWith(0.6)
    const field = byTest('kit-zoom') as HTMLInputElement
    type(field, '10')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenLastCalledWith(0.5)
    press(byTest('z-menu'))
    expect([...byTest('z-list')!.querySelectorAll('[role^="menuitem"]')].map((row) => row.textContent)).toEqual(['Actual Size', '50%', '100%'])
  })

  it('takes a test id for each part', () => {
    render(<ZoomControl zoom={1} onZoom={() => undefined} labels={labels} menu testId="z" testIds={{ out: 'o', in: 'i', slider: 's', value: 'v', menu: 'm' }} />)
    for (const id of ['o', 'i', 's', 'v', 'm']) expect(byTest(id), id).not.toBeNull()
    expect(byTest('v')?.tagName).toBe('INPUT')
    act(() => root!.unmount())
    render(<ZoomControl zoom={1} onZoom={() => undefined} labels={labels} testIds={{ value: 'v' }} />)
    expect(byTest('v')?.tagName).toBe('SPAN')
  })

  it('lets the keyboard go after Enter in the percentage, and gives it back through returnFocus', () => {
    const returnFocus = vi.fn()
    const onZoom = vi.fn()
    render(<ZoomControl zoom={1} onZoom={onZoom} labels={labels} menu returnFocus={returnFocus} />)
    const field = byTest('kit-zoom') as HTMLInputElement
    act(() => field.focus())
    type(field, '200')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenLastCalledWith(2)
    expect(document.activeElement).not.toBe(field)
    expect(returnFocus).toHaveBeenCalledTimes(1)
  })
})

describe('FindBar: history, keys, the input method, and focus for the caller', () => {
  function History(props: Partial<FindBarProps>) {
    const [query, setQuery] = useState('draft')
    return <FindBar query={query} onQueryChange={setQuery} history={['alpha', 'beta', 'gamma']} onNext={() => undefined} onPrevious={() => undefined} onClose={() => undefined} {...props} />
  }

  it('recalls earlier queries with Up and Down, and gives back what was typed past the newest', () => {
    render(<History />)
    const field = byTest('find-bar-input') as HTMLInputElement
    const values: string[] = []
    for (const name of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown']) {
      key(field, name)
      values.push(field.value)
    }
    expect(values).toEqual(['gamma', 'beta', 'alpha', 'alpha', 'beta', 'gamma', 'draft'])
  })

  it('passes the keys of both fields to the caller first; a key it prevents is not the bar’s', () => {
    const onNext = vi.fn()
    const seen: string[] = []
    render(
      <FindHarness
        onNext={onNext}
        onReplace={() => undefined}
        replaceOpen
        onKeyDown={(event, field) => {
          seen.push(`${field}:${event.key}`)
          if (event.key === 'Enter' && field === 'find') event.preventDefault()
        }}
      />,
    )
    const field = byTest('find-bar-input') as HTMLInputElement
    type(field, 'total')
    key(field, 'Enter')
    key(field, 'F3')
    key(byTest('find-bar-replace-input')!, 'Tab')
    expect(seen).toEqual(['find:Enter', 'find:F3', 'replace:Tab'])
    expect(onNext).not.toHaveBeenCalled()
  })

  it('does not step while an input method composes', () => {
    const onNext = vi.fn()
    render(<FindHarness onNext={onNext} />)
    const field = byTest('find-bar-input') as HTMLInputElement
    type(field, '合计')
    key(field, 'Enter', { isComposing: true })
    key(field, 'Enter', { keyCode: 229 })
    expect(onNext).not.toHaveBeenCalled()
    key(field, 'Enter')
    expect(onNext).toHaveBeenCalledTimes(1)
  })

  it('gives the caller the field and a handle to focus and select the query, or the Replace field', () => {
    const input = createRef<HTMLInputElement>()
    const handle = createRef<FindBarHandle>()
    render(
      <>
        <button data-testid="elsewhere" />
        <FindHarness autoFocus={false} inputRef={input} handleRef={handle} onReplace={() => undefined} replaceOpen />
      </>,
    )
    expect(input.current).toBe(byTest('find-bar-input'))
    type(input.current!, 'total')
    act(() => byTest('elsewhere')!.focus())
    act(() => handle.current!.focus())
    expect(document.activeElement).toBe(input.current)
    expect([input.current!.selectionStart, input.current!.selectionEnd]).toEqual([0, 5])
    act(() => handle.current!.focusReplace())
    expect(document.activeElement).toBe(byTest('find-bar-replace-input'))
  })

  it('selects the query whenever the field takes the keyboard, with selectOnFocus', () => {
    render(<FindHarness autoFocus={false} selectOnFocus />)
    const field = byTest('find-bar-input') as HTMLInputElement
    type(field, 'total')
    act(() => field.setSelectionRange(5, 5))
    act(() => field.blur())
    act(() => field.focus())
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 5])
  })
})

describe('Round 4: the zoom field keeps its selection, FindBar keeps no text of its own', () => {
  it('selects the percentage on the press that focuses it and keeps it through that mouseup; a later click places the caret', () => {
    render(<ZoomControl zoom={1.25} onZoom={() => undefined} labels={{ out: 'Zoom Out', in: 'Zoom In' }} menu />)
    const field = byTest('kit-zoom') as HTMLInputElement
    const mouse = (type: string) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true })
      act(() => void field.dispatchEvent(event))
      return event
    }
    // The sequence a click makes: mousedown, focus, then mouseup (where WebKit would drop the selection).
    mouse('mousedown')
    act(() => field.focus())
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4])
    act(() => field.setSelectionRange(2, 2))
    const up = mouse('mouseup')
    expect(up.defaultPrevented).toBe(true)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4])
    // A second click on the focused field is the platform's.
    mouse('mousedown')
    expect(mouse('mouseup').defaultPrevented).toBe(false)
  })

  it('clears its field when the caller sets the query to empty, also after walking the history', () => {
    function Outside() {
      const [query, setQuery] = useState('total')
      return (
        <>
          <button data-testid="clear" onClick={() => setQuery('')} />
          <FindBar query={query} onQueryChange={setQuery} history={['alpha', 'beta']} count={query ? 2 : null} current={query ? 1 : null} onNext={() => undefined} onPrevious={() => undefined} onClose={() => undefined} />
        </>
      )
    }
    render(<Outside />)
    const field = byTest('find-bar-input') as HTMLInputElement
    press(byTest('clear'))
    expect(field.value).toBe('')
    expect(byTest('find-bar-count')?.textContent).toBe('')
    type(field, 'gamma')
    key(field, 'ArrowUp')
    expect(field.value).toBe('beta')
    press(byTest('clear'))
    expect(field.value).toBe('')
    // Down does not bring back what was typed before the query was cleared.
    key(field, 'ArrowDown')
    expect(field.value).toBe('')
  })
})

describe('ZoomControl: the slider’s own ends', () => {
  it('maps the slider from sliderMin to sliderMax while a typed zoom keeps to min and max', () => {
    const onZoom = vi.fn()
    render(<ZoomControl zoom={1} onZoom={onZoom} min={0.01} max={64} sliderMin={0.1} sliderMax={4} sliderWidth={160} labels={{ out: 'Zoom Out', in: 'Zoom In' }} menu testId="z" />)
    const slider = byTest('z-slider') as HTMLInputElement
    expect(slider.style.width).toBe('160px')
    type(slider, '1')
    expect(onZoom).toHaveBeenLastCalledWith(4)
    type(slider, '0')
    expect(onZoom).toHaveBeenLastCalledWith(0.1)
    const field = byTest('kit-zoom') as HTMLInputElement
    type(field, '3200')
    key(field, 'Enter')
    expect(onZoom).toHaveBeenLastCalledWith(32)
  })

  it('holds the thumb at the slider’s end for a zoom past it', () => {
    render(<ZoomControl zoom={20} onZoom={() => undefined} min={0.01} max={64} sliderMin={0.1} sliderMax={4} labels={{ out: 'Zoom Out', in: 'Zoom In' }} testId="z" />)
    expect(Number((byTest('z-slider') as HTMLInputElement).value)).toBe(1)
  })
})


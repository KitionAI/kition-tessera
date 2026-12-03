// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import ts from 'typescript'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createStrings, StringsProvider, TESSERA_CATALOGS } from './context'
import { Button, ExportDialog, formatBytes, type ExportDialogProps, type ExportField, type ExportFormat, type ExportScope, type ExportValue } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const here = dirname(fileURLToPath(import.meta.url))
const nativeInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!

let root: Root | null = null
let host: HTMLDivElement | null = null
afterEach(() => {
  if (root) act(() => root!.unmount())
  root = null
  host?.remove()
  host = null
  document.body.innerHTML = ''
  vi.useRealTimers()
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

const FORMATS: ExportFormat[] = [
  { id: 'png', label: 'PNG', extension: 'png' },
  { id: 'jpg', label: 'JPEG', extension: 'jpg' },
  { id: 'pdf', label: 'PDF', extension: 'pdf' },
]
const SCOPES: ExportScope[] = [
  { id: 'all', label: 'All pages' },
  { id: 'current', label: 'Current page' },
  { id: 'range', label: 'Pages', range: true },
]
const FIELDS: ExportField[] = [
  { kind: 'scale', name: 'scale', label: 'Scale', formats: ['png', 'jpg'], ppi: 72 },
  { kind: 'slider', name: 'quality', label: 'Quality', formats: ['jpg'], default: 90 },
  { kind: 'color', name: 'background', label: 'Background', formats: ['png', 'jpg'] },
  { kind: 'boolean', name: 'embedFonts', label: 'Embed fonts', formats: ['pdf'] },
  { kind: 'choice', name: 'colorSpace', label: 'Colors', formats: ['pdf'], options: [{ value: 'rgb', label: 'RGB' }, { value: 'cmyk', label: 'CMYK' }], default: 'rgb' },
  { kind: 'number', name: 'bleed', label: 'Bleed', formats: ['pdf'], min: 0, max: 72, unit: 'pt', default: 0 },
]

type HarnessProps = Partial<ExportDialogProps> & { start?: ExportValue; seen?: ExportValue[]; startScope?: string }

/** The dialog with its values and scope held as a kit holds them; every change is recorded in `seen`. */
function Harness({ start = { format: 'png', scale: 1, background: '#ffffff' }, seen, startScope = 'all', ...props }: HarnessProps) {
  const [value, setValue] = useState<ExportValue>(start)
  const [scope, setScope] = useState(startScope)
  return (
    <ExportDialog
      formats={FORMATS}
      scopes={SCOPES}
      fields={FIELDS}
      value={value}
      onChange={(next) => {
        seen?.push(next)
        setValue(next)
      }}
      scope={scope}
      onScopeChange={setScope}
      onExport={() => undefined}
      onClose={() => undefined}
      {...props}
    />
  )
}

const rowLabels = () => [...document.querySelectorAll('.kui-export-label')].map((label) => label.textContent)

describe('ExportDialog', () => {
  it('draws its rows from the top: format, scope, the format’s options, destination (CM-F8)', () => {
    render(<Harness destination={{ label: 'Documents' }} />)
    expect(byTest('export-dialog')?.getAttribute('role')).toBe('dialog')
    expect(byTest('export-dialog')?.getAttribute('aria-label')).toBe('Export')
    expect(rowLabels()).toEqual(['Format', 'Range', 'Scale', 'Resolution', 'Background', 'Save to'])
  })

  it('shows up to six formats as a segmented choice, and more as a drop-down', () => {
    render(<Harness />)
    const group = byTest('export-dialog-format')!
    expect(group.getAttribute('role')).toBe('group')
    expect([...group.querySelectorAll('button')].map((button) => [button.textContent, button.getAttribute('aria-pressed')])).toEqual([
      ['PNG', 'true'],
      ['JPEG', 'false'],
      ['PDF', 'false'],
    ])
    act(() => root!.unmount())
    const many = Array.from({ length: 7 }, (_, index) => ({ id: `f${index}`, label: `F${index}`, extension: `f${index}` }))
    render(<Harness formats={many} start={{ format: 'f3' }} />)
    const select = byTest('export-dialog-format') as HTMLSelectElement
    expect(select.tagName).toBe('SELECT')
    expect(select.value).toBe('f3')
    expect(select.options).toHaveLength(7)
  })

  it('shows the options of the chosen format only, and keeps every other value when one changes', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'png', scale: 2, background: '#ffffff', pages: '' }} />)
    expect(byTest('export-dialog-field-quality')).toBeNull()
    press(byTest('export-dialog-format-jpg'))
    expect(seen.at(-1)).toEqual({ format: 'jpg', scale: 2, background: '#ffffff', pages: '' })
    expect(rowLabels()).toEqual(['Format', 'Range', 'Scale', 'Resolution', 'Quality', 'Background'])
    // A field's default shows while the value has none.
    expect((byTest('export-dialog-field-quality-input') as HTMLInputElement).value).toBe('90')
    press(byTest('export-dialog-format-pdf'))
    expect(rowLabels()).toEqual(['Format', 'Range', '', 'Colors', 'Bleed'])
    expect(byTest('export-dialog-field-embedFonts')).not.toBeNull()
  })

  it('has Cancel then Export at the bottom right, Export the primary button (CM-S5)', () => {
    render(<Harness />)
    const buttons = [...document.querySelectorAll('.kui-dialog-actions button')]
    expect(buttons.map((button) => button.textContent)).toEqual(['Cancel', 'Export'])
    expect(buttons[1].getAttribute('data-variant')).toBe('primary')
  })

  it('calls onExport once per press of Export, and onClose for Cancel and Escape', () => {
    const onExport = vi.fn()
    const onClose = vi.fn()
    render(<Harness onExport={onExport} onClose={onClose} />)
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenCalledTimes(1)
    press(byTest('export-dialog-cancel'))
    expect(onClose).toHaveBeenCalledTimes(1)
    key(document.body, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('exports on Enter in a one-line field, after the field has committed what was typed', () => {
    vi.useFakeTimers()
    const onExport = vi.fn()
    const seen: ExportValue[] = []
    render(<Harness onExport={onExport} seen={seen} start={{ format: 'pdf' }} />)
    const bleed = byTest('export-dialog-field-bleed-input') as HTMLInputElement
    act(() => bleed.focus())
    type(bleed, '9')
    key(bleed, 'Enter')
    expect(seen.at(-1)).toMatchObject({ format: 'pdf', bleed: 9 })
    expect(onExport).not.toHaveBeenCalled()
    act(() => vi.runAllTimers())
    expect(onExport).toHaveBeenCalledTimes(1)
  })

  it('does not export while disabled', () => {
    const onExport = vi.fn()
    render(<Harness onExport={onExport} exportDisabled />)
    expect((byTest('export-dialog-export') as HTMLButtonElement).disabled).toBe(true)
  })

  it('shows the progress while running, with Stop only when the export can be stopped (CM-F13)', () => {
    const onStop = vi.fn()
    const onClose = vi.fn()
    const onExport = vi.fn()
    render(<Harness state={{ status: 'running', progress: 0.4, phrase: 'Writing page 2 of 5' }} onStop={onStop} onClose={onClose} onExport={onExport} />)
    const bar = byTest('export-dialog-progress')!.querySelector('[role="progressbar"]')!
    expect(bar.getAttribute('aria-valuenow')).toBe('40')
    expect(byTest('export-dialog-progress')!.textContent).toContain('Writing page 2 of 5')
    expect([...document.querySelectorAll('.kui-dialog-actions button')].map((button) => button.textContent)).toEqual(['Stop', 'Export'])
    expect((byTest('export-dialog-export') as HTMLButtonElement).disabled).toBe(true)
    // The values cannot change while it runs.
    expect((document.querySelector('.kui-export-rows') as HTMLFieldSetElement).disabled).toBe(true)
    press(byTest('export-dialog-stop'))
    expect(onStop).toHaveBeenCalledTimes(1)
    // Escape does not close a running export.
    key(document.body, 'Escape')
    expect(onClose).not.toHaveBeenCalled()
    expect(onExport).not.toHaveBeenCalled()
  })

  it('has no Stop for an export that cannot be stopped, and Cancel waits for it', () => {
    render(<Harness state={{ status: 'running' }} />)
    expect(byTest('export-dialog-stop')).toBeNull()
    expect((byTest('export-dialog-cancel') as HTMLButtonElement).disabled).toBe(true)
    // No fraction: the bar moves without a value, and the phrase says it exports.
    const bar = byTest('export-dialog-progress')!.querySelector('[role="progressbar"]')!
    expect(bar.hasAttribute('aria-valuenow')).toBe(false)
    expect(bar.hasAttribute('data-indeterminate')).toBe(true)
    expect(byTest('export-dialog-progress')!.textContent).toContain('Exporting…')
  })

  it('shows a failure inside the dialog and keeps the values (CM-F12)', () => {
    render(<Harness state={{ status: 'error', reason: 'the disk is full' }} start={{ format: 'jpg', scale: 2, quality: 70 }} />)
    const notice = byTest('export-dialog-error')!
    expect(notice.getAttribute('role')).toBe('alert')
    expect(notice.textContent).toBe('Export failed: the disk is full')
    expect(byTest('export-dialog-format-jpg')?.getAttribute('aria-pressed')).toBe('true')
    expect((byTest('export-dialog-field-quality-input') as HTMLInputElement).value).toBe('70')
    expect((byTest('export-dialog-export') as HTMLButtonElement).disabled).toBe(false)
  })

  it('shows the raster scale as 1×, 2×, 3× and a custom value, with the resolution in ppi linked to it (CM-F14)', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} />)
    const segments = [...byTest('export-dialog-field-scale')!.querySelectorAll('button')]
    expect(segments.map((button) => button.textContent)).toEqual(['1×', '2×', '3×', 'Custom'])
    expect((byTest('export-dialog-field-scale-ppi-input') as HTMLInputElement).value).toBe('72')
    press(byTest('export-dialog-field-scale-2'))
    expect(seen.at(-1)?.scale).toBe(2)
    expect((byTest('export-dialog-field-scale-ppi-input') as HTMLInputElement).value).toBe('144')
    // Typing a resolution sets the same scale.
    const ppi = byTest('export-dialog-field-scale-ppi-input') as HTMLInputElement
    act(() => ppi.focus())
    type(ppi, '300')
    key(ppi, 'Enter')
    expect(seen.at(-1)?.scale).toBeCloseTo(300 / 72)
    // A scale that is not a preset shows as Custom, with its value.
    expect(byTest('export-dialog-field-scale-custom')?.getAttribute('aria-pressed')).toBe('true')
    expect((byTest('export-dialog-field-scale-custom-input') as HTMLInputElement).value).toBe('4.17')
  })

  it('opens the custom scale field on Custom and keeps it while the value equals a preset', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} />)
    expect(byTest('export-dialog-field-scale-custom-input')).toBeNull()
    press(byTest('export-dialog-field-scale-custom'))
    const custom = byTest('export-dialog-field-scale-custom-input') as HTMLInputElement
    act(() => custom.focus())
    type(custom, '2')
    key(custom, 'Enter')
    expect(seen.at(-1)?.scale).toBe(2)
    expect(byTest('export-dialog-field-scale-custom-input')).not.toBeNull()
  })

  it('sets a background colour or transparent, and goes back to the colour', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'png', background: '#336699' }} />)
    const swatch = byTest('export-dialog-field-background') as HTMLInputElement
    expect(swatch.value).toBe('#336699')
    press(byTest('export-dialog-field-background-transparent'))
    expect(seen.at(-1)?.background).toBe('transparent')
    expect(swatch.disabled).toBe(true)
    press(byTest('export-dialog-field-background-transparent'))
    expect(seen.at(-1)?.background).toBe('#336699')
  })

  it('draws a boolean as a check box, a choice as a drop-down, a whole number from 0 to 100 as a slider', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'pdf' }} />)
    press(byTest('export-dialog-field-embedFonts'))
    expect(seen.at(-1)?.embedFonts).toBe(true)
    const choice = byTest('export-dialog-field-colorSpace') as HTMLSelectElement
    expect(choice.value).toBe('rgb')
    act(() => {
      choice.value = 'cmyk'
      choice.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(seen.at(-1)?.colorSpace).toBe('cmyk')
    press(byTest('export-dialog-format-jpg'))
    const slider = byTest('export-dialog-field-quality-slider') as HTMLInputElement
    expect([slider.type, slider.min, slider.max, slider.value]).toEqual(['range', '0', '100', '90'])
    type(slider, '55')
    expect(seen.at(-1)?.quality).toBe(55)
  })

  it('shows a field for a page range while the range scope is chosen, kept in `pages`', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} />)
    expect(byTest('export-dialog-pages')).toBeNull()
    press(byTest('export-dialog-scope-range'))
    const pages = byTest('export-dialog-pages') as HTMLInputElement
    expect(pages.placeholder).toBe('1-3, 5')
    type(pages, '1-3,5')
    expect(seen.at(-1)?.pages).toBe('1-3,5')
  })

  it('draws no scope row for one scope, and a drop-down for more than four', () => {
    render(<Harness scopes={[{ id: 'all', label: 'Everything' }]} />)
    expect(rowLabels()).not.toContain('Range')
    act(() => root!.unmount())
    const many = Array.from({ length: 6 }, (_, index) => ({ id: `a${index}`, label: `Artboard ${index}` }))
    render(<Harness scopes={many} startScope="a2" />)
    const select = byTest('export-dialog-scope') as HTMLSelectElement
    expect(select.tagName).toBe('SELECT')
    expect(select.value).toBe('a2')
  })

  it('offers Choose… only when the host can choose a place (CM-F11, CM-H1)', () => {
    render(<Harness destination={{ label: 'Projects/Brochure' }} />)
    expect(byTest('export-dialog-destination')?.textContent).toBe('Projects/Brochure')
    expect(byTest('export-dialog-choose')).toBeNull()
    act(() => root!.unmount())
    const onChoose = vi.fn()
    render(<Harness destination={{ label: 'Projects', onChoose }} />)
    expect(byTest('export-dialog-choose')?.textContent).toBe('Choose…')
    press(byTest('export-dialog-choose'))
    expect(onChoose).toHaveBeenCalledTimes(1)
  })

  it('draws the preview on the left with the result’s pixel size and byte size', () => {
    render(<Harness preview={{ content: () => <img alt="" data-testid="picture" />, width: 1920, height: 1080, bytes: 1_258_291 }} />)
    const dialog = byTest('export-dialog')!
    const layout = dialog.querySelector('.kui-export')!
    expect(layout.firstElementChild).toBe(byTest('export-dialog-preview'))
    expect(byTest('picture')).not.toBeNull()
    expect(byTest('export-dialog-facts')?.textContent).toBe('1920 × 1080 px · 1.2 MB')
    act(() => root!.unmount())
    render(<Harness preview={{ content: null, pending: true }} />)
    expect(byTest('export-dialog-facts')?.textContent).toBe('Updating the preview…')
    expect(byTest('export-dialog-preview')?.getAttribute('aria-busy')).toBe('true')
    act(() => root!.unmount())
    render(<Harness preview={{ content: null, error: 'No artboard' }} />)
    expect(byTest('export-dialog-preview')?.textContent).toContain('No artboard')
    act(() => root!.unmount())
    render(<Harness />)
    expect(byTest('export-dialog-preview')).toBeNull()
  })

  it('takes its labels from the editor’s strings, and any label from `labels`', () => {
    const strings = createStrings(TESSERA_CATALOGS, 'zh-CN')
    render(
      <StringsProvider strings={strings}>
        <Harness labels={{ cancel: 'Close' }} state={{ status: 'error', reason: '磁盘已满' }} />
      </StringsProvider>,
    )
    expect(byTest('export-dialog')?.getAttribute('aria-label')).toBe('导出')
    expect([...document.querySelectorAll('.kui-dialog-actions button')].map((button) => button.textContent)).toEqual(['Close', '导出'])
    expect(byTest('export-dialog-error')?.textContent).toBe('导出失败：磁盘已满')
  })

  it('writes byte counts for people', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(3482)).toBe('3.4 KB')
    expect(formatBytes(48_000)).toBe('47 KB')
    expect(formatBytes(1_258_291)).toBe('1.2 MB')
  })

  it('knows no host and no engine: it imports React and Tessera only', () => {
    const source = readFileSync(join(here, 'ExportDialog.tsx'), 'utf8')
    const imports = ts.preProcessFile(source, true, true).importedFiles.map((file) => file.fileName)
    for (const name of imports) expect(name === 'react' || name.startsWith('./'), name).toBe(true)
    expect(source).not.toMatch(/postMessage|Worker|fetch\(|\.invoke\(|\.run\(/)
  })
})

describe('ExportDialog: text, an optional check box, a scale’s default, fields by scope', () => {
  it('draws a text parameter with its suggestions', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'pdf' }} fields={[{ kind: 'text', name: 'paper', label: 'Paper', placeholder: 'A4', options: ['A4', 'Letter'] }]} />)
    const field = byTest('export-dialog-field-paper') as HTMLInputElement
    expect(field.placeholder).toBe('A4')
    const list = document.getElementById(field.getAttribute('list')!) as HTMLDataListElement
    expect([...list.options].map((option) => option.value)).toEqual(['A4', 'Letter'])
    type(field, 'Tabloid')
    expect(seen.at(-1)).toEqual({ format: 'pdf', paper: 'Tabloid' })
  })

  it('leaves an optional check box unset (mixed, with its hint, the key absent) and cycles unset, on, off, unset', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'pdf' }} fields={[{ kind: 'boolean', name: 'marks', label: 'Crop marks', optional: true }]} />)
    const box = () => byTest('export-dialog-field-marks') as HTMLInputElement
    expect(box().indeterminate).toBe(true)
    expect(byTest('export-dialog-field-marks-unset')?.textContent).toBe('Document default')
    press(box())
    expect(seen.at(-1)).toEqual({ format: 'pdf', marks: true })
    expect(box().indeterminate).toBe(false)
    expect(byTest('export-dialog-field-marks-unset')).toBeNull()
    press(box())
    expect(seen.at(-1)).toEqual({ format: 'pdf', marks: false })
    press(box())
    expect(seen.at(-1)).toEqual({ format: 'pdf' })
    expect('marks' in seen.at(-1)!).toBe(false)
    expect(box().indeterminate).toBe(true)
  })

  it('names the unset state as the field says, and keeps a plain check box on and off', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'pdf' }} fields={[{ kind: 'boolean', name: 'marks', label: 'Crop marks', optional: true, unsetLabel: 'As the printer sets it' }, { kind: 'boolean', name: 'bleed', label: 'Bleed' }]} />)
    expect(byTest('export-dialog-field-marks-unset')?.textContent).toBe('As the printer sets it')
    const plain = byTest('export-dialog-field-bleed') as HTMLInputElement
    expect(plain.indeterminate).toBe(false)
    press(plain)
    press(plain)
    expect(seen.map((value) => value.bleed)).toEqual([true, false])
  })

  it('shows a scale’s default while the value has none', () => {
    render(<Harness start={{ format: 'png' }} fields={[{ kind: 'scale', name: 'scale', label: 'Scale', default: 2, ppi: 72 }]} />)
    expect(byTest('export-dialog-field-scale-2')?.getAttribute('aria-pressed')).toBe('true')
    expect(byTest('export-dialog-field-scale-1')?.getAttribute('aria-pressed')).toBe('false')
    expect((byTest('export-dialog-field-scale-ppi-input') as HTMLInputElement).value).toBe('144')
  })

  it('takes fields from a function of the values and the scope', () => {
    const fields = vi.fn((value: ExportValue, scope: string | undefined): ExportField[] => (scope === 'range' ? [{ kind: 'boolean', name: 'collate', label: `Collate ${value.format}` }] : []))
    render(<Harness fields={fields} />)
    expect(byTest('export-dialog-field-collate')).toBeNull()
    press(byTest('export-dialog-scope-range'))
    expect(byTest('export-dialog-field-collate')).not.toBeNull()
    expect(fields).toHaveBeenLastCalledWith(expect.objectContaining({ format: 'png' }), 'range')
    expect(document.querySelector('.kui-export-rows')?.textContent).toContain('Collate png')
  })
})

describe('ExportDialog: round 5 (defaultScope, extra actions, clearable numbers, sizes, test ids, Escape while running)', () => {
  it('starts at defaultScope while it holds the scope', () => {
    const changes: string[] = []
    render(<ExportDialog formats={FORMATS} scopes={SCOPES} defaultScope="current" onScopeChange={(scope) => changes.push(scope)} value={{ format: 'png' }} onChange={() => undefined} onExport={() => undefined} onClose={() => undefined} />)
    expect(byTest('export-dialog-scope-current')?.getAttribute('aria-pressed')).toBe('true')
    press(byTest('export-dialog-scope-all'))
    expect(byTest('export-dialog-scope-all')?.getAttribute('aria-pressed')).toBe('true')
    expect(changes).toEqual(['all'])
  })

  it('draws the kit’s buttons before Cancel, given the format, the scope and the values', () => {
    const extra = vi.fn((current: { format: string; scope: string | undefined; fields: ExportValue }) => <Button data-testid="queue">{`Queue ${current.format} ${current.scope}`}</Button>)
    render(<Harness extraActions={extra} start={{ format: 'jpg', quality: 80 }} startScope="current" />)
    expect([...document.querySelectorAll('.kui-dialog-actions button')].map((button) => button.textContent)).toEqual(['Queue jpg current', 'Cancel', 'Export'])
    expect(extra).toHaveBeenLastCalledWith({ format: 'jpg', scope: 'current', fields: { format: 'jpg', quality: 80 } })
  })

  it('lets a clearable number be emptied: the key leaves the value and the default shows as the placeholder', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'pdf', dpi: 300 }} fields={[{ kind: 'number', name: 'dpi', label: 'Resolution', clearable: true, default: 150 }]} />)
    const input = byTest('export-dialog-field-dpi-input') as HTMLInputElement
    expect(input.value).toBe('300')
    act(() => input.focus())
    type(input, '')
    key(input, 'Enter')
    expect(seen.at(-1)).toEqual({ format: 'pdf' })
    expect(input.value).toBe('')
    expect(input.placeholder).toBe('150')
  })

  it('draws a size as width × height in pixels, linked to keep the ratio until the link is turned off', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'png', width: 1920, height: 1080 }} fields={[{ kind: 'size', name: 'size', label: 'Size' }]} />)
    const width = byTest('export-dialog-field-size-width-input') as HTMLInputElement
    expect([width.value, (byTest('export-dialog-field-size-height-input') as HTMLInputElement).value]).toEqual(['1920', '1080'])
    act(() => width.focus())
    type(width, '960')
    key(width, 'Enter')
    expect(seen.at(-1)).toEqual({ format: 'png', width: 960, height: 540 })
    press(byTest('export-dialog-field-size-link'))
    const height = byTest('export-dialog-field-size-height-input') as HTMLInputElement
    act(() => height.focus())
    type(height, '100')
    key(height, 'Enter')
    expect(seen.at(-1)).toEqual({ format: 'png', width: 960, height: 100 })
  })

  it('gives every control of the scale row its own test id', () => {
    render(<Harness />)
    press(byTest('export-dialog-field-scale-custom'))
    const ids = [...document.querySelectorAll('.kui-export-scale [data-testid]')].map((element) => element.getAttribute('data-testid'))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining(['export-dialog-field-scale-1', 'export-dialog-field-scale-2', 'export-dialog-field-scale-3', 'export-dialog-field-scale-custom', 'export-dialog-field-scale-custom-input']))
  })

  it('stops a running export on the first Escape and closes on the second', () => {
    const onStop = vi.fn()
    const onClose = vi.fn()
    render(<Harness state={{ status: 'running', progress: 0.2 }} onStop={onStop} onClose={onClose} />)
    key(document.body, 'Escape')
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
    key(document.body, 'Escape')
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on Escape once the export is no longer running', () => {
    const onClose = vi.fn()
    render(<Harness state={{ status: 'idle' }} onStop={() => undefined} onClose={onClose} />)
    key(document.body, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})


function choose(select: HTMLSelectElement, value: string) {
  act(() => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('ExportDialog destination, size presets and format changes (kc-tessera6)', () => {
  it('edits the suggested stem and exports it with the selected extension (CM-F11)', () => {
    vi.useFakeTimers()
    const onExport = vi.fn()
    const onFileNameChange = vi.fn()
    render(<Harness start={{ format: 'png' }} formats={[FORMATS[0], { id: 'jpeg', label: 'JPEG', extension: 'jpg' }]}
      destination={{ label: 'Pictures', suggestedName: 'Map.v2.png', onFileNameChange }} onExport={onExport} />)
    const name = byTest('export-dialog-file-name') as HTMLInputElement
    const extension = document.getElementById(name.getAttribute('aria-describedby')!)!
    expect(name.closest('.kui-export-row')).toBe(byTest('export-dialog-destination')!.closest('.kui-export-row'))
    expect(name.getAttribute('aria-label')).toBe('File name')
    expect([name.value, extension.textContent]).toEqual(['Map.v2', '.png'])
    type(name, '新版 2')
    expect(onFileNameChange).toHaveBeenLastCalledWith('新版 2')
    press(byTest('export-dialog-format-jpeg'))
    expect([name.value, extension.textContent]).toEqual(['新版 2', '.jpg'])
    key(name, 'Enter', { isComposing: true })
    act(() => vi.runAllTimers())
    expect(onExport).not.toHaveBeenCalled()
    key(name, 'Enter')
    act(() => vi.runAllTimers())
    expect(onExport.mock.calls).toEqual([[{ format: 'jpeg', fileName: '新版 2.jpg' }]])
    type(name, '')
    expect(onFileNameChange).toHaveBeenLastCalledWith('Map.v2')
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'jpeg', fileName: 'Map.v2.jpg' })
  })

  it('refuses illegal names inline, including on Enter, until corrected', () => {
    vi.useFakeTimers()
    const onExport = vi.fn()
    const onFileNameChange = vi.fn()
    render(<StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
      <Harness start={{ format: 'pdf' }} destination={{ label: '文档', suggestedName: '地图', onFileNameChange }} onExport={onExport} />
    </StringsProvider>)
    const name = byTest('export-dialog-file-name') as HTMLInputElement
    expect(name.getAttribute('aria-label')).toBe('文件名')
    for (const char of ['/', '\\', ':', '*', '?', '"', '<', '>', '|', '\u0001']) {
      type(name, 'a' + char + 'b')
      expect(name.getAttribute('aria-invalid')).toBe('true')
      expect(onFileNameChange).not.toHaveBeenCalled()
    }
    const error = document.querySelector('[role="alert"]')!
    expect(error.textContent).toBe('文件名含有无效字符')
    expect(name.getAttribute('aria-describedby')?.split(' ')).toContain(error.id)
    expect((byTest('export-dialog-export') as HTMLButtonElement).disabled).toBe(true)
    key(name, 'Enter')
    act(() => vi.runAllTimers())
    expect(onExport).not.toHaveBeenCalled()
    type(name, '地图二')
    expect(document.querySelector('[role="alert"]')).toBeNull()
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'pdf', fileName: '地图二.pdf' })
  })

  it.each([true, false])('chooses both dimensions and switches to Custom on a manual edit (linked=%s)', (linked) => {
    vi.useFakeTimers()
    const onExport = vi.fn()
    const seen: ExportValue[] = []
    const presets = [{ id: 'small', label: 'Small', width: 40, height: 20 }, { id: 'large', label: 'Large', width: 80, height: 40 }]
    render(<Harness start={{ format: 'png', w: 7, h: 7 }} seen={seen} onExport={onExport}
      fields={[{ kind: 'size', name: 'size', label: 'Dimensions', widthName: 'w', heightName: 'h', linked, presets }]} />)
    const preset = byTest('export-dialog-field-size-preset') as HTMLSelectElement
    const width = byTest('export-dialog-field-size-width-input') as HTMLInputElement
    const height = byTest('export-dialog-field-size-height-input') as HTMLInputElement
    expect(preset.getAttribute('aria-label')).toBe('Dimensions')
    expect([...preset.options].map((o) => o.text)).toEqual(['Custom', 'Small', 'Large'])
    choose(preset, 'large')
    expect(seen).toEqual([{ format: 'png', w: 80, h: 40 }])
    expect([width.value, height.value, preset.value]).toEqual(['80', '40', 'large'])
    act(() => height.focus())
    type(height, '20')
    expect(preset.selectedOptions[0].text).toBe('Custom')
    key(height, 'Enter')
    act(() => vi.runAllTimers())
    expect(preset.selectedOptions[0].text).toBe('Custom')
    expect(onExport).toHaveBeenLastCalledWith({ format: 'png', w: linked ? 40 : 80, h: 20 })
    choose(preset, 'small')
    expect([width.value, height.value, preset.value]).toEqual(['40', '20', 'small'])
  })

  it('keeps offered choices, substitutes valid format defaults and drops all unsupported parameters (CM-F3)', () => {
    const onExport = vi.fn()
    const seen: ExportValue[] = []
    const fields = (v: ExportValue): ExportField[] => {
      const options = (v.format === 'png' ? ['raster', 'both'] : ['vector', 'both']).map((value) => ({ value, label: value }))
      return [
        ...['replace', 'retain', 'clear', 'badDefault'].map((name) => ({ kind: 'choice' as const, name, label: name, options })),
        { kind: 'size', name: 'size', label: 'Size', formats: ['png'], widthName: 'w', heightName: 'h' },
        { kind: 'boolean', name: 'marks', label: 'Marks', formats: ['pdf'] },
        ...(v.format === 'png' ? [{ kind: 'text' as const, name: 'rasterOnly', label: 'Raster' }] : []),
      ]
    }
    render(<Harness formats={[...FORMATS, ...['a','b','c','d'].map((id) => ({ id, extension: id, label: id }))]}
      fields={fields} start={{ format: 'png', replace: 'raster', retain: 'both', clear: 'raster', badDefault: 'raster', w: 5, h: 9, rasterOnly: 'x', unknown: 3 }}
      seen={seen} formatDefaults={{ pdf: { replace: 'vector', retain: 'vector', badDefault: 'other', marks: false, w: 20, unknown: 4 } }} onExport={onExport} />)
    choose(byTest('export-dialog-format') as HTMLSelectElement, 'pdf')
    const expected = { format: 'pdf', replace: 'vector', retain: 'both', marks: false }
    expect(seen).toEqual([expected])
    expect((byTest('export-dialog-field-clear') as HTMLSelectElement).value).toBe('')
    expect((byTest('export-dialog-field-replace') as HTMLSelectElement).value).toBe('vector')
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith(expected)
  })

  it('filters restored or externally supplied values for Export and extra actions even before a format change', () => {
    const onExport = vi.fn()
    const extra = vi.fn(() => null)
    render(<Harness startScope="range" start={{ format: 'pdf', scale: 4, pages: '2-3', colorSpace: 'unknown', embedFonts: true }} extraActions={extra} onExport={onExport} />)
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'pdf', pages: '2-3', embedFonts: true })
    press(byTest('export-dialog-scope-current'))
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'pdf', embedFonts: true })
    expect(extra).toHaveBeenLastCalledWith({ scope: 'current', format: 'pdf', fields: { format: 'pdf', embedFonts: true } })
  })

  it('rechecks dependent options and newly visible fields after a format default changes their controlling choice', () => {
    const seen: ExportValue[] = []
    const onExport = vi.fn()
    const fields = (value: ExportValue): ExportField[] => {
      const choices = (name: string, offered: string[]): ExportField => ({
        kind: 'choice', name, label: name, options: offered.map((value) => ({ value, label: value })),
      })
      return [
        choices('mode', value.format === 'png' ? ['pixels'] : ['pages']),
        choices('detail', value.mode === 'pages' ? ['sheet'] : ['screen']),
        ...(value.mode === 'pages' ? [choices('dpi', ['72', '300'])] : []),
      ]
    }
    render(<Harness fields={fields} start={{ format: 'png', mode: 'pixels', detail: 'screen' }}
      formatDefaults={{ pdf: { mode: 'pages', detail: 'sheet', dpi: 300 } }} seen={seen} onExport={onExport} />)
    press(byTest('export-dialog-format-pdf'))
    const expected = { format: 'pdf', mode: 'pages', detail: 'sheet', dpi: 300 }
    expect(seen).toEqual([expected])
    expect((byTest('export-dialog-field-dpi') as HTMLSelectElement).value).toBe('300')
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith(expected)
  })

  it('shows a cleared choice even if its field normally displays a default', () => {
    const onExport = vi.fn()
    const fields = ({ format }: ExportValue): ExportField[] => [{
      kind: 'choice', name: 'palette', label: 'Palette', default: 'gray',
      options: (format === 'png' ? ['gray', 'indexed'] : ['gray']).map((value) => ({ value, label: value })),
    }]
    render(<Harness fields={fields} start={{ format: 'png', palette: 'indexed' }} onExport={onExport} />)
    press(byTest('export-dialog-format-pdf'))
    expect((byTest('export-dialog-field-palette') as HTMLSelectElement).value).toBe('')
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'pdf' })
  })
})

describe('ExportDialog: a slider’s own range and step, and a stopped export (kc-tessera7)', () => {
  const quality = (more: Partial<ExportField & { kind: 'slider' }>): ExportField => ({ kind: 'slider', name: 'quality', label: 'Quality', formats: ['jpg'], ...more })

  it('draws the slider and its number field from the format’s minimum, maximum and step', () => {
    render(<Harness start={{ format: 'jpg', quality: 80 }} fields={[quality({ min: 1, max: 100 })]} />)
    const slider = byTest('export-dialog-field-quality-slider') as HTMLInputElement
    expect([slider.min, slider.max, slider.step, slider.value]).toEqual(['1', '100', '1', '80'])
    const input = byTest('export-dialog-field-quality-input') as HTMLInputElement
    expect([input.getAttribute('aria-valuemin'), input.getAttribute('aria-valuemax')]).toEqual(['1', '100'])
  })

  it('keeps a typed value within the minimum and on a step', () => {
    const seen: ExportValue[] = []
    render(<Harness seen={seen} start={{ format: 'jpg', quality: 50 }} fields={[quality({ min: 1, max: 100 })]} />)
    const input = byTest('export-dialog-field-quality-input') as HTMLInputElement
    act(() => input.focus())
    type(input, '0')
    key(input, 'Enter')
    expect(seen.at(-1)?.quality).toBe(1)
    act(() => root!.unmount())
    host!.remove()
    render(<Harness seen={seen} start={{ format: 'jpg', quality: 50 }} fields={[quality({ min: 10, max: 90, step: 5 })]} testId="stepped" />)
    const stepped = byTest('stepped-field-quality-input') as HTMLInputElement
    act(() => stepped.focus())
    type(stepped, '57')
    key(stepped, 'Enter')
    expect(seen.at(-1)?.quality).toBe(55)
    type(byTest('stepped-field-quality-slider') as HTMLInputElement, '90')
    expect(seen.at(-1)?.quality).toBe(90)
  })

  it('starts the slider at its minimum without a value, and exports no value outside its range or off its steps', () => {
    const onExport = vi.fn()
    render(<Harness start={{ format: 'jpg' }} fields={[quality({ min: 20, max: 80, step: 10 })]} onExport={onExport} />)
    expect((byTest('export-dialog-field-quality-slider') as HTMLInputElement).value).toBe('20')
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'jpg' })
    for (const [given, kept] of [[0, false], [15, false], [90, false], [30, true], [80, true]] as const) {
      onExport.mockClear()
      act(() => root!.unmount())
      host!.remove()
      render(<Harness start={{ format: 'jpg', quality: given }} fields={[quality({ min: 20, max: 80, step: 10 })]} onExport={onExport} />)
      press(byTest('export-dialog-export'))
      expect(onExport).toHaveBeenLastCalledWith(kept ? { format: 'jpg', quality: given } : { format: 'jpg' })
    }
  })

  it('keeps the range of 0 to 100 in whole numbers when the field gives none', () => {
    const onExport = vi.fn()
    render(<Harness start={{ format: 'jpg', quality: 0.5 }} fields={[quality({})]} onExport={onExport} />)
    const slider = byTest('export-dialog-field-quality-slider') as HTMLInputElement
    expect([slider.min, slider.max, slider.step]).toEqual(['0', '100', '1'])
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenLastCalledWith({ format: 'jpg' })
  })

  it('says the export stopped, keeps the values and offers Export again', () => {
    const onExport = vi.fn()
    render(<Harness state={{ status: 'stopped' }} start={{ format: 'jpg', scale: 2, quality: 70 }} onExport={onExport} />)
    const notice = byTest('export-dialog-stopped')!
    expect(notice.getAttribute('role')).toBe('status')
    expect(notice.textContent).toBe('Export stopped')
    expect(byTest('export-dialog-progress')).toBeNull()
    expect(byTest('export-dialog-error')).toBeNull()
    expect((byTest('export-dialog-field-quality-input') as HTMLInputElement).value).toBe('70')
    expect((byTest('export-dialog-cancel') as HTMLButtonElement).disabled).toBe(false)
    press(byTest('export-dialog-export'))
    expect(onExport).toHaveBeenCalledTimes(1)
  })

  it('closes on Escape once stopped, and says so in the editor’s language', () => {
    const onClose = vi.fn()
    render(
      <StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
        <Harness state={{ status: 'stopped' }} onStop={() => undefined} onClose={onClose} />
      </StringsProvider>,
    )
    expect(byTest('export-dialog-stopped')?.textContent).toBe('已停止导出')
    key(document.body, 'Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

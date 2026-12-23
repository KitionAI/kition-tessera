// @vitest-environment jsdom
import { act, createRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NumberField, parseNumberExpression, type NumberFieldHandle } from './NumberField'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no PointerEvent (https://github.com/jsdom/jsdom/issues/2527); a MouseEvent with the
// right type and a pointerId reaches React's pointer handlers just the same.
if (typeof PointerEvent === 'undefined') {
  class FakePointerEvent extends MouseEvent {
    pointerId: number
    constructor(type: string, params: MouseEventInit & { pointerId?: number } = {}) {
      super(type, params)
      this.pointerId = params.pointerId ?? 0
    }
  }
  globalThis.PointerEvent = FakePointerEvent as unknown as typeof PointerEvent
}

// A controlled input's own setter records the value a React change event is diffed against;
// going through it directly makes React think nothing changed. The native setter bypasses that.
const nativeInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!

let host: HTMLDivElement
let roots: Root[] = []
afterEach(() => {
  for (const root of roots) act(() => root.unmount())
  roots = []
  host?.remove()
})

function render(node: ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  roots.push(root)
  act(() => root.render(node))
  return root
}

const input = () => host.querySelector('input') as HTMLInputElement
const label = () => host.querySelector('[data-testid="k-field-label"]') as HTMLElement

function type(text: string) {
  act(() => {
    const field = input()
    nativeInputValue.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function key(key: string, options: Partial<KeyboardEventInit> = {}) {
  act(() => {
    input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }))
  })
}

function blur() {
  act(() => {
    input().focus()
    input().blur()
  })
}

function pointer(type: 'pointerdown' | 'pointermove' | 'pointerup', clientX: number, modifiers: Partial<PointerEventInit> = {}) {
  act(() => {
    label().dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, bubbles: true, ...modifiers }))
  })
}

describe('NumberField', () => {
  it('commits a typed number on Enter', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    type('42')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(42, true)
    expect(input().value).toBe('42')
  })

  it('clamps a typed number to max on Enter', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    type('999')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(100, true)
    expect(input().value).toBe('100')
  })

  it('keeps a rounded value inside bounds even when they do not align to the step', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={5} min={0} max={10.06} step={0.1} onChange={onChange} testId="k-field" />)
    type('999')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(10, true)
    expect(input().value).toBe('10.0')
  })

  it('reverts on Escape without committing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    type('77')
    key('Escape')
    expect(onChange).not.toHaveBeenCalled()
    expect(input().value).toBe('10')
  })

  it('Escape with typed changes reverts them and keeps the Escape (a dialog stays open)', () => {
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={() => undefined} testId="k-field" />)
    type('77')
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      input().dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(true)
    expect(input().value).toBe('10')
  })

  it('Escape with nothing typed is the page\'s (a dialog closes)', () => {
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={() => undefined} testId="k-field" />)
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      input().dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(false)
    // Typed back to the value it shows: nothing to revert, so the page gets it too.
    type('10')
    const again = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      input().dispatchEvent(again)
    })
    expect(again.defaultPrevented).toBe(false)
  })

  it('ArrowUp adds one step', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={5} onChange={onChange} testId="k-field" />)
    key('ArrowUp')
    expect(onChange).toHaveBeenCalledWith(15, true)
    expect(input().value).toBe('15')
  })

  it('rounds a committed value to the step precision, so float drift never reaches the caller', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={0.2} min={0} max={1} step={0.1} onChange={onChange} testId="k-field" />)
    key('ArrowUp')
    expect(onChange).toHaveBeenCalledWith(0.3, true)
    expect(input().value).toBe('0.3')
  })

  it('does not commit on Enter or blur when the clamped value equals the current one', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    type('10')
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('accepts a comma decimal', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={0.1} onChange={onChange} testId="k-field" />)
    type('12,5')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(12.5, true)
    expect(input().value).toBe('12.5')
  })

  it('commits a typed number on blur', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    type('55')
    blur()
    expect(onChange).toHaveBeenCalledWith(55, true)
    expect(input().value).toBe('55')
  })

  it('reverts garbage text instead of committing it', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    type('abc')
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
    expect(input().value).toBe('10')
  })

  it('scrubs the label by one step per 2 px, then commits on release', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    expect(onChange).toHaveBeenCalledWith(20, false)
    pointer('pointerup', 20)
    expect(onChange).toHaveBeenLastCalledWith(20, true)
  })

  it('a click on the label with no movement calls nothing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointerup', 0)
    expect(onChange).not.toHaveBeenCalled()
    expect(input().value).toBe('10')
  })

  it('scrubs ten times faster while Shift is held', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={1000} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20, { shiftKey: true })
    expect(onChange).toHaveBeenCalledWith(110, false)
  })

  it('scrubs ten times finer while Alt is held', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={1000} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20, { altKey: true })
    expect(onChange).toHaveBeenCalledWith(11, false)
  })

  it('keeps the scrubbed text while a drag is in progress, even if the value prop changes underneath it', () => {
    const onChange = vi.fn()
    const root = render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    expect(input().value).toBe('20')
    act(() => root.render(<NumberField label="Size" value={50} min={0} max={100} step={1} onChange={onChange} testId="k-field" />))
    expect(input().value).toBe('20')
    pointer('pointerup', 20)
    expect(input().value).toBe('20')
    act(() => root.render(<NumberField label="Size" value={65} min={0} max={100} step={1} onChange={onChange} testId="k-field" />))
    expect(input().value).toBe('65')
  })

  it('ends a drag cleanly when disabled turns true mid-gesture, sending the last scrubbed value once', () => {
    const onChange = vi.fn()
    const root = render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    onChange.mockClear()
    act(() => root.render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} disabled testId="k-field" />))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(20, true)
  })

  it('ends a drag cleanly when disabled turns true before any move, sending nothing', () => {
    const onChange = vi.fn()
    const root = render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    act(() => root.render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} disabled testId="k-field" />))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('disabled ignores typing, keys, and dragging', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} step={1} onChange={onChange} disabled testId="k-field" />)
    type('42')
    key('Enter')
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    pointer('pointerup', 20)
    expect(onChange).not.toHaveBeenCalled()
    expect(input().disabled).toBe(true)
  })

  it('carries spinbutton semantics with min, max, now, and a unit value text', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={42} min={0} max={100} step={1} unit="%" onChange={onChange} testId="k-field" />)
    const field = input()
    expect(field.getAttribute('role')).toBe('spinbutton')
    expect(field.getAttribute('aria-valuemin')).toBe('0')
    expect(field.getAttribute('aria-valuemax')).toBe('100')
    expect(field.getAttribute('aria-valuenow')).toBe('42')
    expect(field.getAttribute('aria-valuetext')).toBe('42 %')
    expect(field.getAttribute('aria-label')).toBe('Size')
  })

  it('takes its accessible name and tooltip from `name` when its label is a symbol', () => {
    render(<NumberField label="VA" name="Tracking" value={0} min={-1000} max={10000} onChange={vi.fn()} testId="k-field" />)
    expect(input().getAttribute('aria-label')).toBe('Tracking')
    expect((host.querySelector('[data-testid="k-field"]') as HTMLElement).title).toBe('Tracking')
    expect(label().textContent).toBe('VA')
  })

  it('has no tooltip of its own without `name`', () => {
    render(<NumberField label="Size" value={1} min={0} max={10} onChange={vi.fn()} testId="k-field" />)
    expect((host.querySelector('[data-testid="k-field"]') as HTMLElement).hasAttribute('title')).toBe(false)
  })
})

describe('NumberField scrubs', () => {
  /** A field whose caller shows each value it is sent at once, as a kit previewing a drag live. */
  function Live({ start, onChange, ...rest }: { start: number; onChange: (value: number, final: boolean) => void; step?: number; precision?: number }) {
    const [value, setValue] = useState(start)
    return (
      <NumberField
        label="Size"
        value={value}
        min={0}
        max={100}
        {...rest}
        onChange={(next, final) => {
          setValue(next)
          onChange(next, final)
        }}
        testId="k-field"
      />
    )
  }

  it('a drag ends with exactly one final value when the value passed in already follows it', () => {
    const onChange = vi.fn()
    render(<Live start={10} onChange={onChange} />)
    pointer('pointerdown', 0)
    pointer('pointermove', 10)
    pointer('pointermove', 20)
    pointer('pointerup', 20)
    expect(onChange.mock.calls).toEqual([
      [15, false],
      [20, false],
      [20, true],
    ])
  })

  it('a drag brought back to where it began ends with one final value (the start)', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    pointer('pointermove', 0)
    pointer('pointerup', 0)
    expect(onChange.mock.calls).toEqual([
      [20, false],
      [10, false],
      [10, true],
    ])
  })

  it('a live-previewed drag back to its start also ends with one final value', () => {
    const onChange = vi.fn()
    render(<Live start={10} onChange={onChange} />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    pointer('pointermove', 0)
    pointer('pointerup', 0)
    expect(onChange.mock.calls.filter(([, final]) => final)).toEqual([[10, true]])
  })

  it('a plain click on the label commits nothing, though the value has more digits than it shows', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={0.123} min={0} max={1} step={0.1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointerup', 0)
    expect(onChange).not.toHaveBeenCalled()
    expect(input().value).toBe('0.1')
  })

  it('a click that jitters a pixel or two is still a click: nothing is sent', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={0.123} min={0} max={1} step={0.1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 1)
    pointer('pointermove', 2)
    pointer('pointerup', 2)
    expect(onChange).not.toHaveBeenCalled()
  })

  it.each([1, 2])('button %i (middle, right) does not scrub', (button) => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0, { button })
    pointer('pointermove', 20, { button })
    pointer('pointerup', 20, { button })
    expect(onChange).not.toHaveBeenCalled()
    expect(input().value).toBe('10')
  })

  it('a hot number scrubs with the primary button only', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={10} min={0} max={100} onChange={onChange} testId="k-hot" />)
    const value = host.querySelector('[data-testid="k-hot-value"]') as HTMLElement
    act(() => {
      value.dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, pointerId: 1, button: 2, buttons: 2, bubbles: true }))
      value.dispatchEvent(new PointerEvent('pointermove', { clientX: 20, pointerId: 1, buttons: 2, bubbles: true }))
      value.dispatchEvent(new PointerEvent('pointerup', { clientX: 20, pointerId: 1, button: 2, bubbles: true }))
    })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('NumberField blank and mixed values', () => {
  it('a null value leaves the box blank with its placeholder, without aria-valuenow or a React warning', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      render(<NumberField label="Duration" value={null} placeholder="None" min={0} max={60} onChange={vi.fn()} testId="k-field" />)
      expect(input().value).toBe('')
      expect(input().placeholder).toBe('None')
      expect(input().hasAttribute('aria-valuenow')).toBe(false)
      expect(input().hasAttribute('aria-valuetext')).toBe(false)
      expect(host.querySelector('[data-testid="k-field"]')?.hasAttribute('data-empty')).toBe(true)
      expect(errors).not.toHaveBeenCalled()
    } finally {
      errors.mockRestore()
    }
  })

  it('NaN is blank too, with no warning', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      render(<NumberField label="Width" value={Number.NaN} min={0} max={100} onChange={vi.fn()} testId="k-field" />)
      expect(input().value).toBe('')
      expect(input().hasAttribute('aria-valuenow')).toBe(false)
      expect(errors).not.toHaveBeenCalled()
    } finally {
      errors.mockRestore()
    }
  })

  it('mixed shows "Mixed" as its placeholder and value text, and a typed value commits', () => {
    const onChange = vi.fn()
    render(<NumberField label="Opacity" value={40} mixed min={0} max={100} unit="%" onChange={onChange} testId="k-field" />)
    expect(input().value).toBe('')
    expect(input().placeholder).toBe('Mixed')
    expect(input().getAttribute('aria-valuetext')).toBe('Mixed')
    expect(input().hasAttribute('aria-valuenow')).toBe(false)
    expect(host.querySelector('[data-testid="k-field"]')?.getAttribute('data-mixed')).toBe('true')
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
    type('60')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(60, true)
  })

  it('takes its own mixed label', () => {
    render(<NumberField label="Size" value={null} mixed mixedLabel="Multiple" onChange={vi.fn()} testId="k-field" />)
    expect(input().placeholder).toBe('Multiple')
  })

  it('blank or mixed, the arrows, the wheel and the label change nothing; Escape and blur send nothing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={null} wheel min={0} max={100} onChange={onChange} testId="k-field" />)
    key('ArrowUp')
    key('ArrowDown')
    act(() => input().focus())
    act(() => {
      input().dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }))
    })
    pointer('pointerdown', 0)
    pointer('pointermove', 40)
    pointer('pointerup', 40)
    blur()
    expect(onChange).not.toHaveBeenCalled()
    expect(input().value).toBe('')
  })

  it('without min and max a value is not clamped and the bounds are left out', () => {
    const onChange = vi.fn()
    render(<NumberField label="Offset" value={0} onChange={onChange} testId="k-field" />)
    expect(input().hasAttribute('aria-valuemin')).toBe(false)
    expect(input().hasAttribute('aria-valuemax')).toBe(false)
    type('-12345')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(-12345, true)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    expect(onChange).toHaveBeenLastCalledWith(10, false)
  })

  it('a hot number shows Mixed or a dash, and opens a blank field on a click', () => {
    const onChange = vi.fn()
    const root = render(<NumberField hot label="Scale" value={null} mixed onChange={onChange} testId="k-hot" />)
    const value = () => host.querySelector('[data-testid="k-hot-value"]') as HTMLElement
    expect(value().textContent).toBe('Mixed')
    expect(value().hasAttribute('aria-valuenow')).toBe(false)
    act(() => root.render(<NumberField hot label="Scale" value={null} onChange={onChange} testId="k-hot" />))
    expect(value().textContent).toBe('–')
    act(() => {
      value().dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, pointerId: 1, button: 0, buttons: 1, bubbles: true }))
      value().dispatchEvent(new PointerEvent('pointermove', { clientX: 30, pointerId: 1, buttons: 1, bubbles: true }))
      value().dispatchEvent(new PointerEvent('pointerup', { clientX: 30, pointerId: 1, button: 0, bubbles: true }))
    })
    expect(onChange).not.toHaveBeenCalled()
    act(() => value().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a track without a value draws empty and takes a press on it', () => {
    const onChange = vi.fn()
    render(<NumberField track label="Opacity" value={null} min={0} max={100} onChange={onChange} testId="k-field" />)
    const track = host.querySelector('[data-testid="k-field-track"]') as HTMLElement
    expect(track.hasAttribute('aria-valuenow')).toBe(false)
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100, right: 100, top: 0, bottom: 14, height: 14, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    act(() => {
      track.dispatchEvent(new PointerEvent('pointerdown', { clientX: 30, pointerId: 2, button: 0, bubbles: true }))
      track.dispatchEvent(new PointerEvent('pointerup', { clientX: 30, pointerId: 2, button: 0, bubbles: true }))
    })
    expect(onChange).toHaveBeenLastCalledWith(30, true)
  })
})

describe('NumberField with a track', () => {
  const track = () => host.querySelector('[data-testid="k-field-track"]') as HTMLElement
  const slide = (type: 'pointerdown' | 'pointermove' | 'pointerup', clientX: number) =>
    act(() => {
      track().dispatchEvent(new PointerEvent(type, { clientX, pointerId: 2, button: 0, bubbles: true }))
    })
  const at = (left: number, width: number) => vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue({ left, width, right: left + width, top: 0, bottom: 14, height: 14, x: left, y: 0, toJSON: () => ({}) } as DOMRect)

  it('draws the label and field on one line and a slider under them, with one text input', () => {
    render(<NumberField label="Opacity" value={40} min={0} max={100} unit="%" onChange={vi.fn()} testId="k-field" track />)
    const row = host.querySelector('[data-testid="k-field"]') as HTMLElement
    expect(row.className).toBe('kui-slider-row')
    expect(row.querySelectorAll('input')).toHaveLength(1)
    expect(row.querySelector('.kui-slider-row-head .kui-slider-row-label')?.textContent).toBe('Opacity')
    expect(track().getAttribute('role')).toBe('slider')
    expect(track().getAttribute('aria-valuenow')).toBe('40')
    expect((track().querySelector('.kui-slider-knob') as HTMLElement).style.left).toBe('40%')
  })

  it('a drag along the track reports each value, then the last one as final', () => {
    const onChange = vi.fn()
    render(<NumberField label="Opacity" value={0} min={0} max={100} onChange={onChange} testId="k-field" track />)
    at(100, 200)
    slide('pointerdown', 150)
    slide('pointermove', 200)
    slide('pointermove', 400)
    slide('pointerup', 400)
    expect(onChange.mock.calls).toEqual([
      [25, false],
      [50, false],
      [100, false],
      [100, true],
    ])
    expect(input().value).toBe('100')
  })

  it('a press that lands on the current value reports nothing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Hue" value={0} min={-180} max={180} onChange={onChange} testId="k-field" track />)
    at(0, 360)
    slide('pointerdown', 180)
    slide('pointerup', 180)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('arrow keys, Home, and End on the slider commit at once', () => {
    const onChange = vi.fn()
    render(<NumberField label="Fill" value={50} min={0} max={100} onChange={onChange} testId="k-field" track />)
    const press = (key: string, shiftKey = false) => act(() => track().dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true })))
    press('ArrowRight')
    press('ArrowLeft', true)
    press('End')
    press('Home')
    expect(onChange.mock.calls).toEqual([
      [51, true],
      [40, true],
      [100, true],
      [0, true],
    ])
  })

  it('a disabled slider takes no gesture', () => {
    const onChange = vi.fn()
    render(<NumberField label="Fill" value={50} min={0} max={100} onChange={onChange} testId="k-field" track disabled />)
    at(0, 100)
    slide('pointerdown', 90)
    slide('pointerup', 90)
    expect(onChange).not.toHaveBeenCalled()
    expect(track().getAttribute('tabindex')).toBe('-1')
  })
})

describe('NumberField hot text', () => {
  const hot = () => host.querySelector('[data-testid="k-hot-value"]') as HTMLElement
  function press(type: 'pointerdown' | 'pointermove' | 'pointerup', clientX: number, modifiers: Partial<PointerEventInit> = {}) {
    act(() => {
      // The primary button is down from the press until the release.
      hot().dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, ...modifiers }))
    })
  }

  it('draws the value with its unit as text, with no input until clicked', () => {
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={0.1} unit="%" onChange={() => {}} testId="k-hot" uiId="control:x.value" />)
    expect(hot().textContent).toBe('100.0%')
    expect(host.querySelector('input')).toBeNull()
    expect(host.querySelector('[data-kit-ui-id="control:x.value"]')).not.toBeNull()
  })

  it('a horizontal drag scrubs by speed per pixel, then reports the last value once more as final', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={0.1} speed={0.5} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 10)
    press('pointermove', 30)
    press('pointermove', 50)
    press('pointerup', 50)
    expect(onChange.mock.calls).toEqual([
      [110, false],
      [120, false],
      [120, true],
    ])
    expect(host.querySelector('input')).toBeNull()
  })

  it('reports the final value even when the caller already shows it', () => {
    const onChange = vi.fn()
    const root = render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 20)
    act(() => root.render(<NumberField hot label="Scale" value={120} min={0} max={1000} step={1} speed={1} onChange={onChange} testId="k-hot" />))
    press('pointerup', 20)
    expect(onChange.mock.calls.at(-1)).toEqual([120, true])
  })

  it('Shift scrubs ten times faster and is clamped to the range', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Opacity" value={90} min={0} max={100} step={1} speed={0.5} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 4, { shiftKey: true })
    expect(onChange).toHaveBeenLastCalledWith(100, false)
  })

  it('a click opens a field to type into; Enter commits, clamped, and says the edit is done', () => {
    const onChange = vi.fn()
    const onDone = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={0.1} unit="%" onChange={onChange} onDone={onDone} testId="k-hot" />)
    press('pointerdown', 10)
    press('pointerup', 11)
    expect(input()).not.toBeNull()
    expect(input().value).toBe('100.0')
    expect(document.activeElement).toBe(input())
    type('50%')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(50, true)
    expect(host.querySelector('input')).toBeNull()
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('Escape leaves the typed field without a change; a blur commits', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 10)
    press('pointerup', 10)
    type('7')
    key('Escape')
    expect(onChange).not.toHaveBeenCalled()
    press('pointerdown', 10)
    press('pointerup', 10)
    type('70')
    blur()
    expect(onChange).toHaveBeenCalledWith(70, true)
  })

  it('a drag brought back to where it began still ends with a final value', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 10)
    press('pointermove', 0)
    press('pointerup', 0)
    expect(onChange.mock.calls).toEqual([
      [110, false],
      [100, false],
      [100, true],
    ])
  })

  it("keeps its arrow keys from the editor's own shortcuts", () => {
    const onChange = vi.fn()
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <NumberField hot label="Scale" value={100} min={0} max={1000} step={1} onChange={onChange} testId="k-hot" />
      </div>,
    )
    act(() => hot().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })))
    expect(onChange).toHaveBeenCalledWith(101, true)
    expect(outer).not.toHaveBeenCalled()
  })

  it('a cancelled drag (no onCancel) ends with the value from before it as final, and opens no field', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 10)
    act(() => {
      hot().dispatchEvent(new PointerEvent('pointercancel', { clientX: 10, pointerId: 1, bubbles: true }))
    })
    expect(onChange.mock.calls).toEqual([
      [110, false],
      [100, true],
    ])
    expect(host.querySelector('input')).toBeNull()
  })

  it('a drag whose pointer capture is lost ends with its last value as final', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 20)
    act(() => {
      hot().dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, bubbles: true }))
    })
    press('pointermove', 40)
    expect(onChange.mock.calls).toEqual([
      [120, false],
      [120, true],
    ])
  })

  it('a move with the button already up (a release that never arrived) ends the drag with its last value as final', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 10)
    press('pointermove', 30, { buttons: 0 })
    press('pointermove', 50)
    expect(onChange.mock.calls).toEqual([
      [110, false],
      [110, true],
    ])
    expect(host.querySelector('input')).toBeNull()
  })

  it('a cancelled press that never moved changes nothing', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    act(() => {
      hot().dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true }))
    })
    expect(onChange).not.toHaveBeenCalled()
    expect(host.querySelector('input')).toBeNull()
  })

  it('Enter while an input method composes does not commit', () => {
    const onChange = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 10)
    press('pointerup', 10)
    type('70')
    key('Enter', { isComposing: true })
    expect(onChange).not.toHaveBeenCalled()
    expect(input()).not.toBeNull()
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(70, true)
  })

  it('a disabled hot number neither scrubs nor opens a field', () => {
    const onChange = vi.fn()
    render(<NumberField hot disabled label="Scale" value={100} min={0} max={1000} step={1} onChange={onChange} testId="k-hot" />)
    press('pointerdown', 0)
    press('pointermove', 30)
    press('pointerup', 30)
    expect(onChange).not.toHaveBeenCalled()
    expect(host.querySelector('input')).toBeNull()
  })
})

describe('NumberField hot text: a scrub cut short ends with its final value once', () => {
  const hot = () => host.querySelector('[data-testid="k-hot-value"]') as HTMLElement
  function press(type: string, clientX: number) {
    act(() => {
      hot().dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true }))
    })
  }
  const field = (onChange: (value: number, final: boolean) => void, disabled = false) => (
    <NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} disabled={disabled} testId="k-hot" />
  )

  it('takes Escape mid-scrub before outer handlers, as the end of the scrub', () => {
    const onChange = vi.fn()
    const outer = vi.fn()
    window.addEventListener('keydown', outer)
    document.addEventListener('keydown', outer, true)
    try {
      render(field(onChange))
      press('pointerdown', 0)
      press('pointermove', 10)
      press('pointermove', 20)
      const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      act(() => {
        hot().dispatchEvent(escape)
      })
      expect(escape.defaultPrevented).toBe(true)
      expect(outer).not.toHaveBeenCalled()
      press('pointermove', 40)
      press('pointerup', 40)
      expect(onChange.mock.calls).toEqual([
        [110, false],
        [120, false],
        [120, true],
      ])
      // Without a scrub, Escape is the page's again.
      act(() => {
        hot().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      })
      expect(outer).toHaveBeenCalled()
    } finally {
      window.removeEventListener('keydown', outer)
      document.removeEventListener('keydown', outer, true)
    }
  })

  it('ends the scrub with its last value when the field unmounts', () => {
    const onChange = vi.fn()
    const root = render(field(onChange))
    press('pointerdown', 0)
    press('pointermove', 15)
    act(() => root.render(<span />))
    expect(onChange.mock.calls).toEqual([
      [115, false],
      [115, true],
    ])
  })

  it('ends the scrub with its last value when the field turns disabled', () => {
    const onChange = vi.fn()
    const root = render(field(onChange))
    press('pointerdown', 0)
    press('pointermove', 15)
    act(() => root.render(field(onChange, true)))
    // At once, without waiting for a release that may never come.
    expect(onChange.mock.calls).toEqual([
      [115, false],
      [115, true],
    ])
    press('pointermove', 30)
    press('pointerup', 30)
    expect(onChange.mock.calls).toEqual([
      [115, false],
      [115, true],
    ])
  })
})

describe('NumberField precision, parsing and hooks', () => {
  it('keeps a typed value to its precision, apart from the arrow step', () => {
    const onChange = vi.fn()
    render(<NumberField label="Duration" value={1} min={0} max={60} step={0.25} precision={2} onChange={onChange} testId="k-field" />)
    expect(input().value).toBe('1')
    type('1.37')
    key('Enter')
    expect(onChange).toHaveBeenLastCalledWith(1.37, true)
    expect(input().value).toBe('1.37')
    key('ArrowUp')
    expect(onChange).toHaveBeenLastCalledWith(1.25, true)
    type('1.234')
    key('Enter')
    expect(onChange).toHaveBeenLastCalledWith(1.23, true)
  })

  it('reads units and arithmetic through parse, and formats through format', () => {
    const onChange = vi.fn()
    render(<NumberField label="Width" value={1} min={0} max={100} step={0.1} precision={3} parse={(text) => parseNumberExpression(text, { cm: 0.01, mm: 0.001, m: 1 })} format={(value) => `${value}`} onChange={onChange} testId="k-field" />)
    type('50cm')
    key('Enter')
    expect(onChange).toHaveBeenLastCalledWith(0.5, true)
    type('1+1')
    key('Enter')
    expect(onChange).toHaveBeenLastCalledWith(2, true)
    type('1m 50cm')
    key('Enter')
    expect(onChange).toHaveBeenLastCalledWith(1.5, true)
  })

  it('puts the value back and marks itself invalid for a moment on a bad entry', () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      const onInvalid = vi.fn()
      render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} onInvalid={onInvalid} testId="k-field" />)
      type('1+')
      key('Enter')
      expect(onChange).not.toHaveBeenCalled()
      expect(onInvalid).toHaveBeenCalledWith('1+')
      expect(input().value).toBe('10')
      const field = host.querySelector('[data-testid="k-field"]') as HTMLElement
      expect(field.hasAttribute('data-invalid')).toBe(true)
      expect(input().getAttribute('aria-invalid')).toBe('true')
      act(() => {
        vi.advanceTimersByTime(500)
      })
      expect(field.hasAttribute('data-invalid')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('Escape during a drag cancels it with onCancel: no final value, the old text back', () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} onCancel={onCancel} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    expect(onChange).toHaveBeenLastCalledWith(20, false)
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      window.dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(true)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(input().value).toBe('10')
    pointer('pointerup', 20)
    expect(onChange).not.toHaveBeenCalledWith(expect.anything(), true)
  })

  it('a hot number cancels a scrub on Escape with onCancel', () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField hot label="Scale" value={10} min={0} max={100} onChange={onChange} onCancel={onCancel} testId="k-field" />)
    const value = host.querySelector('[data-testid="k-field-value"]') as HTMLElement
    act(() => {
      value.dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, pointerId: 1, button: 0, buttons: 1, bubbles: true }))
      value.dispatchEvent(new PointerEvent('pointermove', { clientX: 10, pointerId: 1, buttons: 1, bubbles: true }))
    })
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onChange).not.toHaveBeenCalledWith(expect.anything(), true)
  })

  it('Ctrl or Cmd snaps a scrub to tens of steps; fineShift makes Shift finer', () => {
    const onChange = vi.fn()
    const root = render(<NumberField label="Angle" value={0} min={-1000} max={1000} step={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 26, { ctrlKey: true })
    expect(onChange).toHaveBeenLastCalledWith(10, false)
    pointer('pointerup', 26, { ctrlKey: true })
    act(() => root.render(<NumberField label="Angle" value={0} min={-1000} max={1000} step={1} precision={1} fineShift onChange={onChange} testId="k-field" />))
    pointer('pointerdown', 0)
    pointer('pointermove', 20, { shiftKey: true })
    expect(onChange).toHaveBeenLastCalledWith(1, false)
  })

  it('draws a grip or an icon in place of the label, named by the label', () => {
    render(
      <>
        <NumberField label="X" grip value={0} min={0} max={1} onChange={vi.fn()} testId="k-field" />
      </>,
    )
    expect(label().classList.contains('kui-number-field-grip')).toBe(true)
    expect(label().textContent).toBe('')
    expect(label().title).toBe('X')
    expect(input().getAttribute('aria-label')).toBe('X')
  })

  it('takes the control scale’s size on its box', () => {
    render(<NumberField label="Size" size="2xs" value={1} min={0} max={10} onChange={vi.fn()} testId="k-field" />)
    expect(host.querySelector('[data-testid="k-field"]')?.getAttribute('data-size')).toBe('2xs')
  })

  it('selects its text on focus with selectOnFocus, and a still click on the label types into it', () => {
    render(<NumberField label="Size" selectOnFocus value={12} min={0} max={100} onChange={vi.fn()} testId="k-field" />)
    act(() => input().focus())
    expect(input().selectionStart).toBe(0)
    expect(input().selectionEnd).toBe(2)
    act(() => input().blur())
    pointer('pointerdown', 0)
    pointer('pointerup', 0)
    expect(document.activeElement).toBe(input())
  })

  it('the wheel steps the focused box only with wheel', () => {
    const onChange = vi.fn()
    const root = render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} testId="k-field" />)
    act(() => input().focus())
    const ignored = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })
    act(() => {
      input().dispatchEvent(ignored)
    })
    expect(onChange).not.toHaveBeenCalled()
    expect(ignored.defaultPrevented).toBe(false)
    act(() => root.render(<NumberField label="Size" wheel value={10} min={0} max={100} onChange={onChange} testId="k-field" />))
    act(() => input().focus())
    const stepped = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true })
    act(() => {
      input().dispatchEvent(stepped)
    })
    expect(onChange).toHaveBeenLastCalledWith(20, true)
    expect(stepped.defaultPrevented).toBe(true)
  })

  it('lets a kit take keys first, open its own menu, reach the element, and commit a text from outside', () => {
    const onChange = vi.fn()
    const onReset = vi.fn()
    const onContextMenu = vi.fn()
    const onDone = vi.fn()
    const fieldRef = createRef<HTMLElement>()
    const handleRef = createRef<NumberFieldHandle>()
    render(
      <NumberField
        label="Size"
        value={10}
        min={0}
        max={100}
        onChange={onChange}
        onDone={onDone}
        onKeyDown={(event) => {
          if (event.key === 'Backspace' && event.altKey) {
            event.preventDefault()
            onReset()
          }
        }}
        onContextMenu={onContextMenu}
        fieldRef={fieldRef}
        handleRef={handleRef}
        testId="k-field"
      />,
    )
    key('Backspace', { altKey: true })
    expect(onReset).toHaveBeenCalledOnce()
    act(() => {
      fieldRef.current!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    })
    expect(onContextMenu).toHaveBeenCalledOnce()
    expect(fieldRef.current?.classList.contains('kui-number-field')).toBe(true)
    let read = false
    act(() => {
      read = handleRef.current!.commit('42')
    })
    expect(read).toBe(true)
    expect(onChange).toHaveBeenLastCalledWith(42, true)
    act(() => {
      read = handleRef.current!.commit('nope')
    })
    expect(read).toBe(false)
    type('5')
    key('Enter')
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('an entry left as it shows changes nothing, though the value has more digits', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={0.123} min={0} max={1} step={0.1} onChange={onChange} testId="k-field" />)
    expect(input().value).toBe('0.1')
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('parseNumberExpression', () => {
  const lengths = { mm: 0.001, cm: 0.01, m: 1, km: 1000 }
  it.each([
    ['2', 2],
    ['1,5', 1.5],
    ['1+1', 2],
    ['2*(3+4)', 14],
    ['-3 / 2', -1.5],
    ['10 - 2 - 3', 5],
  ])('reads %s as %s', (text, value) => {
    expect(parseNumberExpression(text)).toBe(value)
  })

  it('takes units from the field and adds units written one after the other', () => {
    expect(parseNumberExpression('50cm', lengths)).toBe(0.5)
    expect(parseNumberExpression('1m 50cm', lengths)).toBe(1.5)
    expect(parseNumberExpression('2 * 3 CM', lengths)).toBeCloseTo(0.06)
    expect(parseNumberExpression('90deg', { deg: 1, '°': 1, rad: 180 / Math.PI })).toBe(90)
    expect(parseNumberExpression('45°', { '°': 1 })).toBe(45)
  })

  it.each(['', 'abc', '1+', '(1', '1)', '5 parsecs', '1/0', 'cm', '1m 5', '1 2', '1/(1-1)', '2//3', '1m 2parsecs'])('does not read %j', (text) => {
    expect(parseNumberExpression(text, lengths)).toBeNull()
  })

  it('reads a bare term in the unit the expression names first, as Blender does', () => {
    // A field in metres: `2 + 2mm` is 4 mm, not 2.002 m.
    expect(parseNumberExpression('2 + 2mm', lengths)).toBeCloseTo(0.004)
    expect(parseNumberExpression('2mm + 2', lengths)).toBeCloseTo(0.004)
    expect(parseNumberExpression('1m + 50cm', lengths)).toBeCloseTo(1.5)
    expect(parseNumberExpression('(1+2)*50cm', lengths)).toBeCloseTo(1.5)
    expect(parseNumberExpression('2*3', lengths)).toBe(6)
    expect(parseNumberExpression('-1m 50cm', lengths)).toBeCloseTo(-1.5)
    expect(parseNumberExpression('(1+2)mm', lengths)).toBeCloseTo(0.003)
  })

  it("answers in the field's own unit with `unit`, the sizes given in any common unit", () => {
    const metres = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 }
    // A lens in millimetres: bare numbers are millimetres, a named unit converts.
    expect(parseNumberExpression('50', metres, { unit: 'mm' })).toBe(50)
    expect(parseNumberExpression('5cm', metres, { unit: 'mm' })).toBeCloseTo(50)
    expect(parseNumberExpression('2 + 2cm', metres, { unit: 'mm' })).toBeCloseTo(40)
    expect(parseNumberExpression('1in', metres, { unit: 'mm' })).toBeCloseTo(25.4)
    const degrees = { deg: 1, '°': 1, rad: 180 / Math.PI }
    expect(parseNumberExpression('1rad', degrees, { unit: '°' })).toBeCloseTo(57.2958)
    expect(parseNumberExpression('45deg', degrees, { unit: '°' })).toBe(45)
    // A suffix that is no unit of `units` is taken only after the number, as the field shows it.
    expect(parseNumberExpression('12px', {}, { unit: 'px' })).toBe(12)
    expect(parseNumberExpression('10+2 px', {}, { unit: 'px' })).toBe(12)
    expect(parseNumberExpression('12em', {}, { unit: 'px' })).toBeNull()
  })

  // Scene's number entry (`readNumber`, tests/fields.mjs N17): every case it checks, in metres.
  it.each([
    ['50cm', 0.5],
    ['2mm', 0.002],
    ['1.5m', 1.5],
    ['1+1', 2],
    ['2*3', 6],
    ['1/3', 1 / 3],
    ['2 + 2mm', 0.004],
    ['1m 50cm', 1.5],
    ['(1+2)*50cm', 1.5],
  ])("reads Scene's %s as %s m", (text, metres) => {
    expect(parseNumberExpression(text, { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 }, { unit: 'm' })).toBeCloseTo(metres)
  })

  it.each(['abc', '1+', '45deg', '2//3'])("does not read Scene's bad entry %j in a length field", (text) => {
    expect(parseNumberExpression(text, { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 }, { unit: 'm' })).toBeNull()
  })
})

describe('NumberField read by the kit’s engine', () => {
  const later = () => act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  /** An engine that reads feet and inches, a moment later. */
  const engine = (text: string) =>
    new Promise<number | null>((resolve) => {
      const match = /^(\d+)'-?(\d+)?"?$/.exec(text.trim())
      setTimeout(() => resolve(match ? Number(match[1]) * 12 + Number(match[2] ?? 0) : /^\d+(\.\d+)?$/.test(text.trim()) ? Number(text) : null), 0)
    })

  it('commits what an async parse reads, keeping the typed text until it answers', async () => {
    const onChange = vi.fn()
    render(<NumberField label="Length" value={12} min={0} parse={engine} format={(inches) => `${Math.floor(inches / 12)}'-${inches % 12}"`} onChange={onChange} testId="k-field" />)
    expect(input().value).toBe(`1'-0"`)
    type(`5'-6"`)
    key('Enter')
    expect(input().value).toBe(`5'-6"`)
    expect(input().getAttribute('aria-busy')).toBe('true')
    expect(onChange).not.toHaveBeenCalled()
    await later()
    expect(onChange).toHaveBeenCalledWith(66, true)
    expect(input().hasAttribute('aria-busy')).toBe(false)
  })

  it('puts the value back and marks the field when the engine does not read the entry', async () => {
    const onChange = vi.fn()
    const onInvalid = vi.fn()
    render(<NumberField label="Length" value={12} parse={engine} format={(inches) => `${inches} in`} onChange={onChange} onInvalid={onInvalid} testId="k-field" />)
    type('ten feet')
    key('Enter')
    await later()
    expect(onChange).not.toHaveBeenCalled()
    expect(onInvalid).toHaveBeenCalledWith('ten feet')
    expect(input().value).toBe('12 in')
    expect(input().getAttribute('aria-invalid')).toBe('true')
  })

  it('tells the kit while typing whether the text reads, and marks it (markInvalid)', async () => {
    const entries: { text: string; value: number | null; typing: boolean }[] = []
    render(<NumberField label="Length" value={12} parse={engine} markInvalid onEntry={(entry) => entries.push(entry)} onChange={() => {}} testId="k-field" />)
    type(`5'-`)
    await later()
    expect(entries.at(-1)).toEqual({ text: `5'-`, value: 60, typing: true })
    type(`5'-x`)
    await later()
    expect(entries.at(-1)).toEqual({ text: `5'-x`, value: null, typing: true })
    expect(input().getAttribute('data-entry-invalid')).not.toBeNull()
    expect(input().getAttribute('aria-invalid')).toBe('true')
    key('Escape')
    expect(entries.at(-1)).toEqual({ text: '12', value: 12, typing: false })
    expect(input().hasAttribute('data-entry-invalid')).toBe(false)
  })

  it('shows the engine’s own display text, and an entry left as it is changes nothing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Length" value={66} format={() => `5'-6"`} parse={() => 0} onChange={onChange} testId="k-field" />)
    expect(input().value).toBe(`5'-6"`)
    type(`5'-6"`)
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('answers a handle’s commit at once and commits when the engine answers', async () => {
    const handle = createRef<NumberFieldHandle>()
    const onChange = vi.fn()
    render(<NumberField label="Length" value={0} parse={engine} onChange={onChange} handleRef={handle} testId="k-field" />)
    let answered = false
    act(() => {
      answered = handle.current!.commit(`2'`)
    })
    expect(answered).toBe(true)
    await later()
    expect(onChange).toHaveBeenCalledWith(24, true)
  })
})

describe('NumberField with a value that comes back later', () => {
  it('steps from its own last value when two arrows come before the kit’s answer', async () => {
    const changes: number[] = []
    function Later() {
      const [value, setValue] = useState(75)
      return (
        <NumberField
          label="K"
          value={value}
          min={0}
          max={100}
          onChange={(next) => {
            changes.push(next)
            setTimeout(() => setValue(next), 20)
          }}
          testId="k-field"
        />
      )
    }
    render(<Later />)
    key('ArrowUp')
    key('ArrowUp')
    expect(changes).toEqual([76, 77])
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40))
    })
    expect(input().value).toBe('77')
    key('ArrowUp')
    expect(changes).toEqual([76, 77, 78])
  })
})

describe('NumberField refused and empty entries', () => {
  it('shows the kit’s value again when it refuses a typed entry (false, or a promise that leaves the value)', async () => {
    render(<NumberField label="H" value={40} min={0} onChange={(next) => next > 0} testId="k-field" />)
    type('0')
    key('Enter')
    expect(input().value).toBe('40')
    act(() => roots.pop()!.unmount())
    render(<NumberField label="H" value={40} min={0} onChange={() => Promise.resolve()} testId="k-field" />)
    type('0')
    key('Enter')
    expect(input().value).toBe('0')
    await act(async () => {
      await Promise.resolve()
    })
    expect(input().value).toBe('40')
  })

  it('keeps an accepted entry, and a kit that answers nothing as before', () => {
    function Kit() {
      const [value, setValue] = useState(40)
      return <NumberField label="H" value={value} onChange={(next) => setValue(next)} testId="k-field" />
    }
    render(<Kit />)
    type('12')
    key('Enter')
    expect(input().value).toBe('12')
  })

  it('lets an empty entry mean Automatic (onEmpty) in place of a bad entry', () => {
    const onEmpty = vi.fn()
    const onInvalid = vi.fn()
    function Leading() {
      const [value, setValue] = useState<number | null>(14)
      return (
        <NumberField
          label="Leading"
          value={value}
          placeholder="Auto"
          onEmpty={() => {
            onEmpty()
            setValue(null)
          }}
          onInvalid={onInvalid}
          onChange={(next) => setValue(next)}
          testId="k-field"
        />
      )
    }
    render(<Leading />)
    type('')
    key('Enter')
    expect(onEmpty).toHaveBeenCalledTimes(1)
    expect(onInvalid).not.toHaveBeenCalled()
    expect(input().value).toBe('')
    expect(input().placeholder).toBe('Auto')
  })
})

describe('NumberField wheel steps and the values it shows', () => {
  it('the wheel steps from its own last value when two turns come before the kit’s answer', async () => {
    const changes: number[] = []
    function Later() {
      const [value, setValue] = useState(75)
      return (
        <NumberField
          label="K"
          wheel
          value={value}
          min={0}
          max={100}
          onChange={(next) => {
            changes.push(next)
            setTimeout(() => setValue(next), 20)
          }}
          testId="k-field"
        />
      )
    }
    render(<Later />)
    act(() => input().focus())
    const turn = () =>
      act(() => {
        input().dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }))
      })
    turn()
    turn()
    expect(changes).toEqual([76, 77])
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40))
    })
    expect(input().value).toBe('77')
  })

  it('shows the kit’s value once the field lets go of a commit the kit refused by doing nothing', () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(<NumberField label="H" value={40} min={0} onChange={onChange} testId="k-field" />)
      type('500')
      key('Enter')
      expect(onChange).toHaveBeenCalledWith(500, true)
      // Waiting for the kit's answer, the box shows what it sent.
      expect(input().value).toBe('500')
      act(() => {
        vi.advanceTimersByTime(1100)
      })
      expect(input().value).toBe('40')
      // A blur commit and an arrow the kit ignores alike.
      type('7')
      blur()
      expect(input().value).toBe('7')
      act(() => {
        vi.advanceTimersByTime(1100)
      })
      expect(input().value).toBe('40')
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows a new value in the same frame, before the browser paints', () => {
    const root = render(<NumberField label="W" value={16} onChange={() => undefined} testId="k-field" />)
    // Outside act, as a browser runs it: only what React does before painting has happened.
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false
    try {
      flushSync(() => root.render(<NumberField label="W" value={240} onChange={() => undefined} testId="k-field" />))
      expect(input().value).toBe('240')
    } finally {
      ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    }
  })

  it('shows the kit’s clamped value at once when it answers with another value', () => {
    function Clamp() {
      const [value, setValue] = useState(40)
      return <NumberField label="H" value={value} onChange={(next) => setValue(Math.min(next, 100))} testId="k-field" />
    }
    render(<Clamp />)
    type('500')
    key('Enter')
    expect(input().value).toBe('100')
  })
})

describe('NumberField for an inspector', () => {
  it('a mixed field with onRelative scrubs by a delta, shown signed, then commits it once', () => {
    const onRelative = vi.fn()
    const onChange = vi.fn()
    render(<NumberField label="X" value={null} mixed pixelsPerStep={1} onRelative={onRelative} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 100)
    pointer('pointermove', 112)
    expect(input().value).toBe('+12')
    pointer('pointermove', 124)
    expect(input().value).toBe('+24')
    pointer('pointerup', 124)
    expect(onChange).not.toHaveBeenCalled()
    const finals = onRelative.mock.calls.filter(([, final]) => final)
    expect(finals).toHaveLength(1)
    const [edit] = finals[0]
    expect(edit).toMatchObject({ op: '+', operand: 24, source: 'scrub' })
    expect(edit.apply(3)).toBe(27)
    expect(onRelative.mock.calls.filter(([, final]) => !final).map(([e]) => e.operand)).toEqual([12, 24])
    // Back to Mixed once it ends.
    expect(input().value).toBe('')
    expect(input().placeholder).toBe('Mixed')
  })

  it('Escape cancels a mixed scrub, and a value typed after it still commits', () => {
    const onRelative = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField label="X" value={null} mixed onRelative={onRelative} onCancel={onCancel} onChange={() => undefined} testId="k-field" />)
    pointer('pointerdown', 100)
    pointer('pointermove', 120)
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    pointer('pointerup', 120)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onRelative.mock.calls.some(([, final]) => final)).toBe(false)
    expect(input().value).toBe('')
    type('+5')
    blur()
    expect(onRelative).toHaveBeenLastCalledWith(expect.objectContaining({ op: '+', operand: 5, source: 'type', text: '+5' }), true)
  })

  it('a mixed field with onRelative steps each object by the arrows and the wheel', () => {
    const onRelative = vi.fn()
    render(<NumberField label="X" value={null} mixed wheel min={0} onRelative={onRelative} onChange={() => undefined} testId="k-field" />)
    key('ArrowUp')
    expect(onRelative).toHaveBeenLastCalledWith(expect.objectContaining({ op: '+', operand: 1, source: 'arrow' }), true)
    key('ArrowDown', { shiftKey: true })
    const [edit] = onRelative.mock.calls[1]
    expect(edit.operand).toBe(-10)
    // Kept within min.
    expect(edit.apply(4)).toBe(0)
    act(() => input().focus())
    act(() => {
      input().dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }))
    })
    expect(onRelative).toHaveBeenLastCalledWith(expect.objectContaining({ operand: 1, source: 'wheel' }), true)
  })

  it('a mixed field reads relative entries as operations for each object, a plain number as a value for all', () => {
    const onRelative = vi.fn()
    const onChange = vi.fn()
    render(<NumberField label="W" value={null} mixed min={0} onRelative={onRelative} onChange={onChange} testId="k-field" />)
    const typed = (text: string) => {
      type(text)
      key('Enter')
      return onRelative.mock.calls.at(-1)![0]
    }
    expect(typed('+10').apply(5)).toBe(15)
    expect(typed('-5').apply(5)).toBe(0)
    expect(typed('*2').apply(5)).toBe(10)
    expect(typed('x3').apply(5)).toBe(15)
    expect(typed('×2').apply(5)).toBe(10)
    expect(typed('/2').apply(5)).toBe(3)
    expect(typed('÷4').op).toBe('/')
    expect(typed('/0').apply(5)).toBe(5)
    expect(onChange).not.toHaveBeenCalled()
    type('40')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(40, true)
  })

  it('a mixed field without onRelative refuses a relative entry with relative on', () => {
    const onInvalid = vi.fn()
    const onChange = vi.fn()
    render(<NumberField label="W" value={null} mixed relative onInvalid={onInvalid} onChange={onChange} testId="k-field" />)
    type('+10')
    key('Enter')
    expect(onInvalid).toHaveBeenCalledWith('+10')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('relative entries apply to a single value; a leading minus stays a minus sign', () => {
    const onChange = vi.fn()
    render(<NumberField label="W" value={50} relative onChange={onChange} testId="k-field" />)
    const typed = (text: string) => {
      type(text)
      key('Enter')
      return onChange.mock.calls.at(-1)?.[0]
    }
    expect(typed('+5')).toBe(55)
    expect(typed('-5')).toBe(-5)
    expect(typed('*2')).toBe(100)
    expect(typed('x2')).toBe(100)
    expect(typed('/2')).toBe(25)
    expect(typed('÷5')).toBe(10)
  })

  it('without relative a leading plus is a sign, as before', () => {
    const onChange = vi.fn()
    render(<NumberField label="W" value={50} onChange={onChange} testId="k-field" />)
    type('+5')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(5, true)
  })

  it('reads the operand of a relative entry through parse, with units and arithmetic', () => {
    const onChange = vi.fn()
    render(<NumberField label="W" value={1} step={0.01} unit="m" relative parse={(text) => parseNumberExpression(text, { cm: 0.01, m: 1 }, { unit: 'm' })} onChange={onChange} testId="k-field" />)
    type('+50cm')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(1.5, true)
  })

  it('reports a relative entry while it is typed (onEntry), not as a bad one', () => {
    const onEntry = vi.fn()
    render(<NumberField label="W" value={null} mixed markInvalid onRelative={() => undefined} onEntry={onEntry} onChange={() => undefined} testId="k-field" />)
    type('*2')
    expect(onEntry).toHaveBeenLastCalledWith(expect.objectContaining({ text: '*2', value: null, typing: true, relative: expect.objectContaining({ op: '*', operand: 2 }) }))
    expect(input().getAttribute('aria-invalid')).toBeNull()
  })

  it('takes two numbers at once with onPair, each kept within the bounds', () => {
    const onPair = vi.fn()
    const onChange = vi.fn()
    render(<NumberField label="Padding" value={4} min={0} max={20} onPair={onPair} onChange={onChange} testId="k-field" />)
    type('8, 16')
    key('Enter')
    expect(onPair).toHaveBeenLastCalledWith(8, 16)
    type('8 30')
    key('Enter')
    expect(onPair).toHaveBeenLastCalledWith(8, 20)
    type('10,5')
    key('Enter')
    expect(onChange).toHaveBeenLastCalledWith(11, true)
    expect(onPair).toHaveBeenCalledTimes(2)
  })

  it('draws a hover addon inside the field, at its end', () => {
    render(<NumberField label="W" value={4} addon={<button type="button" tabIndex={-1} data-testid="k-var">v</button>} onChange={() => undefined} testId="k-field" />)
    const addon = host.querySelector('.kui-number-field-addon') as HTMLElement
    expect(addon.dataset.shown).toBe('hover')
    expect(addon.parentElement?.lastElementChild).toBe(addon)
    expect(addon.querySelector('[data-testid="k-var"]')).not.toBeNull()
  })

  it('a bound field shows a chip and a detach button in place of the box, and does not scrub', () => {
    const onClick = vi.fn()
    const onDetach = vi.fn()
    const onChange = vi.fn()
    render(<NumberField label="W" value={4} bound={{ label: 'md', title: 'spacing/md', onClick, onDetach, data: { tip: 'spacing/md' } }} onChange={onChange} testId="k-field" />)
    const root = host.querySelector('[data-testid="k-field"]') as HTMLElement
    expect(root.dataset.bound).toBe('true')
    expect(host.querySelector('input')).toBeNull()
    const chip = host.querySelector('[data-testid="k-field-bound"]') as HTMLButtonElement
    expect(chip.textContent).toBe('md')
    expect(chip.title).toBe('spacing/md')
    expect(chip.dataset.tip).toBe('spacing/md')
    expect(chip.getAttribute('aria-label')).toBe('W: md')
    act(() => chip.click())
    expect(onClick).toHaveBeenCalledOnce()
    const detach = host.querySelector('[data-testid="k-field-detach"]') as HTMLButtonElement
    expect(detach.getAttribute('aria-label')).toBe('Detach variable')
    act(() => detach.click())
    expect(onDetach).toHaveBeenCalledOnce()
    pointer('pointerdown', 0)
    pointer('pointermove', 40)
    pointer('pointerup', 40)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a field with no lead is the box alone, named by its label', () => {
    render(<NumberField label="Columns" value={4} lead={false} onChange={() => undefined} testId="k-field" />)
    expect(label()).toBeNull()
    expect(host.querySelector('.kui-number-field-label')).toBeNull()
    expect(input().getAttribute('aria-label')).toBe('Columns')
  })

  it('with tooltip="none" the field writes no native title; the lead takes the kit’s data-*', () => {
    render(<NumberField label="Scale" name="Pattern scale" icon={() => null} tooltip="none" leadData={{ tip: 'Pattern scale' }} data={{ kind: 'scale' }} value={100} onChange={() => undefined} testId="k-field" />)
    const root = host.querySelector('[data-testid="k-field"]') as HTMLElement
    expect(root.hasAttribute('title')).toBe(false)
    expect(root.dataset.kind).toBe('scale')
    expect(label().hasAttribute('title')).toBe(false)
    expect(host.querySelector('[data-tip="Pattern scale"]')).toBe(label())
    expect(input().getAttribute('aria-label')).toBe('Pattern scale')
  })

  it('takes a CSS width', () => {
    render(<NumberField label="W" value={4} width="var(--k-column)" className="k-own" onChange={() => undefined} testId="k-field" />)
    const root = host.querySelector('[data-testid="k-field"]') as HTMLElement
    expect(root.style.width).toBe('var(--k-column)')
    expect(root.classList.contains('k-own')).toBe(true)
  })

  it('scrubs a step a pixel with pixelsPerStep={1}', () => {
    const onChange = vi.fn()
    render(<NumberField label="W" value={10} pixelsPerStep={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 24)
    pointer('pointerup', 24)
    expect(onChange).toHaveBeenLastCalledWith(34, true)
  })

  it('with scrubLock locks the pointer once the drag begins and scrubs by the movement under the lock', () => {
    const element = () => label()
    let locked: Element | null = null
    const request = vi.fn(function (this: Element) {
      locked = this
    })
    const exit = vi.fn(() => {
      locked = null
    })
    const proto = HTMLElement.prototype as unknown as { requestPointerLock?: () => void }
    const before = proto.requestPointerLock
    proto.requestPointerLock = request
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked })
    ;(document as unknown as { exitPointerLock: () => void }).exitPointerLock = exit
    try {
      const onChange = vi.fn()
      render(<NumberField label="W" value={10} pixelsPerStep={1} scrubLock onChange={onChange} testId="k-field" />)
      pointer('pointerdown', 100)
      pointer('pointermove', 104)
      expect(request).toHaveBeenCalledOnce()
      expect(locked).toBe(element())
      // The event the lock began on moves nothing; then the movement tells (the position stays put).
      const moved = (movementX: number) =>
        act(() => {
          const event = new PointerEvent('pointermove', { clientX: 104, pointerId: 1, bubbles: true })
          Object.defineProperty(event, 'movementX', { value: movementX })
          label().dispatchEvent(event)
        })
      moved(30)
      expect(onChange).toHaveBeenLastCalledWith(14, false)
      moved(6)
      expect(onChange).toHaveBeenLastCalledWith(20, false)
      pointer('pointerup', 104)
      expect(onChange).toHaveBeenLastCalledWith(20, true)
      expect(exit).toHaveBeenCalled()
    } finally {
      proto.requestPointerLock = before
      delete (document as unknown as { pointerLockElement?: unknown }).pointerLockElement
    }
  })
})

describe('parseNumberExpression operators and percentages', () => {
  it('reads ×, ÷ and x between numbers as times and divide', () => {
    expect(parseNumberExpression('10×2')).toBe(20)
    expect(parseNumberExpression('10 ÷ 4')).toBe(2.5)
    expect(parseNumberExpression('10x2')).toBe(20)
    expect(parseNumberExpression('(1+1) x 3')).toBe(6)
    // A unit called x stays a unit.
    expect(parseNumberExpression('2x', { x: 1 })).toBe(2)
    expect(parseNumberExpression('2x')).toBeNull()
  })

  it('reads % as a percentage of base, unless it is a unit or the field’s own', () => {
    expect(parseNumberExpression('50%', {}, { unit: 'px', base: 80 })).toBe(40)
    expect(parseNumberExpression('10 + 50%', {}, { base: 80 })).toBe(50)
    expect(parseNumberExpression('50%')).toBeNull()
    expect(parseNumberExpression('50%', {}, { unit: '%', base: 80 })).toBe(50)
  })
})

describe('NumberField box scrub and fit', () => {
  const onBox = (type: 'pointerdown' | 'pointermove' | 'pointerup', clientX: number) =>
    act(() => {
      input().dispatchEvent(new PointerEvent(type, { clientX, pointerId: 2, bubbles: true, cancelable: true }))
    })

  it('with scrubBox a drag on the box scrubs, and a still press starts typing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Opacity" value={50} pixelsPerStep={1} scrubBox onChange={onChange} testId="k-field" />)
    onBox('pointerdown', 100)
    onBox('pointermove', 110)
    expect(onChange).toHaveBeenLastCalledWith(60, false)
    onBox('pointerup', 110)
    expect(onChange).toHaveBeenLastCalledWith(60, true)
    expect(document.activeElement).not.toBe(input())
    onBox('pointerdown', 100)
    onBox('pointerup', 101)
    expect(document.activeElement).toBe(input())
    expect(input().selectionStart).toBe(0)
    expect(input().selectionEnd).toBe(input().value.length)
    // Being typed in, the box's presses are the text's.
    const calls = onChange.mock.calls.length
    onBox('pointerdown', 100)
    onBox('pointermove', 140)
    onBox('pointerup', 140)
    expect(onChange.mock.calls.length).toBe(calls)
  })

  it('without scrubBox a drag on the box changes nothing', () => {
    const onChange = vi.fn()
    render(<NumberField label="Opacity" value={50} onChange={onChange} testId="k-field" />)
    onBox('pointerdown', 100)
    onBox('pointermove', 140)
    onBox('pointerup', 140)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('with fit shows the value shortened while it is not typed in, the whole value in its tooltip', () => {
    render(<NumberField label="X" value={12.3456} precision={4} fit={5} lead={false} onChange={() => undefined} testId="k-field" />)
    expect(input().value).toBe('12.35')
    expect(input().title).toBe('X: 12.3456')
    expect(input().dataset.value).toBe('12.3456')
    act(() => input().focus())
    expect(input().value).toBe('12.3456')
    act(() => input().blur())
    expect(input().value).toBe('12.35')
  })

  it('with fit a value that fits shows as it is, without a tooltip', () => {
    render(<NumberField label="X" value={1.5} precision={2} fit={5} onChange={() => undefined} testId="k-field" />)
    expect(input().value).toBe('1.5')
    expect(input().hasAttribute('title')).toBe(false)
  })
})

describe('NumberField: a lead that does not scrub, undo of this visit\'s typing', () => {
  it('leadScrub={false}: a drag on the lead changes nothing; a click on it moves into the box', () => {
    const onChange = vi.fn()
    render(<NumberField label="X" value={10} leadScrub={false} selectOnFocus onChange={onChange} testId="k-field" />)
    expect(label().getAttribute('data-static')).toBe('true')
    pointer('pointerdown', 100)
    pointer('pointermove', 160)
    pointer('pointerup', 160)
    expect(onChange).not.toHaveBeenCalled()
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      label().dispatchEvent(down)
    })
    expect(down.defaultPrevented).toBe(true)
    act(() => {
      label().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(document.activeElement).toBe(input())
    // The arrows still step.
    key('ArrowUp')
    expect(onChange).toHaveBeenCalledWith(11, true)
  })

  it('by default the lead scrubs and has no data-static', () => {
    const onChange = vi.fn()
    render(<NumberField label="X" value={10} onChange={onChange} testId="k-field" />)
    expect(label().hasAttribute('data-static')).toBe(false)
    pointer('pointerdown', 100)
    pointer('pointermove', 120)
    pointer('pointerup', 120)
    expect(onChange).toHaveBeenCalled()
  })

  it('undoTyping: Ctrl/Cmd+Z puts back what this visit typed and keeps the key; with nothing typed it goes on to the editor', () => {
    const onChange = vi.fn()
    const editor = vi.fn()
    render(
      <div onKeyDown={(event) => editor(event.key)}>
        <NumberField label="Opacity" value={50} undoTyping onChange={onChange} testId="k-field" />
      </div>,
    )
    act(() => input().focus())
    type('5')
    type('57')
    key('z', { ctrlKey: true })
    expect(input().value).toBe('50')
    expect(editor).not.toHaveBeenCalled()
    // Nothing typed now: the editor's Undo.
    key('z', { metaKey: true })
    expect(editor).toHaveBeenCalledWith('z')
    // Leaving commits nothing: the typing was undone.
    blur()
    expect(onChange).not.toHaveBeenCalled()
    // After a commit the next Ctrl+Z is the editor's.
    act(() => input().focus())
    type('70')
    key('Enter')
    expect(onChange).toHaveBeenCalledWith(70, true)
    key('z', { ctrlKey: true })
    expect(editor.mock.calls.filter(([name]) => name === 'z')).toHaveLength(2)
  })
})

describe('NumberField steps while the kit answers late', () => {
  /** A kit whose answers the test delivers by hand, in any order, between the key presses. */
  function setup(start = 10) {
    const changes: number[] = []
    let deliver: (value: number) => void = () => undefined
    function Late() {
      const [value, setValue] = useState(start)
      deliver = (next) => act(() => setValue(next))
      return <NumberField label="K" value={value} min={-1000} max={1000} onChange={(next) => void changes.push(next)} testId="k-field" />
    }
    render(<Late />)
    return { changes, deliver: (value: number) => deliver(value) }
  }

  it('Up, Up, the answer to the first Up, Shift+Up: +12 (it was +11)', () => {
    const { changes, deliver } = setup()
    key('ArrowUp')
    key('ArrowUp')
    deliver(11)
    // The answer to an earlier step does not undo the later one in the box.
    expect(input().value).toBe('12')
    key('ArrowUp', { shiftKey: true })
    expect(changes).toEqual([11, 12, 22])
  })

  it('the same steps whichever order the answers and the keys come in', () => {
    const orders: Array<Array<'up' | 'shift' | number>> = [
      ['up', 'up', 'shift', 11, 12, 22],
      ['up', 'up', 11, 'shift', 12, 22],
      ['up', 11, 'up', 'shift', 12, 22],
      ['up', 'up', 12, 'shift', 11, 22],
      ['up', 'up', 11, 12, 'shift', 22],
      ['up', 11, 'up', 12, 'shift', 22],
    ]
    for (const order of orders) {
      const { changes, deliver } = setup()
      for (const step of order) {
        if (step === 'up') key('ArrowUp')
        else if (step === 'shift') key('ArrowUp', { shiftKey: true })
        else deliver(step)
      }
      expect({ order, last: changes.at(-1), input: input().value }).toEqual({ order, last: 22, input: '22' })
      for (const root of roots) act(() => root.unmount())
      roots = []
      host.remove()
    }
  })

  it('an undo after the last answer shows at once and is stepped from', () => {
    const { changes, deliver } = setup(92)
    key('ArrowUp')
    key('ArrowUp')
    deliver(93)
    deliver(94)
    // The undo goes back to a value the run sent before.
    deliver(93)
    expect(input().value).toBe('93')
    key('ArrowUp')
    expect(changes).toEqual([93, 94, 94])
    expect(input().value).toBe('94')
  })

  it('an undo to where the run began shows at once and is stepped from', () => {
    const { changes, deliver } = setup(92)
    key('ArrowUp')
    deliver(93)
    deliver(92)
    expect(input().value).toBe('92')
    key('ArrowUp', { shiftKey: true })
    expect(changes).toEqual([93, 102])
  })

  it('steps up and back whose answers come late lose no step', () => {
    const { changes, deliver } = setup(92)
    key('ArrowUp')
    key('ArrowUp')
    key('ArrowDown')
    // The answer to the first step has the value of the last one.
    deliver(93)
    deliver(94)
    expect(input().value).toBe('93')
    key('ArrowDown')
    expect(changes).toEqual([93, 94, 93, 92])
  })

  it('a refused step (false, or a promise of false) ends the run: the box and the next step go on from the value', async () => {
    for (const answer of [() => false, () => Promise.resolve(false), () => Promise.reject(new Error('refused'))]) {
      const changes: number[] = []
      render(
        <NumberField
          label="K"
          value={10}
          min={0}
          max={100}
          onChange={(next) => {
            changes.push(next)
            return answer()
          }}
          testId="k-field"
        />,
      )
      key('ArrowUp')
      await act(async () => undefined)
      expect(input().value).toBe('10')
      key('ArrowUp')
      expect(changes).toEqual([11, 11])
      for (const root of roots) act(() => root.unmount())
      roots = []
      host.remove()
    }
  })

  it('a value that is none of the steps sent (another edit, a clamp) is stepped from', () => {
    const { changes, deliver } = setup()
    key('ArrowUp')
    key('ArrowUp')
    deliver(50)
    key('ArrowUp')
    expect(changes).toEqual([11, 12, 51])
  })
})

describe('NumberField: the input’s test id, per-step typing undo and redo, fine scrubs', () => {
  it('puts inputTestId and inputProps on the <input>; the field’s testId stays on its outer element', () => {
    render(<NumberField label="Opacity" value={null} onChange={() => undefined} placeholder="Auto" inputTestId="motion-value-opacity-0" inputProps={{ 'data-prop': 'opacity', title: 'Opacity', placeholder: 'unused' }} testId="k-field" />)
    expect(input().getAttribute('data-testid')).toBe('motion-value-opacity-0')
    expect(input().getAttribute('data-prop')).toBe('opacity')
    expect(input().title).toBe('Opacity')
    // The field's own placeholder wins over inputProps'.
    expect(input().placeholder).toBe('Auto')
    expect(host.querySelector('[data-testid="k-field"]')!.contains(input())).toBe(true)
  })

  /** A kit holding the value with an editor's undo history, as Motion's ValueField does. */
  function Kit({ editor }: { editor: string[] }) {
    const [past, setPast] = useState<number[]>([])
    const [future, setFuture] = useState<number[]>([])
    const [value, setValue] = useState(100)
    return (
      <NumberField
        label="Opacity"
        value={value}
        undoTyping="steps"
        onChange={(next, final) => {
          if (!final) return
          setPast((was) => [...was, value])
          setFuture([])
          setValue(next)
        }}
        onUndoFallthrough={() => {
          editor.push('undo')
          if (!past.length) return
          setFuture((was) => [value, ...was])
          setValue(past.at(-1)!)
          setPast((was) => was.slice(0, -1))
        }}
        onRedoFallthrough={() => {
          editor.push('redo')
          if (!future.length) return
          setPast((was) => [...was, value])
          setValue(future[0])
          setFuture((was) => was.slice(1))
        }}
        testId="k-field"
      />
    )
  }

  it('undoes one change at a time and redoes it; past either end, the editor’s Undo and Redo, the focus kept', () => {
    const editor: string[] = []
    const outside = vi.fn()
    render(
      <div onKeyDown={(event) => outside(event.key)}>
        <Kit editor={editor} />
      </div>,
    )
    act(() => input().focus())
    type('5')
    type('50')
    key('Enter')
    expect(input().value).toBe('50')
    // A new visit: nothing typed, so Cmd+Z is the editor's Undo.
    act(() => input().blur())
    act(() => input().focus())
    key('z', { metaKey: true })
    expect(editor).toEqual(['undo'])
    expect(input().value).toBe('100')
    expect(document.activeElement).toBe(input())
    key('z', { metaKey: true, shiftKey: true })
    expect(editor).toEqual(['undo', 'redo'])
    expect(input().value).toBe('50')
    // Typing: each change undone in turn, then redone.
    type('7')
    type('75')
    key('z', { ctrlKey: true })
    expect(input().value).toBe('7')
    key('z', { ctrlKey: true })
    expect(input().value).toBe('50')
    key('y', { ctrlKey: true })
    expect(input().value).toBe('7')
    key('z', { ctrlKey: true, shiftKey: true })
    expect(input().value).toBe('75')
    // At the end of what was typed Redo does nothing (and is no editor's Redo).
    key('z', { ctrlKey: true, shiftKey: true })
    expect(editor).toEqual(['undo', 'redo'])
    key('z', { ctrlKey: true })
    key('z', { ctrlKey: true })
    expect(input().value).toBe('50')
    // Nothing typed left: the editor's Undo; a blur then commits nothing older.
    key('z', { ctrlKey: true })
    expect(editor).toEqual(['undo', 'redo', 'undo'])
    expect(input().value).toBe('100')
    blur()
    expect(input().value).toBe('100')
    expect(outside).not.toHaveBeenCalledWith('z')
  })

  it('refuses the browser’s own text undo while it keeps its own history', () => {
    render(<NumberField label="Opacity" value={1} undoTyping="steps" onChange={() => undefined} />)
    const native = new InputEvent('beforeinput', { inputType: 'historyUndo', cancelable: true, bubbles: true })
    input().dispatchEvent(native)
    expect(native.defaultPrevented).toBe(true)
  })

  it('undoTyping (all at once) runs onUndoFallthrough with nothing typed, the key kept', () => {
    const editor = vi.fn()
    const outside = vi.fn()
    render(
      <div onKeyDown={(event) => outside(event.key)}>
        <NumberField label="Opacity" value={50} undoTyping onUndoFallthrough={editor} onChange={() => undefined} testId="k-field" />
      </div>,
    )
    act(() => input().focus())
    key('z', { metaKey: true })
    expect(editor).toHaveBeenCalledOnce()
    expect(outside).not.toHaveBeenCalled()
  })

  it('a fractional pixelsPerStep scrubs several steps a pixel; the arrows still step by `step`', () => {
    const changes: number[] = []
    render(<NumberField label="Size" value={0} min={0} max={1000} pixelsPerStep={0.2} onChange={(next) => void changes.push(next)} testId="k-field" />)
    pointer('pointerdown', 100)
    pointer('pointermove', 110)
    pointer('pointerup', 110)
    expect(changes.at(-1)).toBe(50)
    key('ArrowUp')
    expect(changes.at(-1)).toBe(1)
  })
})

describe('NumberField: cancelled pointers, drags back where they began, Tab into a shortened box', () => {
  const cancel = (element: Element, pointerId = 1, clientX = 20) =>
    act(() => {
      element.dispatchEvent(new PointerEvent('pointercancel', { pointerId, clientX, bubbles: true }))
    })

  it('with onCancel, a pointercancel mid-drag sends no final value and tells the kit', () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} onCancel={onCancel} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    cancel(label())
    expect(onChange.mock.calls).toEqual([[20, false]])
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(input().value).toBe('10')
  })

  it('without onCancel, a pointercancel ends the drag with the value from before it', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    cancel(label())
    expect(onChange.mock.calls).toEqual([
      [20, false],
      [10, true],
    ])
  })

  it('with onCancel, a drag let go of where it began commits nothing', () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} onChange={onChange} onCancel={onCancel} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    pointer('pointermove', 0)
    pointer('pointerup', 0)
    expect(onChange.mock.calls.filter(([, final]) => final)).toEqual([])
    expect(onCancel).toHaveBeenCalledTimes(1)
    // A drag that ends elsewhere still commits once.
    pointer('pointerdown', 0)
    pointer('pointermove', 20)
    pointer('pointerup', 20)
    expect(onChange.mock.calls.filter(([, final]) => final)).toEqual([[20, true]])
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('with onCancel, a hot drag let go of where it began, or cancelled, commits nothing', () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField hot label="Scale" value={100} min={0} max={1000} step={1} speed={1} onChange={onChange} onCancel={onCancel} testId="k-hot" />)
    const hot = () => host.querySelector('[data-testid="k-hot-value"]') as HTMLElement
    const press = (type: string, clientX: number) =>
      act(() => {
        hot().dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true }))
      })
    press('pointerdown', 0)
    press('pointermove', 10)
    press('pointermove', 0)
    press('pointerup', 0)
    press('pointerdown', 0)
    press('pointermove', 10)
    cancel(hot())
    expect(onChange.mock.calls.filter(([, final]) => final)).toEqual([])
    expect(onCancel).toHaveBeenCalledTimes(2)
  })

  it('with onCancel, a track slide cancelled by the system lands no value', () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(<NumberField label="Opacity" value={0} min={0} max={100} onChange={onChange} onCancel={onCancel} testId="k-field" track />)
    const track = host.querySelector('[data-testid="k-field-track"]') as HTMLElement
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100, right: 100, top: 0, bottom: 14, height: 14, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    act(() => {
      track.dispatchEvent(new PointerEvent('pointerdown', { clientX: 30, pointerId: 2, button: 0, bubbles: true }))
    })
    cancel(track, 2)
    expect(onChange.mock.calls).toEqual([[30, false]])
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('with fit and selectOnFocus, Tab into a shortened box selects the whole value', () => {
    render(<NumberField label="X" value={12.3456} precision={4} fit={5} selectOnFocus lead={false} onChange={() => undefined} testId="k-field" />)
    expect(input().value).toBe('12.35')
    act(() => input().focus())
    expect(input().value).toBe('12.3456')
    expect(input().selectionStart).toBe(0)
    expect(input().selectionEnd).toBe('12.3456'.length)
  })
})

describe('NumberField: readOnly, onDone with its key, blurOnDone, scrubSnap', () => {
  it('readOnly takes the focus and changes nothing: no typing, scrub, arrows or commit', () => {
    const onChange = vi.fn()
    const onDone = vi.fn()
    const handle = createRef<NumberFieldHandle>()
    render(<NumberField label="Width" value={10} readOnly onChange={onChange} onDone={onDone} handleRef={handle} testId="k-field" />)
    const field = host.querySelector('[data-testid="k-field"]') as HTMLElement
    expect(field.dataset.readonly).toBe('true')
    expect(input().readOnly).toBe(true)
    act(() => input().focus())
    expect(document.activeElement).toBe(input())
    key('ArrowUp')
    pointer('pointerdown', 0)
    pointer('pointermove', 30)
    pointer('pointerup', 30)
    expect(handle.current?.commit('20')).toBe(false)
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(input().value).toBe('10')
  })

  it('readOnly hot text neither scrubs nor opens a box', () => {
    const onChange = vi.fn()
    render(<NumberField hot readOnly label="Scale" value={100} speed={1} onChange={onChange} testId="k-hot" />)
    const hot = host.querySelector('[data-testid="k-hot-value"]') as HTMLElement
    expect(hot.getAttribute('aria-readonly')).toBe('true')
    act(() => {
      hot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, pointerId: 1, button: 0, bubbles: true }))
      hot.dispatchEvent(new PointerEvent('pointerup', { clientX: 0, pointerId: 1, button: 0, bubbles: true }))
    })
    act(() => hot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })))
    expect(host.querySelector('input')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('onDone gets the key event; blurOnDone leaves the box first and the blur commits nothing more', () => {
    const onChange = vi.fn()
    const keys: string[] = []
    render(<NumberField label="Width" value={10} blurOnDone onChange={onChange} onDone={(event) => keys.push(`${event?.key}:${document.activeElement === input()}`)} testId="k-field" />)
    act(() => input().focus())
    type('25')
    key('Enter')
    act(() => input().focus())
    type('99')
    key('Escape')
    expect(keys).toEqual(['Enter:false', 'Escape:false'])
    expect(onChange.mock.calls).toEqual([[25, true]])
  })

  it('scrubSnap={false}: Ctrl/Cmd does not snap a scrub to whole tens of steps', () => {
    const onChange = vi.fn()
    render(<NumberField label="Size" value={10} min={0} max={100} scrubSnap={false} pixelsPerStep={1} onChange={onChange} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 7, { ctrlKey: true })
    pointer('pointerup', 7, { ctrlKey: true })
    expect(onChange).toHaveBeenLastCalledWith(17, true)
  })
})

describe('NumberField: a word for the value (valueText, onTextEntry)', () => {
  function LineHeight({ onChange, onText }: { onChange: (value: number, final: boolean) => void; onText: (text: string) => void }) {
    const [state, setState] = useState<{ value: number; auto: boolean }>({ value: 16.8, auto: true })
    return (
      <NumberField
        label="Line height"
        value={state.value}
        valueText={state.auto ? 'Auto' : undefined}
        precision={2}
        pixelsPerStep={1}
        onChange={(value, final) => {
          onChange(value, final)
          if (final) setState({ value, auto: false })
        }}
        onTextEntry={(text) => {
          onText(text)
          if (text.trim().toLowerCase() !== 'auto') return false
          setState((was) => ({ ...was, auto: true }))
          return true
        }}
        testId="k-field"
      />
    )
  }

  it('shows the word, steps and scrubs from the number, takes a typed word the kit knows', () => {
    const onChange = vi.fn()
    const onText = vi.fn()
    render(<LineHeight onChange={onChange} onText={onText} />)
    expect(input().value).toBe('Auto')
    expect(input().getAttribute('aria-valuetext')).toBe('Auto')
    // An entry left as it shows changes nothing.
    act(() => input().focus())
    key('Enter')
    expect(onChange).not.toHaveBeenCalled()
    key('ArrowUp')
    expect(onChange).toHaveBeenLastCalledWith(17.8, true)
    expect(input().value).toBe('17.8')
    type('auto')
    key('Enter')
    expect(onText).toHaveBeenCalledWith('auto')
    expect(input().value).toBe('Auto')
    expect(host.querySelector('[data-testid="k-field"]')!.hasAttribute('data-invalid')).toBe(false)
    // A word it does not know is a bad entry.
    type('tall')
    key('Enter')
    expect(host.querySelector('[data-testid="k-field"]')!.getAttribute('data-invalid')).toBe('true')
    expect(input().value).toBe('Auto')
  })

  it('a scrub from the word starts at the number; cancelled, the word is back', () => {
    const onChange = vi.fn()
    render(<NumberField label="Line height" value={16} valueText="Auto" pixelsPerStep={1} onChange={onChange} onCancel={() => undefined} testId="k-field" />)
    pointer('pointerdown', 0)
    pointer('pointermove', 4)
    expect(onChange).toHaveBeenLastCalledWith(20, false)
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(input().value).toBe('Auto')
  })
})

// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createStrings, StringsProvider, TESSERA_CATALOGS } from './context'
import { GradientStops, gradientCss, type GradientStop } from './GradientStops'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

let roots: Root[] = []
afterEach(() => {
  for (const root of roots) act(() => root.unmount())
  roots = []
  document.body.innerHTML = ''
})

function render(node: ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push(root)
  act(() => root.render(node))
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
const pointer = (target: EventTarget, type: string, clientX: number, clientY = 5) =>
  act(() => {
    target.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerId: 1, button: 0, bubbles: true, cancelable: true }))
  })
const key = (target: Element, name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

const START: GradientStop[] = [
  { key: 'a', at: 0, color: '#000000' },
  { key: 'b', at: 1, color: '#ffffff' },
]

/** A kit that holds its stops: moves, adds, removes and midpoints as the bar reports them. */
function Editor({ spy, onCancel }: { spy: (what: string, ...args: unknown[]) => void; onCancel?: () => void }) {
  const [stops, setStops] = useState<GradientStop[]>(START)
  const [mids, setMids] = useState<number[]>([0.5])
  const [chosen, setChosen] = useState<string | null>('a')
  return (
    <GradientStops
      stops={stops}
      midpoints={mids}
      selected={chosen}
      onSelect={(k) => {
        spy('select', k)
        setChosen(k)
      }}
      onMove={(k, at, final) => {
        spy('move', k, at, final)
        setStops((all) => all.map((stop) => (stop.key === k ? { ...stop, at } : stop)))
      }}
      onAdd={(at) => {
        spy('add', at)
        setStops((all) => [...all, { key: `n${all.length}`, at, color: '#808080' }])
      }}
      onRemove={(k) => {
        spy('remove', k)
        setStops((all) => all.filter((stop) => stop.key !== k))
      }}
      onMidpoint={(index, fraction, final) => {
        spy('midpoint', index, fraction, final)
        setMids((all) => all.map((mid, at) => (at === index ? fraction : mid)))
      }}
      onActivate={(k) => spy('activate', k)}
      onCancel={onCancel}
      testId="grad"
    />
  )
}

/** The bar is 0–200 px wide, its bottom at 16. */
function layOut() {
  find('grad-bar')!.getBoundingClientRect = () => ({ left: 0, width: 200, right: 200, top: 0, bottom: 16, height: 16, x: 0, y: 0, toJSON: () => ({}) })
}

describe('GradientStops', () => {
  it('draws the gradient with its midpoints as colour hints', () => {
    expect(gradientCss(START)).toBe('linear-gradient(90deg, #000000 0%, #ffffff 100%)')
    expect(gradientCss(START, [0.25])).toBe('linear-gradient(90deg, #000000 0%, 25%, #ffffff 100%)')
    expect(gradientCss([{ key: 'x', at: 0.5, color: 'red', alpha: 0.5 }, ...START])).toContain('color-mix(in srgb, red 50%, transparent) 50%')
  })

  it('each stop is a slider in the Tab order; a press chooses it once; a drag moves it, then one final value', () => {
    const spy = vi.fn()
    render(<Editor spy={spy} />)
    layOut()
    const b = find('grad-stop-b')!
    expect(b.getAttribute('role')).toBe('slider')
    expect(b.getAttribute('aria-valuenow')).toBe('100')
    expect(b.getAttribute('aria-label')).toBe('Stop 2')
    pointer(b, 'pointerdown', 200)
    expect(spy.mock.calls.filter(([what]) => what === 'select')).toEqual([['select', 'b']])
    expect(document.activeElement).toBe(b)
    pointer(window, 'pointermove', 150)
    pointer(window, 'pointermove', 100)
    pointer(window, 'pointerup', 100)
    expect(spy.mock.calls.filter(([what]) => what === 'move')).toEqual([
      ['move', 'b', 0.75, false],
      ['move', 'b', 0.5, false],
      ['move', 'b', 0.5, true],
    ])
    expect(b.getAttribute('aria-valuenow')).toBe('50')
  })

  it('a click on the bar adds a stop there; the keys move, open and remove a stop', () => {
    const spy = vi.fn()
    render(<Editor spy={spy} />)
    layOut()
    act(() => {
      find('grad-bar')!.dispatchEvent(new MouseEvent('click', { clientX: 50, bubbles: true }))
    })
    expect(spy).toHaveBeenCalledWith('add', 0.25)
    const a = find('grad-stop-a')!
    act(() => a.focus())
    key(a, 'ArrowRight')
    key(a, 'ArrowRight', { shiftKey: true })
    expect(spy.mock.calls.filter(([what]) => what === 'move')).toEqual([
      ['move', 'a', 0.01, true],
      ['move', 'a', 0.11, true],
    ])
    key(a, 'Enter')
    expect(spy).toHaveBeenCalledWith('activate', 'a')
    expect(key(a, 'Delete').defaultPrevented).toBe(true)
    expect(spy).toHaveBeenCalledWith('remove', 'a')
    // Two left: the last two stay.
    const left = document.querySelectorAll<HTMLElement>('.kui-gradient-stop')
    expect(left).toHaveLength(2)
    expect(key(left[0], 'Delete').defaultPrevented).toBe(false)
  })

  it('a stop dragged off the bar is removed when let go of; Escape mid-drag cancels', () => {
    const spy = vi.fn()
    const onCancel = vi.fn()
    render(<Editor spy={spy} onCancel={onCancel} />)
    layOut()
    act(() => {
      find('grad-bar')!.dispatchEvent(new MouseEvent('click', { clientX: 100, bubbles: true }))
    })
    const added = find('grad-stop-n2')!
    pointer(added, 'pointerdown', 100)
    pointer(window, 'pointermove', 100, 60)
    expect(added.dataset.removing).toBe('true')
    pointer(window, 'pointerup', 100, 60)
    expect(spy).toHaveBeenCalledWith('remove', 'n2')
    const b = find('grad-stop-b')!
    pointer(b, 'pointerdown', 200)
    pointer(window, 'pointermove', 120)
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls.filter(([what, , , final]) => what === 'move' && final === true)).toEqual([])
  })

  it('a midpoint drags within its span and steps with the keys', () => {
    const spy = vi.fn()
    render(<Editor spy={spy} />)
    layOut()
    const mid = find('grad-midpoint-0')!
    expect(mid.getAttribute('aria-valuenow')).toBe('50')
    pointer(mid, 'pointerdown', 100)
    pointer(window, 'pointermove', 60)
    pointer(window, 'pointerup', 60)
    expect(spy.mock.calls.filter(([what]) => what === 'midpoint').at(-1)).toEqual(['midpoint', 0, 0.3, true])
    key(mid, 'ArrowLeft')
    expect(spy).toHaveBeenLastCalledWith('midpoint', 0, 0.29, true)
    key(mid, 'Home')
    expect(spy).toHaveBeenLastCalledWith('midpoint', 0, 0.05, true)
  })

  it('names its parts in the locale (zh-CN)', () => {
    render(
      <StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
        <GradientStops stops={START} onMove={() => undefined} onMidpoint={() => undefined} testId="grad" />
      </StringsProvider>,
    )
    expect(find('grad')!.getAttribute('aria-label')).toBe('渐变色标')
    expect(find('grad-stop-a')!.getAttribute('aria-label')).toBe('色标 1')
    expect(find('grad-midpoint-0')!.getAttribute('aria-label')).toBe('中点 1')
  })
})

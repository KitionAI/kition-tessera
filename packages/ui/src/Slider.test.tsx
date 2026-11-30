// @vitest-environment jsdom
import { act, createRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Slider } from './Slider'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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
}

/** Moves a range input to `value` as the platform does. */
function slide(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    set.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

describe('Slider', () => {
  it('is a native range with its name, test id and width, and reports numbers', () => {
    const ref = createRef<HTMLInputElement>()
    const onChange = vi.fn()
    const onCommit = vi.fn()
    render(<Slider ref={ref} label="Opacity" value={40} min={0} max={100} step={5} width={120} onChange={onChange} onCommit={onCommit} testId="opacity" />)
    const input = host.querySelector('input') as HTMLInputElement
    expect(ref.current).toBe(input)
    expect(input.type).toBe('range')
    expect(input.className).toBe('kui-range')
    expect(input.getAttribute('aria-label')).toBe('Opacity')
    expect(input.getAttribute('data-testid')).toBe('opacity')
    expect(input.style.width).toBe('120px')
    expect([input.min, input.max, input.step, input.value]).toEqual(['0', '100', '5', '40'])
    slide(input, '55')
    expect(onChange).toHaveBeenCalledWith(55)
    act(() => input.dispatchEvent(new Event('pointerup', { bubbles: true })))
    act(() => input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true })))
    act(() => input.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight', bubbles: true })))
    expect(onCommit).toHaveBeenCalledTimes(2)
  })

  it('maps a logarithmic track to values: 100% sits between 10% and 1000% halfway', () => {
    const onChange = vi.fn()
    render(<Slider label="Zoom" scale="log" min={0.1} max={10} step={0.01} value={1} onChange={onChange} />)
    const input = host.querySelector('input') as HTMLInputElement
    expect([input.min, input.max]).toEqual(['0', '1000'])
    expect(Number(input.value)).toBe(500)
    expect(input.getAttribute('aria-valuetext')).toBe('1')
    slide(input, '750')
    expect(onChange).toHaveBeenCalledWith(3.16)
    slide(input, '0')
    expect(onChange).toHaveBeenLastCalledWith(0.1)
  })

  it('keeps its own value with defaultValue', () => {
    const onChange = vi.fn()
    render(<Slider label="Size" defaultValue={3} max={10} onChange={onChange} />)
    const input = host.querySelector('input') as HTMLInputElement
    expect(input.value).toBe('3')
    slide(input, '7')
    expect(input.value).toBe('7')
    expect(onChange).toHaveBeenCalledWith(7)
  })
})

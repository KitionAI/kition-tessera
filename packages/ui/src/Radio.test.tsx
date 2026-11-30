// @vitest-environment jsdom
import { act, createRef, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Radio, RadioGroup } from './Radio'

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

const radios = () => [...host.querySelectorAll<HTMLInputElement>('input[type="radio"]')]

describe('RadioGroup', () => {
  it('draws its options as native radios with test ids, one name, and reports the choice', () => {
    const onChange = vi.fn()
    render(
      <RadioGroup
        label="Shift cells"
        value="right"
        onChange={onChange}
        testId="sheet-cells"
        options={[
          { value: 'right', label: 'Shift cells right' },
          { value: 'down', label: 'Shift cells down' },
          { value: 'row', label: 'Entire row', disabled: true },
          { value: 'column', label: 'Entire column', testId: 'whole-column' },
        ]}
      />,
    )
    const group = host.querySelector('[role="radiogroup"]') as HTMLElement
    expect(group.getAttribute('aria-label')).toBe('Shift cells')
    expect(group.getAttribute('data-testid')).toBe('sheet-cells')
    expect(group.getAttribute('data-orientation')).toBe('vertical')
    const [right, down, row, column] = radios()
    expect(radios().map((radio) => radio.getAttribute('data-testid'))).toEqual(['sheet-cells-right', 'sheet-cells-down', 'sheet-cells-row', 'whole-column'])
    expect(new Set(radios().map((radio) => radio.name)).size).toBe(1)
    expect(right.checked).toBe(true)
    expect(row.disabled).toBe(true)
    act(() => down.click())
    expect(onChange).toHaveBeenCalledWith('down')
    // Held by the screen: the choice waits for the new value.
    expect(right.checked).toBe(true)
    expect(column.parentElement?.textContent).toBe('Entire column')
  })

  it('keeps its own value with defaultValue, and focuses the chosen radio with autoFocus', () => {
    render(<RadioGroup label="Join" orientation="horizontal" defaultValue="or" autoFocus testId="join" options={[{ value: 'and', label: 'And' }, { value: 'or', label: 'Or' }]} />)
    const [and, or] = radios()
    expect(or.checked).toBe(true)
    expect(document.activeElement).toBe(or)
    act(() => and.click())
    expect(and.checked).toBe(true)
    expect(or.checked).toBe(false)
    expect(host.querySelector('[role="radiogroup"]')?.getAttribute('data-orientation')).toBe('horizontal')
  })

  it('takes Radio children with a field after a choice', () => {
    function Link() {
      const [target, setTarget] = useState<'url' | 'slide'>('url')
      return (
        <RadioGroup label="Link to" value={target} onChange={setTarget} testId="link" size="xs">
          <Radio value="url" label="Web address" />
          <input aria-label="Address" />
          <Radio value="slide" label="Slide" />
        </RadioGroup>
      )
    }
    render(<Link />)
    const [url, slide] = radios()
    expect(url.checked).toBe(true)
    expect(url.getAttribute('data-testid')).toBe('link-url')
    expect(url.parentElement?.getAttribute('data-size')).toBe('xs')
    act(() => slide.click())
    expect(slide.checked).toBe(true)
    expect(url.checked).toBe(false)
  })
})

describe('Radio', () => {
  it('stands alone as a native radio: its props, ref and test id on the input', () => {
    const ref = createRef<HTMLInputElement>()
    const onChange = vi.fn()
    render(
      <>
        <Radio ref={ref} name="mode" value="format" checked onChange={onChange} label="Format only" testId="fat-format" wrapperClassName="row" />
        <Radio name="mode" value="table" checked={false} onChange={onChange} aria-label="Table" testId="fat-table" />
      </>,
    )
    const [format, table] = radios()
    expect(ref.current).toBe(format)
    expect(format.getAttribute('data-testid')).toBe('fat-format')
    expect(format.parentElement?.className).toBe('kui-radio row')
    expect(table.getAttribute('aria-label')).toBe('Table')
    act(() => table.click())
    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0] as { target: HTMLInputElement }).target.value).toBe('table')
  })
})

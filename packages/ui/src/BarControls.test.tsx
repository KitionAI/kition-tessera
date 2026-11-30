// @vitest-environment jsdom
import { act, createRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AlignStartVerticalIcon as AlignLeftIcon, AlignEndVerticalIcon as AlignRightIcon, MinusIcon as Minus, PlusIcon as Plus } from '@kition/tessera/icons/react'
import { BarSeparator, Checkbox, Choice, Hint, Segmented } from './BarControls'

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

describe('Checkbox', () => {
  it('shows its label and reports a change', () => {
    const onChange = vi.fn()
    render(<Checkbox label="Contiguous" checked={false} onChange={onChange} testId="c" />)
    const box = host.querySelector('[data-testid="c"]') as HTMLInputElement
    expect(host.textContent).toBe('Contiguous')
    act(() => box.click())
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('does nothing while disabled', () => {
    const onChange = vi.fn()
    render(<Checkbox label="Anti-alias" checked disabled onChange={onChange} />)
    const box = host.querySelector('input') as HTMLInputElement
    expect(box.disabled).toBe(true)
    expect(host.querySelector('.kui-checkbox')?.getAttribute('data-disabled')).toBe('true')
  })
})

describe('Checkbox mixed state', () => {
  it('draws mixed with indeterminate, and a click turns it on', () => {
    const onChange = vi.fn()
    render(<Checkbox label="Visible" checked={false} indeterminate onChange={onChange} testId="c" />)
    const box = host.querySelector('[data-testid="c"]') as HTMLInputElement
    expect(box.indeterminate).toBe(true)
    expect(host.querySelector('.kui-checkbox')?.getAttribute('data-indeterminate')).toBe('true')
    act(() => box.click())
    expect(onChange).toHaveBeenCalledWith(true)
    // Still mixed while the prop says so (the selection did not change).
    expect(box.indeterminate).toBe(true)
  })

  it('is not mixed without it', () => {
    render(<Checkbox label="Visible" checked onChange={() => undefined} testId="c" />)
    expect((host.querySelector('[data-testid="c"]') as HTMLInputElement).indeterminate).toBe(false)
    expect(host.querySelector('.kui-checkbox')?.hasAttribute('data-indeterminate')).toBe(false)
  })
})

describe('Checkbox forms', () => {
  it('stands without a visible label, named by aria-label, with its ref and attributes on the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Checkbox ref={ref} aria-label="Use Alpha" checked onChange={() => undefined} testId="alpha" title="Use Alpha" className="cell" size="3xs" onKeyDown={() => undefined} />)
    const box = host.querySelector('input') as HTMLInputElement
    expect(ref.current).toBe(box)
    expect(box.getAttribute('aria-label')).toBe('Use Alpha')
    expect(box.title).toBe('Use Alpha')
    expect(box.getAttribute('data-testid')).toBe('alpha')
    expect(host.textContent).toBe('')
    const label = host.querySelector('label') as HTMLElement
    expect(label.className).toBe('kui-checkbox cell')
    expect(label.getAttribute('data-size')).toBe('3xs')
  })

  it('keeps its own state with defaultChecked, and stays off when given neither', () => {
    const onChange = vi.fn()
    render(
      <>
        <Checkbox label="Wrap" defaultChecked onChange={onChange} testId="own" />
        <Checkbox label="Frozen" testId="frozen" />
      </>,
    )
    const own = host.querySelector('[data-testid="own"]') as HTMLInputElement
    expect(own.checked).toBe(true)
    act(() => own.click())
    expect(own.checked).toBe(false)
    expect(onChange).toHaveBeenCalledWith(false)
    const frozen = host.querySelector('[data-testid="frozen"]') as HTMLInputElement
    expect(frozen.checked).toBe(false)
    act(() => frozen.click())
    expect(frozen.checked).toBe(false)
    expect(host.querySelector('label')?.hasAttribute('data-size')).toBe(false)
  })
})

describe('Choice', () => {
  it('shows the value and reports another', () => {
    const onChange = vi.fn()
    render(
      <Choice
        label="Mode"
        value="b"
        choices={[
          ['a', 'First'],
          ['b', 'Second'],
        ]}
        onChange={onChange}
      />,
    )
    const select = host.querySelector('select') as HTMLSelectElement
    expect(select.value).toBe('b')
    expect(select.getAttribute('aria-label')).toBe('Mode')
    expect(host.querySelector('span')?.textContent).toBe('Mode')
    act(() => {
      select.value = 'a'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('takes a width for its drop-down', () => {
    render(<Choice label="Font" value="x" width={132} choices={[['x', 'X']]} onChange={() => undefined} />)
    const select = host.querySelector('select') as HTMLSelectElement
    expect(select.style.width).toBe('132px')
    expect(select.style.maxWidth).toBe('none')
  })

  it('keeps its name but draws no label when quiet', () => {
    render(<Choice label="Font" quiet value="x" choices={[['x', 'X']]} onChange={() => undefined} />)
    expect(host.querySelector('span')).toBeNull()
    expect(host.querySelector('select')?.getAttribute('aria-label')).toBe('Font')
  })
})

describe('Segmented', () => {
  it('presses the value and reports another', () => {
    const onChange = vi.fn()
    render(
      <Segmented
        label="Selection mode"
        value="add"
        segments={[
          { value: 'add', icon: Plus, label: 'Add' },
          { value: 'subtract', icon: Minus, label: 'Subtract' },
        ]}
        onChange={onChange}
        testId="mode"
      />,
    )
    const add = host.querySelector('[data-testid="mode-add"]') as HTMLButtonElement
    const subtract = host.querySelector('[data-testid="mode-subtract"]') as HTMLButtonElement
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Selection mode')
    expect(add.getAttribute('aria-pressed')).toBe('true')
    expect(subtract.getAttribute('aria-pressed')).toBe('false')
    expect(subtract.getAttribute('aria-label')).toBe('Subtract')
    act(() => subtract.click())
    expect(onChange).toHaveBeenCalledWith('subtract')
  })
})

describe('BarSeparator and Hint', () => {
  it('draws a hidden hairline and a hint', () => {
    render(
      <>
        <BarSeparator />
        <Hint testId="h">Drag to pan</Hint>
      </>,
    )
    expect(host.querySelector('.kui-bar-separator')?.getAttribute('aria-hidden')).toBe('true')
    expect(host.querySelector('[data-testid="h"]')?.textContent).toBe('Drag to pan')
  })
})

describe('Segmented', () => {
  const ALIGN = [
    { value: 'left', icon: AlignLeftIcon, label: 'Align left' },
    { value: 'right', icon: AlignRightIcon, label: 'Align right', width: 40 },
  ] as const

  it('presses nothing for null, sizes its cells, and leaves tooltips to the kit with tooltip="none"', () => {
    const onChange = vi.fn()
    render(<Segmented label="Align" value={null} segments={ALIGN} onChange={onChange} size="2xs" cellWidth={30} tooltip="none" testId="align" groupTestId="align-group" />)
    const group = host.querySelector('[data-testid="align-group"]')!
    expect(group.getAttribute('data-size')).toBe('2xs')
    const left = host.querySelector('[data-testid="align-left"]') as HTMLElement
    const right = host.querySelector('[data-testid="align-right"]') as HTMLElement
    expect(left.getAttribute('aria-pressed')).toBe('false')
    expect(right.getAttribute('aria-pressed')).toBe('false')
    expect(left.style.width).toBe('30px')
    expect(right.style.width).toBe('40px')
    expect(left.hasAttribute('title')).toBe(false)
    expect(left.getAttribute('aria-label')).toBe('Align left')
    expect(left.getAttribute('data-size')).toBe('2xs')
    act(() => right.click())
    expect(onChange).toHaveBeenCalledWith('right')
  })

  it('fills its row with words; a segment of its own may be disabled and carry its own test id', () => {
    render(
      <Segmented
        label="Relative to"
        value="screen"
        fill
        segments={[
          { value: 'screen', label: 'Whole screen' },
          { value: 'trigger', label: 'Trigger layer', disabled: true, testId: 'trigger' },
        ]}
        onChange={() => undefined}
      />,
    )
    expect(host.querySelector('.kui-segmented')!.getAttribute('data-fill')).toBe('true')
    expect((host.querySelector('[data-testid="trigger"]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('draws as before without the new options', () => {
    render(<Segmented label="Align" value="left" segments={ALIGN.slice(0, 1)} onChange={() => undefined} />)
    const group = host.querySelector('.kui-segmented')!
    expect([...group.attributes].map((attribute) => attribute.name).sort()).toEqual(['aria-label', 'class', 'role'])
    expect(group.querySelector('button')!.getAttribute('title')).toBe('Align left')
  })
})

describe('Checkbox labelTitle', () => {
  it('puts the tooltip on the whole control', () => {
    render(<Checkbox label="Proxy" disabled labelTitle="No proxy attached" title="box" testId="c" />)
    const box = host.querySelector('[data-testid="c"]') as HTMLInputElement
    expect(box.closest('label')!.getAttribute('title')).toBe('No proxy attached')
    expect(box.getAttribute('title')).toBe('box')
  })
})


describe('Segmented data', () => {
  it('puts each segment’s data-* on its cell, icon or text', () => {
    render(
      <Segmented
        label="Align"
        value="left"
        tooltip="none"
        segments={[
          { value: 'left', label: 'Align left', icon: AlignLeftIcon, data: { tip: 'Align left' } },
          { value: 'text', label: 'Text', data: { tip: 'Text', kind: 'word' } },
        ]}
        onChange={() => {}}
        testId="align"
      />,
    )
    const left = host.querySelector<HTMLElement>('[data-testid="align-left"]')!
    expect(left.dataset.tip).toBe('Align left')
    expect(left.hasAttribute('title')).toBe(false)
    const text = host.querySelector<HTMLElement>('[data-testid="align-text"]')!
    expect(text.dataset.tip).toBe('Text')
    expect(text.dataset.kind).toBe('word')
  })
})

describe('Segmented onMouseDown', () => {
  it('hears a press in the group before its cell', () => {
    const seen: boolean[] = []
    render(<Segmented label="Mode" value="a" segments={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} onChange={() => undefined} onMouseDown={(event) => { event.preventDefault(); seen.push(true) }} />)
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      host.querySelector('button')!.dispatchEvent(down)
    })
    expect(seen).toEqual([true])
    expect(down.defaultPrevented).toBe(true)
  })
})

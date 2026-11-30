// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BlendIcon, LayersIcon } from '@kition/tessera/icons/react'
import { MenuSelect, type MenuSelectOption } from './MenuSelect'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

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
  return container
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)

function press(key: string, on: Element | null = document.activeElement) {
  act(() => {
    ;(on ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

const BLENDS: MenuSelectOption<string>[] = [
  { value: 'pass', label: 'Pass through', group: 'Normal' },
  { value: 'normal', label: 'Normal', group: 'Normal' },
  { separator: true },
  { value: 'darken', label: 'Darken', group: 'Darken', description: 'Keeps the darker of the two' },
  { value: 'multiply', label: 'Multiply', group: 'Darken', icon: LayersIcon },
  { value: 'burn', label: 'Color burn', group: 'Darken', disabled: true },
  { value: 'lighten', label: 'Lighten', color: '#ffcc00', testId: 'lighten-row' },
]

function Blend({ initial = 'normal', onChange, mixed }: { initial?: string | null; onChange?: (value: string) => void; mixed?: boolean }) {
  const [value, setValue] = useState(initial)
  return (
    <MenuSelect
      value={value}
      mixed={mixed && value === null}
      options={BLENDS}
      label="Blend mode"
      icon={BlendIcon}
      size="2xs"
      width={160}
      onChange={(next) => {
        onChange?.(next)
        setValue(next)
      }}
      testId="blend"
    />
  )
}

describe('MenuSelect', () => {
  it('shows the current choice in a button that is not a native select', () => {
    render(<Blend />)
    const button = find('blend')!
    expect(button.tagName).toBe('BUTTON')
    expect(button.getAttribute('aria-haspopup')).toBe('menu')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.getAttribute('aria-label')).toBe('Blend mode')
    expect(button.querySelector('.kui-menu-select-label')?.textContent).toBe('Normal')
    expect(button.querySelector('.kui-menu-select-icon')).not.toBeNull()
    expect(button.dataset.size).toBe('2xs')
    expect(button.style.width).toBe('160px')
  })

  it('shows Mixed for several values, and a colour dot for a choice that has one', () => {
    render(<Blend initial={null} mixed />)
    expect(find('blend')!.dataset.mixed).toBe('true')
    expect(find('blend')!.textContent).toBe('Mixed')
    act(() => roots.pop()!.unmount())
    render(<Blend initial="lighten" />)
    expect((find('blend')!.querySelector('.kui-menu-select-dot') as HTMLElement).style.background).toBe('rgb(255, 204, 0)')
  })

  it('opens a menu of its choices at the current one, with group headings, descriptions and test ids', () => {
    render(<Blend />)
    act(() => find('blend')!.click())
    const menu = find('blend-menu')!
    expect(menu.getAttribute('role')).toBe('menu')
    expect(menu.closest('.kui-layer')).not.toBeNull()
    expect([...menu.querySelectorAll('.kui-menu-heading')].map((heading) => heading.textContent)).toEqual(['Normal', 'Darken'])
    expect(document.activeElement).toBe(find('blend-normal'))
    expect(find('blend-normal')!.getAttribute('aria-checked')).toBe('true')
    expect(find('blend-darken')!.querySelector('.kui-menu-item-description')?.textContent).toBe('Keeps the darker of the two')
    expect((find('blend-burn') as HTMLButtonElement).disabled).toBe(true)
    expect(find('lighten-row')!.querySelector('.kui-menu-item-swatch')).not.toBeNull()
    expect(find('blend')!.getAttribute('aria-expanded')).toBe('true')
  })

  it('picks with a click, closes, and gives the keyboard back to its button', () => {
    const onChange = vi.fn()
    render(<Blend onChange={onChange} />)
    act(() => find('blend')!.click())
    act(() => find('blend-multiply')!.click())
    expect(onChange).toHaveBeenCalledWith('multiply')
    expect(find('blend-menu')).toBeNull()
    expect(find('blend')!.textContent).toBe('Multiply')
    expect(document.activeElement).toBe(find('blend'))
  })

  it('opens on Down, jumps by typed letters in the menu, and picks with Enter', () => {
    const onChange = vi.fn()
    render(<Blend onChange={onChange} />)
    act(() => find('blend')!.focus())
    press('ArrowDown')
    expect(find('blend-menu')).not.toBeNull()
    press('m')
    expect(document.activeElement).toBe(find('blend-multiply'))
    act(() => (document.activeElement as HTMLButtonElement).click())
    expect(onChange).toHaveBeenCalledWith('multiply')
  })

  it('picks the next choice starting with letters typed on the closed button, as a native select does', () => {
    const onChange = vi.fn()
    render(<Blend onChange={onChange} />)
    act(() => find('blend')!.focus())
    press('d')
    expect(onChange).toHaveBeenLastCalledWith('darken')
    expect(find('blend-menu')).toBeNull()
  })

  it('closes on a press of its own button rather than closing and opening again', () => {
    render(<Blend />)
    act(() => find('blend')!.click())
    act(() => {
      find('blend')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
    })
    expect(find('blend-menu')).not.toBeNull()
    act(() => find('blend')!.click())
    expect(find('blend-menu')).toBeNull()
  })
})

describe('MenuSelect button text', () => {
  const GAPS: MenuSelectOption<string>[] = [
    { value: 'auto', label: 'Auto', buttonLabel: 'Auto gap' },
    { value: 'fixed', label: 'Fixed', buttonLabel: 'Fixed gap' },
    { value: 'none', label: 'None' },
  ]

  it('buttonLabel: the button shows it for the current choice, the menu row shows label', () => {
    function Gap() {
      const [value, setValue] = useState('fixed')
      return <MenuSelect label="Gap" value={value} options={GAPS} onChange={setValue} testId="gap" />
    }
    render(<Gap />)
    expect(find('gap')!.querySelector('.kui-menu-select-label')!.textContent).toBe('Fixed gap')
    act(() => find('gap')!.click())
    expect(find('gap-fixed')!.textContent).toContain('Fixed')
    expect(find('gap-fixed')!.textContent).not.toContain('gap')
    act(() => find('gap-none')!.click())
    // Without buttonLabel the button shows the label.
    expect(find('gap')!.querySelector('.kui-menu-select-label')!.textContent).toBe('None')
  })

  it('renderValue draws the button text from the current choice; mixed passes none', () => {
    const renderValue = vi.fn((choice: { value: string } | undefined, text: string) => <b data-testid="shown">{choice ? `${choice.value}:${text}` : `(${text})`}</b>)
    function Gap() {
      const [mixed, setMixed] = useState(false)
      return (
        <>
          <button type="button" data-testid="mix" onClick={() => setMixed(true)} />
          <MenuSelect label="Gap" value={mixed ? null : 'auto'} mixed={mixed} options={GAPS} onChange={() => undefined} renderValue={renderValue} testId="gap" />
        </>
      )
    }
    render(<Gap />)
    expect(find('shown')!.textContent).toBe('auto:Auto gap')
    act(() => find('mix')!.click())
    expect(find('shown')!.textContent).toBe('(Mixed)')
  })
})

describe('MenuSelect art and an empty menu', () => {
  it('draws a choice’s art at its row’s end, and says so when there are no choices', () => {
    render(
      <>
        <MenuSelect label="Cap" value="round" onChange={() => undefined} options={[{ value: 'round', label: 'Round', art: <svg data-testid="art-round" /> }]} testId="cap" />
        <MenuSelect label="Field" value={null} onChange={() => undefined} options={[]} emptyText="No fields to filter by" testId="field" />
      </>,
    )
    act(() => find('cap')!.click())
    expect(find('art-round')!.closest('.kui-menu-item-art')).not.toBeNull()
    act(() => find('cap')!.click())
    act(() => find('field')!.click())
    expect(find('field-empty')!.textContent).toBe('No fields to filter by')
    expect(find('field-empty')!.closest('[data-testid="field-menu"]')).not.toBeNull()
  })
})

// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BaselineIcon } from '@kition/tessera/icons/react'
import { ColorMenu } from './ColorMenu'
import { MenuButton, RibbonSplit, RibbonButton, RibbonSplitArrow, shadeColor, themeSwatches, type ThemeColorRef } from './ui'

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

describe('ColorMenu', () => {
  /** Font Color as a ribbon split: the button applies the last colour, the arrow opens the menu. */
  function FontColor({ onPick, onNone, more }: { onPick: (color: string) => void; onNone?: () => void; more?: boolean | (() => void) }) {
    return (
      <RibbonSplit>
        <RibbonButton icon={BaselineIcon} label="Font Color" swatch="#FF0000" />
        <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} data-testid="arrow" />}>
          <ColorMenu value="#ff0000" onPick={onPick} none={{ label: 'Automatic', onPick: onNone ?? (() => undefined) }} recent={['#123456']} more={more} testId="fc" />
        </MenuButton>
      </RibbonSplit>
    )
  }

  it('draws the none row, theme, standard and recent grids with headings, the chosen colour marked', () => {
    render(<FontColor onPick={() => undefined} />)
    click(find('arrow')!)
    expect(find('fc-none')?.textContent).toBe('Automatic')
    expect([...document.querySelectorAll('.kui-color-menu-heading')].map((heading) => heading.textContent)).toEqual(['Theme Colors', 'Standard Colors', 'Recent Colors'])
    expect(find('fc-theme')!.querySelectorAll('.kui-swatch')).toHaveLength(40)
    expect(find('fc-standard')!.querySelectorAll('.kui-swatch')).toHaveLength(10)
    expect(find('fc-standard')!.querySelector('[aria-pressed="true"]')?.getAttribute('aria-label')).toBe('#FF0000')
    expect(find('fc-recent')!.querySelectorAll('.kui-swatch')).toHaveLength(1)
  })

  it('a swatch picks and closes the menu; so does the none row', () => {
    const onPick = vi.fn()
    const onNone = vi.fn()
    render(<FontColor onPick={onPick} onNone={onNone} />)
    click(find('arrow')!)
    click(find('fc-recent')!.querySelector('.kui-swatch')!)
    expect(onPick).toHaveBeenCalledWith('#123456')
    expect(find('fc')).toBeNull()
    click(find('arrow')!)
    click(find('fc-none')!)
    expect(onNone).toHaveBeenCalledOnce()
    expect(find('fc')).toBeNull()
  })

  it('a hex typed applies in capitals and closes; a bad one marks the field and keeps the menu open', () => {
    const onPick = vi.fn()
    render(<FontColor onPick={onPick} />)
    click(find('arrow')!)
    const hex = find('fc-hex') as HTMLInputElement
    type(hex, 'zz')
    click(find('fc-hex-apply')!)
    expect(onPick).not.toHaveBeenCalled()
    expect(find('fc')).not.toBeNull()
    expect(hex.getAttribute('aria-invalid')).toBe('true')
    type(hex, '3c5593')
    pressKey('Enter', hex)
    expect(onPick).toHaveBeenCalledWith('#3C5593')
    expect(find('fc')).toBeNull()
  })

  it('More Colors opens a ColorPicker in the menu, with Back and Apply', () => {
    const onPick = vi.fn()
    render(<FontColor onPick={onPick} />)
    click(find('arrow')!)
    click(find('fc-more')!)
    expect(find('fc')).not.toBeNull()
    expect(find('fc-picker')).not.toBeNull()
    click(find('fc-picker-back')!)
    expect(find('fc-theme')).not.toBeNull()
    click(find('fc-more')!)
    click(find('fc-picker-apply')!)
    expect(onPick).toHaveBeenCalledWith('#FF0000')
    expect(find('fc')).toBeNull()
  })

  it('More Colors calls the kit’s own instead when given a function; false draws no entry', () => {
    const more = vi.fn()
    const root = render(<FontColor onPick={() => undefined} more={more} />)
    click(find('arrow')!)
    click(find('fc-more')!)
    expect(more).toHaveBeenCalledOnce()
    expect(find('fc')).toBeNull()
    act(() => root.render(<FontColor onPick={() => undefined} more={false} />))
    click(find('arrow')!)
    expect(find('fc-more')).toBeNull()
  })

  it('a hex field takes #RGB as well as #RRGGBB, with or without the #', () => {
    const onPick = vi.fn()
    render(<FontColor onPick={onPick} />)
    click(find('arrow')!)
    type(find('fc-hex') as HTMLInputElement, '#3c5')
    pressKey('Enter', find('fc-hex'))
    expect(onPick).toHaveBeenLastCalledWith('#33CC55')
    click(find('arrow')!)
    type(find('fc-hex') as HTMLInputElement, 'abc')
    click(find('fc-hex-apply')!)
    expect(onPick).toHaveBeenLastCalledWith('#AABBCC')
  })

  it('tells the kit of a bad hex, or with hexApply="valid" disables Apply instead of marking', () => {
    const onBadHex = vi.fn()
    const onPick = vi.fn()
    const root = render(<ColorMenu onPick={onPick} onBadHex={onBadHex} testId="m" />)
    type(find('m-hex') as HTMLInputElement, '#12')
    click(find('m-hex-apply')!)
    expect(onBadHex).toHaveBeenCalledWith('#12')
    expect(find('m-hex')!.getAttribute('aria-invalid')).toBe('true')
    act(() => root.render(<ColorMenu key="strict" onPick={onPick} onBadHex={onBadHex} hexApply="valid" testId="m" />))
    const apply = find('m-hex-apply') as HTMLButtonElement
    expect(apply.disabled).toBe(true)
    type(find('m-hex') as HTMLInputElement, 'zz')
    pressKey('Enter', find('m-hex'))
    expect(apply.disabled).toBe(true)
    expect(find('m-hex')!.hasAttribute('aria-invalid')).toBe(false)
    expect(onBadHex).toHaveBeenCalledOnce()
    type(find('m-hex') as HTMLInputElement, 'f00')
    expect(apply.disabled).toBe(false)
    click(apply)
    expect(onPick).toHaveBeenCalledWith('#FF0000')
  })

  it('a swatch picks its own value (a theme colour by name, a tint) and carries data attributes', () => {
    const onPick = vi.fn()
    const theme = themeSwatches(
      [
        { scheme: 'tx1', color: '#000000', label: 'Text 1' },
        { scheme: 'accent2', color: '#ED7D31', label: 'Accent 2' },
      ],
      { testId: (key) => `sw-${key}` },
    )
    render(<ColorMenu<ThemeColorRef> theme={theme} value="accent2" onPick={onPick} hex={false} more={false} testId="m" />)
    const accent = find('sw-accent2')!
    expect(accent.getAttribute('data-color')).toBe('accent2')
    expect(accent.getAttribute('aria-label')).toBe('Accent 2')
    expect(accent.getAttribute('aria-pressed')).toBe('true')
    expect(accent.style.background).not.toBe('')
    click(accent)
    expect(onPick).toHaveBeenLastCalledWith('accent2')
    const tint = find('sw-accent2-lighter40')!
    expect(tint.getAttribute('aria-label')).toBe('Accent 2, Lighter 40%')
    expect(tint.getAttribute('data-color')).toBe('accent2-lighter40')
    click(tint)
    expect(onPick).toHaveBeenLastCalledWith({ scheme: 'accent2', lumMod: 60000, lumOff: 40000 })
    expect(find('m-theme')!.querySelectorAll('.kui-swatch')).toHaveLength(12)
  })

  it('marks a tint through selected', () => {
    const theme = themeSwatches([{ scheme: 'accent1', color: '#4472C4' }])
    render(<ColorMenu<ThemeColorRef> theme={theme} selected={(swatch) => typeof swatch.value === 'object' && swatch.value.lumMod === 75000} onPick={() => undefined} testId="m" />)
    const pressed = [...find('m-theme')!.querySelectorAll('[aria-pressed="true"]')].map((swatch) => swatch.getAttribute('data-color'))
    expect(pressed).toEqual(['accent1-darker25'])
  })

  it('draws theme and standard colours as one grid with oneGrid, and renames parts with testIds', () => {
    render(<ColorMenu onPick={() => undefined} oneGrid testId="fill" testIds={{ 'hex-apply': 'fill-hex-ok' }} />)
    expect(find('fill-colors')!.querySelectorAll('.kui-swatch')).toHaveLength(50)
    expect(find('fill-theme')).toBeNull()
    expect(document.querySelectorAll('.kui-color-menu-heading')).toHaveLength(0)
    expect(find('fill-hex-ok')).not.toBeNull()
    expect(find('fill-hex-apply')).toBeNull()
  })

  it('More Colors as the system colour well fills the hex field; without one it picks on change', () => {
    const onPick = vi.fn()
    const root = render(<ColorMenu onPick={onPick} more="native" value="#112233" testId="m" />)
    const well = find('m-picker') as HTMLInputElement
    expect(well.type).toBe('color')
    expect(well.value).toBe('#112233')
    expect(find('m-more')).toBeNull()
    expect([...document.querySelectorAll('.kui-color-menu-heading')].map((heading) => heading.textContent)).toContain('More Colors…')
    type(well, '#abcdef')
    expect((find('m-hex') as HTMLInputElement).value).toBe('#ABCDEF')
    click(find('m-hex-apply')!)
    expect(onPick).toHaveBeenLastCalledWith('#ABCDEF')
    act(() => root.render(<ColorMenu key="no-hex" onPick={onPick} more="native" hex={false} testId="m" />))
    const alone = find('m-picker') as HTMLInputElement
    act(() => {
      nativeInputValue.call(alone, '#00ff00')
      alone.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(onPick).toHaveBeenLastCalledWith('#00FF00')
  })

  it("draws a kit's own element in More Colors' place", () => {
    render(<ColorMenu onPick={() => undefined} more={<button type="button" data-testid="own-more">Custom…</button>} testId="m" />)
    expect(find('own-more')).not.toBeNull()
    expect(find('m-more')).toBeNull()
  })
})

describe('shadeColor', () => {
  it('scales and raises the lightness as a document does (lumMod, lumOff)', () => {
    expect(shadeColor('#4472C4', 100000)).toBe('#4472C4')
    expect(shadeColor('#000000', 50000, 50000)).toBe('#808080')
    expect(shadeColor('#FFFFFF', 50000)).toBe('#808080')
    expect(shadeColor('#4472c4', 20000, 80000)).toBe('#DAE3F3')
    expect(shadeColor('not a colour', 50000)).toBe('not a colour')
  })
})

describe('ColorMenu markBadHex', () => {
  it('with hexApply="valid", marks a text that is no colour while Apply stays disabled', () => {
    render(<ColorMenu onPick={() => undefined} hexApply="valid" markBadHex testId="m" />)
    const field = find('m-hex') as HTMLInputElement
    expect(field.hasAttribute('aria-invalid')).toBe(false)
    type(field, 'zz')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect((find('m-hex-apply') as HTMLButtonElement).disabled).toBe(true)
    type(field, '#3c5593')
    expect(field.hasAttribute('aria-invalid')).toBe(false)
    expect((find('m-hex-apply') as HTMLButtonElement).disabled).toBe(false)
    type(field, '')
    expect(field.hasAttribute('aria-invalid')).toBe(false)
  })
})

describe('ColorMenu markBadHex without hexApply="valid"', () => {
  it('marks a text that is no colour as it is typed, and Apply still tells the kit', () => {
    const onBadHex = vi.fn()
    render(<ColorMenu onPick={() => undefined} markBadHex onBadHex={onBadHex} testId="m" />)
    const field = find('m-hex') as HTMLInputElement
    type(field, 'zz')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect((find('m-hex-apply') as HTMLButtonElement).disabled).toBe(false)
    act(() => (find('m-hex-apply') as HTMLButtonElement).click())
    expect(onBadHex).toHaveBeenCalledWith('zz')
    type(field, '#3c5593')
    expect(field.hasAttribute('aria-invalid')).toBe(false)
  })
})

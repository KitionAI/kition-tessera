// @vitest-environment jsdom
import { act, createRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BaselineIcon, MinusIcon, PlusIcon, XIcon } from '@kition/tessera/icons/react'
import { Button, ColorGrid, FileButton, IconButton, iconButtonIconSize, MenuButton, MenuItem, PaintPair, RibbonButton, RibbonGroupPanel, RibbonPresentationContext, RibbonSplit, RibbonSplitArrow, SwatchButton, TableSizePicker, ZoomControl, controlIconSize, zoomStepTens } from './ui'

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

describe('IconButton sizes', () => {
  it('keeps its 28px box and 16px icon by default, and takes a size and an icon size', () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <>
        <IconButton icon={XIcon} label="Close" />
        <IconButton ref={ref} icon={XIcon} label="Menu" size="3xs" />
        <IconButton icon={XIcon} label="Tab menu" size="3xs" iconSize={10} />
        <IconButton icon={XIcon} label="Large" size="lg" />
      </>,
    )
    const [plain, tiny, tab, large] = host.querySelectorAll('button')
    expect(ref.current).toBe(tiny)
    expect(plain.hasAttribute('data-size')).toBe(false)
    expect(plain.querySelector('svg')?.getAttribute('width')).toBe('16')
    expect(tiny.getAttribute('data-size')).toBe('3xs')
    expect(tiny.querySelector('svg')?.getAttribute('width')).toBe('12')
    expect(tab.querySelector('svg')?.getAttribute('width')).toBe('10')
    expect(large.querySelector('svg')?.getAttribute('width')).toBe('20')
    expect([undefined, 'xs', '2xs', 'sm', 'md'].map((size) => controlIconSize(size as never))).toEqual([16, 16, 16, 16, 18])
  })
})

describe('RibbonButton iconSize', () => {
  it('draws the icon at the size given', () => {
    render(<RibbonButton icon={XIcon} label="Clear" size="icon" iconSize={12} />)
    expect(host.querySelector('svg')?.getAttribute('width')).toBe('12')
  })
})

describe('RibbonSplit', () => {
  it('lays a small split in a row and a large one in a column, the arrow naming what it opens', () => {
    const onArrow = vi.fn()
    render(
      <>
        <RibbonSplit testId="color">
          <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch="#FF0000" />
          <RibbonSplitArrow label="Font Color: more colours" open onClick={onArrow} data-testid="color-arrow" />
        </RibbonSplit>
        <RibbonSplit size="large" testId="focus">
          <RibbonButton icon={BaselineIcon} label="Focus" size="large" />
          <RibbonSplitArrow label="Focus colours" />
        </RibbonSplit>
      </>,
    )
    const [small, large] = host.querySelectorAll('.kui-ribbon-split')
    expect(small.getAttribute('data-size')).toBe('small')
    expect(large.getAttribute('data-size')).toBe('large')
    const arrow = host.querySelector('[data-testid="color-arrow"]') as HTMLButtonElement
    expect(arrow.className).toBe('kui-ribbon-split-arrow')
    expect(arrow.getAttribute('aria-label')).toBe('Font Color: more colours')
    expect(arrow.title).toBe('Font Color: more colours')
    expect(arrow.getAttribute('aria-haspopup')).toBe('menu')
    expect(arrow.getAttribute('aria-expanded')).toBe('true')
    expect(arrow.getAttribute('data-open')).toBe('true')
    expect(large.querySelector('.kui-ribbon-split-arrow')?.hasAttribute('aria-expanded')).toBe(false)
    act(() => arrow.click())
    expect(onArrow).toHaveBeenCalledTimes(1)
  })

  it('in Single line draws only a primary split, small', () => {
    render(
      <RibbonPresentationContext.Provider value="primary">
        <RibbonSplit size="large" primary>
          <RibbonButton icon={BaselineIcon} label="Focus" size="large" primary />
          <RibbonSplitArrow label="Focus colours" primary />
        </RibbonSplit>
        <RibbonSplit>
          <RibbonButton icon={BaselineIcon} label="Other" primary />
        </RibbonSplit>
        <RibbonSplitArrow label="Hidden" />
      </RibbonPresentationContext.Provider>,
    )
    const splits = host.querySelectorAll('.kui-ribbon-split')
    expect(splits).toHaveLength(1)
    expect(splits[0].getAttribute('data-size')).toBe('small')
    expect(splits[0].getAttribute('data-primary')).toBe('true')
    expect(host.querySelectorAll('.kui-ribbon-split-arrow')).toHaveLength(1)
  })
})

describe('ZoomControl', () => {
  const labels = { out: 'Zoom out', in: 'Zoom in', fit: 'Fit' }

  it('keeps its defaults: ×1.25 steps, Minus and Plus icons, the value as text, Fit', () => {
    const onZoom = vi.fn()
    render(<ZoomControl zoom={1} onZoom={onZoom} onFit={() => undefined} labels={labels} />)
    const [out, zoomIn, fit] = host.querySelectorAll('button')
    // Tessera icons, never the text glyphs − and +.
    expect(out.textContent).toBe('')
    expect(out.querySelector('svg.tessera-icon-minus')).not.toBeNull()
    expect(zoomIn.querySelector('svg.tessera-icon-plus')).not.toBeNull()
    expect(out.getAttribute('aria-label')).toBe('Zoom out')
    act(() => out.click())
    expect(onZoom).toHaveBeenLastCalledWith(0.8)
    expect(host.querySelector('[data-testid="kit-zoom"]')?.textContent).toBe('100%')
    expect(fit.textContent).toBe('Fit')
    expect(host.querySelector('input')?.getAttribute('aria-label')).toBe('Fit')
    expect(host.querySelector('[data-testid]:not([data-testid="kit-zoom"])')).toBeNull()
  })

  it('steps to the next 10%, hides Fit, draws icons, test ids per part, and its own value', () => {
    const onZoom = vi.fn()
    const onSlideEnd = vi.fn()
    render(
      <ZoomControl
        zoom={1.29}
        onZoom={onZoom}
        min={0.1}
        max={4}
        step="tens"
        icons={{ out: MinusIcon, in: PlusIcon }}
        labels={{ out: 'Zoom out', in: 'Zoom in', slider: 'Zoom' }}
        renderValue={(text) => <button data-testid="kit-zoom">{text}</button>}
        onSlideEnd={onSlideEnd}
        testId="sheet-zoom"
      />,
    )
    const part = (name: string) => host.querySelector(`[data-testid="sheet-zoom-${name}"]`) as HTMLElement
    expect(host.querySelector('[data-testid="sheet-zoom"]')?.className).toBe('kui-zoom')
    expect(part('fit')).toBeNull()
    expect(part('out').querySelector('svg')).not.toBeNull()
    act(() => part('in').click())
    expect(onZoom).toHaveBeenLastCalledWith(1.3)
    act(() => part('out').click())
    expect(onZoom).toHaveBeenLastCalledWith(1.2)
    expect(part('slider').getAttribute('aria-label')).toBe('Zoom')
    act(() => part('slider').dispatchEvent(new Event('pointerup', { bubbles: true })))
    expect(onSlideEnd).toHaveBeenCalledTimes(1)
    expect(host.querySelector('button[data-testid="kit-zoom"]')?.textContent).toBe('129%')
  })

  it('keeps tens within min and max, and takes a step function', () => {
    const onZoom = vi.fn()
    render(<ZoomControl zoom={4} onZoom={onZoom} max={4} step="tens" labels={labels} testId="z" />)
    act(() => (host.querySelector('[data-testid="z-in"]') as HTMLButtonElement).click())
    expect(onZoom).toHaveBeenLastCalledWith(4)
    render(<ZoomControl zoom={1} onZoom={onZoom} step={(zoom, direction) => zoom + direction * 0.15} labels={labels} testId="f" />)
    act(() => (host.querySelector('[data-testid="f-in"]') as HTMLButtonElement).click())
    expect(onZoom).toHaveBeenLastCalledWith(1.15)
    expect([zoomStepTens(1.29, 1), zoomStepTens(1.3, 1), zoomStepTens(1.3, -1), zoomStepTens(0.7, -1)]).toEqual([1.3, 1.4, 1.2, 0.6])
  })
})

describe('ColorGrid', () => {
  it('keeps plain swatches as they were', () => {
    render(<ColorGrid colors={['#FF0000']} onPick={() => undefined} testId="g" />)
    const swatch = host.querySelector('.kui-swatch') as HTMLButtonElement
    expect(swatch.title).toBe('#FF0000')
    expect(swatch.hasAttribute('aria-pressed')).toBe(false)
    expect(swatch.hasAttribute('data-testid')).toBe(false)
  })

  it('marks the colour chosen now, names swatches, and gives them test ids', () => {
    const onPick = vi.fn()
    render(<ColorGrid colors={[{ color: '#C00000', label: 'Dark Red', testId: 'grid-0' }, '#ff0000']} selected="#FF0000" onPick={onPick} />)
    const [dark, red] = host.querySelectorAll<HTMLButtonElement>('.kui-swatch')
    expect(dark.getAttribute('aria-label')).toBe('Dark Red')
    expect(dark.title).toBe('Dark Red')
    expect(dark.getAttribute('data-testid')).toBe('grid-0')
    expect(dark.getAttribute('aria-pressed')).toBe('false')
    expect(red.getAttribute('aria-pressed')).toBe('true')
    act(() => dark.click())
    // The value first; the click event after it.
    expect(onPick.mock.calls[0][0]).toBe('#C00000')
  })
})

describe('SwatchButton', () => {
  it('is a colour sample button, alone or with a label, its ref and props on the button', () => {
    const ref = createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    render(
      <>
        <SwatchButton ref={ref} color="#3c5593" aria-label="Base Color" onClick={onClick} data-testid="base" />
        <SwatchButton color="#ff8800" label={<code>#FF8800</code>} size="2xs" className="row" />
        <SwatchButton color={null} label="No Fill" />
      </>,
    )
    const [alone, labelled, none] = host.querySelectorAll('button')
    expect(ref.current).toBe(alone)
    expect(alone.className).toBe('kui-swatch-button')
    expect(alone.getAttribute('data-size')).toBe('xs')
    expect(alone.hasAttribute('data-label')).toBe(false)
    expect((alone.querySelector('.kui-swatch-button-sample') as HTMLElement).style.background).toBe('rgb(60, 85, 147)')
    act(() => alone.click())
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(labelled.className).toBe('kui-swatch-button row')
    expect(labelled.getAttribute('data-size')).toBe('2xs')
    expect(labelled.querySelector('.kui-swatch-button-label')?.textContent).toBe('#FF8800')
    expect(none.getAttribute('data-empty')).toBe('true')
    expect((none.querySelector('.kui-swatch-button-sample') as HTMLElement).getAttribute('style')).toBeNull()
  })
})

describe('IconButton below the scale and without the native tooltip', () => {
  it('draws 16 and 14px boxes with 12 and 10px icons, and leaves the tooltip to the kit with tooltip="none"', () => {
    render(
      <>
        <IconButton icon={PlusIcon} label="Show" size="4xs" data-testid="a" />
        <IconButton icon={PlusIcon} label="Lock" size="5xs" tooltip="none" data-tip="Lock layer" data-testid="b" />
        <IconButton icon={PlusIcon} label="Plain" data-testid="c" />
      </>,
    )
    const [a, b, c] = ['a', 'b', 'c'].map((id) => host.querySelector(`[data-testid="${id}"]`)!)
    expect(a.getAttribute('data-size')).toBe('4xs')
    expect(a.querySelector('svg')!.getAttribute('width')).toBe('12')
    expect(b.querySelector('svg')!.getAttribute('width')).toBe('10')
    expect(b.hasAttribute('title')).toBe(false)
    expect(b.getAttribute('aria-label')).toBe('Lock')
    expect(b.getAttribute('data-tip')).toBe('Lock layer')
    expect(c.getAttribute('title')).toBe('Plain')
    expect([iconButtonIconSize('4xs'), iconButtonIconSize('5xs'), iconButtonIconSize('3xs'), iconButtonIconSize(undefined)]).toEqual([12, 10, 12, 16])
  })
})

describe('Button link', () => {
  it('is a button drawn as a link', () => {
    render(<Button variant="link" data-testid="more">Learn more</Button>)
    const button = host.querySelector('[data-testid="more"]')!
    expect(button.tagName).toBe('BUTTON')
    expect(button.getAttribute('data-variant')).toBe('link')
  })
})

describe('SwatchButton on and off', () => {
  it('fills the sample while pressed, draws its outline only while not, and takes the 16px box', () => {
    render(
      <>
        <SwatchButton color="#e03131" pressed aria-label="Red markers" size="4xs" data-testid="on" />
        <SwatchButton color="#e03131" pressed={false} aria-label="Red markers" size="4xs" data-testid="off" />
      </>,
    )
    const on = host.querySelector('[data-testid="on"]')!
    const off = host.querySelector('[data-testid="off"]')!
    expect(on.getAttribute('aria-pressed')).toBe('true')
    expect(on.getAttribute('data-size')).toBe('4xs')
    expect((on.querySelector('.kui-swatch-button-sample') as HTMLElement).style.background).not.toBe('')
    expect(off.getAttribute('aria-pressed')).toBe('false')
    expect(off.getAttribute('data-off')).toBe('true')
    const sample = off.querySelector('.kui-swatch-button-sample') as HTMLElement
    expect(sample.style.background).toBe('')
    expect(sample.style.borderColor).not.toBe('')
  })
})

describe('TableSizePicker keys', () => {
  it('moves between cells with the arrows, lights the cells up to the focused one, names menu items and carries data-cell', () => {
    const onPick = vi.fn()
    render(<TableSizePicker rows={3} columns={4} keys cellRole="menuitem" testId="slides-table" onPick={onPick} label={(r, c) => `${c} × ${r}`} />)
    const cell = (r: number, c: number) => host.querySelector<HTMLElement>(`[data-testid="slides-table-${r}x${c}"]`)!
    expect(cell(1, 1).getAttribute('role')).toBe('menuitem')
    expect(cell(2, 3).getAttribute('data-cell')).toBe('2x3')
    act(() => cell(1, 1).focus())
    const key = (name: string) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
      act(() => {
        document.activeElement!.dispatchEvent(event)
      })
      return event
    }
    expect(key('ArrowRight').defaultPrevented).toBe(true)
    key('ArrowDown')
    expect(document.activeElement).toBe(cell(2, 2))
    expect(cell(2, 2).getAttribute('data-on')).toBe('true')
    expect(cell(1, 2).getAttribute('data-on')).toBe('true')
    expect(cell(2, 3).getAttribute('data-on')).toBe('false')
    expect(host.querySelector('.kui-table-picker-label')!.textContent).toBe('2 × 2')
    key('ArrowLeft')
    key('ArrowLeft')
    expect(document.activeElement).toBe(cell(2, 1))
    act(() => (document.activeElement as HTMLElement).click())
    expect(onPick).toHaveBeenCalledWith(2, 1)
  })

  it('keeps its default test ids and button cells', () => {
    render(<TableSizePicker rows={1} columns={1} onPick={() => undefined} label={() => 'x'} />)
    const only = host.querySelector('[data-testid="kui-table-1x1"]')!
    expect(only.hasAttribute('role')).toBe(false)
  })
})

describe('RibbonButton dropdown', () => {
  it('draws a chevron beside a large button’s icon, and after a small button’s label', () => {
    render(
      <>
        <RibbonButton icon={PlusIcon} label="More" size="large" dropdown aria-haspopup="dialog" data-testid="large" />
        <RibbonButton icon={PlusIcon} label="Styles" dropdown data-testid="small" />
        <RibbonButton icon={PlusIcon} label="Plain" data-testid="plain" />
      </>,
    )
    const large = host.querySelector('[data-testid="large"]')!
    const chevron = large.querySelector('.kui-ribbon-button-chevron')!
    expect(chevron.parentElement!.parentElement).toBe(large)
    expect(chevron.previousElementSibling!.querySelector('svg')).not.toBeNull()
    expect(large.getAttribute('data-dropdown')).toBe('true')
    expect(large.getAttribute('aria-haspopup')).toBe('dialog')
    const small = host.querySelector('[data-testid="small"]')!
    expect(small.lastElementChild!.classList.contains('kui-ribbon-button-chevron')).toBe(true)
    expect(small.lastElementChild!.previousElementSibling!.textContent).toBe('Styles')
    const plain = host.querySelector('[data-testid="plain"]')!
    expect(plain.querySelector('.kui-ribbon-button-chevron')).toBeNull()
    expect(plain.hasAttribute('data-dropdown')).toBe(false)
  })
})


describe('small parts', () => {
  it('IconButton takes a variant as Button does; none draws as before', () => {
    render(
      <>
        <IconButton icon={PlusIcon} label="Add" variant="secondary" data-testid="secondary" />
        <IconButton icon={PlusIcon} label="Add" variant="subtle" data-testid="subtle" />
        <IconButton icon={PlusIcon} label="Add" variant="ghost" data-testid="ghost" />
        <IconButton icon={PlusIcon} label="Add" data-testid="plain" />
      </>,
    )
    const of = (id: string) => host.querySelector<HTMLElement>(`[data-testid="${id}"]`)!
    expect(of('secondary').dataset.variant).toBe('secondary')
    expect(of('subtle').dataset.variant).toBe('subtle')
    expect(of('ghost').hasAttribute('data-variant')).toBe(false)
    expect(of('plain').hasAttribute('data-variant')).toBe(false)
  })

  it('ColorGrid takes its columns and swatch size', () => {
    render(<ColorGrid colors={['#ff0000', '#00ff00', '#0000ff']} columns={3} swatchSize={24} onPick={() => {}} testId="grid" />)
    const grid = host.querySelector<HTMLElement>('[data-testid="grid"]')!
    expect(grid.style.gridTemplateColumns).toBe('repeat(3, 24px)')
    const swatch = grid.querySelector<HTMLElement>('.kui-swatch')!
    expect(swatch.style.width).toBe('24px')
    expect(swatch.style.height).toBe('24px')
  })

  it('TableSizePicker names its size label, marks lit cells with data-lit, and takes a cell size', () => {
    render(<TableSizePicker rows={4} columns={5} cellMark="lit" cellSize={18} labelTestId="size" labelClassName="menu-heading" label={(r, c) => (r ? `${r} × ${c} Table` : 'Table')} onPick={() => {}} testId="grid" />)
    const size = host.querySelector<HTMLElement>('[data-testid="size"]')!
    expect(size.className).toBe('kui-table-picker-label menu-heading')
    expect(size.textContent).toBe('Table')
    const cell = host.querySelector<HTMLElement>('[data-cell="3x4"]')!
    expect(cell.style.width).toBe('18px')
    // React hears a pointer coming onto a cell from its pointerover (jsdom has no PointerEvent).
    act(() => {
      cell.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }))
    })
    expect(size.textContent).toBe('3 × 4 Table')
    expect(host.querySelectorAll('[data-lit]')).toHaveLength(12)
    expect(host.querySelector('[data-on]')).toBeNull()
  })

  it('FileButton opens a hidden file input and hands over the files chosen', () => {
    const onFiles = vi.fn()
    render(
      <FileButton accept=".csv,.xlsx" multiple onFiles={onFiles} inputTestId="import-input" data-testid="import">
        Import
      </FileButton>,
    )
    const input = host.querySelector<HTMLInputElement>('[data-testid="import-input"]')!
    expect(input.type).toBe('file')
    expect(input.hidden).toBe(true)
    expect(input.accept).toBe('.csv,.xlsx')
    expect(input.multiple).toBe(true)
    const click = vi.spyOn(input, 'click')
    act(() => host.querySelector<HTMLElement>('[data-testid="import"]')!.click())
    expect(click).toHaveBeenCalledOnce()
    const file = new File(['a,b'], 'table.csv', { type: 'text/csv' })
    Object.defineProperty(input, 'files', { configurable: true, value: [file] })
    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(onFiles).toHaveBeenCalledWith([file])
  })
})

describe('SwatchButton paints and ColorGrid picks', () => {
  it('marks a translucent colour, a paint, a mixed paint and a ring; draws a mark in the sample', () => {
    render(
      <>
        <SwatchButton color="#ff0000" alpha={0.5} alphaSample="split" aria-label="Fill" data-testid="alpha" />
        <SwatchButton color={null} paint="linear-gradient(90deg, #ff0000, #0000ff)" aria-label="Gradient" data-testid="ramp" />
        <SwatchButton color={null} mark={<svg data-testid="image-mark" />} paint="url(tile.png)" aria-label="Image" data-testid="image" />
        <SwatchButton color={null} mixed aria-label="Mixed" data-testid="mixed" />
        <SwatchButton color="#000000" ring aria-label="Stroke" data-testid="ring" />
        <SwatchButton color="#00ff00" alpha={1} aria-label="Opaque" data-testid="opaque" />
      </>,
    )
    const button = (id: string) => host.querySelector<HTMLElement>(`[data-testid="${id}"]`)!
    expect(button('alpha').hasAttribute('data-alpha')).toBe(true)
    expect(button('ramp').hasAttribute('data-paint')).toBe(true)
    expect(button('ramp').hasAttribute('data-empty')).toBe(false)
    expect(button('image').querySelector('.kui-swatch-button-mark [data-testid="image-mark"]')).not.toBeNull()
    expect(button('mixed').hasAttribute('data-mixed')).toBe(true)
    expect(button('mixed').querySelector('.kui-swatch-button-mark')!.textContent).toBe('?')
    expect(button('mixed').hasAttribute('data-empty')).toBe(false)
    expect(button('ring').hasAttribute('data-ring')).toBe(true)
    // Opaque: no checkerboard, the colour as before.
    expect(button('opaque').hasAttribute('data-alpha')).toBe(false)
    expect(button('opaque').querySelector<HTMLElement>('.kui-swatch-button-sample')!.style.background).toBe('rgb(0, 255, 0)')
  })

  it('ColorGrid gives the click event (Shift, Cmd for a multiple pick) and a double-click hook', () => {
    const onPick = vi.fn()
    const onActivate = vi.fn()
    render(<ColorGrid colors={[{ color: '#FF0000', testId: 'red', value: 'Red' }]} onPick={(value, event) => onPick(value, event.shiftKey)} onActivate={(value) => onActivate(value)} />)
    const red = host.querySelector<HTMLElement>('[data-testid="red"]')!
    act(() => {
      red.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }))
    })
    expect(onPick).toHaveBeenCalledWith('Red', true)
    act(() => {
      red.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onActivate).toHaveBeenCalledWith('Red')
  })
})

describe('panel parts, zoom rows, segments and files for office editors', () => {
  it('Panel takes content above its header and header attributes', async () => {
    const { Panel } = await import('./ui')
    render(
      <Panel title="Pages" top={<div data-testid="panel-tabs" />} headerProps={{ 'data-testid': 'pdf-panel-header', className: 'pdf-head' }} testId="panel">
        <p>Body</p>
      </Panel>,
    )
    const panel = host.querySelector('[data-testid="panel"]')!
    expect(panel.firstElementChild!.getAttribute('data-testid')).toBe('panel-tabs')
    const header = host.querySelector('[data-testid="pdf-panel-header"]')!
    expect(header.className).toBe('kui-panel-header pdf-head')
    expect(panel.children[1]).toBe(header)
  })

  it('PanelSection: a header with title, content and actions; an empty one adds on a press anywhere but its buttons', async () => {
    const { PanelSection } = await import('./ui')
    const onAdd = vi.fn()
    const onMenu = vi.fn()
    render(
      <PanelSection title="Fill" empty onEmptyPress={onAdd} actions={<button type="button" data-testid="add" onClick={onAdd} />} extra={<span data-testid="mode" />} onContextMenu={onMenu} testId="fill">
        <p>Fields</p>
      </PanelSection>,
    )
    const header = host.querySelector<HTMLElement>('[data-testid="fill-header"]')!
    expect([...header.children].map((child) => child.className)).toEqual(['kui-panel-section-title', 'kui-panel-section-extra', 'kui-panel-section-actions'])
    expect(host.querySelector('[data-testid="fill"]')!.hasAttribute('data-empty')).toBe(true)
    act(() => host.querySelector<HTMLElement>('[data-testid="fill-title"]')!.click())
    expect(onAdd).toHaveBeenCalledTimes(1)
    act(() => host.querySelector<HTMLElement>('[data-testid="add"]')!.click())
    expect(onAdd).toHaveBeenCalledTimes(2)
    act(() => {
      header.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
    })
    expect(onMenu).toHaveBeenCalledOnce()
  })

  it('ZoomControl draws its parts in the order given, the kit’s own between them, Fit as an icon', () => {
    render(
      <ZoomControl
        zoom={1}
        onZoom={() => undefined}
        onFit={() => undefined}
        fitIcon={XIcon}
        labels={{ out: 'Zoom out', in: 'Zoom in', fit: 'Fit page' }}
        sliderWidth={160}
        parts={[<button key="actual" type="button" data-testid="actual" />, 'fit', <button key="width" type="button" data-testid="fit-width" />, 'value', 'out', 'slider', 'in']}
        testId="zoom"
      />,
    )
    const order = [...host.querySelector('[data-testid="zoom"]')!.children].map((child) => child.getAttribute('data-testid'))
    expect(order).toEqual(['actual', 'zoom-fit', 'fit-width', 'kit-zoom', 'zoom-out', 'zoom-slider', 'zoom-in'])
    expect(host.querySelector('[data-testid="zoom-fit"]')!.getAttribute('aria-label')).toBe('Fit page')
    expect(host.querySelector<HTMLElement>('[data-testid="zoom-slider"]')!.style.width).toBe('160px')
  })

  it('a text segment can be named apart from its text', async () => {
    const { Segmented } = await import('./BarControls')
    render(<Segmented label="Range" value="d" onChange={() => undefined} segments={[{ value: 'd', label: '24h', name: 'Last 24 hours' }, { value: 'w', label: '7d' }]} testId="range" />)
    expect(host.querySelector('[data-testid="range-d"]')!.getAttribute('aria-label')).toBe('Last 24 hours')
    expect(host.querySelector('[data-testid="range-d"]')!.textContent).toBe('24h')
    expect(host.querySelector('[data-testid="range-w"]')!.hasAttribute('aria-label')).toBe(false)
  })

  it('openFileChooser opens a picker from code and hands over the files; FileButton’s inputRef reaches its input', async () => {
    const { openFileChooser } = await import('./ui')
    const clicked = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (this: HTMLInputElement) {
      Object.defineProperty(this, 'files', { configurable: true, value: [new File(['a'], 'a.csv')] })
      this.dispatchEvent(new Event('change'))
    })
    try {
      const files = await openFileChooser({ accept: '.csv' })
      expect(files.map((file) => file.name)).toEqual(['a.csv'])
      expect(document.querySelector('[data-kui-file-chooser]')).toBeNull()
    } finally {
      clicked.mockRestore()
    }
    const ref = createRef<HTMLInputElement>()
    render(<FileButton onFiles={() => undefined} inputRef={ref} inputTestId="import-input">Import</FileButton>)
    expect(ref.current).toBe(host.querySelector('[data-testid="import-input"]'))
  })

  it('DropZone and a FileButton with dropFiles take dropped files of the types they accept', async () => {
    const { DropZone } = await import('./ui')
    const onZone = vi.fn()
    const onButton = vi.fn()
    render(
      <>
        <DropZone onFiles={onZone} accept=".csv,.xlsx" testId="zone">
          Drop files
        </DropZone>
        <FileButton onFiles={onButton} accept="image/*" dropFiles data-testid="button">
          Image
        </FileButton>
      </>,
    )
    const drag = (target: Element, type: string, files: File[]) => {
      const event = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer: unknown }
      Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files, dropEffect: 'none' } })
      act(() => {
        target.dispatchEvent(event)
      })
      return event
    }
    const zone = host.querySelector('[data-testid="zone"]')!
    drag(zone, 'dragenter', [])
    expect(zone.hasAttribute('data-drop-over')).toBe(true)
    expect(drag(zone, 'dragover', []).defaultPrevented).toBe(true)
    drag(zone, 'drop', [new File(['a'], 'a.csv'), new File(['b'], 'b.png', { type: 'image/png' })])
    expect(onZone.mock.calls[0][0].map((file: File) => file.name)).toEqual(['a.csv'])
    expect(zone.hasAttribute('data-drop-over')).toBe(false)
    const button = host.querySelector('[data-testid="button"]')!
    drag(button, 'dragover', [])
    drag(button, 'drop', [new File(['a'], 'a.csv'), new File(['b'], 'b.png', { type: 'image/png' })])
    expect(onButton.mock.calls[0][0].map((file: File) => file.name)).toEqual(['b.png'])
  })
})

describe('ZoomControl: shortcuts in the tooltips, icon size, class', () => {
  it('shows the keys after the name in the tooltips, draws the icons at iconSize, takes a class', () => {
    const FitIcon = ({ size }: { size?: number | string }) => <svg data-size={size} />
    render(
      <ZoomControl
        zoom={1}
        onZoom={() => undefined}
        onFit={() => undefined}
        fitIcon={FitIcon as never}
        labels={{ out: 'Zoom Out', in: 'Zoom In', fit: 'Fit Page' }}
        shortcuts={{ out: 'Ctrl+-', in: 'Ctrl+=' }}
        iconSize={14}
        className="pdf-zoom"
        testId="zoom"
      />,
    )
    const out = host.querySelector<HTMLElement>('[data-testid="zoom-out"]')!
    expect(out.title).toBe('Zoom Out (Ctrl+-)')
    expect(out.getAttribute('aria-label')).toBe('Zoom Out')
    expect(host.querySelector<HTMLElement>('[data-testid="zoom-in"]')!.title).toBe('Zoom In (Ctrl+=)')
    expect(host.querySelector<HTMLElement>('[data-testid="zoom-fit"]')!.title).toBe('Fit Page')
    expect(out.querySelector('svg')!.getAttribute('width')).toBe('14')
    expect(host.querySelector('[data-testid="zoom-fit"] svg')!.getAttribute('data-size')).toBe('14')
    expect(host.querySelector('[data-testid="zoom"]')!.className).toBe('kui-zoom pdf-zoom')
  })
})

describe('RibbonGroupPanel', () => {
  it('draws a group whole, at full size, its name under it; disabled disables its controls', () => {
    render(
      <RibbonPresentationContext.Provider value="primary">
        <RibbonGroupPanel label="Paragraph" disabled>
          <RibbonButton label="Align Left" onClick={() => undefined} />
        </RibbonGroupPanel>
      </RibbonPresentationContext.Provider>,
    )
    expect(host.querySelector('.kui-ribbon-group-label')!.textContent).toBe('Paragraph')
    // Drawn as in the Classic ribbon, though the context says primary.
    expect(host.querySelector('button')).not.toBeNull()
    expect(host.querySelector('fieldset')!.disabled).toBe(true)
  })
})

describe('ColorGrid swatch marks', () => {
  it('draws a paint, None, mixed and a kit mark; a plain swatch is as before', () => {
    render(
      <ColorGrid
        colors={[
          '#ff0000',
          { color: '', paint: 'linear-gradient(90deg, #000, #fff)', label: 'Ramp', testId: 'ramp' },
          { color: '', none: true, label: 'None', testId: 'none' },
          { color: '', mixed: true, label: 'Mixed', testId: 'mixed' },
          { color: '#00ff00', mark: <i data-testid="spot" />, label: 'Spot', testId: 'spot-swatch' },
        ]}
        onPick={() => undefined}
      />,
    )
    const plain = host.querySelector<HTMLElement>('.kui-swatch')!
    expect(plain.children).toHaveLength(0)
    expect(plain.style.background).toContain('rgb(255, 0, 0)')
    const ramp = host.querySelector<HTMLElement>('[data-testid="ramp"]')!
    expect(ramp.dataset.paint).toBe('true')
    expect(ramp.style.backgroundImage).toContain('linear-gradient')
    expect(host.querySelector<HTMLElement>('[data-testid="none"]')!.dataset.none).toBe('true')
    const mixed = host.querySelector<HTMLElement>('[data-testid="mixed"]')!
    expect(mixed.dataset.mixed).toBe('true')
    expect(mixed.textContent).toBe('?')
    const spot = host.querySelector<HTMLElement>('[data-testid="spot-swatch"]')!
    expect(spot.dataset.mark).toBe('true')
    expect(spot.querySelector('.kui-swatch-mark [data-testid="spot"]')).not.toBeNull()
  })
})

describe('PaintPair', () => {
  it('the active paint in front; a press behind brings it forward, in front opens; swap and default', () => {
    const onActive = vi.fn()
    const onOpen = vi.fn()
    const onSwap = vi.fn()
    const onDefault = vi.fn()
    render(<PaintPair fill={{ color: '#ff0000' }} stroke={{ color: null }} active="fill" onActiveChange={onActive} onOpen={onOpen} onSwap={onSwap} onDefault={onDefault} testId="paint" />)
    const fill = host.querySelector<HTMLElement>('[data-testid="paint-fill"]')!
    const stroke = host.querySelector<HTMLElement>('[data-testid="paint-stroke"]')!
    expect(fill.getAttribute('aria-pressed')).toBe('true')
    expect(fill.getAttribute('aria-label')).toBe('Fill')
    expect(stroke.getAttribute('aria-pressed')).toBe('false')
    expect(stroke.dataset.ring).toBe('true')
    expect(stroke.dataset.empty).toBe('true')
    act(() => stroke.click())
    expect(onActive).toHaveBeenCalledWith('stroke')
    act(() => fill.click())
    expect(onOpen).toHaveBeenCalledWith('fill', expect.anything())
    act(() => host.querySelector<HTMLElement>('[data-testid="paint-swap"]')!.click())
    act(() => host.querySelector<HTMLElement>('[data-testid="paint-default"]')!.click())
    expect(onSwap).toHaveBeenCalledTimes(1)
    expect(onDefault).toHaveBeenCalledTimes(1)
    expect(host.querySelector<HTMLElement>('[data-testid="paint-swap"]')!.title).toBe('Swap fill and stroke')
  })

  it('without onSwap and onDefault there are no corner buttons', () => {
    render(<PaintPair fill={{ color: '#000' }} stroke={{ color: '#fff' }} active="stroke" onActiveChange={() => undefined} testId="paint" />)
    expect(host.querySelectorAll('button')).toHaveLength(2)
    expect(host.querySelector<HTMLElement>('[data-testid="paint"]')!.dataset.active).toBe('stroke')
  })
})

describe('RibbonButton ref and class, IconButton swatch, ColorGrid label and presses', () => {
  it('RibbonButton forwards its ref and adds className to kui-ribbon-button', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<RibbonButton ref={ref} label="Bold" className="board-bold" data-testid="bold" />)
    const button = host.querySelector<HTMLButtonElement>('[data-testid="bold"]')!
    expect(ref.current).toBe(button)
    expect(button.className).toBe('kui-ribbon-button board-bold')
  })

  it('IconButton swatch draws a colour bar under the icon; without it, the icon alone as before', () => {
    render(
      <>
        <IconButton icon={BaselineIcon} label="Text colour" swatch="#ff0000" data-testid="color" />
        <IconButton icon={BaselineIcon} label="No colour" swatch="" data-testid="none" />
        <IconButton icon={BaselineIcon} label="Plain" data-testid="plain" />
      </>,
    )
    const bar = host.querySelector<HTMLElement>('[data-testid="color"] .kui-icon-button-swatch')!
    expect(bar.style.background).toContain('rgb(255, 0, 0)')
    expect(bar.style.width).toBe('16px')
    expect(host.querySelector('[data-testid="none"] .kui-icon-button-swatch')!.hasAttribute('data-empty')).toBe(true)
    const plain = host.querySelector('[data-testid="plain"]')!
    expect(plain.children).toHaveLength(1)
    expect(plain.firstElementChild!.tagName.toLowerCase()).toBe('svg')
  })

  it('ColorGrid takes a group label and a mousedown that keeps the keyboard where it was', () => {
    render(
      <>
        <button type="button" data-testid="canvas" />
        <ColorGrid colors={['#ff0000']} label="Stroke colour" onMouseDown={(event) => event.preventDefault()} onPick={() => undefined} testId="grid" />
      </>,
    )
    const grid = host.querySelector<HTMLElement>('[data-testid="grid"]')!
    expect(grid.getAttribute('role')).toBe('group')
    expect(grid.getAttribute('aria-label')).toBe('Stroke colour')
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      grid.querySelector('.kui-swatch')!.dispatchEvent(down)
    })
    expect(down.defaultPrevented).toBe(true)
    render(<ColorGrid colors={['#ff0000']} onPick={() => undefined} testId="bare" />)
    expect(host.querySelector('[data-testid="bare"]')!.hasAttribute('role')).toBe(false)
  })
})

describe('MenuButton emptyText', () => {
  it('shows the empty text when the menu has no items; items as before otherwise', () => {
    function Views({ views }: { views: string[] }) {
      return (
        <MenuButton menuTestId="views" emptyText="No views yet" trigger={({ toggle }) => <button type="button" data-testid="open" onClick={toggle} />}>
          {views.map((view) => (
            <MenuItem key={view} label={view} onSelect={() => undefined} />
          ))}
        </MenuButton>
      )
    }
    render(<Views views={[]} />)
    act(() => host.querySelector<HTMLElement>('[data-testid="open"]')!.click())
    expect(document.querySelector('[data-testid="views-empty"]')!.textContent).toBe('No views yet')
    render(<Views views={['Grid']} />)
    act(() => host.querySelector<HTMLElement>('[data-testid="open"]')!.click())
    expect(host.querySelector('[data-testid="views-empty"]')).toBeNull()
    expect(host.querySelector('[role="menuitem"]')!.textContent).toContain('Grid')
  })
})

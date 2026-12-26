// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Segmented } from './BarControls'
import { BarChart, LineChart, PieChart, niceTicks, slicePath } from './charts'
import { AppRail, NavMenu, Tabs, tabIdOf } from './navigation'
import { FolderIcon, InboxIcon, LayersIcon } from '@kition/tessera/icons/react'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null

function render(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
  return host
}

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

describe('Tabs', () => {
  it('shows the open tab’s panel and moves with the arrow keys, past disabled tabs', () => {
    const seen: string[] = []
    const out = render(
      <Tabs
        onChange={(key) => seen.push(key)}
        items={[
          { key: 'usage', label: 'Usage', children: 'Usage panel' },
          { key: 'billing', label: 'Billing', children: 'Billing panel', disabled: true },
          { key: 'keys', label: 'API keys', children: 'Keys panel' },
        ]}
      />,
    )
    expect(out.querySelector('[role="tabpanel"]')?.textContent).toBe('Usage panel')
    act(() => out.querySelector('[role="tablist"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })))
    expect(seen).toEqual(['keys'])
    expect(out.querySelector('[aria-selected="true"]')?.textContent).toBe('API keys')
    expect(out.querySelector('[role="tabpanel"]')?.textContent).toBe('Keys panel')
    expect(document.activeElement?.textContent).toBe('API keys')
  })

  it('gives each tab its test id, and leaves the panel to the kit when given panelId', () => {
    const out = render(
      <>
        <Tabs
          panelId="fc-page"
          activeKey="font"
          items={[
            { key: 'number', label: 'Number', testId: 'fc-tab-number' },
            { key: 'font', label: 'Font', testId: 'fc-tab-font', children: 'ignored' },
          ]}
        />
        <div id="fc-page" role="tabpanel" aria-labelledby={tabIdOf('fc-page', 'font')}>
          Font page
        </div>
      </>,
    )
    const tabs = [...out.querySelectorAll('[role="tab"]')]
    expect(tabs.map((tab) => tab.getAttribute('data-testid'))).toEqual(['fc-tab-number', 'fc-tab-font'])
    expect(tabs.map((tab) => tab.getAttribute('aria-controls'))).toEqual(['fc-page', 'fc-page'])
    expect(tabs[1].id).toBe('fc-page-tab-font')
    expect(out.querySelectorAll('[role="tabpanel"]')).toHaveLength(1)
    expect(out.querySelector('.kui-tabs-panel')).toBeNull()
  })
})

describe('NavMenu', () => {
  it('lists pages under headings, marks the current one, and draws links through the router', () => {
    const out = render(
      <NavMenu
        label="Admin"
        selectedKey="users"
        renderLink={(href, props) => <a data-router="yes" href={href} {...props} />}
        items={[
          { key: 'overview', label: 'Overview', icon: LayersIcon, href: '/' },
          { key: 'people', label: 'People', items: [{ key: 'users', label: 'Users', href: '/users', badge: 12 }] },
        ]}
      />,
    )
    expect(out.querySelector('nav')?.getAttribute('aria-label')).toBe('Admin')
    expect(out.querySelector('.kui-nav-heading')?.textContent).toBe('People')
    const current = out.querySelector('[aria-current="page"]') as HTMLAnchorElement
    expect(current.getAttribute('href')).toBe('/users')
    expect(current.dataset.router).toBe('yes')
    expect(current.textContent).toBe('Users12')
  })
})

describe('AppRail', () => {
  it('lists the apps with icon and name, marks the open one, badges an icon, and holds a header and footer', () => {
    const out = render(
      <AppRail
        label="Apps"
        selectedKey="docs"
        header={<img alt="Kition" />}
        footer={<button type="button">Settings</button>}
        renderLink={(href, props) => <a data-router="yes" href={href} {...props} />}
        items={[
          { key: 'docs', label: 'Docs', icon: FolderIcon, href: '/docs' },
          { key: 'inbox', label: 'Inbox', icon: InboxIcon, href: '/inbox', badge: 3 },
        ]}
      />,
    )
    expect(out.querySelector('nav')?.getAttribute('aria-label')).toBe('Apps')
    const items = [...out.querySelectorAll('.kui-app-rail-item')] as HTMLAnchorElement[]
    expect(items.map((item) => item.textContent)).toEqual(['Docs', '3Inbox'])
    expect(items.every((item) => item.dataset.router === 'yes' && item.querySelector('svg'))).toBe(true)
    expect(out.querySelector('[aria-current="page"]')?.getAttribute('href')).toBe('/docs')
    expect(out.querySelector('.kui-app-rail-badge')?.textContent).toBe('3')
    expect(out.querySelector('.kui-app-rail-header img')?.getAttribute('alt')).toBe('Kition')
    expect(out.querySelector('.kui-app-rail-footer button')?.textContent).toBe('Settings')
  })

  it('shows icons only when compact, each name kept as the tooltip and the accessible name', () => {
    const out = render(<AppRail label="Apps" compact selectedKey="docs" items={[{ key: 'docs', label: 'Docs', icon: FolderIcon, href: '/docs' }]} />)
    expect(out.querySelector('nav')?.dataset.compact).toBe('true')
    const item = out.querySelector('.kui-app-rail-item') as HTMLAnchorElement
    expect(item.title).toBe('Docs')
    expect(item.textContent).toBe('Docs')
    expect(item.querySelector('.kui-app-rail-label')?.classList.contains('kui-visually-hidden')).toBe(true)
  })
})

describe('Segmented', () => {
  it('draws word segments without icons, one pressed', () => {
    const seen: string[] = []
    const out = render(
      <Segmented
        label="Range"
        value="7d"
        onChange={(value) => seen.push(value)}
        segments={[
          { value: '24h', label: '24h' },
          { value: '7d', label: '7d' },
        ]}
      />,
    )
    expect(out.querySelector('[aria-pressed="true"]')?.textContent).toBe('7d')
    act(() => (out.querySelector('.kui-segment-text') as HTMLButtonElement).click())
    expect(seen).toEqual(['24h'])
  })
})

describe('LineChart', () => {
  it('rounds its axis to nice steps', () => {
    expect(niceTicks(0, 87)).toEqual([0, 20, 40, 60, 80, 100])
    expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
    expect(niceTicks(0, 0)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
  })

  it('draws a line per series with a legend', () => {
    const data = [
      { date: '10-01', metric: 'Visitors', value: 10 },
      { date: '10-02', metric: 'Visitors', value: 14 },
      { date: '10-01', metric: 'Signups', value: 2 },
      { date: '10-02', metric: 'Signups', value: 3 },
    ]
    const out = render(<LineChart label="Growth" data={data} xField="date" yField="value" seriesField="metric" />)
    expect(out.querySelector('svg')?.getAttribute('aria-label')).toBe('Growth')
    expect(out.querySelectorAll('polyline')).toHaveLength(2)
    expect([...out.querySelectorAll('.kui-chart-legend-item')].map((item) => item.textContent)).toEqual(['Visitors', 'Signups'])
  })
})

describe('the value labels of a chart', () => {
  // jsdom lays nothing out: a label is 7px a character here.
  const measured = SVGElement.prototype as unknown as { getComputedTextLength?: () => number }
  beforeEach(() => {
    measured.getComputedTextLength = function (this: SVGElement) {
      return (this.textContent ?? '').length * 7
    }
  })
  afterEach(() => {
    delete measured.getComputedTextLength
  })

  const labelsOf = (out: HTMLElement) =>
    [...out.querySelectorAll<SVGTextElement>('.kui-chart-grid text')].map((text) => ({ text: text.textContent ?? '', start: Number(text.getAttribute('x')) - (text.textContent ?? '').length * 7 }))
  const axisOf = (out: HTMLElement) => Number(out.querySelector('.kui-chart-grid line')?.getAttribute('x1'))

  it('are whole, however long: the plot starts after the longest one', () => {
    for (const Chart of [LineChart, BarChart]) {
      const out = render(<Chart label="Tokens" data={[{ day: '10-01', tokens: 1_900_000 }]} xField="day" yField="tokens" formatY={(value) => value.toLocaleString('en-US')} />)
      const labels = labelsOf(out)
      expect(labels.at(-1)?.text).toBe('2,000,000')
      for (const { text, start } of labels) expect(start, text).toBeGreaterThanOrEqual(0)
      expect(axisOf(out)).toBe(75)
      act(() => root?.unmount())
      host?.remove()
    }
  })

  it('leave the plot where it was when they are short', () => {
    const out = render(<LineChart label="Few" data={[{ day: '10-01', count: 4 }]} xField="day" yField="count" />)
    expect(axisOf(out)).toBe(48)
  })

  it.each([
    ['one short label would stand for several ticks', 7, 0.004, (value: number) => `${(value * 100).toFixed(2)}% complete`, '0.40% complete'],
    ['the short ones do not fit either', 14, 1_250_000, (value: number) => value.toLocaleString('en-US'), '1,250,000'],
  ])('stay the caller\'s in a narrow chart where %s, and begin inside it', (_, character, value, formatY, last) => {
    measured.getComputedTextLength = function (this: SVGElement) {
      return (this.textContent ?? '').length * character
    }
    vi.stubGlobal('ResizeObserver', class {
      constructor(report: (entries: { contentRect: { width: number; height: number } }[]) => void) {
        this.observe = () => report([{ contentRect: { width: 120, height: 200 } }])
      }
      observe: () => void
      disconnect() {}
    })
    try {
      for (const Chart of [LineChart, BarChart]) {
        const out = render(<Chart label="Rate" data={[{ day: '10-01', rate: value }]} xField="day" yField="rate" formatY={formatY} />)
        const labels = [...out.querySelectorAll<SVGTextElement>('.kui-chart-grid text')]
        expect(new Set(labels.map((label) => label.textContent)).size).toBe(labels.length)
        expect(labels.at(-1)?.textContent).toBe(last)
        for (const label of labels) {
          const x = Number(label.getAttribute('x'))
          const width = label.textContent!.length * character
          expect(label.getAttribute('text-anchor') === 'end' ? x - width : x, label.textContent!).toBeGreaterThanOrEqual(0)
        }
        expect(axisOf(out)).toBeLessThanOrEqual(60)
        act(() => root?.unmount())
        host?.remove()
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('are whole in the narrowest chart too, written short where the long ones need more than half of it', () => {
    let resize: (width: number) => void = () => undefined
    vi.stubGlobal('ResizeObserver', class {
      constructor(report: (entries: { contentRect: { width: number; height: number } }[]) => void) {
        resize = (width) => act(() => report([{ contentRect: { width, height: 200 } }]))
      }
      observe() {}
      disconnect() {}
    })
    try {
      for (const Chart of [LineChart, BarChart]) {
        const chart = (tokens: number) => <Chart label="Tokens" data={[{ day: '10-01', tokens }, { day: '10-02', tokens: tokens / 2 }]} xField="day" yField="tokens" formatY={(value) => value.toLocaleString('en-US')} />
        const out = render(chart(1_900_000))
        // "2,000,000" is 63px: with its margins more than the half of 120px that is the axis's.
        resize(120)
        expect(labelsOf(out).map(({ text }) => text)).toEqual(['0', '500K', '1M', '1.5M', '2M'])
        for (const { text, start } of labelsOf(out)) expect(start, text).toBeGreaterThanOrEqual(0)
        expect(axisOf(out)).toBeLessThanOrEqual(60)
        // Labels that fit there stay as the kit writes them, and so do the long ones in a wider chart.
        act(() => root!.render(chart(1_900)))
        expect(labelsOf(out).at(-1)?.text).toBe('2,000')
        act(() => root!.render(chart(1_900_000)))
        expect(labelsOf(out).at(-1)?.text).toBe('2M')
        resize(400)
        expect(labelsOf(out).at(-1)).toEqual({ text: '2,000,000', start: 4 })
        act(() => root?.unmount())
        host?.remove()
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('BarChart and PieChart', () => {
  const stages = [
    { stage: 'To do', count: 4 },
    { stage: 'Doing', count: 7 },
    { stage: 'Done', count: 2 },
  ]

  it('draws a bar per category in one colour, and a line with dots', () => {
    const out = render(
      <>
        <BarChart label="By stage" data={stages} xField="stage" yField="count" color="#5645d4" />
        <LineChart label="Trend" data={stages} xField="stage" yField="count" dots />
      </>,
    )
    const bars = out.querySelectorAll<SVGPathElement>('.kui-chart-bar')
    expect(bars).toHaveLength(3)
    expect(bars[0].style.fill).toBe('#5645d4')
    expect(out.querySelectorAll('.kui-chart-dot')).toHaveLength(3)
  })

  it('steps the axis by whole numbers for counts', () => {
    const out = render(<BarChart label="Few" data={[{ stage: 'A', count: 1 }]} xField="stage" yField="count" integers />)
    expect([...out.querySelectorAll('.kui-chart-grid text')].map((tick) => tick.textContent)).toEqual(['0', '1'])
  })

  it('draws a slice per part with a legend, leaving out empty parts', () => {
    const out = render(<PieChart label="Share" data={[...stages, { stage: 'Dropped', count: 0 }]} labelField="stage" valueField="count" innerRadius={0.6} />)
    expect(out.querySelectorAll('.kui-chart-slice')).toHaveLength(3)
    expect([...out.querySelectorAll('.kui-chart-legend-item')].map((item) => item.textContent)).toEqual(['To do', 'Doing', 'Done'])
  })

  it('draws a whole circle as two arcs, with its hole', () => {
    const d = slicePath(50, 50, 40, 20, 0, 1)
    expect(d.match(/A/g)).toHaveLength(4)
    expect(slicePath(50, 50, 40, 0, 0, 0.25)).toBe('M50,50L50,10A40,40 0 0 1 90,50Z')
  })
})

describe('Tabs close, attributes and reorder', () => {
  if (typeof PointerEvent === 'undefined') globalThis.PointerEvent = class extends MouseEvent {} as unknown as typeof PointerEvent
  const BINS = [
    { key: 'project', label: 'Project', testId: 'tab-project', closable: false },
    { key: 'b1', label: 'Footage', testId: 'tab-b1', uiId: 'control:project.tab', title: 'Footage bin', data: { bin: 'b1' } },
    { key: 'b2', label: 'Audio', testId: 'tab-b2', closeTestId: 'close-b2', closeUiId: 'control:project.tab.close' },
  ]

  it('draws a close button in each closable tab; a click, a middle click and Delete close it', () => {
    const onClose = vi.fn()
    const onChange = vi.fn()
    const out = render(<Tabs items={BINS} activeKey="b1" onChange={onChange} onClose={onClose} />)
    const b1 = out.querySelector<HTMLElement>('[data-testid="tab-b1"]')!
    expect(b1.getAttribute('data-kit-ui-id')).toBe('control:project.tab')
    expect(b1.getAttribute('title')).toBe('Footage bin')
    expect(b1.getAttribute('data-bin')).toBe('b1')
    expect(out.querySelector('[data-testid="tab-project-close"]')).toBeNull()
    const close = out.querySelector<HTMLButtonElement>('[data-testid="tab-b1-close"]')!
    expect(close.getAttribute('aria-label')).toBe('Close Footage')
    expect(close.tabIndex).toBe(-1)
    expect(close.closest('.kui-tabs-item')!.contains(b1)).toBe(true)
    expect(out.querySelector('[data-testid="close-b2"]')!.getAttribute('data-kit-ui-id')).toBe('control:project.tab.close')
    act(() => close.click())
    expect(onClose).toHaveBeenLastCalledWith('b1')
    expect(onChange).not.toHaveBeenCalled()
    const middle = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 })
    act(() => {
      out.querySelector('[data-testid="tab-b2"]')!.dispatchEvent(middle)
    })
    expect(onClose).toHaveBeenLastCalledWith('b2')
    act(() => {
      out.querySelector('[data-testid="tab-project"]')!.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }))
    })
    expect(onClose).toHaveBeenCalledTimes(2)
    act(() => b1.focus())
    act(() => {
      b1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }))
    })
    expect(onClose).toHaveBeenLastCalledWith('b1')
  })

  it('closeButton="active" shows the close button on the open tab only, before the label with closeSide="start"', () => {
    const out = render(<Tabs items={BINS} activeKey="b2" onClose={() => undefined} closeButton="active" closeSide="start" />)
    expect(out.querySelector('[data-testid="tab-b1-close"]')).toBeNull()
    const close = out.querySelector('[data-testid="close-b2"]')!
    expect(close.nextElementSibling?.getAttribute('data-testid')).toBe('tab-b2')
  })

  it('keeps its tabs as they were without onClose, and Delete does nothing', () => {
    const out = render(<Tabs items={[{ key: 'a', label: 'A', testId: 'a' }]} />)
    const tab = out.querySelector('[data-testid="a"]')!
    expect(tab.parentElement!.getAttribute('role')).toBe('tablist')
    expect([...tab.attributes].map((attribute) => attribute.name).sort()).toEqual(['aria-controls', 'aria-selected', 'class', 'data-key', 'data-testid', 'id', 'role', 'tabindex', 'type'])
  })

  it('a tab dragged along the row reports where it lands; a press without a drag still opens it', () => {
    const onReorder = vi.fn()
    const onChange = vi.fn()
    const items = ['s1', 's2', 's3'].map((key) => ({ key, label: key, testId: key }))
    const out = render(<Tabs items={items} activeKey="s1" onChange={onChange} onReorder={onReorder} />)
    out.querySelectorAll<HTMLElement>('[role="tab"]').forEach((tab, index) => {
      tab.getBoundingClientRect = () => ({ left: index * 100, width: 100, right: index * 100 + 100, top: 0, bottom: 20, height: 20, x: index * 100, y: 0, toJSON: () => ({}) })
    })
    const s1 = out.querySelector<HTMLElement>('[data-testid="s1"]')!
    act(() => {
      s1.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: 50, clientY: 10 }))
    })
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: 280, clientY: 10 }))
    })
    expect(s1.getAttribute('data-dragging')).toBe('true')
    expect(out.querySelector('[data-testid="s3"]')!.getAttribute('data-drop')).toBe('after')
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { clientX: 280, clientY: 10 }))
    })
    expect(onReorder).toHaveBeenCalledWith('s1', 2)
    act(() => s1.click())
    expect(onChange).not.toHaveBeenCalled()
    // A press that does not move is a click.
    const s2 = out.querySelector<HTMLElement>('[data-testid="s2"]')!
    act(() => {
      s2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: 150, clientY: 10 }))
      window.dispatchEvent(new PointerEvent('pointerup', { clientX: 151, clientY: 10 }))
    })
    act(() => {
      s2.click()
    })
    expect(onChange).toHaveBeenCalledWith('s2', expect.any(String))
    expect(onReorder).toHaveBeenCalledOnce()
  })
})

describe('Tabs menu, compact size and rename', () => {
  const LAYOUTS = ['Model', 'Layout1', 'Layout2'].map((name) => ({ key: name, label: name, testId: `cad-layout-${name}`, title: name }))

  it('a right-click on a tab asks the kit for its menu; size draws compact tabs', () => {
    const onContextMenu = vi.fn()
    const out = render(<Tabs items={LAYOUTS} activeKey="Model" size="3xs" onContextMenu={(key, event) => onContextMenu(key, event.type)} testId="cad-layout-tabs" />)
    expect(out.querySelector('[data-testid="cad-layout-tabs"]')!.getAttribute('data-size')).toBe('3xs')
    const tab = out.querySelector('[data-testid="cad-layout-Layout1"]')!
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    act(() => {
      tab.dispatchEvent(menu)
    })
    expect(menu.defaultPrevented).toBe(true)
    expect(onContextMenu).toHaveBeenCalledWith('Layout1', 'contextmenu')
  })

  it('renames a tab in place: the field starts from its text; Enter gives the text, Escape null', () => {
    const onRename = vi.fn()
    function Kit() {
      const [renaming, setRenaming] = useState<string | null>('Layout1')
      return (
        <>
          <Tabs
            items={LAYOUTS}
            activeKey="Layout1"
            renaming={renaming}
            onRename={(key, text) => {
              onRename(key, text)
              setRenaming(null)
            }}
            renameLabel="Rename Layout"
            renameTestId="cad-layout-rename"
          />
          <button type="button" data-testid="again" onClick={() => setRenaming('Layout2')} />
        </>
      )
    }
    const out = render(<Kit />)
    const field = out.querySelector<HTMLInputElement>('[data-testid="cad-layout-rename"]')!
    expect(field.value).toBe('Layout1')
    expect(field.getAttribute('aria-label')).toBe('Rename Layout')
    expect(field.closest('[role="tab"]')!.getAttribute('aria-selected')).toBe('true')
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(field, 'Sheet A')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    act(() => {
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })
    expect(onRename).toHaveBeenLastCalledWith('Layout1', 'Sheet A')
    expect(out.querySelector('[data-testid="cad-layout-rename"]')).toBeNull()
    expect(out.querySelector('[data-testid="cad-layout-Layout1"]')!.tagName).toBe('BUTTON')
    act(() => (out.querySelector('[data-testid="again"]') as HTMLButtonElement).click())
    act(() => {
      out.querySelector('[data-testid="cad-layout-rename"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(onRename).toHaveBeenLastCalledWith('Layout2', null)
  })
})


describe('Tabs compact look under the pointer', () => {
  // The stylesheet's rules that set `background`, each selector with its specificity, in source order.
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  /** A selector's specificity as one number (ids, classes, types); `:not(a, b)` counts its most specific argument. */
  const specificity = (selector: string): number => {
    let rest = selector
    let extra = 0
    for (let match = /:not\(([^()]*(?:\([^()]*\)[^()]*)*)\)/.exec(rest); match; match = /:not\(([^()]*(?:\([^()]*\)[^()]*)*)\)/.exec(rest)) {
      extra += Math.max(...match[1].split(',').map((one) => specificity(one.trim())))
      rest = rest.replace(match[0], ' ')
    }
    const ids = (rest.match(/#[\w-]+/g) ?? []).length
    const classes = (rest.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length
    const types = (rest.replace(/\[[^\]]+\]/g, '').match(/(?:^|[\s>+~])[a-z][\w-]*/gi) ?? []).length
    return extra + ids * 10000 + classes * 100 + types
  }
  const backgrounds = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selectors, body], order) => {
    const value = /(?:^|;)\s*background:\s*([^;]+)/.exec(body)?.[1].trim()
    if (!value) return []
    return selectors
      .split(/,(?![^()]*\))/)
      .map((one) => one.trim())
      .filter((one) => one.includes('kui-tabs') && !one.includes('::'))
      .map((selector) => ({ selector, value, order, weight: specificity(selector) }))
  })
  /** The background the stylesheet gives `element`, hovered (it and its ancestors) or not. */
  const background = (element: Element, hovered: boolean) => {
    const marked: Element[] = []
    for (let node: Element | null = element; node && hovered; node = node.parentElement) {
      node.setAttribute('data-test-hover', '')
      marked.push(node)
    }
    const matching = backgrounds.filter(({ selector }) => {
      const plain = selector.replace(/:hover/g, '[data-test-hover]')
      return element.matches(plain)
    })
    for (const node of marked) node.removeAttribute('data-test-hover')
    matching.sort((a, b) => a.weight - b.weight || a.order - b.order)
    return matching.at(-1)?.value ?? null
  }

  it('keeps the open tab on its surface under the pointer; only the other tabs tint', () => {
    for (const size of ['2xs', '3xs'] as const) {
      const out = render(<Tabs items={[{ key: 'a', label: 'Sheet1', testId: 'a' }, { key: 'b', label: 'Sheet2', testId: 'b' }]} activeKey="a" size={size} />)
      const open = out.querySelector('[data-testid="a"]')!
      const other = out.querySelector('[data-testid="b"]')!
      expect(open.getAttribute('aria-selected')).toBe('true')
      expect([size, background(open, false)]).toEqual([size, 'var(--kit-surface)'])
      expect([size, background(open, true)]).toEqual([size, 'var(--kit-surface)'])
      expect([size, background(other, false)]).toEqual([size, 'transparent'])
      expect([size, background(other, true)]).toEqual([size, 'var(--kui-hover)'])
      act(() => root?.unmount())
      out.remove()
    }
  })
})

describe('Tabs on an editor page', () => {
  const ITEMS = [
    { key: 'a', label: 'Sequence 1', testId: 'tab-a' },
    { key: 'b', label: 'Sequence 2', testId: 'tab-b' },
  ]
  const tab = (key: string) => host!.querySelector<HTMLElement>(`[data-testid="tab-${key}"]`)!
  const keyOn = (element: Element, key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    act(() => {
      element.dispatchEvent(event)
    })
    return event
  }

  it('keeps the keys its row uses from the editor around it', () => {
    const editor = vi.fn()
    render(
      <div onKeyDown={(event) => editor(event.key)}>
        <Tabs items={ITEMS} label="Sequences" />
      </div>,
    )
    expect(host!.querySelector('[role="tablist"]')!.getAttribute('aria-label')).toBe('Sequences')
    keyOn(tab('a'), 'ArrowRight')
    expect(tab('b').getAttribute('aria-selected')).toBe('true')
    keyOn(tab('b'), 'x')
    expect(editor.mock.calls.map(([key]) => key)).toEqual(['x'])
  })

  it('with keys={false} takes no keys: the editor has them all', () => {
    const editor = vi.fn()
    const onChange = vi.fn()
    render(
      <div onKeyDown={(event) => editor(event.key)}>
        <Tabs items={ITEMS} keys={false} onChange={onChange} />
      </div>,
    )
    const event = keyOn(tab('a'), 'ArrowRight')
    expect(event.defaultPrevented).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
    expect(editor).toHaveBeenCalledWith('ArrowRight')
  })

  it('opens a tab as it is pressed with selectOn="press"', () => {
    const onChange = vi.fn()
    render(<Tabs items={ITEMS} selectOn="press" onChange={onChange} />)
    act(() => {
      tab('b').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
    })
    expect(onChange).toHaveBeenCalledWith('b', 'pointer')
    act(() => tab('b').click())
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

/** Gives the tabs (or their outer elements) boxes 100px wide side by side, and the row 0–300. */
function layOut(out: HTMLElement, width = 100) {
  out.querySelectorAll<HTMLElement>('.kui-tabs-tab[data-key]').forEach((tab, index) => {
    const box = () => ({ left: index * width, width, right: index * width + width, top: 0, bottom: 20, height: 20, x: index * width, y: 0, toJSON: () => ({}) })
    tab.getBoundingClientRect = box
    const item = tab.closest<HTMLElement>('.kui-tabs-item')
    if (item) item.getBoundingClientRect = box
  })
  const row = out.querySelector<HTMLElement>('.kui-tabs-list')!
  row.getBoundingClientRect = () => ({ left: 0, width: 300, right: 300, top: 0, bottom: 20, height: 20, x: 0, y: 0, toJSON: () => ({}) })
  return row
}

const press = (element: Element, clientX: number, clientY = 10) =>
  act(() => {
    element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX, clientY }))
  })
const moveTo = (clientX: number, clientY = 10, buttons = 1) =>
  act(() => {
    window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY, buttons }))
  })
const release = (clientX: number, clientY = 10) =>
  act(() => {
    window.dispatchEvent(new PointerEvent('pointerup', { clientX, clientY }))
  })

describe('Tabs drags that end without a drop', () => {
  const items = ['s1', 's2', 's3'].map((key) => ({ key, label: key, testId: key }))

  it('a drag the window loses the focus during puts the tab back', () => {
    const onReorder = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onReorder={onReorder} />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(280)
    act(() => {
      window.dispatchEvent(new Event('blur'))
    })
    expect(out.querySelector('[data-dragging]')).toBeNull()
    release(280)
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('a drag whose button was let go outside the page ends at the next move, putting the tab back', () => {
    const onReorder = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onReorder={onReorder} />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(280)
    moveTo(290, 10, 0)
    expect(out.querySelector('[data-dragging]')).toBeNull()
    release(290)
    expect(onReorder).not.toHaveBeenCalled()
  })
})

describe('Tabs for sheets, views and pages', () => {
  const items = ['s1', 's2', 's3'].map((key) => ({ key, label: key, testId: key }))

  it('draws a kit action inside a tab; a press in it neither opens nor drags the tab', () => {
    const onChange = vi.fn()
    const onReorder = vi.fn()
    const onMenu = vi.fn()
    const out = render(
      <Tabs
        items={items.map((item) => (item.key === 's2' ? { ...item, action: <button type="button" data-testid="view-menu-s2" onClick={onMenu}>…</button> } : item))}
        activeKey="s2"
        onChange={onChange}
        onReorder={onReorder}
      />,
    )
    const button = out.querySelector<HTMLElement>('[data-testid="view-menu-s2"]')!
    const item = button.closest<HTMLElement>('.kui-tabs-item')!
    expect(item.dataset.action).toBe('true')
    expect(item.dataset.selected).toBe('true')
    expect(button.parentElement!.className).toBe('kui-tabs-action')
    expect(item.querySelector('[data-testid="s2"]')).not.toBeNull()
    press(button, 150)
    moveTo(280)
    release(280)
    act(() => button.click())
    expect(onMenu).toHaveBeenCalledOnce()
    expect(onReorder).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('puts a tab’s style and className on its outer element', () => {
    const out = render(<Tabs items={[{ key: 'a', label: 'A', testId: 'a', className: 'sheet-tab', style: { ['--sheet-tab-color' as string]: '#c00000' } }, { key: 'b', label: 'B', testId: 'b' }]} />)
    const item = out.querySelector<HTMLElement>('[data-testid="a"]')!.parentElement!
    expect(item.className).toBe('kui-tabs-item sheet-tab')
    expect(item.style.getPropertyValue('--sheet-tab-color')).toBe('#c00000')
    // A tab given neither is the button alone, as before.
    expect(out.querySelector('[data-testid="b"]')!.parentElement!.getAttribute('role')).toBe('tablist')
  })

  it('navigation tabs are buttons in a navigation landmark, the open one aria-current="page"', () => {
    const onChange = vi.fn()
    const out = render(<Tabs navigation label="Tables" items={[...items, { key: 'p', label: 'Panel', children: <p>panel</p> }]} activeKey="s2" onChange={onChange} testId="table-tabs" />)
    const row = out.querySelector<HTMLElement>('.kui-tabs-list')!
    expect(row.getAttribute('role')).toBe('navigation')
    expect(row.getAttribute('aria-label')).toBe('Tables')
    expect(out.querySelector('[role="tab"]')).toBeNull()
    expect(out.querySelector('[role="tabpanel"]')).toBeNull()
    const s2 = out.querySelector<HTMLElement>('[data-testid="s2"]')!
    expect(s2.getAttribute('aria-current')).toBe('page')
    expect(s2.hasAttribute('aria-selected')).toBe(false)
    expect(s2.hasAttribute('tabindex')).toBe(false)
    expect(out.querySelector('[data-testid="s1"]')!.hasAttribute('aria-current')).toBe(false)
    const right = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    act(() => {
      s2.dispatchEvent(right)
    })
    expect(onChange).not.toHaveBeenCalled()
    expect(right.defaultPrevented).toBe(false)
    act(() => out.querySelector<HTMLElement>('[data-testid="s3"]')!.click())
    expect(onChange).toHaveBeenCalledWith('s3', expect.any(String))
  })

  it('dragPreview="mark" draws a copy under the pointer and an insertion mark at the landing index', () => {
    const onReorder = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onReorder={onReorder} dragPreview="mark" testId="sheets" />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(160)
    const ghost = out.querySelector<HTMLElement>('[data-testid="sheets-drag-ghost"]')!
    expect(ghost.textContent).toBe('s1')
    expect(ghost.style.left).toBe('110px')
    const mark = out.querySelector<HTMLElement>('[data-testid="sheets-drop-mark"]')!
    expect(mark.dataset.slot).toBe('1')
    // The others stay put, and the line mode's marks are not drawn.
    expect(out.querySelector('[data-drop]')).toBeNull()
    expect(out.querySelector<HTMLElement>('[data-testid="s2"]')!.style.transform).toBe('')
    // Over its own place, no mark.
    moveTo(60)
    expect(out.querySelector('[data-testid="sheets-drop-mark"]')).toBeNull()
    moveTo(280)
    expect(out.querySelector<HTMLElement>('[data-testid="sheets-drop-mark"]')!.dataset.slot).toBe('2')
    release(280)
    expect(onReorder).toHaveBeenCalledWith('s1', 2)
    expect(out.querySelector('[data-testid="sheets-drag-ghost"]')).toBeNull()
  })

  it('dragPreview="live" moves the other tabs aside as the copy passes them', () => {
    const out = render(<Tabs items={items} activeKey="s1" onReorder={() => undefined} dragPreview="live" testId="sheets" />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(160)
    expect(out.querySelector<HTMLElement>('[data-testid="s2"]')!.style.transform).toBe('translateX(-100px)')
    expect(out.querySelector<HTMLElement>('[data-testid="s3"]')!.style.transform).toBe('')
    expect(out.querySelector('.kui-tabs-list')!.getAttribute('data-reordering')).toBe('live')
    moveTo(280)
    expect(out.querySelector<HTMLElement>('[data-testid="s3"]')!.style.transform).toBe('translateX(-100px)')
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(out.querySelector<HTMLElement>('[data-testid="s2"]')!.style.transform).toBe('')
  })

  it('refuses a drop outside dropBand: the row says so and letting go puts the tab back', () => {
    const onReorder = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onReorder={onReorder} dropBand={12} dragPreview="mark" testId="sheets" />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(280, 60)
    expect(out.querySelector('[data-testid="sheets"]')!.getAttribute('data-drop')).toBe('none')
    expect(out.querySelector('[data-testid="sheets-drop-mark"]')).toBeNull()
    moveTo(280, 28)
    expect(out.querySelector('[data-testid="sheets"]')!.hasAttribute('data-drop')).toBe(false)
    moveTo(280, 60)
    release(280, 60)
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('dragScroll scrolls a row that overflows while a tab is held at its end', () => {
    vi.useFakeTimers()
    try {
      const out = render(<Tabs items={items} activeKey="s1" onReorder={() => undefined} dragScroll dragPreview="mark" />)
      const row = layOut(out)
      Object.defineProperty(row, 'scrollWidth', { configurable: true, value: 600 })
      Object.defineProperty(row, 'clientWidth', { configurable: true, value: 300 })
      press(out.querySelector('[data-testid="s1"]')!, 50)
      moveTo(295)
      act(() => {
        vi.advanceTimersByTime(100)
      })
      expect(row.scrollLeft).toBeGreaterThan(0)
      release(295)
    } finally {
      vi.useRealTimers()
    }
  })

  it('asks for a rename on a double-click or F2', () => {
    const onRenameRequest = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onRenameRequest={onRenameRequest} />)
    act(() => {
      out.querySelector('[data-testid="s2"]')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onRenameRequest).toHaveBeenLastCalledWith('s2')
    act(() => {
      out.querySelector('[data-testid="s1"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
    })
    expect(onRenameRequest).toHaveBeenLastCalledWith('s1')
  })

  it('keeps a rename open on a name the kit refuses, says why, and puts the old name back on a blur', () => {
    const onRename = vi.fn()
    const nativeValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
    function Kit() {
      const [renaming, setRenaming] = useState<string | null>('s1')
      return (
        <Tabs
          items={items}
          activeKey="s1"
          renaming={renaming}
          renameTestId="sheet-rename"
          renameMaxLength={31}
          renameGrow
          renameCheck={(key, text) => (text.trim() === '' ? 'A sheet needs a name' : items.some((one) => one.key !== key && one.key === text) ? 'That name is taken' : null)}
          onRename={(key, text) => {
            onRename(key, text)
            setRenaming(null)
          }}
        />
      )
    }
    const out = render(<Kit />)
    const field = () => out.querySelector<HTMLInputElement>('[data-testid="sheet-rename"]')!
    const typeName = (text: string) =>
      act(() => {
        nativeValue.call(field(), text)
        field().dispatchEvent(new Event('input', { bubbles: true }))
      })
    expect(field().maxLength).toBe(31)
    expect(field().style.width).toBe('6ch')
    typeName('s2')
    act(() => {
      field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(onRename).not.toHaveBeenCalled()
    expect(field().getAttribute('aria-invalid')).toBe('true')
    const message = out.querySelector<HTMLElement>('[data-testid="sheet-rename-message"]')!
    expect(message.textContent).toBe('That name is taken')
    expect(message.getAttribute('role')).toBe('alert')
    expect(field().getAttribute('aria-describedby')).toBe(message.id)
    typeName('Budget')
    expect(out.querySelector('[data-testid="sheet-rename-message"]')).toBeNull()
    expect(field().style.width).toBe('8ch')
    typeName('')
    act(() => {
      field().focus()
      field().blur()
    })
    expect(onRename).toHaveBeenCalledWith('s1', null)
  })
})

describe('Tabs rename: the name in the field first, the focus back on the tab', () => {
  const VIEWS = ['Grid', 'Board', 'Calendar'].map((name) => ({ key: name, label: name, text: name, testId: `view-${name}` }))
  const nativeValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!

  it('opens the field with the name in it, selected', () => {
    const out = render(<Tabs items={VIEWS} activeKey="Board" renaming="Board" onRename={() => undefined} renameTestId="rename" />)
    const field = out.querySelector<HTMLInputElement>('[data-testid="rename"]')!
    expect(field.value).toBe('Board')
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 5])
  })

  it('a tab that appears after `renaming` is set opens with its name selected', () => {
    function Kit() {
      const [items, setItems] = useState(VIEWS)
      return (
        <>
          <Tabs items={items} activeKey="Grid" renaming="Timeline" onRename={() => undefined} renameTestId="rename" />
          <button type="button" data-testid="add" onClick={() => setItems([...VIEWS, { key: 'Timeline', label: 'Timeline', text: 'Timeline', testId: 'view-Timeline' }])} />
        </>
      )
    }
    const out = render(<Kit />)
    act(() => out.querySelector<HTMLButtonElement>('[data-testid="add"]')!.click())
    const field = out.querySelector<HTMLInputElement>('[data-testid="rename"]')!
    expect(field.value).toBe('Timeline')
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 8])
  })

  function Renaming({ navigation, renameFocus, onRename }: { navigation?: boolean; renameFocus?: 'tab' | 'none'; onRename?: (key: string, text: string | null) => void }) {
    const [renaming, setRenaming] = useState<string | null>('Board')
    return (
      <Tabs
        items={VIEWS}
        activeKey="Board"
        navigation={navigation}
        label="Views"
        renaming={renaming}
        renameFocus={renameFocus}
        onRename={(key, text) => {
          onRename?.(key, text)
          setRenaming(null)
        }}
        renameTestId="rename"
      />
    )
  }

  it('in a navigation row, Enter gives the focus back to the renamed tab (not the page)', () => {
    const out = render(<Renaming navigation />)
    const field = out.querySelector<HTMLInputElement>('[data-testid="rename"]')!
    act(() => {
      nativeValue.call(field, 'Kanban')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    act(() => {
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).toBe(out.querySelector('[data-testid="view-Board"]'))
  })

  it('in a tab list, Escape gives the focus back to the renamed tab', () => {
    const out = render(<Renaming />)
    act(() => {
      out.querySelector('[data-testid="rename"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).toBe(out.querySelector('[data-testid="view-Board"]'))
  })

  it('renameFocus="none" leaves the focus to the kit (a spreadsheet sends it to the grid)', () => {
    let grid: HTMLElement | null = null
    const out = render(
      <>
        <Renaming navigation renameFocus="none" onRename={() => grid?.focus()} />
        <div tabIndex={-1} data-testid="grid" ref={(element) => void (grid = element)} />
      </>,
    )
    act(() => {
      out.querySelector('[data-testid="rename"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).toBe(out.querySelector('[data-testid="grid"]'))
  })
})

describe('Tabs for a rail and a sheet strip', () => {
  const items = ['s1', 's2', 's3'].map((key) => ({ key, label: key, text: key, testId: key }))
  const keyOn = (element: Element, key: string) =>
    act(() => {
      element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    })

  it('vertical: a column of tabs, aria-orientation, Up and Down move between them', () => {
    const seen: string[] = []
    const out = render(<Tabs orientation="vertical" items={items} defaultActiveKey="s1" onChange={(key) => seen.push(key)} testId="rail" />)
    expect(out.querySelector('[data-testid="rail"]')!.getAttribute('data-orientation')).toBe('vertical')
    expect(out.querySelector('[role="tablist"]')!.getAttribute('aria-orientation')).toBe('vertical')
    const s1 = out.querySelector<HTMLElement>('[data-testid="s1"]')!
    act(() => s1.focus())
    keyOn(s1, 'ArrowDown')
    keyOn(document.activeElement!, 'ArrowDown')
    keyOn(document.activeElement!, 'ArrowUp')
    expect(seen).toEqual(['s2', 's3', 's2'])
  })

  it('onReselect: a click on the open tab is its own event (a rail closes its panel); activeKey null opens none', () => {
    const reselected: string[] = []
    const changed: string[] = []
    function Rail() {
      const [open, setOpen] = useState<string | null>('s1')
      return (
        <Tabs
          orientation="vertical"
          items={items}
          activeKey={open}
          onChange={(key) => {
            changed.push(key)
            setOpen(key)
          }}
          onReselect={(key) => {
            reselected.push(key)
            setOpen(null)
          }}
        />
      )
    }
    const out = render(<Rail />)
    const tab = (key: string) => out.querySelector<HTMLElement>(`[data-testid="${key}"]`)!
    act(() => tab('s1').click())
    expect(reselected).toEqual(['s1'])
    expect(changed).toEqual([])
    expect(out.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
    // The first tab holds the tab stop while none is open.
    expect(tab('s1').tabIndex).toBe(0)
    act(() => tab('s1').click())
    expect(changed).toEqual(['s1'])
    expect(tab('s1').getAttribute('aria-selected')).toBe('true')
  })

  it('dropBand inline: a tab let go past the last tab’s end does not move (Sheet UI-C80)', () => {
    const onReorder = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onReorder={onReorder} dragPreview="mark" dropBand={{ block: 12, inline: 0 }} testId="strip" />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(280)
    expect(out.querySelector('[data-testid="strip"]')!.hasAttribute('data-drop')).toBe(false)
    // Past the third tab's end (300): on New Sheet.
    moveTo(320)
    expect(out.querySelector('[data-testid="strip"]')!.getAttribute('data-drop')).toBe('none')
    release(320)
    expect(onReorder).not.toHaveBeenCalled()
    // Below the row past the band: none either.
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(280, 40)
    release(280, 40)
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('renameDrag: a press in the rename field dragged out of the tab ends the rename with the text typed and drags the tab (Sheet UI-C112)', () => {
    const onReorder = vi.fn()
    const onRename = vi.fn()
    function Strip() {
      const [renaming, setRenaming] = useState<string | null>('s1')
      return (
        <Tabs
          items={items}
          activeKey="s1"
          onReorder={onReorder}
          renaming={renaming}
          renameDrag
          onRename={(key, text) => {
            onRename(key, text)
            setRenaming(null)
          }}
          renameTestId="sheet-rename"
        />
      )
    }
    const out = render(<Strip />)
    layOut(out)
    const field = out.querySelector<HTMLInputElement>('[data-testid="sheet-rename"]')!
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(field, 'Budget')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    press(field, 40)
    // Inside the tab's box the press selects text: no drag.
    moveTo(80)
    expect(onRename).not.toHaveBeenCalled()
    moveTo(150)
    expect(onRename).toHaveBeenCalledWith('s1', 'Budget')
    expect(out.querySelector('[data-testid="sheet-rename"]')).toBeNull()
    layOut(out)
    moveTo(290)
    release(290)
    expect(onReorder).toHaveBeenCalledWith('s1', 2)
    expect(onRename).toHaveBeenCalledOnce()
  })

  it('renameDrag: the next rename after a dragged one ends on Enter even when the removed field heard no blur (WebKit)', () => {
    const onRename = vi.fn()
    function Strip() {
      const [renaming, setRenaming] = useState<string | null>('s1')
      return (
        <Tabs
          items={items}
          activeKey="s1"
          onReorder={() => {}}
          renaming={renaming}
          renameDrag
          onRenameRequest={setRenaming}
          onRename={(key, text) => {
            onRename(key, text)
            setRenaming(null)
          }}
          renameTestId="sheet-rename"
        />
      )
    }
    const out = render(<Strip />)
    layOut(out)
    const type = (text: string) => {
      const field = out.querySelector<HTMLInputElement>('[data-testid="sheet-rename"]')!
      act(() => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(field, text)
        field.dispatchEvent(new Event('input', { bubbles: true }))
      })
      return field
    }
    press(type('Budget'), 40)
    moveTo(150)
    expect(onRename).toHaveBeenLastCalledWith('s1', 'Budget')
    layOut(out)
    moveTo(290)
    release(290)
    // The same tab is renamed again: Enter ends it.
    act(() => {
      out.querySelector('[data-testid="s1"]')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    const field = type('Q1')
    act(() => {
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })
    expect(onRename).toHaveBeenLastCalledWith('s1', 'Q1')
    expect(onRename).toHaveBeenCalledTimes(2)
    expect(out.querySelector('[data-testid="sheet-rename"]')).toBeNull()
  })

  it('reorderLive: the kit reorders as the tab passes the others; Escape puts it back', () => {
    const order: string[][] = []
    function Strip() {
      const [keys, setKeys] = useState(['s1', 's2', 's3'])
      return (
        <Tabs
          items={keys.map((key) => ({ key, label: key, testId: key }))}
          activeKey="s1"
          reorderLive
          onReorder={(key, index) =>
            setKeys((was) => {
              const rest = was.filter((one) => one !== key)
              const next = [...rest.slice(0, index), key, ...rest.slice(index)]
              order.push(next)
              return next
            })
          }
        />
      )
    }
    const out = render(<Strip />)
    layOut(out)
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(160)
    expect(order.at(-1)).toEqual(['s2', 's1', 's3'])
    moveTo(260)
    expect(order.at(-1)).toEqual(['s2', 's3', 's1'])
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(order.at(-1)).toEqual(['s1', 's2', 's3'])
  })
})

describe('Tabs: presses that keep the keyboard, renames that keep the tab, refused names, the strip in view and on the wheel, drops on its empty end', () => {
  const items = ['s1', 's2', 's3'].map((key) => ({ key, label: key, text: key, testId: key }))

  it('keepFocus: a press opens the tab and leaves the keyboard where it was', () => {
    const changed: string[] = []
    const out = render(
      <>
        <button type="button" data-testid="timeline" />
        <Tabs items={items} defaultActiveKey="s1" keepFocus onChange={(key) => changed.push(key)} />
      </>,
    )
    const timeline = out.querySelector<HTMLElement>('[data-testid="timeline"]')!
    act(() => timeline.focus())
    const s2 = out.querySelector<HTMLElement>('[data-testid="s2"]')!
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 })
    act(() => {
      s2.dispatchEvent(down)
    })
    act(() => s2.click())
    expect(down.defaultPrevented).toBe(true)
    expect(changed).toEqual(['s2'])
    expect(document.activeElement).toBe(timeline)
  })

  it('renameKeepsTab: the renamed tab keeps its action, style, class and data', () => {
    const out = render(
      <Tabs
        items={items.map((item) => (item.key === 's2' ? { ...item, action: <button type="button" data-testid="s2-menu" />, style: { color: 'red' }, className: 'sheet-tab', data: { color: 'red' } } : item))}
        defaultActiveKey="s2"
        renaming="s2"
        onRename={() => undefined}
        renameKeepsTab
        renameTestId="rename"
      />,
    )
    const field = out.querySelector('[data-testid="rename"]')!
    const outer = field.closest<HTMLElement>('.kui-tabs-item')!
    expect(outer.classList.contains('sheet-tab')).toBe(true)
    expect(outer.style.color).toBe('red')
    expect(outer.querySelector('[data-testid="s2-menu"]')).not.toBeNull()
    expect(field.closest<HTMLElement>('.kui-tabs-rename')!.dataset.color).toBe('red')
  })

  it('without renameKeepsTab the rename field stands alone, as before', () => {
    const out = render(<Tabs items={items.map((item) => ({ ...item, action: <i data-testid={`${item.key}-menu`} /> }))} renaming="s2" onRename={() => undefined} renameTestId="rename" />)
    expect(out.querySelector('[data-testid="rename"]')!.closest('.kui-tabs-item')).toBeNull()
    expect(out.querySelector('[data-testid="s2-menu"]')).toBeNull()
  })

  it('onRenameRefused: Enter on a refused name tells the kit why; the field stays open', () => {
    const refused = vi.fn()
    const onRename = vi.fn()
    const out = render(<Tabs items={items} renaming="s1" onRename={onRename} renameCheck={(_key, text) => (text === 's2' ? 'Taken' : null)} onRenameRefused={refused} renameTestId="rename" />)
    const field = out.querySelector<HTMLInputElement>('[data-testid="rename"]')!
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, 's2')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    act(() => {
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expect(refused).toHaveBeenCalledWith('s1', 's2', 'Taken')
    expect(onRename).not.toHaveBeenCalled()
    expect(out.querySelector('[data-testid="rename"]')).not.toBeNull()
  })

  it('keepActiveInView scrolls the open tab into the row; wheelScroll turns the wheel into the row\'s scroll', () => {
    function Strip() {
      const [open, setOpen] = useState('s1')
      return (
        <>
          <button type="button" data-testid="go" onClick={() => setOpen('s3')} />
          <Tabs items={items} activeKey={open} onChange={setOpen} keepActiveInView wheelScroll />
        </>
      )
    }
    const out = render(<Strip />)
    const row = layOut(out)
    // The row shows 0–150 of 300.
    row.getBoundingClientRect = () => ({ left: 0, width: 150, right: 150, top: 0, bottom: 20, height: 20, x: 0, y: 0, toJSON: () => ({}) })
    Object.defineProperty(row, 'scrollWidth', { configurable: true, value: 300 })
    Object.defineProperty(row, 'clientWidth', { configurable: true, value: 150 })
    act(() => out.querySelector<HTMLElement>('[data-testid="go"]')!.click())
    expect(row.scrollLeft).toBe(150)
    row.scrollLeft = 0
    const wheel = new WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true })
    act(() => {
      row.dispatchEvent(wheel)
    })
    expect(row.scrollLeft).toBe(40)
    expect(wheel.defaultPrevented).toBe(true)
  })

  it('dropBand inlineFrom row: the row\'s empty end takes the drop, only past the row is none (Sheet UI-C29)', () => {
    const onReorder = vi.fn()
    const out = render(<Tabs items={items} activeKey="s1" onReorder={onReorder} dragPreview="mark" dropBand={{ block: 12, inline: 0, inlineFrom: 'row' }} testId="strip" />)
    const row = layOut(out)
    row.getBoundingClientRect = () => ({ left: 0, width: 400, right: 400, top: 0, bottom: 20, height: 20, x: 0, y: 0, toJSON: () => ({}) })
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(310)
    moveTo(320)
    expect(out.querySelector('[data-testid="strip"]')!.hasAttribute('data-drop')).toBe(false)
    release(320)
    expect(onReorder).toHaveBeenCalledWith('s1', 2)
    onReorder.mockClear()
    press(out.querySelector('[data-testid="s1"]')!, 50)
    moveTo(420)
    expect(out.querySelector('[data-testid="strip"]')!.getAttribute('data-drop')).toBe('none')
    release(420)
    expect(onReorder).not.toHaveBeenCalled()
  })
})

describe('Tabs manual activation and Escape', () => {
  const items = ['p1', 'p2', 'p3'].map((key) => ({ key, label: key, testId: key }))
  it('activation="manual": the arrows move the focus only; Enter opens; Escape hands the keys back', () => {
    const changed: string[] = []
    const escaped = vi.fn()
    function Pages() {
      const [open, setOpen] = useState('p1')
      return (
        <Tabs
          items={items}
          activeKey={open}
          activation="manual"
          onChange={(key) => {
            changed.push(key)
            setOpen(key)
          }}
          onEscape={escaped}
        />
      )
    }
    const out = render(<Pages />)
    const tab = (key: string) => out.querySelector<HTMLElement>(`[data-testid="${key}"]`)!
    const keyOn = (name: string) =>
      act(() => {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
      })
    act(() => tab('p1').focus())
    keyOn('ArrowRight')
    expect(document.activeElement).toBe(tab('p2'))
    keyOn('ArrowRight')
    expect(document.activeElement).toBe(tab('p3'))
    expect(changed).toEqual([])
    // Enter on a button is its click.
    act(() => tab('p3').click())
    expect(changed).toEqual(['p3'])
    keyOn('Home')
    expect(document.activeElement).toBe(tab('p1'))
    expect(changed).toEqual(['p3'])
    keyOn('Escape')
    expect(escaped).toHaveBeenCalledWith('p1', expect.anything())
  })

  it('by default the arrows still open the tab they reach', () => {
    const changed: string[] = []
    const out = render(<Tabs items={items} defaultActiveKey="p1" onChange={(key) => changed.push(key)} />)
    const first = out.querySelector<HTMLElement>('[data-testid="p1"]')!
    act(() => first.focus())
    act(() => {
      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    })
    expect(changed).toEqual(['p2'])
  })
})

// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContextMenu, MenuButton, MenuItem, MenuSeparator, type ContextMenuPoint } from './ui'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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
}

/** A row that opens its menu where it is right-clicked, as a Layers panel row does. */
function Row({ onRename, onDelete }: { onRename: () => void; onDelete: () => void }) {
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  return (
    <>
      <div
        data-testid="row"
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        Layer 1
      </div>
      <button type="button" data-testid="outside">
        Outside
      </button>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Layer" testId="menu">
        <MenuItem label="Rename" onSelect={onRename} testId="rename" uiId="control:layers.rename" />
        <MenuSeparator />
        <MenuItem label="Delete" onSelect={onDelete} testId="delete" disabled />
      </ContextMenu>
    </>
  )
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)

/** A key as a person presses it: on whatever has the focus. */
function pressKey(key: string) {
  act(() => {
    ;(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

function rightClick(element: HTMLElement, x: number, y: number) {
  act(() => {
    element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }))
  })
}

describe('ContextMenu', () => {
  it('opens at the point, as a menu of its items, and draws nothing while closed', () => {
    render(<Row onRename={vi.fn()} onDelete={vi.fn()} />)
    expect(find('menu')).toBeNull()
    rightClick(find('row')!, 40, 60)
    const menu = find('menu')!
    expect(menu.getAttribute('role')).toBe('menu')
    expect(menu.getAttribute('aria-label')).toBe('Layer')
    expect(menu.style.left).toBe('40px')
    expect(menu.style.top).toBe('60px')
    expect(find('rename')?.getAttribute('data-kit-ui-id')).toBe('control:layers.rename')
    expect((find('delete') as HTMLButtonElement).disabled).toBe(true)
  })

  it('keeps itself inside the window', () => {
    render(<Row onRename={vi.fn()} onDelete={vi.fn()} />)
    rightClick(find('row')!, window.innerWidth + 500, window.innerHeight + 500)
    const menu = find('menu')!
    expect(Number.parseFloat(menu.style.left)).toBeLessThanOrEqual(window.innerWidth)
    expect(Number.parseFloat(menu.style.top)).toBeLessThanOrEqual(window.innerHeight)
  })

  it('moves back inside the window when it grows after opening', () => {
    const observers: Array<() => void> = []
    const Original = globalThis.ResizeObserver
    globalThis.ResizeObserver = class {
      constructor(callback: () => void) {
        observers.push(callback)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
    try {
      render(<Row onRename={vi.fn()} onDelete={vi.fn()} />)
      rightClick(find('row')!, window.innerWidth - 220, 10)
      const menu = find('menu')!
      Object.defineProperty(menu, 'offsetWidth', { configurable: true, value: 200 })
      act(() => observers.forEach((callback) => callback()))
      expect(menu.style.left).toBe(`${window.innerWidth - 220}px`)
      // Its rows widen it by 40 px: it moves left to stay 4 px inside.
      Object.defineProperty(menu, 'offsetWidth', { configurable: true, value: 240 })
      act(() => observers.forEach((callback) => callback()))
      expect(menu.style.left).toBe(`${window.innerWidth - 244}px`)
    } finally {
      globalThis.ResizeObserver = Original
    }
  })

  it('runs a chosen item once and closes', () => {
    const onRename = vi.fn()
    render(<Row onRename={onRename} onDelete={vi.fn()} />)
    rightClick(find('row')!, 10, 10)
    act(() => find('rename')!.click())
    expect(onRename).toHaveBeenCalledTimes(1)
    expect(find('menu')).toBeNull()
  })

  it('closes on Escape and on a press outside it, but not on a press inside it', () => {
    render(<Row onRename={vi.fn()} onDelete={vi.fn()} />)
    rightClick(find('row')!, 10, 10)
    act(() => {
      find('menu')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    })
    expect(find('menu')).not.toBeNull()
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(find('menu')).toBeNull()
    rightClick(find('row')!, 10, 10)
    act(() => {
      find('outside')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    })
    expect(find('menu')).toBeNull()
  })

  it('focuses its first enabled row and moves through the rows with the arrow keys', () => {
    render(<Row onRename={vi.fn()} onDelete={vi.fn()} />)
    rightClick(find('row')!, 10, 10)
    expect(document.activeElement).toBe(find('rename'))
    // Delete is disabled: Down wraps back to Rename, the only enabled row.
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('rename'))
    pressKey('End')
    expect(document.activeElement).toBe(find('rename'))
  })

  it('gives the focus back to what had it, after Escape or a choice', () => {
    render(<Row onRename={vi.fn()} onDelete={vi.fn()} />)
    const outside = find('outside')!
    act(() => outside.focus())
    rightClick(find('row')!, 10, 10)
    expect(document.activeElement).toBe(find('rename'))
    pressKey('Escape')
    expect(find('menu')).toBeNull()
    expect(document.activeElement).toBe(outside)
    rightClick(find('row')!, 10, 10)
    act(() => find('rename')!.click())
    expect(document.activeElement).toBe(outside)
  })
})

/** A right-click menu whose Order row opens a second menu in its place, as CAD's Draw Order does. */
function MenuWithSubmenu({ onFront }: { onFront: () => void }) {
  const [menu, setMenu] = useState<{ at: ContextMenuPoint; rows: 'layer' | 'order' } | null>(null)
  return (
    <>
      <div data-testid="row" onContextMenu={(event) => setMenu({ at: { x: event.clientX, y: event.clientY }, rows: 'layer' })}>
        Layer 1
      </div>
      <ContextMenu key={menu?.rows} at={menu?.at ?? null} onClose={() => setMenu(null)} testId={`menu-${menu?.rows}`}>
        {menu?.rows === 'order' ? (
          <MenuItem label="Bring to front" onSelect={onFront} testId="front" />
        ) : (
          <>
            <MenuItem label="Rename" onSelect={() => {}} testId="rename" />
            <MenuItem label="Order" submenu onSelect={() => menu && setMenu({ ...menu, rows: 'order' })} testId="order" />
            <MenuItem label="Recent" submenu disabled onSelect={() => {}} testId="recent" />
          </>
        )}
      </ContextMenu>
    </>
  )
}

describe('MenuItem text', () => {
  it("a row's label draws no box of its own, so WebKit's innerText of a row without a shortcut does not end with a line break", () => {
    // WebKit's innerText puts a line break after every block-level box (each flex item of a row),
    // the last one too while anything is drawn after the row; a label without a box is plain text.
    const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
    const at = css.indexOf('.kui-menu-item-label {')
    expect(at).toBeGreaterThan(-1)
    expect(css.slice(at, css.indexOf('}', at))).toMatch(/display:\s*contents/)
    render(
      <ContextMenu at={{ x: 0, y: 0 }} onClose={() => {}}>
        <MenuItem label="Insert row above" onSelect={() => {}} testId="above" />
      </ContextMenu>,
    )
    const label = find('above')!.querySelector('.kui-menu-item-label')!
    expect(label.textContent).toBe('Insert row above')
    expect(label.children).toHaveLength(0)
  })
})

describe('MenuItem submenu', () => {
  it('marks a row that opens a menu with a trailing chevron and aria-haspopup, and leaves other rows as they were', () => {
    render(<MenuWithSubmenu onFront={vi.fn()} />)
    rightClick(find('row')!, 30, 40)
    const order = find('order')!
    expect(order.getAttribute('role')).toBe('menuitem')
    expect(order.getAttribute('aria-haspopup')).toBe('menu')
    // The row cannot be seen while its menu is open (that menu takes this one's place): no aria-expanded.
    expect(order.hasAttribute('aria-expanded')).toBe(false)
    const chevron = order.lastElementChild!
    expect(chevron.tagName.toLowerCase()).toBe('svg')
    expect(chevron.classList.contains('kui-menu-item-submenu')).toBe(true)
    expect(chevron.getAttribute('aria-hidden')).toBe('true')
    expect(order.textContent).toBe('Order')
    // Disabled, it keeps its chevron, dimmed with the row (the row's own opacity).
    const recent = find('recent') as HTMLButtonElement
    expect(recent.disabled).toBe(true)
    expect(recent.querySelector('.kui-menu-item-submenu')).not.toBeNull()
    // A row without the prop has neither.
    const rename = find('rename')!
    expect(rename.hasAttribute('aria-haspopup')).toBe(false)
    expect(rename.querySelector('.kui-menu-item-submenu')).toBeNull()
  })

  it('opens the next menu in its place on a click, and the next menu takes the focus', () => {
    const onFront = vi.fn()
    render(<MenuWithSubmenu onFront={onFront} />)
    rightClick(find('row')!, 30, 40)
    act(() => find('order')!.click())
    expect(find('menu-layer')).toBeNull()
    const next = find('menu-order')!
    expect(next.style.left).toBe('30px')
    expect(next.style.top).toBe('40px')
    expect(document.activeElement).toBe(find('front'))
    act(() => find('front')!.click())
    expect(onFront).toHaveBeenCalledTimes(1)
    expect(find('menu-order')).toBeNull()
  })

  it('opens the next menu with Right from the keyboard; Right on another row does nothing', () => {
    render(<MenuWithSubmenu onFront={vi.fn()} />)
    rightClick(find('row')!, 30, 40)
    expect(document.activeElement).toBe(find('rename'))
    pressKey('ArrowRight')
    expect(find('menu-layer')).not.toBeNull()
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('order'))
    pressKey('ArrowRight')
    expect(find('menu-layer')).toBeNull()
    expect(document.activeElement).toBe(find('front'))
  })
})

describe('MenuButton', () => {
  it("is entered by keyboard and shares the context menu's closing", () => {
    render(
      <>
        <MenuButton trigger={({ toggle }) => <button type="button" data-testid="open" onClick={toggle}>Open</button>}>
          <MenuItem label="One" onSelect={vi.fn()} testId="one" />
          <MenuItem label="Two" onSelect={vi.fn()} testId="two" />
        </MenuButton>
        <button type="button" data-testid="elsewhere">Elsewhere</button>
      </>,
    )
    const open = find('open')!
    act(() => open.focus())
    act(() => open.click())
    // The menu takes the focus; the arrows land where a person's keys do.
    expect(document.activeElement).toBe(find('one'))
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('two'))
    pressKey('Escape')
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement).toBe(open)
    act(() => open.click())
    act(() => {
      find('elsewhere')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    })
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })

  it('with placement "auto", opens above its button when the room below is too small, and below otherwise', () => {
    const rect = HTMLElement.prototype.getBoundingClientRect
    const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')
    const inner = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 })
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 200 })
    let buttonTop = 650
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.dataset.testid === 'open') return { left: 10, right: 40, top: buttonTop, bottom: buttonTop + 22, width: 30, height: 22, x: 10, y: buttonTop, toJSON: () => ({}) } as DOMRect
      return rect.call(this)
    }
    try {
      const menu = (placement?: 'below' | 'auto') => (
        <MenuButton placement={placement} trigger={({ toggle }) => <button type="button" data-testid="open" onClick={toggle}>Open</button>}>
          <MenuItem label="One" onSelect={vi.fn()} testId="one" />
        </MenuButton>
      )
      render(menu('auto'))
      act(() => find('open')!.click())
      const above = document.querySelector<HTMLElement>('[role="menu"]')!
      expect(parseFloat(above.style.top)).toBe(650 - 4 - 200)
      act(() => find('open')!.click())
      for (const root of roots) act(() => root.unmount())
      roots = []
      // Without it, the menu keeps opening below, however little room there is.
      render(menu())
      act(() => find('open')!.click())
      expect(parseFloat(document.querySelector<HTMLElement>('[role="menu"]')!.style.top)).toBe(650 + 22 + 4)
      for (const root of roots) act(() => root.unmount())
      roots = []
      // With room below, "auto" opens below too.
      buttonTop = 100
      render(menu('auto'))
      act(() => find('open')!.click())
      expect(parseFloat(document.querySelector<HTMLElement>('[role="menu"]')!.style.top)).toBe(100 + 22 + 4)
    } finally {
      HTMLElement.prototype.getBoundingClientRect = rect
      if (height) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', height)
      else delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: inner })
    }
  })

  it('opened above, sits on its button by its whole height, borders included', () => {
    const rect = HTMLElement.prototype.getBoundingClientRect
    const scroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight')
    const offset = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')
    const inner = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 })
    // Its content is 200 px; with its 1 px borders the menu is 202 px tall.
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => 200 })
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 202 })
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.dataset.testid === 'open') return { left: 10, right: 40, top: 650, bottom: 672, width: 30, height: 22, x: 10, y: 650, toJSON: () => ({}) } as DOMRect
      return rect.call(this)
    }
    try {
      render(
        <MenuButton placement="auto" trigger={({ toggle }) => <button type="button" data-testid="open" onClick={toggle}>Open</button>}>
          <MenuItem label="One" onSelect={vi.fn()} testId="one" />
        </MenuButton>,
      )
      act(() => find('open')!.click())
      expect(parseFloat(document.querySelector<HTMLElement>('[role="menu"]')!.style.top)).toBe(650 - 4 - 202)
    } finally {
      HTMLElement.prototype.getBoundingClientRect = rect
      for (const [name, descriptor] of [['scrollHeight', scroll], ['offsetHeight', offset]] as const) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
        else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name]
      }
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: inner })
    }
  })
})

describe('menu rows for a multi-choice list', () => {
  const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)

  it('a keepOpen row chooses and leaves the menu open; other rows still close it', () => {
    function Fields() {
      const [shown, setShown] = useState(['Name'])
      const toggle = (name: string) => setShown((now) => (now.includes(name) ? now.filter((one) => one !== name) : [...now, name]))
      return (
        <MenuButton menuTestId="fields" trigger={({ toggle: open }) => <button type="button" data-testid="open" onClick={open}>Fields</button>}>
          {['Name', 'Status', 'Owner'].map((name) => (
            <MenuItem key={name} label={name} checked={shown.includes(name)} keepOpen onSelect={() => toggle(name)} testId={`field-${name}`} />
          ))}
          <MenuItem label="Done" onSelect={() => {}} testId="done" />
        </MenuButton>
      )
    }
    render(<Fields />)
    act(() => find('open')!.click())
    act(() => find('field-Status')!.click())
    expect(find('fields')).not.toBeNull()
    expect(find('field-Status')!.getAttribute('aria-checked')).toBe('true')
    expect(find('field-Status')!.hasAttribute('data-keep-open')).toBe(true)
    act(() => find('field-Name')!.click())
    expect(find('field-Name')!.getAttribute('aria-checked')).toBe('false')
    act(() => find('done')!.click())
    expect(find('fields')).toBeNull()
  })

  it('a keepOpen row in a ContextMenu does not close it either', () => {
    const onClose = vi.fn()
    render(
      <ContextMenu at={{ x: 0, y: 0 }} onClose={onClose}>
        <MenuItem label="Bold" checked={false} keepOpen onSelect={() => {}} testId="bold" />
      </ContextMenu>,
    )
    act(() => find('bold')!.click())
    expect(onClose).not.toHaveBeenCalled()
  })

  it('draws a kit lead before the label, and passes data-* on a row and on the menu', () => {
    render(
      <ContextMenu at={{ x: 0, y: 0 }} onClose={() => {}} testId="menu" data-view="kanban">
        <MenuItem label="Done" lead={<span data-testid="dot" style={{ background: '#2f9e44' }} />} data-status="done" data-count={3} onSelect={() => {}} testId="done" />
      </ContextMenu>,
    )
    const row = find('done')!
    const lead = row.querySelector('.kui-menu-item-lead')!
    expect(lead.querySelector('[data-testid="dot"]')).not.toBeNull()
    expect(lead.nextElementSibling!.className).toBe('kui-menu-item-label')
    expect(row.dataset.status).toBe('done')
    expect(row.dataset.count).toBe('3')
    expect(find('menu')!.dataset.view).toBe('kanban')
  })
})

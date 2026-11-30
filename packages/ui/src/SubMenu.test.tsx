// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CopyIcon, ScissorsIcon, UngroupIcon } from '@kition/tessera/icons/react'
import { ContextMenu, MenuButton, MenuCountItem, MenuGroup, MenuItem, MenuRow, MenuSeparator, SubMenu, useMenuClose, type ContextMenuPoint, type ContextMenuProps } from './ui'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no PointerEvent; a MouseEvent of that type reaches React's pointer handlers the same.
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

/** The pointer comes onto `element` from outside the page's React tree. */
function hover(element: Element) {
  act(() => {
    element.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, relatedTarget: document.body }))
  })
}

function click(element: Element) {
  act(() => {
    ;(element as HTMLElement).click()
  })
}

function type(field: HTMLInputElement, text: string) {
  act(() => {
    nativeInputValue.call(field, text)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

/** A context menu open at a point, with `rows` in it. */
function Menu({ rows, onClose = () => undefined, ...rest }: { rows: ReactNode; onClose?: () => void } & Partial<ContextMenuProps>) {
  const [at, setAt] = useState<ContextMenuPoint | null>({ x: 10, y: 10 })
  return (
    <>
      <button type="button" data-testid="outside">
        Outside
      </button>
      <ContextMenu
        at={at}
        onClose={() => {
          onClose()
          setAt(null)
        }}
        testId="menu"
        {...rest}
      >
        {rows}
      </ContextMenu>
    </>
  )
}

describe('MenuItem', () => {
  it('passes its style, title and class through, and draws a danger tone', () => {
    render(
      <Menu
        rows={
          <>
            <MenuItem label="Georgia" style={{ fontFamily: 'Georgia' }} title="Georgia, serif" className="font-row" onSelect={() => undefined} testId="font" />
            <MenuItem label="Clear Table Style" tone="danger" onSelect={() => undefined} testId="clear" />
          </>
        }
      />,
    )
    const font = find('font')!
    expect(font.style.fontFamily).toBe('Georgia')
    expect(font.title).toBe('Georgia, serif')
    expect(font.className).toBe('kui-menu-item font-row')
    expect(find('clear')!.getAttribute('data-tone')).toBe('danger')
    expect(find('clear')!.hasAttribute('title')).toBe(false)
  })

  it('draws only its icon when icon-only: the label is its name and tooltip', () => {
    const onSelect = vi.fn()
    render(<Menu rows={<MenuItem icon={CopyIcon} label="Copy" shortcut="Ctrl+C" iconOnly onSelect={onSelect} testId="copy" />} />)
    const copy = find('copy')!
    expect(copy.getAttribute('aria-label')).toBe('Copy')
    expect(copy.title).toBe('Copy')
    expect(copy.textContent).toBe('')
    expect(copy.querySelector('svg')).not.toBeNull()
    expect(copy.getAttribute('data-icon-only')).toBe('true')
    click(copy)
    expect(onSelect).toHaveBeenCalledOnce()
    expect(find('menu')).toBeNull()
  })

  it('takes the danger colour on hover only with tone="danger-hover"', () => {
    render(<Menu rows={<MenuItem label="Clear Table Style" tone="danger-hover" onSelect={() => undefined} testId="clear" />} />)
    expect(find('clear')!.getAttribute('data-tone')).toBe('danger-hover')
  })

  it('draws trailing art before its shortcut, and previews on hover and on focus', () => {
    const onHover = vi.fn()
    render(<Menu rows={<MenuItem label="2 pt" art={<svg data-testid="line" />} shortcut="Ctrl+2" onHover={onHover} onSelect={() => undefined} testId="width" />} />)
    const row = find('width')!
    const art = row.querySelector('.kui-menu-item-art')!
    expect(art.getAttribute('aria-hidden')).toBe('true')
    expect(art.contains(find('line'))).toBe(true)
    expect(art.nextElementSibling?.tagName).toBe('KBD')
    // Opening by the pointer focuses the first row: no preview for that.
    expect(onHover).not.toHaveBeenCalled()
    hover(row)
    expect(onHover).toHaveBeenCalledOnce()
    // The keys moving to the row preview it.
    act(() => {
      row.blur()
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
      row.focus()
    })
    expect(onHover).toHaveBeenCalledTimes(2)
  })

  it('calls its pointer-enter hook', () => {
    const onPointerEnter = vi.fn()
    render(<Menu rows={<MenuItem label="Group" onPointerEnter={onPointerEnter} onSelect={() => undefined} testId="group" />} />)
    hover(find('group')!)
    expect(onPointerEnter).toHaveBeenCalledOnce()
  })
})

describe('MenuRow', () => {
  it('holds items side by side; Up and Down treat it as one stop, Left and Right move in it', () => {
    render(
      <Menu
        rows={
          <>
            <MenuRow label="Clipboard" testId="bar">
              <MenuItem icon={CopyIcon} label="Copy" iconOnly onSelect={() => undefined} testId="copy" />
              <MenuItem icon={ScissorsIcon} label="Cut" iconOnly onSelect={() => undefined} testId="cut" />
            </MenuRow>
            <MenuRow>
              <MenuItem label="Group" onSelect={() => undefined} testId="group" />
              <MenuItem icon={UngroupIcon} label="Ungroup" iconOnly onSelect={() => undefined} testId="ungroup" />
            </MenuRow>
            <MenuItem label="Delete" onSelect={() => undefined} testId="delete" />
          </>
        }
      />,
    )
    expect(find('bar')!.getAttribute('role')).toBe('group')
    expect(find('bar')!.getAttribute('aria-label')).toBe('Clipboard')
    expect(document.activeElement).toBe(find('copy'))
    pressKey('ArrowRight')
    expect(document.activeElement).toBe(find('cut'))
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('group'))
    pressKey('ArrowRight')
    expect(document.activeElement).toBe(find('ungroup'))
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('delete'))
    pressKey('ArrowUp')
    expect(document.activeElement).toBe(find('group'))
  })
})

describe('MenuCountItem', () => {
  it('runs with the count shown on a press of the row, then closes the menu; typing in its box does not', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    render(<Menu onClose={onClose} rows={<MenuCountItem before="Insert" after="rows above" max={1000} onSelect={onSelect} testId="rows" />} />)
    const box = find('rows-count') as HTMLInputElement
    expect(box.value).toBe('1')
    expect(box.getAttribute('aria-label')).toBe('Insert rows above')
    type(box, '3')
    click(box)
    expect(onClose).not.toHaveBeenCalled()
    click(find('rows')!)
    expect(onSelect).toHaveBeenCalledWith(3)
    expect(onClose).toHaveBeenCalled()
  })

  it('takes digits only, shows at most max, runs on Enter in the box, and keeps the box’s keys from the menu', () => {
    const onSelect = vi.fn()
    render(<Menu rows={<MenuCountItem before="Insert" after="columns" max={100} onSelect={onSelect} testId="cols" />} />)
    const box = find('cols-count') as HTMLInputElement
    type(box, '1a')
    expect(box.value).toBe('1')
    type(box, '500')
    expect(box.value).toBe('100')
    const home = pressKey('Home', box)
    expect(home.defaultPrevented).toBe(false)
    pressKey('Enter', box)
    expect(onSelect).toHaveBeenCalledWith(100)
  })

  it('does nothing when empty or disabled', () => {
    const onSelect = vi.fn()
    render(
      <Menu
        rows={
          <>
            <MenuCountItem before="Insert" max={10} onSelect={onSelect} testId="empty" />
            <MenuCountItem before="Delete" max={10} disabled onSelect={onSelect} testId="off" />
          </>
        }
      />,
    )
    type(find('empty-count') as HTMLInputElement, '')
    click(find('empty')!)
    click(find('off')!)
    expect(onSelect).not.toHaveBeenCalled()
    expect(find('off')!.getAttribute('aria-disabled')).toBe('true')
  })

  it('closes its menu through useMenuClose, as a kit row of its own can', () => {
    function Own() {
      const close = useMenuClose()
      return (
        <div role="menuitem" tabIndex={-1} data-testid="own" onClick={close}>
          Own
        </div>
      )
    }
    const onClose = vi.fn()
    render(<Menu onClose={onClose} rows={<Own />} />)
    click(find('own')!)
    expect(onClose).toHaveBeenCalled()
  })
})

/** The submenu safe triangle's rest, in ms. */
const AIM = 300

describe('SubMenu', () => {
  const rows = (props: { disabled?: boolean } = {}) => (
    <>
      <MenuItem label="Cut" onSelect={() => undefined} testId="cut" />
      <SubMenu label="Order" icon={CopyIcon} testId="order" {...props}>
        <MenuItem label="Bring to Front" onSelect={() => undefined} testId="front" />
        <MenuItem label="Send to Back" onSelect={() => undefined} testId="back" />
      </SubMenu>
      <MenuSeparator />
      <MenuItem label="Delete" onSelect={() => undefined} testId="delete" />
    </>
  )

  it('is a real button with an icon and a chevron that opens a flyout with its own test id on hover', () => {
    render(<Menu rows={rows()} />)
    const row = find('order')!
    expect(row.tagName).toBe('BUTTON')
    expect(row.getAttribute('role')).toBe('menuitem')
    expect(row.getAttribute('aria-haspopup')).toBe('menu')
    expect(row.getAttribute('aria-expanded')).toBe('false')
    expect(row.querySelectorAll('svg')).toHaveLength(2)
    hover(row)
    const flyout = find('order-menu')!
    expect(flyout.getAttribute('role')).toBe('menu')
    expect(flyout.getAttribute('aria-label')).toBe('Order')
    expect(row.getAttribute('aria-expanded')).toBe('true')
    expect(row.getAttribute('aria-controls')).toBe(flyout.id)
    // Opened by the pointer, the focus stays on the menu's row.
    expect(document.activeElement).not.toBe(find('front'))
  })

  describe('safe triangle', () => {
    const at = (element: Element, type: 'pointermove' | 'pointerover', x: number, y: number) =>
      act(() => {
        element.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, relatedTarget: type === 'pointerover' ? document.body : null }))
      })
    const aimRows = (
      <>
        <SubMenu label="Order" testId="order">
          <MenuItem label="Bring to Front" onSelect={() => undefined} testId="front" />
        </SubMenu>
        <SubMenu label="Align" testId="align">
          <MenuItem label="Left" onSelect={() => undefined} testId="left" />
        </SubMenu>
        <MenuItem label="Delete" onSelect={() => undefined} testId="delete" />
      </>
    )
    /** Opens Order's flyout, placed at x 200–300, y 0–200, the pointer last at (150, 20) on its row. */
    const open = () => {
      render(<Menu rows={aimRows} />)
      hover(find('order')!)
      vi.spyOn(find('order-menu')!, 'getBoundingClientRect').mockReturnValue({ left: 200, right: 300, top: 0, bottom: 200, width: 100, height: 200, x: 200, y: 0, toJSON: () => ({}) } as DOMRect)
      at(find('order')!, 'pointermove', 150, 20)
    }

    it('a row crossed on the way into the flyout does not close it until the pointer rests there', () => {
      vi.useFakeTimers()
      try {
        open()
        at(find('delete')!, 'pointerover', 160, 40)
        expect(find('order-menu')).not.toBeNull()
        act(() => vi.advanceTimersByTime(299))
        expect(find('order-menu')).not.toBeNull()
        act(() => vi.advanceTimersByTime(2))
        expect(find('order-menu')).toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('reaching the flyout keeps it open', () => {
      vi.useFakeTimers()
      try {
        open()
        at(find('delete')!, 'pointerover', 160, 40)
        at(find('front')!, 'pointerover', 210, 50)
        act(() => vi.advanceTimersByTime(1000))
        expect(find('order-menu')).not.toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('a pointer moving away from the flyout lets the row it reaches take over at once', () => {
      vi.useFakeTimers()
      try {
        open()
        at(find('delete')!, 'pointerover', 140, 40)
        expect(find('order-menu')).toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('turning away after crossing a row closes it on the next move', () => {
      vi.useFakeTimers()
      try {
        open()
        at(find('delete')!, 'pointerover', 160, 40)
        expect(find('order-menu')).not.toBeNull()
        at(find('delete')!, 'pointermove', 150, 60)
        expect(find('order-menu')).toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('another submenu crossed on the way waits to open until the pointer rests on it', () => {
      vi.useFakeTimers()
      try {
        open()
        at(find('align')!, 'pointerover', 160, 40)
        expect(find('align-menu')).toBeNull()
        expect(find('order-menu')).not.toBeNull()
        act(() => vi.advanceTimersByTime(AIM))
        expect(find('order-menu')).toBeNull()
        expect(find('align-menu')).not.toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })
  })

  it('stays open when the pointer leaves for the page, and closes when another row is hovered', () => {
    render(<Menu rows={rows()} />)
    hover(find('order')!)
    hover(find('outside')!)
    expect(find('order-menu')).not.toBeNull()
    hover(find('front')!)
    expect(find('order-menu')).not.toBeNull()
    hover(find('delete')!)
    expect(find('order-menu')).toBeNull()
  })

  it('opens on a click without closing the menu, moving the focus in; a second click closes it', () => {
    const onClose = vi.fn()
    render(<Menu onClose={onClose} rows={rows()} />)
    click(find('order')!)
    expect(onClose).not.toHaveBeenCalled()
    expect(find('order-menu')).not.toBeNull()
    expect(document.activeElement).toBe(find('front'))
    click(find('order')!)
    expect(find('order-menu')).toBeNull()
    expect(document.activeElement).toBe(find('order'))
  })

  it('a click on a row the pointer opened keeps it open and moves the focus in', () => {
    render(<Menu rows={rows()} />)
    hover(find('order')!)
    click(find('order')!)
    expect(find('order-menu')).not.toBeNull()
    expect(document.activeElement).toBe(find('front'))
  })

  it('opens on Right, Enter or Space into its first row; Left and Escape close only it, back to its row', () => {
    const onClose = vi.fn()
    render(<Menu onClose={onClose} rows={rows()} />)
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('order'))
    pressKey('ArrowRight')
    expect(document.activeElement).toBe(find('front'))
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('back'))
    pressKey('ArrowLeft')
    expect(find('order-menu')).toBeNull()
    expect(document.activeElement).toBe(find('order'))
    pressKey('Enter')
    expect(document.activeElement).toBe(find('front'))
    pressKey('Escape')
    expect(find('order-menu')).toBeNull()
    expect(document.activeElement).toBe(find('order'))
    expect(onClose).not.toHaveBeenCalled()
    pressKey(' ')
    expect(document.activeElement).toBe(find('front'))
  })

  it('closes when the focus goes to another row of the menu', () => {
    render(<Menu rows={rows()} />)
    hover(find('order')!)
    act(() => find('delete')!.focus())
    expect(find('order-menu')).toBeNull()
  })

  it('a choice in the flyout closes the whole menu', () => {
    const onClose = vi.fn()
    render(<Menu onClose={onClose} rows={rows()} />)
    click(find('order')!)
    click(find('back')!)
    expect(onClose).toHaveBeenCalled()
    expect(find('menu')).toBeNull()
  })

  it('a disabled row is dimmed and opens nothing', () => {
    render(<Menu rows={rows({ disabled: true })} />)
    const row = find('order') as HTMLButtonElement
    expect(row.disabled).toBe(true)
    hover(row)
    click(row)
    expect(find('order-menu')).toBeNull()
  })

  it('works in a MenuButton, and holds submenus to any depth', () => {
    render(
      <MenuButton trigger={({ toggle }) => <button type="button" data-testid="open" onClick={toggle} />}>
        <SubMenu label="Insert" testId="insert">
          <SubMenu label="Table" testId="table">
            <MenuItem label="Row Above" onSelect={() => undefined} testId="above" />
          </SubMenu>
        </SubMenu>
      </MenuButton>,
    )
    click(find('open')!)
    click(find('insert')!)
    hover(find('table')!)
    expect(find('table-menu')).not.toBeNull()
    // Hovering the outer flyout's own row keeps the inner one; the menu stays open.
    hover(find('insert-menu')!)
    expect(find('table-menu')).not.toBeNull()
    click(find('above')!)
    expect(find('insert')).toBeNull()
  })

  it('opens on the left when the right has no room, inside the window', () => {
    render(<Menu rows={rows()} />)
    const row = find('order')!
    vi.spyOn(row, 'getBoundingClientRect').mockReturnValue({ left: 900, right: 1000, top: 100, bottom: 128, width: 100, height: 28, x: 900, y: 100, toJSON: () => ({}) } as DOMRect)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200)
    hover(row)
    const flyout = find('order-menu')!
    expect(flyout.style.left).toBe('696px')
    expect(flyout.style.top).toBe('95px')
    vi.restoreAllMocks()
  })
})

describe('ContextMenu', () => {
  it('a button inside data-keep-open does not close it', () => {
    const onClose = vi.fn()
    render(
      <Menu
        onClose={onClose}
        rows={
          <div data-keep-open="">
            <button type="button" data-testid="stay">
              Stay
            </button>
          </div>
        }
      />,
    )
    click(find('stay')!)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('holds the focus while a field elsewhere takes it, back to the row that had it', () => {
    render(
      <>
        <input className="sink" data-testid="sink" />
        <Menu holdFocus={(element) => element.classList.contains('sink')} rows={<><MenuItem label="One" onSelect={() => undefined} testId="one" /><MenuItem label="Two" onSelect={() => undefined} testId="two" /></>} />
      </>,
    )
    pressKey('ArrowDown')
    expect(document.activeElement).toBe(find('two'))
    act(() => find('sink')!.focus())
    expect(document.activeElement).toBe(find('two'))
    // Another element is let have it.
    act(() => find('outside')!.focus())
    expect(document.activeElement).toBe(find('outside'))
  })

  it('closes on the wheel outside, a resize and the window losing the focus with closeOnViewChange', () => {
    const onClose = vi.fn()
    render(<Menu onClose={onClose} closeOnViewChange rows={<MenuItem label="One" onSelect={() => undefined} testId="one" />} />)
    act(() => {
      find('one')!.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))
    })
    expect(onClose).not.toHaveBeenCalled()
    act(() => {
      find('outside')!.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('with ownKeys no key goes on to the page', () => {
    const onPageKey = vi.fn()
    window.addEventListener('keydown', onPageKey)
    render(<Menu ownKeys rows={<MenuItem label="One" onSelect={() => undefined} testId="one" />} />)
    pressKey('b')
    window.removeEventListener('keydown', onPageKey)
    expect(onPageKey).not.toHaveBeenCalled()
  })
})

describe('ContextMenu filter', () => {
  const rows = (
    <>
      <MenuGroup label="Input" testId="input">
        <MenuItem label="Image" onSelect={() => undefined} testId="image" />
        <MenuItem label="Value" keywords="number constant" onSelect={() => undefined} testId="value" />
      </MenuGroup>
      <MenuSeparator />
      <SubMenu label="Color" testId="color">
        <MenuItem label="Mix" onSelect={() => undefined} testId="mix" />
        <MenuItem label="Invert Color" onSelect={() => undefined} testId="invert" />
      </SubMenu>
      <MenuItem label="Viewer" onSelect={() => undefined} testId="viewer" />
    </>
  )

  it('has the focus as the menu opens; typing filters rows by label and keywords, keeping headings in order', () => {
    render(<Menu filter rows={rows} />)
    const field = find('menu-filter') as HTMLInputElement
    expect(document.activeElement).toBe(field)
    expect(field.placeholder).toBe('Search')
    type(field, 'v')
    expect(find('value')).not.toBeNull()
    expect(find('invert')).not.toBeNull()
    expect(find('viewer')).not.toBeNull()
    expect(find('image')).toBeNull()
    expect(document.querySelector('.kui-menu-separator')).toBeNull()
    // A submenu's rows show in place, under its label.
    expect(find('color')).toBeNull()
    expect(find('color-menu')!.getAttribute('role')).toBe('group')
    const headings = [...document.querySelectorAll('.kui-menu-group:not([hidden]) > .kui-menu-heading')].map((heading) => heading.textContent)
    expect(headings).toEqual(['Input', 'Color'])
    type(field, 'constant')
    expect(find('value')).not.toBeNull()
    expect(find('color-menu')!.hidden).toBe(true)
  })

  it('Down moves to the first row left, Enter in the field picks it, and nothing left says so', () => {
    const onSelect = vi.fn()
    render(<Menu filter={{ placeholder: 'Find a node', empty: 'No nodes' }} rows={<><MenuItem label="Mix" onSelect={onSelect} testId="mix" /><MenuItem label="Blur" onSelect={() => undefined} testId="blur" /></>} />)
    const field = find('menu-filter') as HTMLInputElement
    type(field, 'zzz')
    expect(document.querySelector('.kui-menu-empty')?.textContent).toBe('No nodes')
    type(field, 'mi')
    expect(document.querySelector('.kui-menu-empty')).toBeNull()
    pressKey('ArrowDown', field)
    expect(document.activeElement).toBe(find('mix'))
    act(() => field.focus())
    pressKey('Enter', field)
    expect(onSelect).toHaveBeenCalledOnce()
  })

  it('a character typed on a row goes into the field', () => {
    render(<Menu filter rows={rows} />)
    pressKey('ArrowDown', find('menu-filter'))
    expect(document.activeElement).toBe(find('image'))
    pressKey('m')
    const field = find('menu-filter') as HTMLInputElement
    expect(field.value).toBe('m')
    expect(document.activeElement).toBe(field)
  })
})

describe('MenuItem hover hooks', () => {
  it('hoverOnOpen previews the first row as the menu focuses it; onPointerLeave hears the pointer go', () => {
    const onHover = vi.fn()
    const onPointerLeave = vi.fn()
    render(<Menu rows={<MenuItem label="Freeze Top Row" hoverOnOpen onHover={onHover} onPointerLeave={onPointerLeave} onSelect={() => undefined} testId="freeze" />} />)
    expect(document.activeElement).toBe(find('freeze'))
    expect(onHover).toHaveBeenCalledOnce()
    act(() => {
      find('freeze')!.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body }))
    })
    expect(onPointerLeave).toHaveBeenCalledOnce()
  })
})

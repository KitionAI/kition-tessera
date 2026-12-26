// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, useRef, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnchoredPanel, PortalLayers, layerCount, placeLayer, useLayer } from './layers'
import { Modal, ModalContent, ModalTitle, Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from './overlays'
import { ContextMenu, Dialog, MenuButton, MenuItem } from './ui'
import { ComboInput } from './ComboInput'
import { DropPanel } from './DropPanel'
import { PreviewDialog } from './PreviewDialog'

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

/** A key as a person presses it: on whatever has the focus. */
function press(key: string, on: Element | null = document.activeElement) {
  act(() => {
    ;(on ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

function pointerDown(element: Element) {
  act(() => {
    element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }))
  })
}

/** Radix listens for outside presses a moment after a layer opens. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5))
  })
}

/** Gives an element a box in the window (jsdom lays nothing out). */
function boxOf(element: Element, box: { left: number; top: number; width: number; height: number }) {
  element.getBoundingClientRect = () => ({ ...box, x: box.left, y: box.top, right: box.left + box.width, bottom: box.top + box.height, toJSON: () => box }) as DOMRect
}

describe('placeLayer', () => {
  const view = { width: 800, height: 600 }
  const anchor = { left: 100, top: 100, right: 180, bottom: 124 }

  it('opens below at the start, with the room below as its height', () => {
    expect(placeLayer(anchor, { width: 200, height: 100 }, {}, view)).toEqual({ left: 100, top: 128, side: 'below', maxHeight: 600 - 8 - 128 })
  })

  it('flips above when it does not fit below and there is more room above', () => {
    const low = { left: 100, top: 500, right: 180, bottom: 524 }
    const placed = placeLayer(low, { width: 200, height: 200 }, {}, view)
    expect(placed.side).toBe('above')
    expect(placed.top).toBe(500 - 4 - 200)
    expect(placeLayer(low, { width: 200, height: 200 }, { flip: false }, view).side).toBe('below')
  })

  it('lines up its end with the anchor when its start would leave the window', () => {
    const right = { left: 700, top: 100, right: 780, bottom: 124 }
    expect(placeLayer(right, { width: 200, height: 50 }, {}, view).left).toBe(780 - 200)
    expect(placeLayer(anchor, { width: 40, height: 50 }, { align: 'center' }, view).left).toBe(120)
    expect(placeLayer(anchor, { width: 40, height: 50 }, { align: 'end' }, view).left).toBe(140)
  })

  it('opens beside the anchor at the end or the start, flipping when the end has no room', () => {
    expect(placeLayer(anchor, { width: 100, height: 50 }, { side: 'end', offset: 2 }, view)).toMatchObject({ left: 182, top: 100, side: 'end' })
    expect(placeLayer({ left: 700, top: 100, right: 780, bottom: 124 }, { width: 100, height: 50 }, { side: 'end' }, view)).toMatchObject({ left: 596, side: 'start' })
    expect(placeLayer(anchor, { width: 50, height: 50 }, { side: 'start', align: 'end' }, view)).toMatchObject({ left: 46, top: 74 })
  })
})

/** A button that opens an anchored menu of two rows, drawn at the end of the page. */
function Anchored({ onClosed, returnFocus }: { onClosed?: () => void; returnFocus?: () => HTMLElement | null }) {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <div style={{ transform: 'scale(0.5)' }} data-testid="scaled">
      <button ref={button} type="button" data-testid="trigger" onClick={() => setOpen((was) => !was)}>
        Fill
      </button>
      <ContextMenu
        anchor={open ? button : null}
        onClose={() => {
          setOpen(false)
          onClosed?.()
        }}
        side="below"
        offset={0}
        minWidth={120}
        maxHeight={90}
        portal
        returnFocus={returnFocus}
        testId="menu"
      >
        <MenuItem label="Solid" onSelect={() => {}} testId="solid" />
        <MenuItem label="Gradient" onSelect={() => {}} testId="gradient" />
      </ContextMenu>
    </div>
  )
}

describe('ContextMenu opened from an element', () => {
  it('opens under its anchor, drawn at the end of the page, as wide and tall as asked', () => {
    render(<Anchored />)
    boxOf(find('trigger')!, { left: 40, top: 30, width: 60, height: 24 })
    act(() => find('trigger')!.click())
    const menu = find('menu')!
    expect(find('scaled')!.contains(menu)).toBe(false)
    expect(menu.parentElement?.classList.contains('kui-layer')).toBe(true)
    expect(menu.parentElement?.parentElement).toBe(document.body)
    expect(menu.style.left).toBe('40px')
    expect(menu.style.top).toBe('54px')
    expect(menu.style.minWidth).toBe('120px')
    expect(menu.style.maxHeight).toBe('90px')
    expect(document.activeElement).toBe(find('solid'))
  })

  it('takes a press on its anchor as the anchor’s: the anchor’s click closes it, once', () => {
    const onClosed = vi.fn()
    render(<Anchored onClosed={onClosed} />)
    act(() => find('trigger')!.click())
    pointerDown(find('trigger')!)
    expect(find('menu')).not.toBeNull()
    act(() => find('trigger')!.click())
    expect(find('menu')).toBeNull()
    expect(onClosed).not.toHaveBeenCalled()
    act(() => find('trigger')!.click())
    pointerDown(document.body)
    expect(find('menu')).toBeNull()
    expect(onClosed).toHaveBeenCalledTimes(1)
  })

  it('gives the keyboard where returnFocus says as it closes', () => {
    const canvas = document.createElement('div')
    canvas.tabIndex = 0
    document.body.append(canvas)
    render(<Anchored returnFocus={() => canvas} />)
    act(() => find('trigger')!.click())
    expect(document.activeElement).toBe(find('solid'))
    press('Escape')
    expect(find('menu')).toBeNull()
    expect(document.activeElement).toBe(canvas)
  })
})

describe('MenuButton', () => {
  it('can be held open by the kit, names its menu, and opens anchored at the end of the page', () => {
    const onOpenChange = vi.fn()
    function Held() {
      const [open, setOpen] = useState(false)
      return (
        <MenuButton
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next)
            setOpen(next)
          }}
          menuTestId="zoom-menu"
          label="Zoom"
          portal
          align="end"
          trigger={({ open: shown, toggle }) => (
            <button type="button" data-testid="zoom" aria-expanded={shown} onClick={toggle}>
              100%
            </button>
          )}
        >
          <MenuItem label="Zoom to fit" onSelect={() => {}} testId="fit" />
        </MenuButton>
      )
    }
    render(<Held />)
    act(() => find('zoom')!.click())
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    const menu = find('zoom-menu')!
    expect(menu.getAttribute('aria-label')).toBe('Zoom')
    expect(menu.closest('.kui-layer')).not.toBeNull()
    // A press on its trigger does not close it before the trigger's click does.
    pointerDown(find('zoom')!)
    expect(find('zoom-menu')).not.toBeNull()
    act(() => find('zoom')!.click())
    expect(find('zoom-menu')).toBeNull()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(document.activeElement).toBe(find('zoom'))
  })

  it('takes a test id and a minimum width without changing where it draws', () => {
    render(
      <div data-testid="bar">
        <MenuButton menuTestId="file-menu" minWidth={240} trigger={({ toggle }) => <button type="button" data-testid="file" onClick={toggle}>File</button>}>
          <MenuItem label="New" onSelect={() => {}} />
        </MenuButton>
      </div>,
    )
    act(() => find('file')!.click())
    expect(find('bar')!.contains(find('file-menu'))).toBe(true)
    expect(find('file-menu')!.style.minWidth).toBe('240px')
  })
})

/** A popover whose panel holds a button opening a menu (a menu opened from a popover). */
function PopoverWithMenu({ onMenuPick }: { onMenuPick?: () => void }) {
  return (
    <Popover>
      <PopoverTrigger data-testid="open-popover">Filter</PopoverTrigger>
      <PopoverContent data-testid="popover">
        <MenuButton portal menuTestId="inner-menu" trigger={({ toggle }) => <button type="button" data-testid="inner" onClick={toggle}>Sort</button>}>
          <MenuItem label="By name" onSelect={() => onMenuPick?.()} testId="by-name" />
        </MenuButton>
      </PopoverContent>
    </Popover>
  )
}

describe('one layer stack', () => {
  it('gives Escape to a menu opened from a popover first, then to the popover', async () => {
    render(<PopoverWithMenu />)
    act(() => find('open-popover')!.click())
    await settle()
    act(() => find('inner')!.click())
    expect(find('inner-menu')).not.toBeNull()
    press('Escape')
    expect(find('inner-menu')).toBeNull()
    expect(find('popover')).not.toBeNull()
    press('Escape')
    expect(find('popover')).toBeNull()
  })

  it('gives Escape to the topmost layer while the keyboard is elsewhere (an editor’s canvas)', async () => {
    render(<PopoverWithMenu />)
    act(() => find('open-popover')!.click())
    await settle()
    act(() => find('inner')!.click())
    act(() => (document.activeElement as HTMLElement).blur())
    press('Escape', document.body)
    expect(find('inner-menu')).toBeNull()
    expect(find('popover')).not.toBeNull()
  })

  it('keeps a popover open for a press in a menu opened above it', async () => {
    const onMenuPick = vi.fn()
    render(<PopoverWithMenu onMenuPick={onMenuPick} />)
    act(() => find('open-popover')!.click())
    await settle()
    act(() => find('inner')!.click())
    await settle()
    pointerDown(find('by-name')!)
    act(() => find('by-name')!.click())
    expect(onMenuPick).toHaveBeenCalledTimes(1)
    expect(find('popover')).not.toBeNull()
  })

  it('lets a kit’s own window register (useLayer) and take Escape before a popover under it', async () => {
    const onEscape = vi.fn()
    function KitWindow() {
      const box = useRef<HTMLDivElement>(null)
      const [open, setOpen] = useState(true)
      useLayer(open, box, {
        onEscape: () => {
          onEscape()
          setOpen(false)
        },
      })
      return open ? <div ref={box} data-testid="kit-window" /> : null
    }
    function Page() {
      const [shown, setShown] = useState(false)
      return (
        <>
          <Popover>
            <PopoverTrigger data-testid="open-popover">Filter</PopoverTrigger>
            <PopoverContent data-testid="popover">
              <button type="button" data-testid="show-window" onClick={() => setShown(true)}>
                Window
              </button>
            </PopoverContent>
          </Popover>
          {shown ? <KitWindow /> : null}
        </>
      )
    }
    render(<Page />)
    act(() => find('open-popover')!.click())
    await settle()
    act(() => find('show-window')!.click())
    press('Escape')
    expect(onEscape).toHaveBeenCalledTimes(1)
    expect(find('kit-window')).toBeNull()
    expect(find('popover')).not.toBeNull()
  })

  it('opens a popover with the keyboard left where it was, and takes a press on its anchor as inside (opt-in)', async () => {
    function Anchor() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" data-testid="canvas">
            Canvas
          </button>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverAnchor asChild>
              <button type="button" data-testid="swatch" onClick={() => setOpen((was) => !was)}>
                Colour
              </button>
            </PopoverAnchor>
            <PopoverContent keepFocus anchorInside data-testid="popover">
              <button type="button">Red</button>
            </PopoverContent>
          </Popover>
        </>
      )
    }
    render(<Anchor />)
    find('canvas')!.focus()
    act(() => find('swatch')!.click())
    find('canvas')!.focus()
    await settle()
    expect(find('popover')).not.toBeNull()
    expect(document.activeElement).toBe(find('canvas'))
    // The press on the anchor is the anchor's: its click closes the popover (no close-then-reopen).
    act(() => {
      find('swatch')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }))
    })
    expect(find('popover')).not.toBeNull()
    act(() => find('swatch')!.click())
    expect(find('popover')).toBeNull()
  })
})

describe('a layer opened inside a Modal', () => {
  it('keeps a popover opened in the modal open, with the keyboard in it', async () => {
    render(
      <Modal open>
        <ModalContent aria-describedby={undefined} data-testid="modal">
          <ModalTitle>Font</ModalTitle>
          <Popover>
            <PopoverTrigger data-testid="colour">Colour</PopoverTrigger>
            <PopoverContent data-testid="colours">
              <button type="button" data-testid="red">
                Red
              </button>
            </PopoverContent>
          </Popover>
        </ModalContent>
      </Modal>,
    )
    await settle()
    act(() => find('colour')!.click())
    await settle()
    expect(find('colours')).not.toBeNull()
    act(() => find('red')!.focus())
    await settle()
    expect(document.activeElement).toBe(find('red'))
    expect(find('colours')).not.toBeNull()
    press('Escape')
    expect(find('colours')).toBeNull()
    expect(find('modal')).not.toBeNull()
  })

  it('draws an anchored menu out of the modal’s transformed box, counted inside its focus trap, and closes it first', async () => {
    const onPick = vi.fn()
    render(
      <Modal open>
        <ModalContent aria-describedby={undefined} data-testid="modal">
          <ModalTitle>Font</ModalTitle>
          <MenuButton portal menuTestId="colour-menu" trigger={({ toggle }) => <button type="button" data-testid="colour" onClick={toggle}>Colour</button>}>
            <MenuItem label="Red" onSelect={onPick} testId="red" />
            <MenuItem label="Blue" onSelect={() => {}} testId="blue" />
          </MenuButton>
        </ModalContent>
      </Modal>,
    )
    await settle()
    act(() => find('colour')!.click())
    await settle()
    const menu = find('colour-menu')!
    expect(find('modal')!.contains(menu)).toBe(false)
    expect(document.activeElement).toBe(find('red'))
    // The modal's trap leaves the keyboard in the menu.
    act(() => find('blue')!.focus())
    await settle()
    expect(document.activeElement).toBe(find('blue'))
    press('Escape')
    expect(find('colour-menu')).toBeNull()
    expect(find('modal')).not.toBeNull()
    act(() => find('colour')!.click())
    await settle()
    pointerDown(find('red')!)
    act(() => find('red')!.click())
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(find('modal')).not.toBeNull()
  })
})

describe('closed Radix layers are not on the stack', () => {
  function Panel({ onEscape }: { onEscape: () => void }) {
    const box = useRef<HTMLDivElement>(null)
    useLayer(true, box, { onEscape })
    return <div ref={box} data-testid="panel" />
  }

  it('a closed Modal mounted after a panel leaves the panel its Escape', async () => {
    const onEscape = vi.fn()
    render(
      <>
        <Panel onEscape={onEscape} />
        <Modal open={false}>
          <ModalContent aria-describedby={undefined} data-testid="modal">
            <ModalTitle>Import</ModalTitle>
          </ModalContent>
        </Modal>
      </>,
    )
    await settle()
    expect(layerCount()).toBe(1)
    press('Escape', document.body)
    expect(onEscape).toHaveBeenCalledTimes(1)
  })

  it('a closed Popover mounted after a panel leaves the panel its Escape; open, it takes Escape first', async () => {
    const onEscape = vi.fn()
    function Both() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <Panel onEscape={onEscape} />
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger data-testid="trigger">Colour</PopoverTrigger>
            <PopoverContent data-testid="colours">Red</PopoverContent>
          </Popover>
        </>
      )
    }
    render(<Both />)
    await settle()
    expect(layerCount()).toBe(1)
    press('Escape', document.body)
    expect(onEscape).toHaveBeenCalledTimes(1)
    act(() => find('trigger')!.click())
    await settle()
    expect(find('colours')).not.toBeNull()
    expect(layerCount()).toBe(2)
    press('Escape')
    expect(find('colours')).toBeNull()
    expect(onEscape).toHaveBeenCalledTimes(1)
    await settle()
    expect(layerCount()).toBe(1)
    press('Escape', document.body)
    expect(onEscape).toHaveBeenCalledTimes(2)
  })

  it('an open Modal is on the stack, and leaves it as it closes', async () => {
    function Toggle() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button type="button" data-testid="close" onClick={() => setOpen(false)} />
          <Modal open={open} onOpenChange={setOpen}>
            <ModalContent aria-describedby={undefined} data-testid="modal">
              <ModalTitle>Import</ModalTitle>
            </ModalContent>
          </Modal>
        </>
      )
    }
    render(<Toggle />)
    await settle()
    expect(layerCount()).toBe(1)
    act(() => find('close')!.click())
    await settle()
    expect(find('modal')).toBeNull()
    expect(layerCount()).toBe(0)
  })
})

describe('fixed-position panels inside a Modal', () => {
  it('a ComboInput list opens at its box, picks a row and closes on Escape, the modal staying open', async () => {
    const onCommit = vi.fn()
    render(
      <Modal open>
        <ModalContent aria-describedby={undefined} data-testid="modal">
          <ModalTitle>Font</ModalTitle>
          <ComboInput value="Arial" options={['Arial', 'Georgia']} onCommit={onCommit} label="Font" testId="font" />
        </ModalContent>
      </Modal>,
    )
    await settle()
    boxOf(find('font')!.parentElement!, { left: 120, top: 200, width: 140, height: 24 })
    act(() => find('font-arrow')!.click())
    await settle()
    const list = find('font-list')!
    // Placed in the window's coordinates: right under the box (the modal has no transform to shift it).
    expect(list.style.top).toBe('226px')
    expect(list.style.left).toBe('120px')
    press('Escape')
    expect(find('font-list')).toBeNull()
    expect(find('modal')).not.toBeNull()
    act(() => find('font-arrow')!.click())
    await settle()
    pointerDown(find('font-list')!.querySelectorAll('[role="option"]')[1])
    act(() => (find('font-list')!.querySelectorAll('[role="option"]')[1] as HTMLElement).click())
    expect(onCommit).toHaveBeenCalledWith('Georgia')
    expect(find('modal')).not.toBeNull()
  })

  it('a DropPanel opens under its anchor and closes on Escape, the modal staying open', async () => {
    function Picker() {
      const anchor = useRef<HTMLSpanElement>(null)
      const [open, setOpen] = useState(false)
      return (
        <span ref={anchor} data-testid="anchor">
          <button type="button" data-testid="open" onClick={() => setOpen(true)}>Open</button>
          <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="Styles" testId="panel">
            <button type="button">Heading</button>
          </DropPanel>
        </span>
      )
    }
    render(
      <Modal open>
        <ModalContent aria-describedby={undefined} data-testid="modal">
          <ModalTitle>Styles</ModalTitle>
          <Picker />
        </ModalContent>
      </Modal>,
    )
    await settle()
    boxOf(find('anchor')!, { left: 60, top: 100, width: 80, height: 24 })
    act(() => find('open')!.click())
    await settle()
    expect(find('panel')!.style.top).toBe('128px')
    expect(find('panel')!.style.left).toBe('60px')
    press('Escape')
    expect(find('panel')).toBeNull()
    expect(find('modal')).not.toBeNull()
  })
})

describe('Dialog', () => {
  it('closes only the newest of several open dialogs on Escape', () => {
    const first = vi.fn()
    const second = vi.fn()
    render(
      <>
        <Dialog title="Export" modal={false} onClose={first} testId="export">
          Body
        </Dialog>
        <Dialog title="Shortcuts" modal={false} onClose={second} testId="shortcuts">
          Body
        </Dialog>
      </>,
    )
    press('Escape', document.body)
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it('takes Escape while the canvas has the keyboard only with escapeFrom="anywhere"', () => {
    const canvas = document.createElement('div')
    canvas.tabIndex = 0
    document.body.append(canvas)
    const quiet = vi.fn()
    const container = render(
      <Dialog title="Find" modal={false} onClose={quiet} testId="find">
        Body
      </Dialog>,
    )
    canvas.focus()
    press('Escape')
    expect(quiet).not.toHaveBeenCalled()
    act(() => roots.pop()!.unmount())
    container.remove()
    const onClose = vi.fn()
    render(
      <Dialog title="Find" modal={false} escapeFrom="anywhere" onClose={onClose} testId="find">
        Body
      </Dialog>,
    )
    canvas.focus()
    press('Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('lets a menu open over it take Escape first', () => {
    const onClose = vi.fn()
    render(
      <Dialog title="Export" onClose={onClose} testId="export">
        <MenuButton portal menuTestId="format-menu" trigger={({ toggle }) => <button type="button" data-testid="format" onClick={toggle}>PNG</button>}>
          <MenuItem label="SVG" onSelect={() => {}} />
        </MenuButton>
      </Dialog>,
    )
    act(() => find('format')!.click())
    press('Escape')
    expect(find('format-menu')).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
    press('Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('draws a close button and a fold button in its title band, a width, a placement, and no buttons row without actions', () => {
    const onClose = vi.fn()
    const onFoldChange = vi.fn()
    render(
      <Dialog title="Find and replace" modal={false} closeButton foldable onFoldChange={onFoldChange} width={360} placement="bottom" placementMargin={24} portal onClose={onClose} testId="find">
        <p data-testid="find-body">Body</p>
      </Dialog>,
    )
    const dialog = find('find')!
    expect(dialog.closest('.kui-layer')).not.toBeNull()
    expect(dialog.style.width).toBe('360px')
    expect(dialog.querySelector('.kui-dialog-actions')).toBeNull()
    const layer = dialog.parentElement!
    expect(layer.getAttribute('data-placement')).toBe('bottom')
    expect(layer.style.paddingBottom).toBe('24px')
    const fold = find('find-fold')!
    expect(fold.getAttribute('aria-expanded')).toBe('true')
    act(() => fold.click())
    expect(onFoldChange).toHaveBeenCalledWith(true)
    expect(dialog.getAttribute('data-folded')).not.toBeNull()
    expect(find('find-body')).toBeNull()
    act(() => find('find-close')!.click())
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('draws as before without the new props', () => {
    render(
      <Dialog title="Image size" onClose={() => {}} actions={<button type="button">OK</button>} testId="size">
        Body
      </Dialog>,
    )
    const dialog = find('size')!
    expect(dialog.firstElementChild?.tagName).toBe('H2')
    expect(dialog.getAttribute('style')).toBeNull()
    expect(dialog.parentElement?.className).toBe('kui-dialog-backdrop')
    expect(dialog.querySelector('.kui-dialog-actions')).not.toBeNull()
  })
})

describe('the page behind a modal dialog', () => {
  /** The colour drawn over the page, by the stylesheet itself. */
  const cover = (node: ReactNode) => {
    render(node)
    const css = document.createElement('style')
    css.textContent = readFileSync(join(__dirname, 'styles.css'), 'utf8')
    document.head.append(css)
    try {
      const backdrop = document.querySelector('.kui-dialog-backdrop')!
      const { position, backgroundColor } = getComputedStyle(backdrop)
      return { position, backgroundColor }
    } finally {
      css.remove()
    }
  }
  const nothing = () => undefined

  it('is dimmed, and covered but not dimmed when it shows what the dialog does', () => {
    expect(cover(<Dialog title="Image size" onClose={nothing}>{null}</Dialog>)).toEqual({ position: 'fixed', backgroundColor: 'rgba(15, 15, 15, 0.2)' })
    act(() => roots.pop()!.unmount())
    expect(cover(<Dialog title="Levels" previewsBehind onClose={nothing}>{null}</Dialog>)).toEqual({ position: 'fixed', backgroundColor: 'rgba(0, 0, 0, 0)' })
  })

  it('is not dimmed under a PreviewDialog with a preview', () => {
    const preview = { begin: nothing, update: nothing, end: nothing, draft: 0 }
    expect(cover(<PreviewDialog title="Blur" preview={preview} onOk={nothing} onCancel={nothing}>{null}</PreviewDialog>).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    act(() => roots.pop()!.unmount())
    expect(cover(<PreviewDialog title="Speed" onOk={nothing} onCancel={nothing}>{null}</PreviewDialog>).backgroundColor).toBe('rgba(15, 15, 15, 0.2)')
  })
})

describe('AnchoredPanel', () => {
  function Picker({ onClose }: { onClose?: () => void }) {
    const button = useRef<HTMLButtonElement>(null)
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" data-testid="canvas">
          Canvas
        </button>
        <button ref={button} type="button" data-testid="font" onClick={() => setOpen((was) => !was)}>
          Inter
        </button>
        <AnchoredPanel
          open={open}
          anchor={button}
          side="below"
          align="end"
          offset={0}
          width={240}
          label="Font"
          onClose={() => {
            setOpen(false)
            onClose?.()
          }}
          testId="picker"
        >
          <MenuButton portal menuTestId="weights" trigger={({ toggle }) => <button type="button" data-testid="weight" onClick={toggle}>Regular</button>}>
            <MenuItem label="Bold" onSelect={() => {}} />
          </MenuButton>
        </AnchoredPanel>
      </>
    )
  }

  it('opens beside its anchor at the end of the page, leaving the keyboard where it was', () => {
    render(<Picker />)
    boxOf(find('font')!, { left: 300, top: 40, width: 80, height: 24 })
    find('canvas')!.focus()
    act(() => find('font')!.click())
    find('canvas')!.focus()
    const panel = find('picker')!
    expect(panel.closest('.kui-layer')).not.toBeNull()
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(panel.style.width).toBe('240px')
    expect(panel.style.top).toBe('64px')
    expect(document.activeElement).toBe(find('canvas'))
  })

  it('closes on Escape after a menu opened from it, on a press outside, and leaves a press on its anchor to the anchor', () => {
    const onClose = vi.fn()
    render(<Picker onClose={onClose} />)
    act(() => find('font')!.click())
    act(() => find('weight')!.click())
    press('Escape')
    expect(find('weights')).toBeNull()
    expect(find('picker')).not.toBeNull()
    pointerDown(find('font')!)
    expect(find('picker')).not.toBeNull()
    pointerDown(find('canvas')!)
    expect(find('picker')).toBeNull()
    expect(onClose).toHaveBeenCalledTimes(1)
    act(() => find('font')!.click())
    press('Escape', document.body)
    expect(find('picker')).toBeNull()
  })
})

describe('menus inside a Modal or a Sheet, and a popover over a menu', () => {
  it('draws a MenuButton’s menu given no portal out of a Modal’s transformed box', async () => {
    render(
      <Modal open>
        <ModalContent aria-describedby={undefined} data-testid="modal">
          <ModalTitle>Font</ModalTitle>
          <MenuButton menuTestId="colour-menu" trigger={({ toggle }) => <button type="button" data-testid="colour" onClick={toggle}>Colour</button>}>
            <MenuItem label="Red" onSelect={() => {}} testId="red" />
          </MenuButton>
          <MenuButton portal={false} menuTestId="kept-menu" trigger={({ toggle }) => <button type="button" data-testid="kept" onClick={toggle}>Kept</button>}>
            <MenuItem label="Blue" onSelect={() => {}} testId="blue" />
          </MenuButton>
        </ModalContent>
      </Modal>,
    )
    await settle()
    act(() => find('colour')!.click())
    await settle()
    const menu = find('colour-menu')!
    expect(find('modal')!.contains(menu)).toBe(false)
    expect(menu.closest('.kui-layer')).not.toBeNull()
    expect(document.activeElement).toBe(find('red'))
    press('Escape')
    // portal={false} keeps a menu where it is.
    act(() => find('kept')!.click())
    await settle()
    expect(find('modal')!.contains(find('kept-menu'))).toBe(true)
  })

  it('a ContextMenu given no portal inside PortalLayers draws at the end of the page', () => {
    render(
      <div data-testid="panel">
        <PortalLayers>
          <ContextMenu at={{ x: 10, y: 10 }} onClose={() => {}} testId="menu" data-kind="layers">
            <MenuItem label="One" onSelect={() => {}} />
          </ContextMenu>
        </PortalLayers>
      </div>,
    )
    expect(find('panel')!.contains(find('menu'))).toBe(false)
    expect(find('menu')!.dataset.kind).toBe('layers')
  })

  it('stacks a popover opened from a menu drawn at the end of the page above that menu', async () => {
    function Menu() {
      const [open, setOpen] = useState(false)
      return (
        <ContextMenu at={{ x: 10, y: 10 }} portal onClose={() => {}} testId="menu">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger data-testid="more" data-keep-open="">
              More colours
            </PopoverTrigger>
            <PopoverContent data-testid="picker">Picker</PopoverContent>
          </Popover>
        </ContextMenu>
      )
    }
    render(<Menu />)
    await settle()
    act(() => find('more')!.click())
    await settle()
    const picker = find('picker')!
    // `z-index: calc(var(--kui-z-layer, 1000) + var(--kui-layer-depth))`, above the menu's layer (1000 + 1).
    expect(picker.dataset.overLayers).toBe('true')
    expect(Number(picker.style.getPropertyValue('--kui-layer-depth'))).toBeGreaterThan(1)
  })

  it('a popover with no layer under it keeps its own stacking', async () => {
    render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent data-testid="alone">Alone</PopoverContent>
      </Popover>,
    )
    await settle()
    expect(find('alone')!.hasAttribute('data-over-layers')).toBe(false)
  })
})

describe('AnchoredPanel and kit windows on an editor', () => {
  /** The editor's frame: its tools take Escape (clear the selection) and prevent it. */
  function Frame({ children, onEditorEscape }: { children: ReactNode; onEditorEscape: () => void }) {
    return (
      <div
        data-testid="frame"
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          onEditorEscape()
        }}
      >
        {children}
      </div>
    )
  }

  it('an AnchoredPanel takes Escape pressed in it before the editor’s frame around it does', () => {
    const onClose = vi.fn()
    const onEditorEscape = vi.fn()
    function Kit() {
      const button = useRef<HTMLButtonElement>(null)
      const [open, setOpen] = useState(true)
      return (
        <Frame onEditorEscape={onEditorEscape}>
          <button ref={button} type="button" data-testid="anchor">
            Type
          </button>
          <AnchoredPanel
            open={open}
            anchor={button}
            onClose={() => {
              onClose()
              setOpen(false)
            }}
            testId="panel"
          >
            <button type="button" data-testid="inside">
              Small caps
            </button>
            <input data-testid="field" onKeyDown={(event) => event.key === 'Escape' && event.currentTarget.value !== '' && event.preventDefault()} defaultValue="" />
          </AnchoredPanel>
        </Frame>
      )
    }
    render(<Kit />)
    act(() => find('inside')!.focus())
    press('Escape')
    expect(onClose).toHaveBeenCalledOnce()
    expect(onEditorEscape).not.toHaveBeenCalled()
    expect(find('panel')).toBeNull()
  })

  it('an AnchoredPanel’s control that takes Escape for itself keeps the panel open', () => {
    const onClose = vi.fn()
    render(
      <AnchoredPanel open anchor={{ left: 0, top: 0, right: 0, bottom: 0 }} onClose={onClose} testId="panel">
        <input data-testid="field" onKeyDown={(event) => event.key === 'Escape' && event.preventDefault()} />
      </AnchoredPanel>,
    )
    act(() => find('field')!.focus())
    press('Escape')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('focuses initialFocus once the panel is placed and shown', () => {
    // A browser does not focus an element under `visibility: hidden`; jsdom does. Do as a browser.
    const focus = HTMLElement.prototype.focus
    HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
      for (let at: HTMLElement | null = this; at; at = at.parentElement) if (at.style.visibility === 'hidden') return
      focus.call(this, options)
    }
    try {
      function Kit() {
        const search = useRef<HTMLInputElement>(null)
        return (
          <AnchoredPanel open anchor={{ left: 10, top: 10, right: 90, bottom: 30 }} onClose={() => {}} initialFocus={search} testId="fonts">
            <button type="button">Recent</button>
            <input ref={search} data-testid="search" />
          </AnchoredPanel>
        )
      }
      render(<Kit />)
      expect(find('fonts')!.style.visibility).toBe('')
      expect(document.activeElement).toBe(find('search'))
    } finally {
      HTMLElement.prototype.focus = focus
    }
  })

  it('initialFocus takes a selector too', () => {
    render(
      <AnchoredPanel open anchor={{ left: 10, top: 10, right: 90, bottom: 30 }} onClose={() => {}} initialFocus="textarea" testId="comment">
        <button type="button">Cancel</button>
        <textarea data-testid="composer" />
      </AnchoredPanel>,
    )
    expect(document.activeElement).toBe(find('composer'))
  })

  it('a kit window’s onKeyDown from its handle takes Escape before the editor’s frame; isTopFor tells which layer takes what', () => {
    const onEscape = vi.fn()
    const onEditorEscape = vi.fn()
    let handle: ReturnType<typeof useLayer> | null = null
    let quiet: ReturnType<typeof useLayer> | null = null
    function Window() {
      const box = useRef<HTMLDivElement>(null)
      const plain = useRef<HTMLDivElement>(null)
      handle = useLayer(true, box, { onEscape })
      // A layer opened after it that takes neither Escape nor presses (a tooltip).
      quiet = useLayer(true, plain)
      return (
        <>
          <div ref={box} data-testid="window" onKeyDown={handle.onKeyDown}>
            <button type="button" data-testid="ok">
              OK
            </button>
          </div>
          <div ref={plain} />
        </>
      )
    }
    render(
      <Frame onEditorEscape={onEditorEscape}>
        <Window />
      </Frame>,
    )
    expect(handle!.isTop()).toBe(false)
    expect(handle!.isTopFor('escape')).toBe(true)
    expect(handle!.isTopFor('press')).toBe(false)
    expect(quiet!.isTopFor('escape')).toBe(false)
    act(() => find('ok')!.focus())
    press('Escape')
    expect(onEscape).toHaveBeenCalledOnce()
    expect(onEditorEscape).not.toHaveBeenCalled()
  })
})

describe('menus and panels give the keyboard back in every engine', () => {
  /** A pointer click as WebKit does it: no focus moves to the button pressed. */
  function pointerClick(element: Element) {
    act(() => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
    })
  }

  it('a portalled layer takes no focus itself (no tabindex: WebKit focused it on a press in a menu)', () => {
    render(
      <ContextMenu at={{ x: 10, y: 10 }} onClose={() => {}} portal testId="menu">
        <MenuItem label="One" onSelect={() => {}} />
      </ContextMenu>,
    )
    const layer = find('menu')!.closest('.kui-layer')!
    expect(layer.hasAttribute('tabindex')).toBe(false)
  })

  it('a keepOpen row pressed with the mouse takes the keyboard, so the arrows go on from it', () => {
    function Fields() {
      const [shown, setShown] = useState<string[]>([])
      return (
        <MenuButton portal trigger={({ toggle }) => <button type="button" data-testid="fields" onClick={toggle}>Fields</button>}>
          {['Name', 'Status', 'Owner'].map((name) => (
            <MenuItem key={name} label={name} keepOpen checked={shown.includes(name)} onSelect={() => setShown((was) => (was.includes(name) ? was.filter((one) => one !== name) : [...was, name]))} testId={`field-${name}`} />
          ))}
        </MenuButton>
      )
    }
    render(<Fields />)
    act(() => find('fields')!.click())
    pointerClick(find('field-Status')!)
    expect(document.activeElement).toBe(find('field-Status'))
    press('ArrowDown')
    expect(document.activeElement).toBe(find('field-Owner'))
  })

  it('a row pressed with the mouse in a portalled ContextMenu gives the keyboard to returnFocus', () => {
    function Kit() {
      const button = useRef<HTMLButtonElement>(null)
      const [open, setOpen] = useState(false)
      return (
        <div className="kui-app" tabIndex={-1} data-testid="frame">
          <button ref={button} type="button" data-testid="type" onClick={() => setOpen(true)}>
            Type
          </button>
          {open ? (
            <ContextMenu anchor={button.current} portal returnFocus={() => find('frame')} onClose={() => setOpen(false)} testId="menu">
              <MenuItem label="One" onSelect={() => {}} testId="one" />
              <MenuItem label="Two" onSelect={() => {}} testId="two" />
            </ContextMenu>
          ) : null}
        </div>
      )
    }
    render(<Kit />)
    act(() => find('type')!.click())
    // WebKit moved the focus off the row to the layer around the menu as the row was pressed.
    act(() => (find('menu')!.closest('.kui-layer') as HTMLElement).focus())
    pointerClick(find('two')!)
    expect(find('menu')).toBeNull()
    expect(document.activeElement).toBe(find('frame'))
  })

  it('Escape on the button that opened an AnchoredPanel closes the panel before the kit’s keys hear it', () => {
    const kitKeys = vi.fn()
    function Kit() {
      const button = useRef<HTMLButtonElement>(null)
      const [open, setOpen] = useState(false)
      return (
        <div
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            kitKeys()
            event.preventDefault()
          }}
        >
          <button ref={button} type="button" data-testid="export" onClick={() => setOpen((was) => !was)}>
            Export
          </button>
          <AnchoredPanel open={open} anchor={button} onClose={() => setOpen(false)} testId="settings">
            <p>Settings</p>
          </AnchoredPanel>
        </div>
      )
    }
    render(<Kit />)
    act(() => find('export')!.click())
    act(() => find('export')!.focus())
    press('Escape')
    expect(find('settings')).toBeNull()
    expect(kitKeys).not.toHaveBeenCalled()
    // A press on the button is still the button's: its click closes the panel, once.
    act(() => find('export')!.click())
    pointerDown(find('export')!)
    expect(find('settings')).not.toBeNull()
  })
})

describe('MenuButton draws no box around its trigger', () => {
  it('its wrapper is display: contents, so a trigger’s percentage or calc() width is the container’s', () => {
    render(
      <div style={{ display: 'flex', width: 400 }} data-testid="row">
        <MenuButton trigger={({ toggle }) => <button type="button" data-testid="half" style={{ width: '50%' }} onClick={toggle}>Half</button>}>
          <MenuItem label="One" onSelect={() => {}} />
        </MenuButton>
      </div>,
    )
    const wrapper = find('half')!.parentElement!
    expect(wrapper.classList.contains('kui-menu-button')).toBe(true)
    expect(wrapper.style.display).toBe('contents')
  })

  it('places its menu against the trigger itself, inline and anchored', () => {
    render(
      <>
        <MenuButton menuTestId="inline-menu" trigger={({ toggle }) => <button type="button" data-testid="inline" onClick={toggle}>Inline</button>}>
          <MenuItem label="One" onSelect={() => {}} />
        </MenuButton>
        <MenuButton portal menuTestId="anchored-menu" trigger={({ toggle }) => <button type="button" data-testid="anchored" onClick={toggle}>Anchored</button>}>
          <MenuItem label="Two" onSelect={() => {}} />
        </MenuButton>
      </>,
    )
    boxOf(find('inline')!, { left: 120, top: 40, width: 80, height: 24 })
    boxOf(find('anchored')!, { left: 300, top: 100, width: 80, height: 24 })
    act(() => find('inline')!.click())
    expect(find('inline-menu')!.style.left).toBe('120px')
    expect(find('inline-menu')!.style.top).toBe('68px')
    act(() => find('inline')!.click())
    act(() => find('anchored')!.click())
    expect(find('anchored-menu')!.style.left).toBe('300px')
    expect(find('anchored-menu')!.style.top).toBe('128px')
    // A press on the trigger is still the trigger's.
    pointerDown(find('anchored')!)
    expect(find('anchored-menu')).not.toBeNull()
  })
})

describe('AnchoredPanel escapeToAnchor', () => {
  function Toolbar({ escapeToAnchor }: { escapeToAnchor?: boolean }) {
    const button = useRef<HTMLButtonElement>(null)
    const [open, setOpen] = useState(false)
    return (
      <>
        <button ref={button} type="button" data-testid="filter" onClick={() => setOpen(true)}>
          Filter
        </button>
        <AnchoredPanel open={open} anchor={button} label="Filter" escapeToAnchor={escapeToAnchor} onClose={() => setOpen(false)} testId="panel">
          <input data-testid="field" />
        </AnchoredPanel>
      </>
    )
  }

  it('Escape in a field inside it closes it and gives the keyboard to its anchor', () => {
    render(<Toolbar escapeToAnchor />)
    act(() => find('filter')!.click())
    act(() => find('field')!.focus())
    press('Escape')
    expect(find('panel')).toBeNull()
    expect(document.activeElement).toBe(find('filter'))
  })

  it('without it the focus goes with the panel, as before', () => {
    render(<Toolbar />)
    act(() => find('filter')!.click())
    act(() => find('field')!.focus())
    press('Escape')
    expect(find('panel')).toBeNull()
    expect(document.activeElement).not.toBe(find('filter'))
  })
})

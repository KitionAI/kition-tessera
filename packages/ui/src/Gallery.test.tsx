// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StarIcon } from '@kition/tessera/icons/react'
import { Gallery, type GalleryItem } from './Gallery'
import { MenuButton } from './ui'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)

function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  act(() => {
    ;(document.activeElement ?? document.body).dispatchEvent(event)
  })
  return event
}

const SYMBOLS = ['§', '¶', '©', '®', '™', '°', '±', '×', '÷'].map((glyph): GalleryItem => ({ key: glyph, label: `Symbol ${glyph}`, glyph, testId: 'symbol', data: { symbol: glyph } }))

function Symbols({ onPick, onActivate }: { onPick?: (key: string) => void; onActivate?: (key: string) => void }) {
  const [chosen, setChosen] = useState<string | null>('©')
  return (
    <Gallery
      label="Symbols"
      items={SYMBOLS.map((item) => (item.key === '±' ? { ...item, disabled: true } : item))}
      columns={4}
      selected={chosen}
      onPick={(key) => {
        setChosen(key)
        onPick?.(key)
      }}
      onActivate={onActivate}
      testId="symbols"
    />
  )
}

const cell = (glyph: string) => document.querySelector<HTMLElement>(`[data-symbol="${glyph}"]`)!

describe('Gallery', () => {
  it('is a list of cells with one tab stop on the selected cell, each named, with its tooltip and data', () => {
    render(<Symbols />)
    const grid = find('symbols')!
    expect(grid.getAttribute('role')).toBe('listbox')
    expect(grid.style.gridTemplateColumns).toBe('repeat(4, 32px)')
    expect(cell('©').getAttribute('role')).toBe('option')
    expect(cell('©').getAttribute('aria-selected')).toBe('true')
    expect(cell('©').tabIndex).toBe(0)
    expect(cell('§').tabIndex).toBe(-1)
    expect(cell('§').getAttribute('aria-label')).toBe('Symbol §')
    expect(cell('§').title).toBe('Symbol §')
    expect(cell('§').textContent).toBe('§')
  })

  it('moves with the arrow keys across and down its columns, passing a disabled cell, and picks with a click', () => {
    const onPick = vi.fn()
    render(<Symbols onPick={onPick} />)
    act(() => cell('©').focus())
    press('ArrowRight')
    expect(document.activeElement).toBe(cell('®'))
    press('ArrowDown')
    expect(document.activeElement).toBe(cell('×'))
    press('ArrowUp')
    expect(document.activeElement).toBe(cell('®'))
    press('ArrowLeft')
    press('ArrowLeft')
    expect(document.activeElement).toBe(cell('¶'))
    press('End')
    expect(document.activeElement).toBe(cell('÷'))
    press('ArrowLeft')
    expect(document.activeElement).toBe(cell('×'))
    press('ArrowLeft')
    expect(document.activeElement).toBe(cell('°'))
    act(() => cell('°').click())
    expect(onPick).toHaveBeenCalledWith('°')
    expect(cell('°').getAttribute('aria-selected')).toBe('true')
  })

  it('keeps the keys it uses from the page and the menu around it', () => {
    const page = vi.fn()
    render(
      <div onKeyDown={(event) => page(event.key)}>
        <Symbols />
      </div>,
    )
    act(() => cell('©').focus())
    press('ArrowRight')
    press('Tab')
    expect(page.mock.calls.map(([key]) => key)).toEqual(['Tab'])
  })

  it('opens the kit’s menu on a right-click or the Context Menu key, and inserts on a double-click', () => {
    const onContextMenu = vi.fn()
    const onActivate = vi.fn()
    render(<Gallery label="Shapes" items={[{ key: 'star', label: 'Star', icon: StarIcon, testId: 'shape-star' }]} cellRole="menuitem" onContextMenu={onContextMenu} onActivate={onActivate} />)
    const star = find('shape-star')!
    expect(star.getAttribute('role')).toBe('menuitem')
    expect(star.querySelector('svg')).not.toBeNull()
    const right = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    act(() => {
      star.dispatchEvent(right)
    })
    expect(right.defaultPrevented).toBe(true)
    expect(onContextMenu).toHaveBeenCalledWith('star', expect.anything())
    act(() => star.focus())
    press('F10', { shiftKey: true })
    expect(onContextMenu).toHaveBeenCalledTimes(2)
    act(() => {
      star.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onActivate).toHaveBeenCalledWith('star', expect.anything())
  })

  it('draws preview content, a mark, and a corner action that removes the kit’s own item (Delete too)', () => {
    const onRemove = vi.fn()
    const onPick = vi.fn()
    render(
      <MenuButton menuTestId="styles-menu" trigger={({ toggle }) => <button type="button" data-testid="styles" onClick={toggle}>Styles</button>}>
        <Gallery
          label="Table styles"
          cellRole="button"
          cellSize={{ width: 60, height: 44 }}
          selected="Medium 2"
          onPick={onPick}
          onRemove={onRemove}
          items={[
            { key: 'Medium 2', label: 'Medium 2', preview: <span data-testid="thumb" />, mark: <StarIcon size={10} />, testId: 'style-medium-2' },
            { key: 'Mine', label: 'Mine', preview: <span />, removable: true, testId: 'style-mine', removeTestId: 'style-delete-mine' },
          ]}
        />
      </MenuButton>,
    )
    act(() => find('styles')!.click())
    expect(find('thumb')).not.toBeNull()
    expect(find('style-medium-2')!.getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelector('.kui-gallery-mark')).not.toBeNull()
    expect(document.querySelectorAll('.kui-gallery-remove')).toHaveLength(1)
    // The corner action leaves the menu open; a pick in the gallery closes it.
    act(() => find('style-delete-mine')!.click())
    expect(onRemove).toHaveBeenCalledWith('Mine')
    expect(onPick).not.toHaveBeenCalled()
    expect(find('styles-menu')).not.toBeNull()
    act(() => find('style-mine')!.focus())
    press('Delete')
    expect(onRemove).toHaveBeenCalledTimes(2)
    act(() => find('style-medium-2')!.click())
    expect(onPick).toHaveBeenCalledWith('Medium 2', expect.anything())
    expect(find('styles-menu')).toBeNull()
  })
})

function box(element: Element, left: number, top: number, width: number, height: number) {
  element.getBoundingClientRect = () => ({ top, bottom: top + height, left, right: left + width, height, width, x: left, y: top, toJSON: () => ({}) }) as DOMRect
}

function pointer(target: EventTarget, type: string, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

describe('Gallery cards, sizes, groups and drags', () => {
  const TEMPLATES: GalleryItem[] = ['crm', 'tasks'].map((id) => ({
    key: id,
    label: `Template ${id}`,
    testId: `card-${id}`,
    preview: <img alt="" />,
    body: <strong>{id}</strong>,
    actions: (
      <>
        <button type="button" data-testid={`preview-${id}`}>Preview</button>
        <button type="button" data-testid={`use-${id}`}>Use</button>
      </>
    ),
  }))

  it('a card cell holds its own buttons: their clicks and keys are theirs, a click or Enter on the card picks it', () => {
    const onPick = vi.fn()
    render(<Gallery label="Templates" cell="card" items={TEMPLATES} onPick={onPick} cellSize={{ width: 220, height: 'auto' }} fill testId="templates" />)
    const card = find('card-crm')!
    expect(card.tagName).toBe('DIV')
    expect(card.hasAttribute('data-card')).toBe(true)
    expect(card.getAttribute('role')).toBe('option')
    expect(card.querySelector('.kui-gallery-preview .kui-gallery-actions')).not.toBeNull()
    expect(card.querySelector('.kui-gallery-body')!.textContent).toBe('crm')
    act(() => find('use-crm')!.click())
    expect(onPick).not.toHaveBeenCalled()
    act(() => find('use-crm')!.focus())
    press('Enter')
    expect(onPick).not.toHaveBeenCalled()
    act(() => card.click())
    expect(onPick).toHaveBeenCalledWith('crm', expect.anything())
    act(() => card.focus())
    press('ArrowRight')
    expect(document.activeElement).toBe(find('card-tasks'))
    press(' ')
    expect(onPick).toHaveBeenLastCalledWith('tasks', expect.anything())
    const grid = find('templates')!
    expect(grid.style.gridTemplateColumns).toBe('repeat(auto-fill, minmax(min(220px, 100%), 1fr))')
    expect(grid.style.gridAutoRows).toBe('auto')
    expect(grid.hasAttribute('data-fill')).toBe(true)
  })

  it('takes CSS lengths for its cells and gap; with columns, fill shares the row', () => {
    render(<Gallery label="Ideas" items={SYMBOLS.slice(0, 2)} columns={1} fill cellSize={{ width: '100%', height: '7.5rem' }} gap="0.75rem" testId="ideas" />)
    const grid = find('ideas')!
    expect(grid.style.gridTemplateColumns).toBe('repeat(1, minmax(0, 1fr))')
    expect(grid.style.gridAutoRows).toBe('7.5rem')
    expect(grid.style.gap).toBe('0.75rem')
  })

  it('marks several selected cells (aria-multiselectable)', () => {
    render(<Gallery label="Pages" items={SYMBOLS.slice(0, 4).map((item, at) => ({ ...item, testId: `p${at}` }))} selected={['§', '©']} testId="pages" />)
    expect(find('pages')!.getAttribute('aria-multiselectable')).toBe('true')
    expect(['p0', 'p1', 'p2'].map((id) => find(id)!.getAttribute('aria-selected'))).toEqual(['true', 'false', 'true'])
  })

  it('galleries of one group are one grid for the arrows', () => {
    const lines = ['a', 'b', 'c', 'd', 'e'].map((key) => ({ key: `line-${key}`, label: key, glyph: key, testId: `line-${key}` }))
    const rects = ['f', 'g', 'h'].map((key) => ({ key: `rect-${key}`, label: key, glyph: key, testId: `rect-${key}` }))
    render(
      <>
        <Gallery label="Lines" items={lines} columns={3} group="shapes" />
        <Gallery label="Rectangles" items={rects} columns={3} group="shapes" />
      </>,
    )
    act(() => find('line-b')!.focus())
    // b (column 1, first row) → e (column 1, last row) → g (column 1 of the next gallery).
    press('ArrowDown')
    expect(document.activeElement).toBe(find('line-e'))
    press('ArrowDown')
    expect(document.activeElement).toBe(find('rect-g'))
    press('ArrowUp')
    expect(document.activeElement).toBe(find('line-e'))
    act(() => find('rect-f')!.focus())
    press('ArrowLeft')
    expect(document.activeElement).toBe(find('line-e'))
    press('ArrowRight')
    expect(document.activeElement).toBe(find('rect-f'))
  })

  it('without a group the arrows stop at the edge', () => {
    render(
      <>
        <Gallery label="Lines" items={SYMBOLS.slice(0, 3).map((item, at) => ({ ...item, testId: `a${at}` }))} columns={3} />
        <Gallery label="More" items={SYMBOLS.slice(3, 6).map((item, at) => ({ ...item, testId: `b${at}` }))} columns={3} />
      </>,
    )
    act(() => find('a1')!.focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(find('a1'))
  })

  function strip(options: Partial<Parameters<typeof Gallery>[0]['pointerDrag']> = {}) {
    const onDrop = vi.fn()
    const onPick = vi.fn()
    const pages = ['p1', 'p2', 'p3', 'p4'].map((key) => ({ key, label: key, glyph: key, testId: key }))
    render(<Gallery label="Pages" items={pages} columns={4} selected={['p1', 'p2']} onPick={onPick} pointerDrag={{ onDrop, preview: (drag) => `${drag.keys.length} pages`, ...options }} testId="strip" />)
    box(find('strip')!, 0, 0, 400, 100)
    pages.forEach((page, at) => box(find(page.key)!.parentElement!, at * 100, 0, 90, 100))
    return { onDrop, onPick }
  }

  it('pointer drag: the selection moves, the cell aimed at is marked before or after, the drop gets the keys; the click after is no pick', () => {
    const { onDrop, onPick } = strip()
    pointer(find('p1')!, 'pointerdown', { clientX: 40, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 42, clientY: 50 })
    expect(find('strip')!.hasAttribute('data-dragging')).toBe(false)
    pointer(window, 'pointermove', { clientX: 280, clientY: 50 })
    expect(find('strip')!.getAttribute('data-dragging')).toBe('true')
    expect(find('p1')!.getAttribute('data-dragging')).toBe('true')
    expect(find('p2')!.getAttribute('data-dragging')).toBe('true')
    expect(find('p3')!.getAttribute('data-drop')).toBe('after')
    expect(find('strip-drag-preview')!.textContent).toBe('2 pages')
    pointer(window, 'pointermove', { clientX: 310, clientY: 50 })
    expect(find('p4')!.getAttribute('data-drop')).toBe('before')
    // Over a moving cell: no target.
    pointer(window, 'pointermove', { clientX: 120, clientY: 50 })
    expect(document.querySelector('[data-drop]')).toBeNull()
    pointer(window, 'pointermove', { clientX: 380, clientY: 50 })
    pointer(window, 'pointerup', { clientX: 380, clientY: 50 })
    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(onDrop.mock.calls[0][0]).toEqual({ key: 'p4', position: 'after' })
    expect(onDrop.mock.calls[0][1].keys).toEqual(['p1', 'p2'])
    act(() => find('p1')!.click())
    expect(onPick).not.toHaveBeenCalled()
    expect(find('strip-drag-preview')).toBeNull()
  })

  it('Escape cancels a drag; canDrop refuses a target', () => {
    const { onDrop } = strip({ canDrop: (target) => target.key !== 'p4' })
    pointer(find('p3')!, 'pointerdown', { clientX: 240, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 340, clientY: 50 })
    expect(document.querySelector('[data-drop]')).toBeNull()
    pointer(window, 'pointermove', { clientX: 20, clientY: 50 })
    expect(find('p1')!.getAttribute('data-drop')).toBe('before')
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(find('strip')!.hasAttribute('data-dragging')).toBe(false)
    pointer(window, 'pointerup', { clientX: 20, clientY: 50 })
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('a live drag moves the other cells aside and aims at where they stood', () => {
    const { onDrop } = strip({ live: true })
    pointer(find('p3')!, 'pointerdown', { clientX: 240, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 20, clientY: 50 })
    expect(find('strip')!.getAttribute('data-dragging')).toBe('live')
    // p3 lands before p1: p1 and p2 move one place right, p3 two places left.
    const shift = (key: string) => find(key)!.parentElement!.style.transform
    expect(shift('p1')).toBe('translate(100px, 0px)')
    expect(shift('p2')).toBe('translate(100px, 0px)')
    expect(shift('p3')).toBe('translate(-200px, 0px)')
    expect(shift('p4')).toBe('')
    pointer(window, 'pointerup', { clientX: 20, clientY: 50 })
    expect(onDrop.mock.calls[0][0]).toEqual({ key: 'p1', position: 'before' })
    expect(shift('p1')).toBe('')
  })
})

describe('Gallery: native drags out of a cell, cells of their own width, a windowed strip', () => {
  const CLIPS: GalleryItem[] = ['a', 'b', 'c', 'd'].map((key) => ({ key, label: `Clip ${key}`, testId: `clip-${key}` }))

  it('onDragStart: usable cells are draggable and carry the selection; data-dragging until the drag ends', () => {
    const started = vi.fn()
    const ended = vi.fn()
    render(
      <Gallery
        label="Clips"
        items={CLIPS.map((item) => (item.key === 'd' ? { ...item, draggable: false } : item))}
        selected={['a', 'b']}
        onDragStart={(key, event, keys) => {
          event.dataTransfer?.setData('application/x-clips', keys.join(','))
          started(key, keys)
        }}
        onDragEnd={ended}
      />,
    )
    expect(find('clip-a')!.getAttribute('draggable')).toBe('true')
    expect(find('clip-d')!.hasAttribute('draggable')).toBe(false)
    act(() => {
      find('clip-b')!.dispatchEvent(new Event('dragstart', { bubbles: true }))
    })
    expect(started).toHaveBeenCalledWith('b', ['a', 'b'])
    expect(find('clip-a')!.dataset.dragging).toBe('true')
    expect(find('clip-c')!.hasAttribute('data-dragging')).toBe(false)
    act(() => {
      find('clip-b')!.dispatchEvent(new Event('dragend', { bubbles: true }))
    })
    expect(ended).toHaveBeenCalledWith('b', expect.anything())
    expect(find('clip-a')!.hasAttribute('data-dragging')).toBe(false)
    // A cell not selected carries itself.
    act(() => {
      find('clip-c')!.dispatchEvent(new Event('dragstart', { bubbles: true }))
    })
    expect(started).toHaveBeenLastCalledWith('c', ['c'])
  })

  it('without onDragStart no cell is draggable (as before)', () => {
    render(<Gallery label="Clips" items={CLIPS} />)
    expect(find('clip-a')!.hasAttribute('draggable')).toBe(false)
  })

  it('flow: each cell its own width, the gallery wrapping rows; Down goes to the nearest cell below', () => {
    render(<Gallery label="Clips" flow cellSize={{ width: 80, height: 45 }} items={CLIPS.map((item, at) => ({ ...item, width: at === 1 ? 120 : undefined }))} testId="clips" />)
    const gallery = find('clips')!
    expect(gallery.dataset.flow).toBe('true')
    expect(gallery.style.gridTemplateColumns).toBe('')
    const cells = [...gallery.querySelectorAll<HTMLElement>('.kui-gallery-cell')]
    expect(cells[0].style.width).toBe('80px')
    expect(cells[1].style.width).toBe('120px')
    expect(cells[1].style.height).toBe('45px')
    // Rows: a, b on top (0–200); c, d below.
    const boxes = [
      { left: 0, top: 0 },
      { left: 82, top: 0 },
      { left: 0, top: 47 },
      { left: 82, top: 47 },
    ]
    cells.forEach((one, at) => {
      one.getBoundingClientRect = () => ({ ...boxes[at], width: at === 1 ? 120 : 80, height: 45, right: boxes[at].left + (at === 1 ? 120 : 80), bottom: boxes[at].top + 45, x: boxes[at].left, y: boxes[at].top, toJSON: () => ({}) })
    })
    act(() => find('clip-b')!.focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(find('clip-d'))
    press('ArrowUp')
    expect(document.activeElement).toBe(find('clip-b'))
  })

  it('virtual: only the rows in view are drawn; the keys scroll to a cell not drawn and focus it', () => {
    const many: GalleryItem[] = Array.from({ length: 400 }, (_, at) => ({ key: `p${at}`, label: `Page ${at + 1}`, testId: `page-${at}` }))
    render(<Gallery label="Pages" items={many} virtual columns={4} cellSize={{ width: 60, height: 80 }} gap={4} testId="pages" />)
    const gallery = find('pages')!
    expect(gallery.dataset.virtual).toBe('true')
    const drawn = gallery.querySelectorAll('.kui-gallery-cell').length
    expect(drawn).toBeLessThan(80)
    expect(drawn).toBeGreaterThan(0)
    expect(find('page-0')!.getAttribute('aria-setsize')).toBe('400')
    // Room kept for the rows below.
    const spacers = gallery.querySelectorAll<HTMLElement>('.kui-gallery-spacer')
    expect(spacers).toHaveLength(1)
    expect(parseFloat(spacers[0].style.height)).toBeGreaterThan(1000)
    act(() => find('page-0')!.focus())
    press('End')
    expect(document.activeElement).toBe(find('page-399'))
    expect(find('page-399')!.getAttribute('aria-posinset')).toBe('400')
    expect(find('page-0')).toBeNull()
  })
})

describe('Gallery card cells with cellRole="button"', () => {
  it('a click on a card that is a button picks it; a press on its own button does not', () => {
    const onPick = vi.fn()
    const onUse = vi.fn()
    render(
      <Gallery
        label="Templates"
        cell="card"
        cellRole="button"
        cellSize={{ width: 120, height: 'auto' }}
        items={[{ key: 'retro', label: 'Retro', testId: 'card-retro', preview: <span data-testid="thumb" />, actions: <button type="button" data-testid="use" onClick={onUse} /> }]}
        onPick={onPick}
      />,
    )
    act(() => find('thumb')!.click())
    expect(onPick).toHaveBeenCalledWith('retro', expect.anything())
    act(() => find('card-retro')!.click())
    expect(onPick).toHaveBeenCalledTimes(2)
    act(() => find('use')!.click())
    expect(onUse).toHaveBeenCalledTimes(1)
    expect(onPick).toHaveBeenCalledTimes(2)
  })
})

describe('Gallery pointer drags let go outside it', () => {
  it('onEnd tells where the pointer was let go of and the element under it; Escape says cancelled', () => {
    const onEnd = vi.fn()
    const onDrop = vi.fn()
    const shapes = ['s1', 's2'].map((key) => ({ key, label: key, glyph: key, testId: key }))
    render(
      <>
        <div data-testid="canvas" />
        <Gallery label="Shapes" items={shapes} columns={2} pointerDrag={{ onDrop, onEnd }} testId="lib" />
      </>,
    )
    box(find('lib')!, 0, 0, 200, 100)
    shapes.forEach((shape, at) => box(find(shape.key)!.parentElement!, at * 100, 0, 90, 100))
    const canvas = find('canvas')!
    const under = vi.fn(() => [canvas])
    ;(document as unknown as { elementsFromPoint: typeof under }).elementsFromPoint = under
    pointer(find('s1')!, 'pointerdown', { clientX: 40, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 300, clientY: 400 })
    pointer(window, 'pointerup', { clientX: 320, clientY: 410 })
    expect(onDrop).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledWith(false, { keys: ['s1'], from: 's1', x: 320, y: 410, element: canvas, cancelled: false })
    expect(under).toHaveBeenCalledWith(320, 410)
    pointer(find('s2')!, 'pointerdown', { clientX: 140, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 300, clientY: 400 })
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(onEnd).toHaveBeenLastCalledWith(false, expect.objectContaining({ from: 's2', element: null, cancelled: true }))
    delete (document as unknown as { elementsFromPoint?: unknown }).elementsFromPoint
  })
})

describe('Gallery pointer drag order', () => {
  it('a drop calls onDrop before onEnd, so a kit that clears its drag in onEnd still has it in onDrop', () => {
    const calls: string[] = []
    let held: string | null = null
    const shapes = ['s1', 's2'].map((key) => ({ key, label: key, glyph: key, testId: key }))
    render(
      <Gallery
        label="Shapes"
        items={shapes}
        columns={2}
        pointerDrag={{
          onStart: (drag) => {
            held = drag.from
          },
          onDrop: (target) => calls.push(`drop ${held} ${target.key} ${target.position}`),
          onEnd: (dropped, end) => {
            calls.push(`end ${dropped} ${end.cancelled}`)
            held = null
          },
        }}
        testId="lib"
      />,
    )
    box(find('lib')!, 0, 0, 200, 100)
    shapes.forEach((shape, at) => box(find(shape.key)!.parentElement!, at * 100, 0, 90, 100))
    pointer(find('s1')!, 'pointerdown', { clientX: 40, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 170, clientY: 50 })
    pointer(window, 'pointerup', { clientX: 170, clientY: 50 })
    expect(calls).toEqual(['drop s1 s2 after', 'end true false'])
  })
})

describe('Gallery card covers', () => {
  it('a cover is a button of its own filling the preview: its press opens it, not the record', () => {
    const onPick = vi.fn()
    const onPress = vi.fn()
    render(
      <Gallery
        label="Records"
        cell="card"
        cellSize={{ width: 200, height: 'auto' }}
        items={[
          { key: 'r1', label: 'Record 1', testId: 'card-1', cover: { content: <img alt="" data-testid="photo" />, label: 'Photo.png', onPress, testId: 'cover-1' }, body: <strong>Record 1</strong> },
          { key: 'r2', label: 'Record 2', testId: 'card-2', preview: <span data-testid="plain-preview" /> },
        ]}
        onPick={onPick}
      />,
    )
    const cover = find('cover-1')!
    expect(cover.tagName).toBe('BUTTON')
    expect(cover.getAttribute('aria-label')).toBe('Photo.png')
    expect(cover.querySelector('[data-testid="photo"]')).not.toBeNull()
    expect(cover.parentElement!.dataset.cover).toBe('true')
    act(() => cover.click())
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPick).not.toHaveBeenCalled()
    act(() => find('card-1')!.querySelector<HTMLElement>('strong')!.click())
    expect(onPick).toHaveBeenCalledWith('r1', expect.anything())
    expect(find('plain-preview')!.parentElement!.hasAttribute('data-cover')).toBe(false)
  })
})

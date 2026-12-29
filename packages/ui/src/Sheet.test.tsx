// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Sheet } from './overlays'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root | null = null

async function mount(node: ReturnType<typeof createElement>) {
  container = document.createElement('div')
  document.body.appendChild(container)
  await act(async () => {
    root = createRoot(container)
    root.render(node)
    await Promise.resolve()
  })
  // The sheet turns visible on the next animation frame. Let that frame pass inside act: an
  // update outside it leaves React work scheduled, which may run after the test's window is gone.
  await act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  })
}

async function unmount() {
  await act(async () => { root?.unmount() })
  root = null
  container?.remove()
}

describe('Sheet', () => {
  afterEach(async () => { await unmount() })

  it('draws header actions before the close button and takes a className', async () => {
    const onSave = vi.fn()
    await mount(createElement(Sheet, { open: true, onClose: () => {}, title: 'Field', className: 'table-field-sheet', actions: createElement('button', { type: 'button', 'data-testid': 'save', onClick: onSave }, 'Save'), testId: 'field', children: createElement('p', null, 'Body') }))
    const sheet = document.querySelector('[data-testid="field"]')!
    expect(sheet.classList.contains('kui-sheet')).toBe(true)
    expect(sheet.classList.contains('table-field-sheet')).toBe(true)
    const header = document.querySelector('[data-testid="field-header"]')!
    expect([...header.children].map((child) => child.className)).toEqual(['kui-sheet-title', 'kui-sheet-actions', 'kui-sheet-close'])
    expect(document.querySelector('[data-testid="field-actions"] [data-testid="save"]')).not.toBeNull()
    ;(document.querySelector('[data-testid="save"]') as HTMLButtonElement).click()
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('without actions draws no actions element', async () => {
    await mount(createElement(Sheet, { open: true, onClose: () => {}, title: 'Field', testId: 'plain', children: 'Body' }))
    expect(document.querySelector('[data-testid="plain-actions"]')).toBeNull()
    expect(document.querySelector('[data-testid="plain"]')!.className).toBe('kui-sheet')
  })

  it.each([true, false])('stays open for the Escape of an input method (modal: %s)', async (modal) => {
    const onClose = vi.fn()
    await mount(createElement(Sheet, { open: true, onClose, modal, title: 'Field', testId: 'typed', children: createElement('input', { 'data-testid': 'typed-in' }) }))
    const escape = (from: Element, init: KeyboardEventInit) => act(() => void from.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init })))
    const input = document.querySelector<HTMLInputElement>('[data-testid="typed-in"]')!
    for (const from of [input, document.body]) {
      escape(from, { isComposing: true })
      escape(from, { keyCode: 229 })
    }
    expect(onClose).not.toHaveBeenCalled()
    escape(input, {})
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders children when open', async () => {
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: true,
        onClose: () => {},
        title: 'Edit field',
        children: createElement('span', { 'data-testid': 'sheet-body' }, 'hi'),
      }),
    )
    expect(container.querySelector('[data-testid="sheet-body"]')).not.toBeNull()
  })

  it('does NOT render anything when closed', async () => {
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: false,
        onClose: () => {},
        title: 'Edit field',
        children: createElement('span', { 'data-testid': 'sheet-body' }, 'hi'),
      }),
    )
    expect(container.querySelector('[data-testid="sheet-body"]')).toBeNull()
  })

  it('starts off-screen and slides in on the next frame (data-visible)', async () => {
    // Force rAF to be synchronous so we can observe both before + after.
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0)
      return 1 as unknown as number
    })
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: true,
        onClose: () => {},
        title: 'Edit field',
        children: createElement('span', null, 'x'),
      }),
    )
    const panel = container.querySelector('[data-testid="right-sheet"]') as HTMLElement
    expect(panel).not.toBeNull()
    // After rAF fired, the panel and its backdrop are marked visible; CSS slides the panel in.
    expect(panel.hasAttribute('data-visible')).toBe(true)
    expect(container.querySelector('[data-testid="right-sheet-backdrop"]')!.hasAttribute('data-visible')).toBe(true)
    rafSpy.mockRestore()
  })

  it('close button calls onClose when not dirty', async () => {
    const onClose = vi.fn()
    const onRequestClose = vi.fn()
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: true,
        onClose,
        onRequestClose,
        dirty: false,
        title: 't',
        children: createElement('span', null, 'x'),
      }),
    )
    await act(async () => {
      (container.querySelector('[data-testid="right-sheet-close"]') as HTMLButtonElement).click()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onRequestClose).not.toHaveBeenCalled()
  })

  it('close button calls onRequestClose when dirty', async () => {
    const onClose = vi.fn()
    const onRequestClose = vi.fn()
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: true,
        onClose,
        onRequestClose,
        dirty: true,
        title: 't',
        children: createElement('span', null, 'x'),
      }),
    )
    await act(async () => {
      (container.querySelector('[data-testid="right-sheet-close"]') as HTMLButtonElement).click()
    })
    expect(onRequestClose).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('Escape key routes through dirty guard', async () => {
    const onClose = vi.fn()
    const onRequestClose = vi.fn()
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: true,
        onClose,
        onRequestClose,
        dirty: true,
        title: 't',
        children: createElement('span', null, 'x'),
      }),
    )
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(onRequestClose).toHaveBeenCalledTimes(1)
  })

  it('backdrop click routes through dirty guard', async () => {
    const onClose = vi.fn()
    const onRequestClose = vi.fn()
    await mount(
      createElement(Sheet, { testId: 'right-sheet',
        open: true,
        onClose,
        onRequestClose,
        dirty: true,
        title: 't',
        children: createElement('span', null, 'x'),
      }),
    )
    await act(async () => {
      (container.querySelector('[data-testid="right-sheet-backdrop"]') as HTMLDivElement).click()
    })
    expect(onRequestClose).toHaveBeenCalledTimes(1)
  })

  it('slides in from the left when told, for an app’s navigation', async () => {
    await mount(createElement(Sheet, { open: true, onClose: () => undefined, side: 'left', title: 'Menu', children: createElement('span', null, 'x') }))
    expect(container.querySelector('.kui-sheet')?.getAttribute('data-side')).toBe('left')
    await mount(createElement(Sheet, { open: true, onClose: () => undefined, label: 'Kition Admin', title: createElement('b', null, 'Logo'), children: createElement('span', null, 'x') }))
    expect(container.querySelector('.kui-sheet')?.getAttribute('aria-label')).toBe('Kition Admin')
  })
})

describe('Sheet beside the work', () => {
  afterEach(async () => { await unmount() })

  const keyOn = (target: EventTarget, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    act(() => {
      target.dispatchEvent(event)
    })
    return event
  }

  it('modal={false}: no backdrop, no aria-modal, Tab is not trapped; Escape in it closes it, Escape on the page does not', async () => {
    const onClose = vi.fn()
    const grid = document.createElement('button')
    grid.setAttribute('data-testid', 'grid')
    document.body.append(grid)
    try {
      await mount(createElement(Sheet, { open: true, modal: false, within: 'container', onClose, title: 'Record', testId: 'drawer', children: createElement('input', { 'data-testid': 'name' }) }))
      const sheet = document.querySelector<HTMLElement>('[data-testid="drawer"]')!
      expect(document.querySelector('[data-testid="drawer-backdrop"]')).toBeNull()
      expect(sheet.hasAttribute('aria-modal')).toBe(false)
      expect(sheet.getAttribute('data-modal')).toBe('false')
      expect(sheet.getAttribute('data-within')).toBe('container')
      // It took the focus as it opened.
      expect(sheet.contains(document.activeElement)).toBe(true)
      const tab = keyOn(document.activeElement!, 'Tab')
      expect(tab.defaultPrevented).toBe(false)
      act(() => grid.focus())
      keyOn(grid, 'Escape')
      expect(onClose).not.toHaveBeenCalled()
      const name = document.querySelector<HTMLElement>('[data-testid="name"]')!
      act(() => name.focus())
      keyOn(name, 'Escape')
      expect(onClose).toHaveBeenCalledTimes(1)
    } finally {
      grid.remove()
    }
  })

  it('a modal sheet still traps Tab and has its backdrop', async () => {
    await mount(createElement(Sheet, { open: true, onClose: () => {}, title: 'Settings', testId: 'modal-sheet', children: createElement('input', { 'data-testid': 'only' }) }))
    expect(document.querySelector('[data-testid="modal-sheet-backdrop"]')).not.toBeNull()
    expect(document.querySelector('[data-testid="modal-sheet"]')!.getAttribute('aria-modal')).toBe('true')
    expect(keyOn(document.activeElement!, 'Tab').defaultPrevented).toBe(true)
  })
})

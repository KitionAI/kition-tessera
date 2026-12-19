// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SparklesIcon } from '@kition/tessera/icons/react'
import { StringsProvider } from './context'
import { NoticeCard } from './NoticeCard'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const render = (node: ReactNode) => act(() => root.render(node))
const card = () => container.querySelector<HTMLElement>('.kui-notice-card')!
const press = (init: KeyboardEventInit, target: EventTarget = document.body) => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

describe('NoticeCard', () => {
  it('draws its title, body and icon in a complementary landmark named by the title', () => {
    render(
      <NoticeCard title="A new version is ready" icon={SparklesIcon} testId="notice">
        Restart to update.
      </NoticeCard>,
    )
    const section = card()
    expect(section.getAttribute('role')).toBe('complementary')
    const title = document.getElementById(section.getAttribute('aria-labelledby')!)
    expect(title?.textContent).toBe('A new version is ready')
    expect(section.querySelector('.kui-notice-card-body')?.textContent).toBe('Restart to update.')
    expect(section.querySelector('.kui-notice-card-icon')?.getAttribute('aria-hidden')).toBe('true')
    expect(section.dataset.testid).toBe('notice')
    // Without onClose there is no close button.
    expect(section.querySelector('.kui-notice-card-close')).toBeNull()
  })

  it('sits in the bottom-right corner by default, and in the corner and at the offset given', () => {
    render(<NoticeCard title="Tip" />)
    expect(card().dataset.placement).toBe('bottom-end')
    expect(card().style.bottom).toBe('16px')
    expect(card().style.insetInlineEnd).toBe('16px')
    render(<NoticeCard title="Tip" placement="top-start" offset={{ x: 12, y: 48 }} />)
    expect(card().dataset.placement).toBe('top-start')
    expect(card().style.top).toBe('48px')
    expect(card().style.insetInlineStart).toBe('12px')
    expect(card().style.bottom).toBe('')
    render(<NoticeCard title="Tip" offset={24} />)
    expect(card().style.bottom).toBe('24px')
    expect(card().style.insetInlineEnd).toBe('24px')
  })

  it('runs the primary and secondary actions, secondary first, on the control scale', () => {
    const primary = vi.fn()
    const secondary = vi.fn()
    render(<NoticeCard title="Rate Kition" primary={{ label: 'Rate it', onClick: primary, icon: SparklesIcon }} secondary={{ label: 'Not now', onClick: secondary }} size="md" testId="notice" />)
    const buttons = [...card().querySelectorAll<HTMLButtonElement>('.kui-notice-card-actions button')]
    expect(buttons.map((button) => button.textContent)).toEqual(['Not now', 'Rate it'])
    expect(buttons.map((button) => button.dataset.variant)).toEqual(['secondary', 'primary'])
    expect(buttons.every((button) => button.dataset.size === 'md')).toBe(true)
    expect(buttons[1].querySelector('svg')).not.toBeNull()
    act(() => buttons[1].click())
    expect(primary).toHaveBeenCalledTimes(1)
    act(() => container.querySelector<HTMLButtonElement>('[data-testid="notice-secondary"]')!.click())
    expect(secondary).toHaveBeenCalledTimes(1)
  })

  it('marks a busy action and ignores its clicks until the work ends', () => {
    const primary = vi.fn()
    render(<NoticeCard title="Update" primary={{ label: 'Restart', onClick: primary, busy: true }} testId="notice" />)
    const button = container.querySelector<HTMLButtonElement>('[data-testid="notice-primary"]')!
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    act(() => button.click())
    expect(primary).not.toHaveBeenCalled()
    render(<NoticeCard title="Update" primary={{ label: 'Restart', onClick: primary }} testId="notice" />)
    expect(button.getAttribute('aria-busy')).toBeNull()
    act(() => button.click())
    expect(primary).toHaveBeenCalledTimes(1)
  })

  it('closes from its close button, named by the strings given', () => {
    const onClose = vi.fn()
    render(
      <StringsProvider strings={(key) => key} locale="zh-CN">
        <NoticeCard title="Tip" onClose={onClose} />
      </StringsProvider>,
    )
    const close = card().querySelector<HTMLButtonElement>('.kui-notice-card-close')!
    expect(close.getAttribute('aria-label')).toBe('关闭')
    act(() => close.click())
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('names its close button Close without strings', () => {
    render(<NoticeCard title="Tip" onClose={() => {}} />)
    expect(card().querySelector('.kui-notice-card-close')?.getAttribute('aria-label')).toBe('Close')
  })

  it('closes on Escape from anywhere in the page', () => {
    const onClose = vi.fn()
    render(<NoticeCard title="Tip" onClose={onClose} />)
    press({})
    expect(onClose).toHaveBeenCalledTimes(1)
    press({ key: 'Enter' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('leaves an Escape that something else took first (a menu, a dialog, a field)', () => {
    const onClose = vi.fn()
    render(<NoticeCard title="Tip" onClose={onClose} />)
    const menu = document.createElement('div')
    document.body.append(menu)
    menu.addEventListener('keydown', (event) => event.preventDefault())
    const event = press({}, menu)
    expect(event.defaultPrevented).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
    menu.remove()
  })

  it('leaves an Escape that belongs to an input method composing text', () => {
    const onClose = vi.fn()
    render(<NoticeCard title="Tip" onClose={onClose} />)
    press({ isComposing: true })
    press({ keyCode: 229 } as KeyboardEventInit)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('calls the latest onClose, and stops listening once gone', () => {
    const first = vi.fn()
    const second = vi.fn()
    render(<NoticeCard title="Tip" onClose={first} />)
    render(<NoticeCard title="Tip" onClose={second} />)
    press({})
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    render(null)
    press({})
    expect(second).toHaveBeenCalledTimes(1)
  })
})

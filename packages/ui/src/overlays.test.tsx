// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StringsProvider } from './context'
import { Badge, Command, CommandEmpty, CommandInput, CommandItem, CommandList, Modal, ModalBody, ModalCloseButton, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle, Popover, PopoverContent, PopoverTrigger, Switch, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './overlays'
import { Button } from './ui'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// cmdk and Radix measure with ResizeObserver and scroll items into view, which jsdom lacks.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
Element.prototype.scrollIntoView ??= function scrollIntoView() {}

let root: Root | null = null
let host: HTMLDivElement | null = null

function render(node: ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
}

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  document.body.innerHTML = ''
})

describe('Button', () => {
  it('adds its className to Tessera’s and marks size, variant, and icon-only', () => {
    render(
      <Button variant="subtle" size="sm" iconOnly className="extra" aria-label="Add">
        +
      </Button>,
    )
    const button = document.querySelector('button')!
    expect(button.className).toBe('kui-button extra')
    expect(button.dataset.variant).toBe('subtle')
    expect(button.dataset.size).toBe('sm')
    expect(button.hasAttribute('data-icon-only')).toBe(true)
  })

  it('shows a spinner and marks itself busy while loading', () => {
    render(<Button loading>Save</Button>)
    const button = document.querySelector('button')!
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.querySelector('.kui-spinner')).not.toBeNull()
  })
})

describe('Modal', () => {
  function Harness({ onOpenChange, dismissible }: { onOpenChange?: (open: boolean) => void; dismissible?: boolean }) {
    const [open, setOpen] = useState(true)
    return (
      <Modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          onOpenChange?.(next)
        }}
      >
        <ModalContent size="sm" dismissible={dismissible} data-testid="modal">
          <ModalHeader>
            <ModalTitle>Rename</ModalTitle>
            <ModalDescription>Give it a new name.</ModalDescription>
          </ModalHeader>
          <ModalFooter>
            <Button variant="primary">Save</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    )
  }

  it('draws a labelled dialog of its size with a close button that closes it', () => {
    const onOpenChange = vi.fn()
    render(<Harness onOpenChange={onOpenChange} />)
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog.dataset.size).toBe('sm')
    expect(dialog.classList.contains('kui-modal')).toBe(true)
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.textContent).toBe('Rename')
    const close = document.querySelector('.kui-modal-close') as HTMLButtonElement
    expect(close.getAttribute('aria-label')).toBe('Close')
    act(() => close.click())
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('takes the close label from the editor’s strings', () => {
    render(
      <StringsProvider strings={(key) => (key === 'close' ? 'Fermer' : key)}>
        <Harness />
      </StringsProvider>,
    )
    expect(document.querySelector('.kui-modal-close')!.getAttribute('aria-label')).toBe('Fermer')
  })

  it('closes on Escape', () => {
    const onOpenChange = vi.fn()
    render(<Harness onOpenChange={onOpenChange} />)
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    act(() => {
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

describe('Popover', () => {
  it('opens its panel from the trigger', () => {
    render(
      <Popover>
        <PopoverTrigger>Filter</PopoverTrigger>
        <PopoverContent data-testid="panel">Conditions</PopoverContent>
      </Popover>,
    )
    expect(document.querySelector('[data-testid="panel"]')).toBeNull()
    const trigger = document.querySelector('button')!
    act(() => trigger.click())
    const panel = document.querySelector('[data-testid="panel"]')!
    expect(panel.classList.contains('kui-popover-panel')).toBe(true)
    expect(panel.textContent).toBe('Conditions')
  })
})

describe('Switch', () => {
  it('is a switch that reports its new state', () => {
    const onCheckedChange = vi.fn()
    render(<Switch aria-label="Sync" defaultChecked={false} onCheckedChange={onCheckedChange} />)
    const control = document.querySelector('[role="switch"]') as HTMLButtonElement
    expect(control.getAttribute('aria-checked')).toBe('false')
    act(() => control.click())
    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(control.getAttribute('aria-checked')).toBe('true')
    expect(control.classList.contains('kui-switch')).toBe(true)
  })
})

describe('Command', () => {
  it('filters its items as the person types', () => {
    render(
      <Command>
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandEmpty>Nothing found</CommandEmpty>
          <CommandItem>Open file</CommandItem>
          <CommandItem>Close tab</CommandItem>
        </CommandList>
      </Command>,
    )
    expect(document.querySelectorAll('.kui-command-item')).toHaveLength(2)
    const input = document.querySelector('input')!
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      setter.call(input, 'close')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const items = [...document.querySelectorAll('.kui-command-item')].map((item) => item.textContent)
    expect(items).toEqual(['Close tab'])
  })
})

describe('Modal, long and with its own close button', () => {
  it('marks a fixed modal, draws its body, and lets a close button be disabled', () => {
    render(
      <Modal open>
        <ModalContent fixed hideClose>
          <ModalHeader>
            <ModalTitle>Import</ModalTitle>
          </ModalHeader>
          <ModalBody data-testid="body">Rows</ModalBody>
          <ModalCloseButton disabled data-testid="close" />
        </ModalContent>
      </Modal>,
    )
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog.hasAttribute('data-fixed')).toBe(true)
    expect(document.querySelector('[data-testid="body"]')!.classList.contains('kui-modal-body')).toBe(true)
    const closes = document.querySelectorAll('.kui-modal-close')
    expect(closes).toHaveLength(1)
    expect((closes[0] as HTMLButtonElement).disabled).toBe(true)
  })
  it("a fixed modal's body grows from its content, so WebKit does not draw it at its padding's height", () => {
    // The panel is as tall as its content (`height: fit-content`). WebKit sizes a column flex
    // panel like this from each item's flex basis: with `flex: 1` (a 0% basis) the body counted as
    // 0 and was drawn 32px high, its padding only. An `auto` basis counts the content, and the
    // body still shrinks and scrolls when the panel reaches its maximum height.
    const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
    const at = css.indexOf('.kui-modal[data-fixed] > .kui-modal-body {')
    expect(at).toBeGreaterThan(-1)
    const rule = css.slice(at, css.indexOf('}', at))
    expect(rule).toMatch(/flex:\s*1 1 auto;/)
    expect(rule).toMatch(/min-height:\s*0;/)
    expect(rule).toMatch(/overflow-y:\s*auto;/)
  })
})

describe('Tooltip and Badge', () => {
  it('shows a tooltip when its trigger takes focus', () => {
    render(
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger>Error</TooltipTrigger>
          <TooltipContent>The value is not a date</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    expect(document.querySelector('.kui-tooltip')).toBeNull()
    act(() => document.querySelector('button')!.focus())
    expect(document.querySelector('.kui-tooltip')!.textContent).toContain('The value is not a date')
  })

  it('works without a TooltipProvider above it', () => {
    render(
      <Tooltip>
        <TooltipTrigger>Help</TooltipTrigger>
        <TooltipContent>Opens the guide</TooltipContent>
      </Tooltip>,
    )
    act(() => document.querySelector('button')!.focus())
    expect(document.querySelector('.kui-tooltip')!.textContent).toContain('Opens the guide')
  })

  it('draws a badge', () => {
    render(<Badge>12</Badge>)
    const badge = document.querySelector('.kui-badge')!
    expect(badge.textContent).toBe('12')
  })
})

describe('Modal and Popover opened from state give the keyboard back', () => {
  const settle = async () => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
  }

  function FromState({ returnFocus, popover }: { returnFocus?: boolean; popover?: boolean }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" data-testid="opener" onClick={() => setOpen(true)}>
          Import
        </button>
        <button type="button" data-testid="closer" onClick={() => setOpen(false)}>
          Close
        </button>
        {popover ? (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverContent returnFocus={returnFocus}>
              <button type="button" data-testid="inside">
                In
              </button>
            </PopoverContent>
          </Popover>
        ) : (
          <Modal open={open} onOpenChange={setOpen}>
            <ModalContent returnFocus={returnFocus} aria-describedby={undefined}>
              <ModalTitle>From files</ModalTitle>
              <button type="button" data-testid="inside">
                In
              </button>
            </ModalContent>
          </Modal>
        )}
      </>
    )
  }
  const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!

  it('a Modal with no trigger: Escape gives the keyboard back to the element that had it', async () => {
    render(<FromState />)
    act(() => byId('opener').focus())
    act(() => byId('opener').click())
    await settle()
    expect(byId('opener') === document.activeElement).toBe(false)
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    await settle()
    expect(document.activeElement).toBe(byId('opener'))
  })

  it('returnFocus={false}: the page keeps it, as before', async () => {
    render(<FromState returnFocus={false} />)
    act(() => byId('opener').focus())
    act(() => byId('opener').click())
    await settle()
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    await settle()
    expect(document.activeElement).toBe(document.body)
  })

  it('a Popover opened from state: the same', async () => {
    render(<FromState popover />)
    act(() => byId('opener').focus())
    act(() => byId('opener').click())
    await settle()
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    await settle()
    expect(document.activeElement).toBe(byId('opener'))
  })
})

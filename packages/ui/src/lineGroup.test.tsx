// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { TypeIcon as Type } from '@kition/tessera/icons/react'
import { MenuButton, MenuItem, RibbonButton, RibbonGroup, RibbonPresentationContext } from './ui'
import { useDropPanelClose } from './DropPanel'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null

function line(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(<RibbonPresentationContext.Provider value="line">{node}</RibbonPresentationContext.Provider>))
  return host
}

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

/** The selector of the stylesheet's rule that keeps a group's unmarked controls out of Single line's row. */
function hiddenInRow() {
  const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
  const at = css.indexOf('\n.kui-line-inline :is(button')
  if (at === -1) throw new Error('no Single line row rule')
  const rule = css.slice(at + 1, css.indexOf('}', at))
  expect(rule).toMatch(/display:\s*none/)
  return rule.slice(0, rule.indexOf('{')).trim()
}

const labels = (element: Element | null) => [...(element?.querySelectorAll('button[aria-label]') ?? [])].map((button) => button.getAttribute('aria-label'))

/** A kit's own component that opens a menu from a primary button, as a shapes gallery does. */
function ShapesMenu() {
  return (
    <MenuButton trigger={({ toggle }) => <RibbonButton label="Shapes" icon={Type} primary onClick={toggle} data-testid="shapes" />}>
      <MenuItem label="Rectangle" onSelect={() => undefined} testId="rectangle" />
      <MenuItem label="Oval" onSelect={() => undefined} />
    </MenuButton>
  )
}

/** A kit's wrapper not marked primary that draws a primary button and a plain one. */
function Arrange() {
  return (
    <>
      <RibbonButton label="Align" icon={Type} primary />
      <RibbonButton label="Rotate" icon={Type} />
    </>
  )
}

describe("Single line's row", () => {
  it('hides only its own unmarked controls, not the rows of a menu an item of the row opened (T1, slide usable by hand)', () => {
    const selector = hiddenInRow()
    const out = line(
      <RibbonGroup label="Insert">
        <ShapesMenu />
      </RibbonGroup>,
    )
    act(() => (out.querySelector('[data-testid="shapes"]') as HTMLButtonElement).click())
    const rectangle = out.querySelector('.kui-line-inline .kui-popover [data-testid="rectangle"]')
    expect(rectangle).not.toBeNull()
    // The menu's rows draw (before, the row's rule hid them and the menu opened empty).
    expect(rectangle!.matches(selector)).toBe(false)
    // The row's own control not marked primary is still hidden by it.
    const own = document.createElement('button')
    out.querySelector('.kui-line-inline .kui-element')!.append(own)
    expect(own.matches(selector)).toBe(true)
    expect(out.querySelector<HTMLElement>('[data-testid="shapes"]')!.matches(selector)).toBe(false)
  })

  it("draws the primary items of a kit's wrapper component that is not marked primary itself", () => {
    const out = line(
      <RibbonGroup label="Arrange">
        <Arrange />
      </RibbonGroup>,
    )
    const inline = out.querySelector('.kui-line-inline') as HTMLElement
    expect(inline.hidden).toBe(false)
    expect(labels(inline)).toEqual(['Align'])
    expect(out.querySelector('[data-testid="kui-line-more-Arrange"]')).not.toBeNull()
    act(() => (out.querySelector('[data-testid="kui-line-more-Arrange"]') as HTMLButtonElement).click())
    expect(labels(out.querySelector('[data-testid="kui-line-popover-Arrange"]'))).toEqual(['Align', 'Rotate'])
  })

  it('collapses a group to one button when its wrapper draws no primary item and no control of the row', () => {
    function Plain() {
      return (
        <>
          <RibbonButton label="Rotate" icon={Type} />
          <button type="button">Raw</button>
        </>
      )
    }
    const out = line(
      <RibbonGroup label="Size" icon={Type}>
        <Plain />
      </RibbonGroup>,
    )
    expect((out.querySelector('.kui-line-inline') as HTMLElement).hidden).toBe(true)
    expect(out.querySelector('[data-testid="kui-line-group-Size"]')?.textContent).toContain('Size')
  })

  it("closes its More panel when a kit's choice in it says so (data-closes-panel, useDropPanelClose)", () => {
    function Freeze() {
      const close = useDropPanelClose()
      return (
        <MenuButton trigger={({ toggle }) => <RibbonButton label="Freeze Panes" icon={Type} onClick={toggle} data-testid="freeze" />}>
          <MenuItem label="Freeze to Row 2" onSelect={() => close?.()} testId="freeze-row" />
        </MenuButton>
      )
    }
    const out = line(
      <RibbonGroup label="View">
        <RibbonButton label="Zoom" icon={Type} primary />
        <Freeze />
        <RibbonButton label="Gridlines" icon={Type} data-closes-panel="" data-testid="gridlines" />
      </RibbonGroup>,
    )
    const more = () => out.querySelector('[data-testid="kui-line-more-View"]') as HTMLButtonElement
    const panel = () => document.querySelector('[data-testid="kui-line-popover-View"]')
    act(() => more().click())
    act(() => (panel()!.querySelector('[data-testid="gridlines"]') as HTMLButtonElement).click())
    expect(panel()).toBeNull()
    act(() => more().click())
    act(() => (panel()!.querySelector('[data-testid="freeze"]') as HTMLButtonElement).click())
    expect(panel()).not.toBeNull()
    act(() => (document.querySelector('[data-testid="freeze-row"]') as HTMLElement).click())
    expect(panel()).toBeNull()
  })
})

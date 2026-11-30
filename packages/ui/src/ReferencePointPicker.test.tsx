// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReferencePointPicker, type ReferencePoint } from './ReferencePointPicker'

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

const find = (testId: string) => host.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!

describe('ReferencePointPicker', () => {
  it('draws nine named radios, the chosen one checked and the one tab stop; a click chooses', () => {
    const onChange = vi.fn()
    render(<ReferencePointPicker value={4} onChange={onChange} label="Reference point" testId="ref" />)
    const group = find('ref')
    expect(group.getAttribute('role')).toBe('radiogroup')
    expect(group.getAttribute('aria-label')).toBe('Reference point')
    const points = [...group.querySelectorAll<HTMLElement>('[role="radio"]')]
    expect(points).toHaveLength(9)
    expect(points.map((point) => point.getAttribute('aria-label'))).toEqual(['Top left', 'Top', 'Top right', 'Left', 'Center', 'Right', 'Bottom left', 'Bottom', 'Bottom right'])
    expect(find('ref-4').getAttribute('aria-checked')).toBe('true')
    expect(points.filter((point) => point.tabIndex === 0)).toEqual([find('ref-4')])
    act(() => find('ref-0').click())
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('moves the choice with the arrows, within the box, keeping the keys from the editor', () => {
    const onEditorKey = vi.fn()
    function Kit() {
      const [point, setPoint] = useState<ReferencePoint>(0)
      return (
        <div onKeyDown={onEditorKey}>
          <ReferencePointPicker value={point} onChange={setPoint} label="Reference point" tooltip="none" pointLabel={(p) => `Point ${p}`} testId="ref" />
        </div>
      )
    }
    render(<Kit />)
    const key = (name: string) =>
      act(() => {
        ;(document.activeElement ?? find('ref-0')).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
      })
    act(() => find('ref-0').focus())
    key('ArrowRight')
    key('ArrowDown')
    expect(find('ref-4').getAttribute('aria-checked')).toBe('true')
    expect(document.activeElement).toBe(find('ref-4'))
    key('End')
    expect(find('ref-8').getAttribute('aria-checked')).toBe('true')
    key('ArrowRight')
    expect(find('ref-8').getAttribute('aria-checked')).toBe('true')
    expect(onEditorKey).not.toHaveBeenCalled()
    expect(find('ref-8').getAttribute('aria-label')).toBe('Point 8')
    expect(find('ref-8').hasAttribute('title')).toBe(false)
  })
})

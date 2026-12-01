// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EyeIcon, LayersIcon } from '@kition/tessera/icons/react'
import { ListBox, TreeView, renameStem, type ListRow } from './List'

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
  return root
}

const find = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
const rowOf = (key: string) => document.querySelector<HTMLElement>(`.kui-list-row[data-key="${key}"]`)!
const selectedKeys = () => [...document.querySelectorAll<HTMLElement>('.kui-list-row[aria-selected="true"]')].map((row) => row.dataset.key)

function click(element: Element, init: MouseEventInit = {}) {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))
  })
}

function press(key: string, init: KeyboardEventInit = {}, target: Element | null = document.activeElement) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  act(() => {
    ;(target ?? document.body).dispatchEvent(event)
  })
  return event
}

const SHEETS: ListRow[] = ['Sheet1', 'Sheet2', 'Sheet3', 'Budget'].map((name) => ({ key: name, label: name, testId: `unhide-${name}` }))

describe('ListBox', () => {
  it('is a listbox of options; a click selects one row; Enter and a double-click activate it', () => {
    const onSelect = vi.fn()
    const onActivate = vi.fn()
    render(<ListBox label="Hidden sheets" rows={SHEETS} defaultSelected={['Sheet1']} onSelect={onSelect} onActivate={onActivate} testId="unhide" />)
    const list = find('unhide')!
    expect(list.getAttribute('role')).toBe('listbox')
    expect(list.getAttribute('aria-multiselectable')).toBeNull()
    expect([...list.querySelectorAll('[role="option"]')].map((row) => row.textContent)).toEqual(['Sheet1', 'Sheet2', 'Sheet3', 'Budget'])
    expect(selectedKeys()).toEqual(['Sheet1'])
    // One tab stop, on the selected row.
    expect([...list.querySelectorAll('[tabindex="0"]')].map((row) => (row as HTMLElement).dataset.key)).toEqual(['Sheet1'])
    click(find('unhide-Sheet3')!)
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet3'], { key: 'Sheet3', how: 'replace' })
    expect(selectedKeys()).toEqual(['Sheet3'])
    expect(rowOf('Sheet3').getAttribute('data-selected')).toBe('true')
    act(() => {
      find('unhide-Budget')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onActivate).toHaveBeenCalledWith('Budget', expect.anything())
    act(() => rowOf('Sheet2').focus())
    press('Enter')
    expect(onActivate).toHaveBeenLastCalledWith('Sheet2', expect.anything())
  })

  it('arrows, Home and End move the selection, past disabled rows; type-ahead finds a row', () => {
    const rows = SHEETS.map((row) => (row.key === 'Sheet2' ? { ...row, disabled: true } : row))
    render(<ListBox label="Sheets" rows={rows} defaultSelected={['Sheet1']} typeAhead />)
    act(() => rowOf('Sheet1').focus())
    press('ArrowDown')
    expect(selectedKeys()).toEqual(['Sheet3'])
    expect(document.activeElement).toBe(rowOf('Sheet3'))
    expect(rowOf('Sheet2').getAttribute('aria-disabled')).toBe('true')
    press('End')
    expect(selectedKeys()).toEqual(['Budget'])
    press('Home')
    expect(selectedKeys()).toEqual(['Sheet1'])
    press('ArrowUp')
    expect(selectedKeys()).toEqual(['Sheet1'])
    press('b')
    expect(selectedKeys()).toEqual(['Budget'])
    // A click on a disabled row does nothing.
    click(rowOf('Sheet2'))
    expect(selectedKeys()).toEqual(['Budget'])
  })

  it('multiple: Ctrl/Cmd toggles, Shift selects a run, Ctrl+A selects all, Ctrl+arrow moves only the focus', () => {
    const onSelect = vi.fn()
    function Kit() {
      const [selected, setSelected] = useState<string[]>([])
      return (
        <ListBox
          label="Bones"
          selection="multiple"
          rows={SHEETS}
          selected={selected}
          onSelect={(keys, detail) => {
            onSelect(keys, detail)
            setSelected(keys)
          }}
          testId="bones"
        />
      )
    }
    render(<Kit />)
    expect(find('bones')!.getAttribute('aria-multiselectable')).toBe('true')
    click(rowOf('Sheet1'))
    click(rowOf('Sheet3'), { ctrlKey: true })
    expect(selectedKeys()).toEqual(['Sheet1', 'Sheet3'])
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet1', 'Sheet3'], { key: 'Sheet3', how: 'toggle' })
    click(rowOf('Sheet1'), { metaKey: true })
    expect(selectedKeys()).toEqual(['Sheet3'])
    // A run starts from the last row clicked.
    click(rowOf('Sheet3'))
    click(rowOf('Budget'), { shiftKey: true })
    expect(selectedKeys()).toEqual(['Sheet3', 'Budget'])
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet3', 'Budget'], { key: 'Budget', how: 'range' })
    act(() => rowOf('Budget').focus())
    press('ArrowUp', { shiftKey: true })
    press('ArrowUp', { shiftKey: true })
    expect(selectedKeys()).toEqual(['Sheet2', 'Sheet3'])
    press('ArrowUp', { ctrlKey: true })
    expect(document.activeElement).toBe(rowOf('Sheet1'))
    expect(selectedKeys()).toEqual(['Sheet2', 'Sheet3'])
    press(' ', { ctrlKey: true })
    expect(selectedKeys()).toEqual(['Sheet1', 'Sheet2', 'Sheet3'])
    press('a', { ctrlKey: true })
    expect(selectedKeys()).toEqual(['Sheet1', 'Sheet2', 'Sheet3', 'Budget'])
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet1', 'Sheet2', 'Sheet3', 'Budget'], { key: null, how: 'all' })
  })

  it('shiftSelect="toggle" makes Shift add a row as Ctrl does (an editor where Shift extends)', () => {
    render(<ListBox label="Outliner" selection="multiple" shiftSelect="toggle" rows={SHEETS} defaultSelected={['Sheet1']} />)
    click(rowOf('Budget'), { shiftKey: true })
    expect(selectedKeys()).toEqual(['Sheet1', 'Budget'])
  })

  it('rows carry an icon, lead, trailing actions that do not select, and the kit’s test ids, ui ids and data', () => {
    const onEye = vi.fn()
    const onSelect = vi.fn()
    render(
      <ListBox
        label="Vertex groups"
        rows={[
          { key: 'g1', label: 'Group', icon: LayersIcon, lead: <span data-testid="bar" />, trailing: <button type="button" data-testid="eye" onClick={onEye}>eye</button>, testId: 'group-item', uiId: 'control:groups.row', data: { name: 'Group', count: 3 }, title: 'Group (3)', current: 'step', labelClassName: 'scene-name' },
        ]}
        onSelect={onSelect}
        rowHeight={20}
        testId="groups"
      />,
    )
    const row = find('group-item')!
    expect(row.getAttribute('data-kit-ui-id')).toBe('control:groups.row')
    expect(row.getAttribute('data-name')).toBe('Group')
    expect(row.getAttribute('data-count')).toBe('3')
    expect(row.getAttribute('title')).toBe('Group (3)')
    expect(row.getAttribute('aria-current')).toBe('step')
    expect(row.style.height).toBe('20px')
    expect(row.querySelector('.kui-list-icon')).not.toBeNull()
    expect(row.querySelector('.kui-list-lead [data-testid="bar"]')).not.toBeNull()
    expect(row.querySelector('.kui-list-label.scene-name')!.textContent).toBe('Group')
    expect(find('groups')!.getAttribute('data-row-height')).toBe('true')
    click(find('eye')!)
    expect(onEye).toHaveBeenCalledOnce()
    expect(onSelect).not.toHaveBeenCalled()
    click(row.querySelector('.scene-name')!)
    expect(onSelect).toHaveBeenCalledWith(['g1'], { key: 'g1', how: 'replace' })
  })

  it('renames in place: F2 asks, the field starts from the text, Enter commits, Escape cancels, the row gets the keyboard back', () => {
    const onRename = vi.fn()
    function Kit() {
      const [renaming, setRenaming] = useState<string | null>(null)
      return (
        <ListBox
          label="Workspaces"
          rows={SHEETS}
          renaming={renaming}
          onRenameRequest={setRenaming}
          onRename={(key, text) => {
            onRename(key, text)
            setRenaming(null)
          }}
          renameTestId="rename"
        />
      )
    }
    render(<Kit />)
    act(() => rowOf('Sheet2').focus())
    press('F2')
    const field = find('rename') as HTMLInputElement
    expect(field.value).toBe('Sheet2')
    expect(field.getAttribute('aria-label')).toBe('Rename')
    act(() => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(field, 'Draft')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    press('Enter', {}, field)
    expect(onRename).toHaveBeenLastCalledWith('Sheet2', 'Draft')
    expect(find('rename')).toBeNull()
    expect(document.activeElement).toBe(rowOf('Sheet2'))
    press('F2')
    press('Escape', {}, find('rename'))
    expect(onRename).toHaveBeenLastCalledWith('Sheet2', null)
  })

  it('a right-click selects an unselected row first, then asks for the menu; the background clears and is its own target', () => {
    const onMenu = vi.fn()
    const onBackground = vi.fn()
    render(<ListBox label="Items" selection="multiple" rows={SHEETS} defaultSelected={['Sheet1', 'Sheet2']} onContextMenu={onMenu} clearOnBackground onBackgroundDoubleClick={onBackground} testId="items" />)
    act(() => {
      rowOf('Sheet2').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    })
    expect(selectedKeys()).toEqual(['Sheet1', 'Sheet2'])
    expect(onMenu).toHaveBeenLastCalledWith('Sheet2', expect.anything())
    act(() => {
      rowOf('Budget').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    })
    expect(selectedKeys()).toEqual(['Budget'])
    click(find('items')!)
    expect(selectedKeys()).toEqual([])
    act(() => {
      find('items')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onBackground).toHaveBeenCalledOnce()
  })

  it('keys={false} leaves every key to the kit; disabled selects nothing; empty shows its text', () => {
    const onSelect = vi.fn()
    const root = render(<ListBox label="History" selection="none" keys={false} rows={SHEETS} onSelect={onSelect} />)
    act(() => rowOf('Sheet1').focus())
    expect(press('ArrowDown').defaultPrevented).toBe(false)
    click(rowOf('Sheet2'))
    expect(onSelect).not.toHaveBeenCalled()
    expect(rowOf('Sheet2').getAttribute('aria-selected')).toBeNull()
    act(() => root.render(<ListBox label="Bones" disabled rows={SHEETS} onSelect={onSelect} />))
    click(rowOf('Sheet2'))
    expect(onSelect).not.toHaveBeenCalled()
    expect(document.querySelectorAll('.kui-list-row[tabindex="0"]')).toHaveLength(0)
    act(() => root.render(<ListBox label="Markers" rows={[]} empty="No markers" testId="markers" />))
    expect(find('markers')!.textContent).toBe('No markers')
  })

  it('rows drag through the kit’s callbacks and take drops inside, between, or on the empty space', () => {
    const onDragStart = vi.fn()
    const onDrop = vi.fn()
    render(
      <ListBox
        label="Bins"
        rows={SHEETS}
        draggable
        onDragStart={(key, event) => onDragStart(key, event.type)}
        dropPositions="any"
        canDrop={(target) => target.key !== 'Sheet1'}
        onDrop={(target) => onDrop(target)}
        testId="bins"
      />,
    )
    expect(rowOf('Sheet1').getAttribute('draggable')).toBe('true')
    act(() => {
      rowOf('Sheet1').dispatchEvent(new MouseEvent('dragstart', { bubbles: true }))
    })
    expect(onDragStart).toHaveBeenCalledWith('Sheet1', 'dragstart')
    const row = rowOf('Sheet3')
    row.getBoundingClientRect = () => ({ top: 100, height: 20, bottom: 120, left: 0, right: 100, width: 100, x: 0, y: 100, toJSON: () => ({}) })
    const at = (type: string, clientY: number, target: Element = row) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY })
      act(() => {
        target.dispatchEvent(event)
      })
      return event
    }
    expect(at('dragover', 102).defaultPrevented).toBe(true)
    expect(row.getAttribute('data-drop')).toBe('before')
    at('dragover', 110)
    expect(row.getAttribute('data-drop')).toBe('inside')
    at('dragover', 118)
    expect(row.getAttribute('data-drop')).toBe('after')
    at('drop', 110)
    expect(onDrop).toHaveBeenLastCalledWith({ key: 'Sheet3', position: 'inside' })
    expect(row.getAttribute('data-drop')).toBeNull()
    // A row the kit refuses takes no drop.
    expect(at('dragover', 5, rowOf('Sheet1')).defaultPrevented).toBe(false)
    expect(at('dragover', 5, find('bins')!).defaultPrevented).toBe(true)
    expect(find('bins')!.getAttribute('data-drop')).toBe('inside')
    at('drop', 5, find('bins')!)
    expect(onDrop).toHaveBeenLastCalledWith({ key: null, position: 'inside' })
  })
})

describe('TreeView', () => {
  const OUTLINER: ListRow[] = [
    { key: 'scene', label: 'Scene', depth: 0, expanded: true, testId: 'row-scene' },
    { key: 'cube', label: 'Cube', depth: 1, expanded: false, testId: 'row-cube' },
    { key: 'mesh', label: 'Mesh', depth: 2 },
    { key: 'light', label: 'Light', depth: 1, icon: EyeIcon },
    { key: 'camera', label: 'Camera', depth: 0 },
  ]

  it('is a tree of levelled items; a closed row hides its children; the toggle opens it', () => {
    render(<TreeView label="Outliner" rows={OUTLINER} indent={12} testId="outliner" />)
    expect(find('outliner')!.getAttribute('role')).toBe('tree')
    const shown = () => [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')].map((row) => row.dataset.key)
    expect(shown()).toEqual(['scene', 'cube', 'light', 'camera'])
    expect(rowOf('cube').getAttribute('aria-level')).toBe('2')
    expect(rowOf('cube').getAttribute('aria-expanded')).toBe('false')
    expect(rowOf('light').getAttribute('aria-expanded')).toBeNull()
    expect(rowOf('cube').style.paddingInlineStart).toBe('16px')
    expect(rowOf('light').querySelector('.kui-list-toggle-space')).not.toBeNull()
    const toggle = find('row-cube-toggle')!
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(toggle.getAttribute('aria-label')).toBe('Expand Cube')
    click(toggle)
    expect(shown()).toEqual(['scene', 'cube', 'mesh', 'light', 'camera'])
    // The toggle does not select.
    expect(selectedKeys()).toEqual([])
  })

  it('Right opens a closed row, then moves into it; Left closes an open row, then moves to its parent', () => {
    const onToggle = vi.fn()
    function Kit() {
      const [open, setOpen] = useState<Record<string, boolean>>({ scene: true, cube: false })
      return (
        <TreeView
          label="Outliner"
          rows={OUTLINER.map((row) => (row.expanded === undefined ? row : { ...row, expanded: open[row.key] }))}
          onToggle={(key, expanded) => {
            onToggle(key, expanded)
            setOpen((was) => ({ ...was, [key]: expanded }))
          }}
          defaultSelected={['cube']}
        />
      )
    }
    render(<Kit />)
    act(() => rowOf('cube').focus())
    press('ArrowRight')
    expect(onToggle).toHaveBeenLastCalledWith('cube', true)
    expect(rowOf('mesh')).not.toBeNull()
    press('ArrowRight')
    expect(document.activeElement).toBe(rowOf('mesh'))
    expect(selectedKeys()).toEqual(['mesh'])
    press('ArrowLeft')
    expect(document.activeElement).toBe(rowOf('cube'))
    press('ArrowLeft')
    expect(onToggle).toHaveBeenLastCalledWith('cube', false)
    press('ArrowLeft')
    expect(document.activeElement).toBe(rowOf('scene'))
  })
})

describe('ListBox keys and menus on an editor page', () => {
  it('keeps the keys it uses from the page around it, and leaves it the others', () => {
    const page = vi.fn()
    render(
      <div onKeyDown={(event) => page(event.key)}>
        <ListBox label="Sheets" rows={SHEETS} defaultSelected={['Sheet1']} />
      </div>,
    )
    act(() => rowOf('Sheet1').focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(rowOf('Sheet2'))
    press('Home')
    press('x')
    expect(page.mock.calls.map(([name]) => name)).toEqual(['x'])
  })

  it('opens the kit’s menu, not the browser’s, on a right-click on a row or the empty space', () => {
    const onContextMenu = vi.fn()
    const onBackgroundContextMenu = vi.fn()
    render(<ListBox label="Sheets" rows={SHEETS} onContextMenu={onContextMenu} onBackgroundContextMenu={onBackgroundContextMenu} testId="list" />)
    const onRow = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    act(() => {
      rowOf('Sheet2').dispatchEvent(onRow)
    })
    expect(onRow.defaultPrevented).toBe(true)
    expect(onContextMenu).toHaveBeenCalledWith('Sheet2', expect.anything())
    const onSpace = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    act(() => {
      find('list')!.dispatchEvent(onSpace)
    })
    expect(onSpace.defaultPrevented).toBe(true)
    expect(onBackgroundContextMenu).toHaveBeenCalledTimes(1)
  })

  it('draws a muted row with its lead and icon muted too', () => {
    render(<ListBox label="Objects" rows={[{ key: 'cube', label: 'Cube', icon: LayersIcon, lead: <EyeIcon size={12} />, muted: true }, { key: 'lamp', label: 'Lamp' }]} />)
    expect(rowOf('cube').hasAttribute('data-muted')).toBe(true)
    expect(rowOf('lamp').hasAttribute('data-muted')).toBe(false)
  })
})

describe('ListBox and TreeView data and hover', () => {
  it('puts data-* on the list and tells the kit the row under the pointer', () => {
    const onHover = vi.fn()
    render(<TreeView label="Project" rows={[{ key: 'a', label: 'A', testId: 'row-a' }, { key: 'b', label: 'B', testId: 'row-b' }]} data={{ panel: 'project' }} onHover={onHover} testId="tree" />)
    expect(find('tree')!.dataset.panel).toBe('project')
    // React hears a pointer coming onto a row from its pointerover (jsdom has no PointerEvent).
    act(() => {
      find('row-b')!.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }))
    })
    expect(onHover).toHaveBeenLastCalledWith('b')
    act(() => {
      find('row-b')!.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: document.body }))
    })
    expect(onHover).toHaveBeenLastCalledWith(null)
  })
})

/** Gives `element` a box (jsdom lays nothing out). */
function box(element: Element, top: number, height: number, left = 0, width = 200) {
  element.getBoundingClientRect = () => ({ top, bottom: top + height, left, right: left + width, height, width, x: left, y: top, toJSON: () => ({}) }) as DOMRect
}

function pointer(target: EventTarget, type: string, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

describe('ListBox groups, focus modes and row parts', () => {
  const FONTS: ListRow[] = [
    { key: 'doc:Arial', label: 'Arial', group: 'document' },
    { key: 'doc:Songti', label: 'Songti', group: 'document' },
    { key: 'pc:Georgia', label: 'Georgia', group: 'computer' },
    { key: 'pc:Helvetica', label: 'Helvetica', group: 'computer' },
  ]
  it('lists rows under group headings in role="group" elements; a foldable group folds and the keys pass its rows', () => {
    const onGroupToggle = vi.fn()
    function Fonts() {
      const [open, setOpen] = useState(true)
      return (
        <ListBox
          label="Fonts"
          rows={FONTS}
          groups={[
            { key: 'document', label: 'In this document', testId: 'fonts-document' },
            { key: 'computer', label: 'On this computer', expanded: open, trailing: 2, testId: 'fonts-computer' },
          ]}
          onGroupToggle={(key, next) => {
            onGroupToggle(key, next)
            setOpen(next)
          }}
          defaultSelected={['doc:Songti']}
          testId="fonts"
        />
      )
    }
    render(<Fonts />)
    const document_ = find('fonts-document')!
    expect(document_.getAttribute('role')).toBe('group')
    expect(document.getElementById(document_.getAttribute('aria-labelledby')!)?.textContent).toBe('In this document')
    expect([...document_.querySelectorAll('[role="option"]')].map((row) => row.textContent)).toEqual(['Arial', 'Songti'])
    expect(find('fonts-document-toggle')).toBeNull()
    act(() => rowOf('doc:Songti').focus())
    press('ArrowDown')
    expect(selectedKeys()).toEqual(['pc:Georgia'])
    act(() => rowOf('doc:Songti').focus())
    click(find('fonts-computer-toggle')!)
    expect(onGroupToggle).toHaveBeenCalledWith('computer', false)
    expect(find('fonts-computer')!.getAttribute('data-folded')).toBe('true')
    expect(rowOf('pc:Georgia')).toBeNull()
    expect(find('fonts-computer-heading')!.textContent).toBe('On this computer2')
    // Down from the last row of the open group finds nothing below.
    act(() => rowOf('doc:Songti').focus())
    expect(press('ArrowDown').defaultPrevented).toBe(false)
  })

  it('a list folds its own groups when the kit does not', () => {
    render(<ListBox label="Fonts" rows={FONTS} groups={[{ key: 'document', label: 'Doc' }, { key: 'computer', label: 'PC', expanded: false, testId: 'pc' }]} />)
    expect(rowOf('pc:Georgia')).toBeNull()
    click(find('pc-toggle')!)
    expect(rowOf('pc:Georgia')).not.toBeNull()
  })

  it('selectionFollowsFocus={false}: the arrows move only the focus; Space or Enter selects as a click does; a double-click activates', () => {
    const onSelect = vi.fn()
    const onActivate = vi.fn()
    render(<ListBox label="Swatches" rows={SHEETS} selected={['Sheet1']} selectionFollowsFocus={false} onSelect={onSelect} onActivate={onActivate} />)
    act(() => rowOf('Sheet1').focus())
    press('ArrowDown')
    press('ArrowDown')
    expect(document.activeElement).toBe(rowOf('Sheet3'))
    expect(onSelect).not.toHaveBeenCalled()
    expect(press('Enter').defaultPrevented).toBe(true)
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet3'], { key: 'Sheet3', how: 'replace' })
    expect(onActivate).not.toHaveBeenCalled()
    press('ArrowUp')
    press(' ')
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet2'], { key: 'Sheet2', how: 'replace' })
    act(() => {
      rowOf('Budget').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onActivate).toHaveBeenCalledWith('Budget', expect.anything())
  })

  it('focus="list": the list holds the focus and names its active row; a click leaves the focus on the list', () => {
    const onSelect = vi.fn()
    render(<TreeView label="Project" focus="list" selection="multiple" rows={SHEETS} onSelect={onSelect} id="project" testId="project" />)
    const list = find('project')!
    expect(list.tabIndex).toBe(0)
    expect([...list.querySelectorAll('.kui-list-row')].every((row) => !row.hasAttribute('tabindex'))).toBe(true)
    act(() => list.focus())
    expect(list.getAttribute('aria-activedescendant')).toBe('project-0')
    press('ArrowDown', {}, list)
    expect(list.getAttribute('aria-activedescendant')).toBe('project-1')
    expect(rowOf('Sheet2').hasAttribute('data-active')).toBe(true)
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet2'], { key: 'Sheet2', how: 'replace' })
    click(rowOf('Budget'), { metaKey: true })
    expect(document.activeElement).toBe(list)
    expect(list.getAttribute('aria-activedescendant')).toBe('project-3')
    expect(press('Home', {}, list).defaultPrevented).toBe(true)
    expect(rowOf('Sheet1').hasAttribute('data-active')).toBe(true)
    expect(press('PageDown', {}, list).defaultPrevented).toBe(true)
  })

  it('selectionOrder="click": rows come in the order they were added, a run from where it began', () => {
    const onSelect = vi.fn()
    render(<ListBox label="Items" selection="multiple" selectionOrder="click" rows={SHEETS} onSelect={onSelect} defaultSelected={[]} />)
    click(rowOf('Budget'))
    click(rowOf('Sheet1'), { ctrlKey: true })
    expect(onSelect).toHaveBeenLastCalledWith(['Budget', 'Sheet1'], { key: 'Sheet1', how: 'toggle' })
    click(rowOf('Sheet3'))
    click(rowOf('Sheet1'), { shiftKey: true })
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet3', 'Sheet2', 'Sheet1'], { key: 'Sheet1', how: 'range' })
  })

  it('a row with detail: presses and keys in it are its own, the row is a line above it', () => {
    const onSelect = vi.fn()
    const onActivate = vi.fn()
    const typed = vi.fn()
    const rows: ListRow[] = [
      { key: 'c1', label: 'First comment', detail: <textarea data-testid="edit" onKeyDown={typed} />, testId: 'c1' },
      { key: 'c2', label: 'Second comment', detail: <p data-testid="replies">Reply</p>, testId: 'c2' },
    ]
    render(<ListBox label="Comments" rows={rows} rowHeight={28} onSelect={onSelect} onActivate={onActivate} />)
    expect(find('c1')!.getAttribute('data-detail')).toBe('true')
    expect(find('c1')!.querySelector(':scope > .kui-list-line > .kui-list-label')?.textContent).toBe('First comment')
    expect((find('c1')!.querySelector('.kui-list-line') as HTMLElement).style.height).toBe('28px')
    expect(find('c1')!.style.height).toBe('')
    const edit = find('edit') as HTMLTextAreaElement
    act(() => edit.focus())
    for (const name of ['ArrowDown', ' ', 'Enter', 'Home']) expect(press(name, {}, edit).defaultPrevented).toBe(false)
    expect(typed).toHaveBeenCalledTimes(4)
    click(find('replies')!)
    act(() => {
      find('replies')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    })
    expect(onSelect).not.toHaveBeenCalled()
    expect(onActivate).not.toHaveBeenCalled()
    click(find('c2')!.querySelector('.kui-list-label')!)
    expect(onSelect).toHaveBeenCalledWith(['c2'], { key: 'c2', how: 'replace' })
  })

  it('kinds: a run and an added row stay within one kind; data-kind on the row', () => {
    const onSelect = vi.fn()
    const rows: ListRow[] = [
      { key: 'layer:1', label: 'Layer 1', kind: 'layer' },
      { key: 'item:1', label: 'Rect', kind: 'item', depth: 1 },
      { key: 'item:2', label: 'Oval', kind: 'item', depth: 1 },
      { key: 'layer:2', label: 'Layer 2', kind: 'layer' },
      { key: 'item:3', label: 'Text', kind: 'item', depth: 1 },
    ]
    render(<TreeView label="Layers" selection="multiple" rows={rows} onSelect={onSelect} />)
    expect(rowOf('layer:1').dataset.kind).toBe('layer')
    click(rowOf('item:1'))
    click(rowOf('item:3'), { shiftKey: true })
    expect(onSelect).toHaveBeenLastCalledWith(['item:1', 'item:2', 'item:3'], { key: 'item:3', how: 'range' })
    click(rowOf('layer:2'), { ctrlKey: true })
    expect(onSelect).toHaveBeenLastCalledWith(['layer:2'], { key: 'layer:2', how: 'replace' })
  })
})

describe('TreeView for layers and projects', () => {
  const many = (count: number): ListRow[] => Array.from({ length: count }, (_, index) => ({ key: `o${index}`, label: `Object ${index}`, testId: `o${index}` }))

  it('virtual: draws only the rows in view, with room kept for the rest; keys reach rows not drawn yet', () => {
    render(<TreeView label="Layers" rows={many(400)} rowHeight={26} virtual defaultSelected={['o0']} testId="layers" style={{ height: 300 }} />)
    const list = find('layers')!
    const drawn = list.querySelectorAll('.kui-list-row').length
    expect(drawn).toBeGreaterThan(10)
    expect(drawn).toBeLessThan(80)
    const spacers = [...list.querySelectorAll<HTMLElement>('.kui-list-spacer')]
    expect(spacers).toHaveLength(2)
    expect(Number.parseFloat(spacers[0].style.height) + drawn * 26 + Number.parseFloat(spacers[1].style.height)).toBe(400 * 26)
    expect(rowOf('o0').getAttribute('aria-setsize')).toBe('400')
    expect(rowOf('o0').getAttribute('aria-posinset')).toBe('1')
    act(() => rowOf('o0').focus())
    press('End')
    expect(rowOf('o399')).not.toBeNull()
    expect(document.activeElement).toBe(rowOf('o399'))
    expect(selectedKeys()).toEqual(['o399'])
    expect(list.querySelectorAll('.kui-list-row').length).toBeLessThan(80)
  })

  it('pointer drag: past the threshold the rows move, the target is marked, the drop gets the keys; the click after it is no click', () => {
    const onDrop = vi.fn()
    const onSelect = vi.fn()
    const rows: ListRow[] = [
      { key: 'a', label: 'A', expanded: true },
      { key: 'b', label: 'B', depth: 1 },
      { key: 'c', label: 'C', depth: 1 },
      { key: 'd', label: 'D' },
    ]
    render(<TreeView label="Layers" rows={rows} selection="multiple" selected={['b', 'c']} onSelect={onSelect} onToggle={() => undefined} dropPositions="any" pointerDrag={{ onDrop }} testId="layers" />)
    const list = find('layers')!
    box(list, 0, 200)
    rows.forEach((row, index) => box(rowOf(row.key), index * 20, 20))
    pointer(rowOf('b'), 'pointerdown', { clientX: 50, clientY: 30 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 32 })
    expect(list.hasAttribute('data-dragging')).toBe(false)
    pointer(window, 'pointermove', { clientX: 50, clientY: 70 })
    expect(list.getAttribute('data-dragging')).toBe('true')
    expect(rowOf('b').getAttribute('data-dragging')).toBe('true')
    expect(rowOf('c').getAttribute('data-dragging')).toBe('true')
    // Over D's middle: inside it.
    expect(rowOf('d').getAttribute('data-drop')).toBe('inside')
    // Over C, which moves: no target.
    pointer(window, 'pointermove', { clientX: 50, clientY: 50 })
    expect(rowOf('c').hasAttribute('data-drop')).toBe(false)
    // D's top quarter: before it.
    pointer(window, 'pointermove', { clientX: 50, clientY: 62 })
    expect(rowOf('d').getAttribute('data-drop')).toBe('before')
    pointer(window, 'pointerup', { clientX: 50, clientY: 62, altKey: true })
    expect(onDrop).toHaveBeenCalledTimes(1)
    const [target, drag] = onDrop.mock.calls[0]
    expect(target).toEqual({ key: 'd', position: 'before' })
    expect(drag.keys).toEqual(['b', 'c'])
    expect(drag.from).toBe('b')
    expect(drag.event.altKey).toBe(true)
    expect(list.hasAttribute('data-dragging')).toBe(false)
    expect(rowOf('d').hasAttribute('data-drop')).toBe(false)
    click(rowOf('b'))
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('pointer drag: resolveDrop sends a drop over an item to its folder (marked), canDrop refuses, Escape cancels, below the rows is the empty space', () => {
    const onDrop = vi.fn()
    const onEnd = vi.fn()
    const rows: ListRow[] = [
      { key: 'bin', label: 'Footage', expanded: true },
      { key: 'clip', label: 'Clip', depth: 1 },
      { key: 'comp', label: 'Comp' },
    ]
    render(
      <TreeView
        label="Project"
        rows={rows}
        onToggle={() => undefined}
        resolveDrop={({ key }) => (key === 'clip' ? { key: 'bin', position: 'inside' } : key === 'comp' ? { key: 'comp', position: 'inside' } : { key, position: 'inside' })}
        pointerDrag={{ onDrop, onEnd, canDrop: (target) => target.key !== 'comp' }}
        testId="project"
      />,
    )
    const list = find('project')!
    box(list, 0, 200)
    rows.forEach((row, index) => box(rowOf(row.key), index * 20, 20))
    pointer(rowOf('comp'), 'pointerdown', { clientX: 50, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 30 })
    expect(rowOf('bin').getAttribute('data-drop')).toBe('inside')
    expect(rowOf('clip').hasAttribute('data-drop')).toBe(false)
    pointer(window, 'pointermove', { clientX: 50, clientY: 150 })
    expect(list.getAttribute('data-drop')).toBe('inside')
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      document.body.dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(true)
    expect(list.hasAttribute('data-drop')).toBe(false)
    expect(onEnd).toHaveBeenCalledWith(false, expect.anything())
    pointer(window, 'pointerup', { clientX: 50, clientY: 150 })
    expect(onDrop).not.toHaveBeenCalled()
    // Dragging the clip onto the comp: refused.
    pointer(rowOf('clip'), 'pointerdown', { clientX: 50, clientY: 30 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 50 })
    expect(rowOf('comp').hasAttribute('data-drop')).toBe(false)
    pointer(window, 'pointerup', { clientX: 50, clientY: 50 })
    expect(onDrop).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenLastCalledWith(false, expect.anything())
  })

  it('pointer drag: a drop calls onDrop before onEnd, so a kit that clears its drag in onEnd still has it in onDrop', () => {
    const calls: string[] = []
    const rows: ListRow[] = [
      { key: 'a', label: 'A' },
      { key: 'b', label: 'B' },
      { key: 'c', label: 'C' },
    ]
    let held: string | null = null
    render(
      <TreeView
        label="Layers"
        rows={rows}
        onToggle={() => undefined}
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
        testId="layers"
      />,
    )
    box(find('layers')!, 0, 200)
    rows.forEach((row, index) => box(rowOf(row.key), index * 20, 20))
    pointer(rowOf('a'), 'pointerdown', { clientX: 50, clientY: 10 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 42 })
    pointer(window, 'pointerup', { clientX: 50, clientY: 42 })
    expect(calls).toEqual(['drop a c inside', 'end true false'])
    // Escape still ends it without a drop.
    pointer(rowOf('a'), 'pointerdown', { clientX: 50, clientY: 10 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 42 })
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    pointer(window, 'pointerup', { clientX: 50, clientY: 42 })
    expect(calls).toEqual(['drop a c inside', 'end true false', 'end false true'])
  })

  it('a press on a row control or with Shift does not drag; a row with draggable false does not', () => {
    const onStart = vi.fn()
    const rows: ListRow[] = [
      { key: 'a', label: 'A', trailing: <button type="button" data-testid="eye" /> },
      { key: 'b', label: 'B', draggable: false },
    ]
    render(<TreeView label="Layers" rows={rows} pointerDrag={{ onDrop: () => undefined, onStart }} testId="layers" />)
    box(find('layers')!, 0, 100)
    pointer(find('eye')!, 'pointerdown', { clientX: 5, clientY: 5 })
    pointer(window, 'pointermove', { clientX: 5, clientY: 60 })
    pointer(rowOf('a'), 'pointerdown', { clientX: 5, clientY: 5, shiftKey: true })
    pointer(window, 'pointermove', { clientX: 5, clientY: 60 })
    pointer(rowOf('b'), 'pointerdown', { clientX: 5, clientY: 25 })
    pointer(window, 'pointermove', { clientX: 5, clientY: 60 })
    pointer(window, 'pointerup', { clientX: 5, clientY: 60 })
    expect(onStart).not.toHaveBeenCalled()
  })

  it('native drags take resolveDrop too: the folder is marked and gets the drop', () => {
    const onDrop = vi.fn()
    const rows: ListRow[] = [
      { key: 'bin', label: 'Footage', expanded: true },
      { key: 'clip', label: 'Clip', depth: 1 },
    ]
    render(<TreeView label="Project" rows={rows} onToggle={() => undefined} resolveDrop={({ key }) => ({ key: key === 'clip' ? 'bin' : key, position: 'inside' })} canDrop={() => true} onDrop={onDrop} />)
    const drag = (type: string) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true }) as MouseEvent & { dataTransfer: unknown }
      Object.defineProperty(event, 'dataTransfer', { value: { types: ['x'], getData: () => '' } })
      act(() => {
        rowOf('clip').dispatchEvent(event)
      })
      return event
    }
    expect(drag('dragover').defaultPrevented).toBe(true)
    expect(rowOf('bin').getAttribute('data-drop')).toBe('inside')
    expect(rowOf('clip').hasAttribute('data-drop')).toBe(false)
    drag('drop')
    expect(onDrop).toHaveBeenCalledWith({ key: 'bin', position: 'inside' }, expect.anything())
  })

  it('start: content before the indent and toggle; Alt on a toggle opens every row under it', () => {
    const onToggle = vi.fn()
    const rows: ListRow[] = [
      { key: 'a', label: 'A', expanded: false, start: <span data-testid="eye-a" />, testId: 'a' },
      { key: 'b', label: 'B', depth: 1, expanded: false, start: <span data-testid="eye-b" /> },
    ]
    render(<TreeView label="Layers" rows={rows} indent={12} onToggle={onToggle} />)
    const row = find('a')!
    expect(row.firstElementChild?.className).toBe('kui-list-start')
    expect(row.children[1].className).toBe('kui-list-indent')
    expect(row.children[2].className).toBe('kui-list-toggle')
    expect(row.style.paddingInlineStart).toBe('')
    click(find('a-toggle')!, { altKey: true })
    expect(onToggle).toHaveBeenCalledWith('a', true, { deep: true })
  })

  it('without the kit, Alt on a toggle opens the rows under it too', () => {
    const rows: ListRow[] = [
      { key: 'a', label: 'A', expanded: false, testId: 'a' },
      { key: 'b', label: 'B', depth: 1, expanded: false },
      { key: 'c', label: 'C', depth: 2 },
    ]
    render(<TreeView label="Layers" rows={rows} />)
    click(find('a-toggle')!, { altKey: true })
    expect(rowOf('c')).not.toBeNull()
  })
})

describe('Rename fields hold the name before they take the focus', () => {
  it('a ListBox rename opens with the whole name in the field, selected and focused', () => {
    render(<ListBox label="Sheets" rows={SHEETS} renaming="Sheet2" onRename={() => undefined} renameTestId="rename" />)
    const field = find('rename') as HTMLInputElement
    expect(field.value).toBe('Sheet2')
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 6])
  })

  it('a row that appears after `renaming` is set opens with its name selected', () => {
    function Kit() {
      const [rows, setRows] = useState<ListRow[]>(SHEETS)
      return (
        <>
          <TreeView label="Layers" rows={rows} renaming="Group 1" onRename={() => undefined} renameTestId="rename" />
          <button type="button" data-testid="add" onClick={() => setRows([...SHEETS, { key: 'Group 1', label: 'Group 1' }])} />
        </>
      )
    }
    render(<Kit />)
    expect(find('rename')).toBeNull()
    click(find('add')!)
    const field = find('rename') as HTMLInputElement
    expect(field.value).toBe('Group 1')
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 7])
  })
})

describe('Lists for layers, fonts, slides and comments', () => {
  it('rowPitch: rows stand pitch apart, and a pointer drag over the gap aims at the row above it', () => {
    const onDrop = vi.fn()
    const rows: ListRow[] = ['a', 'b', 'c'].map((key) => ({ key, label: key.toUpperCase() }))
    render(<TreeView label="Layers" rows={rows} rowHeight={32} rowPitch={38} dropPositions="any" pointerDrag={{ onDrop }} testId="layers" />)
    expect(rowOf('a').style.height).toBe('32px')
    expect(rowOf('a').style.marginBottom).toBe('6px')
    box(find('layers')!, 0, 200)
    rows.forEach((row, index) => box(rowOf(row.key), index * 38, 32))
    pointer(rowOf('a'), 'pointerdown', { clientX: 50, clientY: 10 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 60 })
    // y 72 is in the gap under B (38–70 the row, 70–76 the gap): B's bottom quarter.
    pointer(window, 'pointermove', { clientX: 50, clientY: 73 })
    expect(rowOf('b').getAttribute('data-drop')).toBe('after')
    pointer(window, 'pointerup', { clientX: 50, clientY: 73 })
    expect(onDrop).toHaveBeenCalledWith({ key: 'b', position: 'after' }, expect.anything())
  })

  it('virtual with groups: only the headings and rows in view are drawn, at their places', () => {
    const families = Array.from({ length: 300 }, (_, at) => `Family ${at}`)
    const rows: ListRow[] = [
      ...families.slice(0, 5).map((name) => ({ key: `recent:${name}`, label: name, group: 'recent' })),
      ...families.map((name) => ({ key: `all:${name}`, label: name, group: 'all' })),
    ]
    render(<ListBox label="Fonts" rows={rows} groups={[{ key: 'recent', label: 'Recent' }, { key: 'all', label: 'All fonts' }]} virtual rowHeight={26} rowPitch={32} groupHeight={24} testId="fonts" />)
    const list = find('fonts')!
    expect(list.hasAttribute('data-virtual')).toBe(true)
    expect(list.querySelectorAll('.kui-list-row').length).toBeLessThan(40)
    expect([...list.querySelectorAll('.kui-list-heading')].map((one) => one.textContent)).toEqual(['Recent', 'All fonts'])
    const heights = [...list.querySelectorAll<HTMLElement>('.kui-list-spacer')].reduce((sum, one) => sum + Number.parseFloat(one.style.height || '0'), 0)
    const drawn = list.querySelectorAll('.kui-list-row').length
    // Everything is accounted for: two headings, every row's pitch.
    expect(heights + drawn * 32 + 2 * 24).toBe(2 * 24 + 305 * 32)
    // The keys reach rows that are not drawn.
    act(() => rowOf('recent:Family 0').focus())
    press('End')
    expect(document.activeElement).toBe(rowOf('all:Family 299'))
    expect(list.querySelectorAll('.kui-list-row').length).toBeLessThan(40)
  })

  it('foldKeys: Left folds a row’s group and moves to its heading; Right unfolds; Down and Up pass the heading', () => {
    const rows: ListRow[] = [
      { key: 'blur', label: 'Blur', group: 'stylize' },
      { key: 'glow', label: 'Glow', group: 'stylize' },
      { key: 'cut', label: 'Cut', group: 'keying' },
    ]
    render(
      <ListBox
        label="Effects"
        rows={rows}
        foldKeys
        groups={[
          { key: 'stylize', label: 'Stylize', expanded: true, testId: 'g-stylize' },
          { key: 'keying', label: 'Keying', expanded: true, testId: 'g-keying' },
        ]}
      />,
    )
    act(() => rowOf('glow').focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(find('g-keying-toggle'))
    press('ArrowDown')
    expect(document.activeElement).toBe(rowOf('cut'))
    press('ArrowUp')
    press('ArrowUp')
    expect(document.activeElement).toBe(rowOf('glow'))
    press('ArrowLeft')
    expect(document.activeElement).toBe(find('g-stylize-toggle'))
    expect(find('g-stylize-toggle')!.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('.kui-list-row[data-key="blur"]')).toBeNull()
    press('ArrowRight')
    expect(find('g-stylize-toggle')!.getAttribute('aria-expanded')).toBe('true')
    press('ArrowDown')
    expect(document.activeElement).toBe(rowOf('blur'))
  })

  it('a pointer drag can draw a floating copy under the pointer', () => {
    const rows: ListRow[] = ['a', 'b'].map((key) => ({ key, label: key }))
    render(<ListBox label="Pages" rows={rows} selection="multiple" selected={['a', 'b']} pointerDrag={{ onDrop: () => undefined, preview: (drag) => `${drag.keys.length} pages` }} testId="pages" />)
    box(find('pages')!, 0, 100)
    rows.forEach((row, index) => box(rowOf(row.key), index * 20, 20))
    pointer(rowOf('a'), 'pointerdown', { clientX: 50, clientY: 10 })
    pointer(window, 'pointermove', { clientX: 60, clientY: 40 })
    const copy = find('pages-drag-preview')!
    expect(copy.textContent).toBe('2 pages')
    expect(copy.style.left).toBe('72px')
    expect(copy.closest('.kui-layer')).not.toBeNull()
    pointer(window, 'pointerup', { clientX: 60, clientY: 40 })
    expect(find('pages-drag-preview')).toBeNull()
  })

  it('a live drag moves the other rows aside and aims where they stood', () => {
    const onDrop = vi.fn()
    const rows: ListRow[] = ['s1', 's2', 's3', 's4'].map((key) => ({ key, label: key }))
    render(<ListBox label="Slides" rows={rows} dropPositions="between" pointerDrag={{ onDrop, live: true }} testId="slides" />)
    box(find('slides')!, 0, 400)
    rows.forEach((row, index) => box(rowOf(row.key), index * 100, 100))
    pointer(rowOf('s1'), 'pointerdown', { clientX: 50, clientY: 50 })
    pointer(window, 'pointermove', { clientX: 50, clientY: 280 })
    expect(find('slides')!.getAttribute('data-dragging')).toBe('live')
    // Over s3's bottom half: s1 goes after s3; s2 and s3 move up a row, s1 down two.
    expect(rowOf('s3').getAttribute('data-drop')).toBe('after')
    expect(rowOf('s2').style.transform).toBe('translateY(-100px)')
    expect(rowOf('s3').style.transform).toBe('translateY(-100px)')
    expect(rowOf('s1').style.transform).toBe('translateY(200px)')
    expect(rowOf('s4').style.transform).toBe('')
    pointer(window, 'pointerup', { clientX: 50, clientY: 280 })
    expect(onDrop).toHaveBeenCalledWith({ key: 's3', position: 'after' }, expect.anything())
    expect(rowOf('s2').style.transform).toBe('')
  })

  it('in a list of rows with detail, selectionFollowsFocus={false} keeps the arrows from choosing', () => {
    const onSelect = vi.fn()
    const rows: ListRow[] = ['c1', 'c2'].map((key) => ({ key, label: key, detail: key === 'c1' ? <textarea data-testid="reply" /> : undefined }))
    render(<ListBox label="Comments" rows={rows} selected={['c1']} onSelect={onSelect} selectionFollowsFocus={false} />)
    act(() => rowOf('c1').focus())
    press('ArrowDown')
    expect(document.activeElement).toBe(rowOf('c2'))
    expect(onSelect).not.toHaveBeenCalled()
    // Keys typed in a row's detail are its own.
    act(() => find('reply')!.focus())
    press('ArrowUp')
    expect(document.activeElement).toBe(find('reply'))
  })
})

describe('ListBox and TreeView: toggle ids, keepFocus, focus lost, partial renames, menus without selecting', () => {
  it('a tree toggle carries the row\'s toggleUiId', () => {
    render(<TreeView label="Bins" rows={[{ key: 'a', label: 'Bin', expanded: false, testId: 'bin', toggleUiId: 'control:project.bin.toggle' }]} />)
    expect(find('bin-toggle')!.getAttribute('data-kit-ui-id')).toBe('control:project.bin.toggle')
  })

  it('keepFocus: a press on a row selects it and leaves the keyboard where it was', () => {
    const onSelect = vi.fn()
    render(
      <>
        <button type="button" data-testid="canvas" />
        <ListBox label="Layers" rows={SHEETS} keepFocus onSelect={onSelect} />
      </>,
    )
    act(() => find('canvas')!.focus())
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      rowOf('Sheet2').dispatchEvent(down)
    })
    expect(down.defaultPrevented).toBe(true)
    click(rowOf('Sheet2'))
    expect(onSelect).toHaveBeenLastCalledWith(['Sheet2'], { key: 'Sheet2', how: 'replace' })
    expect(document.activeElement).toBe(find('canvas'))
  })

  it('onFocusLost: the focused row deleted hands the keyboard to the kit', () => {
    const lost = vi.fn()
    function Panel() {
      const [rows, setRows] = useState(SHEETS)
      return (
        <ListBox
          label="Sheets"
          rows={rows}
          onFocusLost={lost}
          onKeyDown={(event) => {
            if (event.key === 'Delete') setRows((all) => all.filter((row) => row.key !== (event.target as HTMLElement).dataset.key))
          }}
        />
      )
    }
    render(<Panel />)
    act(() => rowOf('Sheet2').focus())
    press('Delete')
    expect(rowOf('Sheet2')).toBeNull()
    expect(lost).toHaveBeenCalledWith('Sheet2')
    // A row that loses the focus to something else and then goes is not reported.
    act(() => rowOf('Sheet3').focus())
    act(() => (document.activeElement as HTMLElement).blur())
    expect(lost).toHaveBeenCalledTimes(1)
  })

  it('renameSelect and renameText: the rename starts from renameText, the stem selected', () => {
    render(<ListBox label="Files" rows={[{ key: 'f', label: <b>Intro.mp4 (2)</b>, text: 'Intro clip', renameText: 'Intro.mp4' }]} renaming="f" onRename={() => undefined} renameSelect={renameStem} renameTestId="rename" />)
    const field = find('rename') as HTMLInputElement
    expect(field.value).toBe('Intro.mp4')
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 5])
    expect(rowOf('f').getAttribute('aria-label')).toBe('Intro clip')
    expect(renameStem('.env')).toEqual([0, 4])
  })

  it('contextMenuSelects={false}: a right-click on an unselected row leaves the selection', () => {
    const onSelect = vi.fn()
    const onContextMenu = vi.fn()
    render(<ListBox label="Sheets" rows={SHEETS} defaultSelected={['Sheet1']} onSelect={onSelect} onContextMenu={onContextMenu} contextMenuSelects={false} />)
    act(() => {
      rowOf('Sheet3').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    })
    expect(onContextMenu).toHaveBeenCalledWith('Sheet3', expect.anything())
    expect(onSelect).not.toHaveBeenCalled()
    expect(selectedKeys()).toEqual(['Sheet1'])
  })
})

// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, createRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createStrings, StringsProvider, TESSERA_CATALOGS } from './context'
import { Card, CardContent, CardHeader, Disclosure, Field, PasswordInput, Select, TextInput, Textarea } from './forms'
import { Button, ButtonLink } from './ui'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null

function render(node: React.ReactNode) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(node))
  return host
}

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

describe('Button', () => {
  it('keeps the editor chrome default and adds sizes and variants', () => {
    const out = render(
      <>
        <Button>Plain</Button>
        <Button variant="danger" size="lg">
          Delete
        </Button>
      </>,
    )
    const [plain, danger] = out.querySelectorAll('button')
    expect(plain.getAttribute('data-variant')).toBeNull()
    expect(plain.getAttribute('data-size')).toBeNull()
    expect(plain.type).toBe('button')
    expect(danger.getAttribute('data-variant')).toBe('danger')
    expect(danger.getAttribute('data-size')).toBe('lg')
  })
})

describe('TextInput onCommit', () => {
  const nativeValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  const typeInto = (field: HTMLInputElement, text: string) =>
    act(() => {
      nativeValue.call(field, text)
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
  const press = (field: HTMLInputElement, key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    act(() => {
      field.dispatchEvent(event)
    })
    return event
  }

  it('commits on Enter only when the text changed, and says typing is done', () => {
    const onCommit = vi.fn()
    const onDone = vi.fn()
    const onChange = vi.fn()
    const out = render(<TextInput aria-label="Name" value="Layer 1" onCommit={onCommit} onDone={onDone} onChange={onChange} />)
    const field = out.querySelector('input') as HTMLInputElement
    press(field, 'Enter')
    expect(onCommit).not.toHaveBeenCalled()
    expect(onDone).toHaveBeenCalledOnce()
    typeInto(field, 'Header')
    expect(onChange).toHaveBeenCalledOnce()
    expect(field.value).toBe('Header')
    press(field, 'Enter')
    expect(onCommit).toHaveBeenCalledWith('Header')
    // Enter then a blur commits once.
    act(() => field.blur())
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('commits on blur; Escape puts the committed text back and keeps the key only then', () => {
    const onCommit = vi.fn()
    const out = render(<TextInput aria-label="Name" value="Layer 1" onCommit={onCommit} />)
    const field = out.querySelector('input') as HTMLInputElement
    act(() => field.focus())
    typeInto(field, 'Draft')
    const escape = press(field, 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(field.value).toBe('Layer 1')
    expect(press(field, 'Escape').defaultPrevented).toBe(false)
    act(() => field.blur())
    expect(onCommit).not.toHaveBeenCalled()
    act(() => field.focus())
    typeInto(field, 'Blurred')
    act(() => field.blur())
    expect(onCommit).toHaveBeenCalledWith('Blurred')
  })

  it('selects all on focus, and follows a new value while not typed into', () => {
    const out = render(<TextInput aria-label="Name" value="Layer 1" onCommit={() => undefined} />)
    const field = out.querySelector('input') as HTMLInputElement
    act(() => field.focus())
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 7])
    act(() => root!.render(<TextInput aria-label="Name" value="Renamed" onCommit={() => undefined} />))
    expect(field.value).toBe('Renamed')
    typeInto(field, 'Typed')
    act(() => root!.render(<TextInput aria-label="Name" value="Other" onCommit={() => undefined} />))
    expect(field.value).toBe('Typed')
  })

  it('a blur inside onDone after Escape commits nothing; after Enter it commits once', () => {
    const onCommit = vi.fn()
    const values: string[] = []
    const out = render(
      <TextInput
        aria-label="Name"
        value="Layer 1"
        onCommit={onCommit}
        onDone={() => {
          const field = document.activeElement as HTMLInputElement
          values.push(field.value)
          field.blur()
        }}
      />,
    )
    const field = out.querySelector('input') as HTMLInputElement
    act(() => field.focus())
    typeInto(field, 'Draft')
    press(field, 'Escape')
    expect(onCommit).not.toHaveBeenCalled()
    expect(field.value).toBe('Layer 1')
    act(() => field.focus())
    typeInto(field, 'Header')
    press(field, 'Enter')
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(onCommit).toHaveBeenCalledWith('Header')
    expect(document.activeElement).not.toBe(field)
  })

  it('blurOnDone leaves the field after Enter and after Escape, before onDone', () => {
    const onCommit = vi.fn()
    const focusedAtDone: (Element | null)[] = []
    const out = render(
      <>
        <TextInput aria-label="Name" value="Layer 1" onCommit={onCommit} blurOnDone onDone={() => focusedAtDone.push(document.activeElement)} />
        <TextInput aria-label="Kept" value="x" onCommit={() => undefined} />
      </>,
    )
    const [field, kept] = [...out.querySelectorAll('input')]
    act(() => field.focus())
    typeInto(field, 'Draft')
    press(field, 'Escape')
    expect(document.activeElement).not.toBe(field)
    expect(field.value).toBe('Layer 1')
    act(() => field.focus())
    typeInto(field, 'Header')
    press(field, 'Enter')
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(onCommit).toHaveBeenCalledWith('Header')
    expect(document.activeElement).not.toBe(field)
    expect(focusedAtDone).toHaveLength(2)
    expect(focusedAtDone.includes(field)).toBe(false)
    // Without it the field keeps the keyboard.
    act(() => kept.focus())
    press(kept, 'Enter')
    expect(document.activeElement).toBe(kept)
  })

  it('a plain TextInput passes no commit props to the input', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      render(<TextInput aria-label="Plain" defaultValue="x" onDone={() => undefined} />)
      expect(errors).not.toHaveBeenCalled()
    } finally {
      errors.mockRestore()
    }
  })
})

describe('TextInput', () => {
  it('forwards its ref and props, defaults to the dense size, and marks invalid', () => {
    const ref = createRef<HTMLInputElement>()
    const out = render(<TextInput ref={ref} placeholder="Name" invalid className="extra" />)
    const input = out.querySelector('input')!
    expect(ref.current).toBe(input)
    expect(input.className).toBe('kui-input extra')
    expect(input.getAttribute('data-size')).toBe('sm')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })
})

describe('PasswordInput', () => {
  it('shows and hides the password with a labelled button outside the tab order', () => {
    const out = render(<PasswordInput defaultValue="secret" />)
    const input = out.querySelector('input')!
    const toggle = out.querySelector('button')!
    expect(input.type).toBe('password')
    expect(toggle.getAttribute('aria-label')).toBe('Show password')
    expect(toggle.tabIndex).toBe(-1)
    act(() => toggle.click())
    expect(input.type).toBe('text')
    expect(toggle.getAttribute('aria-label')).toBe('Hide password')
  })

  it('takes its labels from the editor strings', () => {
    const out = render(
      <StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
        <PasswordInput />
      </StringsProvider>,
    )
    expect(out.querySelector('button')!.getAttribute('aria-label')).toBe(TESSERA_CATALOGS['zh-CN'].passwordShow)
  })

  it('puts className on the field, like TextInput, and wrapperClassName on the box around it', () => {
    const out = render(<PasswordInput className="field-look" wrapperClassName="row-width" />)
    expect(out.querySelector('input')!.className).toBe('kui-input field-look')
    expect(out.querySelector('.kui-password')!.className).toBe('kui-password row-width')
  })
})

describe('Select and Textarea', () => {
  it('is a native select that reports changes', () => {
    const onChange = vi.fn()
    const out = render(
      <Select size="lg" value="b" onChange={onChange}>
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    )
    const select = out.querySelector('select')!
    expect(select.value).toBe('b')
    expect(out.querySelector('.kui-select')?.getAttribute('data-size')).toBe('lg')
    act(() => {
      select.value = 'a'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('draws a textarea', () => {
    expect(render(<Textarea rows={3} />).querySelector('textarea')?.className).toBe('kui-textarea')
  })
})

describe('Field', () => {
  it('labels the control and describes it with the hint, or the error instead', () => {
    const out = render(
      <Field label="Email" hint="We never share it." error="Enter an email address.">
        {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} />}
      </Field>,
    )
    const input = out.querySelector('input')!
    const label = out.querySelector('label')!
    const note = out.querySelector('.kui-form-note')!
    expect(label.htmlFor).toBe(input.id)
    expect(input.getAttribute('aria-describedby')).toBe(note.id)
    expect(note.textContent).toBe('Enter an email address.')
    expect(note.getAttribute('role')).toBe('alert')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })
})

describe('Card and Disclosure', () => {
  it('draws a card', () => {
    const out = render(
      <Card>
        <CardHeader>Title</CardHeader>
        <CardContent>Body</CardContent>
      </Card>,
    )
    expect(out.querySelector('.kui-card .kui-card-header')?.textContent).toBe('Title')
  })

  it('opens and closes, and reports closing', () => {
    const onClose = vi.fn()
    const out = render(
      <Disclosure title="Advanced" onClose={onClose}>
        Body
      </Disclosure>,
    )
    const trigger = out.querySelector('button')!
    expect(out.textContent).not.toContain('Body')
    act(() => trigger.click())
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.getElementById(trigger.getAttribute('aria-controls')!)?.textContent).toBe('Body')
    act(() => trigger.click())
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(out.textContent).not.toContain('Body')
  })
})

describe('ButtonLink and TextInput prefix', () => {
  it('draws a link as a button, or through a router’s own link', () => {
    const out = render(
      <>
        <ButtonLink variant="primary" size="md" href="/sign-in">
          Sign in
        </ButtonLink>
        <ButtonLink render={(props) => <a data-router="yes" href="/home" {...props} />}>Home</ButtonLink>
      </>,
    )
    const [plain, routed] = out.querySelectorAll('a')
    expect(plain.className).toBe('kui-button')
    expect(plain.getAttribute('data-variant')).toBe('primary')
    expect(plain.getAttribute('href')).toBe('/sign-in')
    expect(routed.dataset.router).toBe('yes')
    expect(routed.className).toBe('kui-button')
  })

  it('puts a prefix inside the field, keeping the field itself the input', () => {
    const ref = createRef<HTMLInputElement>()
    const out = render(<TextInput ref={ref} prefix={<span>@</span>} wrapperClassName="w-60" aria-label="Handle" />)
    const box = out.querySelector('.kui-input-affix')!
    expect(box.className).toBe('kui-input-affix w-60')
    expect(box.querySelector('.kui-input-prefix')?.getAttribute('aria-hidden')).toBe('true')
    expect(ref.current).toBe(out.querySelector('input.kui-input'))
    expect(render(<PasswordInput prefix={<span>k</span>} aria-label="Key" />).querySelector('.kui-password .kui-input-affix input')).not.toBeNull()
  })
})

describe('Disclosure held open from outside', () => {
  it('follows open and reports the person’s toggles', () => {
    const seen: boolean[] = []
    const out = render(
      <Disclosure title="Advanced filters" open onOpenChange={(open) => seen.push(open)}>
        Filters
      </Disclosure>,
    )
    expect(out.textContent).toContain('Filters')
    act(() => (out.querySelector('.kui-disclosure-trigger') as HTMLButtonElement).click())
    expect(seen).toEqual([false])
    expect(out.textContent).toContain('Filters')
  })
})

describe('danger-outline', () => {
  it('marks a quiet destructive button', () => {
    const out = render(<Button variant="danger-outline">Disable</Button>)
    expect(out.querySelector('button')?.getAttribute('data-variant')).toBe('danger-outline')
  })
})

describe('Textarea autoSize', () => {
  it('grows with its text between its rows, and scrolls past the most', () => {
    const out = render(<Textarea aria-label="Notes" autoSize={{ minRows: 2, maxRows: 4 }} value="one" onChange={() => undefined} />)
    const area = out.querySelector('textarea') as HTMLTextAreaElement
    expect(area.getAttribute('data-auto-size')).toBe('true')
    // jsdom lays nothing out: scrollHeight is 0, so the least rows hold.
    expect(area.style.height).not.toBe('')
    expect(area.style.overflowY).toBe('hidden')
    expect(render(<Textarea aria-label="Plain" />).querySelector('textarea')?.style.height).toBe('')
  })
  it('a fractional line height: one line of text is one line, not two', () => {
    // The browser rounds scrollHeight to whole pixels: a 16.8 px line reads as 17.
    const lines = { count: 1 }
    const style = vi.spyOn(window, 'getComputedStyle').mockImplementation(
      () => ({ lineHeight: '16.8px', fontSize: '12px', paddingTop: '4px', paddingBottom: '4px', borderTopWidth: '1px', borderBottomWidth: '1px' }) as unknown as CSSStyleDeclaration,
    )
    const height = vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(() => Math.round(lines.count * 16.8) + 8)
    try {
      const area = render(<Textarea aria-label="Comment" autoSize={{ maxRows: 6 }} value="one" onChange={() => undefined} />).querySelector('textarea') as HTMLTextAreaElement
      expect(parseFloat(area.style.height)).toBeCloseTo(16.8 + 8 + 2, 3)
      lines.count = 3
      act(() => root!.render(<Textarea aria-label="Comment" autoSize={{ maxRows: 6 }} value={'one\ntwo\nthree'} onChange={() => undefined} />))
      expect(parseFloat(area.style.height)).toBeCloseTo(3 * 16.8 + 8 + 2, 3)
    } finally {
      style.mockRestore()
      height.mockRestore()
    }
  })
})

describe('the control scale', () => {
  it('sizes buttons, fields and selects from 3xs to lg, and keeps the defaults', () => {
    const out = render(
      <>
        <Button size="xs">Panel</Button>
        <Button size="2xs">Ribbon</Button>
        <Button size="3xs" iconOnly aria-label="Pick" />
        <TextInput aria-label="Plain" />
        <TextInput aria-label="Dense" size="2xs" />
        <Select aria-label="Node" size="3xs" />
        <Textarea aria-label="Note" size="xs" />
        <Textarea aria-label="Default" />
      </>,
    )
    expect([...out.querySelectorAll('button')].map((button) => button.getAttribute('data-size'))).toEqual(['xs', '2xs', '3xs'])
    const [plain, dense] = out.querySelectorAll('input')
    expect(plain.getAttribute('data-size')).toBe('sm')
    expect(plain.hasAttribute('data-inline')).toBe(false)
    expect(dense.getAttribute('data-size')).toBe('2xs')
    expect(out.querySelector('.kui-select')?.getAttribute('data-size')).toBe('3xs')
    // The 3xs chevron is 10px; the dense sizes 12px; sm and up 14px.
    expect(out.querySelector('.kui-select-chevron')?.getAttribute('width')).toBe('10')
    const [note, plainArea] = out.querySelectorAll('textarea')
    expect(note.getAttribute('data-size')).toBe('xs')
    expect(plainArea.hasAttribute('data-size')).toBe(false)
  })
})

describe('Button pressed', () => {
  it('is a toggle with aria-pressed only when given', () => {
    const out = render(
      <>
        <Button pressed>On</Button>
        <Button pressed={false}>Off</Button>
        <Button>Plain</Button>
      </>,
    )
    expect([...out.querySelectorAll('button')].map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false', null])
  })
})

describe('inline fields', () => {
  it('puts a TextInput in a row at its width', () => {
    const out = render(
      <>
        <TextInput aria-label="Zoom" width={84} style={{ marginLeft: 4 }} />
        <TextInput aria-label="Search" inline prefix="#" width="10em" />
      </>,
    )
    const [zoom, search] = out.querySelectorAll('input')
    expect(zoom.getAttribute('data-inline')).toBe('true')
    expect(zoom.style.width).toBe('84px')
    expect(zoom.style.marginLeft).toBe('4px')
    const affix = search.parentElement as HTMLElement
    expect(affix.className).toBe('kui-input-affix')
    expect(affix.getAttribute('data-inline')).toBe('true')
    expect(affix.style.width).toBe('10em')
    expect(search.hasAttribute('data-inline')).toBe(false)
  })

  it('puts a Select in a ribbon row: the box takes the width and the class, the select its props', () => {
    const ref = createRef<HTMLSelectElement>()
    const out = render(
      <Select ref={ref} size="2xs" width={132} className="font" aria-label="Font" data-testid="font" style={{ fontStyle: 'italic' }}>
        <option>Inter</option>
      </Select>,
    )
    const box = out.querySelector('.kui-select') as HTMLElement
    expect(box.className).toBe('kui-select font')
    expect(box.getAttribute('data-inline')).toBe('true')
    expect(box.style.width).toBe('132px')
    expect(ref.current?.getAttribute('data-testid')).toBe('font')
    expect(ref.current?.style.fontStyle).toBe('italic')
    expect(out.querySelector('.kui-select-chevron')?.getAttribute('width')).toBe('12')
  })

  it('leaves a Select a block without inline or width', () => {
    const out = render(<Select aria-label="Plain" />)
    const box = out.querySelector('.kui-select') as HTMLElement
    expect(box.hasAttribute('data-inline')).toBe(false)
    expect(box.getAttribute('style')).toBeNull()
  })
})

describe('Disclosure attributes', () => {
  it('passes test ids, a title and attributes to the trigger and the wrapper', () => {
    const onClick = vi.fn()
    const out = render(
      <Disclosure title="Extrude" testId="adjust" role="group" aria-label="Adjust Last Operation" data-command="mesh.extrude" triggerProps={{ title: 'Show or hide (F9)', 'data-testid': 'adjust-title', 'data-kind': 'op', onClick }}>
        Fields
      </Disclosure>,
    )
    const wrapper = out.querySelector('.kui-disclosure') as HTMLElement
    expect(wrapper.getAttribute('data-testid')).toBe('adjust')
    expect(wrapper.getAttribute('role')).toBe('group')
    expect(wrapper.getAttribute('aria-label')).toBe('Adjust Last Operation')
    expect(wrapper.getAttribute('data-command')).toBe('mesh.extrude')
    const trigger = out.querySelector('.kui-disclosure-trigger') as HTMLButtonElement
    expect(trigger.title).toBe('Show or hide (F9)')
    expect(trigger.getAttribute('data-testid')).toBe('adjust-title')
    expect(trigger.getAttribute('data-kind')).toBe('op')
    act(() => trigger.click())
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.getAttribute('data-open')).toBe('true')
    expect(out.textContent).toContain('Fields')
  })

  it('names the trigger after the wrapper, and lets a trigger click that prevents the default keep it shut', () => {
    const out = render(
      <Disclosure title="More" testId="more" triggerProps={{ onClick: (event) => event.preventDefault() }}>
        Body
      </Disclosure>,
    )
    const trigger = out.querySelector('.kui-disclosure-trigger') as HTMLButtonElement
    expect(trigger.getAttribute('data-testid')).toBe('more-trigger')
    act(() => trigger.click())
    expect(out.textContent).not.toContain('Body')
  })
})

describe('Disclosure header row', () => {
  it('holds actions whose presses do not toggle; without the new props it draws as before', () => {
    const onReset = vi.fn()
    const out = render(<Disclosure title="Opacity" testId="fx" actions={<button type="button" data-testid="reset" onClick={onReset}>Reset</button>}>body</Disclosure>)
    const header = out.querySelector('[data-testid="fx-header"]')!
    expect(header.className).toBe('kui-disclosure-header')
    expect(header.querySelector('.kui-disclosure-trigger')).not.toBeNull()
    act(() => (out.querySelector('[data-testid="reset"]') as HTMLButtonElement).click())
    expect(onReset).toHaveBeenCalledOnce()
    expect(out.querySelector('.kui-disclosure-body')).toBeNull()
    act(() => (out.querySelector('[data-testid="fx-trigger"]') as HTMLButtonElement).click())
    expect(out.querySelector('.kui-disclosure-body')!.textContent).toBe('body')
    act(() => root!.render(<Disclosure title="Plain" testId="p">x</Disclosure>))
    const plain = out.querySelector('[data-testid="p"]')!
    expect(plain.firstElementChild!.className).toBe('kui-disclosure-trigger')
  })

  it('toggleOn="chevron": only the chevron toggles; the header selects and drags; lead sits after the chevron', () => {
    const onSelect = vi.fn()
    const onDragStart = vi.fn()
    const out = render(
      <Disclosure
        title="Gaussian Blur"
        testId="fx"
        toggleOn="chevron"
        lead={<button type="button" data-testid="fx-on">fx</button>}
        headerProps={{ draggable: true, onClick: onSelect, onDragStart, 'aria-selected': true, 'data-effect': 'blur' }}
      >
        body
      </Disclosure>,
    )
    const header = out.querySelector<HTMLElement>('[data-testid="fx-header"]')!
    expect(header.getAttribute('draggable')).toBe('true')
    expect(header.getAttribute('data-effect')).toBe('blur')
    const toggle = out.querySelector<HTMLButtonElement>('[data-testid="fx-trigger"]')!
    expect(toggle.className).toBe('kui-disclosure-toggle')
    expect(toggle.textContent).toBe('')
    const title = out.querySelector('.kui-disclosure-title')!
    expect(toggle.getAttribute('aria-labelledby')).toBe(title.id)
    expect(toggle.nextElementSibling!.className).toBe('kui-disclosure-lead')
    act(() => (title as HTMLElement).click())
    expect(onSelect).toHaveBeenCalledOnce()
    expect(out.querySelector('.kui-disclosure-body')).toBeNull()
    act(() => toggle.click())
    expect(out.querySelector('.kui-disclosure-body')).not.toBeNull()
    expect(onSelect).toHaveBeenCalledOnce()
  })
})

describe('TextInput mode="property"', () => {
  it('turns spell checking off unless spellCheck says otherwise', () => {
    const out = render(
      <>
        <TextInput aria-label="Name" mode="property" />
        <TextInput aria-label="Note" mode="property" spellCheck />
        <TextInput aria-label="Plain" />
        <TextInput aria-label="Committed" mode="property" value="x" onCommit={() => undefined} />
      </>,
    )
    const [name, note, plain, committed] = [...out.querySelectorAll('input')]
    expect(name.getAttribute('spellcheck')).toBe('false')
    expect(name.getAttribute('data-mode')).toBe('property')
    expect(note.getAttribute('spellcheck')).toBe('true')
    expect(plain.hasAttribute('spellcheck')).toBe(false)
    expect(committed.getAttribute('spellcheck')).toBe('false')
  })
})


describe('Disclosure chevron size and a column beside the header', () => {
  it('draws its chevron at chevronSize and puts `after` in one row with the header', () => {
    const out = render(
      <Disclosure title="Opacity" chevronSize={12} after={<div data-testid="lane">lane</div>} headerProps={{ style: { width: 200 } }} testId="fx">
        Body
      </Disclosure>,
    )
    expect(out.querySelector('.kui-disclosure-chevron')!.getAttribute('width')).toBe('12')
    const row = out.querySelector('.kui-disclosure-row')!
    expect(row.firstElementChild!.classList.contains('kui-disclosure-header')).toBe(true)
    expect((row.firstElementChild as HTMLElement).style.width).toBe('200px')
    expect(row.querySelector('.kui-disclosure-after [data-testid="lane"]')).not.toBeNull()
  })

  it('draws as before without them', () => {
    const out = render(<Disclosure title="Opacity">Body</Disclosure>)
    expect(out.querySelector('.kui-disclosure-row')).toBeNull()
    expect(out.querySelector('.kui-disclosure-chevron')!.getAttribute('width')).toBe('16')
  })
})

describe('Select prefix', () => {
  it('draws a prefix before the value inside its box; none draws as before', () => {
    const out = render(
      <>
        <Select size="2xs" prefix={<span data-testid="mark">—</span>} data-testid="dash" aria-label="Dash">
          <option>Solid</option>
        </Select>
        <Select aria-label="Plain" data-testid="plain">
          <option>One</option>
        </Select>
      </>,
    )
    const box = out.querySelector('[data-testid="dash"]')!.parentElement!
    expect(box.getAttribute('data-prefix')).toBe('true')
    expect(box.querySelector('.kui-input-prefix [data-testid="mark"]')).not.toBeNull()
    const plain = out.querySelector('[data-testid="plain"]')!.parentElement!
    expect(plain.hasAttribute('data-prefix')).toBe(false)
    expect(plain.querySelector('.kui-input-prefix')).toBeNull()
  })
})

describe('Disclosure inside an open Disclosure', () => {
  // The stylesheet's selectors that turn a chevron open (`transform: none`), matched against the page.
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const turning = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, selectors, body]) => selectors.includes('kui-disclosure-chevron') && /transform:\s*none/.test(body))
    .flatMap(([, selectors]) => selectors.split(',').map((one) => one.trim()))
  const turned = (chevron: Element) => turning.some((selector) => chevron.matches(selector))

  it('turns only its own chevron, not a closed one inside it, in each header form', () => {
    for (const inner of [{}, { actions: <span>a</span> }, { toggleOn: 'chevron' as const }, { after: <span>x</span> }]) {
      const out = render(
        <Disclosure title="Outer" defaultOpen testId="outer">
          <Disclosure title="Inner" testId="inner" {...inner}>
            body
          </Disclosure>
        </Disclosure>,
      )
      const outer = out.querySelector('[data-testid="outer"] .kui-disclosure-chevron')!
      const nested = out.querySelector('[data-testid="inner"] .kui-disclosure-chevron')!
      expect(turned(outer)).toBe(true)
      expect(turned(nested)).toBe(false)
      act(() => root?.unmount())
      out.remove()
    }
  })
})

describe('TextInput and Textarea undoTyping', () => {
  const setInput = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  const setArea = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!
  const typeIn = (field: HTMLInputElement | HTMLTextAreaElement, text: string) =>
    act(() => {
      ;(field instanceof HTMLTextAreaElement ? setArea : setInput).call(field, text)
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
  const press = (field: Element, key: string, options: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
    act(() => {
      field.dispatchEvent(event)
    })
    return event
  }

  it('steps a property field back and forward one change at a time, then falls through to the editor', () => {
    const onCommit = vi.fn()
    const onUndo = vi.fn()
    const onRedo = vi.fn()
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <TextInput value="Layer" onCommit={onCommit} undoTyping="steps" onUndoFallthrough={onUndo} onRedoFallthrough={onRedo} data-testid="name" />
      </div>,
    )
    const field = host!.querySelector('input')!
    act(() => field.focus())
    // Redo with nothing typed: the editor's.
    press(field, 'z', { ctrlKey: true, shiftKey: true })
    expect(onRedo).toHaveBeenCalledTimes(1)
    typeIn(field, 'Layer 2')
    typeIn(field, 'Layer 23')
    expect(press(field, 'z', { metaKey: true }).defaultPrevented).toBe(true)
    expect(field.value).toBe('Layer 2')
    press(field, 'y', { ctrlKey: true })
    expect(field.value).toBe('Layer 23')
    press(field, 'z', { ctrlKey: true })
    press(field, 'z', { ctrlKey: true })
    expect(field.value).toBe('Layer')
    expect(onUndo).not.toHaveBeenCalled()
    // Nothing typed left: the editor's Undo, the key goes no further.
    press(field, 'z', { ctrlKey: true })
    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
    // Back at the start, a blur commits nothing.
    act(() => field.blur())
    expect(onCommit).not.toHaveBeenCalled()
    // After Escape a new visit starts from the committed text.
    act(() => field.focus())
    typeIn(field, 'X')
    press(field, 'Escape')
    typeIn(field, 'Y')
    press(field, 'z', { ctrlKey: true })
    expect(field.value).toBe('Layer')
  })

  it('undoTyping={true} on a plain controlled field puts the visit\'s first text back through onChange', () => {
    const seen: string[] = []
    function Plain() {
      const [text, setText] = useState('abc')
      return <TextInput value={text} undoTyping onChange={(event) => { seen.push(event.target.value); setText(event.target.value) }} />
    }
    render(<Plain />)
    const field = host!.querySelector('input')!
    act(() => field.focus())
    typeIn(field, 'abcd')
    typeIn(field, 'abcde')
    press(field, 'z', { ctrlKey: true })
    expect(field.value).toBe('abc')
    expect(seen.at(-1)).toBe('abc')
    // Nothing left and no fall-through: the key is not the field's.
    expect(press(field, 'z', { ctrlKey: true }).defaultPrevented).toBe(false)
  })

  it('Textarea steps its typing and refuses the browser history', () => {
    const onUndo = vi.fn()
    render(<Textarea defaultValue="One" undoTyping="steps" onUndoFallthrough={onUndo} />)
    const area = host!.querySelector('textarea')!
    act(() => area.focus())
    typeIn(area, 'One\nTwo')
    const native = new InputEvent('beforeinput', { inputType: 'historyUndo', bubbles: true, cancelable: true })
    act(() => {
      area.dispatchEvent(native)
    })
    expect(native.defaultPrevented).toBe(true)
    expect(area.value).toBe('One')
    press(area, 'z', { metaKey: true })
    expect(onUndo).toHaveBeenCalledTimes(1)
  })

  it('without undoTyping the keys are left alone', () => {
    render(<TextInput value="a" onCommit={() => undefined} />)
    const field = host!.querySelector('input')!
    act(() => field.focus())
    typeIn(field, 'ab')
    expect(press(field, 'z', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(field.value).toBe('ab')
  })
})

describe('TextInput clearable', () => {
  it('shows a clear button while it holds text; a press empties it, fires the change and keeps the focus', () => {
    const seen: string[] = []
    const onClear = vi.fn()
    function Search() {
      const [text, setText] = useState('')
      return <TextInput aria-label="Search layers" clearable value={text} onClear={onClear} onChange={(event) => { seen.push(event.target.value); setText(event.target.value) }} data-testid="search" />
    }
    const out = render(<Search />)
    const field = out.querySelector<HTMLInputElement>('[data-testid="search"]')!
    expect(out.querySelector('[data-testid="search-clear"]')).toBeNull()
    act(() => field.focus())
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, 'Frame')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const clear = out.querySelector<HTMLButtonElement>('[data-testid="search-clear"]')!
    expect(clear.getAttribute('aria-label')).toBe('Clear')
    expect(clear.tabIndex).toBe(-1)
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    act(() => {
      clear.dispatchEvent(down)
    })
    expect(down.defaultPrevented).toBe(true)
    act(() => clear.click())
    expect(seen.at(-1)).toBe('')
    expect(field.value).toBe('')
    expect(document.activeElement).toBe(field)
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(out.querySelector('[data-testid="search-clear"]')).toBeNull()
  })

  it('works uncontrolled and beside a prefix; the zh-CN name comes from the catalog', () => {
    const out = render(
      <StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>
        <TextInput aria-label="搜索" clearable defaultValue="abc" prefix={<span>⌕</span>} data-testid="q" />
      </StringsProvider>,
    )
    const box = out.querySelector<HTMLElement>('.kui-input-affix')!
    expect(box.dataset.clearable).toBe('true')
    const clear = out.querySelector<HTMLButtonElement>('[data-testid="q-clear"]')!
    expect(clear.title).toBe('清除')
    act(() => clear.click())
    expect(out.querySelector<HTMLInputElement>('[data-testid="q"]')!.value).toBe('')
    expect(out.querySelector('[data-testid="q-clear"]')).toBeNull()
  })

  it('without clearable the field is drawn as before (no box around it)', () => {
    const out = render(<TextInput aria-label="Plain" defaultValue="abc" />)
    expect(out.firstElementChild!.tagName).toBe('INPUT')
  })
})

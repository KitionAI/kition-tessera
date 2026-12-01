# ComboInput

A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/combo-input/)

```ts
import { ComboInput } from '@kition/tessera/ui'
```

## When to use

- A value that is either typed or picked: a font name, a font size, a zoom.
- A ribbon field whose list must leave the caret in the document (`keepFocus`), as WPS keeps it.

## When not to

- One choice of a fixed list: use Select.
- Searching a long list for one record: use Combobox.

## Keyboard

| Keys | What they do |
| --- | --- |
| Enter | Commit what is typed, or the row Down and Up moved to. |
| Down, Up | Open the list and move through it, from the current row. |
| Escape | Close the list; with it closed, drop what is typed (then `onDone`). In the search field: close the list, the keyboard back to the box. |
| Down, Up, Page Down, Page Up, Enter in the document (`keepFocus` and `listKeys`) | With the list open: move through it and pick the row moved to, the caret staying in the document. |

## Example: Font and Font Size

Rows under headings (`group`), each font in its own face (`style`), the current one checked; `filter` narrows the list as the person types; `keepFocus` leaves the keyboard where it was when the arrow or a row is pressed. The kit checks a typed value in `onCommit` (a size out of range).

```tsx
import { useState } from 'react'
import { ComboInput, RibbonGroup, RibbonRow, toast, type ComboInputOption } from '@kition/tessera/ui'

const FONTS = ['Georgia', 'Courier New', 'Trebuchet MS', 'Verdana']
const SIZES = ['8', '9', '10', '10.5', '11', '12', '14', '16', '18', '20', '24', '28', '36', '48', '72']

export default function Demo() {
  const [font, setFont] = useState('Georgia')
  const [size, setSize] = useState('11')
  const [recent, setRecent] = useState<string[]>([])
  const options: ComboInputOption[] = [
    ...recent.map((name) => ({ value: name, group: 'Recently Used', style: { fontFamily: name } })),
    ...FONTS.map((name) => ({ value: name, group: 'All Fonts', style: { fontFamily: name } })),
  ]
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Font">
        <RibbonRow>
          {/* keepFocus: the arrow and the list leave the caret in the document. */}
          <ComboInput
            value={font}
            options={options}
            filter
            keepFocus
            label="Font"
            width={128}
            onCommit={(name) => {
              setFont(name)
              setRecent((list) => [name, ...list.filter((other) => other !== name)].slice(0, 3))
            }}
          />
          <ComboInput
            value={size}
            options={SIZES}
            keepFocus
            label="Font Size"
            width={48}
            onCommit={(typed) => {
              const points = Number(typed)
              if (!Number.isFinite(points) || points < 1 || points > 409) toast('error', 'Enter a size from 1 to 409')
              else setSize(String(points))
            }}
          />
        </RibbonRow>
      </RibbonGroup>
    </div>
  )
}
```

## Example: A list driven from the document

With `keepFocus` the arrow and the list leave the caret in the text. Add `listKeys`, and while the list is open Down, Up, Page Down and Page Up pressed in the text move through it and Enter picks the row moved to; letters still type into the text, and Enter before any row is moved to is the text’s.

```tsx
import { useRef, useState } from 'react'
import { ComboInput } from '@kition/tessera/ui'

const SIZES = ['8', '9', '10', '11', '12', '14', '16', '18', '24', '36', '48']

export default function Demo() {
  const text = useRef<HTMLTextAreaElement>(null)
  const [size, setSize] = useState('12')
  return (
    <div className="demo-stack">
      <ComboInput
        value={size}
        options={SIZES}
        label="Font Size"
        width={64}
        // The list opens and is picked from without the caret leaving the text; with it open, Down,
        // Up and Enter pressed in the text drive the list.
        keepFocus
        listKeys
        onCommit={(value) => Number(value) > 0 && setSize(value)}
        onDone={() => text.current?.focus()}
        testId="size"
      />
      <textarea ref={text} className="kui-textarea" rows={3} aria-label="Text" defaultValue="Click here, then open the size list." style={{ width: 320, fontSize: Number(size) }} />
    </div>
  )
}
```

## Example: A form field filled on blur

With `commitOnBlur`, leaving the box commits what was typed in it (`onCommit`), as a form’s field does; Escape still drops it first. Without it the typed text is dropped. With `listKeys`, an Enter that goes on to the document closes the list.

```tsx
import { useState } from 'react'
import { ComboInput } from '@kition/tessera/ui'

export default function Demo() {
  const [status, setStatus] = useState('Draft')
  return (
    <div className="demo-stack" style={{ maxWidth: 240 }}>
      <ComboInput label="Status" value={status} options={['Draft', 'In review', 'Approved']} onCommit={setStatus} commitOnBlur size="xs" width={200} />
      <span style={{ color: 'var(--kit-text-muted)' }}>Field value: {status}</span>
    </div>
  )
}
```

## Example: A font list with its own search

`search` puts a search field at the top of the list, which stays while the rows scroll; while it holds text the list shows the results, counted in a heading, from the kit’s own `results` (its matching: a Chinese name, pinyin, initials). Enter picks the first result. `groupTestIds` gives Recently Used and All Fonts an element and a test id each; the empty state is `${testId}-empty`.

```tsx
import { useState } from 'react'
import { ComboInput, type ComboInputOption } from '@kition/tessera/ui'

const FONTS = ['Arial', 'Calibri', 'Georgia', 'Times New Roman', 'Verdana', 'SimSun', 'SimHei', 'KaiTi']
// The words a font is found by besides its name: its Chinese name, its pinyin and initials.
const ALSO: Record<string, string> = { SimSun: '宋体 songti st', SimHei: '黑体 heiti ht', KaiTi: '楷体 kaiti kt' }

const row = (name: string, testId: string, group?: string): ComboInputOption => ({ value: name, group, style: { fontFamily: name }, keywords: ALSO[name], testId: `${testId}-${name}` })

export default function Demo() {
  const [font, setFont] = useState('Calibri')
  const [recent, setRecent] = useState<string[]>(['Georgia'])
  return (
    <ComboInput
      value={font}
      label="Font"
      width={150}
      options={[...recent.map((name) => row(name, 'font-recent', 'Recently Used')), ...FONTS.map((name) => row(name, 'font-item', 'All Fonts'))]}
      groupTestIds={{ 'Recently Used': 'font-recent', 'All Fonts': 'font-all' }}
      search={{
        placeholder: 'Search fonts',
        // The kit's own matching and test ids; each font once.
        results: (query) => FONTS.filter((name) => `${name} ${ALSO[name] ?? ''}`.toLowerCase().includes(query.toLowerCase())).map((name) => row(name, 'font-result')),
      }}
      emptyText="No fonts found"
      onCommit={(name) => {
        setFont(name)
        setRecent((list) => [name, ...list.filter((other) => other !== name)].slice(0, 3))
      }}
      testId="font"
    />
  )
}
```

## Example: A field of a dialog

`formKeys`: Enter with no row moved to commits and goes on to the form (its OK), Escape with the list closed goes on (its Cancel).

```tsx
import { useRef, useState } from 'react'
import { Button, ComboInput } from '@kition/tessera/ui'

export default function Demo() {
  const [font, setFont] = useState('Inter')
  // The commit lands just before the form hears the same Enter.
  const latest = useRef(font)
  const [said, setSaid] = useState('Enter is OK, Escape is Cancel, as in a native field.')
  return (
    <form
      className="demo-stack"
      style={{ maxWidth: 260 }}
      onSubmit={(event) => {
        event.preventDefault()
        setSaid(`OK with ${latest.current}`)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setSaid('Cancel')
      }}
    >
      <ComboInput label="Font" testId="demo-form-font" formKeys value={font} options={['Inter', 'Georgia', 'Menlo', 'Noto Sans SC']} onCommit={(next) => {
          latest.current = next
          setFont(next)
        }} size="xs" width={200} />
      <div className="demo-row">
        <Button type="submit" variant="primary" size="sm">
          OK
        </Button>
        <span style={{ color: 'var(--kit-text-muted)' }}>{said}</span>
      </div>
    </form>
  )
}
```

## ComboInput props

A box to type a value into, with an arrow that opens a list of values under it: Font and Font
Size in a ribbon. Enter commits what is typed; Down and Up move through the list and Enter picks
the row; Escape closes the list, then drops what is typed. The box selects its text when it gets
the focus, and keeps its keys from the editor's shortcuts. With `keepFocus`, the arrow and the
list leave the keyboard where it was (the caret in the document). The row equal to `value` is
checked and scrolled into view as the list opens.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What the box shows while nothing is typed: the value now (the selection's font). `''` when it is mixed. |
| `options` (required) | `readonly (string \| ComboInputOption)[]` |  | The list's rows: values, or rows with their own label, heading, style and test id. |
| `onCommit` (required) | `(value: string) => void` |  | A value chosen: typed and Enter, or a row of the list picked. The kit checks it (a size out of range). |
| `label` (required) | `string` |  | The box's accessible name (Font, Font Size). |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` | `'2xs'` | Its height on the control scale; `2xs` (24px, a ribbon row) by default. |
| `width` | `number \| string` |  | Its width (a number is px). |
| `disabled` | `boolean` |  |  |
| `placeholder` | `string` |  |  |
| `filter` | `boolean` |  | The typed text filters the list to the rows whose value, label text or `keywords` hold it. |
| `search` | `boolean \| ComboInputSearch` |  | A search field of its own at the top of the list (a font list's), which stays put while the rows under it scroll (the list is then inside a panel, `kui-combo-input-panel`, `${testId}-panel`). While it holds text the list shows the results, without group headings, under a heading that counts them (`${testId}-results`); Down and Up move through them, Enter picks the row moved to or the first result, Escape closes the list. The arrow opening the list puts the keyboard in the search field, except with `keepFocus`. |
| `groupTestIds` | `Readonly<Record<string, string>>` |  | Test ids of groups, by their heading (`{ 'Recently Used': 'sheet-font-recent' }`): a group given one draws its heading and rows inside an element of their own (`kui-combo-input-group`, `role="group"`) that carries it. |
| `keepFocus` | `boolean` |  | The arrow opens the list without moving the keyboard, and a pick from the list moves nothing either: the focus stays where it was (the caret in the document's text), as WPS keeps it. The list then takes the pointer only (and the keys, with `listKeys`); Escape closes it. |
| `listKeys` | `boolean` |  | With `keepFocus`: while the list is open, the keys pressed where the keyboard stayed (the caret in the document) drive it, as they do in the box: Down and Up (PageDown, PageUp) move through its rows and Enter picks the row moved to; Escape closes it. Those keys then do not reach the document; every other key does (typing goes on into the text). Enter with no row moved to goes on to the document too, and closes the list. |
| `formKeys` | `boolean` | `false` | The box is a field of a form or a dialog: Enter with no row of the list moved to commits what is typed and goes on to the form (its OK, a `<form>`'s submit), and Escape with the list closed drops what is typed and goes on (its Cancel), as a native field's do. Off by default: the box keeps both keys. |
| `onDone` | `() => void` |  | Typing ended (a commit, Escape in the box) or a pick from the list: the kit gives the keyboard back to the document. |
| `commitOnBlur` | `boolean` |  | Leaving the box with text typed in it commits that text (`onCommit`), as Enter does (a form's field filled on blur); without it the typed text is dropped. Escape still drops it first. |
| `emptyText` | `ReactNode` |  | Shown when the filter leaves no row; "No matches" by default. |
| `footer` | `ReactNode \| ((close: () => void) => ReactNode)` |  | A row of actions under the list (`kui-combo-input-footer`, `${testId}-footer`): Load Font…. A function gets `close`, to close the list after its action. The list then sits in a panel, as with `search`. |
| `arrowLabel` | `string` |  | The arrow's accessible name and tooltip; `label` by default. |
| `primary` | `boolean` |  | Shown in the one-row ribbon (`line`) (`data-primary`). |
| `className` | `string` |  |  |
| `testId` | `string` |  | The box's test id; the arrow's is `${testId}-arrow`, the list's `${testId}-list`, the empty state's `${testId}-empty`; with `search`, also `-panel`, `-search` and `-results`. |

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
- [Textarea](textarea.md): Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).
- [Select](select.md): A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.
- [Switch](switch.md): An on/off switch for a setting that applies at once.
- [Field](field.md): A label, a control, and its hint or error, wired for screen readers.
- [NumberField](number-field.md): A number with a label you drag to scrub, arrows to step, a box to type into (units and arithmetic through `parse`), and a unit.
- [Bar controls](bar-controls.md): Compact controls for options bars: Segmented, Choice, Checkbox, Hint, BarSeparator.
- [Checkbox](checkbox.md): A check box with its label, or alone named by `aria-label`; held by the screen (`checked`) or by itself (`defaultChecked`).
- [Radio and RadioGroup](radio.md): One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.
- [Slider](slider.md): A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.
- [Form](form.md): A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.
- [Combobox and MultiSelect](combobox.md): One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

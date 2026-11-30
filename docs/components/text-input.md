# TextInput

A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/text-input/)

```ts
import { TextInput } from '@kition/tessera/ui'
```

## Example: Sizes and invalid

```tsx
import { TextInput } from '@kition/tessera/ui'
import { SearchIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-stack">
      <TextInput placeholder="sm: kit toolbars (32)" />
      <TextInput size="md" placeholder="md: panels and settings (36)" />
      <TextInput size="lg" placeholder="lg: forms and dialogs (40)" />
      <TextInput size="md" defaultValue="not-an-email" invalid />
      <TextInput size="md" type="search" aria-label="Search users" placeholder="Search users" prefix={<SearchIcon size={16} />} />
    </div>
  )
}
```

## Example: In a row

`width` (or `inline`) puts the field in a line of text and controls instead of the container’s full width.

```tsx
import { TextInput } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-stack">
      <label>
        Zoom <TextInput size="xs" width={64} inputMode="numeric" defaultValue="125" aria-label="Zoom" /> %
      </label>
      <label>
        Name <TextInput size="2xs" inline defaultValue="Table1" aria-label="Table name" />
      </label>
    </div>
  )
}
```

## Example: Commit and cancel

With `onCommit` the field is a property field: it keeps what is typed until Enter or a blur commits it (only when it changed), Escape puts the committed text back, and the focus selects the whole text. `onDone` follows Enter and Escape, so the editor can take the keyboard back. For renaming a row in place, use RenameField.

```tsx
import { useState } from 'react'
import { TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [name, setName] = useState('Header')
  const [log, setLog] = useState<string[]>([])
  return (
    <div className="demo-stack">
      {/* Enter or a click away commits; Escape puts the name back; the focus selects it all. */}
      <TextInput
        aria-label="Layer name"
        size="xs"
        width={180}
        value={name}
        onCommit={(next) => {
          setName(next)
          setLog((lines) => [`Renamed to ${next}`, ...lines].slice(0, 3))
        }}
      />
      {log.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </div>
  )
}
```

## Example: Property fields

`mode="property"` turns spell checking off (unless `spellCheck` is given); with `onCommit`, `blurOnDone` leaves the field after Enter and after Escape, before `onDone`. `onDone` comes after the field has committed or put the text back, so a blur in it commits nothing more.

```tsx
import { useState } from 'react'
import { TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [name, setName] = useState('Header / Logo')
  const [link, setLink] = useState('https://kition.ai')
  return (
    <div className="demo-stack" style={{ width: 240 }}>
      {/* An inspector's fields: no spell checking, and Enter or Escape leave the field. */}
      <TextInput size="2xs" mode="property" aria-label="Layer name" value={name} onCommit={setName} blurOnDone />
      <TextInput size="2xs" mode="property" aria-label="Link" value={link} onCommit={setLink} blurOnDone />
      <span>
        {name} · {link}
      </span>
    </div>
  )
}
```

## Example: Search, rename, notes

`clearable` draws a clear button while there is text (it keeps the keyboard in the field); `undoTyping="steps"` steps this visit’s typing back with Ctrl/Cmd+Z and forward with Ctrl/Cmd+Shift+Z, on `TextInput` and `Textarea`.

```tsx
import { useState } from 'react'
import { TextInput, Textarea } from '@kition/tessera/ui'
import { SearchIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [query, setQuery] = useState('')
  const [name, setName] = useState('Rectangle 4')
  const [note, setNote] = useState('')
  return (
    <div className="demo-stack" style={{ width: 260 }}>
      <TextInput aria-label="Search layers" placeholder="Search layers" prefix={<SearchIcon size={14} />} clearable value={query} onChange={(event) => setQuery(event.target.value)} />
      <TextInput aria-label="Layer name" value={name} onCommit={setName} undoTyping="steps" mode="property" />
      <Textarea aria-label="Note" value={note} onChange={(event) => setNote(event.target.value)} undoTyping="steps" autoSize={{ minRows: 2, maxRows: 5 }} />
    </div>
  )
}
```

## TextInput props

A single-line text field. `invalid` marks it (and `aria-invalid`) after a failed check. With
`onCommit`, it commits on Enter or blur and cancels on Escape.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Its height on the control scale (`ControlSize`); `sm` (32px) by default. |
| `invalid` | `boolean` |  |  |
| `inline` | `boolean` |  | Sits in a row with text and other controls, as wide as its content or `width`, instead of filling the width of its container (a field in a ribbon or a toolbar). |
| `width` | `number \| string` |  | Its width (a number is px); it then sits inline, as with `inline`. |
| `undoTyping` | `boolean \| 'steps'` |  | The field's own Undo of what is typed while it has the focus (a visit begins on focus): `true`, Ctrl/Cmd+Z puts back the text it showed as the visit began; `'steps'`, one change at a time, Ctrl/Cmd+Shift+Z or Ctrl+Y forward again. The browser's own text history is never used with `'steps'` (a field the editor reuses for another object would undo into its typing). A text put back reaches the kit as typing does (`onChange`; with `onCommit`, the draft). |
| `onUndoFallthrough` | `() => void` |  | With `undoTyping`: Ctrl/Cmd+Z with nothing typed left to undo. The kit runs the editor's Undo (the field keeps the focus; with `onCommit` it drops its draft and shows `value`); the key goes no further. |
| `onRedoFallthrough` | `() => void` |  | With `undoTyping="steps"`: Redo with nothing typed in this visit. The kit runs the editor's Redo. |
| `fallthroughWhen` | `'start' \| 'untouched'` |  | When Undo and Redo go on to the editor: `start` (the default) whenever the typing has nothing left to step through; `untouched` only while nothing has been typed in this visit: once it has, Ctrl/Cmd+Z at its start does nothing more (a box whose typing is sent as it is typed never undoes into the document). |
| `fallthroughKeepsTyping` | `boolean` |  | A fall-through keeps this visit's typing (Redo can step back into it, and the next Undo starts from it), in place of starting the visit again from the text shown then. |
| `prefix` | `ReactNode` |  | An icon (or short text) inside the field before the text: a search glass, a person. |
| `wrapperClassName` | `string` |  | Classes for the box around the field and its prefix (layout: width, margins). |
| `onCommit` | `(value: string) => void` |  | A property field's commit and cancel (a layer's name, a link's address): `value` is the committed text, and the field keeps what is typed until Enter or a blur commits it (called only when it differs); Escape puts the committed text back (and keeps the key from the page only when there was something to put back); the focus, by Tab or a click, selects the whole text. `onChange` still hears every keystroke. Without it the field is a plain input. |
| `onDone` | `() => void` |  | With `onCommit`: typing ended with Enter or Escape, so the editor can take the keyboard back. Called after the field has committed (Enter) or put the committed text back (Escape), so a blur inside it commits nothing more. |
| `blurOnDone` | `boolean` |  | With `onCommit`: Enter and Escape also leave the field (it blurs) before `onDone`, as a property field in an inspector does. Off by default: the field keeps the keyboard. |
| `mode` | `'property'` |  | `property`: a property field (a name, a value, an address in an inspector): spell checking is off unless `spellCheck` says otherwise, and the field carries `data-mode="property"`. |
| `clearable` | `boolean` |  | A clear button at the field's end while it holds text (a search field): a press empties it as typing would (`onChange` hears `''`), keeps the keyboard in the field, then calls `onClear`. `button.kui-input-clear`, named "Clear" (`inputClear`) or `clearLabel`; its test id is the field's `data-testid` with `-clear`. Off by default. |
| `clearLabel` | `string` |  | The clear button's name and tooltip. |
| `onClear` | `() => void` |  | After the clear button emptied the field. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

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
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

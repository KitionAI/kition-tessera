# Textarea

Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/textarea/)

```ts
import { Textarea } from '@kition/tessera/ui'
```

## Example: Fixed and growing

```tsx
import { useState } from 'react'
import { Textarea } from '@kition/tessera/ui'

export default function Demo() {
  const [note, setNote] = useState('Grows as you type, up to five lines.')
  return (
    <div className="demo-stack">
      <Textarea rows={3} placeholder="Describe the change for the agent…" />
      <Textarea aria-label="Note" autoSize={{ minRows: 2, maxRows: 5 }} value={note} onChange={(event) => setNote(event.target.value)} />
      <Textarea aria-label="Comment" size="xs" rows={2} placeholder="xs: a comment in a dense panel" />
    </div>
  )
}
```

## Example: A box whose typing goes to the document as it is typed

`fallthroughWhen="untouched"`: Undo goes on to the editor only while nothing was typed in this visit; once typed, Undo steps back through the typing and stops at its start. `fallthroughKeepsTyping` keeps the visit’s typing across a fall-through.

```tsx
import { useState } from 'react'
import { Textarea } from '@kition/tessera/ui'

export default function Demo() {
  const [text, setText] = useState('Opening title')
  const [undos, setUndos] = useState(0)
  return (
    <div className="demo-stack" style={{ maxWidth: 320 }}>
      <Textarea
        aria-label="Source text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        undoTyping="steps"
        fallthroughWhen="untouched"
        onUndoFallthrough={() => setUndos((was) => was + 1)}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>Editor Undo ran {undos} times (only before anything is typed in a visit).</span>
    </div>
  )
}
```

## Textarea props

Multi-line text.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `undoTyping` | `boolean \| 'steps'` |  | The field's own Undo of what is typed while it has the focus (a visit begins on focus): `true`, Ctrl/Cmd+Z puts back the text it showed as the visit began; `'steps'`, one change at a time, Ctrl/Cmd+Shift+Z or Ctrl+Y forward again. The browser's own text history is never used with `'steps'` (a field the editor reuses for another object would undo into its typing). A text put back reaches the kit as typing does (`onChange`; with `onCommit`, the draft). |
| `onUndoFallthrough` | `() => void` |  | With `undoTyping`: Ctrl/Cmd+Z with nothing typed left to undo. The kit runs the editor's Undo (the field keeps the focus; with `onCommit` it drops its draft and shows `value`); the key goes no further. |
| `onRedoFallthrough` | `() => void` |  | With `undoTyping="steps"`: Redo with nothing typed in this visit. The kit runs the editor's Redo. |
| `fallthroughWhen` | `'start' \| 'untouched'` |  | When Undo and Redo go on to the editor: `start` (the default) whenever the typing has nothing left to step through; `untouched` only while nothing has been typed in this visit: once it has, Ctrl/Cmd+Z at its start does nothing more (a box whose typing is sent as it is typed never undoes into the document). |
| `fallthroughKeepsTyping` | `boolean` |  | A fall-through keeps this visit's typing (Redo can step back into it, and the next Undo starts from it), in place of starting the visit again from the text shown then. |
| `invalid` | `boolean` |  |  |
| `autoSize` | `boolean \| AutoSize` |  | Grows with its text (between `minRows` and `maxRows` lines, when given). |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Its text size and padding on the control scale (`ControlSize`), to sit with fields of that size; from `xs` down it is at least one line tall instead of 96px. Without it: 96px tall, the editor's text size. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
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

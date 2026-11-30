# Checkbox

A check box with its label, or alone named by `aria-label`; held by the screen (`checked`) or by itself (`defaultChecked`).

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/checkbox/)

```ts
import { Checkbox } from '@kition/tessera/ui'
```

## When to use

- A choice saved with a form or a dialog (Match case).
- A true-or-false value in a dense row (a node’s socket), at `3xs`.

## When not to

- A setting that applies at once on its own: use Switch.
- One choice of a few: use RadioGroup.

## Keyboard

| Keys | What they do |
| --- | --- |
| Space | Turn it on or off. |

## Example: Labelled, alone, uncontrolled, mixed

`indeterminate` draws the mixed state of several selected objects, some on and some off; a click turns it on, and it stays mixed until the prop changes. `labelTitle` is a tooltip on the whole control (a disabled option’s reason); `title` stays on the box.

```tsx
import { useState } from 'react'
import { Checkbox } from '@kition/tessera/ui'

export default function Demo() {
  const [header, setHeader] = useState(true)
  // Three selected layers, two of them visible: the box is mixed.
  const [visible, setVisible] = useState([true, true, false])
  const all = visible.every(Boolean)
  const some = visible.some(Boolean)
  return (
    <div className="demo-stack">
      <Checkbox label="My data has headers" checked={header} onChange={setHeader} testId="sort-header" />
      <Checkbox label="Match case" defaultChecked={false} />
      <div className="demo-row">
        <span>Use Alpha</span>
        <Checkbox aria-label="Use Alpha" size="3xs" defaultChecked />
      </div>
      <Checkbox label="Read-only" checked disabled />
      <Checkbox label="Visible" checked={all} indeterminate={some && !all} onChange={(on) => setVisible(visible.map(() => on))} />
    </div>
  )
}
```

## Checkbox props

A check box with its label, or alone. The ref, `aria-*`, `name`, `title`, `data-*` and
handlers other than `onChange` go on the `input`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Classes for the label around the box (layout: margins, width). |
| `id` | `string` |  |  |
| `disabled` | `boolean` |  |  |
| `label` | `ReactNode` |  | The text beside the box. Without it the box stands alone (a cell of a node or a table row): give it an `aria-label` (or `aria-labelledby`) for its name. |
| `checked` | `boolean` |  | On or off, when the screen holds it (with `onChange`); optional inside a `FormItem` (`valuePropName="checked"`), which supplies it. Off without it, unless `defaultChecked` is given. |
| `defaultChecked` | `boolean` |  | Uncontrolled use: the box starts on or off and keeps its own state (`checked` absent). |
| `onChange` | `(checked: boolean) => void` |  |  |
| `testId` | `string` |  | The test id of the check box itself (the `input`). |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Its row height and box size on the control scale (`ControlSize`); without it the platform's box in the line's height. |
| `indeterminate` | `boolean` |  | The mixed state (several selected objects, some on and some off): the box draws a dash, and assistive technology hears "mixed" (the input's `indeterminate`; `data-indeterminate` on the label). A click turns it on, as the platform's box does, and calls `onChange(true)`; the box stays mixed while this stays true. |
| `labelTitle` | `string` |  | The tooltip of the whole control, box and label (a disabled option's reason), on the label around them. A `title` goes on the box alone. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
- [Textarea](textarea.md): Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).
- [Select](select.md): A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.
- [Switch](switch.md): An on/off switch for a setting that applies at once.
- [Field](field.md): A label, a control, and its hint or error, wired for screen readers.
- [NumberField](number-field.md): A number with a label you drag to scrub, arrows to step, a box to type into (units and arithmetic through `parse`), and a unit.
- [Bar controls](bar-controls.md): Compact controls for options bars: Segmented, Choice, Checkbox, Hint, BarSeparator.
- [Radio and RadioGroup](radio.md): One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.
- [Slider](slider.md): A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.
- [Form](form.md): A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.
- [Combobox and MultiSelect](combobox.md): One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

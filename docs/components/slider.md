# Slider

A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/slider/)

```ts
import { Slider } from '@kition/tessera/ui'
```

## When to use

- A zoom, an opacity, a brush size, where the position says more than the digits.

## When not to

- An exact number: use NumberField (it scrubs too).
- A value along a colour: use GradientSlider.
- The status bar’s zoom: use ZoomControl.

## Keyboard

| Keys | What they do |
| --- | --- |
| Left, Right, Up, Down | Move by a step. |
| Home, End | Go to the low or the high end. |
| Page Up, Page Down | Move by a larger step. |

## Example: Linear and logarithmic

```tsx
import { useState } from 'react'
import { Slider } from '@kition/tessera/ui'

export default function Demo() {
  const [opacity, setOpacity] = useState(80)
  const [zoom, setZoom] = useState(1)
  return (
    <div className="demo-stack">
      <label className="demo-row">
        Opacity <Slider value={opacity} onChange={setOpacity} label="Opacity" width={160} testId="opacity" /> {opacity}%
      </label>
      <label className="demo-row">
        Zoom <Slider scale="log" min={0.1} max={4} step={0.01} value={zoom} onChange={setZoom} label="Zoom" width={160} /> {Math.round(zoom * 100)}%
      </label>
    </div>
  )
}
```

## Slider props

A range slider for one number: zoom, opacity, a size.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | The value, when the screen holds it (with `onChange`). |
| `defaultValue` | `number` |  | Uncontrolled use: the value at first. |
| `min` | `number` | `0` |  |
| `max` | `number` | `100` |  |
| `step` | `number` |  | The step between values; with `scale` `log` the slider moves smoothly and `step` rounds the value it reports. |
| `scale` | `'linear' \| 'log'` | `'linear'` | How the track maps to values: `linear` (the default), or `log`, where equal distances are equal ratios (a zoom from 10% to 400%, with 100% where people expect it). `log` needs `min` > 0. |
| `onChange` | `(value: number) => void` |  | Called as the slider moves, with the value. |
| `onCommit` | `(value: number) => void` |  | Called once the slider is let go (a pointer up, or the key up of a key that moves it), with the value: to commit, or to give the keyboard back. |
| `width` | `number \| string` |  | Its width (a number is px); 100% of its container by default. |
| `label` | `string` |  | Its accessible name, when no `aria-labelledby` or label element names it. |
| `testId` | `string` |  | The test id of the `input`. |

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
- [Checkbox](checkbox.md): A check box with its label, or alone named by `aria-label`; held by the screen (`checked`) or by itself (`defaultChecked`).
- [Radio and RadioGroup](radio.md): One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.
- [Form](form.md): A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.
- [Combobox and MultiSelect](combobox.md): One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

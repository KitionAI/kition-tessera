# Select

A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/select/)

```ts
import { Select } from '@kition/tessera/ui'
```

## When not to

- Two or three options always visible: use Segmented, Choice or RadioGroup.
- Options with an icon, a colour dot or a description, a Mixed state for several values, or options a test clicks: use MenuSelect.

## Example: Sizes

```tsx
import { Select } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-stack">
      <Select defaultValue="sheet" aria-label="Kit">
        <option value="sheet">Sheet</option>
        <option value="slide">Slide</option>
        <option value="photo">Photo</option>
      </Select>
      <Select size="lg" defaultValue="slide" aria-label="Kit (large)">
        <option value="sheet">Sheet</option>
        <option value="slide">Slide</option>
      </Select>
    </div>
  )
}
```

## Example: In a ribbon row

At `2xs` a select is as tall as the ribbon row, and `width` sets it inline at that width: what `select.kui-ribbon-field` drew as CSS alone.

```tsx
import { Button, Select, TextInput } from '@kition/tessera/ui'
import { BoldIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-stack" style={{ maxWidth: 'none' }}>
      <div className="demo-row" style={{ gap: 4 }}>
        <Select size="2xs" width={132} defaultValue="Inter" aria-label="Font">
          <option>Inter</option>
          <option>Noto Serif</option>
        </Select>
        <Select size="2xs" width={62} defaultValue="11" aria-label="Font size">
          {[9, 10, 11, 12, 14, 18].map((size) => (
            <option key={size}>{size}</option>
          ))}
        </Select>
        <Button size="2xs" iconOnly variant="ghost" aria-label="Bold">
          <BoldIcon />
        </Button>
      </div>
      <div className="demo-row" style={{ gap: 6 }}>
        <TextInput size="xs" width={120} defaultValue="A1:D20" aria-label="Range" />
        <Select size="xs" inline defaultValue="sum" aria-label="Function">
          <option value="sum">Sum</option>
          <option value="average">Average</option>
        </Select>
      </div>
    </div>
  )
}
```

## Example: An icon before the value

`prefix` puts an icon or a short mark inside the box before the value, as TextInput’s, inset for each size.

```tsx
import { MinusIcon } from '@kition/tessera/icons/react'
import { Select } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <Select size="2xs" width={132} prefix={<MinusIcon size={14} />} aria-label="Line style" defaultValue="solid">
        <option value="solid">Solid</option>
        <option value="dash">Dash</option>
        <option value="dot">Dot</option>
      </Select>
      <Select size="sm" width={180} prefix={<span style={{ fontFamily: 'Georgia' }}>Aa</span>} aria-label="Font" defaultValue="Georgia">
        <option>Georgia</option>
        <option>Courier New</option>
      </Select>
    </div>
  )
}
```

## Select props

A drop-down. It stays a native select, as kits' do, for the platform's popup and accessibility,
drawn as Tessera's control. Children are `<option>`s. `className` and `width` go on the box
around the select (`kui-select`); `style` and the other props on the select.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` | `'sm'` | Its height on the control scale (`ControlSize`); `sm` (32px) by default. |
| `invalid` | `boolean` |  |  |
| `inline` | `boolean` |  | Sits in a row with text and other controls, as wide as its content or `width`, instead of filling the width of its container (a field in a ribbon or a toolbar). |
| `width` | `number \| string` |  | Its width (a number is px); it then sits inline, as with `inline`. |
| `prefix` | `ReactNode` |  | An icon or a short mark before the value, inside the box (`kui-input-prefix`), as `TextInput`'s prefix: a line style's icon, a font's sample. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
- [Textarea](textarea.md): Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).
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

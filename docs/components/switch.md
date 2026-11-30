# Switch

An on/off switch for a setting that applies at once.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/switch/)

```ts
import { Switch } from '@kition/tessera/ui'
```

## When to use

- A setting that takes effect without a Save.

## When not to

- A choice saved with a form: use Checkbox.

## Example: On, off, disabled

```tsx
import { useState } from 'react'
import { Switch } from '@kition/tessera/ui'

export default function Demo() {
  const [sync, setSync] = useState(true)
  return (
    <div className="demo-stack">
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
        <Switch checked={sync} onCheckedChange={setSync} aria-label="Sync across devices" /> Sync across devices: {sync ? 'on' : 'off'}
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: 'var(--kit-text-muted)' }}>
        <Switch disabled aria-label="Beta features" /> Beta features (unavailable)
      </label>
    </div>
  )
}
```

## Switch props

An on/off switch for a setting that applies at once. Controlled with `checked` and `onCheckedChange`.

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
- [Textarea](textarea.md): Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).
- [Select](select.md): A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.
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

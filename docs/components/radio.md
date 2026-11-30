# Radio and RadioGroup

One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/radio/)

```ts
import { RadioGroup, Radio } from '@kition/tessera/ui'
```

## When to use

- Two to five choices the person should compare (Shift cells right or down, And or Or).
- Choices with a field after each (Link to a web address or a slide).

## When not to

- Many choices: use Select.
- Two or three views of the same thing: use Segmented.
- On or off: use Checkbox.

## Keyboard

| Keys | What they do |
| --- | --- |
| Up, Down, Left, Right | Choose the previous or the next radio of the group (the platform’s radios). |
| Tab | Move to the group’s chosen radio, and on out of the group. |

## Example: Options as data

```tsx
import { useState } from 'react'
import { RadioGroup } from '@kition/tessera/ui'

type Shift = 'right' | 'down' | 'row' | 'column'

export default function Demo() {
  const [shift, setShift] = useState<Shift>('right')
  const [join, setJoin] = useState<'and' | 'or'>('and')
  return (
    <div className="demo-stack">
      <RadioGroup
        label="Insert"
        legend="Insert"
        value={shift}
        onChange={setShift}
        testId="cells"
        options={[
          { value: 'right', label: 'Shift cells right' },
          { value: 'down', label: 'Shift cells down' },
          { value: 'row', label: 'Entire row' },
          { value: 'column', label: 'Entire column' },
        ]}
      />
      <RadioGroup label="Join the conditions" orientation="horizontal" value={join} onChange={setJoin} testId="join" options={[{ value: 'and', label: 'And' }, { value: 'or', label: 'Or' }]} />
    </div>
  )
}
```

## Example: A field after each choice

Radio children with a `value` each: the group gives them its name, checked state and change.

```tsx
import { useState } from 'react'
import { Radio, RadioGroup, Select, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [target, setTarget] = useState<'url' | 'slide'>('url')
  return (
    <RadioGroup label="Link to" value={target} onChange={setTarget} testId="link-to" className="demo-stack">
      <Radio value="url" label="Web address" />
      <TextInput placeholder="https://" aria-label="Web address" onFocus={() => setTarget('url')} />
      <Radio value="slide" label="Slide in this presentation" />
      <Select aria-label="Slide" onFocus={() => setTarget('slide')}>
        <option>1. Title</option>
        <option>2. Agenda</option>
      </Select>
    </RadioGroup>
  )
}
```

## RadioGroup props

Radio buttons that share one value, in a `radiogroup`; arrow keys move the choice (the
platform's radios). Give the choices as `options`, or as `Radio` children.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The group's accessible name ("Shift cells"); with `legend` absent it is not shown. |
| `legend` | `ReactNode` |  | A visible heading above the radios; `label` stays the group's name. |
| `value` | `V` |  | The chosen value, when the screen holds it (with `onChange`). |
| `defaultValue` | `V` |  | Uncontrolled use: the value chosen at first. |
| `onChange` | `(value: V) => void` |  |  |
| `options` | `readonly RadioOption<V>[]` |  | The choices as data; or give `Radio` children with a `value` each (a choice with a field after it). |
| `children` | `ReactNode` |  |  |
| `name` | `string` |  | The radios' shared `name`; one of its own by default. |
| `disabled` | `boolean` |  |  |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Radios one under another (the default) or in a row. |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  |  |
| `autoFocus` | `boolean` |  | Focuses the chosen radio (or the first) when the group mounts: a dialog's first control. |
| `testId` | `string` |  | The group's test id; each radio's is `${testId}-${value}` unless its option gives one. |
| `className` | `string` |  |  |

## Radio props

One radio button with its label. On its own, its props are the native radio's (`name`,
`checked`, `onChange` with the event); inside a `RadioGroup` give it only a `value`: the group
supplies the name, the checked state and the change. The ref and other props reach the `input`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | The text beside the radio. Without it, give the radio an `aria-label`. |
| `testId` | `string` |  | The test id of the radio itself (the `input`). |
| `wrapperClassName` | `string` |  | Classes for the label around the radio (layout: margins, width). |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Its row height and circle size on the control scale; without it the platform's circle in the line's height. |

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
- [Slider](slider.md): A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.
- [Form](form.md): A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.
- [Combobox and MultiSelect](combobox.md): One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

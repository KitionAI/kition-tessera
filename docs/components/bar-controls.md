# Bar controls

Compact controls for options bars: Segmented, Choice, Checkbox, Hint, BarSeparator.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/bar-controls/)

```ts
import { Segmented, Choice, Hint, BarSeparator } from '@kition/tessera/ui'
```

## When to use

- A tool’s options above the canvas.

## Example: An options bar

```tsx
import { useState } from 'react'
import { BarSeparator, Checkbox, Choice, Hint, Segmented } from '@kition/tessera/ui'
import { TextAlignCenterIcon, TextAlignEndIcon, TextAlignStartIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [align, setAlign] = useState<'start' | 'center' | 'end'>('start')
  const [snap, setSnap] = useState(true)
  const [mode, setMode] = useState<'normal' | 'multiply' | 'screen'>('normal')
  return (
    <div className="demo-row">
      <Segmented
        label="Alignment"
        value={align}
        onChange={setAlign}
        segments={[
          { value: 'start', icon: TextAlignStartIcon, label: 'Left' },
          { value: 'center', icon: TextAlignCenterIcon, label: 'Center' },
          { value: 'end', icon: TextAlignEndIcon, label: 'Right' },
        ]}
      />
      <BarSeparator />
      <Choice label="Mode" value={mode} onChange={setMode} choices={[['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen']]} />
      <Checkbox label="Snap" checked={snap} onChange={setSnap} />
      <Hint>Alt-drag to copy</Hint>
    </div>
  )
}
```

## Example: Segmented: nothing pressed, cell widths, a full row of words

`value={null}` presses no segment (layers aligned differently). `size` sets the cells’ height (and icon boxes, down to `4xs`), `cellWidth` every cell’s width and a segment’s `width` its own; `fill` spreads text cells across the row. `tooltip="none"` leaves icon cells’ tooltips to the kit, and a segment’s `data` puts the kit’s `data-*` (its tooltip) on the cell. A text segment’s `name` is its accessible name when that is not its visible text (24h, Last 24 hours).

```tsx
import { useState } from 'react'
import { Segmented } from '@kition/tessera/ui'
import { AlignCenterVerticalIcon, AlignEndVerticalIcon, AlignStartVerticalIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  // Three layers aligned differently: nothing is pressed until one is chosen.
  const [align, setAlign] = useState<'start' | 'center' | 'end' | null>(null)
  const [anchor, setAnchor] = useState<'screen' | 'trigger'>('screen')
  return (
    <div className="demo-stack" style={{ width: 280 }}>
      <Segmented
        label="Horizontal alignment"
        value={align}
        size="2xs"
        cellWidth={30}
        onChange={setAlign}
        segments={[
          { value: 'start', icon: AlignStartVerticalIcon, label: 'Align left' },
          { value: 'center', icon: AlignCenterVerticalIcon, label: 'Align center' },
          { value: 'end', icon: AlignEndVerticalIcon, label: 'Align right' },
        ]}
      />
      <Segmented
        label="Relative to"
        value={anchor}
        fill
        size="2xs"
        onChange={setAnchor}
        segments={[
          { value: 'screen', label: 'Whole screen' },
          { value: 'trigger', label: 'Trigger layer' },
        ]}
      />
    </div>
  )
}
```

## Segmented props

Buttons of which one is pressed: icons (selection modes, alignment) or words (24h, 7d, 30d).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The group's accessible name (for example "Selection mode"). |
| `value` (required) | `V \| null` |  | The pressed segment's value; `null` presses none (a mixed selection, nothing chosen yet). |
| `segments` (required) | `readonly Segment<V>[]` |  |  |
| `disabled` | `boolean` |  |  |
| `onChange` (required) | `(value: V) => void` |  |  |
| `testId` | `string` |  | Each button's test id is `${testId}-${value}`. |
| `groupTestId` | `string` |  | The group's own test id. |
| `size` | `IconButtonSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'`, `'4xs'`, `'5xs'` |  | The icon cells' box (`IconButtonSize`) and the text cells' height; `xs` (28px) by default. |
| `cellWidth` | `number` |  | Every cell's width in px (an icon cell wider than its box, text cells of one width). |
| `fill` | `boolean` |  | The group fills its row and the cells share it equally (two or three words across a panel). |
| `tooltip` | `TooltipMode`: `'none'`, `'title'` |  | The icon cells' tooltips: `title` (the platform's, the default) or `none` for a kit's own; the accessible names stay. |
| `className` | `string` |  | Classes added to the group's `kui-segmented`. |
| `onMouseDown` | `(event: ReactMouseEvent<HTMLSpanElement>) => void` |  | A press anywhere in the group (before the cell's own): `event.preventDefault()` keeps the keyboard where it was (the canvas), as a floating bar's controls do. |

## Choice props

A drop-down choice with its label before it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  |  |
| `quiet` | `boolean` |  | Draws no visible label (the drop-down still has `label` as its name). |
| `value` (required) | `V` |  |  |
| `choices` (required) | `readonly (readonly [V, string])[]` |  |  |
| `disabled` | `boolean` |  |  |
| `onChange` (required) | `(value: V) => void` |  |  |
| `testId` | `string` |  |  |
| `width` | `number \| string` |  | The drop-down's width (a number is px); by default as wide as its longest choice, at most 180px. |

## Hint props

A muted usage hint in a row.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |
| `testId` | `string` |  |  |

## BarSeparator props

A hairline between groups of controls in a row.

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
- [Textarea](textarea.md): Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).
- [Select](select.md): A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.
- [Switch](switch.md): An on/off switch for a setting that applies at once.
- [Field](field.md): A label, a control, and its hint or error, wired for screen readers.
- [NumberField](number-field.md): A number with a label you drag to scrub, arrows to step, a box to type into (units and arithmetic through `parse`), and a unit.
- [Checkbox](checkbox.md): A check box with its label, or alone named by `aria-label`; held by the screen (`checked`) or by itself (`defaultChecked`).
- [Radio and RadioGroup](radio.md): One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.
- [Slider](slider.md): A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.
- [Form](form.md): A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.
- [Combobox and MultiSelect](combobox.md): One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

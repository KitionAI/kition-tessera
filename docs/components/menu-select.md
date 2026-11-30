# MenuSelect

A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/menu-select/)

```ts
import { MenuSelect } from '@kition/tessera/ui'
```

## When to use

- A property whose choices carry an icon, a colour dot or a description: a blend mode, a device, an animation.
- A selection of several objects whose values differ: `mixed` shows “Mixed”.
- A choice tests click by test id: each row has `${testId}-${value}`, the menu `${testId}-menu`.

## When not to

- A long list to search: use Combobox.
- A value that may also be typed: use ComboInput.
- A form where the platform’s own popup is best: use Select.

## Keyboard

| Keys | What they do |
| --- | --- |
| Down, Up (on the button) | Open the menu at the current choice. |
| Enter, Space (on the button) | Open or close the menu. |
| Letters (on the button) | Pick the next choice that starts with them, as a native select does. |
| Up, Down, letters (in the menu) | Move through the choices; letters jump to the next that starts with them. |
| Enter (in the menu) | Pick the choice; the menu closes and the keyboard goes back to the button. |
| Escape | Close the menu. |

## Example: A blend mode, and a selection whose modes differ

Choices under `group` headings and `{ separator: true }`; `icon` draws a lead icon whatever the choice; `mixed` shows Mixed in the muted colour. The menu opens below the button at least as wide as it, at the current choice, drawn at the end of the page (`portal`, on by default) so it is placed right inside a scaled or clipped panel.

```tsx
import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'
import { BlendIcon } from '@kition/tessera/icons/react'

const BLENDS = [
  { value: 'pass', label: 'Pass through' },
  { value: 'normal', label: 'Normal' },
  { separator: true as const },
  { value: 'darken', label: 'Darken', group: 'Darken' },
  { value: 'multiply', label: 'Multiply', group: 'Darken' },
  { value: 'burn', label: 'Color burn', group: 'Darken' },
  { value: 'lighten', label: 'Lighten', group: 'Lighten' },
  { value: 'screen', label: 'Screen', group: 'Lighten' },
]

export default function Demo() {
  const [blend, setBlend] = useState<string | null>('normal')
  const [mixed, setMixed] = useState<string | null>(null)
  return (
    <div className="demo-row">
      <MenuSelect value={blend} options={BLENDS} onChange={setBlend} label="Blend mode" icon={BlendIcon} size="2xs" width={170} testId="blend" />
      <MenuSelect value={mixed} mixed={mixed === null} options={BLENDS} onChange={setMixed} label="Blend mode of the selection" size="2xs" width={170} />
    </div>
  )
}
```

## Example: A button that says more, or less, than the row

A choice’s `buttonLabel` is what the button shows while it is the current choice (the row “Fixed”, the button “Fixed gap”); `renderValue(choice, text)` draws the button’s text itself, from the current choice (none when mixed or empty) and the text it would show. The icon, dot and chevron stay.

```tsx
import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'

export default function Demo() {
  const [gap, setGap] = useState('fixed')
  const [size, setSize] = useState('hug')
  return (
    <div className="demo-row">
      {/* The menu says "Fixed"; the button, standing alone in the panel, says "Fixed gap". */}
      <MenuSelect
        value={gap}
        onChange={setGap}
        label="Gap between items"
        size="xs"
        options={[
          { value: 'auto', label: 'Auto', buttonLabel: 'Auto gap' },
          { value: 'fixed', label: 'Fixed', buttonLabel: 'Fixed gap' },
        ]}
        testId="gap"
      />
      <MenuSelect
        value={size}
        onChange={setSize}
        label="Width"
        size="xs"
        options={[
          { value: 'fixed', label: 'Fixed width', description: '240 px' },
          { value: 'hug', label: 'Hug contents' },
          { value: 'fill', label: 'Fill container' },
        ]}
        renderValue={(choice, text) => (
          <>
            <b>W</b> {choice?.value === 'fixed' ? '240' : text}
          </>
        )}
        testId="width"
      />
    </div>
  )
}
```

## Example: Art at a row’s end, and a menu with no choices

A choice’s `art` draws at its row’s end (a stroke’s cap, a width profile); `renderValue` shows it in the button too. `emptyText` is what a menu without choices says (`${testId}-empty`).

```tsx
import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'

const cap = (kind: 'butt' | 'round' | 'square') => (
  <svg width="40" height="12" viewBox="0 0 40 12" aria-hidden="true">
    <line x1="6" y1="6" x2="34" y2="6" stroke="currentColor" strokeWidth="6" strokeLinecap={kind} />
  </svg>
)

export default function Demo() {
  const [value, setValue] = useState<'butt' | 'round' | 'square'>('round')
  return (
    <div className="demo-row">
      <MenuSelect
        label="Cap"
        value={value}
        onChange={setValue}
        size="xs"
        width={150}
        options={(['butt', 'round', 'square'] as const).map((kind) => ({ value: kind, label: kind[0].toUpperCase() + kind.slice(1), art: cap(kind) }))}
        renderValue={(choice, text) => (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {text}
            {choice ? cap(choice.value) : null}
          </span>
        )}
      />
      <MenuSelect label="Filter by" value={null} placeholder="Field" options={[]} onChange={() => undefined} emptyText="No fields to filter by" size="xs" width={150} />
    </div>
  )
}
```

## Example: Icons, descriptions, colour dots, a disabled choice

A choice’s `icon` and `color` show in the button when it is current and in its row; `description` is a second line in the menu; `menuWidth` widens the menu past the button.

```tsx
import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'
import { LaptopIcon, MonitorIcon, MonitorSmartphoneIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [device, setDevice] = useState('phone')
  const [frame, setFrame] = useState('graphite')
  return (
    <div className="demo-row">
      <MenuSelect
        value={device}
        onChange={setDevice}
        label="Device"
        width={200}
        menuWidth={240}
        options={[
          { value: 'phone', label: 'Phone', icon: MonitorSmartphoneIcon, description: '390 × 844' },
          { value: 'laptop', label: 'Laptop', icon: LaptopIcon, description: '1280 × 832' },
          { value: 'desktop', label: 'Desktop', icon: MonitorIcon, description: '1440 × 1024', disabled: true },
        ]}
        testId="device"
      />
      <MenuSelect
        value={frame}
        onChange={setFrame}
        label="Frame colour"
        size="xs"
        options={[
          { value: 'graphite', label: 'Graphite', color: '#33373e' },
          { value: 'silver', label: 'Silver', color: '#d7d9dc' },
          { value: 'gold', label: 'Gold', color: '#e3c99b' },
        ]}
      />
    </div>
  )
}
```

## MenuSelect props

A drop-down button that opens a Tessera menu of its choices: each with an icon, a colour dot, a
description, a test id, disabled, under group headings; `mixed` for a selection of several
values. Down, Up, Enter and Space open it at the current choice; in the menu the arrows move,
letters jump to a choice (type-ahead), Enter picks, Escape closes; letters typed on the closed
button pick the next choice that starts with them, as a native select does.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `V \| null` |  | The current choice; `null` for none (then `mixed`, or `placeholder`). |
| `options` (required) | `readonly MenuSelectOption<V>[]` |  |  |
| `onChange` (required) | `(value: V) => void` |  | A choice picked in the menu, or typed to on the closed button. |
| `label` (required) | `string` |  | Its accessible name (the button and the menu). |
| `mixed` | `boolean` |  | The selection's objects have different values: the button shows `mixedLabel`, greyed (`data-mixed`). |
| `mixedLabel` | `string` |  | What a `mixed` button shows; Tessera's "Mixed" by default. |
| `placeholder` | `string` |  | What the button shows when there is no value and it is not mixed. |
| `icon` | `IconComponent` |  | An icon before the label in the button, whatever the choice (a Blend icon); the current choice's own icon otherwise. |
| `color` | `string` |  | A colour dot before the label in the button; the current choice's own colour otherwise. |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` | `'sm'` | Height on the control scale; `sm` (32 px) by default, as `Select`. |
| `width` | `number \| string` |  | The button's width (px or any CSS width); as wide as its text by default. |
| `menuWidth` | `number` |  | The menu's width at least, px; the button's width by default. |
| `maxHeight` | `number` |  | The menu scrolls past this height, px. |
| `checks` | `boolean` | `true` | Marks the current choice in the menu with a check (default true). |
| `disabled` | `boolean` |  |  |
| `side` | `LayerSide`: `'below'`, `'above'`, `'start'`, `'end'` |  | The side of the button the menu opens on (default `below`, flipping above without room). |
| `align` | `LayerAlign`: `'start'`, `'end'`, `'center'` |  |  |
| `offset` | `number` |  | The gap between the button and the menu, px (4 by default). |
| `portal` | `boolean \| Element` | `true` | The menu draws at the end of the page (default true), or into the element given; `false`: beside the button. |
| `returnFocus` | `MenuReturnFocus` |  | Where the focus goes as the menu closes; the button by default (see `MenuReturnFocus`). |
| `onOpenChange` | `(open: boolean) => void` |  | The menu opens or closes. |
| `title` | `string` |  | The button's tooltip. |
| `className` | `string` |  | Added to `kui-menu-select`. |
| `testId` | `string` |  | The button's test id; the menu's is `${testId}-menu`, each row's `${testId}-${value}`. |
| `menuTestId` | `string` |  | The menu's test id; `${testId}-menu` by default. |
| `uiId` | `string` |  | `data-kit-ui-id` on the button. |
| `data` | `Record<string, string \| number \| boolean \| undefined>` |  | `data-*` attributes on the button, named without the prefix (`{ tip: 'Pass through' }`). |
| `renderValue` | `(choice: MenuSelectChoice<V> \| undefined, text: string) => ReactNode` |  | What the button shows in place of its text (`span.kui-menu-select-label` holds it): the current choice (none when mixed or empty) and the text it would show. The lead icon, the dot and the chevron stay. |
| `emptyText` | `ReactNode` |  | What the menu shows when there are no choices (`div.kui-menu-empty`, `${testId}-empty`): "No fields to filter by". |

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
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

# Disclosure

A section that opens and closes under its title.

Category: General · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/disclosure/)

```ts
import { Disclosure } from '@kition/tessera/ui'
```

## When to use

- Advanced settings most people do not need.
- A panel of fields the person opens on demand (Adjust Last Operation).

## Example: Closed and open

```tsx
import { Disclosure, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div style={{ maxWidth: 360 }}>
      <Disclosure title="Advanced settings">
        <TextInput size="md" defaultValue="0.7" aria-label="Temperature" />
      </Disclosure>
      <Disclosure title="Usage" defaultOpen>
        1,240 credits this month
      </Disclosure>
    </div>
  )
}
```

## Example: Test ids and attributes

`testId`, `role`, `aria-*` and `data-*` go on the wrapper; `triggerProps` gives the trigger a `title`, a test id and marks.

```tsx
import { Disclosure, NumberField } from '@kition/tessera/ui'
import { useState } from 'react'

export default function Demo() {
  const [offset, setOffset] = useState(0.2)
  return (
    <div style={{ maxWidth: 280 }}>
      <Disclosure title="Extrude Region" defaultOpen testId="adjust-last" role="group" aria-label="Adjust Last Operation" data-command="mesh.extrude" triggerProps={{ title: 'Show or hide the last operation (F9)', 'data-testid': 'adjust-last-title' }}>
        <NumberField label="Offset" value={offset} onChange={setOffset} min={-10} max={10} step={0.1} />
      </Disclosure>
    </div>
  )
}
```

## Example: Actions in the header, a header that selects and drags

`actions` go at the end of the header row and their presses do not toggle; `lead` goes before the title. With `toggleOn="chevron"` only the chevron opens and closes the section, so `headerProps` can make the row a selection target (`onClick`, `aria-selected`) and a drag handle (`draggable`, `onDragStart`).

```tsx
import { useState } from 'react'
import { Disclosure, IconButton, Slider } from '@kition/tessera/ui'
import { EffectIcon, PlusIcon, RotateCcwIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [on, setOn] = useState(true)
  const [amount, setAmount] = useState(12)
  const [selected, setSelected] = useState(false)
  return (
    <div className="demo-stack" style={{ width: 300 }}>
      {/* An effect row: only the chevron opens it; the row selects and drags; an fx toggle before the name; Reset at the end. */}
      <Disclosure
        title="Gaussian Blur"
        toggleOn="chevron"
        defaultOpen
        lead={<IconButton icon={EffectIcon} label={on ? 'Turn the effect off' : 'Turn the effect on'} size="4xs" pressed={on} onClick={() => setOn(!on)} />}
        actions={<IconButton icon={RotateCcwIcon} label="Reset" size="2xs" onClick={() => setAmount(12)} />}
        headerProps={{ draggable: true, onClick: () => setSelected(!selected), 'aria-selected': selected, onDragStart: (event) => event.dataTransfer.setData('text/plain', 'Gaussian Blur') }}
      >
        <Slider aria-label="Blurriness" value={amount} min={0} max={100} onChange={setAmount} />
      </Disclosure>
      {/* A section header with an action: the title still opens and closes it. */}
      <Disclosure title="Fill" actions={<IconButton icon={PlusIcon} label="Add fill" size="2xs" />}>
        One fill.
      </Disclosure>
    </div>
  )
}
```

## Disclosure props

A section that opens and closes under its title. Attributes not listed here (`role`,
`aria-label`, `data-*`, `style`) go on the wrapper.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  |  |
| `title` (required) | `ReactNode` |  |  |
| `defaultOpen` | `boolean` | `false` |  |
| `open` | `boolean` |  | Open, when the screen holds the state (with `onOpenChange`). |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `onClose` | `() => void` |  | Called when the person closes it. |
| `children` | `ReactNode` |  |  |
| `testId` | `string` |  | The wrapper's test id; the trigger's is `${testId}-trigger` unless `triggerProps` gives one; a header row's `${testId}-header`. |
| `triggerProps` | `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' \| 'children'> & DataAttributes` |  | Attributes for the trigger button: a `title` tooltip, a `data-testid`, `data-*` marks, `aria-*`, handlers. Its own `type`, `aria-expanded` and `aria-controls` stay. |
| `actions` | `ReactNode` |  | Controls at the end of the header row (Reset, a menu, a section's add button). Their presses do not open or close the section. With `actions`, `lead`, `headerProps` or `toggleOn`, the header is a row of its own (`kui-disclosure-header`) holding the trigger. |
| `lead` | `ReactNode` |  | Controls before the title (an effect's on/off toggle): after the chevron with `toggleOn="chevron"`, else before the trigger. |
| `toggleOn` | `'title' \| 'chevron'` |  | What opens and closes it: the whole `title` trigger (the default), or only the `chevron` (`kui-disclosure-toggle`, named by the title): the rest of the header is then free to be pressed to select the section or dragged by it (`headerProps`). |
| `headerProps` | `HTMLAttributes<HTMLDivElement> & DataAttributes` |  | Attributes for the header row: `draggable` and the drag handlers, `onClick` to select, `aria-selected`, `data-*`, `className`, a `style` width. |
| `chevronSize` | `number` | `16` | The chevron's size, px (16 by default): 12 for a dense panel's rows. |
| `after` | `ReactNode` |  | Content beside the header, in one row with it (`kui-disclosure-row`, the header first, then `kui-disclosure-after`): Effect Controls' keyframe lane column. Give the header its width through `headerProps.style`. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [Button](button.md): Starts an action. One primary button per view; the rest secondary or ghost.
- [DropZone and file choosers](drop-zone.md): An area that takes files dropped from the desktop, and a file picker opened from code.
- [Spinner](spinner.md): A spinning circle for work in progress.
- [IconButton](icon-button.md): An icon-only button with an accessible label; `pressed` makes it a toggle, `size` sets its square box on the control scale.
- [Badge](badge.md): A small count or status beside a label.
- [Card](card.md): A product card: 12px radius, a hairline, a light shadow.

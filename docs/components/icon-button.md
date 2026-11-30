# IconButton

An icon-only button with an accessible label; `pressed` makes it a toggle, `size` sets its square box on the control scale.

Category: General · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/icon-button/)

```ts
import { IconButton } from '@kition/tessera/ui'
```

## When to use

- Toolbars, tool rails, panel headers.

## When not to

- An action whose icon is not obvious: use a Button with a label.
- The arrow of a split button or of a tab’s menu: use RibbonSplitArrow.

## Example: Toggles in a bar

```tsx
import { useState } from 'react'
import { IconButton } from '@kition/tessera/ui'
import { BoldIcon, ItalicIcon, UnderlineIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [bold, setBold] = useState(true)
  return (
    <div className="demo-row">
      <IconButton icon={BoldIcon} label="Bold" pressed={bold} onClick={() => setBold(!bold)} />
      <IconButton icon={ItalicIcon} label="Italic" />
      <IconButton icon={UnderlineIcon} label="Underline" disabled />
    </div>
  )
}
```

## Example: Sizes

Without a size the box is 28px (as `xs`) with a 16px icon; `iconSize` sets the icon alone.

```tsx
import { IconButton } from '@kition/tessera/ui'
import { ChevronDownIcon, LayersIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-row">
      <IconButton icon={LayersIcon} label="Layers (md, 36)" size="md" />
      <IconButton icon={LayersIcon} label="Layers (sm, 32)" size="sm" />
      <IconButton icon={LayersIcon} label="Layers (default and xs, 28)" />
      <IconButton icon={LayersIcon} label="Layers (2xs, 24)" size="2xs" />
      <IconButton icon={ChevronDownIcon} label="Sheet menu (3xs, 18)" size="3xs" />
      <IconButton icon={ChevronDownIcon} label="Sheet menu (3xs, a 10px icon)" size="3xs" iconSize={10} />
    </div>
  )
}
```

## Example: Variants

`variant="secondary"` draws a bordered box on the surface, beside secondary buttons; `subtle` a muted fill; `ghost` (the default) no box until hovered. A pressed toggle draws pressed whatever its variant.

```tsx
import { CopyIcon, PlusIcon, TrashIcon } from '@kition/tessera/icons/react'
import { Button, IconButton } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <Button variant="secondary" size="sm">Duplicate</Button>
      <IconButton icon={CopyIcon} label="Copy" variant="secondary" size="sm" />
      <IconButton icon={PlusIcon} label="Add" variant="subtle" size="sm" />
      <IconButton icon={TrashIcon} label="Delete" size="sm" />
    </div>
  )
}
```

## Example: In a dense row, with a kit’s own tooltip

Below the control scale, `4xs` is a 16px box with a 12px icon and `5xs` a 14px box with a 10px icon (an eye or a lock in a layer row). `tooltip="none"` drops the native `title` for a kit that draws its own tooltips; `label` stays the accessible name.

```tsx
import { useState } from 'react'
import { IconButton } from '@kition/tessera/ui'
import { EyeIcon, EyeOffIcon, LockIcon, LockOpenIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [shown, setShown] = useState(true)
  const [locked, setLocked] = useState(false)
  return (
    <div className="demo-row">
      <span>Rectangle 4</span>
      <IconButton icon={shown ? EyeIcon : EyeOffIcon} label={shown ? 'Hide' : 'Show'} size="4xs" onClick={() => setShown(!shown)} />
      {/* A kit with its own tooltips: no native title, the name stays for assistive technology. */}
      <IconButton icon={locked ? LockIcon : LockOpenIcon} label={locked ? 'Unlock' : 'Lock'} size="5xs" tooltip="none" data-tip={locked ? 'Unlock layer' : 'Lock layer'} pressed={locked} onClick={() => setLocked(!locked)} />
    </div>
  )
}
```

## IconButton props

A square button holding an icon, named by `label` (its tooltip too); `pressed` makes it a toggle.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` (required) | `IconComponent` |  |  |
| `label` (required) | `string` |  | Its accessible name and tooltip. |
| `pressed` | `boolean` |  | A toggle's state (`aria-pressed`): drawn in the primary tint while true. |
| `size` | `IconButtonSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'`, `'4xs'`, `'5xs'` |  | A square box of the control scale (`ControlSize`: 40, 36, 32, 28, 24 or 18px), or `4xs` (16px) and `5xs` (14px) for icons in dense rows. Without it the box is 28px, as `xs`. |
| `iconSize` | `number` |  | The icon's size in px; by default 16, 20 at `lg`, 18 at `md`, 12 at `3xs` and `4xs`, 10 at `5xs`. |
| `tooltip` | `TooltipMode`: `'none'`, `'title'` | `'title'` | `title` (the default) shows `label` as the platform's tooltip; `none` leaves the tooltip to the kit (the `aria-label` stays). |
| `variant` | `'ghost' \| 'secondary' \| 'subtle'` |  | Its look, as `Button`'s: `ghost` (the default: no box until hovered), `secondary` (a bordered box on the surface, beside secondary buttons) or `subtle` (a muted fill). Pressed wins. |
| `swatch` | `string` |  | A colour mark under the icon (a text colour, a fill), as `RibbonButton` draws one: a 3 px bar as wide as the icon (`span.kui-icon-button-swatch`); `''` or `transparent` draws it hollow. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [Button](button.md): Starts an action. One primary button per view; the rest secondary or ghost.
- [DropZone and file choosers](drop-zone.md): An area that takes files dropped from the desktop, and a file picker opened from code.
- [Spinner](spinner.md): A spinning circle for work in progress.
- [Badge](badge.md): A small count or status beside a label.
- [Card](card.md): A product card: 12px radius, a hairline, a light shadow.
- [Disclosure](disclosure.md): A section that opens and closes under its title.

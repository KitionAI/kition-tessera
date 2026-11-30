# Control sizes

One height scale for buttons, icon buttons, fields, selects, check boxes and radios, so the controls of a panel, a ribbon row or a node line up.

[On the site](https://tessera.kition.ai/docs/control-sizes/)

## The scale

`ControlSize` is `lg` 40px (forms, calls to action), `md` 36px (settings panels, dialogs), `sm` 32px (toolbars; the fields’ default), `xs` 28px (dense panels, level with `Choice` and a `NumberField`), `2xs` 24px (a ribbon row, `--kui-ribbon-row`) and `3xs` 18px (controls inside a node editor’s 24px rows).

The heights are tokens (`--kui-control-lg` to `--kui-control-3xs`), so a kit’s own control can sit level with Tessera’s. Each size also sets the text (`--kui-font-size-*`: 14px at `md` and `lg`, 13px at `sm` and `xs`, 12px at `2xs`, 11px at `3xs`), the icon (16px; 20px at `lg`, 18px at `md`, 12px at `3xs`), the padding, and at `3xs` a 4px radius (`--kui-radius-sm`).

`Button`, `IconButton`, `TextInput`, `PasswordInput`, `Select`, `Textarea`, `Checkbox`, `Radio`, `RadioGroup`, `Combobox`, `ComboInput`, `NumberField`, `NumberInput`, `DateTimeInput` and `SwatchButton` take `size`. A control given no size keeps its default: a Button the editor chrome’s 30px, an IconButton and a NumberField 28px, a ComboInput `2xs`, a field `sm`.

```tsx
<TextInput size="xs" aria-label="Name" />
<Select size="2xs" width={132} aria-label="Font">…</Select>
<Checkbox size="3xs" aria-label="Use Alpha" checked={on} onChange={setOn} />
```

## In a row

`TextInput` and `Select` fill their container’s width. Give them `inline` to sit in a row with text and other controls, as wide as their content, or `width` (a number is px) to sit inline at that width: a font name in a ribbon, a zoom percentage in a menu.

## Type and radii

The type scale is `--kui-font-size-2xs` 10px, `xs` 11px, `sm` 12px, `md` 13px (the editor’s body text), `lg` 14px, `xl` 16px, `2xl` 18px, `3xl` 20px. The small radii are `--kui-radius-xs` 2px, `sm` 4px and `md` 6px; controls take the theme’s `--kit-radius-control` (8px in Paper), cards `--kit-radius-card`. Tessera’s own stylesheet draws with these tokens; they are Tessera’s, not Kit Harness Protocol theme tokens, so a host does not send them.

## Example: The scale, lined up

A field, a select, a button, an icon button and a check box at each size from md down.

```tsx
import { Button, Checkbox, IconButton, Select, TextInput } from '@kition/tessera/ui'
import { LinkIcon } from '@kition/tessera/icons/react'
import type { ControlSize } from '@kition/tessera/ui'

const SIZES: [ControlSize, string][] = [
  ['md', 'md 36'],
  ['sm', 'sm 32'],
  ['xs', 'xs 28'],
  ['2xs', '2xs 24'],
  ['3xs', '3xs 18'],
]

export default function Demo() {
  return (
    <div className="demo-stack" style={{ maxWidth: 'none' }}>
      {SIZES.map(([size, name]) => (
        <div key={size} className="demo-row" style={{ gap: 6 }}>
          <code style={{ width: 56 }}>{name}</code>
          <TextInput size={size} width={96} defaultValue="0.5" aria-label={`Value (${name})`} />
          <Select size={size} width={96} defaultValue="mix" aria-label={`Blend (${name})`}>
            <option value="mix">Mix</option>
            <option value="add">Add</option>
          </Select>
          <Button size={size}>Apply</Button>
          <IconButton size={size} icon={LinkIcon} label={`Link (${name})`} />
          <Checkbox size={size} label="Clamp" defaultChecked />
        </div>
      ))}
    </div>
  )
}
```

## See also

- [Overview](overview.md): Kition Tessera is the design system for professional editors: design tokens, Tessera Icons, and the components kits are built from.
- [Installation](installation.md): Add the package, import one stylesheet, and draw a first component; then apply a skin and give the components your strings.
- [Building with an AI assistant](ai.md): Give a coding assistant Tessera’s docs as Markdown, and it writes an editor’s interface with the right components, props and tokens.
- [Theming and skins](theming.md): A host sends one theme over the Kit Harness Protocol; every kit, and every Tessera component in it, follows.
- [Icons](icons-guide.md): Tessera Icons: one family for interface and tool icons, in React, canvas, SVG, and Rust.

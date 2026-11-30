# SwatchButton and ColorGrid

A button that is a colour sample and opens something to change it, and a grid of swatches to pick from, the chosen one marked.

Category: Color · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/color-swatches/)

```ts
import { SwatchButton, ColorGrid, PaintPair } from '@kition/tessera/ui'
```

## When to use

- A colour property in a panel that opens a ColorPicker (SwatchButton in a PopoverTrigger).
- The colours of a colour menu (ColorGrid).

## When not to

- Editing the colour in place: use ColorPicker.
- A ribbon button that applies a colour: use a RibbonButton with `swatch`, in a RibbonSplit, and a ColorMenu under its arrow.

## Example: A colour well

Alone it is a square sample (give it an aria-label); with a label, the sample before the text; `null` draws no colour.

```tsx
import { useState } from 'react'
import { ColorPicker, Popover, PopoverContent, PopoverTrigger, SwatchButton, rgbToHex, type RGB } from '@kition/tessera/ui'

export default function Demo() {
  const [color, setColor] = useState<RGB>([60, 85, 147])
  const hex = rgbToHex(color)
  return (
    <div className="demo-row">
      <Popover>
        <PopoverTrigger asChild>
          <SwatchButton color={hex} label={<code>{hex}</code>} aria-label="Base Color" data-testid="base-color" />
        </PopoverTrigger>
        <PopoverContent align="start">
          <ColorPicker value={color} onChange={(rgb) => setColor(rgb)} />
        </PopoverContent>
      </Popover>
      <SwatchButton color={hex} aria-label="Base Color (sample alone)" />
      <SwatchButton color={hex} size="3xs" aria-label="Node colour" />
      <SwatchButton color={null} label="No Fill" size="2xs" />
    </div>
  )
}
```

## Example: Colours toggled on and off

With `pressed` the button is a toggle: filled while on, only its outline in the colour while off. `4xs` (16px) and `5xs` (14px) are boxes below the control scale.

```tsx
import { useState } from 'react'
import { SwatchButton } from '@kition/tessera/ui'

const COLORS = [
  ['Green', '#2f9e44'],
  ['Red', '#e03131'],
  ['Violet', '#7048e8'],
  ['Orange', '#f08c00'],
] as const

export default function Demo() {
  const [shown, setShown] = useState<string[]>(['Green', 'Red'])
  return (
    <div className="demo-row">
      <span>Show markers</span>
      {COLORS.map(([name, color]) => {
        const on = shown.includes(name)
        return <SwatchButton key={name} color={color} size="4xs" pressed={on} aria-label={`${name} markers`} title={`${name} markers`} onClick={() => setShown(on ? shown.filter((one) => one !== name) : [...shown, name])} />
      })}
    </div>
  )
}
```

## Example: Named swatches, the chosen one marked

Swatches given as `{ color, label, testId }`; `selected` marks the colour chosen now. A swatch may also carry `value`, what a pick of it gives (a theme colour by name, a tint), and `data` (its `data-*` attributes); `themeSwatches` lays a theme out with its tints and shades.

```tsx
import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const GRIDLINES = [
  { color: '#D4D4D4', label: 'Light Gray' },
  { color: '#808080', label: 'Gray' },
  { color: '#000000', label: 'Black' },
  { color: '#4472C4', label: 'Blue' },
  { color: '#C00000', label: 'Dark Red' },
]

export default function Demo() {
  const [color, setColor] = useState('#808080')
  return <ColorGrid colors={GRIDLINES.map((swatch, index) => ({ ...swatch, testId: `gridline-${index}` }))} selected={color} onPick={setColor} testId="gridline-colors" />
}
```

## Example: Columns and swatch size

`columns` sets the swatches a row (10 by default) and `swatchSize` their size (18px by default); `disabled` disables every swatch.

```tsx
import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const MARKERS = ['#e03131', '#f08c00', '#fcc419', '#2f9e44', '#1c7ed6', '#7048e8', '#c2255c', '#495057']

export default function Demo() {
  const [color, setColor] = useState('#1c7ed6')
  return <ColorGrid colors={MARKERS} columns={4} swatchSize={24} selected={color} onPick={(picked) => setColor(String(picked))} />
}
```

## Example: Translucent colours, gradients, images, mixed paints and strokes

`alpha` draws the colour over a checkerboard (`alphaSample="split"`: opaque on the left half); `paint` takes any CSS image (a gradient’s ramp, an image) over it; `mark` draws an icon in the sample; `mixed` a question mark for a selection whose paints differ; `ring` a hollow sample for a stroke.

```tsx
import { SwatchButton } from '@kition/tessera/ui'
import { ImageIcon, Grid3x3Icon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-row">
      <SwatchButton color="#5645d4" alpha={0.4} aria-label="Fill, 40%" />
      <SwatchButton color="#5645d4" alpha={0.4} alphaSample="split" aria-label="Fill, 40%, split" />
      <SwatchButton color={null} paint="linear-gradient(90deg, #ff6b6b, #5645d4)" aria-label="Linear gradient" />
      <SwatchButton color={null} paint="linear-gradient(var(--kit-surface-muted), var(--kit-surface-muted))" mark={<ImageIcon size={12} />} aria-label="Image" />
      <SwatchButton color={null} paint="linear-gradient(var(--kit-surface-muted), var(--kit-surface-muted))" mark={<Grid3x3Icon size={12} />} aria-label="Pattern" />
      <SwatchButton color={null} mixed aria-label="Mixed fills" />
      <SwatchButton color="#1a1a1a" ring aria-label="Stroke" />
      <SwatchButton color="#e8590c" alpha={0.6} label="#E8590C 60%" />
    </div>
  )
}
```

## Example: Several swatches picked, options on a double-click

`onPick` gets the click event after the value, so Shift or Ctrl/Cmd can add a swatch to a multiple pick (`selected` as a test of each swatch); `onActivate` hears a double-click (the swatch’s options).

```tsx
import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const SWATCHES = ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0']

export default function Demo() {
  const [picked, setPicked] = useState<string[]>(['#FFC000'])
  const [options, setOptions] = useState<string | null>(null)
  return (
    <div className="demo-stack">
      <ColorGrid
        colors={SWATCHES}
        selected={(swatch) => picked.includes(swatch.color)}
        onPick={(color, event) => {
          const value = String(color)
          if (event.shiftKey || event.metaKey || event.ctrlKey) setPicked((was) => (was.includes(value) ? was.filter((one) => one !== value) : [...was, value]))
          else setPicked([value])
        }}
        onActivate={(color) => setOptions(String(color))}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>Picked {picked.join(', ')}{options ? ` · options of ${options}` : ''}</span>
    </div>
  )
}
```

## Example: Swatch marks

A swatch takes `none` (the red slash), `mixed` (a question mark), `paint` (any CSS image) and a `mark`. `label` names the grid as a group; `onMouseDown` with `preventDefault` keeps the keyboard on the canvas.

```tsx
import { ColorGrid } from '@kition/tessera/ui'
import { Grid3x3Icon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <ColorGrid
      label="Swatches"
      columns={6}
      swatchSize={20}
      colors={[
        { color: '', none: true, label: 'None' },
        { color: '', mixed: true, label: 'Mixed' },
        { color: '#5645d4', label: 'Brand' },
        { color: '#e03131', label: 'Spot red', mark: <span style={{ fontSize: 8 }}>●</span> },
        { color: '', paint: 'linear-gradient(90deg, #5645d4, #ff6b6b)', label: 'Gradient' },
        { color: '', paint: 'linear-gradient(var(--kit-surface-muted), var(--kit-surface-muted))', mark: <Grid3x3Icon size={12} />, label: 'Pattern' },
      ]}
      onMouseDown={(event) => event.preventDefault()}
      onPick={() => undefined}
    />
  )
}
```

## Example: Fill and stroke

`PaintPair`: the active paint in front; a press on the one behind brings it forward, a press on the one in front opens its picker (`onOpen`). The corners swap the paints and put the defaults back.

```tsx
import { useState } from 'react'
import { PaintPair, type PaintPairSide } from '@kition/tessera/ui'

export default function Demo() {
  const [fill, setFill] = useState<string | null>('#5645d4')
  const [stroke, setStroke] = useState<string | null>('#1a1a1a')
  const [active, setActive] = useState<PaintPairSide>('fill')
  return (
    <div className="demo-row">
      <PaintPair
        fill={{ color: fill }}
        stroke={{ color: stroke }}
        active={active}
        onActiveChange={setActive}
        onOpen={(side) => (side === 'fill' ? setFill('#ff6b6b') : setStroke(null))}
        onSwap={() => {
          setFill(stroke)
          setStroke(fill)
        }}
        onDefault={() => {
          setFill('#ffffff')
          setStroke('#000000')
        }}
      />
      <span>Editing the {active}</span>
    </div>
  )
}
```

## Example: A proxy that opens on a double-click

`openOn="double-click"`: a click only brings a square forward; `swapDisabled` and `defaultDisabled` keep the corners, dimmed, in a read-only document.

```tsx
import { useState } from 'react'
import { PaintPair, type PaintPairSide } from '@kition/tessera/ui'

export default function Demo() {
  const [active, setActive] = useState<PaintPairSide>('fill')
  const [readOnly, setReadOnly] = useState(false)
  const [said, setSaid] = useState('A click brings a square forward; only a double-click opens it.')
  return (
    <div className="demo-stack">
      <PaintPair
        testId="demo-proxy"
        fill={{ color: '#5645d4' }}
        stroke={{ color: '#1a1a1a' }}
        active={active}
        onActiveChange={setActive}
        openOn="double-click"
        onOpen={(side) => setSaid(`Open the ${side} picker`)}
        onSwap={() => setSaid('Swapped')}
        onDefault={() => setSaid('Defaults')}
        swapDisabled={readOnly}
        defaultDisabled={readOnly}
      />
      <label className="demo-row">
        <input type="checkbox" checked={readOnly} onChange={(event) => setReadOnly(event.target.checked)} /> Read-only document
      </label>
      <span style={{ color: 'var(--kit-text-muted)' }}>{said}</span>
    </div>
  )
}
```

## Example: As many swatches a row as fit

`columns="fit"` wraps the swatches at the grid’s width (drag its corner); a swatch’s `title` is its tooltip apart from its name (`null`: none), and `markAt` puts its mark in a corner.

```tsx
import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const SWATCHES = [
  { color: '#c00000', label: 'Red', title: 'Red: global, CMYK 0/100/100/25', mark: <span>◤</span>, markAt: 'top-start' as const },
  { color: '#ffc000', label: 'Gold', title: 'Gold: spot colour', mark: <span>●</span>, markAt: 'bottom-end' as const },
  { color: '#00b050', label: 'Green' },
  { color: '#0070c0', label: 'Blue', title: null },
  ...['#7030a0', '#5645d4', '#262626', '#7f7f7f', '#d9d9d9', '#ffffff', '#f4b183', '#a9d18e', '#9dc3e6', '#ffd966'].map((color) => ({ color, label: color })),
]

export default function Demo() {
  const [picked, setPicked] = useState<string | null>('#c00000')
  return (
    <div className="demo-stack" style={{ resize: 'horizontal', overflow: 'auto', width: 220, minWidth: 80, border: '1px dashed var(--kit-border)' }}>
      <ColorGrid label="Swatches" testId="demo-fit-grid" columns="fit" swatchSize={22} colors={SWATCHES} selected={picked} onPick={(value) => setPicked(String(value))} />
    </div>
  )
}
```

## SwatchButton props

A button that is a colour sample, and opens something to change it (a `ColorPicker` in a
`Popover`, a colour menu): the colour well of a property panel. Its ref and props reach the
button, so it can be a `PopoverTrigger`'s child (`asChild`).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `color` (required) | `string \| null` |  | The colour it shows (any CSS colour); `null` or `''` shows no colour (a crossed sample). |
| `label` | `ReactNode` |  | Text after the sample (its hex, "Automatic"). Without it the button is the sample alone: give it an `aria-label`. |
| `size` | `IconButtonSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'`, `'4xs'`, `'5xs'` | `'xs'` | Its height on the control scale, or `4xs` (16px) and `5xs` (14px) below it; `xs` (28px) by default. |
| `pressed` | `boolean` |  | A toggle of the colour (`aria-pressed`): while on, the sample is filled; while off, only its outline is drawn in the colour (a marker colour shown or hidden in a filter). |
| `alpha` | `number` |  | The colour's opacity, 0–1: the sample is drawn over a checkerboard (`data-alpha`). Below 1 the checkerboard shows through; see `alphaSample`. |
| `alphaSample` | `'full' \| 'split'` | `'full'` | How a translucent colour shows: `full` (the default, all of it translucent) or `split` (opaque on the left half, translucent on the right). |
| `paint` | `string` |  | A paint that is not one colour, as a CSS image drawn over the checkerboard (`data-paint`): a gradient's ramp (`linear-gradient(90deg, #f00, #00f)`), an image (`url(…)`). Wins over `color`. |
| `mark` | `ReactNode` |  | A mark in the sample (`span.kui-swatch-button-mark`): an image or pattern icon. |
| `mixed` | `boolean` |  | The selection's objects have different paints: the sample shows a question mark (`data-mixed`). |
| `ring` | `boolean` |  | The sample is a ring, hollow in its middle (`data-ring`): a stroke's paint beside a fill's. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## ColorGrid props

A grid of colour swatches. `onPick` gets the swatch's `value`, or its colour (`#RRGGBB`) when
it has none.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `colors` | `readonly (string \| ColorSwatch<V>)[]` | `[...PALETTE_COLORS, ...STANDARD_COLORS]` | The swatches, in rows of ten: colours, or swatches with their own name, test id and pick value. |
| `onPick` (required) | `(value: string \| V, event: ReactMouseEvent<HTMLButtonElement>) => void` |  | Gets the swatch's `value` when it has one, else its colour as given (`#RRGGBB`). A kit that wants more of the swatch back puts it in `value`. |
| `onActivate` | `(value: string \| V, event: ReactMouseEvent<HTMLButtonElement>) => void` |  | A double-click on a swatch (its options). The click before it still picks. |
| `selected` | `string \| null \| ((swatch: ColorSwatch<V>) => boolean)` |  | The colour chosen now: the swatch it names is marked selected (`aria-pressed`, a ring). A string matches a swatch's `value` when that is a string, else its colour (both without case); a function says of each swatch whether it is the one (a tint picked as an object). Given (even `null`), every swatch is a toggle button. |
| `columns` | `number \| 'fit'` |  | Swatches a row: 10 by default (Office's palette); `fit`: as many as the grid's width holds, the rest wrapping (a swatches panel that grows with its window). |
| `swatchSize` | `number` |  | A swatch's size, px: 18 by default. |
| `disabled` | `boolean` |  | Every swatch is disabled (a markup bar with nothing to colour). |
| `testId` | `string` |  |  |
| `label` | `string` |  | The grid's accessible name: it is then a `role="group"` named so ("Stroke colour"). |
| `onMouseDown` | `(event: ReactMouseEvent<HTMLDivElement>) => void` |  | A press anywhere in the grid: `event.preventDefault()` keeps the keyboard where it was (the canvas). |

## PaintPair props

The fill and stroke of a vector editor's tools panel: two overlapping squares, the fill's top
left and the stroke's (a ring) bottom right, the active one in front (`aria-pressed`). A press on
the one behind brings it forward; a press on the one in front (or a double-click) opens its
picker. Optional swap and default buttons sit at the free corners. The kit holds the paints.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fill` (required) | `PaintPairPaint` |  |  |
| `stroke` (required) | `PaintPairPaint` |  |  |
| `active` (required) | `PaintPairSide`: `'fill'`, `'stroke'` |  | The paint in front, the one the colour controls edit. |
| `onActiveChange` (required) | `(side: PaintPairSide) => void` |  | A press on the square behind brings it to the front: the kit sets `active`. |
| `onOpen` | `(side: PaintPairSide, event: ReactMouseEvent<HTMLButtonElement>) => void` |  | A press on the square in front, or a double-click on either: open its picker (see `openOn`). |
| `openOn` | `'press' \| 'double-click'` | `'press'` | What opens a square's picker: `press` (the default) a click on the square in front or a double-click on either; `double-click` only a double-click (a click on the one in front does nothing more), as Illustrator's proxy does. |
| `swapDisabled` | `boolean` |  | The swap button is drawn but disabled (a read-only document). |
| `defaultDisabled` | `boolean` |  | The default button is drawn but disabled. |
| `onSwap` | `() => void` |  | Swaps the two paints (the corner arrow at the top right). Without it there is none. |
| `onDefault` | `() => void` |  | Puts the default paints back (the small pair at the bottom left). Without it there is none. |
| `labels` | `{ fill?: string; stroke?: string; swap?: string; default?: string }` |  | The buttons' names and tooltips; Tessera's strings (Fill, Stroke, …) by default. |
| `size` | `number` | `40` | The whole pair's side, px; 40 by default. |
| `className` | `string` |  |  |
| `testId` | `string` |  | On the pair; its parts are `${testId}-fill`, `-stroke`, `-swap`, `-default`. |

## See also

- [ColorMenu](color-menu.md): A colour menu as office editors draw it: Automatic or No Fill, theme and standard colours, recent colours, a hex field with Apply, and More Colors.
- [ColorPicker](color-picker.md): Saturation and brightness square, hue strip, hex and RGB fields.
- [ColorWheel](color-wheel.md): A grading wheel with a lightness slider, as colour correction panels use.
- [GradientStops](gradient-stops.md): A gradient’s stop bar: the gradient drawn as a bar, its colour stops as markers under it and the midpoints between them over it; the kit holds the stops.
- [GradientSlider](gradient-slider.md): A slider drawn over its own gradient: temperature, tint, hue.
- [CurveEditor](curve-editor.md): Tone curves: drag points, double-click to add, with a histogram under them.
- [Histogram](histogram.md): A smoothed histogram of an image’s tones.

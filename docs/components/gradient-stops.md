# GradientStops

A gradient’s stop bar: the gradient drawn as a bar, its colour stops as markers under it and the midpoints between them over it; the kit holds the stops.

Category: Color · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/gradient-stops/)

```ts
import { GradientStops } from '@kition/tessera/ui'
```

## When to use

- A fill or stroke gradient in a properties panel (stops, their places, midpoints).
- A gradient map or a ramp an effect takes.

## When not to

- One value along a gradient (temperature, hue): use GradientSlider.
- The colour of the chosen stop: put a SwatchButton or ColorPicker beside the bar.

## Keyboard

| Keys | What they do |
| --- | --- |
| Left, Right | Move the focused stop or midpoint by a hundredth (Shift: a tenth). |
| Home, End | Move it to the start or the end. |
| Delete, Backspace | Remove the focused stop (not below minStops). |
| Enter | Open the stop (onActivate). |
| Escape (dragging) | Cancel the drag (onCancel). |

## Example: A fill’s gradient

A click on the bar adds a stop; a stop drags along, or off the bar (below it) to remove it; the diamonds over the bar are midpoints. `gradientCss` draws the same gradient for a swatch.

```tsx
import { useState } from 'react'
import { GradientStops, SwatchButton, gradientCss, type GradientStop } from '@kition/tessera/ui'

export default function Demo() {
  const [stops, setStops] = useState<GradientStop[]>([
    { key: 'a', at: 0, color: '#5645d4' },
    { key: 'b', at: 0.6, color: '#ff6b6b' },
    { key: 'c', at: 1, color: '#ffd43b', alpha: 0.5 },
  ])
  const [midpoints, setMidpoints] = useState([0.5, 0.5])
  const [chosen, setChosen] = useState<string | null>('a')
  const next = stops.length
  return (
    <div className="demo-stack" style={{ width: 280 }}>
      <GradientStops
        stops={stops}
        midpoints={midpoints}
        selected={chosen}
        onSelect={setChosen}
        onMove={(key, at) => setStops((all) => all.map((stop) => (stop.key === key ? { ...stop, at } : stop)))}
        onAdd={(at) => {
          const key = `s${next}`
          setStops((all) => [...all, { key, at, color: '#868e96' }])
          setMidpoints((all) => [...all, 0.5])
          setChosen(key)
        }}
        onRemove={(key) => {
          setStops((all) => all.filter((stop) => stop.key !== key))
          setMidpoints((all) => all.slice(1))
        }}
        onMidpoint={(index, fraction) => setMidpoints((all) => all.map((mid, at) => (at === index ? fraction : mid)))}
      />
      <div className="demo-row">
        <SwatchButton color={null} paint={gradientCss(stops, midpoints)} aria-label="The gradient" />
        <span>{chosen ? `Stop ${chosen}` : 'No stop chosen'}</span>
      </div>
    </div>
  )
}
```

## Example: A design tool’s gradient bar

`trackAdds`: a press under the bar adds a stop there (`onAdd` returns its key) and drags it on; `removeOff="away"` and `removeDistance` take a stop off above or below the bar; `midpointRange` keeps midpoints where the engine does; `barTitle`, `data` and `uiId` mark the bar.

```tsx
import { useState } from 'react'
import { GradientStops, type GradientStop } from '@kition/tessera/ui'

let next = 3

export default function Demo() {
  const [stops, setStops] = useState<GradientStop[]>([
    { key: 's1', at: 0, color: '#5645d4' },
    { key: 's2', at: 1, color: '#f5a623' },
  ])
  const [mids, setMids] = useState([0.5])
  const [selected, setSelected] = useState<string | null>('s1')
  return (
    <div className="demo-stack" style={{ maxWidth: 320 }}>
      <GradientStops
        testId="demo-design-gradient"
        data={{ path: 'fill' }}
        barTitle="Press under the bar to add a stop"
        trackAdds
        removeOff="away"
        removeDistance={16}
        midpointRange={[0.13, 0.87]}
        stops={stops}
        midpoints={mids}
        selected={selected}
        onSelect={setSelected}
        onAdd={(at) => {
          const key = `s${next++}`
          setStops((was) => [...was, { key, at, color: '#2bb673' }])
          setMids((was) => [...was, 0.5])
          setSelected(key)
          return key
        }}
        onMove={(key, at) => setStops((was) => was.map((stop) => (stop.key === key ? { ...stop, at } : stop)))}
        onRemove={(key) => {
          setStops((was) => was.filter((stop) => stop.key !== key))
          setMids((was) => was.slice(0, -1))
        }}
        onMidpoint={(index, fraction) => setMids((was) => was.map((mid, at) => (at === index ? fraction : mid)))}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>{stops.length} stops; a press under the bar adds one and drags it; drag one 16 px above or below to remove it.</span>
    </div>
  )
}
```

## GradientStops props

A gradient's stops on a bar: a click on the bar adds a stop, a stop is chosen by a press and
dragged along (or off the bar to remove it), moved by the keys, removed by Delete, opened by a
double-click or Enter; midpoints between stops drag and step the same way. Each stop and midpoint
is a `slider` in the Tab order.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `stops` (required) | `readonly GradientStop[]` |  | The stops, in any order (the bar sorts them by `at` to draw and to number the midpoints). |
| `midpoints` | `readonly number[]` | `[]` | Where each midpoint stands between two neighbouring stops (sorted by `at`): `midpoints[i]` is between stop `i` and stop `i + 1`, as a fraction of the way from the first to the second (0.5 by default). Drawn and draggable only with `onMidpoint`. |
| `selected` | `string \| null` |  | The chosen stop (`data-selected`; the stops are sliders, not toggle buttons); its colour is what the kit's fields edit. |
| `onSelect` | `(key: string) => void` |  | A stop pressed or focused: the kit chooses it. |
| `onMove` (required) | `(key: string, at: number, final: boolean) => void` |  | A stop moved to `at` (0–1): while it is dragged (`final` false; the bar shows it where the pointer is even before the kit answers), once let go of (`final` true), and by the keys (Left and Right a hundredth, Shift a tenth, Home and End to the ends; `final` true). |
| `onAdd` | `(at: number) => unknown` |  | A click on the bar where there is no stop: the kit adds one at `at` (and usually chooses it). With `trackAdds`, return the new stop's key: the press goes on dragging it. |
| `trackAdds` | `boolean` | `false` | A press on the strip under the bar, where there is no stop, adds a stop there (`onAdd`) and the same press drags it on (a design tool's gradient bar), the stop taking the focus. Off by default. |
| `barTitle` | `string` |  | The bar's tooltip (`title`): how to use it ("Click to add a stop"). |
| `data` | `Readonly<Record<string, string \| number \| boolean \| undefined>>` |  | `data-*` attributes on the root, named without the prefix: `{ path: 'fill' }` is `data-path="fill"`. |
| `uiId` | `string` |  | `data-kit-ui-id` on the root. |
| `removeOff` | `'below' \| 'away'` | `'below'` | How a stop is dragged off to remove it (with `onRemove`): `below` (the default) more than `removeDistance` under the bar, or `away` that far above or below it. |
| `removeDistance` | `number` | `OFF_BAR` | How far off the bar (CSS pixels) a dragged stop is taken off it; 24 by default. |
| `midpointRange` | `readonly [number, number]` |  | The fractions of its span a midpoint is kept between, `[min, max]`: `[0.05, 0.95]` by default (`[0.13, 0.87]` for an engine that clamps there). |
| `onRemove` | `(key: string) => void` |  | Delete or Backspace on a stop, or a stop dragged off the bar (more than 24 px below it) and let go of: the kit removes it. Not while only `minStops` remain. |
| `onMidpoint` | `(index: number, fraction: number, final: boolean) => void` |  | A midpoint moved, as a stop does (`fraction` kept within 0.05–0.95 of its span). |
| `onActivate` | `(key: string, event: ReactMouseEvent \| ReactKeyboardEvent) => void` |  | A double-click on a stop, or Enter on it: open its colour picker. |
| `onCancel` | `() => void` |  | Escape during a drag: the kit puts the stop (or midpoint) back; no final value is sent. Without it Escape ends the drag where it began (`final` true at the start). |
| `minStops` | `number` | `2` | The fewest stops there may be: a stop is not removed below it (2 by default). |
| `labels` | `{ bar?: string; stop?: (stop: GradientStop, index: number) => string; midpoint?: (index: number) => string }` |  | The names of the bar, a stop and a midpoint; Tessera's strings by default (`Stop 2`, `Midpoint 1`). |
| `disabled` | `boolean` |  |  |
| `className` | `string` |  |  |
| `testId` | `string` |  | On the bar's group; its parts are `${testId}-bar`, `-stop-${key}` and `-midpoint-${index}`. |

## See also

- [SwatchButton and ColorGrid](color-swatches.md): A button that is a colour sample and opens something to change it, and a grid of swatches to pick from, the chosen one marked.
- [ColorMenu](color-menu.md): A colour menu as office editors draw it: Automatic or No Fill, theme and standard colours, recent colours, a hex field with Apply, and More Colors.
- [ColorPicker](color-picker.md): Saturation and brightness square, hue strip, hex and RGB fields.
- [ColorWheel](color-wheel.md): A grading wheel with a lightness slider, as colour correction panels use.
- [GradientSlider](gradient-slider.md): A slider drawn over its own gradient: temperature, tint, hue.
- [CurveEditor](curve-editor.md): Tone curves: drag points, double-click to add, with a histogram under them.
- [Histogram](histogram.md): A smoothed histogram of an image’s tones.

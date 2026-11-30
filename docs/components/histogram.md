# Histogram

A smoothed histogram of an image’s tones.

Category: Color · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/histogram/)

```ts
import { Histogram } from '@kition/tessera/ui'
```

## Example: Luminance

```tsx
import { Histogram } from '@kition/tessera/ui'

const bins = Array.from({ length: 256 }, (_, i) => Math.exp(-((i - 110) ** 2) / 1800) * 900 + Math.exp(-((i - 200) ** 2) / 600) * 500 + 40)

export default function Demo() {
  return (
    <div style={{ width: 300 }}>
      <Histogram bins={bins} />
    </div>
  )
}
```

## Histogram props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `bins` (required) | `ArrayLike<number>` |  | Bin counts (256 for an 8-bit channel), left (shadows) to right (highlights). |
| `color` | `string` |  | A CSS color for the bars; the element's own (inherited) color by default. |
| `height` | `number` | `100` |  |
| `smooth` | `boolean` | `false` | Draws the bins through a five-bin display kernel (`smoothHistogram`), for a histogram over a levels-stretched image such as a raw development dialog's. |
| `scale` | `'interior' \| 'rank'` | `'interior'` | What the bars are scaled to: `interior`, the interior bins' maximum (the default, see `scaleFor`), or `rank`, for a Histogram panel or a tone editor: the 251st-smallest of 256 bins, so a handful of spikes (pure white, pure black) are clipped instead of flattening the rest. Either with 10% headroom. |
| `testId` | `string` | `'histogram'` |  |

## See also

- [SwatchButton and ColorGrid](color-swatches.md): A button that is a colour sample and opens something to change it, and a grid of swatches to pick from, the chosen one marked.
- [ColorMenu](color-menu.md): A colour menu as office editors draw it: Automatic or No Fill, theme and standard colours, recent colours, a hex field with Apply, and More Colors.
- [ColorPicker](color-picker.md): Saturation and brightness square, hue strip, hex and RGB fields.
- [ColorWheel](color-wheel.md): A grading wheel with a lightness slider, as colour correction panels use.
- [GradientStops](gradient-stops.md): A gradient’s stop bar: the gradient drawn as a bar, its colour stops as markers under it and the midpoints between them over it; the kit holds the stops.
- [GradientSlider](gradient-slider.md): A slider drawn over its own gradient: temperature, tint, hue.
- [CurveEditor](curve-editor.md): Tone curves: drag points, double-click to add, with a histogram under them.

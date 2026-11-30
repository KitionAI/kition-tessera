# ColorMenu

A colour menu as office editors draw it: Automatic or No Fill, theme and standard colours, recent colours, a hex field with Apply, and More Colors.

Category: Color · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/color-menu/)

```ts
import { ColorMenu } from '@kition/tessera/ui'
```

## When to use

- The arrow of a ribbon split button that applies a colour (Font Color, Fill Color, Highlight).
- A colour well in a dialog, inside a Popover.

## When not to

- Editing a colour continuously beside the work: use ColorPicker.
- A few fixed swatches: use ColorGrid.

## Example: Font Color and Fill Color

In a MenuButton that a RibbonSplitArrow opens. A swatch, Apply or the none row picks and closes the menu; a bad hex (`#RGB` and `#RRGGBB` read) marks the field and keeps the menu open; More Colors shows a ColorPicker in the menu’s place (or calls the kit’s own when `more` is a function). The kit keeps the recent colours.

```tsx
import { useState } from 'react'
import { ColorMenu, MenuButton, RibbonButton, RibbonGroup, RibbonSplit, RibbonSplitArrow } from '@kition/tessera/ui'
import { BaselineIcon, BanIcon, PaintBucketIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [font, setFont] = useState<string | null>('#C00000')
  const [fill, setFill] = useState<string | null>(null)
  const [recent, setRecent] = useState<string[]>([])
  const remember = (color: string) => setRecent((list) => [color, ...list.filter((other) => other !== color)].slice(0, 10))
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Font">
        <RibbonSplit>
          <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch={font ?? '#000000'} onClick={() => undefined} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} />}>
            <ColorMenu
              value={font}
              none={{ label: 'Automatic', onPick: () => setFont(null) }}
              recent={recent}
              onPick={(color) => {
                setFont(color)
                remember(color)
              }}
              testId="font-color"
            />
          </MenuButton>
        </RibbonSplit>
        <RibbonSplit>
          <RibbonButton icon={PaintBucketIcon} label="Fill Color" size="icon" swatch={fill ?? 'transparent'} onClick={() => undefined} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Fill Color: more colours" open={open} onClick={toggle} />}>
            <ColorMenu value={fill} none={{ label: 'No Fill', icon: BanIcon, onPick: () => setFill(null) }} recent={recent} onPick={(color) => { setFill(color); remember(color) }} />
          </MenuButton>
        </RibbonSplit>
      </RibbonGroup>
    </div>
  )
}
```

## Example: Theme references, one grid, the system colour well

Swatches from `themeSwatches` pick a theme reference (`accent1`, or a tint `{ scheme, lumMod, lumOff }`), so a fill follows a change of theme; `selected` marks the one chosen. `hexApply="valid"` disables Apply until the field holds a colour (with `markBadHex`, the field is also marked while it holds no colour); `onBadHex` lets the kit say what is wrong in its own words. `oneGrid` draws theme and standard colours as one grid, `more="native"` the system’s colour well beside the hex field, and `testIds` renames a part.

```tsx
import { useState } from 'react'
import { ColorMenu, MenuButton, RibbonButton, RibbonGroup, RibbonSplit, RibbonSplitArrow, STANDARD_COLORS, shadeColor, themeSwatches, type ThemeColorRef } from '@kition/tessera/ui'
import { BaselineIcon, BanIcon, PaintBucketIcon } from '@kition/tessera/icons/react'

// The document's theme: its colours by name, as the document has them now.
const THEME: Record<string, string> = {
  tx1: '#000000',
  bg1: '#FFFFFF',
  tx2: '#44546A',
  bg2: '#E7E6E6',
  accent1: '#4472C4',
  accent2: '#ED7D31',
  accent3: '#A5A5A5',
  accent4: '#FFC000',
  accent5: '#5B9BD5',
  accent6: '#70AD47',
}
const NAMES: Record<string, string> = { tx1: 'Text 1', bg1: 'Background 1', tx2: 'Text 2', bg2: 'Background 2' }
const nameOf = (scheme: string) => NAMES[scheme] ?? `Accent ${scheme.slice(6)}`

/** The colour a reference shows in the theme. */
function shown(color: ThemeColorRef): string {
  if (typeof color === 'string') return THEME[color] ?? color
  return shadeColor(THEME[color.scheme], color.lumMod, color.lumOff)
}

const same = (a: ThemeColorRef | null, b: ThemeColorRef) => JSON.stringify(a) === JSON.stringify(b)

export default function Demo() {
  // A shape's fill keeps a theme reference, so it follows a change of theme.
  const [fill, setFill] = useState<ThemeColorRef | null>({ scheme: 'accent1', lumMod: 60000, lumOff: 40000 })
  const [font, setFont] = useState('#C00000')
  const [message, setMessage] = useState('')
  const swatches = themeSwatches(
    Object.entries(THEME).map(([scheme, color]) => ({ scheme, color, label: nameOf(scheme) })),
    { testId: (key) => `fill-${key}` },
  )
  return (
    <div className="demo-stack">
      <div className="demo-ribbon">
        <RibbonGroup label="Shape">
          <RibbonSplit>
            <RibbonButton icon={PaintBucketIcon} label="Fill" size="icon" swatch={fill ? shown(fill) : 'transparent'} onClick={() => undefined} />
            <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Fill: more colours" open={open} onClick={toggle} />}>
              {/* Theme swatches pick a reference; Apply stays disabled until the field holds a colour. */}
              <ColorMenu<ThemeColorRef>
                theme={swatches}
                selected={(swatch) => swatch.value !== undefined && same(fill, swatch.value)}
                value={fill === null ? null : undefined}
                none={{ label: 'No Fill', icon: BanIcon, onPick: () => setFill(null) }}
                hexApply="valid"
                labels={{ hexPlaceholder: '#RRGGBB' }}
                onPick={(color) => setFill(color)}
                testId="fill"
              />
            </MenuButton>
          </RibbonSplit>
          <RibbonSplit>
            <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch={font} onClick={() => undefined} />
            <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} />}>
              {/* One grid, the system's colour well, and the kit's own message for a bad hex. */}
              <ColorMenu
                value={font}
                standard={STANDARD_COLORS}
                oneGrid
                more="native"
                onBadHex={(text) => setMessage(`“${text}” is not a colour: type #RGB or #RRGGBB.`)}
                onPick={(color) => {
                  setFont(color)
                  setMessage('')
                }}
                testId="font-color"
                testIds={{ 'hex-apply': 'font-color-hex-ok' }}
              />
            </MenuButton>
          </RibbonSplit>
        </RibbonGroup>
      </div>
      {message ? <span role="alert">{message}</span> : null}
    </div>
  )
}
```

## ColorMenu props

A colour menu's content, for a `MenuButton` (the arrow of a `RibbonSplit` whose main button
applies the last colour) or a `Popover`: a row that sets no colour, the theme and standard
grids (the chosen colour marked), recent colours, a hex field with Apply, and More Colors. A
swatch, Apply or the none row picks and closes the menu; a bad hex marks the field and keeps the
menu open; More Colors shows a `ColorPicker` in the menu's place until Apply or Back. Swatches
may pick a value other than the colour they show (`ColorSwatch.value`: a theme colour by name).

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The colour chosen now: its swatch is marked (a hex compares without case, as does a swatch's string `value`, such as `'accent2'`). `null` when none is (Automatic, No Fill). |
| `selected` | `(swatch: ColorSwatch<V>) => boolean` |  | Says of each swatch whether it is the chosen one, in place of `value` (a tint picked as an object). |
| `onPick` (required) | `(color: string \| V) => void` |  | A colour chosen: a swatch's `value` when it has one (a theme colour's name, a tint), else its colour as given; a typed or picked colour as `#RRGGBB` in capitals. |
| `none` | `{ label: string; onPick: () => void; icon?: IconComponent; testId?: string }` |  | The row at the top that sets no colour: its label ("Automatic", "No Fill"), what choosing it does, an icon, a test id. |
| `theme` | `readonly (string \| ColorSwatch<V>)[] \| null` | `PALETTE_COLORS` | The theme colours, in rows of ten (`PALETTE_COLORS` by default; `themeSwatches` for a theme's own); `null` draws none. |
| `standard` | `readonly (string \| ColorSwatch<V>)[] \| null` | `STANDARD_COLORS` | The standard colours, one row (`STANDARD_COLORS` by default); `null` draws none. |
| `oneGrid` | `boolean` |  | Theme and standard colours in one grid, without their headings (`${testId}-colors`), as a spreadsheet's colour menus draw them. |
| `recent` | `readonly (string \| ColorSwatch<V>)[]` | `[]` | Colours chosen lately, latest first (the kit remembers them); shown when there are any. |
| `hex` | `boolean` | `true` | A field to type a hex colour into (`#RGB` or `#RRGGBB`, the `#` optional), with Apply; on by default. |
| `hexApply` | `'always' \| 'valid'` | `'always'` | What a text that is no colour does: `'always'` (the default) lets Apply and Enter try it, and marks the field (`aria-invalid`) with the menu kept open; `'valid'` disables Apply until the field holds a colour, Enter then does nothing, and nothing is marked. |
| `markBadHex` | `boolean` |  | The field is marked (`aria-invalid`) while it holds text that is no colour, as it is typed: with `hexApply="valid"` as Apply stays disabled; with `"always"` before Apply too (which still calls `onBadHex`, for the kit's own message). Off by default. |
| `onBadHex` | `(text: string) => void` |  | Apply or Enter on a text that is no colour (with `hexApply="always"`): the kit shows its own message. |
| `more` | `boolean \| (() => void) \| 'native' \| ReactElement` | `true` | More Colors: `true` (the default) opens a `ColorPicker` in the menu, with Apply and Back; a function is called instead (the kit opens its own dialog, and the menu closes); `'native'` draws the system's colour well (`input type="color"`, `${testId}-picker`) under a More Colors heading, beside the hex field, which it fills (without the hex field, a colour chosen in it picks); an element is drawn in the entry's place (the kit's own row); `false` draws no entry. |
| `labels` | `ColorMenuLabels` | `{}` |  |
| `testId` | `string` |  | Its test id; its parts are `${testId}-none`, `-theme`, `-standard`, `-colors` (one grid), `-recent` (the grids), `-hex`, `-hex-apply`, `-more`, `-picker`, `-picker-apply` and `-picker-back`. |
| `testIds` | `Partial<Record<ColorMenuPart, string>>` | `{}` | Test ids of single parts in place of `${testId}-<part>` (a kit's own: `{ 'hex-apply': 'sheet-fill-hex-ok' }`). |

## See also

- [SwatchButton and ColorGrid](color-swatches.md): A button that is a colour sample and opens something to change it, and a grid of swatches to pick from, the chosen one marked.
- [ColorPicker](color-picker.md): Saturation and brightness square, hue strip, hex and RGB fields.
- [ColorWheel](color-wheel.md): A grading wheel with a lightness slider, as colour correction panels use.
- [GradientStops](gradient-stops.md): A gradient’s stop bar: the gradient drawn as a bar, its colour stops as markers under it and the midpoints between them over it; the kit holds the stops.
- [GradientSlider](gradient-slider.md): A slider drawn over its own gradient: temperature, tint, hue.
- [CurveEditor](curve-editor.md): Tone curves: drag points, double-click to add, with a histogram under them.
- [Histogram](histogram.md): A smoothed histogram of an image’s tones.

# StatusBar

The bottom bar: document facts on the left, zoom on the right.

Category: Editor chrome · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/status-bar/)

Implements `KitCommon 1.0`: CM-S2 (ZoomControl with `menu`, at the right end of the status bar), CM-S3.

```ts
import { StatusBar, StatusSpacer, ZoomControl } from '@kition/tessera/ui'
```

## Example: Zoom

```tsx
import { useState } from 'react'
import { StatusBar, StatusSpacer, ZoomControl } from '@kition/tessera/ui'

export default function Demo() {
  const [zoom, setZoom] = useState(1)
  return (
    <div className="demo-frame">
      <StatusBar>
        <span>Slide 3 of 12</span>
        <StatusSpacer />
        <ZoomControl zoom={zoom} onZoom={setZoom} onFit={() => setZoom(1)} labels={{ out: 'Zoom out', in: 'Zoom in', fit: 'Fit' }} />
      </StatusBar>
    </div>
  )
}
```

## Example: The percentage as a field with its menu

`menu` makes the percentage a field: a typed value and Enter zooms to it (`150`, `150%`), Escape puts it back; its arrow opens Fit (with `onFit`), Fit Width (with `onFitWidth`), Actual Size (`onActualSize`, else 100%) and `presets`. The keys Mod+0, Mod+1, Mod+= and Mod+- are the editor frame’s. `min` and `max` (10% and 400% by default) bound zoom in, zoom out, the slider and a typed zoom, and the presets listed; `step` is how zoom in and zoom out go (`ratio` ×1.25, `tens`, or a function). A press on the percentage selects it, and the selection stays through that press’s mouseup (where WebKit would put the caret); a second click places the caret. After Enter in the percentage the field lets the keyboard go and `returnFocus` gives it back to the canvas. `testIds` names single parts (`out`, `in`, `slider`, `value`, `menu`). `sliderMin` and `sliderMax` give the slider ends of its own (10% to 400% on the slider while 1% to 6400% may be typed); `sliderWidth` its width.

```tsx
import { useState } from 'react'
import { StatusBar, StatusSpacer, ZoomControl } from '@kition/tessera/ui'

// The zoom of every kit's status bar: zoom out, the slider, zoom in, and the percentage, a field with a menu.
export default function Demo() {
  const [zoom, setZoom] = useState(1)
  return (
    <StatusBar>
      <span>Page 1 of 12</span>
      <StatusSpacer />
      <ZoomControl
        zoom={zoom}
        onZoom={setZoom}
        onFit={() => setZoom(0.8)}
        onFitWidth={() => setZoom(1.1)}
        labels={{ out: 'Zoom Out', in: 'Zoom In', fit: 'Fit' }}
        parts={['out', 'slider', 'in', 'value']}
        menu
      />
    </StatusBar>
  )
}
```

## Example: Zoom in steps of 10%, a menu on the percentage

`step="tens"` goes to the next multiple of 10%; without `onFit` there is no Fit; `renderValue` draws the percentage (here a menu of presets); `testId` names each part. Zoom out and zoom in draw Tessera’s Minus and Plus icons (`icons` gives others).

```tsx
import { useState } from 'react'
import { Button, MenuButton, MenuItem, StatusBar, StatusSpacer, ZoomControl } from '@kition/tessera/ui'

export default function Demo() {
  const [zoom, setZoom] = useState(1.29)
  return (
    <div className="demo-frame">
      <StatusBar>
        <span>Sheet1</span>
        <StatusSpacer />
        <ZoomControl
          zoom={zoom}
          onZoom={setZoom}
          step="tens"
          labels={{ out: 'Zoom out', in: 'Zoom in', slider: 'Zoom' }}
          testId="sheet-zoom"
          renderValue={(text) => (
            <MenuButton
              align="end"
              placement="auto"
              trigger={({ open, toggle }) => (
                <Button variant="ghost" size="2xs" aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid="kit-zoom">
                  {text}
                </Button>
              )}
            >
              {[50, 100, 150, 200].map((percent) => (
                <MenuItem key={percent} label={`${percent}%`} checked={Math.round(zoom * 100) === percent} onSelect={() => setZoom(percent / 100)} />
              ))}
            </MenuButton>
          )}
        />
      </StatusBar>
    </div>
  )
}
```

## Example: An office status bar’s zoom row

`parts` says which parts show and in which order, with the kit’s own between them: here 1:1, Fit Page (`fitIcon` draws it as an icon), Fit Width, a percent field with its menu (`renderValue`), −, the slider (`sliderWidth`) and +.

```tsx
import { useState } from 'react'
import { IconButton, MenuButton, MenuItem, MenuSeparator, StatusBar, StatusSpacer, TextInput, ZoomControl } from '@kition/tessera/ui'
import { ChevronDownIcon, ExpandIcon, MaximizeIcon, ScanIcon } from '@kition/tessera/icons/react'

const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 4]

export default function Demo() {
  const [zoom, setZoom] = useState(1)
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <StatusBar>
      <span>Page 1 of 12</span>
      <StatusSpacer />
      <ZoomControl
        zoom={zoom}
        onZoom={(next) => setZoom(Math.min(8, Math.max(0.1, next)))}
        onFit={() => setZoom(0.8)}
        fitIcon={MaximizeIcon}
        min={0.1}
        max={8}
        labels={{ out: 'Zoom out', in: 'Zoom in', fit: 'Fit page', slider: 'Zoom' }}
        sliderWidth={120}
        parts={[
          <IconButton key="actual" icon={ScanIcon} label="Actual size" size="2xs" onClick={() => setZoom(1)} />,
          'fit',
          <IconButton key="width" icon={ExpandIcon} label="Fit width" size="2xs" onClick={() => setZoom(1.3)} />,
          'value',
          'out',
          'slider',
          'in',
        ]}
        renderValue={(text) => (
          <span className="demo-row" style={{ gap: 0 }}>
            <TextInput
              aria-label="Zoom"
              size="2xs"
              width={56}
              value={typed ?? text}
              onChange={(event) => setTyped(event.target.value)}
              onBlur={() => setTyped(null)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                const percent = Number.parseFloat(typed ?? '')
                if (Number.isFinite(percent)) setZoom(percent / 100)
                setTyped(null)
              }}
            />
            <MenuButton portal label="Zoom" trigger={({ toggle }) => <IconButton icon={ChevronDownIcon} label="Zoom presets" size="2xs" onClick={toggle} />}>
              <MenuItem label="Fit page" onSelect={() => setZoom(0.8)} />
              <MenuItem label="Actual size" onSelect={() => setZoom(1)} />
              <MenuSeparator />
              {STEPS.map((step) => (
                <MenuItem key={step} label={`${step * 100}%`} checked={zoom === step} onSelect={() => setZoom(step)} />
              ))}
            </MenuButton>
          </span>
        )}
        testId="zoom"
      />
    </StatusBar>
  )
}
```

## StatusBar props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  |  |
| `onClick` | `(event: ReactMouseEvent<HTMLElement>) => void` |  |  |

## StatusSpacer props

## ZoomControl props

Zoom out and zoom in (icon buttons, named by `labels`), a slider from `min` to `max` between them
(logarithmic, so 100% sits where people expect it), the percentage, and Fit.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `zoom` (required) | `number` |  | The zoom now: 1 is 100%. |
| `onZoom` (required) | `(zoom: number) => void` |  |  |
| `onFit` | `() => void` |  | Fits the document in the view. Without it there is no Fit button (a sheet has no page to fit). |
| `min` | `number` | `0.1` |  |
| `max` | `number` | `4` |  |
| `labels` (required) | `{ out: string; in: string; fit?: string; slider?: string; percent?: string; fitWidth?: string; actualSize?: string }` |  | `out` and `in` name the zoom out and zoom in buttons; `fit` the Fit button (and the menu's Fit); `slider` the slider (by default `fit`'s text). With `menu`: `percent` names the field, `fitWidth` and `actualSize` the menu's rows (Tessera's strings by default). |
| `step` | `ZoomStep` | `'ratio'` | How zoom out and zoom in step; `ratio` (×1.25) by default. |
| `icons` | `{ out: IconComponent; in: IconComponent }` |  | The icons of the zoom out and zoom in buttons; Tessera's `MinusIcon` and `PlusIcon` by default. |
| `renderValue` | `(text: string, zoom: number) => ReactNode` |  | Draws the percentage: given its text (`125%`), return what shows in its place, such as a `MenuButton` whose trigger is a ghost `Button` with the text, or a field to type a zoom into. By default it is text (`kui-zoom-value`, test id `kit-zoom`). |
| `onSlideEnd` | `() => void` |  | Called when the slider is let go (a pointer up, a key up): to give the keyboard back to the canvas. |
| `testId` | `string` |  | The test id of the row; its parts are `${testId}-out`, `-slider`, `-in` and `-fit`. |
| `parts` | `readonly (ZoomPart \| ReactElement)[]` | `ZOOM_PARTS` | Which parts show, in which order, with the kit's own between them (an office status bar's: layout switches, 1:1, Fit Page, Fit Width, the percent field and its menu, −, the slider, +, Full Screen). A name is a part of its own (`fit` only with `onFit`); anything else is drawn as it is. `['out', 'slider', 'in', 'value', 'fit']` by default. |
| `sliderWidth` | `number \| string` |  | The slider's width (px or any CSS width). |
| `sliderMin` | `number` |  | The slider's own ends, when it spans less than `min` to `max` (10% to 400% on the slider, 1% to 6400% typed); `min` and `max` by default. Zoom in, zoom out and a typed zoom keep to `min` and `max`. |
| `sliderMax` | `number` |  |  |
| `fitIcon` | `IconComponent` |  | Fit as an icon button (named by `labels.fit`) rather than a text button. |
| `shortcuts` | `{ out?: string; in?: string; fit?: string }` |  | The keys of zoom out, zoom in and Fit, shown in their tooltips after the name (`Zoom Out (Ctrl+-)`); the accessible names stay `labels`. The kit gives them in its platform's form. |
| `iconSize` | `number` | `16` | The buttons' icon size, px; 16 by default (a 14 px status bar row takes 14 or 12). |
| `className` | `string` |  | Class names on the row (`div.kui-zoom`). |
| `menu` | `boolean` | `false` | The percentage is a field with a menu (KitCommon CM-S2): a value typed and Enter zooms to it (`150`, `150%`, kept within `min` and `max`), Escape puts the zoom back; its arrow opens a menu of Fit (with `onFit`), Fit Width (with `onFitWidth`), Actual Size and `presets`. Off: the percentage is text (or `renderValue`'s). `renderValue` wins over it. |
| `presets` | `readonly number[]` | `ZOOM_PRESETS` | The menu's zooms (1 is 100%); 25%, 50%, 75%, 100%, 150%, 200%, 400% within `min` and `max` by default. |
| `onFitWidth` | `() => void` |  | Fit Width in the menu (a document with pages). |
| `onActualSize` | `() => void` |  | Actual Size in the menu; `onZoom(1)` by default. |
| `returnFocus` | `() => void` |  | With `menu`: after Enter in the percentage the field lets the keyboard go (it blurs), and this gives it back where it belongs (the canvas). |
| `testIds` | `{ out?: string; in?: string; slider?: string; value?: string; menu?: string }` |  | Test ids of single parts, over the defaults (`${testId}-out`, `-in`, `-slider`; `kit-zoom` for the percentage; `${testId}-menu` for its arrow, `kit-zoom-menu` without `testId`). |

## See also

- [Scrollbar](scrollbar.md): A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.
- [Ribbon](ribbon.md): Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.
- [OverflowStrip](overflow-strip.md): A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.
- [FindBar](find-bar.md): Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.
- [CommentsPanel](comments-panel.md): The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.
- [CommentThread and CommentComposer](comment-thread.md): A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.
- [CommentMarker](comment-marker.md): The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.
- [ReferencePointPicker](reference-point-picker.md): Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.
- [TableSizePicker](table-size-picker.md): Pick a table size by hovering a grid.
- [Gallery](gallery.md): A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.
- [Panel parts](panel-parts.md): Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.

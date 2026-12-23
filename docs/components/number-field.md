# NumberField

A number with a label you drag to scrub, arrows to step, a box to type into (units and arithmetic through `parse`), and a unit.

Category: Forms · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/number-field/)

```ts
import { NumberField } from '@kition/tessera/ui'
```

## When to use

- Opacity, size, angle, duration, any number in a panel or a ribbon.
- A property row whose name shows already: `grip` draws a narrow grip in place of the label; `icon` draws an icon; `lead={false}` draws none.
- A property of several selected objects: `mixed` when their values differ, `value={null}` when there is none; with `onRelative` a mixed field still scrubs, steps and takes `+10`, applied to each object’s own value.
- An inspector field bound to a variable: `addon` for the button that binds it, `bound` for the chip once it is.

## When not to

- A number in a form a person fills in once: use NumberInput.
- A position in time: use TimecodeField.

## Keyboard

| Keys | What they do |
| --- | --- |
| Up, Down | Step the value by `step`; with Shift, by ten steps. |
| Enter | Commit what is typed (then `onDone`). As hot text: open the field to type into. |
| Escape | Put back the value before typing. With nothing typed the key is left to the page, so a dialog still closes. During a drag, with `onCancel`: cancel the drag. |
| Up, Down pressed again before the kit answers | Step from the last value sent, not from the old `value` (a kit whose value comes back later), also when the answer to an earlier step arrives between the presses; the wheel too. |
| Up, Down on a mixed field with `onRelative` | Move each object by a step (Shift: ten), through `onRelative`. |
| +, -, *, /, x, ×, ÷ typed first, with `relative` | Apply the rest of the entry to the value (`+10`, `*2`); on a mixed field, to each object’s own value. A leading `-` is a minus sign on a single value. |
| Ctrl/Cmd+Z with `undoTyping` | Put back what was typed in this visit; with nothing typed, the editor’s Undo. |
| Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y with `undoTyping="steps"` | Undo or redo one change typed since the box took the focus; past either end, the editor’s Undo or Redo (`onUndoFallthrough`, `onRedoFallthrough`). |
| Shift, Alt, Ctrl or Cmd while dragging | Shift scrubs ten times faster (with `fineShift`, finer), Alt finer; Ctrl or Cmd snaps to whole tens of steps. |

## Example: Scrub, type, or arrow

```tsx
import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [opacity, setOpacity] = useState(80)
  const [angle, setAngle] = useState(15)
  return (
    <div className="demo-stack">
      <NumberField label="Opacity" value={opacity} min={0} max={100} unit="%" onChange={(value) => setOpacity(value)} />
      <NumberField label="Angle" value={angle} min={-180} max={180} step={1} unit="°" onChange={(value) => setAngle(value)} />
    </div>
  )
}
```

## Example: Precision, units and arithmetic, a grip and an icon

`precision` keeps typed digits apart from the arrow `step`; `parse` with `parseNumberExpression` reads `50cm`, `1m 20cm`, `2*0.3` or `90deg`, and a number without a unit in the first unit the entry names (`2 + 2mm` is 4 mm, as in Blender). Its `{ unit }` option answers in the field’s own unit, so every length field shares one table of sizes. A bad entry shakes the field and puts the value back (`onInvalid`). `size` puts the box on the control scale; without it the box is 28px, as `xs`. `wheel` lets the wheel step the focused box.

```tsx
import { useState } from 'react'
import { NumberField, parseNumberExpression } from '@kition/tessera/ui'
import { ApertureIcon, ClockIcon, RotateCwIcon } from '@kition/tessera/icons/react'

// Every length in metres; a field in millimetres says so with `{ unit: 'mm' }`.
const LENGTHS = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 }
const ANGLES = { deg: 1, '°': 1, rad: 180 / Math.PI }

export default function Demo() {
  const [duration, setDuration] = useState(0.5)
  const [x, setX] = useState(1.5)
  const [lens, setLens] = useState(50)
  const [angle, setAngle] = useState(90)
  return (
    <div className="demo-stack">
      {/* Arrows step 0.25 s; a typed 1.37 s keeps its hundredths. */}
      <NumberField label="Duration" icon={ClockIcon} value={duration} min={0} max={60} step={0.25} precision={2} unit="s" size="2xs" selectOnFocus onChange={setDuration} />
      {/* Type 50cm, 1m 20cm, 2*0.3 or 2 + 2mm (4 mm); a bad entry shakes and goes back. */}
      <NumberField label="Location X" grip value={x} min={-1000} max={1000} step={0.1} precision={4} unit="m" parse={(text) => parseNumberExpression(text, LENGTHS, { unit: 'm' })} fineShift onChange={(value) => setX(value)} />
      {/* In millimetres: 35 is 35 mm, 5cm is 50 mm. */}
      <NumberField label="Focal Length" icon={ApertureIcon} value={lens} min={1} max={5000} step={1} precision={2} unit="mm" parse={(text) => parseNumberExpression(text, LENGTHS, { unit: 'mm' })} onChange={(value) => setLens(value)} />
      <NumberField label="Rotation" icon={RotateCwIcon} value={angle} min={-360} max={360} step={1} precision={2} unit="°" parse={(text) => parseNumberExpression(text, ANGLES, { unit: '°' })} wheel onChange={(value) => setAngle(value)} />
    </div>
  )
}
```

## Example: Blank, mixed, unbounded, and a drag as one step

`value={null}` leaves the box blank with its `placeholder`; `mixed` shows “Mixed” for a selection whose values differ (no `aria-valuenow`, and no React warning about NaN); the arrows, the wheel and the label do nothing until a value is typed. Without `min` and `max` nothing is clamped. A drag sends previews (`final: false`) and always ends with exactly one final value, also when the kit already shows the previewed value and when the drag ends where it began; a click on the label sends nothing, and only the primary button scrubs.

```tsx
import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  // Two shapes are selected: their widths differ, so the field is mixed.
  const [widths, setWidths] = useState([120, 80])
  const [delay, setDelay] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const [opacity, setOpacity] = useState(100)
  const [preview, setPreview] = useState<number | null>(null)
  const [steps, setSteps] = useState(0)
  const mixed = widths[0] !== widths[1]
  return (
    <div className="demo-stack">
      {/* Type a width to give both shapes the same one. */}
      <NumberField label="W" value={mixed ? null : widths[0]} mixed={mixed} min={1} max={10000} unit="px" onChange={(value) => setWidths([value, value])} />
      {/* No transition yet: blank, with its placeholder. */}
      <NumberField label="Delay" value={delay} placeholder="None" min={0} max={60} step={0.1} unit="s" onChange={(value) => setDelay(value)} />
      {/* No bounds: any number. */}
      <NumberField label="Offset" value={offset} onChange={(value) => setOffset(value)} />
      {/* The kit shows each value of a drag at once; the drag still ends with one final value, one step. */}
      <NumberField
        label="Opacity"
        value={preview ?? opacity}
        min={0}
        max={100}
        unit="%"
        onChange={(value, final) => {
          if (!final) {
            setPreview(value)
            return
          }
          setPreview(null)
          setOpacity(value)
          setSteps((count) => count + 1)
        }}
      />
      <span>Steps: {steps}</span>
    </div>
  )
}
```

## Example: Read by the kit’s engine, valid while typing

A kit refuses a typed value by answering `false` from `onChange` (or a promise that settles with `value` unchanged): the box shows `value` again. `onEmpty` lets a cleared box mean Automatic (leading, a gap) instead of a bad entry. `parse` may answer a promise (an engine reading expressions, feet and inches, the drawing’s units): the box keeps the typed text (`aria-busy`) until it answers, then commits or puts the value back; the newest entry wins. `onEntry` reports the text and what it reads as while it is typed, and once more when typing ends, so a dialog can disable OK; `markInvalid` marks the box while the text does not read. `format` may write the engine’s own display text; an entry left as it is changes nothing.

```tsx
import { useState } from 'react'
import { Button, NumberField } from '@kition/tessera/ui'

/** Stands in for a CAD engine: reads feet and inches (5'-6"), or inches, a moment later. */
function readLength(text: string): Promise<number | null> {
  const feet = /^\s*(\d+)'\s*-?\s*(\d+(?:\.\d+)?)?"?\s*$/.exec(text)
  const inches = /^\s*(\d+(?:\.\d+)?)"?\s*$/.exec(text)
  const value = feet ? Number(feet[1]) * 12 + Number(feet[2] ?? 0) : inches ? Number(inches[1]) : null
  return new Promise((resolve) => setTimeout(() => resolve(value), 80))
}

const display = (inches: number) => `${Math.floor(inches / 12)}'-${Math.round((inches % 12) * 100) / 100}"`

export default function Demo() {
  const [length, setLength] = useState(66)
  const [valid, setValid] = useState(true)
  return (
    <div className="demo-row">
      <NumberField
        label="Length"
        value={length}
        min={0}
        step={1}
        precision={2}
        parse={readLength}
        format={display}
        markInvalid
        onEntry={(entry) => setValid(entry.value !== null)}
        onChange={(value) => setLength(value)}
        width={160}
      />
      <Button variant="primary" size="xs" disabled={!valid}>
        OK
      </Button>
    </div>
  )
}
```

## Example: An inspector: mixed fields that act, relative entries, no lead, CSS widths

With `onRelative` a mixed field acts: a scrub reports its offset from where it began (shown signed in the box, `final: false` previews, then one final, Escape through `onCancel`), an arrow or the wheel one step, a typed `+10`, `-5`, `*2`, `x2`, `÷2` its operation; the kit applies `edit.apply` to each object’s own value (a scrub’s to the value each had when it began). `relative` reads those entries on a single value too (50 and `+5` commit 55; `-5` stays minus five); `parseNumberExpression` reads `×`, `÷`, `10x2`, and `50%` of `base`. `pixelsPerStep={1}` scrubs a step a pixel, and `scrubLock` keeps the scrub going past the screen’s edge (Pointer Lock). `lead={false}` draws the box alone; `tooltip="none"` writes no native title and `leadData` puts the kit’s tooltip on the lead. `width` takes any CSS width. After a commit the box shows what it sent until `value` changes, and at most a second: then `value` wins, so a kit that refuses or clamps by leaving `value` as it was needs no answer.

```tsx
import { useRef, useState } from 'react'
import { NumberField, parseNumberExpression, type NumberFieldRelative } from '@kition/tessera/ui'
import { AngleIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  // Three selected layers at different x: the field is mixed, and still acts on each one.
  const [xs, setXs] = useState([12, 40, 96])
  const [angle, setAngle] = useState(0)
  const [columns, setColumns] = useState(3)
  // Each layer's value when a scrub began: its delta applies to it, not to the moved value.
  const start = useRef<number[] | null>(null)
  const same = xs.every((x) => x === xs[0])
  const relative = (edit: NumberFieldRelative, final: boolean) => {
    const from = edit.source === 'scrub' ? (start.current ??= xs) : xs
    setXs(from.map((x) => edit.apply(x)))
    if (final || edit.source !== 'scrub') start.current = null
  }
  return (
    <div className="demo-stack">
      {/* Drag X, press Up or Down, or type +10, -5, *2 or x2: each layer moves from its own x. */}
      <NumberField
        label="X"
        name="X position"
        value={same ? xs[0] : null}
        mixed={!same}
        pixelsPerStep={1}
        scrubLock
        parse={(text) => parseNumberExpression(text, {}, { unit: 'px', base: same ? xs[0] : undefined })}
        onChange={(value) => setXs(xs.map(() => value))}
        onRelative={relative}
        onCancel={() => {
          if (start.current) setXs(start.current)
          start.current = null
        }}
        width="var(--demo-column, 120px)"
        size="2xs"
      />
      <span>Layers: {xs.join(', ')}</span>
      {/* An icon lead with the kit's own tooltip (data-tip), no native title. */}
      <NumberField label="Rotation" icon={AngleIcon} tooltip="none" leadData={{ tip: 'Rotation' }} value={angle} unit="°" relative pixelsPerStep={1} onChange={(value) => setAngle(value)} width="50%" size="2xs" />
      {/* No lead at all: the box alone, named by its label. */}
      <NumberField label="Columns" lead={false} value={columns} min={1} relative onChange={(value) => setColumns(value)} width={64} size="2xs" />
    </div>
  )
}
```

## Example: A variable button, a bound chip, two numbers at once

`addon` puts kit content (a variable button, out of the Tab order) at the field’s end, shown on hover or focus, its room kept. `bound` replaces the box with a chip naming the variable (`${testId}-bound`, a click picks another) and a detach button on hover (`${testId}-detach`); the label no longer scrubs. `onPair` takes `8, 24` or `8 24` typed into one field as two numbers, each kept within the bounds; `10,5` stays a decimal.

```tsx
import { useState } from 'react'
import { IconButton, NumberField, parseNumberExpression } from '@kition/tessera/ui'
import { PaddingHorizontalIcon, PaddingVerticalIcon, VariableIcon } from '@kition/tessera/icons/react'

const VARIABLES = { 'spacing/sm': 8, 'spacing/md': 16 }

export default function Demo() {
  const [width, setWidth] = useState(240)
  const [variable, setVariable] = useState<keyof typeof VARIABLES | null>(null)
  const [padding, setPadding] = useState({ vertical: 8, horizontal: 16 })
  const bind = () => setVariable((now) => (now === 'spacing/md' ? 'spacing/sm' : 'spacing/md'))
  return (
    <div className="demo-stack">
      {/* Hover the field: the variable button shows at its end. Bound, a chip takes the box's place. */}
      <NumberField
        label="W"
        value={variable ? VARIABLES[variable] : width}
        min={0}
        relative
        parse={(text) => parseNumberExpression(text, {}, { unit: 'px', base: width })}
        onChange={(value) => setWidth(value)}
        addon={<IconButton icon={VariableIcon} label="Apply variable" size="4xs" tabIndex={-1} onClick={bind} />}
        bound={variable ? { label: variable.split('/').pop() ?? variable, title: variable, onClick: bind, onDetach: () => setVariable(null) } : undefined}
        width={120}
        size="2xs"
        testId="demo-width"
      />
      {/* Type "8, 24" (or "8 24") into either field: both paddings at once. */}
      <div className="demo-row">
        <NumberField label="Vertical padding" icon={PaddingVerticalIcon} value={padding.vertical} min={0} onChange={(vertical) => setPadding({ ...padding, vertical })} onPair={(vertical, horizontal) => setPadding({ vertical, horizontal })} width={88} size="2xs" />
        <NumberField label="Horizontal padding" icon={PaddingHorizontalIcon} value={padding.horizontal} min={0} onChange={(horizontal) => setPadding({ ...padding, horizontal })} onPair={(vertical, horizontal) => setPadding({ vertical, horizontal })} width={88} size="2xs" />
      </div>
    </div>
  )
}
```

## Example: A number dragged by its box, a narrow field

`scrubBox` lets a drag on the box scrub as the label does; a press let go of without a drag starts typing, the text selected; while the box is being typed in, its presses select text. `fit` shows at most that many characters while the box is not typed in, dropping decimals, with the whole value in its tooltip and `data-value`.

```tsx
import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [opacity, setOpacity] = useState(80)
  const [start, setStart] = useState(1.234567)
  return (
    <div className="demo-row">
      {/* Drag the number itself; click it without dragging to type. */}
      <NumberField label="Opacity" lead={false} scrubBox pixelsPerStep={1} min={0} max={100} unit="%" value={opacity} onChange={(value) => setOpacity(value)} width={80} size="2xs" />
      {/* A narrow field: shortened while not typed in, the whole value in its tooltip. */}
      <NumberField label="Start" lead={false} scrubBox fit={4} precision={6} step={0.01} unit="s" value={start} onChange={(value) => setStart(value)} width={64} size="2xs" />
    </div>
  )
}
```

## Example: A label that does not scrub, Undo of what was typed

`leadScrub={false}`: the label is the box’s label only (`data-static`, the default pointer); a press on it moves into the box, and the arrows and the wheel still step. `undoTyping`: Ctrl/Cmd+Z in the box first puts back what was typed since the box last showed the value, and keeps the key; with nothing typed the key goes on to the editor’s Undo.

```tsx
import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [dash, setDash] = useState(4)
  const [undone, setUndone] = useState(0)
  return (
    <div
      className="demo-stack"
      // The editor's own Undo: it hears Ctrl/Cmd+Z only once the field has nothing of its own to undo.
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.defaultPrevented) setUndone((count) => count + 1)
      }}
    >
      <NumberField label="Dash" value={dash} min={0} unit="pt" leadScrub={false} undoTyping onChange={(value, final) => final && setDash(value)} width={120} />
      <span>Editor undos: {undone}</span>
    </div>
  )
}
```

## Example: Typing undone a step at a time, the input’s own test id

`undoTyping="steps"` keeps this visit’s typing as steps: Ctrl/Cmd+Z takes back one change, Ctrl/Cmd+Shift+Z or Ctrl+Y puts it back, and the browser’s own text history is never used. With nothing typed left, the box shows the value again and `onUndoFallthrough` / `onRedoFallthrough` run the editor’s Undo and Redo, the focus staying in the box. `inputTestId` puts a test id on the `<input>` itself (`testId` stays on the field), `inputProps` its `data-*`, `title` and `placeholder`. `pixelsPerStep` below 1 scrubs several steps a pixel; the arrows still move by `step`.

```tsx
import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [value, setValue] = useState(100)
  const [past, setPast] = useState<number[]>([])
  const [future, setFuture] = useState<number[]>([])
  return (
    <div className="demo-stack" style={{ maxWidth: 260 }}>
      <NumberField
        label="Opacity"
        unit="%"
        min={0}
        max={100}
        value={value}
        undoTyping="steps"
        inputTestId="opacity-input"
        inputProps={{ 'data-property': 'opacity' }}
        pixelsPerStep={0.5}
        onChange={(next, final) => {
          if (!final) return
          setPast((was) => [...was, value])
          setFuture([])
          setValue(next)
        }}
        onUndoFallthrough={() => {
          if (!past.length) return
          setFuture((was) => [value, ...was])
          setValue(past[past.length - 1])
          setPast((was) => was.slice(0, -1))
        }}
        onRedoFallthrough={() => {
          if (!future.length) return
          setPast((was) => [...was, value])
          setValue(future[0])
          setFuture((was) => was.slice(1))
        }}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>Editor history: {past.join(' → ') || 'empty'}</span>
    </div>
  )
}
```

## Example: A kit’s own keys and menu

`onKeyDown` runs before the field’s keys (here Alt+Backspace resets, and `preventDefault` keeps the key from the field), `onContextMenu` opens the kit’s menu, `onCancel` puts the value back when Escape cancels a drag. `fieldRef` and `handleRef` (`commit`, `focus`) reach the field from outside, for a Paste or a field found under the pointer.

```tsx
import { useRef, useState } from 'react'
import { ContextMenu, MenuItem, NumberField, toast, type ContextMenuPoint } from '@kition/tessera/ui'

const DEFAULT = 1

export default function Demo() {
  const [scale, setScale] = useState(DEFAULT)
  // The value a drag started from, while one is under way.
  const start = useRef<number | null>(null)
  const [menu, setMenu] = useState<ContextMenuPoint | null>(null)
  return (
    <>
      <NumberField
        label="Scale"
        value={scale}
        min={0}
        max={10}
        step={0.01}
        precision={3}
        onChange={(value, final) => {
          if (!final && start.current === null) start.current = scale
          if (final) start.current = null
          setScale(value)
        }}
        // Escape mid-drag: the kit puts back the value from before the drag.
        onCancel={() => {
          if (start.current !== null) setScale(start.current)
          start.current = null
        }}
        // Alt+Backspace resets; the field never sees the key.
        onKeyDown={(event) => {
          if (event.key === 'Backspace' && event.altKey) {
            event.preventDefault()
            setScale(DEFAULT)
          }
        }}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenu({ x: event.clientX, y: event.clientY })
        }}
      />
      <ContextMenu at={menu} onClose={() => setMenu(null)} label="Scale">
        <MenuItem label="Reset to Default" onSelect={() => setScale(DEFAULT)} />
        <MenuItem label="Insert Keyframe" shortcut="I" onSelect={() => toast('info', `Keyframe at ${scale}`)} />
      </ContextMenu>
    </>
  )
}
```

## Example: A word for the value, read-only

`valueText` shows `Auto` while the arrows and a scrub start from the number in use; `onTextEntry` takes a typed word the kit knows. `readOnly` takes the focus and changes nothing.

```tsx
import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  // Auto: the line height the font gives (16.8 here); a number once the person sets one.
  const [height, setHeight] = useState<{ value: number; auto: boolean }>({ value: 16.8, auto: true })
  return (
    <div className="demo-stack" style={{ width: 200 }}>
      <NumberField
        label="Line height"
        value={height.value}
        valueText={height.auto ? 'Auto' : undefined}
        precision={1}
        onChange={(value, final) => final && setHeight({ value, auto: false })}
        onTextEntry={(text) => {
          if (text.trim().toLowerCase() !== 'auto') return false
          setHeight((was) => ({ ...was, auto: true }))
          return true
        }}
      />
      <NumberField label="Width" value={240} readOnly onChange={() => undefined} />
    </div>
  )
}
```

## NumberField props

A number with a label to drag (scrub), arrows to step, a box to type into, and a unit. A typed
entry is read by `parse` (units and arithmetic through `parseNumberExpression`), kept to
`precision` (or `step`'s decimals) and clamped to `min` and `max`; an entry that does not read
puts the value back and marks the field invalid for a moment.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  |  |
| `name` | `string` |  | The field's accessible name and tooltip when `label` is a symbol rather than words (Photoshop's Character panel labels its fields with glyphs: tT, A↕, VA); `label` by default. With `tooltip="none"` it is the name only, without a native `title`. |
| `value` (required) | `number \| null` |  | The value. `null` leaves the box blank (nothing to show: no transition chosen, nothing selected), with `placeholder` in it; a value that is not a finite number (`NaN`) is blank too. While blank (or `mixed`) the arrows, the wheel and the label's scrub change nothing (there is no value to start from); a typed value commits as usual. |
| `mixed` | `boolean` |  | The selection's objects have different values: the box is blank with `mixedLabel` as its placeholder (`data-mixed`), `aria-valuetext` says so and `aria-valuenow` is left out; a typed value commits to all of them. `value` is not shown while mixed. With `onRelative`, a scrub, the arrows, the wheel and relative entries act on each object's own value. |
| `placeholder` | `string` |  | What a blank box shows, greyed (`Auto`, `None`); nothing by default. |
| `onEmpty` | `() => void` |  | An entry left empty means something (Automatic leading, no gap): the box cleared and committed calls this, in place of being a bad entry. The kit sets `value` to `null` (blank, with its `placeholder`). |
| `mixedLabel` | `string` |  | What a `mixed` box shows, and its value text; Tessera's "Mixed" by default. |
| `min` | `number` |  | The smallest value; none by default (a `track` needs both `min` and `max`). |
| `max` | `number` |  | The largest value; none by default. |
| `step` | `number` |  | Step for arrows and scrubbing; without `precision`, the decimals shown and kept follow it (1 → integer). |
| `precision` | `number` |  | Digits after the point a value keeps, typed or scrubbed, apart from `step`: an arrow step of 0.1 s that keeps a typed 1.25 s takes `step={0.1}` and `precision={2}`. Given, the box shows no trailing zeros (1.5, not 1.50). |
| `unit` | `string` |  |  |
| `parse` | `(text: string) => number \| null \| PromiseLike<number \| null>` |  | Reads a typed entry: the number it means, or `null` when it does not read (the field puts the value back). For units and arithmetic (`50cm`, `1+1`, `90deg`, `10×2`, `50%` of the value): `parseNumberExpression` with the field's units. By default a number with a comma or dot decimal (and the unit after it). With `relative`, it reads what follows the operator.  It may answer a promise, for an entry the kit's engine reads (expressions, feet and inches, the drawing's units): the box keeps the typed text (`aria-busy`) until it settles, then commits or puts the value back as for a synchronous answer. A newer entry wins over an earlier one still being read. |
| `format` | `(value: number) => string` |  | Writes the value into the box; by default with the decimals of `precision` or `step`. It may write any text, such as the engine's own display text for the value (`5'-6"`, give no `unit` then): an entry left as that text changes nothing. |
| `valueText` | `string` |  | What the box shows for `value` in place of `format(value)`: a word the value stands for (`Auto` for a line height the font decides). `value` is still the number the arrows, the wheel and a scrub start from (the line height in use); typing starts from this text, selected; an entry left as it is changes nothing. Ignored while `mixed`. The kit drops it once the value is its own again (after a commit). |
| `onTextEntry` | `(text: string) => boolean` |  | An entry `parse` cannot read as a number (`auto`, `normal`): answer `true` when the kit takes it (it sets `value` and `valueText` itself; the box is not marked invalid), `false` for a bad entry (marked, the value put back, `onInvalid`). Without it every such entry is a bad one. |
| `onEntry` | `(entry: NumberFieldEntry) => void` |  | The box's text as it is typed, and what it reads as through `parse` (awaited; the latest text wins): `value` is null while it does not read. Once more when the typing ends (Enter, Escape, a blur), with the text the box shows then (`typing: false`). For a dialog that disables OK while a field holds an entry that does not read. |
| `markInvalid` | `boolean` |  | While the typed text does not read, the box is marked invalid (`aria-invalid`, `data-entry-invalid`), not only after a commit. |
| `onInvalid` | `(text: string) => void` |  | A typed entry that did not read (or a `commit` given such a text): the field has put the value back and marks itself invalid for a moment (`data-invalid`, a red edge and a short shake). |
| `onChange` (required) | `(value: number, final: boolean) => void \| boolean \| PromiseLike<unknown>` |  | A new value. `final: false` is a preview while the label (or the track, or hot text) is dragged; `final: true` is a commit: Enter, a blur, an arrow, the wheel, or the end of a drag. A drag that sent a preview ends with exactly one final value, also when the `value` passed in already follows the drag and when the drag ends where it began (then with the start value), so a kit that previews live makes the whole drag one step. A press that moves 2 px or less, or never changes the value, sends nothing.  After a commit the box shows what it sent until `value` changes (the kit's answer; a kit that clamps shows its own value at once), and at most for a second: then `value` wins, so a kit that refuses or clamps a value by leaving `value` as it was needs no answer. It may also refuse a typed entry or a step at once: `onChange` answers `false` (or a promise of `false`), or, for a typed entry, a promise that settles while `value` is still what it was; the box then shows `value` again, and the next step goes on from it. |
| `onRelative` | `(edit: NumberFieldRelative, final: boolean) => void` |  | A field on a mixed selection that still acts, as a design tool's inspector does: while `mixed`, a scrub of the label, an arrow, the wheel and a relative entry (`+10`, `-5`, `*2`) come here as an operation for the kit to apply to each object's own value (`edit.apply(value)`). A scrub reports its whole offset from where it began (`op: '+'`, the delta as `operand`, shown signed in the box while it scrubs) as previews (`final: false`), each to apply to the value every object had when the drag began, then once with `final: true`; Escape calls `onCancel`. An arrow or the wheel sends one step (`+1`; `-10` with Shift or Ctrl) with `final: true`. A typed number (no operator) still sets them all through `onChange`. Without it a mixed field does nothing on these, as before. Turns `relative` on. A boxed field's (as `onPair`, `addon`, `bound`, `lead`, `pixelsPerStep` and `scrubLock`), not hot text's. |
| `relative` | `boolean` |  | Relative entries: an entry starting with an operator (`+5`, `*2`, `/2`, `x2`, `×2`, `÷2`) applies to the value shown (50 and `+5` commit 55 through `onChange`); on a mixed field it is an operation for each object (`onRelative`; without it, it does not read). A leading `-` is a minus sign on a single value (`-5` is −5) and relative only on a mixed field. What follows the operator is read through `parse` (`+50cm`). A blank field reads the entry as it is. On by default with `onRelative`, off otherwise. |
| `onPair` | `(first: number, second: number) => void` |  | Two numbers typed at once (`8, 16` or `8 16`: a padding's vertical and horizontal): an entry that does not read as one number but whose two halves each do (through `parse`) comes here, each rounded and kept within `min` and `max`, in place of `onChange`. A comma between digits (`10,5`) stays a decimal comma. |
| `onCancel` | `() => void` |  | Escape during a drag cancels it: the field shows the value from before the drag and calls this (when the drag had reported a value), so the kit puts that value back; no final value is sent. Without it Escape does not end a drag (hot text ends it with its last value). With it, a drag the system takes away (`pointercancel`) and a drag let go of where it began (the same value) end the same way: this, and no final value (no undo step). Without it those two send the value from before the drag as the final one. |
| `disabled` | `boolean` |  |  |
| `readOnly` | `boolean` |  | Shows the value and takes the focus (to read, select and copy it) but changes nothing: no typing, scrub, arrows, wheel, slider or `handle.commit`. `aria-readonly` and `data-readonly` mark it; Enter and Escape still call `onDone`. A read-only document's fields, without the greyed look of `disabled`. |
| `scrubSnap` | `boolean` |  | Ctrl/Cmd while scrubbing moves in whole tens of steps; `false` turns that off (the kit uses Ctrl/Cmd for something else, or wants none). On by default. |
| `blurOnDone` | `boolean` |  | Enter and Escape also leave the box (it blurs) before `onDone`, as a property field in an inspector does. Off by default: the box keeps the keyboard. |
| `width` | `number \| string` |  | The field's width: pixels, or any CSS width (`100%`, `var(--column)`, `calc((100% - 8px) / 2)`). |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Its height on the control scale (`ControlSize`), as the other controls; with no size, 28px (as `xs`). Not for a `track` row, whose field is its own. |
| `grip` | `boolean` |  | A narrow grip in place of the label box (`kui-number-field-grip`), for a field whose row shows its name already: it scrubs as the label does; `label` is its tooltip and the field's name. |
| `icon` | `IconComponent` |  | An icon in place of the label's text (still dragged to scrub); `label` is its tooltip. |
| `selectOnFocus` | `boolean` |  | The box selects its whole text when it gets the focus (a click, Tab), so typing replaces the value; a click on the label that does not drag moves into the box too. |
| `lead` | `boolean` |  | `false`: no lead at all (no label, icon or grip): the box alone, named by `label` (or `name`); there is nothing to scrub with. A boxed field only. |
| `leadScrub` | `boolean` |  | `false`: the lead (a text label, icon or grip) does not scrub: a press on it moves into the box (`data-static` on the lead, the default pointer). The arrows and the wheel still step. True by default. |
| `undoTyping` | `boolean \| 'steps'` |  | Ctrl/Cmd+Z in the box first undoes what was typed since the box last showed the value (this visit's typing: the text goes back, nothing is committed) and keeps the key; with nothing typed the key goes on to the editor, whose Undo runs. Off by default (the browser's own text undo).  `steps`: per step, with a Redo half. Since the box took the focus (or last committed), each Ctrl/Cmd+Z takes back one change typed, Ctrl/Cmd+Shift+Z or Ctrl+Y puts it back; the browser's own text history is never used. With nothing left to undo (or, for Redo, nothing typed at all) the box shows the value again and the key is the editor's: `onUndoFallthrough` / `onRedoFallthrough` run its Undo and Redo (the key then goes no further), or without them the key goes on. Typing after that starts a new history from what the box shows. |
| `onUndoFallthrough` | `() => void` |  | With `undoTyping`: Ctrl/Cmd+Z with nothing typed left to undo. The kit runs the editor's Undo (the box keeps the focus and shows the new value); the key goes no further. |
| `onRedoFallthrough` | `() => void` |  | With `undoTyping="steps"`: Redo with nothing typed in this visit. The kit runs the editor's Redo. |
| `inputTestId` | `string` |  | The `<input>`'s own test id (the field's `testId` is on its outer element): for a kit whose tests fill, read and focus the input by its test id. |
| `inputProps` | `NumberFieldInputProps` |  | More attributes on the `<input>`: `data-*`, `title`, `placeholder` (a blank field's), `name`, `id`, `autoComplete`. |
| `tooltip` | `TooltipMode`: `'none'`, `'title'` |  | `none`: no native `title` anywhere on the field (the icon's or grip's `label`, `name`, a bound chip's), for a kit that shows its own tooltips (give the lead `leadData={{ tip: … }}`). `title` by default. |
| `leadData` | `NumberFieldData` |  | `data-*` on the lead (the label, icon or grip that scrubs), such as the kit's tooltip: `{ tip: 'X position' }`. |
| `data` | `NumberFieldData` |  | `data-*` on the field's outer element. |
| `className` | `string` |  | Class names added to the field's outer element (`kui-number-field`, the slider row, or hot text). |
| `addon` | `ReactNode` |  | Kit content inside the field, at its end (`kui-number-field-addon`): a variable-binding button. It shows while the field is hovered or holds the focus (`addonShown`), and keeps its room either way, so the value does not move. Give a button in it `tabIndex={-1}` to keep it out of the Tab order. |
| `addonShown` | `'hover' \| 'always'` |  | When the `addon` shows: on `hover` (or focus inside the field; the default), or `always`. |
| `bound` | `NumberFieldBinding` |  | The field is bound to a variable: a chip with the variable's name (`kui-number-field-bound`, `${testId}-bound`) takes the box's place, after the lead, with a detach button (`${testId}-detach`) shown while hovered; the root has `data-bound`. The label does not scrub and there is no box to type into. |
| `pixelsPerStep` | `number` |  | Pixels of drag per step when the label is scrubbed: 2 by default (half a step a pixel); 1 for a step a pixel, as a design tool's inspector scrubs; below 1 for several steps a pixel (0.2 is five steps a pixel: a 0–1000 property in 200 px). The arrows and the wheel still move by `step`. |
| `scrubBox` | `boolean` |  | The box itself scrubs too: a press on it dragged sideways scrubs as the label does, and a press let go of without a drag starts typing (the text selected). While the box is being typed in, its presses select text as usual. |
| `fit` | `number` |  | A narrow field: while it is not being typed in it shows at most this many characters, dropping decimals (`12.3456` in 5 is `12.35`, `1234.5` in 4 is `1235`); the whole value is in its tooltip (`title`, unless `tooltip="none"`) and `data-value`, and typing shows it whole. |
| `scrubLock` | `boolean` |  | A scrub goes on past the screen's edge: once the drag begins the pointer is locked (the browser's Pointer Lock; the cursor hides) and the pointer's movement scrubs, until the release. Where the browser refuses the lock (a frame without the permission) the drag scrubs as without it. |
| `fineShift` | `boolean` |  | While scrubbing, Shift moves ten times finer rather than faster, as 3D apps do (Alt then does nothing). Ctrl or Cmd snaps a scrub to whole tens of steps either way. |
| `wheel` | `boolean` |  | The wheel over the focused box steps the value (Ctrl or Cmd: ten steps). Without it the wheel is the page's: it scrolls the panel and never changes the value. Two turns before the kit's answer step from the value the first sent. |
| `testId` | `string` |  |  |
| `uiId` | `string` |  | A Kit UI id when the field is a declared element. |
| `track` | `boolean` |  | A slider row: the label and field on one line, a slider from `min` to `max` under them. |
| `hot` | `boolean` |  | Hot text (as in Premiere): the value and its unit drawn as accent text, without a box or a visible label (`label` names it). Dragged sideways it scrubs by `speed` per CSS pixel (Shift ten times faster, Cmd, Ctrl, or Alt ten times finer), reporting `final: false` per move and the last value again with `final: true` on release; a click opens a field to type into, which commits on Enter or blur and leaves unchanged on Escape. |
| `speed` | `number` |  | Hot text: value units per CSS pixel dragged (`step` by default). |
| `onDone` | `(event?: ReactKeyboardEvent<HTMLInputElement>) => void` |  | Called once typing ends with Enter or Escape (hot text: or a blur), so the editor can take the keyboard back (its canvas, its document). It gets the key's event (`event.key` says which; none for hot text's blur), after the box committed (Enter) or put the value back (Escape). |
| `onKeyDown` | `(event: ReactKeyboardEvent<HTMLInputElement>) => void` |  | The box's keys, before the field's own: call `preventDefault()` to keep a key from the field (a kit's Backspace that resets the value). |
| `onContextMenu` | `(event: ReactMouseEvent<HTMLElement>) => void` |  | A right-click anywhere on the field: a kit's menu (Reset to Default, Insert Keyframe). |
| `fieldRef` | `Ref<HTMLElement>` |  | The field's outer element (`kui-number-field`, or the slider row): to find the field under the pointer. |
| `handleRef` | `Ref<NumberFieldHandle>` |  | Commit a text and focus the box from outside (`NumberFieldHandle`). |

## See also

- [TextInput](text-input.md): A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.
- [PasswordInput](password-input.md): A password field with a show and hide button outside the tab order.
- [Textarea](textarea.md): Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).
- [Select](select.md): A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.
- [Switch](switch.md): An on/off switch for a setting that applies at once.
- [Field](field.md): A label, a control, and its hint or error, wired for screen readers.
- [Bar controls](bar-controls.md): Compact controls for options bars: Segmented, Choice, Checkbox, Hint, BarSeparator.
- [Checkbox](checkbox.md): A check box with its label, or alone named by `aria-label`; held by the screen (`checked`) or by itself (`defaultChecked`).
- [Radio and RadioGroup](radio.md): One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.
- [Slider](slider.md): A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.
- [Form](form.md): A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.
- [Combobox and MultiSelect](combobox.md): One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.
- [ComboInput](combo-input.md): A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.
- [MenuSelect](menu-select.md): A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.
- [NumberInput, DateTimeInput, Popconfirm](form-inputs.md): A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.

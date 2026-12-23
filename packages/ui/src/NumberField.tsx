/** @jsxRuntime automatic */
/**
 * A scrubbable number field (Photoshop-style drag value): a label that scrubs the value
 * horizontally and a text input that accepts a typed number; with `track`, a slider row instead
 * (the label at the start, the field at the end, and a slider under them, as Photoshop's
 * Properties panel draws Opacity or an adjustment's values). On a mixed selection it may still act
 * (`onRelative`: a scrub, an arrow or `+10` applied to each object's own value). Styled only
 * through the Kit UI protocol's theme tokens (styles.css).
 */
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { GripVerticalIcon, UnlinkIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import type { IconComponent } from './icon'
import { ICON_STROKE, type ControlSize, type TooltipMode } from './ui'

/** What a kit can do with a `NumberField` from outside (`handleRef`): a paste, a focus. */
export type NumberFieldHandle = {
  /**
   * Reads `text` as if it were typed and committed (through `parse`, rounded and clamped), and
   * answers whether it read; a text that does not read puts the value back and marks the field
   * invalid, as a bad entry does. For a kit's Paste. With a `parse` that answers a promise it
   * answers true at once, and commits (or marks the field invalid) when the promise settles.
   */
  commit: (text: string) => boolean
  /** Focuses the box and selects its text. */
  focus: () => void
}

/** `data-*` attributes, named without the prefix: `{ tip: 'X position' }` is `data-tip="X position"`. */
export type NumberFieldData = Readonly<Record<string, string | number | boolean | undefined>>

/**
 * An operation a field asks the kit to apply to each object's own value (`onRelative`): a scrub,
 * an arrow or the wheel on a mixed field, or a relative entry typed into one (`+10`, `*2`).
 */
export type NumberFieldRelative = {
  /** `+` for a scrub, an arrow and the wheel (`operand` signed), and for a typed `+`; `-`, `*`, `/` as typed (`x`, `×`, `÷` are `*` and `/`). */
  op: '+' | '-' | '*' | '/'
  /** The number the operation uses: a scrub's whole offset from where it began, a step, or the typed number. */
  operand: number
  /** What made it: a typed entry, a scrub of the label, an arrow key, the wheel. */
  source: 'type' | 'scrub' | 'arrow' | 'wheel'
  /** The entry as typed (`+10`, `x2`); empty for a scrub, an arrow or the wheel. */
  text: string
  /**
   * The operation on one value, rounded to the field's precision and kept within `min` and `max`.
   * A result that is not a finite number, or a division by zero, leaves the value as it was.
   */
  apply: (value: number) => number
}

/** A field bound to a variable (`bound`): a chip with the variable's name in place of the box. */
export type NumberFieldBinding = {
  /** What the chip shows: the variable's name (its last part, `md` of `spacing/md`). */
  label: string
  /** The chip's tooltip (the variable's whole name); none with `tooltip="none"`. */
  title?: string
  /** A click on the chip: pick another variable. */
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void
  /** The detach button (`kui-number-field-detach`, shown while the field is hovered): the field goes back to its number. Without it, no button. */
  onDetach?: () => void
  /** The detach button's name; Tessera's "Detach variable" by default. */
  detachLabel?: string
  /** `data-*` on the chip. */
  data?: NumberFieldData
  /** `data-*` on the detach button (a kit's tooltip). */
  detachData?: NumberFieldData
}

/** More attributes on a `NumberField`'s `<input>` (`inputProps`). */
export type NumberFieldInputProps = {
  title?: string
  placeholder?: string
  name?: string
  id?: string
  autoComplete?: string
  [data: `data-${string}`]: string | number | boolean | undefined
}

export type NumberFieldProps = {
  label: string
  /**
   * The field's accessible name and tooltip when `label` is a symbol rather than words
   * (Photoshop's Character panel labels its fields with glyphs: tT, A↕, VA); `label` by default.
   * With `tooltip="none"` it is the name only, without a native `title`.
   */
  name?: string
  /**
   * The value. `null` leaves the box blank (nothing to show: no transition chosen, nothing
   * selected), with `placeholder` in it; a value that is not a finite number (`NaN`) is blank too.
   * While blank (or `mixed`) the arrows, the wheel and the label's scrub change nothing (there is
   * no value to start from); a typed value commits as usual.
   */
  value: number | null
  /**
   * The selection's objects have different values: the box is blank with `mixedLabel` as its
   * placeholder (`data-mixed`), `aria-valuetext` says so and `aria-valuenow` is left out; a typed
   * value commits to all of them. `value` is not shown while mixed. With `onRelative`, a scrub, the
   * arrows, the wheel and relative entries act on each object's own value.
   */
  mixed?: boolean
  /** What a blank box shows, greyed (`Auto`, `None`); nothing by default. */
  placeholder?: string
  /**
   * An entry left empty means something (Automatic leading, no gap): the box cleared and committed
   * calls this, in place of being a bad entry. The kit sets `value` to `null` (blank, with its
   * `placeholder`).
   */
  onEmpty?: () => void
  /** What a `mixed` box shows, and its value text; Tessera's "Mixed" by default. */
  mixedLabel?: string
  /** The smallest value; none by default (a `track` needs both `min` and `max`). */
  min?: number
  /** The largest value; none by default. */
  max?: number
  /** Step for arrows and scrubbing; without `precision`, the decimals shown and kept follow it (1 → integer). */
  step?: number
  /**
   * Digits after the point a value keeps, typed or scrubbed, apart from `step`: an arrow step of
   * 0.1 s that keeps a typed 1.25 s takes `step={0.1}` and `precision={2}`. Given, the box shows no
   * trailing zeros (1.5, not 1.50).
   */
  precision?: number
  unit?: string
  /**
   * Reads a typed entry: the number it means, or `null` when it does not read (the field puts the
   * value back). For units and arithmetic (`50cm`, `1+1`, `90deg`, `10×2`, `50%` of the value):
   * `parseNumberExpression` with the field's units. By default a number with a comma or dot
   * decimal (and the unit after it). With `relative`, it reads what follows the operator.
   *
   * It may answer a promise, for an entry the kit's engine reads (expressions, feet and inches,
   * the drawing's units): the box keeps the typed text (`aria-busy`) until it settles, then
   * commits or puts the value back as for a synchronous answer. A newer entry wins over an
   * earlier one still being read.
   */
  parse?: (text: string) => number | null | PromiseLike<number | null>
  /**
   * Writes the value into the box; by default with the decimals of `precision` or `step`. It may
   * write any text, such as the engine's own display text for the value (`5'-6"`, give no `unit`
   * then): an entry left as that text changes nothing.
   */
  format?: (value: number) => string
  /**
   * What the box shows for `value` in place of `format(value)`: a word the value stands for
   * (`Auto` for a line height the font decides). `value` is still the number the arrows, the wheel
   * and a scrub start from (the line height in use); typing starts from this text, selected; an
   * entry left as it is changes nothing. Ignored while `mixed`. The kit drops it once the value is
   * its own again (after a commit).
   */
  valueText?: string
  /**
   * An entry `parse` cannot read as a number (`auto`, `normal`): answer `true` when the kit takes it
   * (it sets `value` and `valueText` itself; the box is not marked invalid), `false` for a bad entry
   * (marked, the value put back, `onInvalid`). Without it every such entry is a bad one.
   */
  onTextEntry?: (text: string) => boolean
  /**
   * The box's text as it is typed, and what it reads as through `parse` (awaited; the latest
   * text wins): `value` is null while it does not read. Once more when the typing ends (Enter,
   * Escape, a blur), with the text the box shows then (`typing: false`). For a dialog that
   * disables OK while a field holds an entry that does not read.
   */
  onEntry?: (entry: NumberFieldEntry) => void
  /** While the typed text does not read, the box is marked invalid (`aria-invalid`, `data-entry-invalid`), not only after a commit. */
  markInvalid?: boolean
  /**
   * A typed entry that did not read (or a `commit` given such a text): the field has put the value
   * back and marks itself invalid for a moment (`data-invalid`, a red edge and a short shake).
   */
  onInvalid?: (text: string) => void
  /**
   * A new value. `final: false` is a preview while the label (or the track, or hot text) is
   * dragged; `final: true` is a commit: Enter, a blur, an arrow, the wheel, or the end of a drag. A
   * drag that sent a preview ends with exactly one final value, also when the `value` passed in
   * already follows the drag and when the drag ends where it began (then with the start value), so
   * a kit that previews live makes the whole drag one step. A press that moves 2 px or less, or
   * never changes the value, sends nothing.
   *
   * After a commit the box shows what it sent until `value` changes (the kit's answer; a kit that
   * clamps shows its own value at once), and at most for a second: then `value` wins, so a kit that
   * refuses or clamps a value by leaving `value` as it was needs no answer. It may also refuse a
   * typed entry or a step at once: `onChange` answers `false` (or a promise of `false`), or, for a
   * typed entry, a promise that settles while `value` is still what it was; the box then shows
   * `value` again, and the next step goes on from it.
   */
  onChange: (value: number, final: boolean) => void | boolean | PromiseLike<unknown>
  /**
   * A field on a mixed selection that still acts, as a design tool's inspector does: while
   * `mixed`, a scrub of the label, an arrow, the wheel and a relative entry (`+10`, `-5`, `*2`)
   * come here as an operation for the kit to apply to each object's own value
   * (`edit.apply(value)`). A scrub reports its whole offset from where it began (`op: '+'`, the
   * delta as `operand`, shown signed in the box while it scrubs) as previews (`final: false`),
   * each to apply to the value every object had when the drag began, then once with
   * `final: true`; Escape calls `onCancel`. An arrow or the wheel sends one step (`+1`; `-10` with
   * Shift or Ctrl) with `final: true`. A typed number (no operator) still sets them all through
   * `onChange`. Without it a mixed field does nothing on these, as before. Turns `relative` on. A
   * boxed field's (as `onPair`, `addon`, `bound`, `lead`, `pixelsPerStep` and `scrubLock`), not hot text's.
   */
  onRelative?: (edit: NumberFieldRelative, final: boolean) => void
  /**
   * Relative entries: an entry starting with an operator (`+5`, `*2`, `/2`, `x2`, `×2`, `÷2`)
   * applies to the value shown (50 and `+5` commit 55 through `onChange`); on a mixed field it is
   * an operation for each object (`onRelative`; without it, it does not read). A leading `-` is a
   * minus sign on a single value (`-5` is −5) and relative only on a mixed field. What follows the
   * operator is read through `parse` (`+50cm`). A blank field reads the entry as it is. On by
   * default with `onRelative`, off otherwise.
   */
  relative?: boolean
  /**
   * Two numbers typed at once (`8, 16` or `8 16`: a padding's vertical and horizontal): an entry
   * that does not read as one number but whose two halves each do (through `parse`) comes here,
   * each rounded and kept within `min` and `max`, in place of `onChange`. A comma between digits
   * (`10,5`) stays a decimal comma.
   */
  onPair?: (first: number, second: number) => void
  /**
   * Escape during a drag cancels it: the field shows the value from before the drag and calls this
   * (when the drag had reported a value), so the kit puts that value back; no final value is sent.
   * Without it Escape does not end a drag (hot text ends it with its last value). With it, a drag
   * the system takes away (`pointercancel`) and a drag let go of where it began (the same value)
   * end the same way: this, and no final value (no undo step). Without it those two send the value
   * from before the drag as the final one.
   */
  onCancel?: () => void
  disabled?: boolean
  /**
   * Shows the value and takes the focus (to read, select and copy it) but changes nothing: no
   * typing, scrub, arrows, wheel, slider or `handle.commit`. `aria-readonly` and `data-readonly`
   * mark it; Enter and Escape still call `onDone`. A read-only document's fields, without the
   * greyed look of `disabled`.
   */
  readOnly?: boolean
  /**
   * Ctrl/Cmd while scrubbing moves in whole tens of steps; `false` turns that off (the kit uses Ctrl/Cmd for something else, or wants none). On by default.
   */
  scrubSnap?: boolean
  /**
   * Enter and Escape also leave the box (it blurs) before `onDone`, as a property field in an
   * inspector does. Off by default: the box keeps the keyboard.
   */
  blurOnDone?: boolean
  /** The field's width: pixels, or any CSS width (`100%`, `var(--column)`, `calc((100% - 8px) / 2)`). */
  width?: number | string
  /**
   * Its height on the control scale (`ControlSize`), as the other controls; with no size, 28px
   * (as `xs`). Not for a `track` row, whose field is its own.
   */
  size?: ControlSize
  /**
   * A narrow grip in place of the label box (`kui-number-field-grip`), for a field whose row shows
   * its name already: it scrubs as the label does; `label` is its tooltip and the field's name.
   */
  grip?: boolean
  /** An icon in place of the label's text (still dragged to scrub); `label` is its tooltip. */
  icon?: IconComponent
  /**
   * The box selects its whole text when it gets the focus (a click, Tab), so typing replaces the
   * value; a click on the label that does not drag moves into the box too.
   */
  selectOnFocus?: boolean
  /**
   * `false`: no lead at all (no label, icon or grip): the box alone, named by `label` (or `name`);
   * there is nothing to scrub with. A boxed field only.
   */
  lead?: boolean
  /**
   * `false`: the lead (a text label, icon or grip) does not scrub: a press on it moves into the box
   * (`data-static` on the lead, the default pointer). The arrows and the wheel still step. True by default.
   */
  leadScrub?: boolean
  /**
   * Ctrl/Cmd+Z in the box first undoes what was typed since the box last showed the value (this
   * visit's typing: the text goes back, nothing is committed) and keeps the key; with nothing typed
   * the key goes on to the editor, whose Undo runs. Off by default (the browser's own text undo).
   *
   * `steps`: per step, with a Redo half. Since the box took the focus (or last committed), each
   * Ctrl/Cmd+Z takes back one change typed, Ctrl/Cmd+Shift+Z or Ctrl+Y puts it back; the browser's
   * own text history is never used. With nothing left to undo (or, for Redo, nothing typed at all)
   * the box shows the value again and the key is the editor's: `onUndoFallthrough` /
   * `onRedoFallthrough` run its Undo and Redo (the key then goes no further), or without them the
   * key goes on. Typing after that starts a new history from what the box shows.
   */
  undoTyping?: boolean | 'steps'
  /**
   * With `undoTyping`: Ctrl/Cmd+Z with nothing typed left to undo. The kit runs the editor's Undo
   * (the box keeps the focus and shows the new value); the key goes no further.
   */
  onUndoFallthrough?: () => void
  /** With `undoTyping="steps"`: Redo with nothing typed in this visit. The kit runs the editor's Redo. */
  onRedoFallthrough?: () => void
  /**
   * The `<input>`'s own test id (the field's `testId` is on its outer element): for a kit whose
   * tests fill, read and focus the input by its test id.
   */
  inputTestId?: string
  /** More attributes on the `<input>`: `data-*`, `title`, `placeholder` (a blank field's), `name`, `id`, `autoComplete`. */
  inputProps?: NumberFieldInputProps
  /**
   * `none`: no native `title` anywhere on the field (the icon's or grip's `label`, `name`, a bound
   * chip's), for a kit that shows its own tooltips (give the lead `leadData={{ tip: … }}`).
   * `title` by default.
   */
  tooltip?: TooltipMode
  /** `data-*` on the lead (the label, icon or grip that scrubs), such as the kit's tooltip: `{ tip: 'X position' }`. */
  leadData?: NumberFieldData
  /** `data-*` on the field's outer element. */
  data?: NumberFieldData
  /** Class names added to the field's outer element (`kui-number-field`, the slider row, or hot text). */
  className?: string
  /**
   * Kit content inside the field, at its end (`kui-number-field-addon`): a variable-binding
   * button. It shows while the field is hovered or holds the focus (`addonShown`), and keeps its
   * room either way, so the value does not move. Give a button in it `tabIndex={-1}` to keep it out
   * of the Tab order.
   */
  addon?: ReactNode
  /** When the `addon` shows: on `hover` (or focus inside the field; the default), or `always`. */
  addonShown?: 'hover' | 'always'
  /**
   * The field is bound to a variable: a chip with the variable's name (`kui-number-field-bound`,
   * `${testId}-bound`) takes the box's place, after the lead, with a detach button
   * (`${testId}-detach`) shown while hovered; the root has `data-bound`. The label does not scrub
   * and there is no box to type into.
   */
  bound?: NumberFieldBinding
  /**
   * Pixels of drag per step when the label is scrubbed: 2 by default (half a step a pixel); 1 for
   * a step a pixel, as a design tool's inspector scrubs; below 1 for several steps a pixel (0.2 is
   * five steps a pixel: a 0–1000 property in 200 px). The arrows and the wheel still move by `step`.
   */
  pixelsPerStep?: number
  /**
   * The box itself scrubs too: a press on it dragged sideways scrubs as the label does, and a
   * press let go of without a drag starts typing (the text selected). While the box is being typed
   * in, its presses select text as usual.
   */
  scrubBox?: boolean
  /**
   * A narrow field: while it is not being typed in it shows at most this many characters,
   * dropping decimals (`12.3456` in 5 is `12.35`, `1234.5` in 4 is `1235`); the whole value is in
   * its tooltip (`title`, unless `tooltip="none"`) and `data-value`, and typing shows it whole.
   */
  fit?: number
  /**
   * A scrub goes on past the screen's edge: once the drag begins the pointer is locked (the
   * browser's Pointer Lock; the cursor hides) and the pointer's movement scrubs, until the
   * release. Where the browser refuses the lock (a frame without the permission) the drag scrubs
   * as without it.
   */
  scrubLock?: boolean
  /**
   * While scrubbing, Shift moves ten times finer rather than faster, as 3D apps do (Alt then does
   * nothing). Ctrl or Cmd snaps a scrub to whole tens of steps either way.
   */
  fineShift?: boolean
  /**
   * The wheel over the focused box steps the value (Ctrl or Cmd: ten steps). Without it the wheel
   * is the page's: it scrolls the panel and never changes the value. Two turns before the kit's
   * answer step from the value the first sent.
   */
  wheel?: boolean
  testId?: string
  /** A Kit UI id when the field is a declared element. */
  uiId?: string
  /** A slider row: the label and field on one line, a slider from `min` to `max` under them. */
  track?: boolean
  /**
   * Hot text (as in Premiere): the value and its unit drawn as
   * accent text, without a box or a visible label (`label` names it). Dragged sideways it scrubs
   * by `speed` per CSS pixel (Shift ten times faster, Cmd, Ctrl, or Alt ten times finer), reporting
   * `final: false` per move and the last value again with `final: true` on release; a click opens
   * a field to type into, which commits on Enter or blur and leaves unchanged on Escape.
   */
  hot?: boolean
  /** Hot text: value units per CSS pixel dragged (`step` by default). */
  speed?: number
  /**
   * Called once typing ends with Enter or Escape (hot text: or a blur), so the editor can take the
   * keyboard back (its canvas, its document). It gets the key's event (`event.key` says which;
   * none for hot text's blur), after the box committed (Enter) or put the value back (Escape).
   */
  onDone?: (event?: ReactKeyboardEvent<HTMLInputElement>) => void
  /**
   * The box's keys, before the field's own: call `preventDefault()` to keep a key from the field
   * (a kit's Backspace that resets the value).
   */
  onKeyDown?: (event: ReactKeyboardEvent<HTMLInputElement>) => void
  /** A right-click anywhere on the field: a kit's menu (Reset to Default, Insert Keyframe). */
  onContextMenu?: (event: ReactMouseEvent<HTMLElement>) => void
  /** The field's outer element (`kui-number-field`, or the slider row): to find the field under the pointer. */
  fieldRef?: Ref<HTMLElement>
  /** Commit a text and focus the box from outside (`NumberFieldHandle`). */
  handleRef?: Ref<NumberFieldHandle>
}

/**
 * What `onEntry` reports: the box's text, the value it reads as (null: it does not, or an
 * operation for each object of a mixed field), and whether typing goes on. A relative entry on a
 * mixed field also gives its operation (`relative`), two numbers their `pair`.
 */
export type NumberFieldEntry = { text: string; value: number | null; typing: boolean; relative?: NumberFieldRelative; pair?: readonly [number, number] }

/** A value now or later. */
type Maybe<T> = T | PromiseLike<T>

/** Whether an answer is a promise. */
function isPending<T = unknown>(value: unknown): value is PromiseLike<T> {
  return typeof value === 'object' && value !== null && typeof (value as PromiseLike<unknown>).then === 'function'
}

/** `next(value)`, now or once `value` settles. */
function then<T, U>(value: Maybe<T>, next: (value: T) => Maybe<U>): Maybe<U> {
  return isPending<T>(value) ? Promise.resolve(value).then(next) : next(value as T)
}

function join(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ') || undefined
}

function dataAttributes(data: NumberFieldData | undefined): Record<string, string | number | boolean | undefined> | undefined {
  if (!data) return undefined
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [`data-${name}`, value]))
}

/** How many decimals `step` implies: `1` → none, `0.1` → one, `0.01` → two. */
function decimalsOf(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0
  const text = String(step)
  const dot = text.indexOf('.')
  return dot === -1 ? 0 : text.length - dot - 1
}

/** The decimals a field keeps: `precision`, else `step`'s. */
function digitsOf(step: number, precision: number | undefined): number {
  return precision != null && Number.isFinite(precision) ? Math.max(0, Math.min(15, Math.round(precision))) : decimalsOf(step)
}

/** The box's text: `digits` decimals; with `precision` given, without trailing zeros. */
function formatWith(value: number, digits: number, trim: boolean): string {
  const fixed = value.toFixed(digits)
  return trim && fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed
}

/** A typed number, comma or dot decimal, with `unit` after it or not; `null` for anything else. */
function parsePlain(text: string, unit?: string): number | null {
  const trimmed = text.trim()
  const suffix = unit?.trim()
  const bare = suffix && trimmed.endsWith(suffix) ? trimmed.slice(0, -suffix.length) : trimmed
  const normalized = bare.trim().replace(',', '.')
  if (normalized === '') return null
  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Rounds to `digits` decimals, so arithmetic drift (`0.2 + 0.1`) never reaches a caller. */
function round(value: number, digits: number): number {
  return Number(value.toFixed(digits))
}

/**
 * `min`/`max` rounded to `digits` decimals, moved back inside the original range when rounding
 * pushed them out of it (`round(10.06, 1)` is `10.1`, past a `max` of `10.06`): `Math.floor` for
 * `max`, `Math.ceil` for `min`, at that same precision, so a bound is never crossed.
 */
function roundedBound(value: number, digits: number, mode: 'floor' | 'ceil'): number {
  const rounded = round(value, digits)
  const insideMax = mode === 'floor' && rounded <= value
  const insideMin = mode === 'ceil' && rounded >= value
  if (insideMax || insideMin) return rounded
  const factor = 10 ** digits
  return (mode === 'floor' ? Math.floor(value * factor) : Math.ceil(value * factor)) / factor
}

/** The value a field shows: `null` when blank (no value, not a finite number) or mixed. */
function shownValue(value: number | null | undefined, mixed: boolean | undefined): number | null {
  return mixed || value == null || !Number.isFinite(value) ? null : value
}

/** A bound for `aria-valuemin` and `aria-valuemax`: left out when there is none. */
function bound(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) ? value : undefined
}

/** A field's rules for its numbers: rounding and clamping, the box's text, and reading typed text. */
function useNumbers({ min = -Infinity, max = Infinity, step = 1, precision, unit, parse, format, valueText, value: current, mixed }: NumberFieldProps) {
  const digits = digitsOf(step, precision)
  const trim = precision != null
  const show = (value: number) => (format ? format(value) : formatWith(value, digits, trim))
  // `valueText` stands for the field's own value only.
  const worded = valueText !== undefined && !mixed
  return {
    digits,
    resolve: (raw: number) => clamp(round(raw, digits), roundedBound(min, digits, 'ceil'), roundedBound(max, digits, 'floor')),
    show,
    /** The box's text for a shown value: blank for none; `valueText` for the field's own value. */
    textOf: (value: number | null) => (worded && (value === current || (value === null && current == null)) ? valueText : value === null ? '' : show(value)),
    /** The number `text` means; a promise of it when `parse` answers one. */
    read: (text: string): Maybe<number | null> => {
      const value = parse ? parse(text) : parsePlain(text, unit)
      const finite = (read: number | null | undefined) => (read != null && Number.isFinite(read) ? read : null)
      return isPending<number | null>(value) ? value.then(finite, () => null) : finite(value)
    },
  }
}

/** The operators a relative entry starts with, and the operation each is. */
const OPERATORS: Readonly<Record<string, NumberFieldRelative['op']>> = { '+': '+', '-': '-', '*': '*', x: '*', X: '*', '×': '*', '/': '/', '÷': '/' }

/**
 * A relative entry's operator and the rest (`+10` → `+`, `10`); null for an entry that does not
 * start with one. An `x` is one only before a number or a bracket (`x2`), not a word.
 */
function splitRelative(text: string): { op: NumberFieldRelative['op']; rest: string } | null {
  const match = /^\s*([-+*/xX×÷])\s*(\S.*?)\s*$/.exec(text)
  if (!match) return null
  const [, sign, rest] = match
  if ((sign === 'x' || sign === 'X') && !/^[\d.,(]/.test(rest)) return null
  return { op: OPERATORS[sign], rest }
}

/** The operation `op operand`, applied through `resolve` (rounded, clamped); a result that is not finite leaves the value. */
function relativeEdit(op: NumberFieldRelative['op'], operand: number, source: NumberFieldRelative['source'], text: string, resolve: (raw: number) => number): NumberFieldRelative {
  return {
    op,
    operand,
    source,
    text,
    apply: (value) => {
      const raw = op === '+' ? value + operand : op === '-' ? value - operand : op === '*' ? value * operand : operand === 0 ? value : value / operand
      return Number.isFinite(raw) ? resolve(raw) : value
    },
  }
}

/** Two numbers typed at once: the halves of `8, 16`, `8 ,16` or `8 16`; null for anything else. */
function splitPair(text: string): [string, string] | null {
  const trimmed = text.trim()
  const comma = /^(.+?)\s*(?:,\s+|\s+,)\s*(.+)$/.exec(trimmed)
  if (comma) return [comma[1], comma[2]]
  const space = /^(\S+)\s+(\S+)$/.exec(trimmed)
  return space ? [space[1], space[2]] : null
}

/** A number's text in at most `chars` characters, dropping decimals (a longer whole number stays whole); other text as it is. */
function fitted(text: string, chars: number): string {
  const value = Number(text)
  if (text.trim() === '' || !Number.isFinite(value) || text.length <= chars) return text
  const decimals = text.includes('.') ? text.length - text.indexOf('.') - 1 : 0
  for (let shown = decimals - 1; shown >= 0; shown -= 1) {
    const next = String(round(value, shown))
    if (next.length <= chars) return next
  }
  return String(Math.round(value))
}

/** What a typed entry means: a value, an operation on the value (or each object's), or two values. */
type Entry = { kind: 'value'; value: number } | { kind: 'relative'; edit: NumberFieldRelative } | { kind: 'pair'; first: number; second: number }

/** Sets a ref given as a prop (an object or a callback). */
function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) (ref as { current: T | null }).current = value
}

/** How long a bad entry's mark stays (`data-invalid`). */
const INVALID_MS = 450

/**
 * How long a field waits for the kit's answer to a commit: it shows what it sent (and steps from
 * it) until `value` changes or this time has passed; then `value` wins.
 */
const ANSWER_MS = 1000

/** The bad-entry mark: set by `flag`, gone by itself after `INVALID_MS`. */
function useInvalidMark() {
  const [invalid, setInvalid] = useState(0)
  useEffect(() => {
    if (!invalid) return undefined
    const timer = setTimeout(() => setInvalid(0), INVALID_MS)
    return () => clearTimeout(timer)
  }, [invalid])
  return { invalid: invalid !== 0, flag: () => setInvalid((count) => count + 1) }
}

/**
 * The drag-value multiplier for modifier keys: Shift scrubs faster, Alt finer; with `fineShift`,
 * Shift scrubs finer.
 */
function dragMultiplier(event: { shiftKey: boolean; altKey: boolean }, fineShift: boolean | undefined): number {
  if (fineShift) return event.shiftKey ? 0.1 : 1
  if (event.shiftKey) return 10
  if (event.altKey) return 0.1
  return 1
}

/**
 * An in-progress scrub gesture: where it started, how far it has gone (`offset`, CSS pixels), the
 * last value (or, `relative`, the last offset in value units) it reached, and whether that was
 * ever reported (a press with no move reports nothing).
 */
type Drag = {
  pointerId: number
  startX: number
  lastX: number
  offset: number
  locked: boolean
  startValue: number
  blank: boolean
  relative: boolean
  last: number
  sent: boolean
  moved: boolean
  element: HTMLElement
  onEscape: ((event: KeyboardEvent) => void) | null
}

/** An in-progress slider gesture: the last value it reached, and whether it ever reported one. */
type Slide = { pointerId: number; from: number | null; last: number | null; sent: boolean; element: HTMLDivElement }

/** Asks for the Pointer Lock on `element`; a refusal (no permission, no API) changes nothing. */
function lockPointer(element: Element) {
  try {
    const asked = (element as Element & { requestPointerLock?: () => unknown }).requestPointerLock?.()
    if (isPending(asked)) void Promise.resolve(asked).catch(() => undefined)
  } catch {
    // No Pointer Lock here (a frame that does not allow it): the drag scrubs without it.
  }
}

/** Gives the Pointer Lock back when `element` holds it. */
function unlockPointer(element: Element) {
  if (typeof document !== 'undefined' && document.pointerLockElement === element) document.exitPointerLock?.()
}

/**
 * A number with a label to drag (scrub), arrows to step, a box to type into, and a unit. A typed
 * entry is read by `parse` (units and arithmetic through `parseNumberExpression`), kept to
 * `precision` (or `step`'s decimals) and clamped to `min` and `max`; an entry that does not read
 * puts the value back and marks the field invalid for a moment.
 */
export function NumberField(props: NumberFieldProps) {
  return props.hot ? <HotNumber {...props} /> : <BoxedNumberField {...props} />
}

/** Hot text's press: where it started and the last value it reported, if any. */
type HotPress = { pointerId: number; startX: number; startValue: number; blank: boolean; last: number; moved: boolean; sent: boolean; element: HTMLElement; onEscape: (event: KeyboardEvent) => void }

/** The `hot` form of `NumberField` (see its props). */
function HotNumber(props: NumberFieldProps) {
  const { label, name, mixed, placeholder, mixedLabel, min, max, step = 1, unit, speed, onChange, onCancel, onInvalid, onDone, onKeyDown: kitKeyDown, onContextMenu, fieldRef, handleRef, disabled, readOnly, testId, uiId, tooltip = 'title', className, data } = props
  const t = useStrings()
  const value = shownValue(props.value, mixed)
  const numbers = useNumbers(props)
  const [typing, setTyping] = useState<string | null>(null)
  const press = useRef<HotPress | null>(null)
  const field = useRef<HTMLInputElement | null>(null)
  const ended = useRef(false)
  const { invalid, flag } = useInvalidMark()
  const latest = useRef({ onChange, onCancel })
  latest.current = { onChange, onCancel }

  // A scrub that outlives its field, or whose field turns disabled, still ends with its final value.
  useEffect(() => () => {
    if (press.current) finishPress(press.current, true)
  }, [])
  useEffect(() => {
    if (disabled && press.current) finishPress(press.current, true)
  }, [disabled])

  useEffect(() => {
    if (typing === null) return
    field.current?.focus()
    field.current?.select()
  }, [typing === null])

  const reading = useRef(0)
  /** Reads `text` and commits what it means; answers whether it read (true while a promise is read). */
  function apply(text: string): boolean {
    const parsed = numbers.read(text)
    if (isPending<number | null>(parsed)) {
      const token = ++reading.current
      void Promise.resolve(parsed).then((read) => {
        if (token === reading.current) settle(text, read)
      })
      return true
    }
    return settle(text, parsed)
  }
  function settle(text: string, parsed: number | null): boolean {
    if (parsed === null) {
      flag()
      onInvalid?.(text)
      return false
    }
    const next = numbers.resolve(parsed)
    if (next !== value) onChange(next, true)
    return true
  }

  useImperativeHandle(handleRef, () => ({
    commit: (text: string) => (readOnly ? false : apply(text)),
    focus: () => {
      if (disabled || readOnly) return
      ended.current = false
      setTyping(numbers.textOf(value))
    },
  }))

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (disabled || readOnly || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    // Escape during a scrub ends it (with its last value; with `onCancel`, back where it began),
    // taken before anything else hears it (a surrounding dialog would cancel).
    const onEscape = (key: KeyboardEvent) => {
      if (key.key !== 'Escape' || key.isComposing || key.keyCode === 229 || press.current !== current) return
      key.preventDefault()
      key.stopPropagation()
      if (latest.current.onCancel) cancelPress(current)
      else finishPress(current, true)
    }
    const current: HotPress = { pointerId: event.pointerId, startX: event.clientX, startValue: value ?? 0, blank: value === null, last: value ?? 0, moved: false, sent: false, element: event.currentTarget, onEscape }
    press.current = current
    window.addEventListener('keydown', onEscape, true)
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    const current = press.current
    if (disabled || !current || current.pointerId !== event.pointerId) return
    // The button is up but no release arrived (it happened outside, or was swallowed): the drag is over.
    if ((event.buttons & 1) === 0) {
      onPointerUp(event, true)
      return
    }
    const dx = event.clientX - current.startX
    if (!current.moved && Math.abs(dx) <= 2) return
    current.moved = true
    // Blank or mixed: nothing to scrub from.
    if (current.blank) return
    const fine = event.metaKey || event.ctrlKey || event.altKey
    const next = numbers.resolve(current.startValue + dx * (speed ?? step) * (event.shiftKey ? 10 : fine ? 0.1 : 1))
    if (next === current.last) return
    current.last = next
    current.sent = true
    onChange(next, false)
  }

  /**
   * Ends a press: on release (`up`), or when the system takes the pointer away (`pointercancel`,
   * lost capture). Every drag that reported a value ends with a final one, even back where it
   * began or cut short, so the caller's drag always closes; only a release without a move opens
   * the field.
   */
  function onPointerUp(event: ReactPointerEvent<HTMLElement>, cancelled: boolean) {
    const current = press.current
    if (!current || current.pointerId !== event.pointerId) return
    finishPress(current, cancelled)
  }

  function releasePress(current: HotPress) {
    press.current = null
    window.removeEventListener('keydown', current.onEscape, true)
    if (current.element.hasPointerCapture?.(current.pointerId)) current.element.releasePointerCapture(current.pointerId)
  }

  function finishPress(current: HotPress, cancelled: boolean) {
    // Let go of where it began: with `onCancel`, no value lands (no undo step). The start is
    // compared at the field's precision (a kit value with more digits than it shows).
    if (current.moved && current.sent && current.last === round(current.startValue, numbers.digits) && latest.current.onCancel) {
      cancelPress(current)
      return
    }
    releasePress(current)
    if (current.moved) {
      if (current.sent) latest.current.onChange(current.last, true)
    } else if (!cancelled && !disabled) {
      ended.current = false
      setTyping(numbers.textOf(value))
    }
  }

  /** Escape with `onCancel`: the scrub ends where it began, and the kit is told. */
  function cancelPress(current: HotPress) {
    releasePress(current)
    if (current.sent) latest.current.onCancel?.()
  }

  function end(commitText: string | null, event?: ReactKeyboardEvent<HTMLInputElement>) {
    if (ended.current) return
    ended.current = true
    setTyping(null)
    if (commitText !== null) apply(commitText)
    onDone?.(event)
  }

  function onKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    kitKeyDown?.(event)
    if (event.defaultPrevented) return
    // Keys that compose text (an input method) are the method's.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter') {
      event.preventDefault()
      end(event.currentTarget.value, event)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      end(null, event)
    }
  }

  function onButtonKey(event: ReactKeyboardEvent<HTMLElement>) {
    if (disabled || readOnly) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      ended.current = false
      setTyping(numbers.textOf(value))
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      // The field's own key: the editor's shortcuts do not see it.
      event.preventDefault()
      event.stopPropagation()
      if (value === null) return
      const next = numbers.resolve(value + (event.key === 'ArrowUp' ? 1 : -1) * step * (event.shiftKey ? 10 : 1))
      if (next !== value) onChange(next, true)
    }
  }

  const mixedText = mixedLabel ?? t('numberFieldMixed')
  const text = props.valueText !== undefined && !mixed ? props.valueText : value === null ? (mixed ? mixedText : (placeholder ?? '–')) : `${numbers.show(value)}${unit ?? ''}`
  return (
    <span
      ref={(element) => setRef(fieldRef, element)}
      className={join('kui-hot-number', className)}
      data-kit-ui-id={uiId}
      data-testid={testId}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      data-invalid={invalid || undefined}
      data-mixed={mixed || undefined}
      data-empty={(value === null && !mixed) || undefined}
      onContextMenu={onContextMenu}
      {...dataAttributes(data)}
    >
      {typing !== null ? (
        <input
          ref={field}
          className="kui-field kui-hot-number-input"
          type="text"
          inputMode="decimal"
          aria-label={name ?? label}
          value={typing}
          onChange={(event) => setTyping(event.target.value)}
          onKeyDown={onKey}
          onBlur={(event) => end(event.currentTarget.value)}
          data-testid={testId ? `${testId}-input` : undefined}
        />
      ) : (
        <span
          className="kui-hot-number-value"
          role="spinbutton"
          tabIndex={disabled ? -1 : 0}
          aria-label={name ?? label}
          aria-valuemin={bound(min)}
          aria-valuemax={bound(max)}
          aria-valuenow={value ?? undefined}
          aria-valuetext={value === null && !mixed ? undefined : text}
          aria-disabled={disabled || undefined}
          aria-readonly={readOnly || undefined}
          title={tooltip === 'none' ? undefined : (name ?? label)}
          data-testid={testId ? `${testId}-value` : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => onPointerUp(event, false)}
          onPointerCancel={(event) => {
            const current = press.current
            if (!current || current.pointerId !== event.pointerId) return
            // Taken away by the system: no value lands (with onCancel the kit is told; without, the value from before).
            if (latest.current.onCancel) cancelPress(current)
            else {
              current.last = current.startValue
              finishPress(current, true)
            }
          }}
          onLostPointerCapture={(event) => onPointerUp(event, true)}
          onKeyDown={onButtonKey}
        >
          {text}
        </span>
      )}
    </span>
  )
}

function BoxedNumberField(props: NumberFieldProps) {
  const {
    label,
    name,
    mixed,
    placeholder,
    mixedLabel,
    min,
    max,
    step = 1,
    unit,
    onChange,
    onCancel,
    onInvalid,
    onDone,
    onRelative,
    disabled,
    readOnly,
    scrubSnap = true,
    blurOnDone,
    width,
    size,
    grip,
    icon: Icon,
    selectOnFocus,
    fineShift,
    wheel,
    testId,
    uiId,
    track,
    onKeyDown: kitKeyDown,
    onContextMenu,
    fieldRef,
    handleRef,
    addon,
    addonShown = 'hover',
    bound: binding,
    lead = true,
    leadScrub = true,
    undoTyping,
    onUndoFallthrough,
    onRedoFallthrough,
    inputTestId,
    inputProps,
    tooltip = 'title',
    leadData,
    data,
    className,
    scrubLock,
    scrubBox,
    fit,
  } = props
  const t = useStrings()
  const value = shownValue(props.value, mixed)
  // A mixed field that acts: a scrub, an arrow, the wheel and relative entries go to `onRelative`.
  const acting = Boolean(mixed && onRelative)
  const relativeOn = props.relative ?? Boolean(onRelative)
  const perPixel = props.pixelsPerStep !== undefined && Number.isFinite(props.pixelsPerStep) && props.pixelsPerStep > 0 ? props.pixelsPerStep : 2
  const numbers = useNumbers(props)
  const { show, resolve, textOf, digits } = numbers
  const [text, setText] = useState(() => textOf(value))
  // With `fit`: the box shows the value shortened while it does not hold the focus.
  const [focused, setFocused] = useState(false)
  // A still press on the box (`scrubBox`) selected the text to type over: selected again after a
  // render that rewrote it (setting an input's value drops its selection), until typing begins.
  const selectPending = useRef(false)
  // With `fit`, the focus swaps the shortened text for the whole one, which drops the selection
  // `selectOnFocus` made: selected again once, after that render.
  const selectFitted = useRef(false)
  useLayoutEffect(() => {
    const fitted = selectFitted.current
    selectFitted.current = false
    if ((selectPending.current || fitted) && document.activeElement === input.current) input.current?.select()
  })
  const editing = useRef(false)
  const drag = useRef<Drag | null>(null)
  const slide = useRef<Slide | null>(null)
  const input = useRef<HTMLInputElement>(null)
  /** The text the box showed when typing began (`undoTyping` puts it back). */
  const typingFrom = useRef('')
  /**
   * `undoTyping="steps"`: this visit's texts, the first what the box showed as it began, and the
   * one shown now; `null` until the box is focused or after a commit or a fall-through (the next
   * change starts it again from what the box shows).
   */
  const history = useRef<{ texts: string[]; at: number } | null>(null)
  const { invalid, flag } = useInvalidMark()
  // The values the arrows or the wheel sent in a quick run of steps, and the `value` the run began
  // from: while `value` is that one or any of them (the kit answering an earlier step late), the
  // next step goes on from the last one sent, not from `value`. `answered` is how far the answers
  // have come (-1: none yet): they come in the order sent, so a `value` from before it is another
  // edit (an undo), as is one that is none of them (a clamp). That, a refusal, or a pause of
  // `ANSWER_MS` ends the run.
  const stepped = useRef<{ from: number; sent: number[]; answered: number; at: number } | null>(null)
  /** Which step of the run `current` answers: -1 the value it began from, null when it is not of the run. */
  const answerOf = (current: number) => {
    const run = stepped.current
    if (!run || Date.now() - run.at >= ANSWER_MS) return null
    if (run.answered < 0 && run.from === current) return -1
    const index = run.sent.indexOf(current, Math.max(run.answered, 0))
    return index < 0 ? null : index
  }
  const pendingRun = (current: number) => (answerOf(current) === null ? null : stepped.current)
  const stepFrom = (current: number) => pendingRun(current)?.sent.at(-1) ?? current
  const noteStep = (from: number, next: number) => {
    const run = pendingRun(from)
    stepped.current = run ? { ...run, sent: [...run.sent, next], at: Date.now() } : { from, sent: [next], answered: -1, at: Date.now() }
  }
  // A commit whose `parse` answered a promise, being read (the latest wins); and the latest typed text being checked.
  const reading = useRef(0)
  const [busy, setBusy] = useState(false)
  const checking = useRef(0)
  const [badEntry, setBadEntry] = useState(false)
  // The slider's value while it is dragged (the caller's `value` may follow a step behind).
  const [sliding, setSliding] = useState<number | null>(null)
  const latest = useRef({ value, mixed, acting, relativeOn, onChange, onCancel, onRelative, onPair: props.onPair, show, textOf, resolve, read: numbers.read, onEntry: props.onEntry })
  latest.current = { value, mixed, acting, relativeOn, onChange, onCancel, onRelative, onPair: props.onPair, show, textOf, resolve, read: numbers.read, onEntry: props.onEntry }

  // A drag in progress is local state too: an external `value` change (another kit, a host undo)
  // must not overwrite the text mid-scrub, only once the gesture ends.
  const shownText = textOf(value)
  const answer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // A new `value` moves the run of steps on, or ends it when it answers none of the steps still out.
  useLayoutEffect(() => {
    const index = value === null ? null : answerOf(value)
    if (index === null) stepped.current = null
    else if (stepped.current) stepped.current.answered = index
  }, [value])
  // Before the browser paints, so a new `value` never shows the old text for a frame.
  useLayoutEffect(() => {
    // The kit's answer to an earlier step of a run still going: the box keeps the run's last value.
    const run = value === null ? null : pendingRun(value)
    if (run && run.answered >= 0 && run.answered < run.sent.length - 1) return
    if (answer.current !== null) clearTimeout(answer.current)
    answer.current = null
    if (editing.current || drag.current || slide.current) return
    setText(shownText)
  }, [shownText])
  useEffect(
    () => () => {
      if (answer.current !== null) clearTimeout(answer.current)
    },
    [],
  )

  /**
   * After a commit the box shows what it sent while the kit answers; once `value` changes it shows
   * that (the effect above), and when no answer has come within `ANSWER_MS`, `value` wins: a kit
   * that refused or clamped by leaving `value` as it was.
   */
  function awaitAnswer() {
    if (answer.current !== null) clearTimeout(answer.current)
    answer.current = setTimeout(() => {
      answer.current = null
      if (editing.current || drag.current || slide.current) return
      setText(latest.current.textOf(latest.current.value))
    }, ANSWER_MS)
  }

  // A gesture that outlives its own field (the host disables it mid-drag) still has to end
  // cleanly: release the pointer, stop scrubbing, and report a final value only if one was
  // already on its way out.
  useEffect(() => {
    if (!disabled) return
    const current = drag.current
    if (!current) return
    endDrag(current)
  }, [disabled])

  /** One step of the arrows or the wheel: from the value the last step sent while the kit answers; on a mixed field that acts, an operation. */
  function stepBy(delta: number, source: 'arrow' | 'wheel', always: boolean) {
    editing.current = false
    if (value === null) {
      setText(textOf(value))
      if (acting) onRelative?.(relativeEdit('+', round(delta, digits), source, '', resolve), true)
      return
    }
    const from = stepFrom(value)
    const next = resolve(from + delta)
    if (!always && next === from) return
    noteStep(value, next)
    setText(show(next))
    const answered = onChange(next, true)
    awaitAnswer()
    if (answered === false) refuseStep(next)
    else if (isPending(answered))
      void Promise.resolve(answered as PromiseLike<unknown>).then(
        (result: unknown) => {
          if (result === false) refuseStep(next)
        },
        () => refuseStep(next),
      )
  }

  /** The kit refused a step of the run still going: the run ends, and the box shows `value` again. */
  function refuseStep(sent: number) {
    if (!stepped.current?.sent.includes(sent)) return
    stepped.current = null
    if (answer.current !== null) clearTimeout(answer.current)
    answer.current = null
    if (editing.current || drag.current || slide.current) return
    setText(latest.current.textOf(latest.current.value))
  }

  // The wheel steps the focused box only when asked (`wheel`); it needs a listener that may
  // prevent the page's scroll, which React's passive wheel handler cannot.
  const onWheelRef = useRef<(event: WheelEvent) => void>(() => undefined)
  onWheelRef.current = (event: WheelEvent) => {
    if (disabled || readOnly || binding || (value === null && !acting) || document.activeElement !== input.current || event.deltaY === 0) return
    event.preventDefault()
    const steps = (event.deltaY < 0 ? 1 : -1) * (event.ctrlKey || event.metaKey ? 10 : 1)
    stepBy(steps * step, 'wheel', false)
  }
  useEffect(() => {
    const element = input.current
    if (!wheel || !element) return undefined
    const onWheel = (event: WheelEvent) => onWheelRef.current(event)
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [wheel, Boolean(binding)])

  /**
   * What a typed entry means, through `parse`: a relative entry (`+10`, `*2`; on a mixed field `-5`
   * too) with `relative`, a value, or two values with `onPair`; null when it does not read.
   */
  function readEntry(raw: string): Maybe<Entry | null> {
    const now = latest.current
    const parts = now.relativeOn && (now.value !== null || now.mixed) ? splitRelative(raw) : null
    if (parts && (parts.op !== '-' || now.mixed)) {
      return then(now.read(parts.rest), (operand): Entry | null => (operand === null ? null : { kind: 'relative', edit: relativeEdit(parts.op, operand, 'type', raw.trim(), now.resolve) }))
    }
    return then(now.read(raw), (whole): Maybe<Entry | null> => {
      if (whole !== null) return { kind: 'value', value: whole }
      const halves = now.onPair ? splitPair(raw) : null
      if (!halves) return null
      return then(now.read(halves[0]), (first): Maybe<Entry | null> => (first === null ? null : then(now.read(halves[1]), (second): Entry | null => (second === null ? null : { kind: 'pair', first, second }))))
    })
  }

  /** The value an entry stands for, for `onEntry`: none for an operation on a mixed field's objects. */
  function entryValue(entry: Entry | null): number | null {
    const now = latest.current
    if (!entry) return null
    if (entry.kind === 'value') return now.resolve(entry.value)
    if (entry.kind === 'pair') return now.resolve(entry.first)
    return now.mixed || now.value === null ? null : entry.edit.apply(now.value)
  }

  /** Tells the kit what the box holds (`onEntry`), and marks it while that does not read (`markInvalid`). */
  function report(text: string, entry: Entry | null, typing: boolean) {
    const unread = entry === null || (entry.kind === 'relative' && Boolean(latest.current.mixed) && !latest.current.onRelative)
    setBadEntry(typing && unread && text.trim() !== '')
    const onEntry = latest.current.onEntry
    if (!onEntry) return
    const extra = entry?.kind === 'relative' && latest.current.mixed ? { relative: entry.edit } : entry?.kind === 'pair' ? { pair: [latest.current.resolve(entry.first), latest.current.resolve(entry.second)] as const } : {}
    onEntry({ text, value: unread ? null : entryValue(entry), typing, ...extra })
  }

  /** Reads what is typed so far, for `onEntry` and `markInvalid`; the latest text wins. */
  function check(text: string) {
    if (!props.onEntry && !props.markInvalid) return
    const token = ++checking.current
    const read = readEntry(text)
    if (!isPending<Entry | null>(read)) {
      report(text, read, true)
      return
    }
    void Promise.resolve(read).then((entry) => {
      if (token === checking.current) report(text, entry, true)
    })
  }

  /** Typing ended with the box showing `text` for `value`. */
  function ended(text: string, value: number | null) {
    checking.current += 1
    if (props.onEntry || badEntry) report(text, value === null ? null : { kind: 'value', value }, false)
  }

  /**
   * Reads `raw` and commits what it means; a text that does not read puts the value back. A
   * `parse` that answers a promise keeps the typed text in the box until it settles.
   */
  function apply(raw: string): boolean {
    const entry = readEntry(raw)
    const token = ++reading.current
    if (isPending<Entry | null>(entry)) {
      setText(raw)
      setBusy(true)
      void Promise.resolve(entry).then((read) => {
        if (token !== reading.current) return
        setBusy(false)
        settle(raw, read)
      })
      return true
    }
    setBusy(false)
    return settle(raw, entry)
  }

  function settle(raw: string, entry: Entry | null): boolean {
    const now = latest.current
    // An operation for each object of a mixed field needs `onRelative` to reach them.
    if (entry === null || (entry.kind === 'relative' && now.mixed && !now.onRelative)) {
      // A word the kit takes (`onTextEntry`): not a bad entry; the kit's value and text answer it.
      if (entry === null && props.onTextEntry?.(raw)) {
        if (!editing.current) setText(raw)
        awaitAnswer()
        ended(raw, now.value)
        return true
      }
      if (!editing.current) setText(now.textOf(now.value))
      flag()
      onInvalid?.(raw)
      ended(now.textOf(now.value), now.value)
      return false
    }
    if (entry.kind === 'pair') {
      const first = now.resolve(entry.first)
      if (!editing.current) setText(now.show(first))
      now.onPair?.(first, now.resolve(entry.second))
      awaitAnswer()
      ended(now.show(first), first)
      return true
    }
    if (entry.kind === 'relative' && (now.mixed || now.value === null)) {
      if (!editing.current) setText(now.textOf(now.value))
      now.onRelative?.(entry.edit, true)
      ended(now.textOf(now.value), now.value)
      return true
    }
    const next = entry.kind === 'relative' ? entry.edit.apply(now.value as number) : now.resolve(entry.value)
    if (!editing.current) setText(now.show(next))
    if (next !== now.value) {
      const before = now.value
      const answered = now.onChange(next, true)
      // Refused: the box shows the kit's value again, not the refused text.
      const showValue = () => {
        if (!editing.current) setText(latest.current.textOf(latest.current.value))
      }
      if (answered === false) showValue()
      else if (isPending(answered))
        void Promise.resolve(answered as PromiseLike<unknown>).then(
          (result: unknown) => {
            if (result === false || latest.current.value === before) showValue()
          },
          () => showValue(),
        )
      else awaitAnswer()
    }
    ended(now.show(next), next)
    return true
  }

  useImperativeHandle(handleRef, () => ({
    commit: (raw: string) => {
      if (readOnly) return false
      editing.current = false
      return apply(raw)
    },
    focus: () => {
      input.current?.focus()
      input.current?.select()
    },
  }))

  /** Ends the Pointer Lock of a scrub, and gives back one the browser grants after it ended (WebKit can). */
  function releaseLock(current: Drag) {
    if (!scrubLock) return
    unlockPointer(current.element)
    if (typeof document === 'undefined') return
    const late = () => {
      if (drag.current !== current) unlockPointer(current.element)
    }
    document.addEventListener('pointerlockchange', late)
    setTimeout(() => document.removeEventListener('pointerlockchange', late), ANSWER_MS)
  }

  /**
   * Ends a drag: one final value when it sent a preview, whatever the `value` passed in shows now
   * (a kit previewing live already shows it) and also back where it began; nothing otherwise.
   */
  function endDrag(current: Drag) {
    drag.current = null
    if (current.onEscape) window.removeEventListener('keydown', current.onEscape, true)
    current.element.releasePointerCapture?.(current.pointerId)
    releaseLock(current)
    const now = latest.current
    if (current.sent && current.relative) {
      setText(now.textOf(now.value))
      now.onRelative?.(relativeEdit('+', current.last, 'scrub', '', now.resolve), true)
    } else if (current.sent) {
      setText(now.show(current.last))
      now.onChange(current.last, true)
      awaitAnswer()
    } else {
      setText(now.textOf(now.value))
    }
  }

  /** Escape during a drag, with `onCancel`: the value from before the drag, and the kit told. */
  function cancelDrag(current: Drag) {
    drag.current = null
    if (current.onEscape) window.removeEventListener('keydown', current.onEscape, true)
    current.element.releasePointerCapture?.(current.pointerId)
    releaseLock(current)
    setText(current.relative ? latest.current.textOf(latest.current.value) : latest.current.textOf(current.startValue))
    if (current.sent) latest.current.onCancel?.()
  }

  function commit(raw: string) {
    // An entry left as it shows (the value rounded for display, or a blank box) changes nothing.
    if (raw === textOf(value)) {
      setText(raw)
      ended(raw, value)
      return
    }
    // An empty entry that means something (`onEmpty`): Automatic, not a bad entry.
    if (raw.trim() === '' && props.onEmpty) {
      setText('')
      ended('', null)
      props.onEmpty()
      return
    }
    apply(raw)
  }

  function onInput(event: ChangeEvent<HTMLInputElement>) {
    if (disabled || readOnly) return
    selectPending.current = false
    if (undoTyping === 'steps') {
      const now = history.current ?? { texts: [text], at: 0 }
      history.current = { texts: [...now.texts.slice(0, now.at + 1), event.target.value], at: now.at + 1 }
    }
    if (!editing.current) typingFrom.current = text
    editing.current = true
    setText(event.target.value)
    check(event.target.value)
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (disabled) return
    kitKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    const mod = event.ctrlKey || event.metaKey
    const letter = event.key.toLowerCase()
    if (undoTyping === 'steps' && mod && !event.altKey && (letter === 'z' || (letter === 'y' && event.ctrlKey && !event.metaKey && !event.shiftKey))) {
      stepTyping(letter === 'y' || event.shiftKey ? 1 : -1, event)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      editing.current = false
      history.current = null
      if (!readOnly) commit(text)
      done(event)
    } else if (readOnly) {
      if (event.key === 'Escape') done(event)
      // A read-only box steps nothing; its arrows stay out of the editor's shortcuts as before.
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') event.preventDefault()
    } else if (event.key === 'Escape') {
      // Escape reverts typed text, and keeps the key only then: with nothing to revert it is the
      // page's (a dialog's Cancel).
      if (text !== textOf(value)) event.preventDefault()
      history.current = null
      editing.current = false
      setText(textOf(value))
      ended(textOf(value), value)
      done(event)
    } else if (undoTyping && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z') {
      // This visit's typing first; with none, the editor's Undo hears the key.
      if (!editing.current || text === typingFrom.current) {
        if (!onUndoFallthrough) return
        event.preventDefault()
        event.stopPropagation()
        onUndoFallthrough()
        return
      }
      event.preventDefault()
      event.stopPropagation()
      editing.current = false
      setText(typingFrom.current)
      check(typingFrom.current)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      // Blank, or mixed without `onRelative`: no value to step from.
      if (value === null && !acting) return
      stepBy((event.key === 'ArrowUp' ? 1 : -1) * step * (event.shiftKey ? 10 : 1), 'arrow', true)
    }
  }

  /** Typing ended with Enter or Escape: leave the box with `blurOnDone`, then tell the kit. */
  function done(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (blurOnDone) {
      // The commit or the put-back is done: the blur that follows commits nothing more.
      editing.current = false
      event.currentTarget.blur()
    }
    onDone?.(event)
  }

  /** `undoTyping="steps"`: one change back (`-1`) or forward (`1`); past either end, the editor's Undo or Redo. */
  function stepTyping(by: -1 | 1, event: ReactKeyboardEvent<HTMLInputElement>) {
    const now = history.current ?? { texts: [text], at: 0 }
    const to = now.at + by
    if (to >= 0 && to < now.texts.length) {
      event.preventDefault()
      event.stopPropagation()
      history.current = { texts: now.texts, at: to }
      const next = now.texts[to]
      // Back where the visit began: nothing typed, a blur commits nothing.
      editing.current = to > 0
      if (!editing.current) typingFrom.current = next
      setText(next)
      check(next)
      return
    }
    // Redo at the end of what was typed keeps the key: there is typing, nothing to redo.
    if (by === 1 && now.texts.length > 1) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    // Nothing of this visit left: the box shows the value, and the key is the editor's.
    editing.current = false
    history.current = null
    setText(textOf(value))
    const fallthrough = by < 0 ? onUndoFallthrough : onRedoFallthrough
    if (!fallthrough) return
    event.preventDefault()
    event.stopPropagation()
    fallthrough()
  }

  // `undoTyping="steps"`: the browser's own text history (its Edit menu, a gesture) is never used.
  useEffect(() => {
    const element = input.current
    if (undoTyping !== 'steps' || !element) return undefined
    const refuse = (event: InputEvent) => {
      if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') event.preventDefault()
    }
    element.addEventListener('beforeinput', refuse)
    return () => element.removeEventListener('beforeinput', refuse)
  }, [undoTyping, binding])

  function onBlur() {
    history.current = null
    if (disabled || !editing.current) return
    editing.current = false
    commit(text)
  }

  /** Moves the drag on by `event`: from its position, or under the Pointer Lock by its movement. */
  function travel(current: Drag, event: { clientX: number; movementX?: number }) {
    if (!scrubLock) {
      current.offset = event.clientX - current.startX
      return
    }
    // Under the lock the position stays put and only the movement tells; the event the lock began
    // or ended on measures from somewhere else, so it moves nothing.
    const locked = typeof document !== 'undefined' && document.pointerLockElement === current.element
    const changed = locked !== current.locked
    current.locked = locked
    // (WebKit leaves `movementX` at 0 for some pointer sources: then the position, as unlocked.)
    const dx = changed ? 0 : locked ? event.movementX || event.clientX - current.lastX : event.clientX - current.lastX
    current.lastX = event.clientX
    current.offset += dx
  }

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    // Only the primary button scrubs (the right one is the kit's menu, the middle one the page's).
    if (disabled || readOnly || binding || event.button !== 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const relative = value === null && acting
    const current: Drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      offset: 0,
      locked: false,
      startValue: value ?? 0,
      blank: value === null && !relative,
      relative,
      last: value ?? 0,
      sent: false,
      moved: false,
      element: event.currentTarget,
      onEscape: null,
    }
    if (onCancel) {
      // Taken before anything else hears it (a surrounding dialog would cancel).
      current.onEscape = (key: KeyboardEvent) => {
        if (key.key !== 'Escape' || key.isComposing || drag.current !== current) return
        key.preventDefault()
        key.stopPropagation()
        cancelDrag(current)
      }
      window.addEventListener('keydown', current.onEscape, true)
    }
    drag.current = current
  }

  /** The value a scrub has reached; a mixed field's scrub: its offset in value units. */
  function scrubbed(event: ReactPointerEvent<HTMLElement>, current: Drag): number {
    const steps = current.offset / perPixel
    const moved = steps * step * dragMultiplier(event, fineShift)
    // Ctrl or Cmd: whole tens of steps (1 m, 10°, 1.0).
    const coarse = step * 10
    const snap = scrubSnap && (event.ctrlKey || event.metaKey)
    if (current.relative) return round(snap ? Math.round(moved / coarse) * coarse : moved, digits)
    const raw = current.startValue + moved
    return resolve(snap ? Math.round(raw / coarse) * coarse : raw)
  }

  /** A scrub's new value: a preview of it, or of a mixed field's offset (shown signed in the box). */
  function preview(current: Drag, next: number) {
    current.last = next
    current.sent = true
    if (current.relative) {
      setText(next > 0 ? `+${show(next)}` : show(next))
      onRelative?.(relativeEdit('+', next, 'scrub', '', resolve), false)
    } else {
      setText(show(next))
      onChange(next, false)
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (disabled) return
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    travel(current, event)
    // Two pixels either way are still a click; blank or mixed, there is nothing to scrub from.
    if (!current.moved && Math.abs(current.offset) <= 2) return
    if (!current.moved && scrubLock) lockPointer(current.element)
    current.moved = true
    if (current.blank) return
    const next = scrubbed(event, current)
    // Only a new value is a preview (the first one: not the value the drag began at).
    if (next === current.last) return
    preview(current, next)
  }

  function onPointerUp(event: ReactPointerEvent<HTMLElement>) {
    if (disabled) return
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    travel(current, event)
    if (Math.abs(current.offset) > 2) current.moved = true
    const still = !current.moved
    if (current.moved && !current.blank) {
      // Where the release is (a modifier let go of, a move that never arrived) is the final value.
      const next = scrubbed(event, current)
      if (next !== current.last) {
        current.last = next
        current.sent = true
      }
    }
    // Let go of where it began: with `onCancel`, no value lands (no undo step).
    // At the field's precision: a kit value with more digits than it shows (256.692913 shown as 256.6929).
    if (current.sent && onCancel && current.last === (current.relative ? 0 : round(current.startValue, numbers.digits))) {
      cancelDrag(current)
      return
    }
    endDrag(current)
    // A press on the label let go of without moving types into the box.
    if (still && selectOnFocus) {
      input.current?.focus()
      input.current?.select()
    }
  }

  /**
   * The system took the pointer away (`pointercancel`: a touch turned into a scroll, a system
   * gesture): the drag lands no value. With `onCancel` it is told; without, the value from before
   * the drag is the final one.
   */
  function onPointerCancelled(event: ReactPointerEvent<HTMLElement>) {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    if (current.sent && onCancel) {
      cancelDrag(current)
      return
    }
    current.last = current.relative ? 0 : current.startValue
    endDrag(current)
  }

  /** The value at `clientX` on the slider's track. */
  // The track's range: both bounds, finite.
  const low = bound(min) ?? 0
  const high = bound(max) ?? 0
  const ranged = bound(min) !== undefined && bound(max) !== undefined && high > low
  function slid(clientX: number, element: HTMLDivElement): number | null {
    if (!ranged) return null
    const box = element.getBoundingClientRect()
    const fraction = box.width > 0 ? clamp((clientX - box.left) / box.width, 0, 1) : 0
    return resolve(low + fraction * (high - low))
  }

  function slideTo(next: number | null, current: Slide) {
    if (next === null) return
    current.last = next
    setSliding(next)
    setText(show(next))
    if (next !== value || current.sent) {
      current.sent = true
      onChange(next, false)
    }
  }

  function onSlideDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (disabled || readOnly || event.button !== 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const current: Slide = { pointerId: event.pointerId, from: value, last: value, sent: false, element: event.currentTarget }
    // A track with no range has nowhere to slide to.
    if (!ranged) return
    slide.current = current
    slideTo(slid(event.clientX, current.element), current)
  }

  function onSlideMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = slide.current
    if (disabled || !current || current.pointerId !== event.pointerId) return
    slideTo(slid(event.clientX, current.element), current)
  }

  function onSlideUp(event: ReactPointerEvent<HTMLDivElement>, cancelled = false) {
    const current = slide.current
    if (!current || current.pointerId !== event.pointerId) return
    slide.current = null
    setSliding(null)
    current.element.releasePointerCapture?.(current.pointerId)
    // Taken away by the system, or let go of where it began: no value lands (see `onCancel`).
    if (current.sent && (cancelled || current.last === current.from)) {
      if (onCancel) {
        setText(textOf(current.from))
        onCancel()
        return
      }
      if (cancelled) current.last = current.from
    }
    if (current.sent && current.last !== null) {
      setText(show(current.last))
      onChange(current.last, true)
      awaitAnswer()
    } else setText(textOf(value))
  }

  function onSlideKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (disabled || readOnly) return
    const delta = step * (event.shiftKey ? 10 : 1)
    const keys: Record<string, number | null> = {
      ArrowRight: value === null ? null : value + delta,
      ArrowUp: value === null ? null : value + delta,
      ArrowLeft: value === null ? null : value - delta,
      ArrowDown: value === null ? null : value - delta,
      Home: bound(min) ?? null,
      End: bound(max) ?? null,
    }
    if (!(event.key in keys)) return
    event.preventDefault()
    const target = keys[event.key]
    if (target === null) return
    const next = resolve(target)
    setText(show(next))
    if (next !== value) {
      onChange(next, true)
      awaitAnswer()
    }
  }

  /** A press on the box (`scrubBox`): a scrub once it drags, typing when let go of without one. */
  function boxDown(event: ReactPointerEvent<HTMLInputElement>) {
    // A box being typed in keeps its presses for selecting text.
    if (disabled || readOnly || event.button !== 0 || document.activeElement === event.currentTarget) return
    event.preventDefault()
    onPointerDown(event)
  }
  function boxUp(event: ReactPointerEvent<HTMLInputElement>) {
    const current = drag.current
    onPointerUp(event)
    if (!current || current.moved || current.pointerId !== event.pointerId) return
    event.currentTarget.focus()
    event.currentTarget.select()
    selectPending.current = true
  }

  const titles = tooltip !== 'none'
  const fieldName = name ?? label
  const shortened = fit !== undefined && !focused && !editing.current && fitted(text, fit) !== text ? fitted(text, fit) : null
  const mixedText = mixedLabel ?? t('numberFieldMixed')
  const valueText = props.valueText !== undefined && !mixed ? props.valueText : value === null ? (mixed ? mixedText : undefined) : unit ? `${show(value)} ${unit}` : show(value)
  const scrubLabel = (labelClass: string) => (
    <span
      className={grip ? `${labelClass} kui-number-field-grip` : labelClass}
      data-testid={testId ? `${testId}-label` : undefined}
      aria-hidden="true"
      title={titles && (grip || Icon) ? label : undefined}
      data-scrub={(acting && leadScrub && !readOnly) || undefined}
      data-static={leadScrub ? undefined : true}
      onPointerDown={leadScrub ? onPointerDown : undefined}
      onPointerMove={leadScrub ? onPointerMove : undefined}
      onPointerUp={leadScrub ? onPointerUp : undefined}
      onPointerCancel={leadScrub ? onPointerCancelled : undefined}
      // A lead that does not scrub is the box's label: a press on it moves into the box.
      onMouseDown={leadScrub ? undefined : (event) => event.preventDefault()}
      onClick={
        leadScrub
          ? undefined
          : () => {
              if (disabled || binding) return
              input.current?.focus()
              if (selectOnFocus) input.current?.select()
            }
      }
      {...dataAttributes(leadData)}
    >
      {grip ? <GripVerticalIcon size={12} strokeWidth={ICON_STROKE} /> : Icon ? <Icon size={14} strokeWidth={ICON_STROKE} /> : label}
    </span>
  )
  const detachLabel = binding?.detachLabel ?? t('numberFieldDetach')
  const chip = binding ? (
    <>
      <button
        type="button"
        className="kui-number-field-bound"
        aria-label={`${fieldName}: ${binding.label}`}
        title={titles ? (binding.title ?? binding.label) : undefined}
        disabled={disabled}
        onClick={binding.onClick}
        data-testid={testId ? `${testId}-bound` : undefined}
        {...dataAttributes(binding.data)}
      >
        {binding.label}
      </button>
      {binding.onDetach ? (
        <button
          type="button"
          className="kui-number-field-detach"
          aria-label={detachLabel}
          title={titles ? detachLabel : undefined}
          disabled={disabled}
          onClick={binding.onDetach}
          data-testid={testId ? `${testId}-detach` : undefined}
          {...dataAttributes(binding.detachData)}
        >
          <UnlinkIcon size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      ) : null}
    </>
  ) : null
  const field = (
    <div
      ref={track ? undefined : (element) => setRef(fieldRef, element)}
      className={track ? 'kui-number-field' : join('kui-number-field', className)}
      data-kit-ui-id={track ? undefined : uiId}
      data-testid={track ? undefined : testId}
      data-size={track ? undefined : size}
      data-invalid={invalid || undefined}
      data-mixed={mixed || undefined}
      data-empty={(value === null && !mixed) || undefined}
      data-readonly={readOnly || undefined}
      data-bound={binding ? true : undefined}
      data-scrub-box={(scrubBox && !readOnly) || undefined}
      title={track || !titles ? undefined : name}
      style={width && !track ? { width } : undefined}
      onContextMenu={track ? undefined : onContextMenu}
      {...(track ? undefined : dataAttributes(data))}
    >
      {track || !lead ? null : scrubLabel('kui-number-field-label')}
      {chip ?? (
        <input
          {...inputProps}
          ref={input}
          className="kui-field kui-number-field-input"
          type="text"
          inputMode="decimal"
          role="spinbutton"
          aria-label={fieldName}
          aria-valuemin={bound(min)}
          aria-valuemax={bound(max)}
          aria-valuenow={value ?? undefined}
          aria-valuetext={valueText}
          aria-invalid={invalid || (props.markInvalid && badEntry) || undefined}
          aria-busy={busy || undefined}
          data-entry-invalid={(props.markInvalid && badEntry) || undefined}
          placeholder={value === null ? (mixed ? mixedText : (placeholder ?? inputProps?.placeholder)) : inputProps?.placeholder}
          value={shortened ?? text}
          title={shortened !== null && titles ? `${fieldName}: ${text}` : inputProps?.title}
          data-value={fit !== undefined ? text : undefined}
          data-testid={inputTestId}
          disabled={disabled}
          readOnly={readOnly || undefined}
          onChange={onInput}
          onKeyDown={onKeyDown}
          onBlur={() => {
            selectPending.current = false
            if (fit !== undefined) setFocused(false)
            onBlur()
          }}
          onFocus={
            selectOnFocus || fit !== undefined || undoTyping === 'steps'
              ? (event) => {
                  // A visit begins: its typing history starts from what the box shows.
                  if (undoTyping === 'steps') history.current = null
                  if (fit !== undefined) {
                    setFocused(true)
                    if (selectOnFocus && shortened !== null) selectFitted.current = true
                  }
                  if (selectOnFocus) event.currentTarget.select()
                }
              : undefined
          }
          // A click places the caret after the focus selected the text: keep the selection.
          onMouseUp={selectOnFocus ? (event) => event.preventDefault() : undefined}
          onPointerDown={scrubBox ? boxDown : undefined}
          onPointerMove={scrubBox ? onPointerMove : undefined}
          onPointerUp={scrubBox ? boxUp : undefined}
          onPointerCancel={scrubBox ? onPointerCancelled : undefined}
        />
      )}
      {unit && !binding ? <span className="kui-number-field-unit">{unit}</span> : null}
      {addon && !binding ? (
        <span className="kui-number-field-addon" data-shown={addonShown}>
          {addon}
        </span>
      ) : null}
    </div>
  )
  if (!track) return field
  const shown = sliding ?? value
  const fraction = ranged && shown !== null ? clamp((shown - low) / (high - low), 0, 1) : 0
  return (
    <div
      ref={(element) => setRef(fieldRef, element)}
      className={join('kui-slider-row', className)}
      data-kit-ui-id={uiId}
      data-testid={testId}
      title={titles ? name : undefined}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      style={width ? { width } : undefined}
      onContextMenu={onContextMenu}
      {...dataAttributes(data)}
    >
      <div className="kui-slider-row-head">
        {scrubLabel('kui-slider-row-label')}
        {field}
      </div>
      <div
        className="kui-slider"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={fieldName}
        aria-valuemin={bound(min)}
        aria-valuemax={bound(max)}
        aria-valuenow={shown ?? undefined}
        aria-valuetext={valueText}
        aria-disabled={disabled || undefined}
        aria-readonly={readOnly || undefined}
        onPointerDown={onSlideDown}
        onPointerMove={onSlideMove}
        onPointerUp={onSlideUp}
        onPointerCancel={(event) => onSlideUp(event, true)}
        onKeyDown={onSlideKey}
        data-testid={testId ? `${testId}-track` : undefined}
      >
        <span className="kui-slider-fill" style={{ width: `${fraction * 100}%` }} />
        <span className="kui-slider-knob" style={{ left: `${fraction * 100}%` }} />
      </div>
    </div>
  )
}

type Token = { kind: 'number'; value: number } | { kind: 'unit'; name: string } | { kind: 'op'; op: string } | { kind: 'percent' }

function tokenize(text: string): Token[] | null {
  const out: Token[] = []
  let at = 0
  while (at < text.length) {
    const rest = text.slice(at)
    const space = /^\s+/.exec(rest)
    if (space) {
      at += space[0].length
      continue
    }
    const number = /^(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?/.exec(rest)
    if (number) {
      const value = Number(number[0].replace(',', '.'))
      if (!Number.isFinite(value)) return null
      out.push({ kind: 'number', value })
      at += number[0].length
      continue
    }
    const word = /^(?:[\p{L}]+|[°%"'′″µ])/u.exec(rest)
    if (word) {
      out.push({ kind: 'unit', name: word[0].toLowerCase() })
      at += word[0].length
      continue
    }
    if ('+-*/()×÷'.includes(rest[0])) {
      out.push({ kind: 'op', op: rest[0] === '×' ? '*' : rest[0] === '÷' ? '/' : rest[0] })
      at += 1
      continue
    }
    return null
  }
  return out
}

/** How `parseNumberExpression` reads an entry for one field. */
export type NumberExpressionOptions = {
  /**
   * The field's own unit, as it shows it (`mm`, `°`, `px`). When it is one of `units`, the answer
   * is in it, so the sizes in `units` may be given in any one common unit (metres for every length
   * field, millimetre ones too). When it is not (a suffix such as `px`), it is read only after
   * the whole entry, as the field shows it, and is no unit to convert.
   */
  unit?: string
  /**
   * What a `%` means where `units` does not name it (and it is not the field's own unit): a
   * percentage of this value, the field's current one (`50%` of 80 is 40), as a design tool reads
   * it. Without it such a `%` does not read.
   */
  base?: number
}

/**
 * Reads a typed number with arithmetic and units, for a `NumberField`'s `parse`: numbers (a dot or
 * comma decimal), `+ - * /` (also `×`, `÷`, and `x` between two numbers when no unit is called
 * `x`: `10x2`), brackets, and a unit after a number or a bracket, from `units`: each
 * unit's size (`{ mm: 0.1, cm: 1, in: 2.54 }` for a field in centimetres; with `options.unit`, in
 * any common unit; names are matched without case). A number without a unit is in the first unit
 * the entry names, as Blender reads it (`2 + 2mm` is 4 mm), or in the field's unit when it names
 * none; units written one after the other add up (`1m 50cm`, and `-1m 50cm` is minus both).
 * Anything else (an unknown unit, a dangling operator, a division by zero) does not read: `null`.
 * It evaluates nothing but this grammar (no `eval`).
 *
 * ```ts
 * parseNumberExpression('1+1') // 2
 * parseNumberExpression('50cm', { cm: 0.01, m: 1 }) // 0.5 (a field in metres)
 * parseNumberExpression('2 + 2mm', { mm: 0.001, m: 1 }) // 0.004
 * parseNumberExpression('5cm', { mm: 0.001, cm: 0.01, m: 1 }, { unit: 'mm' }) // 50
 * parseNumberExpression('10×2') // 20
 * parseNumberExpression('50%', {}, { unit: 'px', base: 80 }) // 40
 * ```
 */
export function parseNumberExpression(text: string, units: Readonly<Record<string, number>> = {}, options: NumberExpressionOptions = {}): number | null {
  const scale = new Map(Object.entries(units).map(([name, size]) => [name.toLowerCase(), size]))
  const own = options.unit?.trim() ?? ''
  const ownSize = own ? scale.get(own.toLowerCase()) : undefined
  let source = text.trim()
  // A suffix that is no unit to convert is the field's own: only after the whole entry.
  if (own && ownSize === undefined && source.toLowerCase().endsWith(own.toLowerCase())) source = source.slice(0, -own.length)
  const read = tokenize(source)
  if (!read || read.length === 0) return null
  // `x` between two terms is a times sign when no unit is called `x`; `%` that is no unit is a
  // percentage of `base`.
  const tokens = read.map((token, index): Token => {
    if (token.kind !== 'unit' || scale.has(token.name)) return token
    const next = read[index + 1]
    if (token.name === 'x' && index > 0 && (next?.kind === 'number' || (next?.kind === 'op' && next.op === '('))) return { kind: 'op', op: '*' }
    if (token.name === '%' && options.base !== undefined && Number.isFinite(options.base)) return { kind: 'percent' }
    return token
  })
  // The unit a bare number is in: the first one named, else the field's.
  const named = tokens.find((token): token is Extract<Token, { kind: 'unit' }> => token.kind === 'unit')
  const reference = named ? scale.get(named.name) : (ownSize ?? 1)
  if (reference === undefined || reference === 0) return null
  let at = 0
  let depth = 0
  const peek = () => tokens[at]
  const isOp = (op: string) => {
    const token = peek()
    return token?.kind === 'op' && token.op === op
  }
  const bracket = (): number | null => {
    if (++depth > 32) return null
    at += 1
    const inner = sum()
    depth -= 1
    if (inner === null || !isOp(')')) return null
    at += 1
    return inner
  }
  // A number or a bracket and its unit, then more of them (`1m 50cm`), added up.
  const quantities = (): number | null => {
    let total = 0
    let first = true
    for (;;) {
      const token = peek()
      let value: number | null
      if (token?.kind === 'number') {
        at += 1
        value = token.value
      } else if (first && isOp('(')) value = bracket()
      else return first ? null : total
      if (value === null) return null
      const unit = peek()
      if (unit?.kind === 'percent') {
        // A percentage of the field's value, in the unit the entry is read in.
        at += 1
        return first ? ((value / 100) * (options.base as number) * (ownSize ?? 1)) / reference : null
      }
      if (unit?.kind === 'unit') {
        const size = scale.get(unit.name)
        if (size === undefined) return null
        value *= size / reference
        at += 1
      } else if (!first) return null
      total += value
      // A term without a unit ends the run; one with a unit may be followed by another.
      if (unit?.kind !== 'unit') return total
      first = false
    }
  }
  const unary = (): number | null => {
    if (isOp('-') || isOp('+')) {
      const negative = isOp('-')
      if (++depth > 32) return null
      at += 1
      const inner = unary()
      depth -= 1
      return inner === null ? null : negative ? -inner : inner
    }
    return quantities()
  }
  const product = (): number | null => {
    let left = unary()
    while (left !== null && (isOp('*') || isOp('/'))) {
      const divide = isOp('/')
      at += 1
      const right = unary()
      if (right === null || (divide && right === 0)) return null
      left = divide ? left / right : left * right
    }
    return left
  }
  const sum = (): number | null => {
    let left = product()
    while (left !== null && (isOp('+') || isOp('-'))) {
      const minus = isOp('-')
      at += 1
      const right = product()
      if (right === null) return null
      left = minus ? left - right : left + right
    }
    return left
  }
  const value = sum()
  if (value === null || at !== tokens.length) return null
  const result = (value * reference) / (ownSize ?? 1)
  return Number.isFinite(result) ? result : null
}

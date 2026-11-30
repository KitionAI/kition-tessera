/** @jsxRuntime automatic */
/**
 * Small controls for a tool's options bar (or any toolbar row): a check box, a drop-down choice,
 * segmented icon buttons of which one is pressed, a hairline separator, and a muted hint. Styled
 * only through the Kit UI protocol's theme tokens (styles.css); a kit wraps one in `KitElement`
 * when it is a declared element.
 */
import { forwardRef, useLayoutEffect, useRef, type InputHTMLAttributes, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import type { IconComponent } from './icon'
import { IconButton, type ControlSize, type IconButtonSize, type TooltipMode } from './ui'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'checked' | 'defaultChecked' | 'onChange' | 'children'> & {
  /**
   * The text beside the box. Without it the box stands alone (a cell of a node or a table row):
   * give it an `aria-label` (or `aria-labelledby`) for its name.
   */
  label?: ReactNode
  /** On or off, when the screen holds it (with `onChange`); optional inside a `FormItem` (`valuePropName="checked"`), which supplies it. Off without it, unless `defaultChecked` is given. */
  checked?: boolean
  /** Uncontrolled use: the box starts on or off and keeps its own state (`checked` absent). */
  defaultChecked?: boolean
  disabled?: boolean
  onChange?: (checked: boolean) => void
  /** The test id of the check box itself (the `input`). */
  testId?: string
  id?: string
  /** Classes for the label around the box (layout: margins, width). */
  className?: string
  /** Its row height and box size on the control scale (`ControlSize`); without it the platform's box in the line's height. */
  size?: ControlSize
  /**
   * The mixed state (several selected objects, some on and some off): the box draws a dash, and
   * assistive technology hears "mixed" (the input's `indeterminate`; `data-indeterminate` on the
   * label). A click turns it on, as the platform's box does, and calls `onChange(true)`; the box
   * stays mixed while this stays true.
   */
  indeterminate?: boolean
  /**
   * The tooltip of the whole control, box and label (a disabled option's reason), on the label
   * around them. A `title` goes on the box alone.
   */
  labelTitle?: string
}

/**
 * A check box with its label, or alone. The ref, `aria-*`, `name`, `title`, `data-*` and
 * handlers other than `onChange` go on the `input`.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, checked, defaultChecked, disabled, onChange, testId, id, className, size, indeterminate, labelTitle, ...props }, ref) {
  // Controlled unless `defaultChecked` is given: a box given neither stays off, as it always has.
  const state = defaultChecked !== undefined && checked === undefined ? { defaultChecked } : { checked: checked ?? false }
  const own = useRef<HTMLInputElement | null>(null)
  // `indeterminate` is a property of the input, not an attribute: set it after every render.
  useLayoutEffect(() => {
    if (own.current) own.current.indeterminate = indeterminate === true
  })
  return (
    <label className={className ? `kui-checkbox ${className}` : 'kui-checkbox'} data-disabled={disabled || undefined} data-size={size} data-indeterminate={indeterminate || undefined} title={labelTitle}>
      <input
        ref={(element) => {
          own.current = element
          if (typeof ref === 'function') ref(element)
          else if (ref) ref.current = element
        }}
        id={id}
        type="checkbox"
        {...state}
        disabled={disabled}
        onChange={(event) => {
          // The platform cleared the mixed state on the click; it is the screen's to clear.
          event.currentTarget.indeterminate = indeterminate === true
          onChange?.(event.target.checked)
        }}
        data-testid={testId}
        {...props}
      />
      {label}
    </label>
  )
})

export type ChoiceProps<V extends string> = {
  label: string
  /** Draws no visible label (the drop-down still has `label` as its name). */
  quiet?: boolean
  value: V
  choices: readonly (readonly [V, string])[]
  disabled?: boolean
  onChange: (value: V) => void
  testId?: string
  /** The drop-down's width (a number is px); by default as wide as its longest choice, at most 180px. */
  width?: number | string
}

/** A drop-down choice with its label before it. */
export function Choice<V extends string>({ label, quiet, value, choices, disabled, onChange, testId, width }: ChoiceProps<V>) {
  return (
    <label className="kui-choice">
      {quiet ? null : <span>{label}</span>}
      <select className="kui-field" value={value} disabled={disabled} aria-label={label} onChange={(event) => onChange(event.target.value as V)} data-testid={testId} style={width === undefined ? undefined : { width, maxWidth: 'none' }}>
        {choices.map(([choice, text]) => (
          <option key={choice} value={choice}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}

/** A segment: an icon button named by `label`, or, without `icon`, a button showing `label`. */
export type Segment<V extends string> = {
  value: V
  icon?: IconComponent
  label: string
  /**
   * Its accessible name, when that is not its visible text (`label`): "Align left" for a text cell
   * showing "L", "Last 24 hours" for "24h". An icon cell's name is `label` either way.
   */
  name?: string
  /** This cell's width in px (over the group's `cellWidth`). */
  width?: number
  /** This cell alone cannot be pressed. */
  disabled?: boolean
  /** This cell's test id, over `${testId}-${value}`. */
  testId?: string
  /** `data-*` on this cell, named without the prefix: `{ tip: 'Align left' }` is `data-tip="Align left"` (a kit's own tooltip). */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
}

/** A segment's `data` as attributes. */
function segmentData(data: Segment<string>['data']): Record<string, string | number | boolean | undefined> | undefined {
  if (!data) return undefined
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [`data-${name}`, value]))
}

export type SegmentedProps<V extends string> = {
  /** The group's accessible name (for example "Selection mode"). */
  label: string
  /** The pressed segment's value; `null` presses none (a mixed selection, nothing chosen yet). */
  value: V | null
  segments: readonly Segment<V>[]
  disabled?: boolean
  onChange: (value: V) => void
  /** Each button's test id is `${testId}-${value}`. */
  testId?: string
  /** The group's own test id. */
  groupTestId?: string
  /** The icon cells' box (`IconButtonSize`) and the text cells' height; `xs` (28px) by default. */
  size?: IconButtonSize
  /** Every cell's width in px (an icon cell wider than its box, text cells of one width). */
  cellWidth?: number
  /** The group fills its row and the cells share it equally (two or three words across a panel). */
  fill?: boolean
  /** The icon cells' tooltips: `title` (the platform's, the default) or `none` for a kit's own; the accessible names stay. */
  tooltip?: TooltipMode
  /** Classes added to the group's `kui-segmented`. */
  className?: string
  /**
   * A press anywhere in the group (before the cell's own): `event.preventDefault()` keeps the
   * keyboard where it was (the canvas), as a floating bar's controls do.
   */
  onMouseDown?: (event: ReactMouseEvent<HTMLSpanElement>) => void
}

/** Buttons of which one is pressed: icons (selection modes, alignment) or words (24h, 7d, 30d). */
export function Segmented<V extends string>({ label, value, segments, disabled, onChange, testId, groupTestId, size, cellWidth, fill, tooltip, className, onMouseDown }: SegmentedProps<V>) {
  return (
    <span className={className ? `kui-segmented ${className}` : 'kui-segmented'} role="group" aria-label={label} data-size={size} data-fill={fill || undefined} data-testid={groupTestId} onMouseDown={onMouseDown}>
      {segments.map((segment) => {
        const width = segment.width ?? cellWidth
        const id = segment.testId ?? (testId ? `${testId}-${segment.value}` : undefined)
        const off = disabled || segment.disabled
        return segment.icon ? (
          <IconButton key={segment.value} icon={segment.icon} label={segment.label} size={size} tooltip={tooltip} pressed={value === segment.value} disabled={off} onClick={() => onChange(segment.value)} style={width === undefined ? undefined : { width }} {...segmentData(segment.data)} data-testid={id} />
        ) : (
          <button key={segment.value} type="button" className="kui-segment-text" aria-pressed={value === segment.value} aria-label={segment.name} disabled={off} onClick={() => onChange(segment.value)} style={width === undefined ? undefined : { width }} {...segmentData(segment.data)} data-testid={id}>
            {segment.label}
          </button>
        )
      })}
    </span>
  )
}

/** A hairline between groups of controls in a row. */
export function BarSeparator() {
  return <span className="kui-bar-separator" aria-hidden="true" />
}

/** A muted usage hint in a row. */
export function Hint({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <span className="kui-hint" data-testid={testId}>
      {children}
    </span>
  )
}

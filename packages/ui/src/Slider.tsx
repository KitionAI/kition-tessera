/** @jsxRuntime automatic */
/**
 * A plain range slider: a native `input type="range"` (the platform's keys and accessibility, and
 * tests drive the `input`), drawn in the theme's primary colour. Styled only through the theme
 * tokens (styles.css, "Slider").
 */
import { forwardRef, type InputHTMLAttributes } from 'react'

export type SliderProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'onChange' | 'size' | 'width'> & {
  /** The value, when the screen holds it (with `onChange`). */
  value?: number
  /** Uncontrolled use: the value at first. */
  defaultValue?: number
  min?: number
  max?: number
  /** The step between values; with `scale` `log` the slider moves smoothly and `step` rounds the value it reports. */
  step?: number
  /**
   * How the track maps to values: `linear` (the default), or `log`, where equal distances are equal
   * ratios (a zoom from 10% to 400%, with 100% where people expect it). `log` needs `min` > 0.
   */
  scale?: 'linear' | 'log'
  /** Called as the slider moves, with the value. */
  onChange?: (value: number) => void
  /** Called once the slider is let go (a pointer up, or the key up of a key that moves it), with the value: to commit, or to give the keyboard back. */
  onCommit?: (value: number) => void
  /** Its width (a number is px); 100% of its container by default. */
  width?: number | string
  /** Its accessible name, when no `aria-labelledby` or label element names it. */
  label?: string
  /** The test id of the `input`. */
  testId?: string
}

/** The track position (0 to 1000, in 200 steps) of `value` on a logarithmic slider from `min` to `max`. */
const toTrack = (value: number, min: number, max: number) => (Math.log(Math.max(min, Math.min(max, value)) / min) / Math.log(max / min)) * 1000
const fromTrack = (track: number, min: number, max: number) => min * Math.pow(max / min, track / 1000)
const MOVE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
const rounded = (value: number, step: number | undefined) => (step ? Number((Math.round(value / step) * step).toFixed(10)) : value)

/** A range slider for one number: zoom, opacity, a size. */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider({ value, defaultValue, min = 0, max = 100, step, scale = 'linear', onChange, onCommit, width, label, testId, className, style, onPointerUp, onKeyUp, ...props }, ref) {
  const log = scale === 'log' && min > 0 && max > min
  const read = (raw: string) => (log ? rounded(fromTrack(Number(raw), min, max), step) : Number(raw))
  const track = log
    ? { min: 0, max: 1000, step: 5, value: value === undefined ? undefined : toTrack(value, min, max), defaultValue: defaultValue === undefined ? undefined : toTrack(defaultValue, min, max) }
    : { min, max, step: step ?? 1, value, defaultValue }
  return (
    <input
      ref={ref}
      type="range"
      className={className ? `kui-range ${className}` : 'kui-range'}
      aria-label={label}
      aria-valuetext={log && value !== undefined ? String(value) : undefined}
      data-testid={testId}
      style={width === undefined ? style : { ...style, width }}
      {...track}
      onChange={(event) => onChange?.(read(event.target.value))}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        onCommit?.(read(event.currentTarget.value))
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event)
        if (MOVE_KEYS.has(event.key)) onCommit?.(read(event.currentTarget.value))
      }}
      {...props}
    />
  )
})

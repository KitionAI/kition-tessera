/** @jsxRuntime automatic */
/**
 * Radio buttons: one choice of a few, all in view. Native radios inside (the platform's keys and
 * accessibility, and tests drive the `input`), drawn in the theme's primary colour, on the control
 * scale (`ControlSize`). Styled only through the theme tokens (styles.css, "Radio").
 */
import { createContext, forwardRef, useContext, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import type { ControlSize } from './ui'

export type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'children'> & {
  /** The text beside the radio. Without it, give the radio an `aria-label`. */
  label?: ReactNode
  /** The test id of the radio itself (the `input`). */
  testId?: string
  /** Classes for the label around the radio (layout: margins, width). */
  wrapperClassName?: string
  /** Its row height and circle size on the control scale; without it the platform's circle in the line's height. */
  size?: ControlSize
}

type Group = { name: string; value: string | undefined; size?: ControlSize; disabled?: boolean; testId?: string; pick: (value: string) => void }
const RadioGroupContext = createContext<Group | null>(null)

/**
 * One radio button with its label. On its own, its props are the native radio's (`name`,
 * `checked`, `onChange` with the event); inside a `RadioGroup` give it only a `value`: the group
 * supplies the name, the checked state and the change. The ref and other props reach the `input`.
 */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio({ label, testId, wrapperClassName, size, className, disabled, value, onChange, ...props }, ref) {
  const group = useContext(RadioGroupContext)
  const own = value === undefined ? undefined : String(value)
  const grouped = group
    ? {
        name: props.name ?? group.name,
        checked: own !== undefined && group.value === own,
        onChange: (event: Parameters<NonNullable<RadioProps['onChange']>>[0]) => {
          onChange?.(event)
          if (own !== undefined) group.pick(own)
        },
      }
    : { onChange }
  const shownSize = size ?? group?.size
  const off = disabled ?? group?.disabled
  const id = testId ?? (group?.testId && own !== undefined ? `${group.testId}-${own}` : undefined)
  return (
    <label className={wrapperClassName ? `kui-radio ${wrapperClassName}` : 'kui-radio'} data-disabled={off || undefined} data-size={shownSize}>
      <input ref={ref} type="radio" className={className} value={value} disabled={off} data-testid={id} {...props} {...grouped} />
      {label}
    </label>
  )
})

/** One choice of a `RadioGroup` given as data. */
export type RadioOption<V extends string> = { value: V; label: ReactNode; disabled?: boolean; testId?: string }

export type RadioGroupProps<V extends string> = {
  /** The group's accessible name ("Shift cells"); with `legend` absent it is not shown. */
  label: string
  /** A visible heading above the radios; `label` stays the group's name. */
  legend?: ReactNode
  /** The chosen value, when the screen holds it (with `onChange`). */
  value?: V
  /** Uncontrolled use: the value chosen at first. */
  defaultValue?: V
  onChange?: (value: V) => void
  /** The choices as data; or give `Radio` children with a `value` each (a choice with a field after it). */
  options?: readonly RadioOption<V>[]
  children?: ReactNode
  /** The radios' shared `name`; one of its own by default. */
  name?: string
  disabled?: boolean
  /** Radios one under another (the default) or in a row. */
  orientation?: 'vertical' | 'horizontal'
  size?: ControlSize
  /** Focuses the chosen radio (or the first) when the group mounts: a dialog's first control. */
  autoFocus?: boolean
  /** The group's test id; each radio's is `${testId}-${value}` unless its option gives one. */
  testId?: string
  className?: string
}

/**
 * Radio buttons that share one value, in a `radiogroup`; arrow keys move the choice (the
 * platform's radios). Give the choices as `options`, or as `Radio` children.
 */
export function RadioGroup<V extends string>({ label, legend, value, defaultValue, onChange, options, children, name, disabled, orientation = 'vertical', size, autoFocus, testId, className }: RadioGroupProps<V>) {
  const ownName = useId()
  const [own, setOwn] = useState<V | undefined>(defaultValue)
  const current = value ?? own
  const pick = (next: string) => {
    if (value === undefined) setOwn(next as V)
    onChange?.(next as V)
  }
  const focused = autoFocus ? (current ?? options?.find((option) => !option.disabled)?.value) : undefined
  return (
    <div className={className ? `kui-radio-group ${className}` : 'kui-radio-group'} role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} data-orientation={orientation} data-testid={testId}>
      {legend !== undefined && legend !== null ? <div className="kui-radio-group-legend">{legend}</div> : null}
      <RadioGroupContext.Provider value={{ name: name ?? ownName, value: current, size, disabled, testId, pick }}>
        {options?.map((option) => <Radio key={option.value} value={option.value} label={option.label} disabled={option.disabled || disabled} testId={option.testId} autoFocus={focused === option.value || undefined} />)}
        {children}
      </RadioGroupContext.Provider>
    </div>
  )
}

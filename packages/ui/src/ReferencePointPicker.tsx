/** @jsxRuntime automatic */
/**
 * The reference point of a transform: nine points of a box (its corners, the middles of its
 * sides, its centre), one chosen. Styled through the theme tokens (styles.css).
 */
import { useRef, type KeyboardEvent } from 'react'
import { useStrings } from './context'
import type { TooltipMode } from './ui'

/** The nine points, row by row: 0 top left, 1 top, 2 top right, 3 left, 4 centre, 5 right, 6 bottom left, 7 bottom, 8 bottom right. */
export type ReferencePoint = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

const NAMES = ['referenceTopLeft', 'referenceTop', 'referenceTopRight', 'referenceLeft', 'referenceCenter', 'referenceRight', 'referenceBottomLeft', 'referenceBottom', 'referenceBottomRight'] as const

export type ReferencePointPickerProps = {
  /** The point chosen (0–8, row by row). */
  value: ReferencePoint
  onChange: (point: ReferencePoint) => void
  /** The group's accessible name ("Reference point"). */
  label: string
  /** A point's name and tooltip; Tessera's ("Top left", "Center") by default. */
  pointLabel?: (point: ReferencePoint) => string
  disabled?: boolean
  /** A point's size, px: 12 by default. */
  size?: number
  /** `title` (the default) shows each point's name as the platform's tooltip; `none` leaves it to the kit. */
  tooltip?: TooltipMode
  /** The group's test id; each point's is `${testId}-${point}`. */
  testId?: string
}

/**
 * Nine points of a box to transform from, as design tools draw beside X, Y, W and H: a radio
 * group (`role="radiogroup"`, each point a `radio`), one tab stop, the arrows moving the choice.
 */
export function ReferencePointPicker({ value, onChange, label, pointLabel, disabled, size, tooltip = 'title', testId }: ReferencePointPickerProps) {
  const t = useStrings()
  const group = useRef<HTMLDivElement>(null)
  const nameOf = (point: ReferencePoint) => pointLabel?.(point) ?? t(NAMES[point])
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const row = Math.floor(value / 3)
    const column = value % 3
    const to: Record<string, [number, number]> = { ArrowLeft: [row, column - 1], ArrowRight: [row, column + 1], ArrowUp: [row - 1, column], ArrowDown: [row + 1, column], Home: [0, 0], End: [2, 2] }
    const next = to[event.key]
    if (!next) return
    event.preventDefault()
    // The group's own keys: the editor's shortcuts do not hear them.
    event.stopPropagation()
    const [r, c] = next
    if (r < 0 || r > 2 || c < 0 || c > 2) return
    const point = (r * 3 + c) as ReferencePoint
    onChange(point)
    group.current?.querySelector<HTMLElement>(`[data-point="${point}"]`)?.focus()
  }
  return (
    <div
      ref={group}
      className="kui-reference-points"
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-testid={testId}
      style={size !== undefined ? { gridTemplateColumns: `repeat(3, ${size}px)`, gridTemplateRows: `repeat(3, ${size}px)` } : undefined}
      onKeyDown={move}
    >
      {([0, 1, 2, 3, 4, 5, 6, 7, 8] as const).map((point) => (
        <button
          key={point}
          type="button"
          role="radio"
          className="kui-reference-point"
          aria-checked={point === value}
          aria-label={nameOf(point)}
          title={tooltip === 'none' ? undefined : nameOf(point)}
          tabIndex={point === value ? 0 : -1}
          disabled={disabled}
          data-point={point}
          onClick={() => onChange(point)}
          data-testid={testId ? `${testId}-${point}` : undefined}
        />
      ))}
    </div>
  )
}

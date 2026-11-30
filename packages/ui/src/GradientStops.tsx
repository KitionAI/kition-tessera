/** @jsxRuntime automatic */
/**
 * A gradient's stop bar: the gradient drawn as a bar, its colour stops as markers under it and the
 * midpoints between them as diamonds over it. The kit holds the stops; the bar reports gestures.
 * Styled only through the theme tokens (styles.css, "GradientStops").
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { useStrings } from './context'

/** One colour stop: its identity, where it is (0 the bar's start, 1 its end), its colour and opacity. */
export type GradientStop = {
  key: string
  /** Where it is along the bar, 0–1. */
  at: number
  /** Any CSS colour. */
  color: string
  /** Its opacity, 0–1 (1 by default): the bar shows it over a checkerboard. */
  alpha?: number
  /** The marker's test id; `${testId}-stop-${key}` by default. */
  testId?: string
}

export type GradientStopsProps = {
  /** The stops, in any order (the bar sorts them by `at` to draw and to number the midpoints). */
  stops: readonly GradientStop[]
  /**
   * Where each midpoint stands between two neighbouring stops (sorted by `at`): `midpoints[i]` is
   * between stop `i` and stop `i + 1`, as a fraction of the way from the first to the second
   * (0.5 by default). Drawn and draggable only with `onMidpoint`.
   */
  midpoints?: readonly number[]
  /** The chosen stop (`data-selected`; the stops are sliders, not toggle buttons); its colour is what the kit's fields edit. */
  selected?: string | null
  /** A stop pressed or focused: the kit chooses it. */
  onSelect?: (key: string) => void
  /**
   * A stop moved to `at` (0–1): while it is dragged (`final` false; the bar shows it where the
   * pointer is even before the kit answers), once let go of (`final` true), and by the keys (Left
   * and Right a hundredth, Shift a tenth, Home and End to the ends; `final` true).
   */
  onMove: (key: string, at: number, final: boolean) => void
  /**
   * A click on the bar where there is no stop: the kit adds one at `at` (and usually chooses it).
   * With `trackAdds`, return the new stop's key: the press goes on dragging it.
   */
  onAdd?: (at: number) => unknown
  /**
   * A press on the strip under the bar, where there is no stop, adds a stop there (`onAdd`) and the
   * same press drags it on (a design tool's gradient bar), the stop taking the focus. Off by default.
   */
  trackAdds?: boolean
  /** The bar's tooltip (`title`): how to use it ("Click to add a stop"). */
  barTitle?: string
  /** `data-*` attributes on the root, named without the prefix: `{ path: 'fill' }` is `data-path="fill"`. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
  /** `data-kit-ui-id` on the root. */
  uiId?: string
  /**
   * How a stop is dragged off to remove it (with `onRemove`): `below` (the default) more than
   * `removeDistance` under the bar, or `away` that far above or below it.
   */
  removeOff?: 'below' | 'away'
  /** How far off the bar (CSS pixels) a dragged stop is taken off it; 24 by default. */
  removeDistance?: number
  /** The fractions of its span a midpoint is kept between, `[min, max]`: `[0.05, 0.95]` by default (`[0.13, 0.87]` for an engine that clamps there). */
  midpointRange?: readonly [number, number]
  /**
   * Delete or Backspace on a stop, or a stop dragged off the bar (more than 24 px below it) and let
   * go of: the kit removes it. Not while only `minStops` remain.
   */
  onRemove?: (key: string) => void
  /** A midpoint moved, as a stop does (`fraction` kept within 0.05–0.95 of its span). */
  onMidpoint?: (index: number, fraction: number, final: boolean) => void
  /** A double-click on a stop, or Enter on it: open its colour picker. */
  onActivate?: (key: string, event: ReactMouseEvent | ReactKeyboardEvent) => void
  /**
   * Escape during a drag: the kit puts the stop (or midpoint) back; no final value is sent. Without
   * it Escape ends the drag where it began (`final` true at the start).
   */
  onCancel?: () => void
  /** The fewest stops there may be: a stop is not removed below it (2 by default). */
  minStops?: number
  /** The names of the bar, a stop and a midpoint; Tessera's strings by default (`Stop 2`, `Midpoint 1`). */
  labels?: { bar?: string; stop?: (stop: GradientStop, index: number) => string; midpoint?: (index: number) => string }
  disabled?: boolean
  className?: string
  /** On the bar's group; its parts are `${testId}-bar`, `-stop-${key}` and `-midpoint-${index}`. */
  testId?: string
}

/** The checkerboard under translucent stops: in the surface and a faint tint of the text. */
const CHECKER = 'repeating-conic-gradient(color-mix(in srgb, var(--kit-text) 12%, var(--kit-surface)) 0 25%, var(--kit-surface) 0 50%) 0 0 / 8px 8px'
/** How far below the bar a dragged stop is taken off it (with `onRemove`). */
const OFF_BAR = 24
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const round = (value: number) => Math.round(value * 10000) / 10000
function dataAttributes(data: GradientStopsProps['data']): Record<string, string | number | boolean | undefined> | undefined {
  if (!data) return undefined
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [`data-${name}`, value]))
}
const shown = (stop: GradientStop) => (stop.alpha === undefined || stop.alpha >= 0.999 ? stop.color : `color-mix(in srgb, ${stop.color} ${Math.round(clamp(stop.alpha, 0, 1) * 1000) / 10}%, transparent)`)

/**
 * The CSS `linear-gradient` the stops and midpoints make (a midpoint is a colour hint), left to
 * right: the bar's own picture, and a kit's preview of the same gradient.
 */
export function gradientCss(stops: readonly GradientStop[], midpoints: readonly number[] = [], angle = '90deg'): string {
  const sorted = [...stops].sort((a, b) => a.at - b.at)
  if (sorted.length === 0) return 'none'
  if (sorted.length === 1) return `linear-gradient(${angle}, ${shown(sorted[0])}, ${shown(sorted[0])})`
  const parts: string[] = []
  sorted.forEach((stop, index) => {
    parts.push(`${shown(stop)} ${round(stop.at * 100)}%`)
    const next = sorted[index + 1]
    const mid = midpoints[index]
    if (next && mid !== undefined && Math.abs(mid - 0.5) > 1e-6) parts.push(`${round((stop.at + (next.at - stop.at) * mid) * 100)}%`)
  })
  return `linear-gradient(${angle}, ${parts.join(', ')})`
}

type Drag = { kind: 'stop' | 'midpoint'; key: string; index: number; start: number; last: number; moved: boolean; off: boolean; pointerId: number; x0: number }

/**
 * A gradient's stops on a bar: a click on the bar adds a stop, a stop is chosen by a press and
 * dragged along (or off the bar to remove it), moved by the keys, removed by Delete, opened by a
 * double-click or Enter; midpoints between stops drag and step the same way. Each stop and midpoint
 * is a `slider` in the Tab order.
 */
export function GradientStops({ stops, midpoints = [], selected, onSelect, onMove, onAdd, trackAdds = false, barTitle, data, uiId, removeOff = 'below', removeDistance = OFF_BAR, midpointRange, onRemove, onMidpoint, onActivate, onCancel, minStops = 2, labels, disabled, className, testId }: GradientStopsProps) {
  const [midLow, midHigh] = midpointRange ?? [0.05, 0.95]
  const t = useStrings()
  const bar = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const latest = useRef({ onMove, onMidpoint, onRemove, onCancel, stops, minStops })
  latest.current = { onMove, onMidpoint, onRemove, onCancel, stops, minStops }
  const sorted = [...stops].sort((a, b) => a.at - b.at)
  // The stop last asked for, so a press and the focus it gives ask once.
  const asked = useRef(selected)
  asked.current = selected
  const choose = (key: string) => {
    if (asked.current === key) return
    asked.current = key
    onSelect?.(key)
  }
  const canRemove = Boolean(onRemove) && stops.length > minStops
  const part = (name: string) => (testId ? `${testId}-${name}` : undefined)
  const stopName = (stop: GradientStop, index: number) => labels?.stop?.(stop, index) ?? t('gradientStop', { index: index + 1 })
  const midName = (index: number) => labels?.midpoint?.(index) ?? t('gradientMidpoint', { index: index + 1 })

  /** Where `clientX` is along the bar, 0–1. */
  const fractionAt = (clientX: number) => {
    const box = bar.current?.getBoundingClientRect()
    return box && box.width > 0 ? clamp((clientX - box.left) / box.width, 0, 1) : 0
  }
  /** Where a stop shows: where it is dragged to, else where the kit has it. */
  const placeOf = (stop: GradientStop) => (drag && drag.kind === 'stop' && drag.key === stop.key ? drag.last : stop.at)
  const shownStops = stops.map((stop) => ({ ...stop, at: placeOf(stop) }))
  const shownMids = midpoints.map((mid, index) => (drag && drag.kind === 'midpoint' && drag.index === index ? drag.last : mid))

  const update = (next: Drag | null) => {
    dragRef.current = next
    setDrag(next)
  }
  // A drag outlives nothing: the window's listeners go with the bar.
  const stopListening = useRef<(() => void) | null>(null)
  useEffect(() => () => stopListening.current?.(), [])

  const begin = (event: ReactPointerEvent<HTMLElement>, kind: Drag['kind'], key: string, index: number, start: number) => {
    if (disabled || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    stopListening.current?.()
    const first: Drag = { kind, key, index, start, last: start, moved: false, off: false, pointerId: event.pointerId, x0: event.clientX }
    update(first)
    const element = event.currentTarget
    // A stop just added from the track takes the focus once it is drawn.
    if (element.classList.contains('kui-gradient-stops-track')) focusNext.current = key
    else element.focus({ preventScroll: true })
    const move = (next: PointerEvent) => {
      const now = dragRef.current
      if (!now || next.pointerId !== now.pointerId) return
      if (!now.moved && Math.abs(next.clientX - now.x0) < 2 && !(kind === 'stop' && canRemove)) return
      let at = fractionAt(next.clientX)
      if (now.kind === 'midpoint') {
        // Within its span: from the stop before it to the stop after it.
        const a = sorted[now.index]?.at ?? 0
        const b = sorted[now.index + 1]?.at ?? 1
        at = b > a ? clamp((at - a) / (b - a), midLow, midHigh) : 0.5
      }
      const box = bar.current?.getBoundingClientRect()
      const removable = now.kind === 'stop' && latest.current.onRemove !== undefined && latest.current.stops.length > latest.current.minStops
      const off = removable && box !== undefined && (next.clientY > box.bottom + removeDistance || (removeOff === 'away' && next.clientY < box.top - removeDistance))
      const moved = now.moved || Math.abs(next.clientX - now.x0) >= 2 || off
      if (!moved) return
      at = round(at)
      const changed = at !== now.last
      update({ ...now, last: at, moved: true, off })
      if (changed && !off) {
        if (now.kind === 'stop') latest.current.onMove(now.key, at, false)
        else latest.current.onMidpoint?.(now.index, at, false)
      }
    }
    const up = (next: PointerEvent) => {
      const now = dragRef.current
      if (!now || next.pointerId !== now.pointerId) return
      finish()
      update(null)
      if (now.off) {
        latest.current.onRemove?.(now.key)
        return
      }
      if (!now.moved || now.last === now.start) return
      if (now.kind === 'stop') latest.current.onMove(now.key, now.last, true)
      else latest.current.onMidpoint?.(now.index, now.last, true)
    }
    const cancel = () => {
      const now = dragRef.current
      finish()
      update(null)
      if (!now || !now.moved) return
      if (latest.current.onCancel) latest.current.onCancel()
      else if (now.kind === 'stop') latest.current.onMove(now.key, now.start, true)
      else latest.current.onMidpoint?.(now.index, now.start, true)
    }
    const escape = (next: KeyboardEvent) => {
      if (next.key !== 'Escape') return
      next.preventDefault()
      next.stopPropagation()
      cancel()
    }
    function finish() {
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', cancel, true)
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('blur', cancel)
      stopListening.current = null
    }
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', cancel, true)
    window.addEventListener('keydown', escape, true)
    window.addEventListener('blur', cancel)
    stopListening.current = finish
  }

  // A stop added by a press on the track: focused once the kit draws it.
  const focusNext = useRef<string | null>(null)
  useLayoutEffect(() => {
    const key = focusNext.current
    if (key === null) return
    const found = [...(bar.current?.parentElement?.querySelectorAll<HTMLElement>('.kui-gradient-stop') ?? [])].find((one) => one.dataset.key === key)
    if (!found) return
    focusNext.current = null
    found.focus({ preventScroll: true })
  })
  /** `trackAdds`: a press on the strip under the bar adds a stop there and drags it on. */
  const trackPress = (event: ReactPointerEvent<HTMLElement>) => {
    if (!trackAdds || !onAdd || disabled || event.button !== 0 || event.target !== event.currentTarget) return
    const at = round(fractionAt(event.clientX))
    const key = onAdd(at)
    if (typeof key !== 'string') {
      event.preventDefault()
      return
    }
    asked.current = key
    begin(event, 'stop', key, -1, at)
    // The drag starts where the stop is: moving at once, so letting go in place keeps it there.
    const now = dragRef.current
    if (now) update({ ...now, moved: true })
  }

  const stepKeys = (event: ReactKeyboardEvent<HTMLElement>, at: number, move: (to: number) => void, low: number, high: number) => {
    const by = event.shiftKey ? 0.1 : 0.01
    const to = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? at - by : event.key === 'ArrowRight' || event.key === 'ArrowUp' ? at + by : event.key === 'Home' ? low : event.key === 'End' ? high : null
    if (to === null) return false
    event.preventDefault()
    event.stopPropagation()
    const next = round(clamp(to, low, high))
    if (next !== at) move(next)
    return true
  }

  return (
    <div className={className ? `kui-gradient-stops ${className}` : 'kui-gradient-stops'} role="group" aria-label={labels?.bar ?? t('gradientStops')} aria-disabled={disabled || undefined} data-dragging={drag?.moved ? drag.kind : undefined} data-testid={testId} data-kit-ui-id={uiId} {...dataAttributes(data)}>
      <div
        ref={bar}
        className="kui-gradient-stops-bar"
        title={barTitle}
        style={{ background: `${gradientCss(shownStops, shownMids)}, ${CHECKER}` }}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0 || !onAdd) return
          event.preventDefault()
        }}
        onClick={(event) => {
          if (disabled || !onAdd || event.target !== event.currentTarget) return
          onAdd(round(fractionAt(event.clientX)))
        }}
        data-testid={part('bar')}
      >
        {onMidpoint
          ? sorted.slice(0, -1).map((stop, index) => {
              const next = sorted[index + 1]
              const mid = shownMids[index] ?? 0.5
              const a = placeOf(stop)
              const b = placeOf(next)
              return (
                <button
                  key={`midpoint-${index}`}
                  type="button"
                  className="kui-gradient-midpoint"
                  role="slider"
                  aria-label={midName(index)}
                  aria-valuemin={Math.round(midLow * 100)}
                  aria-valuemax={Math.round(midHigh * 100)}
                  aria-valuenow={Math.round(mid * 100)}
                  aria-valuetext={`${Math.round(mid * 100)}%`}
                  disabled={disabled}
                  data-dragging={(drag?.kind === 'midpoint' && drag.index === index && drag.moved) || undefined}
                  style={{ left: `${(a + (b - a) * mid) * 100}%` }}
                  onPointerDown={(event) => begin(event, 'midpoint', `${index}`, index, midpoints[index] ?? 0.5)}
                  onKeyDown={(event) => stepKeys(event, midpoints[index] ?? 0.5, (to) => onMidpoint(index, to, true), midLow, midHigh)}
                  data-testid={part(`midpoint-${index}`)}
                />
              )
            })
          : null}
      </div>
      <div className="kui-gradient-stops-track" onPointerDown={trackAdds ? trackPress : undefined}>
        {sorted.map((stop, index) => {
          const at = placeOf(stop)
          const chosen = selected === stop.key
          const off = drag?.kind === 'stop' && drag.key === stop.key && drag.off
          return (
            <button
              key={stop.key}
              type="button"
              className="kui-gradient-stop"
              role="slider"
              aria-label={stopName(stop, index)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(at * 100)}
              aria-valuetext={`${Math.round(at * 100)}%`}
              disabled={disabled}
              data-selected={chosen || undefined}
              data-removing={off || undefined}
              data-dragging={(drag?.kind === 'stop' && drag.key === stop.key && drag.moved) || undefined}
              data-key={stop.key}
              style={{ left: `${at * 100}%` }}
              onFocus={() => choose(stop.key)}
              onPointerDown={(event) => {
                choose(stop.key)
                begin(event, 'stop', stop.key, index, stop.at)
              }}
              onDoubleClick={onActivate ? (event) => onActivate(stop.key, event) : undefined}
              onKeyDown={(event) => {
                if (stepKeys(event, stop.at, (to) => onMove(stop.key, to, true), 0, 1)) return
                if ((event.key === 'Delete' || event.key === 'Backspace') && canRemove) {
                  event.preventDefault()
                  event.stopPropagation()
                  onRemove?.(stop.key)
                } else if (event.key === 'Enter' && onActivate) {
                  event.preventDefault()
                  event.stopPropagation()
                  onActivate(stop.key, event)
                }
              }}
              data-testid={stop.testId ?? part(`stop-${stop.key}`)}
            >
              <span className="kui-gradient-stop-sample" style={{ background: `linear-gradient(${shown(stop)}, ${shown(stop)}), ${CHECKER}` }} aria-hidden="true" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

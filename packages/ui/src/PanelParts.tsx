/** @jsxRuntime automatic */
/**
 * Pieces a kit's list panels share (a Layers, Channels, or Paths panel): a thumbnail, the eye
 * column's toggle with Photoshop's sweep, a row name that renames in place, and the footer of
 * buttons. Styled only through the Kit UI protocol's theme tokens (styles.css).
 */
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { EyeIcon as Eye, EyeOffIcon as EyeOff, LockIcon as Lock, LockOpenIcon as LockOpen } from '@kition/tessera/icons/react'
import { ICON_STROKE } from './ui'

/** Something a canvas draws, with its size: an `ImageBitmap`, a canvas, a loaded image. */
export type ThumbnailImage = CanvasImageSource & { width: number; height: number }

/** Device pixels per CSS pixel, for thumbnails as sharp as the screen. */
export function deviceScale() {
  return typeof window === 'undefined' ? 1 : Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)))
}

/**
 * A thumbnail: `image` fitted in a `size` × `size` cell at its own aspect, over a checkerboard
 * where it is transparent, with a thin frame; an empty cell while there is no image (not drawn
 * yet, or its source could not draw one).
 */
export function Thumbnail({ image, size, testId }: { image: ThumbnailImage | null; size: number; testId?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scale = deviceScale()
  const fit = image && image.width > 0 && image.height > 0 ? Math.min(size / image.width, size / image.height) : 0
  const width = Math.max(1, Math.round((image?.width ?? 0) * fit))
  const height = Math.max(1, Math.round((image?.height ?? 0) * fit))
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context || !image) return
    context.clearRect(0, 0, width * scale, height * scale)
    try {
      context.drawImage(image, 0, 0, width * scale, height * scale)
    } catch {
      // An image released meanwhile (a closed ImageBitmap) draws nothing until its successor comes.
    }
  }, [height, image, scale, width])
  return (
    <span className="kui-thumbnail" style={{ width: size, height: size }} data-drawn={image != null} data-testid={testId} aria-hidden="true">
      {image ? <canvas ref={canvas} width={width * scale} height={height * scale} style={{ width, height }} /> : null}
    </span>
  )
}

/** The attribute that names an eye in a sweep, and the sweep it belongs to. */
const SWEEP = 'data-kui-eye'
const SWEEP_GROUP = 'data-kui-eye-group'

/** How far apart (CSS pixels) a sweep samples the pointer's path, so a fast drag skips no row. */
const SWEEP_STEP = 4

export type EyeSweep = {
  /** This eye's name in the sweep (a layer's id). */
  id: string
  /** The eyes that sweep together (one panel's). */
  group: string
  /** The pointer crossed another eye of the group while pressed from this one. */
  onOver: (id: string) => void
  /**
   * The sweep ended (the pointer let go, or cancelled): every eye it reached, the pressed one
   * first. A kit that previews on the press and on `onOver` commits here, one undo step for the
   * whole sweep.
   */
  onEnd?: (ids: string[], cancelled: boolean) => void
  /**
   * A CSS selector for the rows: the sweep finds the row under the pointer and its eye (of the
   * group) inside it, so eyes drawn only on hover (hidden from `elementFromPoint`) are reached too.
   * By default it finds the eye under the pointer.
   */
  rows?: string
}

/**
 * A row's eye: the eye icon while shown, an empty box while hidden (as Photoshop draws it).
 * A press toggles at once (`onPress` hears whether Alt was held); with `sweep`, dragging on from
 * the press down the eye column (mouse, pen, or touch) reaches every other eye of the group the
 * pointer crosses, through `sweep.onOver`, so the panel gives each the visibility the first press
 * set. A keyboard click toggles too. It is pressed while its row shows; `tabIndex` takes it out of
 * the tab order where a list moves the focus itself.
 */
export function EyeButton({
  visible,
  label,
  onPress,
  sweep,
  tabIndex,
  testId,
  kind = 'eye',
  inherited,
  off = 'empty',
  disabled,
  checkedWhen = 'on',
  role = 'button',
  tooltip = 'title',
}: {
  /** On: the eye shows (the row is shown), or with `kind="lock"` the padlock shows (the row is locked). */
  visible: boolean
  label: string
  onPress: (alt: boolean) => void
  sweep?: EyeSweep
  tabIndex?: number
  testId?: string
  /** `lock`: a layer's lock column, the padlock while on, an empty box while off (sweeps the same way). `eye` by default. */
  kind?: 'eye' | 'lock'
  /**
   * On because of a parent (a layer inside a hidden or locked group): drawn dimmed (`data-inherited`),
   * its icon in the muted colour; a press still toggles the row's own state.
   */
  inherited?: boolean
  /**
   * What it draws while off: `empty` (the default, Photoshop's empty box) or `icon`: the crossed
   * eye at all times, and for a lock the open padlock while the pointer is over its row's eye.
   */
  off?: 'empty' | 'icon'
  /** Not pressable (a read-only document, an inspect mode): dimmed, out of the sweep. */
  disabled?: boolean
  /**
   * Which state reads as pressed (or checked): `on` (the default: `aria-pressed` while shown or
   * locked) or `off`, for a button named as the hidden state ("Hidden", pressed while hidden).
   */
  checkedWhen?: 'on' | 'off'
  /** `switch`: `role="switch"` with `aria-checked` in place of a toggle button's `aria-pressed`. */
  role?: 'button' | 'switch'
  /** `none`: no native `title` (the kit draws its own tooltip from `aria-label`). */
  tooltip?: 'title' | 'none'
}) {
  const last = useRef<{ pointerId: number; x: number; y: number; seen: Set<string> } | null>(null)
  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || disabled) return
    event.stopPropagation()
    onPress(event.altKey)
    if (!sweep) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    last.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, seen: new Set([sweep.id]) }
  }
  /** The eye of the sweep's group under a point: itself, or (with `rows`) the one in the row there. */
  const eyeAt = (x: number, y: number): Element | null | undefined => {
    const under = document.elementFromPoint(x, y)
    if (!sweep?.rows) return under?.closest(`[${SWEEP}]`)
    const row = under?.closest(sweep.rows)
    return row?.querySelector(`[${SWEEP_GROUP}="${CSS.escape(sweep.group)}"]`) ?? under?.closest(`[${SWEEP}]`)
  }
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = last.current
    if (!sweep || !current || current.pointerId !== event.pointerId) return
    const steps = Math.max(1, Math.ceil(Math.hypot(event.clientX - current.x, event.clientY - current.y) / SWEEP_STEP))
    for (let index = 1; index <= steps; index += 1) {
      const x = current.x + ((event.clientX - current.x) * index) / steps
      const y = current.y + ((event.clientY - current.y) * index) / steps
      const eye = eyeAt(x, y)
      const id = eye?.getAttribute(SWEEP)
      if (!id || eye?.getAttribute(SWEEP_GROUP) !== sweep.group || eye?.hasAttribute('disabled') || current.seen.has(id)) continue
      current.seen.add(id)
      sweep.onOver(id)
    }
    current.x = event.clientX
    current.y = event.clientY
  }
  const up = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = last.current
    if (current?.pointerId !== event.pointerId) return
    event.currentTarget.releasePointerCapture?.(event.pointerId)
    last.current = null
    sweep?.onEnd?.([...current.seen], event.type === 'pointercancel')
  }
  const on = checkedWhen === 'off' ? !visible : visible
  const Shown = kind === 'lock' ? Lock : Eye
  return (
    <button
      type="button"
      className="kui-eye"
      data-kind={kind === 'lock' ? 'lock' : undefined}
      data-inherited={inherited || undefined}
      aria-label={label}
      title={tooltip === 'none' ? undefined : label}
      role={role === 'switch' ? 'switch' : undefined}
      aria-pressed={role === 'switch' ? undefined : on}
      aria-checked={role === 'switch' ? on : undefined}
      disabled={disabled}
      data-off={off === 'icon' && !visible && !inherited ? 'icon' : undefined}
      tabIndex={tabIndex}
      data-kui-eye={sweep?.id}
      data-kui-eye-group={sweep?.group}
      data-testid={testId}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(event) => {
        event.stopPropagation()
        // A pointer press has toggled already; a click from the keyboard has no press before it.
        if (event.detail === 0) onPress(event.altKey)
      }}
    >
      {visible || inherited ? (
        <Shown size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
      ) : off === 'icon' ? (
        kind === 'lock' ? (
          <LockOpen className="kui-eye-off" size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        ) : (
          <EyeOff className="kui-eye-off" size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        )
      ) : null}
    </button>
  )
}

/** What a `RenameField` takes. */
export type RenameFieldProps = {
  value: string
  label: string
  onChange: (text: string) => void
  /** The rename ends: `commit` whether the text is kept; `how`, by Enter, Escape or leaving the field. */
  onDone: (commit: boolean, how: 'enter' | 'escape' | 'blur') => void
  testId?: string
  /**
   * Whether `text` can be the new name: Enter on one it cannot keeps the field open (the kit says
   * why), and leaving the field then ends it as Escape does (`onDone(false)`, the old name back).
   */
  check?: (text: string) => boolean
  /** The most characters the name takes. */
  maxLength?: number
  /** The field grows with its text (wide characters count twice), as a tab fits its name. */
  grow?: boolean
  /** Marked invalid (`aria-invalid`): the name typed cannot be used. */
  invalid?: boolean
  /** The element that says why (`aria-describedby`). */
  describedBy?: string
  /** Enter on a name `check` refuses (the field stays open): the kit says why its own way. */
  onRefused?: (text: string) => void
  /** The part of the name selected as the field opens, `[start, end]` (a file's name without its extension); all of it by default. */
  selection?: readonly [number, number]
}

/** A field's width in `ch` for `text`: wide characters count twice, and room for the caret. */
export function renameWidth(text: string): number {
  return Math.max(4, [...text].reduce((width, char) => width + ((char.codePointAt(0) ?? 0) > 0x2e7f ? 2 : 1), 0)) + 2
}

/**
 * A row name's in-place editor, focused with its text selected: Enter or leaving it commits,
 * Escape cancels (`onDone` once, with which); a composing input method keeps Enter for itself.
 * It keeps its presses and keys from the row (no selection change, no editor shortcut).
 */
export function RenameField({ value, label, onChange, onDone, testId, check, maxLength, grow, invalid, describedBy, selection, onRefused }: RenameFieldProps) {
  const done = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  // The selection as the field opens: kept for the focus that comes after (a tab's later focus).
  const opening = useRef(selection)
  const choose = (element: HTMLInputElement) => {
    const range = opening.current
    if (range) element.setSelectionRange(Math.max(0, Math.min(range[0], element.value.length)), Math.max(0, Math.min(range[1], element.value.length)))
    else element.select()
  }
  // Focused once it holds the name, the whole name (or `selection`) selected (typing replaces it).
  useLayoutEffect(() => {
    const element = field.current
    if (!element) return
    element.focus({ preventScroll: true })
    choose(element)
  }, [])
  const finish = (commit: boolean, how: 'enter' | 'escape' | 'blur') => {
    if (done.current) return
    done.current = true
    onDone(commit, how)
  }
  const keyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation()
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      // A name the kit refuses keeps the field open.
      if (check && !check(event.currentTarget.value)) {
        event.preventDefault()
        onRefused?.(event.currentTarget.value)
        return
      }
      finish(true, 'enter')
    } else if (event.key === 'Escape') finish(false, 'escape')
  }
  return (
    <input
      ref={field}
      className="kui-rename"
      value={value}
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      maxLength={maxLength}
      style={grow ? { width: `${renameWidth(value)}ch`, flex: 'none' } : undefined}
      onFocus={(event) => choose(event.currentTarget)}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={keyDown}
      onBlur={(event) => finish(!check || check(event.currentTarget.value), 'blur')}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      // Pressing on the selected name and moving never drags the text out (a native text drag
      // would cancel the pointer of a drag around it).
      onDragStart={grow ? (event) => event.preventDefault() : undefined}
      data-testid={testId}
    />
  )
}

/** The buttons along a list panel's bottom, as Photoshop's: `start` on the left, `end` on the right. */
export function PanelFooter({ start, end }: { start?: ReactNode; end?: ReactNode }) {
  return (
    <div className="kui-panel-footer">
      <span className="kui-panel-footer-group">{start}</span>
      <span className="kui-panel-footer-group">{end}</span>
    </div>
  )
}

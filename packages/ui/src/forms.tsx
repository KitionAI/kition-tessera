/** @jsxRuntime automatic */
/**
 * Form controls and containers for hosts and kit panels: text fields, password, multi-line text,
 * select, a labelled field, cards, and disclosures. Sizes follow the control scale (`ControlSize`):
 * `sm` (32px, toolbars and dense rows, the default), `md` (36px, settings panels), `lg` (40px,
 * forms), and the dense end: `xs` (28px, dense panels), `2xs` (24px, a ribbon row), `3xs` (18px,
 * in a node editor's rows). Styled only through the theme tokens (styles.css, "Forms").
 */
import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type FocusEvent, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type CSSProperties, type HTMLAttributes, type RefObject, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ChevronDownIcon, EyeIcon, EyeOffIcon, XIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { ICON_STROKE, type ControlSize } from './ui'

/** Typing undo of a text field (`TextInput`, `Textarea`), as `NumberField`'s. */
export type TypingUndoProps = {
  /**
   * The field's own Undo of what is typed while it has the focus (a visit begins on focus):
   * `true`, Ctrl/Cmd+Z puts back the text it showed as the visit began; `'steps'`, one change at
   * a time, Ctrl/Cmd+Shift+Z or Ctrl+Y forward again. The browser's own text history is never used
   * with `'steps'` (a field the editor reuses for another object would undo into its typing). A
   * text put back reaches the kit as typing does (`onChange`; with `onCommit`, the draft).
   */
  undoTyping?: boolean | 'steps'
  /**
   * With `undoTyping`: Ctrl/Cmd+Z with nothing typed left to undo. The kit runs the editor's Undo
   * (the field keeps the focus; with `onCommit` it drops its draft and shows `value`); the key goes
   * no further.
   */
  onUndoFallthrough?: () => void
  /** With `undoTyping="steps"`: Redo with nothing typed in this visit. The kit runs the editor's Redo. */
  onRedoFallthrough?: () => void
  /**
   * When Undo and Redo go on to the editor: `start` (the default) whenever the typing has nothing
   * left to step through; `untouched` only while nothing has been typed in this visit: once it
   * has, Ctrl/Cmd+Z at its start does nothing more (a box whose typing is sent as it is typed
   * never undoes into the document).
   */
  fallthroughWhen?: 'start' | 'untouched'
  /**
   * A fall-through keeps this visit's typing (Redo can step back into it, and the next Undo starts
   * from it), in place of starting the visit again from the text shown then.
   */
  fallthroughKeepsTyping?: boolean
}

type TypingField = HTMLInputElement | HTMLTextAreaElement

/** Puts `text` into `field` as typing would (React's `onChange` hears it). */
function typeInto(field: TypingField, text: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set
  if (setter) setter.call(field, text)
  else field.value = text
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * The typing undo of a text field: `onFocus`, `onInput` and `onBlur` follow the visit, `onKeyDown`
 * answers whether it took the key. `put` shows a text (by default as typed), `leave` drops what the
 * field keeps before a fall-through.
 */
function useTypingUndo(field: RefObject<TypingField | null>, { undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen = 'start', fallthroughKeepsTyping = false }: TypingUndoProps, put?: (text: string) => void, leave?: () => void) {
  // Typed in this visit (`fallthroughWhen="untouched"`): set by the first change, cleared as a visit begins.
  const typed = useRef(false)
  const visit = useRef<{ texts: string[]; at: number } | null>(null)
  // What the field showed before the change being typed: after a fall-through (the editor's Undo
  // changed the value) the next visit starts from it.
  const lastShown = useRef('')
  useLayoutEffect(() => {
    lastShown.current = field.current?.value ?? ''
  })
  const steps = undoTyping === 'steps'
  // `'steps'`: the browser's own history is refused (its Edit menu, a gesture); it steps instead.
  const stepRef = useRef<(by: -1 | 1) => boolean>(() => false)
  useEffect(() => {
    const element = field.current
    if (!steps || !element) return undefined
    const refuse = (event: Event) => {
      const type = (event as InputEvent).inputType
      if (type !== 'historyUndo' && type !== 'historyRedo') return
      event.preventDefault()
      stepRef.current(type === 'historyUndo' ? -1 : 1)
    }
    element.addEventListener('beforeinput', refuse)
    return () => element.removeEventListener('beforeinput', refuse)
  }, [steps, field])
  if (!undoTyping) return null
  const show = (text: string) => {
    const element = field.current
    if (put) put(text)
    else if (element) typeInto(element, text)
  }
  /** One step back (`-1`) or forward (`1`); false when the key is not the field's. */
  const step = (by: -1 | 1): boolean => {
    const element = field.current
    if (!element) return false
    const now = visit.current ?? { texts: [element.value], at: 0 }
    visit.current = now
    const to = steps ? now.at + by : by < 0 ? 0 : now.at
    if (to >= 0 && to < now.texts.length && to !== now.at) {
      now.at = to
      show(now.texts[to] ?? '')
      return true
    }
    // Redo at the end of what was typed keeps the key: there is typing, nothing to redo.
    if (by === 1 && now.texts.length > 1) return steps
    const fallthrough = by < 0 ? onUndoFallthrough : steps ? onRedoFallthrough : undefined
    if (!fallthrough) return false
    // `untouched`: typed in this visit, the key stops here.
    if (fallthroughWhen === 'untouched' && typed.current) return true
    leave?.()
    if (!fallthroughKeepsTyping) visit.current = null
    fallthrough()
    return true
  }
  stepRef.current = step
  return {
    onFocus(event: FocusEvent<TypingField>) {
      visit.current = { texts: [event.currentTarget.value], at: 0 }
      typed.current = false
    },
    onInput(text: string) {
      const before = lastShown.current
      lastShown.current = text
      const now = visit.current ?? { texts: [before], at: 0 }
      visit.current = now
      if (now.texts[now.at] === text) return
      typed.current = true
      now.texts = steps ? [...now.texts.slice(0, now.at + 1), text] : [now.texts[0] ?? '', text]
      now.at = now.texts.length - 1
    },
    onBlur() {
      visit.current = null
      typed.current = false
    },
    /** Answers whether the key was the field's undo or redo (then it went no further). */
    onKeyDown(event: ReactKeyboardEvent<TypingField>): boolean {
      if (event.altKey || !(event.metaKey || event.ctrlKey) || event.nativeEvent.isComposing) return false
      const letter = event.key.toLowerCase()
      const by = letter === 'z' ? (event.shiftKey ? 1 : -1) : letter === 'y' && event.ctrlKey && !event.metaKey && !event.shiftKey ? 1 : 0
      if (by === 0 || (by === 1 && !steps)) return false
      if (!step(by)) return false
      event.preventDefault()
      event.stopPropagation()
      return true
    },
    /** A visit ends (Enter, Escape) with the field showing `text`: the next one starts from it. */
    reset(text: string) {
      visit.current = { texts: [text], at: 0 }
      typed.current = false
    },
  }
}

type Sized = {
  /** Its height on the control scale (`ControlSize`); `sm` (32px) by default. */
  size?: ControlSize
  invalid?: boolean
  /**
   * Sits in a row with text and other controls, as wide as its content or `width`, instead of
   * filling the width of its container (a field in a ribbon or a toolbar).
   */
  inline?: boolean
  /** Its width (a number is px); it then sits inline, as with `inline`. */
  width?: number | string
}

/** The inline mark and the width style of a sized control. */
function placed(inline: boolean | undefined, width: number | string | undefined, style?: CSSProperties) {
  const own = inline || width !== undefined
  return { inline: own || undefined, style: width === undefined ? style : { ...style, width } }
}

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'width'> &
  Sized &
  TypingUndoProps & {
    /** An icon (or short text) inside the field before the text: a search glass, a person. */
    prefix?: ReactNode
    /** Classes for the box around the field and its prefix (layout: width, margins). */
    wrapperClassName?: string
    /**
     * A property field's commit and cancel (a layer's name, a link's address): `value` is the
     * committed text, and the field keeps what is typed until Enter or a blur commits it (called
     * only when it differs); Escape puts the committed text back (and keeps the key from the page
     * only when there was something to put back); the focus, by Tab or a click, selects the whole
     * text. `onChange` still hears every keystroke. Without it the field is a plain input.
     */
    onCommit?: (value: string) => void
    /**
     * With `onCommit`: typing ended with Enter or Escape, so the editor can take the keyboard back.
     * Called after the field has committed (Enter) or put the committed text back (Escape), so a
     * blur inside it commits nothing more.
     */
    onDone?: () => void
    /**
     * With `onCommit`: Enter and Escape also leave the field (it blurs) before `onDone`, as a
     * property field in an inspector does. Off by default: the field keeps the keyboard.
     */
    blurOnDone?: boolean
    /**
     * `property`: a property field (a name, a value, an address in an inspector): spell checking
     * is off unless `spellCheck` says otherwise, and the field carries `data-mode="property"`.
     */
    mode?: 'property'
    /**
     * A clear button at the field's end while it holds text (a search field): a press empties it
     * as typing would (`onChange` hears `''`), keeps the keyboard in the field, then calls
     * `onClear`. `button.kui-input-clear`, named "Clear" (`inputClear`) or `clearLabel`; its test
     * id is the field's `data-testid` with `-clear`. Off by default.
     */
    clearable?: boolean
    /** The clear button's name and tooltip. */
    clearLabel?: string
    /** After the clear button emptied the field. */
    onClear?: () => void
  }

/**
 * A single-line text field. `invalid` marks it (and `aria-invalid`) after a failed check. With
 * `onCommit`, it commits on Enter or blur and cancels on Escape.
 */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  const { onCommit, onDone, blurOnDone, ...plain } = props
  return onCommit ? <CommitTextInput ref={ref} {...props} /> : plain.undoTyping ? <UndoTextInput ref={ref} {...plain} /> : <PlainTextInput ref={ref} {...plain} />
})

/** Sets a forwarded ref and an own one. */
function bothRefs<T>(own: { current: T | null }, ref: ((element: T | null) => void) | { current: T | null } | null) {
  return (element: T | null) => {
    own.current = element
    if (typeof ref === 'function') ref(element)
    else if (ref) ref.current = element
  }
}

/** A plain `TextInput` with `undoTyping`. */
const UndoTextInput = forwardRef<HTMLInputElement, Omit<TextInputProps, 'onCommit' | 'onDone' | 'blurOnDone'>>(function UndoTextInput({ undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping, onFocus, onBlur, onChange, onKeyDown, ...props }, ref) {
  const own = useRef<HTMLInputElement | null>(null)
  const typing = useTypingUndo(own, { undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping })
  return (
    <PlainTextInput
      ref={bothRefs(own, ref)}
      {...props}
      onFocus={(event) => {
        typing?.onFocus(event)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        typing?.onBlur()
        onBlur?.(event)
      }}
      onChange={(event) => {
        typing?.onInput(event.target.value)
        onChange?.(event)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!event.defaultPrevented) typing?.onKeyDown(event)
      }}
    />
  )
})

/** `TextInput` with `onCommit`: a draft while typing, committed on Enter or blur, put back on Escape. */
const CommitTextInput = forwardRef<HTMLInputElement, TextInputProps>(function CommitTextInput({ value, onCommit, onDone, blurOnDone, onChange, onFocus, onBlur, onKeyDown, onMouseDown, onMouseUp, undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping, ...props }, ref) {
  const committed = value == null ? '' : String(value)
  // What is typed and not committed yet; `null` while the field shows the committed text. The ref
  // holds it too, so a blur that Enter's or Escape's own handlers cause (in `onDone`, or
  // `blurOnDone`) sees it already dropped instead of the draft of the last render.
  const [draft, setDraftState] = useState<string | null>(null)
  const drafted = useRef<string | null>(null)
  const setDraft = (text: string | null) => {
    drafted.current = text
    setDraftState(text)
  }
  // A press that focuses the field keeps the selection the focus made, rather than placing the caret.
  const pressFocus = useRef(false)
  const own = useRef<HTMLInputElement | null>(null)
  // A text put back is the draft (the committed text: no draft); a fall-through drops the draft.
  const typing = useTypingUndo(
    own,
    { undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping },
    (text) => setDraft(text === committed ? null : text),
    () => setDraft(null),
  )
  const commit = () => {
    const text = drafted.current
    setDraft(null)
    if (text !== null && text !== committed) onCommit?.(text)
  }
  const done = (field: HTMLInputElement, shows: string) => {
    typing?.reset(shows)
    if (blurOnDone) field.blur()
    onDone?.()
  }
  return (
    <PlainTextInput
      ref={bothRefs(own, ref)}
      {...props}
      value={draft ?? committed}
      onChange={(event) => {
        typing?.onInput(event.target.value)
        setDraft(event.target.value)
        onChange?.(event)
      }}
      onFocus={(event) => {
        typing?.onFocus(event)
        event.currentTarget.select()
        onFocus?.(event)
      }}
      onMouseDown={(event) => {
        pressFocus.current = document.activeElement !== event.currentTarget
        onMouseDown?.(event)
      }}
      onMouseUp={(event) => {
        if (pressFocus.current) {
          pressFocus.current = false
          event.preventDefault()
        }
        onMouseUp?.(event)
      }}
      onBlur={(event) => {
        typing?.onBlur()
        commit()
        onBlur?.(event)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return
        if (typing?.onKeyDown(event)) return
        if (event.key === 'Enter') {
          event.preventDefault()
          const shows = drafted.current ?? committed
          commit()
          done(event.currentTarget, shows)
        } else if (event.key === 'Escape') {
          // With nothing to put back, Escape is the page's (a dialog's Cancel).
          if (drafted.current !== null && drafted.current !== committed) event.preventDefault()
          setDraft(null)
          done(event.currentTarget, committed)
        }
      }}
    />
  )
})

const PlainTextInput = forwardRef<HTMLInputElement, Omit<TextInputProps, 'onCommit' | 'onDone' | 'blurOnDone'>>(function PlainTextInput({ size = 'sm', invalid, inline, width, className, prefix, wrapperClassName, style, mode, spellCheck, undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping, clearable, clearLabel, onClear, ...props }, ref) {
  const t = useStrings()
  const affix = prefix !== undefined && prefix !== null
  const boxed = affix || Boolean(clearable)
  const place = placed(inline, width, boxed ? undefined : style)
  const own = useRef<HTMLInputElement | null>(null)
  // Whether the field holds text, for the clear button: `value` when held, else what was typed.
  const [typedText, setTypedText] = useState(() => String(props.defaultValue ?? '') !== '')
  const filled = props.value !== undefined && props.value !== null ? String(props.value) !== '' : typedText
  const { onChange } = props
  const input = (
    <input
      ref={clearable ? bothRefs(own, ref) : ref}
      className={join('kui-input', className)}
      data-size={size}
      data-inline={boxed ? undefined : place.inline}
      data-mode={mode}
      aria-invalid={invalid || undefined}
      style={boxed ? style : place.style}
      spellCheck={spellCheck ?? (mode === 'property' ? false : undefined)}
      {...props}
      onChange={
        clearable
          ? (event) => {
              setTypedText(event.target.value !== '')
              onChange?.(event)
            }
          : onChange
      }
    />
  )
  if (!boxed) return input
  const clearName = clearLabel ?? t('inputClear')
  const testId = (props as Record<string, unknown>)['data-testid']
  return (
    <span className={join(affix ? 'kui-input-affix' : 'kui-input-clearable', wrapperClassName)} data-size={size} data-inline={place.inline} data-clearable={clearable || undefined} style={place.style}>
      {affix ? (
        <span className="kui-input-prefix" aria-hidden="true">
          {prefix}
        </span>
      ) : null}
      {input}
      {clearable && filled && !props.disabled && !props.readOnly ? (
        <button
          type="button"
          className="kui-input-clear"
          tabIndex={-1}
          aria-label={clearName}
          title={clearName}
          // The keyboard stays in the field.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            const field = own.current
            if (!field) return
            typeInto(field, '')
            field.focus()
            onClear?.()
          }}
          data-testid={typeof testId === 'string' ? `${testId}-clear` : undefined}
        >
          <XIcon size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      ) : null}
    </span>
  )
})

export type PasswordInputProps = Omit<TextInputProps, 'type' | 'wrapperClassName'> & {
  /** Classes for the box around the field and its show/hide button (layout: width, margins). */
  wrapperClassName?: string
}

/**
 * A password field with a show/hide button; the button keeps out of the tab order. `className`
 * goes on the field itself, as on TextInput.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput({ size = 'sm', className, wrapperClassName, ...props }, ref) {
  const t = useStrings()
  const [visible, setVisible] = useState(false)
  const label = visible ? t('passwordHide') : t('passwordShow')
  const Icon = visible ? EyeOffIcon : EyeIcon
  return (
    <span className={join('kui-password', wrapperClassName)} data-size={size}>
      <TextInput ref={ref} size={size} className={className} {...props} type={visible ? 'text' : 'password'} />
      <button type="button" className="kui-password-toggle" aria-label={label} title={label} tabIndex={-1} onClick={() => setVisible((value) => !value)}>
        <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
    </span>
  )
})

export type AutoSize = { minRows?: number; maxRows?: number }

/**
 * Grows a text area with its text, between `minRows` and `maxRows` lines (it scrolls past
 * `maxRows`); measured again whenever `value` changes; `null` options leave it alone. For a text
 * area of your own; Textarea takes `autoSize` instead.
 */
export function useAutoSize(ref: RefObject<HTMLTextAreaElement | null>, value: unknown, options: AutoSize | null = {}) {
  const off = options === null
  const minRows = options?.minRows ?? 1
  const maxRows = options?.maxRows
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || off) return
    const style = getComputedStyle(element)
    const line = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) || 14) * 1.4
    const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
    const border = (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0)
    element.style.height = 'auto'
    // `scrollHeight` is rounded to whole pixels: a fractional line height (16.8 px) must not read
    // one line as two. The text is whole lines, so the nearest count is the count.
    const lines = Math.max(1, Math.round((element.scrollHeight - padding) / line))
    const rows = Math.max(minRows, Math.min(maxRows ?? Number.POSITIVE_INFINITY, lines))
    element.style.height = `${rows * line + padding + border}px`
    element.style.overflowY = maxRows !== undefined && lines > maxRows ? 'auto' : 'hidden'
  }, [ref, value, off, minRows, maxRows])
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  TypingUndoProps & {
  invalid?: boolean
  /** Grows with its text (between `minRows` and `maxRows` lines, when given). */
  autoSize?: boolean | AutoSize
  /**
   * Its text size and padding on the control scale (`ControlSize`), to sit with fields of that
   * size; from `xs` down it is at least one line tall instead of 96px. Without it: 96px tall, the
   * editor's text size.
   */
  size?: ControlSize
}

/** Multi-line text. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ invalid, autoSize, size, className, undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping, ...props }, ref) {
  const own = useRef<HTMLTextAreaElement | null>(null)
  useAutoSize(own, props.value, autoSize ? (typeof autoSize === 'object' ? autoSize : {}) : null)
  const typing = useTypingUndo(own, { undoTyping, onUndoFallthrough, onRedoFallthrough, fallthroughWhen, fallthroughKeepsTyping })
  const { onFocus, onBlur, onChange, onKeyDown } = props
  return (
    <textarea
      ref={bothRefs(own, ref)}
      className={join('kui-textarea', className)}
      data-size={size}
      data-auto-size={autoSize ? true : undefined}
      aria-invalid={invalid || undefined}
      {...props}
      {...(typing
        ? {
            onFocus: (event: FocusEvent<HTMLTextAreaElement>) => {
              typing.onFocus(event)
              onFocus?.(event)
            },
            onBlur: (event: FocusEvent<HTMLTextAreaElement>) => {
              typing.onBlur()
              onBlur?.(event)
            },
            onChange: (event: FormEvent<HTMLTextAreaElement> & { target: HTMLTextAreaElement }) => {
              typing.onInput(event.currentTarget.value)
              onChange?.(event as Parameters<NonNullable<typeof onChange>>[0])
            },
            onKeyDown: (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
              onKeyDown?.(event)
              if (!event.defaultPrevented) typing.onKeyDown(event)
            },
          }
        : null)}
    />
  )
})

export type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'width' | 'prefix'> &
  Sized & {
    /** An icon or a short mark before the value, inside the box (`kui-input-prefix`), as `TextInput`'s prefix: a line style's icon, a font's sample. */
    prefix?: ReactNode
  }

/**
 * A drop-down. It stays a native select, as kits' do, for the platform's popup and accessibility,
 * drawn as Tessera's control. Children are `<option>`s. `className` and `width` go on the box
 * around the select (`kui-select`); `style` and the other props on the select.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ size = 'sm', invalid, inline, width, className, prefix, children, ...props }, ref) {
  const place = placed(inline, width)
  const affix = prefix !== undefined && prefix !== null
  return (
    <span className={join('kui-select', className)} data-size={size} data-inline={place.inline} data-prefix={affix || undefined} style={place.style}>
      {affix ? (
        <span className="kui-input-prefix" aria-hidden="true">
          {prefix}
        </span>
      ) : null}
      <select ref={ref} aria-invalid={invalid || undefined} {...props}>
        {children}
      </select>
      <ChevronDownIcon className="kui-select-chevron" size={size === '3xs' ? 10 : size === '2xs' || size === 'xs' ? 12 : 14} strokeWidth={ICON_STROKE} aria-hidden="true" />
    </span>
  )
})

export type FieldProps = {
  label: ReactNode
  /** Help under the control; replaced by `error` when there is one. */
  hint?: ReactNode
  error?: ReactNode
  /** The control. Given a function, it receives the ids to put on it (`id`, `aria-describedby`). */
  children: ReactNode | ((ids: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode)
  className?: string
}

/** A label, a control, and its help or error, wired together for screen readers. */
export function Field({ label, hint, error, children, className }: FieldProps) {
  const id = useId()
  const noteId = `${id}-note`
  const note = error ?? hint
  const describedBy = note ? noteId : undefined
  return (
    <div className={join('kui-form-field', className)} data-invalid={error ? true : undefined}>
      <label className="kui-form-label" htmlFor={id}>
        {label}
      </label>
      {typeof children === 'function' ? children({ id, describedBy, invalid: Boolean(error) }) : children}
      {note ? (
        <p id={noteId} className="kui-form-note" role={error ? 'alert' : undefined}>
          {note}
        </p>
      ) : null}
    </div>
  )
}

/** A product card: 12px radius, a hairline, a light shadow. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={join('kui-card', className)} {...props} />
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={join('kui-card-header', className)} {...props} />
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={join('kui-card-content', className)} {...props} />
}

type DataAttributes = { [data: `data-${string}`]: string | number | boolean | undefined }

export type DisclosureProps = Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> & {
  title: ReactNode
  defaultOpen?: boolean
  /** Open, when the screen holds the state (with `onOpenChange`). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Called when the person closes it. */
  onClose?: () => void
  children?: ReactNode
  className?: string
  /** The wrapper's test id; the trigger's is `${testId}-trigger` unless `triggerProps` gives one; a header row's `${testId}-header`. */
  testId?: string
  /**
   * Attributes for the trigger button: a `title` tooltip, a `data-testid`, `data-*` marks,
   * `aria-*`, handlers. Its own `type`, `aria-expanded` and `aria-controls` stay.
   */
  triggerProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'> & DataAttributes
  /**
   * Controls at the end of the header row (Reset, a menu, a section's add button). Their presses
   * do not open or close the section. With `actions`, `lead`, `headerProps` or `toggleOn`, the
   * header is a row of its own (`kui-disclosure-header`) holding the trigger.
   */
  actions?: ReactNode
  /** Controls before the title (an effect's on/off toggle): after the chevron with `toggleOn="chevron"`, else before the trigger. */
  lead?: ReactNode
  /**
   * What opens and closes it: the whole `title` trigger (the default), or only the `chevron`
   * (`kui-disclosure-toggle`, named by the title): the rest of the header is then free to be
   * pressed to select the section or dragged by it (`headerProps`).
   */
  toggleOn?: 'title' | 'chevron'
  /** Attributes for the header row: `draggable` and the drag handlers, `onClick` to select, `aria-selected`, `data-*`, `className`, a `style` width. */
  headerProps?: HTMLAttributes<HTMLDivElement> & DataAttributes
  /** The chevron's size, px (16 by default): 12 for a dense panel's rows. */
  chevronSize?: number
  /**
   * Content beside the header, in one row with it (`kui-disclosure-row`, the header first, then
   * `kui-disclosure-after`): Effect Controls' keyframe lane column. Give the header its width
   * through `headerProps.style`.
   */
  after?: ReactNode
}

/**
 * A section that opens and closes under its title. Attributes not listed here (`role`,
 * `aria-label`, `data-*`, `style`) go on the wrapper.
 */
export function Disclosure({ title, defaultOpen = false, open: held, onOpenChange, onClose, children, className, testId, triggerProps, actions, lead, toggleOn, headerProps, chevronSize = 16, after, ...rest }: DisclosureProps) {
  const [own, setOwn] = useState(defaultOpen)
  const open = held ?? own
  const setOpen = (next: boolean) => {
    if (held === undefined) setOwn(next)
    onOpenChange?.(next)
  }
  const bodyId = useId()
  const titleId = useId()
  const { className: triggerClassName, onClick: triggerClick, ...trigger } = triggerProps ?? {}
  const chevronOnly = toggleOn === 'chevron'
  const header = chevronOnly || toggleOn !== undefined || has(actions) || has(lead) || headerProps !== undefined || has(after)
  const toggleButton = (
    <button
      data-testid={testId ? `${testId}-trigger` : undefined}
      {...trigger}
      type="button"
      className={join(chevronOnly ? 'kui-disclosure-toggle' : 'kui-disclosure-trigger', triggerClassName)}
      aria-expanded={open}
      aria-controls={bodyId}
      aria-labelledby={chevronOnly && trigger['aria-label'] === undefined ? titleId : undefined}
      onClick={(event) => {
        triggerClick?.(event)
        if (event.defaultPrevented) return
        if (chevronOnly) event.stopPropagation()
        setOpen(!open)
        if (open) onClose?.()
      }}
    >
      <ChevronDownIcon className="kui-disclosure-chevron" size={chevronSize} strokeWidth={ICON_STROKE} aria-hidden="true" />
      {chevronOnly ? null : <span>{title}</span>}
    </button>
  )
  const { className: headerClassName, ...headerRest } = headerProps ?? {}
  const headerRow = header ? (
    <div data-testid={testId ? `${testId}-header` : undefined} {...headerRest} className={join('kui-disclosure-header', headerClassName)} data-toggle-on={chevronOnly ? 'chevron' : undefined}>
      {!chevronOnly && has(lead) ? <span className="kui-disclosure-lead">{lead}</span> : null}
      {toggleButton}
      {chevronOnly && has(lead) ? <span className="kui-disclosure-lead">{lead}</span> : null}
      {chevronOnly ? (
        <span id={titleId} className="kui-disclosure-title">
          {title}
        </span>
      ) : null}
      {has(actions) ? (
        <span className="kui-disclosure-actions" onClick={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}>
          {actions}
        </span>
      ) : null}
    </div>
  ) : null
  return (
    <div data-open={open || undefined} data-testid={testId} {...rest} className={join('kui-disclosure', className)}>
      {header ? (
        has(after) ? (
          <div className="kui-disclosure-row">
            {headerRow}
            <div className="kui-disclosure-after">{after}</div>
          </div>
        ) : (
          headerRow
        )
      ) : (
        toggleButton
      )}
      {open ? (
        <div id={bodyId} className="kui-disclosure-body">
          {children}
        </div>
      ) : null}
    </div>
  )
}

function has(node: ReactNode) {
  return node !== undefined && node !== null && node !== false
}

function join(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ')
}

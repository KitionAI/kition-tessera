/** @jsxRuntime automatic */
/**
 * NoticeCard: a non-modal card in a corner of the window, for a prompt the person may act on or
 * close (a tip, what is new, a request for feedback). It takes no focus and holds no backdrop.
 */
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { XIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import type { IconComponent } from './icon'
import { Button, ICON_STROKE, type ControlSize } from './ui'

/** A corner of the window. */
export type NoticeCardPlacement = 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start'

/** A button of a NoticeCard. */
export type NoticeCardAction = {
  label: ReactNode
  onClick: () => void
  /** Drawn before the label. */
  icon?: IconComponent
  /** Its work runs: a spinner in place of the icon, and the button does nothing until it ends. */
  busy?: boolean
}

export type NoticeCardProps = {
  title: ReactNode
  /** The body under the title. */
  children?: ReactNode
  /** Drawn before the title. */
  icon?: IconComponent
  /** The main action, as a primary button. */
  primary?: NoticeCardAction
  /** A second action, as a secondary button before the primary one. */
  secondary?: NoticeCardAction
  /** Shows a close button, and Escape calls it (unless something else took the key, or an IME is composing). */
  onClose?: () => void
  /** The corner it sits in. */
  placement?: NoticeCardPlacement
  /**
   * Its distance in px from the window's edges: one number for both, or `{ x, y }` (y from the top
   * or bottom edge, x from the side), so a host keeps it clear of a tab strip or a status bar.
   */
  offset?: number | { x?: number; y?: number }
  /** The size of its buttons, on the control scale. */
  size?: ControlSize
  className?: string
  testId?: string
}

const DEFAULT_OFFSET = 16

/**
 * A non-modal card in a corner of the window (bottom right by default): a title, a body, a primary
 * and a secondary action, and a close button. It is a `complementary` landmark named by its title.
 */
export function NoticeCard({ title, children, icon: Icon, primary, secondary, onClose, placement = 'bottom-end', offset = DEFAULT_OFFSET, size = 'sm', className, testId }: NoticeCardProps) {
  const t = useStrings()
  const titleId = useId()
  const close = useRef(onClose)
  close.current = onClose
  const closable = Boolean(onClose)

  useEffect(() => {
    if (!closable) return undefined
    // On the window as the key bubbles, so a menu, a dialog or a field that took Escape first
    // (`preventDefault`) keeps it, and a key that ends an IME composition is the IME's.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229) return
      close.current?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closable])

  const x = typeof offset === 'number' ? offset : (offset.x ?? DEFAULT_OFFSET)
  const y = typeof offset === 'number' ? offset : (offset.y ?? DEFAULT_OFFSET)
  const [block, inline] = placement.split('-') as ['top' | 'bottom', 'start' | 'end']
  const style: CSSProperties = { [block]: y, [inline === 'end' ? 'insetInlineEnd' : 'insetInlineStart']: x }

  return (
    <section role="complementary" aria-labelledby={titleId} className={['kui-notice-card', className].filter(Boolean).join(' ')} data-placement={placement} style={style} data-testid={testId}>
      <div className="kui-notice-card-head">
        {Icon ? <Icon className="kui-notice-card-icon" size={16} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
        <div id={titleId} className="kui-notice-card-title">
          {title}
        </div>
        {onClose ? (
          <button type="button" className="kui-notice-card-close" aria-label={t('close')} onClick={onClose} data-testid={testId ? `${testId}-close` : undefined}>
            <XIcon size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {children ? <div className="kui-notice-card-body">{children}</div> : null}
      {primary || secondary ? (
        <div className="kui-notice-card-actions">
          {secondary ? <ActionButton action={secondary} variant="secondary" size={size} testId={testId ? `${testId}-secondary` : undefined} /> : null}
          {primary ? <ActionButton action={primary} variant="primary" size={size} testId={testId ? `${testId}-primary` : undefined} /> : null}
        </div>
      ) : null}
    </section>
  )
}

function ActionButton({ action, variant, size, testId }: { action: NoticeCardAction; variant: 'primary' | 'secondary'; size: ControlSize; testId?: string }) {
  const { label, onClick, icon: Icon, busy } = action
  return (
    <Button
      variant={variant}
      size={size}
      loading={busy}
      aria-disabled={busy || undefined}
      onClick={() => {
        if (!busy) onClick()
      }}
      data-testid={testId}
    >
      {Icon && !busy ? <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
      {label}
    </Button>
  )
}

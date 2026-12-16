/** @jsxRuntime automatic */
/**
 * Overlays for hosts and kit editors: modal dialogs, popovers, a switch, a side sheet, a confirm
 * dialog, and a command list. Modal, popover, and switch draw Radix's accessible primitives
 * (focus trap, Escape, outside press, positioning) in Tessera's style; the command list draws cmdk.
 * Styled only through the theme tokens (styles.css, "Overlays").
 */
import { Command as CommandPrimitive } from 'cmdk'
import { createContext, forwardRef, useCallback, useContext, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref, type RefObject } from 'react'
import { Dialog as DialogPrimitive, Popover as PopoverPrimitive, Switch as SwitchPrimitive, Tooltip as TooltipPrimitive } from 'radix-ui'
import { XIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { pressedControl, useDialogFocus, watchPresses } from './hooks'
import { keepEscapeForAbove, openLayerPortals, PortalLayers, useLayer, useRadixLayer, type LayerHandle } from './layers'
import { Button, ICON_STROKE } from './ui'

function join(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ')
}

/** Sets every ref given (an object or a callback) to `value`. */
function setRefs<T>(value: T | null, ...refs: (Ref<T> | undefined)[]) {
  for (const ref of refs) {
    if (typeof ref === 'function') ref(value)
    else if (ref) (ref as { current: T | null }).current = value
  }
}

/**
 * A Radix panel's element, kept in `own`, and whether it is mounted: the wrappers render while
 * their dialog or popover is closed too, and a layer is on the stack only while its panel is there
 * (a closed one would take the Escape of the layer under it). The ref callback is stable, so React
 * calls it only as the panel mounts and unmounts; it passes the element on to the kit's `ref`.
 */
function useMountedPanel(ref: Ref<HTMLDivElement> | undefined, onMount?: (element: HTMLDivElement) => void) {
  const own = useRef<HTMLDivElement | null>(null)
  const [mounted, setMounted] = useState(false)
  const latest = useRef({ ref, onMount })
  latest.current = { ref, onMount }
  const panelRef = useCallback((element: HTMLDivElement | null) => {
    setRefs(element, own, latest.current.ref)
    if (element) latest.current.onMount?.(element)
    setMounted(element !== null)
  }, [])
  return { own, mounted, panelRef }
}

/**
 * The element that had the keyboard as a panel opened, and its return there as it closes when
 * nothing else took the keyboard (a dialog opened from state, with no trigger to go back to).
 * Radix gives the focus back to the trigger; without one it went to the page.
 */
function useFocusBack(enabled: boolean) {
  useEffect(watchPresses, [])
  // The control pressed to open it (WebKit gives a pressed button no focus), then what had the keyboard.
  const opener = useRef<{ pressed: HTMLElement | null; focused: HTMLElement | null } | null>(null)
  const note = () => {
    // Once an opening: the panel's ref is set again as it renders (by then the focus is inside).
    const was = opener.current
    if (was && (was.pressed?.isConnected || was.focused?.isConnected)) return
    const now = typeof document === 'undefined' ? null : document.activeElement
    const focused = now instanceof HTMLElement && now !== document.body ? now : null
    const pressed = pressedControl(focused)
    opener.current = focused || pressed ? { pressed, focused } : null
  }
  const giveBack = (event: Event) => {
    const was = opener.current
    opener.current = null
    // The kit's own `onCloseAutoFocus` that moved it, or asked for nothing: theirs.
    if (!enabled || !was || event.defaultPrevented) return
    queueMicrotask(() => {
      const now = document.activeElement
      if (!(now === null || now === document.body || now === document.documentElement)) return
      // The pressed control while it is there (a menu row that opened it is gone by now), else what had the keyboard.
      const back = was.pressed?.isConnected ? was.pressed : was.focused?.isConnected ? was.focused : null
      back?.focus({ preventScroll: true })
    })
  }
  return { note, giveBack }
}

/** The element a Radix outside event is about: what was pressed or focused. */
function outsideTarget(event: Event): EventTarget | null {
  const original = (event as CustomEvent<{ originalEvent?: Event }>).detail?.originalEvent
  return original?.target ?? event.target
}

/** Keeps a Radix layer open for a press or focus in a Tessera layer opened above it (a menu from a popover). */
function keepForAbove(event: Event, layer: LayerHandle) {
  if (layer.aboveContains(outsideTarget(event))) event.preventDefault()
}

/* Modal */

export type ModalProps = ComponentProps<typeof DialogPrimitive.Root>

/** A modal dialog. Controlled with `open` and `onOpenChange`; Escape and an outside press close it. */
export function Modal(props: ModalProps) {
  return <DialogPrimitive.Root {...props} />
}

export const ModalTrigger = DialogPrimitive.Trigger
export const ModalClose = DialogPrimitive.Close

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | 'none'

export type ModalContentProps = ComponentProps<typeof DialogPrimitive.Content> & {
  /** Its widest: `xs` 320px to `4xl` 896px; `none` leaves the width to `className`. */
  size?: ModalSize
  /** No close button in the corner (the footer has its own way out). */
  hideClose?: boolean
  /** When false, an outside press does not close it (Escape still does). */
  dismissible?: boolean
  /** Keeps focus where it was instead of moving it into the dialog when it opens. */
  disableAutoFocus?: boolean
  /** A long dialog: the header and footer stay put with hairlines, and `ModalBody` scrolls between them. */
  fixed?: boolean
  /**
   * As it closes, the keyboard goes back to the element that had it when the dialog opened, when
   * nothing else has it then (a dialog opened from state, without a `ModalTrigger`; one with a
   * trigger goes back to the trigger). An element gone by then is passed over (the page keeps
   * it). `false`: the page keeps it. True by default.
   */
  returnFocus?: boolean
}

/** The dialog's panel, over a dimmed page: 12px radius, a hairline, the modal shadow. */
export function ModalContent({ size = 'lg', hideClose, dismissible = true, disableAutoFocus, fixed, returnFocus = true, className, children, onOpenAutoFocus, onCloseAutoFocus, onPointerDownOutside, onFocusOutside, onEscapeKeyDown, ref, ...props }: ModalContentProps) {
  const back = useFocusBack(returnFocus)
  // On the layer stack while it is open: a menu or popover opened from the modal (drawn at the end
  // of the page) takes Escape first, and a press or focus in it is not outside the modal.
  const { own, mounted, panelRef } = useMountedPanel(ref, back.note)
  const layer = useRadixLayer(mounted, own)
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="kui-modal-overlay" />
      <DialogPrimitive.Content
        className={join('kui-modal', className)}
        data-size={size}
        data-fixed={fixed || undefined}
        ref={panelRef}
        onOpenAutoFocus={(event) => {
          if (disableAutoFocus) event.preventDefault()
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          back.giveBack(event)
        }}
        onPointerDownOutside={(event) => {
          if (!dismissible) event.preventDefault()
          keepForAbove(event, layer)
          onPointerDownOutside?.(event)
        }}
        onFocusOutside={(event) => {
          keepForAbove(event, layer)
          onFocusOutside?.(event)
        }}
        onEscapeKeyDown={(event) => {
          keepEscapeForAbove(event, layer)
          onEscapeKeyDown?.(event)
        }}
        {...props}
      >
        {/* Its panel is transformed (centred): a menu opened in it draws at the end of the page. */}
        <PortalLayers>{children}</PortalLayers>
        {hideClose ? null : <ModalCloseButton />}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/**
 * The close button in a modal's corner. ModalContent draws one; with `hideClose`, place your own,
 * for one you can disable (`disabled` while an import runs).
 */
export function ModalCloseButton({ className, ...props }: ComponentProps<typeof DialogPrimitive.Close>) {
  const t = useStrings()
  return (
    <DialogPrimitive.Close className={join('kui-modal-close', className)} aria-label={t('close')} {...props}>
      <XIcon size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
    </DialogPrimitive.Close>
  )
}

/** The content between a modal's header and footer; it scrolls in a `fixed` modal. */
export function ModalBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={join('kui-modal-body', className)} {...props} />
}

/** The title and description at the top of a modal. */
export function ModalHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={join('kui-modal-header', className)} {...props} />
}

/** The actions at the bottom of a modal, right-aligned; full width on a narrow window. */
export function ModalFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={join('kui-modal-footer', className)} {...props} />
}

export function ModalTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={join('kui-modal-title', className)} {...props} />
}

export function ModalDescription({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={join('kui-modal-description', className)} {...props} />
}

/* Popover */

/** The element a `PopoverAnchor` placed (for `anchorInside`). */
const PopoverAnchorContext = createContext<RefObject<Element | null> | null>(null)

/** Floating content anchored to a trigger: filters, pickers, small forms. */
export function Popover(props: ComponentProps<typeof PopoverPrimitive.Root>) {
  const anchor = useRef<Element | null>(null)
  return (
    <PopoverAnchorContext.Provider value={anchor}>
      <PopoverPrimitive.Root {...props} />
    </PopoverAnchorContext.Provider>
  )
}

export const PopoverTrigger = PopoverPrimitive.Trigger

/** Places the popover beside this element in place of its trigger (a field, a row). */
export function PopoverAnchor({ ref, ...props }: ComponentProps<typeof PopoverPrimitive.Anchor>) {
  const anchor = useContext(PopoverAnchorContext)
  return <PopoverPrimitive.Anchor {...props} ref={(element: HTMLDivElement | null) => setRefs<Element>(element, anchor ?? undefined, ref as Ref<Element> | undefined)} />
}

export const PopoverClose = PopoverPrimitive.Close

export type PopoverContentProps = ComponentProps<typeof PopoverPrimitive.Content> & {
  /**
   * Leaves the focus where it is as the popover opens and closes (the keyboard stays with the
   * editor's canvas or the field that opened it), in place of moving it into the panel and back to
   * the trigger.
   */
  keepFocus?: boolean
  /**
   * A press on the `PopoverAnchor`'s element is not a press outside (the anchor's own click opens
   * and closes the popover, rather than the press closing it and the click opening it again).
   */
  anchorInside?: boolean
  /**
   * As it closes, the keyboard goes back to the element that had it when the popover opened, when
   * nothing else has it then (a popover opened from state at a `PopoverAnchor`, with no trigger).
   * Not with `keepFocus`. `false`: the page keeps it. True by default.
   */
  returnFocus?: boolean
  /** Called once the popover is placed beside its anchor, before its fade-in starts. */
  onPlaced?: () => void
}

/**
 * The popover's panel: 12px radius, a hairline, the floating shadow; 288px wide unless `className`
 * says otherwise. It is on Tessera's layer stack: with a menu, a popover or a kit window
 * (`useLayer`) opened above it, Escape and a press in that layer go to it first.
 */
export function PopoverContent({ align = 'center', sideOffset = 4, className, keepFocus, anchorInside, returnFocus = true, onOpenAutoFocus, onCloseAutoFocus, onEscapeKeyDown, onInteractOutside, style, ref, ...props }: PopoverContentProps) {
  const anchor = useContext(PopoverAnchorContext)
  const back = useFocusBack(returnFocus && !keepFocus)
  // Opened above layers drawn at the end of the page (a menu it came from): it stacks over them.
  // Counted as its panel mounts (this wrapper renders while the popover is closed too), once per
  // opening: a menu opened from the popover later stays above it.
  const [over, setOver] = useState(0)
  const { own, mounted, panelRef } = useMountedPanel(ref, () => {
    back.note()
    const now = openLayerPortals()
    setOver((was) => (was === now ? was : now))
  })
  // On the layer stack while it is open.
  const layer = useRadixLayer(mounted, own)
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={join('kui-popover-panel', className)}
        data-over-layers={over > 0 || undefined}
        style={over > 0 ? ({ '--kui-layer-depth': over + 1, ...style } as CSSProperties) : style}
        ref={panelRef}
        onOpenAutoFocus={(event) => {
          if (keepFocus) event.preventDefault()
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={(event) => {
          if (keepFocus) event.preventDefault()
          onCloseAutoFocus?.(event)
          back.giveBack(event)
        }}
        onEscapeKeyDown={(event) => {
          keepEscapeForAbove(event, layer)
          onEscapeKeyDown?.(event)
        }}
        onInteractOutside={(event) => {
          keepForAbove(event, layer)
          const target = outsideTarget(event)
          // A focus coming back into the panel (from a menu it opened, as that closes) is not outside.
          if (target instanceof Node && own.current?.contains(target)) event.preventDefault()
          if (anchorInside && target instanceof Node && anchor?.current?.contains(target)) event.preventDefault()
          onInteractOutside?.(event)
        }}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

/* Tooltip */

const InsideTooltipProvider = createContext(false)

/** Shares one hover delay among the tooltips inside it (`delayDuration`, 200 ms by default), so moving between them skips the wait. */
export function TooltipProvider({ delayDuration = 200, ...props }: ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <InsideTooltipProvider.Provider value={true}>
      <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
    </InsideTooltipProvider.Provider>
  )
}

/** A short label shown on hover or keyboard focus. Works on its own; a TooltipProvider above it shares one delay among several. */
export function Tooltip(props: ComponentProps<typeof TooltipPrimitive.Root>) {
  const provided = useContext(InsideTooltipProvider)
  const root = <TooltipPrimitive.Root {...props} />
  return provided ? root : <TooltipProvider>{root}</TooltipProvider>
}

export const TooltipTrigger = TooltipPrimitive.Trigger

/** The tooltip's bubble: dark, small, above the page. */
export function TooltipContent({ className, sideOffset = 4, ...props }: ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content sideOffset={sideOffset} className={join('kui-tooltip', className)} {...props} />
    </TooltipPrimitive.Portal>
  )
}

/* Badge */

/** A small count or status beside a label (records in a view, a beta mark). */
export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={join('kui-badge', className)} {...props} />
}

/* Switch */

export type SwitchProps = ComponentProps<typeof SwitchPrimitive.Root>

/** An on/off switch for a setting that applies at once. Controlled with `checked` and `onCheckedChange`. */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch({ className, ...props }, ref) {
  return (
    <SwitchPrimitive.Root ref={ref} className={join('kui-switch', className)} {...props}>
      <SwitchPrimitive.Thumb className="kui-switch-thumb" />
    </SwitchPrimitive.Root>
  )
})

/* Sheet */

export type SheetProps = {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  /** Actions at the bottom, right-aligned. */
  footer?: ReactNode
  /** With unsaved changes, closing (Escape, the backdrop, the close button) calls `onRequestClose` instead. */
  dirty?: boolean
  onRequestClose?: () => void
  /** Its width in pixels. */
  width?: number
  /** Its accessible name, when `title` is not plain text (a logo and a name). */
  label?: string
  /** The edge it slides in from: `right` (default, editing beside the work) or `left` (an app's navigation on a phone). */
  side?: 'left' | 'right'
  /** Test id of the sheet; its parts take `${testId}-backdrop`, `-header`, `-close`, `-footer`, `-actions`. */
  testId?: string
  /** Actions in the header, before the close button (`div.kui-sheet-actions`, `${testId}-actions`): Save, a menu. */
  actions?: ReactNode
  /** Class names added to the sheet's panel (`aside.kui-sheet`). */
  className?: string
  /**
   * `false`: a panel beside the work, not over it (a record's drawer beside a table): no dimming
   * and no backdrop, the page behind stays usable, Tab goes on out of it, no `aria-modal`. It
   * takes the focus as it opens and gives it back as it closes; Escape pressed in it closes it.
   * True by default.
   */
  modal?: boolean
  /**
   * `container`: placed in its nearest positioned ancestor (`position: absolute`, the editor's
   * area) rather than the window (`window`, the default).
   */
  within?: 'window' | 'container'
}

/** A panel that slides in from the right over a dimmed page, for editing one thing beside the work. */
export function Sheet({ open, onClose, title, label, children, footer, dirty = false, onRequestClose, width = 400, side = 'right', testId = 'sheet', actions, className, modal = true, within = 'window' }: SheetProps) {
  const t = useStrings()
  const [visible, setVisible] = useState(false)
  const close = useRef(() => {})
  close.current = () => {
    if (dirty && onRequestClose) onRequestClose()
    else onClose()
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  // Escape closes it, unless a layer opened above it (a menu, a popover) is open: that one first.
  const panel = useRef<HTMLElement | null>(null)
  // A sheet beside the page (`modal={false}`) takes Escape only from inside it: the page's own keys keep theirs.
  const layer = useLayer(open, panel, { onEscape: () => close.current(), respectPrevented: false, escapeFrom: modal ? 'anywhere' : 'inside' })

  if (!open) return null
  return (
    <SheetPanel panelRef={panel} title={title} footer={footer} actions={actions} className={className} width={width} side={side} visible={visible} testId={testId} label={label ?? (typeof title === 'string' ? title : t('sheet'))} closeLabel={t('close')} onClose={() => close.current()} modal={modal} within={within} onKeyDown={modal ? undefined : layer.onKeyDown}>
      {children}
    </SheetPanel>
  )
}

function SheetPanel({ panelRef, title, footer, actions, className, width, side, visible, testId, label, closeLabel, onClose, children, modal, within, onKeyDown }: { panelRef: RefObject<HTMLElement | null>; title: ReactNode; footer?: ReactNode; actions?: ReactNode; className?: string; width: number; side: 'left' | 'right'; visible: boolean; testId: string; label: string; closeLabel: string; onClose: () => void; children: ReactNode; modal: boolean; within: 'window' | 'container'; onKeyDown?: (event: ReactKeyboardEvent<HTMLElement>) => void }) {
  const focus = useDialogFocus<HTMLElement>({ trap: modal })
  const ref = (element: HTMLElement | null) => setRefs(element, focus, panelRef)
  return (
    <>
      {modal ? <div data-testid={`${testId}-backdrop`} className="kui-sheet-backdrop" data-visible={visible || undefined} data-within={within === 'container' ? 'container' : undefined} onClick={onClose} aria-hidden="true" /> : null}
      <aside
        data-testid={testId}
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal={modal ? 'true' : undefined}
        aria-label={label}
        className={join('kui-sheet', className)}
        data-side={side}
        data-visible={visible || undefined}
        data-modal={modal ? undefined : 'false'}
        data-within={within === 'container' ? 'container' : undefined}
        style={{ width }}
        onKeyDown={onKeyDown}
      >
        <header data-testid={`${testId}-header`} className="kui-sheet-header">
          <div className="kui-sheet-title">{title}</div>
          {actions !== undefined && actions !== null ? (
            <div data-testid={`${testId}-actions`} className="kui-sheet-actions">
              {actions}
            </div>
          ) : null}
          <button type="button" data-testid={`${testId}-close`} className="kui-sheet-close" onClick={onClose} aria-label={closeLabel}>
            <XIcon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        </header>
        <div className="kui-sheet-body">{children}</div>
        {footer ? (
          <div data-testid={`${testId}-footer`} className="kui-sheet-footer">
            {footer}
          </div>
        ) : null}
      </aside>
    </>
  )
}

/* Confirm */

export type ConfirmOptions = {
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  /** `danger` draws the confirm button as destructive and puts focus on Cancel. */
  variant?: 'default' | 'danger'
  /** `data-testid` of the dialog, for tests that target one confirm. */
  testId?: string
}

/** Asks, and resolves true when the person confirms; false on Cancel, Escape, or an outside press. */
export type ConfirmFn = (options: ConfirmOptions | string) => Promise<boolean>

type ConfirmEntry = { id: number; options: ConfirmOptions; resolve: (value: boolean) => void }

const ConfirmContext = createContext<ConfirmFn | null>(null)

let nextConfirmId = 0

/** Lets `useConfirm` ask from anywhere inside it; asks queue and show one at a time. */
export function ConfirmProvider({ children }: { children?: ReactNode }) {
  const [current, setCurrent] = useState<ConfirmEntry | null>(null)
  const queue = useRef<ConfirmEntry[]>([])
  const showing = useRef<ConfirmEntry | null>(null)

  const confirm = useCallback<ConfirmFn>((options) => {
    const resolved = typeof options === 'string' ? { message: options } : options
    return new Promise<boolean>((resolve) => {
      const entry = { id: nextConfirmId++, options: resolved, resolve }
      if (showing.current === null) {
        showing.current = entry
        setCurrent(entry)
      } else {
        queue.current.push(entry)
      }
    })
  }, [])

  useEffect(
    () => () => {
      showing.current?.resolve(false)
      for (const entry of queue.current) entry.resolve(false)
      queue.current = []
      showing.current = null
    },
    [],
  )

  const settle = useCallback(
    (value: boolean) => {
      current?.resolve(value)
      const next = queue.current.shift() ?? null
      showing.current = next
      setCurrent(next)
    },
    [current],
  )

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {current ? <ConfirmDialog key={current.id} options={current.options} onSettle={settle} /> : null}
    </ConfirmContext.Provider>
  )
}

/** The `confirm` function of the nearest `ConfirmProvider`. */
export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext)
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>')
  return confirm
}

function ConfirmDialog({ options, onSettle }: { options: ConfirmOptions; onSettle: (value: boolean) => void }) {
  const t = useStrings()
  const { title, message, confirmLabel, cancelLabel, variant = 'default', testId } = options
  const confirmRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const settled = useRef(false)
  const settleOnce = (value: boolean) => {
    if (settled.current) return
    settled.current = true
    onSettle(value)
  }

  // A destructive confirm focuses Cancel, so Enter does not destroy by accident.
  useEffect(() => {
    const target = variant === 'danger' ? cancelRef : confirmRef
    const id = setTimeout(() => target.current?.focus(), 0)
    return () => clearTimeout(id)
  }, [variant])

  return (
    <Modal open onOpenChange={(open) => (open ? undefined : settleOnce(false))}>
      <ModalContent hideClose disableAutoFocus size="sm" data-testid={testId}>
        <ModalHeader>
          <ModalTitle className={title ? undefined : 'kui-visually-hidden'}>{title ?? message}</ModalTitle>
          <ModalDescription data-testid="confirm-message">{message}</ModalDescription>
        </ModalHeader>
        <ModalFooter>
          <Button ref={cancelRef} data-testid="cancel-btn" variant="secondary" size="md" onClick={() => settleOnce(false)}>
            {cancelLabel ?? t('cancel')}
          </Button>
          <Button ref={confirmRef} data-testid="confirm-btn" variant={variant === 'danger' ? 'danger' : 'primary'} size="md" onClick={() => settleOnce(true)}>
            {confirmLabel ?? t('confirm')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

/* Command */

/** A searchable list of commands or choices (cmdk): type to filter, arrows and Enter to pick. */
export function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive className={join('kui-command', className)} {...props} />
}

export function CommandInput({ className, wrapClassName, ...props }: ComponentProps<typeof CommandPrimitive.Input> & { wrapClassName?: string }) {
  return (
    <div className={join('kui-command-input-wrap', wrapClassName)}>
      <CommandPrimitive.Input className={join('kui-input', className)} data-size="md" {...props} />
    </div>
  )
}

export function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List className={join('kui-command-list', className)} {...props} />
}

export function CommandEmpty({ className, ...props }: ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty className={join('kui-command-empty', className)} {...props} />
}

export function CommandGroup({ className, ...props }: ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group className={join('kui-command-group', className)} {...props} />
}

export function CommandSeparator({ className, ...props }: ComponentProps<typeof CommandPrimitive.Separator>) {
  return <CommandPrimitive.Separator className={join('kui-command-separator', className)} {...props} />
}

export function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return <CommandPrimitive.Item className={join('kui-command-item', className)} {...props} />
}

/** A shortcut at the end of a command item. */
export function CommandShortcut({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={join('kui-command-shortcut', className)} {...props} />
}

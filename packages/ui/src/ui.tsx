/** @jsxRuntime automatic */
/**
 * Shared kit editor components: buttons and fields, the ribbon, menus, panels, the status bar,
 * dialogs, and notices. Styled only through the Kit UI protocol's theme tokens (styles.css).
 */
import { Children, cloneElement, forwardRef, createContext, Fragment, isValidElement, useCallback, useContext, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type CSSProperties, type DragEvent as ReactDragEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode, type Ref, type RefObject } from 'react'
import { ArrowLeftRightIcon, CheckIcon as Check, ChevronDownIcon as ChevronDown, ChevronLeftIcon as ChevronLeft, ChevronRightIcon as ChevronRight, LoaderCircleIcon as LoaderCircle, MinusIcon, PlusIcon, SearchIcon as Search, XIcon } from '@kition/tessera/icons/react'
import type { IconComponent } from './icon'
import { useElements, useStrings } from './context'
import { useDialogFocus } from './hooks'
import { DropPanel } from './DropPanel'
import { anchorElementOf, anchorRectOf, LayerPortal, placeLayer, useLayer, usePortalDefault, type LayerAlign, type LayerAnchor, type LayerSide } from './layers'

/** `data-*` attributes passed through as props: `data-color="red"`. */
export type DataProps = { [data: `data-${string}`]: string | number | boolean | undefined }

/** The `data-*` props among `props`. */
function dataProps(props: Record<string, unknown>): DataProps {
  const out: Record<string, unknown> = {}
  for (const name in props) if (name.startsWith('data-')) out[name] = props[name]
  return out as DataProps
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

/** The stroke width of every Lucide icon Kit UI draws, at every size (ribbon, menus, rail, panels). */
/** The stroke every control draws its icons with (Tessera's icon style, docs/icon-style.md). */
export const ICON_STROKE = 1.5

/**
 * Control heights, one scale for buttons, icon buttons, fields, selects, check boxes and radios
 * (the `--kui-control-*` tokens): `lg` 40px (forms and calls to action), `md` 36px (settings
 * panels, dialogs), `sm` 32px (toolbars, dense rows; the fields' default), `xs` 28px (dense panels,
 * level with Choice and `.kui-field`), `2xs` 24px (a ribbon row, `--kui-ribbon-row`), `3xs` 18px
 * (controls inside a node editor's 24px rows).
 */
export type ControlSize = '3xs' | '2xs' | 'xs' | 'sm' | 'md' | 'lg'

/** The icon size a control of `size` draws (16px from `xs` to `sm`). */
export function controlIconSize(size: ControlSize | undefined): number {
  return size === 'lg' ? 20 : size === 'md' ? 18 : size === '3xs' ? 12 : 16
}

/**
 * How much a button stands out: `primary` is the one main action (the theme's primary color);
 * `secondary` is outlined; `subtle` is a quiet filled button; `ghost` has no border or fill until
 * hovered; `danger` destroys; `danger-outline` destroys too, outlined in the danger color, for a
 * destructive action repeated down a list (Disable on every row); `link` is text in the primary
 * color, underlined on hover, with no box (Learn more, Reset to defaults, Show all, in a line of
 * text or a panel). Without a variant a button is outlined, like `secondary`.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'ghost' | 'danger' | 'danger-outline' | 'link'

export type TesseraButtonProps = ButtonProps & {
  variant?: ButtonVariant
  /** Without `size` a button keeps the editor chrome's 30px. */
  size?: ControlSize
  /** A square button holding only an icon; give it an `aria-label`. */
  iconOnly?: boolean
  /** Shows a spinner before the label and marks the button busy, while its action runs. */
  loading?: boolean
  /**
   * Makes it a toggle (`aria-pressed`): while true it draws pressed, in the primary tint, as
   * IconButton and ribbon buttons do. An `aria-pressed` given directly draws the same.
   */
  pressed?: boolean
}

/** A button. Its `className` adds to Tessera's, so a host can adjust one button's layout. */
export const Button = forwardRef<HTMLButtonElement, TesseraButtonProps>(function Button({ variant, size, iconOnly, loading, pressed, className, children, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={joinClass('kui-button', className)}
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly || undefined}
      aria-busy={loading || undefined}
      aria-pressed={pressed}
      {...props}
    >
      {loading ? <Spinner size={16} /> : null}
      {children}
    </button>
  )
})

export type FileButtonProps = Omit<TesseraButtonProps, 'onChange'> & {
  /** The files chosen; not called when the picker is closed without a choice. */
  onFiles: (files: File[]) => void
  /** The file types offered (`.csv,.xlsx`, `image/*`), as a file input's `accept`. */
  accept?: string
  /** Several files may be chosen at once. */
  multiple?: boolean
  /** The hidden file input's test id: a test gives it files (Playwright's `setInputFiles`). */
  inputTestId?: string
  /** The hidden file input: `inputRef.current?.click()` opens the picker from code (an action, a shortcut). */
  inputRef?: Ref<HTMLInputElement>
  /**
   * Files dragged onto the button are taken too (`data-drop-over` while they are over it): the
   * same `onFiles`, only the types `accept` names (by extension or MIME type).
   */
  dropFiles?: boolean
}

/** Whether `file` is of a type `accept` names (`.csv,.xlsx`, `image/*`, `text/csv`); anything without `accept`. */
export function fileAccepted(file: File, accept: string | undefined): boolean {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return accept
    .split(',')
    .map((one) => one.trim().toLowerCase())
    .filter(Boolean)
    .some((one) => (one.startsWith('.') ? name.endsWith(one) : one.endsWith('/*') ? type.startsWith(one.slice(0, -1)) : type === one))
}

/**
 * Opens the platform's file picker from code (an Import action, a menu row, a shortcut), as a
 * `FileButton` does from its click: the files chosen, or none when it was closed without a choice
 * (where the browser says so). Call it from the user's own input (a click, a key), or the browser
 * may refuse to open it.
 */
export function openFileChooser(options: { accept?: string; multiple?: boolean } = {}): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    if (options.accept) input.accept = options.accept
    input.multiple = Boolean(options.multiple)
    input.hidden = true
    input.setAttribute('data-kui-file-chooser', '')
    let done = false
    const finish = (files: File[]) => {
      if (done) return
      done = true
      input.remove()
      resolve(files)
    }
    input.addEventListener('change', () => finish([...(input.files ?? [])]))
    input.addEventListener('cancel', () => finish([]))
    document.body.append(input)
    input.click()
  })
}

export type DropZoneProps = Omit<HTMLAttributes<HTMLDivElement>, 'onDrop'> & {
  /** The files dropped on it (of the types `accept` names). */
  onFiles: (files: File[]) => void
  /** The file types it takes, as a file input's `accept`; files of other types are left out. */
  accept?: string
  /** Takes nothing (`data-disabled`). */
  disabled?: boolean
  children?: ReactNode
  testId?: string
}

/**
 * An area files are dropped on from the desktop (`kui-drop-zone`): marked while files are over it
 * (`data-drop-over`), handing over the files of the types it takes. Put a `FileButton` inside it
 * for those who would rather choose.
 */
export function DropZone({ onFiles, accept, disabled, children, testId, className, ...rest }: DropZoneProps) {
  const [over, setOver] = useState(false)
  const depth = useRef(0)
  const carriesFiles = (event: ReactDragEvent) => [...event.dataTransfer.types].includes('Files')
  return (
    <div
      {...rest}
      className={joinClass('kui-drop-zone', className)}
      data-drop-over={over || undefined}
      data-disabled={disabled || undefined}
      data-testid={testId}
      onDragEnter={(event) => {
        if (disabled || !carriesFiles(event)) return
        depth.current += 1
        setOver(true)
      }}
      onDragOver={(event) => {
        if (disabled || !carriesFiles(event)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setOver(false)
      }}
      onDrop={(event) => {
        depth.current = 0
        setOver(false)
        if (disabled || !carriesFiles(event)) return
        event.preventDefault()
        const files = [...event.dataTransfer.files].filter((file) => fileAccepted(file, accept))
        if (files.length) onFiles(files)
      }}
    >
      {children}
    </div>
  )
}

/**
 * A `Button` that opens the platform's file picker (a hidden `input type="file"` beside it) and
 * hands over the files chosen; the same file can be chosen again. Its `onClick` runs first, and
 * `preventDefault()` in it keeps the picker closed.
 */
export const FileButton = forwardRef<HTMLButtonElement, FileButtonProps>(function FileButton({ onFiles, accept, multiple, inputTestId, inputRef, dropFiles, onClick, disabled, children, ...props }, ref) {
  const input = useRef<HTMLInputElement>(null)
  useImperativeHandle(inputRef, () => input.current as HTMLInputElement)
  const [over, setOver] = useState(false)
  const carriesFiles = (event: ReactDragEvent) => [...event.dataTransfer.types].includes('Files')
  const drops = dropFiles && !disabled
  return (
    <>
      <Button
        ref={ref}
        disabled={disabled}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) input.current?.click()
        }}
        data-drop-over={(drops && over) || undefined}
        onDragOver={
          drops
            ? (event) => {
                if (!carriesFiles(event)) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'copy'
                setOver(true)
              }
            : undefined
        }
        onDragLeave={drops ? () => setOver(false) : undefined}
        onDrop={
          drops
            ? (event) => {
                setOver(false)
                if (!carriesFiles(event)) return
                event.preventDefault()
                const files = [...event.dataTransfer.files].filter((file) => fileAccepted(file, accept))
                if (files.length) onFiles(files)
              }
            : undefined
        }
        {...props}
      >
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        data-testid={inputTestId}
        onChange={(event) => {
          const files = [...(event.currentTarget.files ?? [])]
          // Chosen again, the same file still changes the input.
          event.currentTarget.value = ''
          if (files.length) onFiles(files)
        }}
      />
    </>
  )
})

export type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant
  size?: ControlSize
  /** Draws the link another way: a router passes its own (`(props) => <Link to="/" {...props} />`). */
  render?: (props: AnchorHTMLAttributes<HTMLAnchorElement> & { className: string; children?: ReactNode }) => ReactNode
}

/** A link that looks like a button: for navigation (another page, a sign-in URL, a mail link) drawn as an action. */
export function ButtonLink({ variant, size, render, className, children, ...props }: ButtonLinkProps) {
  const shared = { ...props, className: joinClass('kui-button', className), 'data-variant': variant, 'data-size': size, children } as AnchorHTMLAttributes<HTMLAnchorElement> & { className: string; children?: ReactNode }
  return render ? render(shared) : <a {...shared} />
}

/** A spinning circle for work in progress; `label` names it for screen readers (otherwise it is decorative). */
export function Spinner({ size = 16, label, className }: { size?: number; label?: string; className?: string }) {
  return (
    <LoaderCircle
      className={joinClass('kui-spinner', className)}
      size={size}
      strokeWidth={ICON_STROKE}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}

/**
 * An icon button's box: the control scale (`ControlSize`) and, below it, two boxes for icons inside
 * dense rows and cells: `4xs` 16px and `5xs` 14px (an eye in a layer row, a mark in a list).
 */
export type IconButtonSize = ControlSize | '4xs' | '5xs'

/**
 * How a control shows its name on hover: `title`, the platform's tooltip (the default), or `none`,
 * for a kit that draws its own tooltips (from a `data-*` attribute it sets); the accessible name
 * stays either way.
 */
export type TooltipMode = 'title' | 'none'

/** The icon size an icon button of `size` draws: as `controlIconSize`, 12px at `4xs`, 10px at `5xs`. */
export function iconButtonIconSize(size: IconButtonSize | undefined): number {
  return size === '4xs' ? 12 : size === '5xs' ? 10 : controlIconSize(size)
}

export type IconButtonProps = ButtonProps & {
  icon: IconComponent
  /** Its accessible name and tooltip. */
  label: string
  /** A toggle's state (`aria-pressed`): drawn in the primary tint while true. */
  pressed?: boolean
  /**
   * A square box of the control scale (`ControlSize`: 40, 36, 32, 28, 24 or 18px), or `4xs` (16px)
   * and `5xs` (14px) for icons in dense rows. Without it the box is 28px, as `xs`.
   */
  size?: IconButtonSize
  /** The icon's size in px; by default 16, 20 at `lg`, 18 at `md`, 12 at `3xs` and `4xs`, 10 at `5xs`. */
  iconSize?: number
  /** `title` (the default) shows `label` as the platform's tooltip; `none` leaves the tooltip to the kit (the `aria-label` stays). */
  tooltip?: TooltipMode
  /**
   * Its look, as `Button`'s: `ghost` (the default: no box until hovered), `secondary` (a bordered
   * box on the surface, beside secondary buttons) or `subtle` (a muted fill). Pressed wins.
   */
  variant?: 'ghost' | 'secondary' | 'subtle'
  /**
   * A colour mark under the icon (a text colour, a fill), as `RibbonButton` draws one: a 3 px bar as
   * wide as the icon (`span.kui-icon-button-swatch`); `''` or `transparent` draws it hollow.
   */
  swatch?: string
}

/** A square button holding an icon, named by `label` (its tooltip too); `pressed` makes it a toggle. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ icon: Icon, label, pressed, size, iconSize, tooltip = 'title', variant, swatch, className, ...props }, ref) {
  const drawn = iconSize ?? iconButtonIconSize(size)
  return (
    <button ref={ref} type="button" className={joinClass('kui-icon-button', className)} data-size={size} data-variant={variant === 'ghost' ? undefined : variant} data-swatch={swatch === undefined ? undefined : true} aria-label={label} title={tooltip === 'none' ? undefined : label} aria-pressed={pressed} {...props}>
      {swatch === undefined ? (
        <Icon size={drawn} strokeWidth={ICON_STROKE} aria-hidden="true" />
      ) : (
        <span className="kui-icon-button-mark" aria-hidden="true">
          <Icon size={drawn} strokeWidth={ICON_STROKE} />
          <span className="kui-icon-button-swatch" style={{ width: drawn, background: swatch || undefined }} data-empty={swatch === '' || swatch === 'transparent' || undefined} />
        </span>
      )}
    </button>
  )
})

function joinClass(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ')
}

/* Ribbon */

type RibbonOverflow = 'none' | 'start' | 'end' | 'both'

/** Which edges of a scrolled box have more beyond them (1 px of slack for fractional widths). */
export function overflowOf(scrollLeft: number, clientWidth: number, scrollWidth: number): RibbonOverflow {
  const start = scrollLeft > 1
  const end = scrollLeft + clientWidth < scrollWidth - 1
  return start && end ? 'both' : start ? 'start' : end ? 'end' : 'none'
}

/**
 * Tracks whether a ribbon panel has more beyond either edge: on scroll, when it or a group
 * resizes, when groups come or go, and when `key` (the shown tab) changes.
 */
function useOverflow(box: RefObject<HTMLElement | null>, key: unknown) {
  const [overflow, setOverflow] = useState<RibbonOverflow>('none')
  useLayoutEffect(() => {
    const element = box.current
    if (!element) return undefined
    const update = () => setOverflow(overflowOf(element.scrollLeft, element.clientWidth, element.scrollWidth))
    update()
    element.addEventListener('scroll', update, { passive: true })
    // The box's own size, and its groups' (a group's content can change while its tab shows).
    let sizes: ResizeObserver | null = null
    const watchGroups = () => {
      if (!sizes) return
      sizes.disconnect()
      sizes.observe(element)
      for (const group of element.querySelectorAll(':scope > *, .kui-ribbon-group')) sizes.observe(group)
    }
    if (typeof ResizeObserver !== 'undefined') sizes = new ResizeObserver(update)
    watchGroups()
    // Groups shown or hidden (a configuration change) are watched in turn.
    const rows = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => (watchGroups(), update())) : null
    rows?.observe(element, { childList: true, subtree: true })
    return () => {
      element.removeEventListener('scroll', update)
      sizes?.disconnect()
      rows?.disconnect()
    }
  }, [box, key])
  return overflow
}

/**
 * A row that scrolls sideways when its content does not fit (the ribbon's groups, a tool's options
 * bar): the cut edge fades, and a button there scrolls by most of a width. `className` and
 * `panelClassName` add to the outer box and the scrolled row; `resetKey` (the shown tab, the active
 * tool) re-measures; the buttons' test ids are `${testId}-start` and `${testId}-end`.
 */
export function OverflowStrip({
  className,
  panelClassName,
  role,
  resetKey,
  labels,
  testId,
  panelRef,
  children,
}: {
  className: string
  panelClassName: string
  role?: string
  resetKey?: unknown
  labels: { start: string; end: string }
  testId: string
  /** The scrolled row, for a caller that measures it (the frame's step-down). */
  panelRef?: RefObject<HTMLDivElement | null>
  children: ReactNode
}) {
  const own = useRef<HTMLDivElement>(null)
  const panel = panelRef ?? own
  const overflow = useOverflow(panel, resetKey)
  const scroll = (direction: -1 | 1) => {
    const element = panel.current
    if (!element) return
    const by = direction * Math.max(80, element.clientWidth * 0.75)
    if (typeof element.scrollBy === 'function') element.scrollBy({ left: by, behavior: 'smooth' })
    else element.scrollLeft += by
  }
  return (
    <div className={`kui-overflow-strip ${className}`} data-overflow={overflow}>
      <div ref={panel} className={`kui-overflow-strip-panel ${panelClassName}`} role={role}>
        {children}
      </div>
      {overflow === 'start' || overflow === 'both' ? (
        <button type="button" className="kui-ribbon-scroll" data-side="start" aria-label={labels.start} title={labels.start} onClick={() => scroll(-1)} data-testid={`${testId}-start`}>
          <ChevronLeft size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      ) : null}
      {overflow === 'end' || overflow === 'both' ? (
        <button type="button" className="kui-ribbon-scroll" data-side="end" aria-label={labels.end} title={labels.end} onClick={() => scroll(1)} data-testid={`${testId}-end`}>
          <ChevronRight size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

/**
 * How ribbon content draws, set by the editor frame: `full` is the Classic ribbon and any panel
 * that shows a group whole. Kit editors have two display modes, Menus and Classic, and the Kition
 * SDK's frame draws `full`. `line` is a one-row ribbon a host may draw, where each group shows its
 * primary items and a chevron to the rest; `primary` is inside such a group, where only items marked `primary`
 * draw (large ones small).
 */
export type RibbonPresentation = 'full' | 'line' | 'primary'
export const RibbonPresentationContext = createContext<RibbonPresentation>('full')

/** The name of a one-row ribbon group's chevron, translated by the frame (`More: Font`). */
export const LineMoreLabelContext = createContext<(group: string) => string>((group) => `More: ${group}`)

/**
 * How a Classic ribbon that does not fit its width gives way, set by the editor frame, in steps as
 * Office's ribbon does: `size` `small` draws large buttons small, `icon` draws buttons with an icon
 * as the icon alone (the label stays their name and tooltip); `icons` names the groups (their
 * `id`, else their `label`) drawn with icons alone while the others keep `size`, and `collapsed`
 * the groups drawn as one button that opens the group whole in a panel. A panel that shows a group
 * whole draws it at full size again.
 */
export type RibbonFit = { size: 'full' | 'small' | 'icon'; icons: ReadonlySet<string>; collapsed: ReadonlySet<string> }
export const FULL_RIBBON_FIT: RibbonFit = Object.freeze({ size: 'full', icons: new Set<string>(), collapsed: new Set<string>() })
export const RibbonFitContext = createContext<RibbonFit>(FULL_RIBBON_FIT)

/** The key a ribbon group answers to in `RibbonFit.collapsed` and in its `data-ribbon-group` mark: its `id`, else its `label`. */
export function ribbonGroupKey(group: { id?: string; label: string }) {
  return group.id ?? group.label
}

export type RibbonGroupPanelProps = {
  /** The group's id (`group:<tab>/<group>`): the host's buttons for it are drawn at its end. */
  id?: string
  /** The group's name, under its content. */
  label: string
  /** Every control in it disabled (a `fieldset`). */
  disabled?: boolean
  children: ReactNode
}

/**
 * A ribbon group's content shown whole, at full size, with its name under it: what the one-row ribbon's
 * chevron and a collapsed Classic group open in their panel. For a kit's own drop-down that shows
 * a group (put it in a `DropPanel`); a group in the ribbon itself is `RibbonGroup`.
 */
export function RibbonGroupPanel({ id, label, disabled = false, children }: RibbonGroupPanelProps) {
  const ui = useElements()
  return (
    <RibbonPresentationContext.Provider value="full">
      <RibbonFitContext.Provider value={FULL_RIBBON_FIT}>
        <div className="kui-ribbon-group">
          <div className="kui-ribbon-group-body">
            <fieldset className="kui-element" disabled={disabled} role="presentation">
              {children}
              {id ? ui.renderExtras(id, 'ribbon') : null}
            </fieldset>
          </div>
          <div className="kui-ribbon-group-label">{label}</div>
        </div>
      </RibbonFitContext.Provider>
    </RibbonPresentationContext.Provider>
  )
}

/**
 * What of a group's content reaches the one-row ribbon (`line`): elements marked `primary` (ribbon buttons,
 * ribbon menus, `RibbonItem`s, and a kit's own component given `primary`, which then draws its
 * own primary items), found through fragments, plain elements (`div`s), `RibbonStack`, and
 * `RibbonRow`, which are kept around them. A kit's own component not given `primary` (a wrapper
 * that draws a few ribbon buttons) is drawn in the row too, inside a `data-line-pass` box: there
 * it reads the row's presentation, so only the items it marks `primary` draw, and a raw control
 * of its own stays hidden (the stylesheet's `.kui-line-inline` rule). Raw fields (`select`,
 * `input`) given straight to the group wait in the popover: a raw element cannot read the
 * presentation, so it would otherwise mount in the row as well. To show a field in the row, wrap
 * it in `<RibbonItem primary>`.
 */
function primaryContent(children: ReactNode): ReactNode[] {
  const kept: ReactNode[] = []
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ primary?: boolean; children?: ReactNode }>(child)) continue
    if (child.props.primary) {
      kept.push(child)
      continue
    }
    const { type } = child
    if (type !== Fragment && typeof type !== 'string' && type !== RibbonStack && type !== RibbonRow) {
      // Ribbon items that are not primary draw nothing in the row themselves; a component is passed through.
      if (type !== RibbonButton && type !== RibbonItem)
        kept.push(
          <span key={child.key} className="kui-line-contents" data-line-pass="">
            {child}
          </span>,
        )
      continue
    }
    const inner = primaryContent(child.props.children)
    if (!inner.length) continue
    kept.push(type === Fragment ? <Fragment key={child.key}>{inner}</Fragment> : cloneElement(child, undefined, inner))
  }
  return kept
}

/**
 * Whether the one-row ribbon (`line`) draws something: a primary item, or a control given `primary` by the
 * group; a component passed through (`data-line-pass`) counts only for its primary items.
 */
const LINE_SHOWN = '[data-primary], :is(button, input, select, textarea):not([data-line-pass] *)'

/**
 * A group in the one-row ribbon (`line`): its primary items inline, then a chevron that opens the whole group (its
 * Classic content, the host's buttons included) in a popover; a group with no primary item is one
 * button with its label and icon that opens it. Each item mounts once: while the popover is open
 * the row's primary items are unmounted (they are in the popover), and an empty box as wide holds
 * their place so the row does not move. Only `primary` content reaches the row (`primaryContent`).
 */
function LineGroup({ id, label, icon: Icon, disabled, children }: { id?: string; label: string; icon?: IconComponent; disabled: boolean; children: ReactNode }) {
  const moreLabel = useContext(LineMoreLabelContext)
  const inline = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLSpanElement>(null)
  const [hasPrimary, setHasPrimary] = useState(true)
  const [open, setOpen] = useState(false)
  /** The row's width while the popover holds its items. */
  const [held, setHeld] = useState<number | null>(null)
  const primary = primaryContent(children)
  // After every render: which items are primary, and whether they draw, can change with the
  // document (a context tab's state). Not while the popover holds them.
  useLayoutEffect(() => {
    if (open) return
    const found = primary.length > 0 && inline.current?.querySelector(LINE_SHOWN) != null
    if (found !== hasPrimary) setHasPrimary(found)
  })
  const key = id ?? label
  const toggle = () => {
    if (!open) setHeld(inline.current?.getBoundingClientRect().width ?? null)
    setOpen((value) => !value)
  }
  const more = moreLabel(label)
  return (
    <div className="kui-line-group" role="group" aria-label={label} data-kit-ui-id={id}>
      {open && hasPrimary ? (
        <div className="kui-line-inline" aria-hidden="true" style={{ width: held ?? undefined, boxSizing: 'border-box', flex: 'none' }} />
      ) : (
        <div ref={inline} className="kui-line-inline" hidden={!hasPrimary}>
          <fieldset className="kui-element" disabled={disabled} role="presentation">
            <RibbonPresentationContext.Provider value="primary">{primary}</RibbonPresentationContext.Provider>
          </fieldset>
        </div>
      )}
      <span ref={anchor} style={{ display: 'inline-flex' }}>
        {hasPrimary ? (
          <button type="button" className="kui-line-more" aria-label={more} title={more} aria-haspopup="dialog" aria-expanded={open} onClick={toggle} data-testid={`kui-line-more-${key}`}>
            <ChevronDown size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="kui-ribbon-button kui-line-collapsed" data-size="small" title={label} aria-haspopup="dialog" aria-expanded={open} onClick={toggle} data-testid={`kui-line-group-${key}`}>
            {Icon ? <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
            <span>{label}</span>
            <ChevronDown size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        )}
        <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label={label} className="kui-line-popover" testId={`kui-line-popover-${key}`}>
          <RibbonGroupPanel id={id} label={label} disabled={disabled}>
            {children}
          </RibbonGroupPanel>
        </DropPanel>
      </span>
    </div>
  )
}

/**
 * A Classic group the ribbon has no room for (`RibbonFit.collapsed`): one button with its icon and
 * label that opens the group whole in a panel, as Office collapses a group.
 */
function CollapsedGroup({ id, label, icon: Icon, disabled, children }: { id?: string; label: string; icon?: IconComponent; disabled: boolean; children: ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const key = ribbonGroupKey({ id, label })
  return (
    <div className="kui-ribbon-group kui-ribbon-group-collapsed" role="group" aria-label={label} data-kit-ui-id={id} data-ribbon-group={key}>
      <span ref={anchor} style={{ display: 'inline-flex' }}>
        <button type="button" className="kui-ribbon-button" data-size="large" title={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((value) => !value)} data-testid={`kui-ribbon-collapsed-${key}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center' }}>
            {Icon ? <Icon size={28} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
            <ChevronDown size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </span>
          <span>{label}</span>
        </button>
        <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label={label} className="kui-line-popover" testId={`kui-ribbon-collapsed-panel-${key}`}>
          <RibbonGroupPanel id={id} label={label} disabled={disabled}>
            {children}
          </RibbonGroupPanel>
        </DropPanel>
      </span>
    </div>
  )
}

/**
 * A ribbon group. With an `id` (`group:<tab>/<group>`, or an engine menu path `menu:<Menu>/<Group>`
 * for groups built from commands) it follows the UI configuration and ends with the host's
 * buttons for it. In the one-row ribbon (`line`) it shows its primary items and a popover with the rest; `icon`
 * marks the one button a group without primary items becomes there, and the button a Classic
 * group collapses to when the ribbon has no room for it (`RibbonFit`).
 */
export function RibbonGroup({ id, label, icon, children }: { id?: string; label: string; icon?: IconComponent; children: ReactNode }) {
  const ui = useElements()
  const presentation = useContext(RibbonPresentationContext)
  const fit = useContext(RibbonFitContext)
  if (id) ui.drawn(id)
  const state = id ? ui.state(id) : null
  if (state?.hidden) return null
  if (presentation === 'line')
    return (
      <LineGroup id={id} label={label} icon={icon} disabled={state?.disabled ?? false}>
        {children}
      </LineGroup>
    )
  const key = ribbonGroupKey({ id, label })
  if (fit.collapsed.has(key))
    return (
      <CollapsedGroup id={id} label={label} icon={icon} disabled={state?.disabled ?? false}>
        {children}
      </CollapsedGroup>
    )
  if (fit.icons.has(key) && fit.size !== 'icon')
    return (
      <RibbonFitContext.Provider value={{ ...fit, size: 'icon' }}>
        <RibbonGroup id={id} label={label} icon={icon}>
          {children}
        </RibbonGroup>
      </RibbonFitContext.Provider>
    )
  return (
    <div className="kui-ribbon-group" role="group" aria-label={label} data-kit-ui-id={id} data-ribbon-group={ribbonGroupKey({ id, label })}>
      <div className="kui-ribbon-group-body">
        <fieldset className="kui-element" disabled={state?.disabled ?? false} role="presentation">
          {children}
          {id ? ui.renderExtras(id, 'ribbon') : null}
        </fieldset>
      </div>
      <div className="kui-ribbon-group-label">{label}</div>
    </div>
  )
}

/** Small buttons stacked in up to three rows; in a one-row ribbon group, its primary buttons in the row. */
export function RibbonStack({ children }: { children: ReactNode }) {
  const inline = useContext(RibbonPresentationContext) === 'primary'
  return <div className={inline ? 'kui-line-contents' : 'kui-ribbon-stack'}>{children}</div>
}

export function RibbonRow({ children }: { children: ReactNode }) {
  const inline = useContext(RibbonPresentationContext) === 'primary'
  return <div className={inline ? 'kui-line-contents' : 'kui-ribbon-row'}>{children}</div>
}

/**
 * Any content in a ribbon group that is not a ribbon button (a field, a gallery): `primary` shows
 * it in the one-row ribbon (`line`) too; otherwise it waits in the group's popover there.
 */
export function RibbonItem({ primary, children }: { primary?: boolean; children: ReactNode }) {
  if (useContext(RibbonPresentationContext) === 'primary' && !primary) return null
  return (
    <span className="kui-ribbon-item" data-primary={primary || undefined}>
      {children}
    </span>
  )
}

export type RibbonButtonProps = ButtonProps & {
  icon?: IconComponent
  label: string
  size?: 'large' | 'small' | 'icon'
  pressed?: boolean
  /** A colored mark under the icon (font color, fill). */
  swatch?: string
  /** Shown, small, in the one-row ribbon (`line`); the group's other items wait in its popover. */
  primary?: boolean
  /** In the one-row ribbon (`line`), keep the label beside the icon; a primary item with an icon otherwise shows the icon alone there (its label stays its name and tooltip). */
  lineLabel?: boolean
  /** The icon's size in px; by default 28 for a large button, 16 otherwise. */
  iconSize?: number
  /**
   * It opens something (a panel, a gallery, a menu): a chevron (`kui-ribbon-button-chevron`) beside
   * a large button's icon, as a collapsed group's button draws it, or after a small one's label.
   * Give it `aria-haspopup` and `aria-expanded` as what it opens needs.
   */
  dropdown?: boolean
}

/**
 * The size an item draws at: as given, except in the one-row ribbon (`line`), where an item with an icon is
 * the icon alone (unless `lineLabel`) and a large one is small, and in a Classic ribbon giving way
 * (`fit`), where a large one is small, then an item with an icon is the icon alone.
 */
export function lineSize(presentation: RibbonPresentation, size: 'large' | 'small' | 'icon', hasIcon: boolean, lineLabel?: boolean, fit: RibbonFit['size'] = 'full'): 'large' | 'small' | 'icon' {
  if (presentation === 'full') {
    if (fit === 'icon' && hasIcon) return 'icon'
    return fit !== 'full' && size === 'large' ? 'small' : size
  }
  if (presentation !== 'primary') return size
  if (hasIcon && !lineLabel) return 'icon'
  return size === 'large' ? 'small' : size
}

/**
 * A ribbon command: an icon over or beside its label. Its ref reaches the button (a `MenuButton`'s
 * or a `TooltipTrigger`'s child); `className` adds to `kui-ribbon-button`.
 */
export const RibbonButton = forwardRef<HTMLButtonElement, RibbonButtonProps>(function RibbonButton({ icon: Icon, label, size = 'small', pressed, swatch, primary, lineLabel, iconSize: givenIconSize, dropdown, className, ...props }, ref) {
  const presentation = useContext(RibbonPresentationContext)
  const fit = useContext(RibbonFitContext)
  if (presentation === 'primary' && !primary) return null
  const shown = lineSize(presentation, size, Icon != null, lineLabel, fit.size)
  const iconSize = givenIconSize ?? (shown === 'large' ? 28 : 16)
  const chevron = dropdown ? <ChevronDown className="kui-ribbon-button-chevron" size={12} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null
  const icon = Icon ? (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
      <Icon size={iconSize} strokeWidth={ICON_STROKE} aria-hidden="true" />
      {swatch ? <span style={{ width: iconSize, height: 3, marginTop: 1, borderRadius: 1, background: swatch }} /> : null}
    </span>
  ) : null
  // A large button's chevron sits beside its icon, as a collapsed group's does; a small one's at its end.
  const besideIcon = chevron && icon && shown === 'large'
  return (
    <button ref={ref} type="button" className={joinClass('kui-ribbon-button', className)} data-size={shown} data-primary={primary || undefined} data-dropdown={dropdown || undefined} aria-pressed={pressed} aria-label={label} title={label} {...props}>
      {besideIcon ? (
        <span style={{ display: 'inline-flex', alignItems: 'center' }}>
          {icon}
          {chevron}
        </span>
      ) : (
        icon
      )}
      {shown === 'icon' ? null : <span>{label}</span>}
      {besideIcon ? null : chevron}
    </button>
  )
})

/**
 * A split button in a ribbon: its main button (a `RibbonButton` that acts at once, as Font Color
 * applies the last colour) and a `RibbonSplitArrow` that opens the choices, usually as the trigger
 * of a `MenuButton`. Beside a small or icon button the arrow is a narrow part on its right; under a
 * large one it is a strip below, as Office and WPS draw them. `size` is the main button's: the
 * split follows the size that button is drawn at (the one-row ribbon and a ribbon giving way draw a
 * large one small). For the one-row ribbon (`line`), give the split `primary` and its main button and arrow
 * too.
 */
export function RibbonSplit({ size = 'small', primary, className, children, testId }: { size?: 'large' | 'small' | 'icon'; primary?: boolean; className?: string; children: ReactNode; testId?: string }) {
  const presentation = useContext(RibbonPresentationContext)
  const fit = useContext(RibbonFitContext)
  if (presentation === 'primary' && !primary) return null
  const shown = lineSize(presentation, size, true, false, fit.size)
  return (
    <span className={joinClass('kui-ribbon-split', className)} data-size={shown === 'large' ? 'large' : 'small'} data-primary={primary || undefined} data-testid={testId}>
      {children}
    </span>
  )
}

export type RibbonSplitArrowProps = ButtonProps & {
  /** Its accessible name and tooltip ("Font Color: more colours"). */
  label: string
  /** Whether what it opens is open (`aria-expanded`, drawn pressed). */
  open?: boolean
  /** Shown in the one-row ribbon (`line`), with the split's main button. */
  primary?: boolean
  /** What it opens, for assistive technology (`aria-haspopup`); a menu by default. */
  popup?: 'menu' | 'dialog' | 'listbox' | 'grid'
}

/**
 * The arrow part of a split button (`RibbonSplit`), or any small arrow that opens a menu beside
 * a control (a tab's menu): a narrow button with a 12px chevron, as tall as the ribbon row.
 * Outside a `RibbonSplit` it is a 16px square.
 */
export const RibbonSplitArrow = forwardRef<HTMLButtonElement, RibbonSplitArrowProps>(function RibbonSplitArrow({ label, open, primary, popup = 'menu', className, ...props }, ref) {
  const presentation = useContext(RibbonPresentationContext)
  if (presentation === 'primary' && !primary) return null
  return (
    <button
      ref={ref}
      type="button"
      className={joinClass('kui-ribbon-split-arrow', className)}
      aria-label={label}
      title={label}
      aria-haspopup={popup}
      aria-expanded={open ?? undefined}
      data-open={open || undefined}
      data-primary={primary || undefined}
      {...props}
    >
      <ChevronDown size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
    </button>
  )
})

/* Menus */

type MenuState = { close: () => void }
const MenuContext = createContext<MenuState | null>(null)

/**
 * Closes the menu the caller is in (a `MenuButton`'s or a `ContextMenu`'s): for a row of the kit's
 * own that acts and then closes the menu, as a count box does on Enter. Outside a menu it does
 * nothing.
 */
export function useMenuClose(): () => void {
  const menu = useContext(MenuContext)
  return useCallback(() => menu?.close(), [menu])
}

/**
 * Whether a click on `target` closes the menu it is in: a click on a button does (an item, a
 * swatch, a table size), unless the button is inside an element marked `data-keep-open` (a
 * `SubMenu`'s row, a colour menu's hex field); a click on a field does not.
 */
function closesMenu(target: EventTarget) {
  const button = (target as Element).closest?.('button')
  return button != null && button.closest('[data-keep-open]') == null
}

/** The words a `ContextMenu`'s filter field holds, lower-cased; empty while it filters nothing. */
const MenuFilterContext = createContext<readonly string[]>([])

const filterWords = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean)

/** Whether every word of the filter is in one of `texts`. */
function matchesFilter(words: readonly string[], ...texts: (string | undefined)[]) {
  const text = texts.filter(Boolean).join(' ').toLowerCase()
  return words.every((word) => text.includes(word))
}

/**
 * Closes an open menu on a press outside every element in `inside` (the menu, and the button that
 * opened it) and on Escape, through the layer stack (`layers.tsx`): a layer opened above the menu
 * hears Escape first, and a press inside it is not outside the menu. With the focus in the menu
 * its rows hear Escape first, so a submenu that takes it (to close itself only) keeps it from the
 * menu around it.
 */
function useDismiss(open: boolean, inside: readonly RefObject<Element | null>[], close: () => void) {
  const latest = useRef({ inside, close })
  latest.current = { inside, close }
  useLayer(open, inside[0], {
    onEscape: () => latest.current.close(),
    onPressOutside: () => latest.current.close(),
    inside: () => latest.current.inside.slice(1).map((ref) => ref.current),
    respectPrevented: false,
  })
}

/** A menu's own rows that take the focus, in order: not those of a submenu inside it. */
const menuRows = (menu: HTMLElement) =>
  [...menu.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled):not([aria-disabled="true"])')].filter((row) => row.parentElement?.closest('[role="menu"]') === menu)

/** The `MenuRow` a row is in, if any: Up and Down treat a row of items as one stop. */
const rowGroupOf = (row: Element) => row.closest('.kui-menu-row')

/**
 * A menu's keys, on the menu element (its rows' keys bubble to it): Up and Down move through its
 * own rows (wrapping; the items of a `MenuRow` are one stop), Home and End to the first and last,
 * Escape closes it (`close`). A key it takes goes no further: not to a menu around it, not to the
 * editor's shortcuts.
 */
export function menuKeyDown(event: ReactKeyboardEvent<HTMLElement>, close?: () => void) {
  if (event.key === 'Escape' && close) {
    event.preventDefault()
    event.stopPropagation()
    close()
    return
  }
  const rows = menuRows(event.currentTarget)
  // One stop per row of items: its first item.
  const stops = rows.filter((row, index) => {
    const group = rowGroupOf(row)
    return !group || rows.findIndex((other) => rowGroupOf(other) === group) === index
  })
  if (!stops.length) return
  const active = document.activeElement as HTMLElement | null
  const activeGroup = active && rows.includes(active) ? rowGroupOf(active) : null
  const at = stops.findIndex((stop) => stop === active || (activeGroup != null && rowGroupOf(stop) === activeGroup))
  const next = { ArrowDown: at + 1, ArrowUp: at < 0 ? stops.length - 1 : at - 1, Home: 0, End: stops.length - 1 }[event.key]
  if (next === undefined) return
  event.preventDefault()
  event.stopPropagation()
  stops[(next + stops.length) % stops.length].focus()
}

/**
 * Where a menu's focus goes when it closes, when it would go back (the focus is in the menu or on
 * nothing): an element, `false` (nowhere: the kit takes it), or a function that answers the
 * element or focuses what it likes itself (an editor's canvas).
 */
export type MenuReturnFocus = HTMLElement | null | false | (() => HTMLElement | null | void)

/**
 * While a menu is open, its first row (or what `first` returns) has the focus; when it closes, the
 * focus goes back to `returnTo()` (asked as it opens, before its first row takes the focus: what
 * had it, or the button that opened it), or where `returnFocus` says, unless something else
 * outside the menu has taken it meanwhile.
 */
function useMenuFocus(open: boolean, placed: boolean, menu: RefObject<HTMLElement | null>, returnTo: () => HTMLElement | null, first?: () => HTMLElement | null, returnFocus?: MenuReturnFocus, late = false) {
  const latest = useRef({ returnTo, first, returnFocus })
  latest.current = { returnTo, first, returnFocus }
  useLayoutEffect(() => {
    if (!open) return undefined
    const back = latest.current.returnTo()
    const element = menu.current
    return () => {
      const now = document.activeElement
      const box = menu.current ?? element
      // Focus on the menu's own layer (a WebKit press focuses no button, so it lands around the
      // row) is focus in the menu: it goes back.
      const ours = box != null && now != null && (box.contains(now) || (now.classList.contains('kui-layer') && now.contains(box)))
      if (now && now !== document.body && now.isConnected && !ours) return
      const given = latest.current.returnFocus
      if (given === undefined) {
        if (back?.isConnected) back.focus()
        return
      }
      const target = typeof given === 'function' ? given() : given
      if (target && target.isConnected) target.focus()
    }
  }, [menu, open])
  // A menu is hidden until it is placed, and a hidden row takes no focus: focus it once placed.
  // Drawn at the end of the page (`late`), after its layer's focus scope has joined a modal's, so
  // the modal's focus trap leaves the row the focus.
  useLayoutEffect(() => {
    if (!late && open && placed && menu.current) (latest.current.first?.() ?? menuRows(menu.current)[0])?.focus()
  }, [menu, open, placed, late])
  useEffect(() => {
    if (late && open && placed && menu.current) (latest.current.first?.() ?? menuRows(menu.current)[0])?.focus()
  }, [menu, open, placed, late])
}

/** A row's text for type-ahead: its accessible name, or its label's text. */
function rowText(row: HTMLElement): string {
  return (row.getAttribute('aria-label') ?? row.querySelector('.kui-menu-item-label')?.textContent ?? row.textContent ?? '').trim().toLowerCase()
}

/** Moves the focus to the next row whose text starts with what was typed in the last 700 ms (`typed` keeps it). */
function typeAheadIn(menu: HTMLElement, key: string, typed: { text: string; at: number }): boolean {
  const now = Date.now()
  typed.text = now - typed.at < 700 ? typed.text + key.toLowerCase() : key.toLowerCase()
  typed.at = now
  const rows = menuRows(menu)
  const at = rows.indexOf(document.activeElement as HTMLElement)
  const from = typed.text.length === 1 ? at + 1 : Math.max(0, at)
  const found = [...rows.slice(from), ...rows.slice(0, from)].find((row) => rowText(row).startsWith(typed.text))
  found?.focus()
  return found !== undefined
}

/** Where a menu opened from an element goes, how wide and tall it may be, and where it draws. */
export type AnchoredMenuOptions = {
  /** The side of its anchor it opens on: `below` (default), `above`, `start` (left) or `end` (right). */
  side?: LayerSide
  /** How it lines up with its anchor along that side: `start` (default), `center` or `end`. */
  align?: LayerAlign
  /** The gap to its anchor, px (4 by default). */
  offset?: number
  /** Opens on the other side or at the other end when there is no room (default true). */
  flip?: boolean
  /** Its width at least, px (a dropdown's menu as wide as its button). */
  minWidth?: number
  /**
   * At least as wide as its anchor element (a `MenuButton`'s button), measured as it opens, as
   * `MenuSelect`'s menu is; with `minWidth`, the wider of the two. Off by default.
   */
  matchWidth?: boolean
  /** It scrolls past this height, px (it never grows past the room it has in the window). */
  maxHeight?: number
  /**
   * Draws it at the end of the page (`LayerPortal`), or into the element given: placed right when
   * opened inside a transformed or clipped container (a modal, a scaled panel), above the editor's
   * own windows, without the container's CSS, and counted inside a modal's focus trap.
   */
  portal?: boolean | Element
}

export type MenuButtonProps = {
  /** Draws the button: `open` while the menu shows, `toggle` opens or closes it. */
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode
  children: ReactNode
  /** How the menu lines up with the button: its start (default), its end, or (with `side` or `portal`) centred. */
  align?: 'start' | 'end' | 'center'
  /** `auto`: above the button when it does not fit below and there is more room above (a button along a panel's bottom). */
  placement?: 'below' | 'auto'
  /** Holds the menu open or closed (with `onOpenChange`); the button holds it by default. */
  open?: boolean
  /** The menu opens or closes: by the trigger, a choice, Escape, or a press outside. */
  onOpenChange?: (open: boolean) => void
  /** The menu's test id. */
  menuTestId?: string
  /** The menu's accessible name. */
  label?: string
  /** Where the focus goes as the menu closes; the button by default (see `MenuReturnFocus`). */
  returnFocus?: MenuReturnFocus
  /**
   * What the menu shows when `children` draws nothing (no items: `null`, `false`, an empty list):
   * `div.kui-menu-empty`, `${menuTestId}-empty` ("No views yet"), as `MenuSelect` does.
   */
  emptyText?: ReactNode
} & AnchoredMenuOptions

/**
 * A button that opens a menu below it; the menu takes the focus, and gives it back to the button
 * when it closes. With `placement` `auto` (a button along a panel's bottom), the menu opens above
 * the button when it does not fit below and there is more room above. A click on a button in the
 * menu closes it, unless the button is inside an element marked `data-keep-open` (a `SubMenu`'s
 * row); a field in it does not. A press on the button while the menu is open is the button's: its
 * click closes the menu (it does not close and open again). With `side` or `portal` it opens as an
 * anchored `ContextMenu` (sides, alignment, flipping, drawn at the end of the page).
 */
export function MenuButton({ trigger, children: items, align = 'start', placement = 'below', open: held, onOpenChange, menuTestId, label, returnFocus, emptyText, side, offset, flip, minWidth: givenMinWidth, matchWidth, maxHeight, portal: given }: MenuButtonProps) {
  // No items: the empty text in their place.
  const children =
    emptyText !== undefined && emptyText !== null && Children.toArray(items).length === 0 ? (
      <div className="kui-menu-empty" data-testid={menuTestId ? `${menuTestId}-empty` : undefined}>
        {emptyText}
      </div>
    ) : (
      items
    )
  // Inside a `Modal` (`PortalLayers`) a menu given no `portal` draws at the end of the page.
  const fallback = usePortalDefault()
  const portal = given ?? (fallback === false ? undefined : fallback)
  const [own, setOwn] = useState(false)
  const open = held ?? own
  const latestOpen = useRef({ open, held, onOpenChange })
  latestOpen.current = { open, held, onOpenChange }
  const setOpen = useCallback((next: boolean) => {
    const now = latestOpen.current
    if (now.held === undefined) setOwn(next)
    if (next !== now.open) now.onOpenChange?.(next)
  }, [])
  // The wrapper is `display: contents` (it draws no box: a trigger with a percentage or `calc()`
  // width is sized by the container around it): the menu is placed against the trigger itself.
  const anchor = useRef<HTMLSpanElement>(null)
  const popover = useRef<HTMLDivElement>(null)
  const [triggerBox] = useState(() => ({
    get current(): Element | null {
      const wrapper = anchor.current
      if (!wrapper) return null
      return [...wrapper.children].find((child) => child !== popover.current && !child.classList.contains('kui-layer')) ?? null
    },
  }))
  const [position, setPosition] = useState<{ left: number; top: number; maxHeight: number } | null>(null)
  // `matchWidth`: the button's width as the menu opens.
  const buttonWidth = open && matchWidth ? (triggerBox.current?.getBoundingClientRect().width ?? 0) : 0
  const minWidth = buttonWidth > 0 ? Math.max(givenMinWidth ?? 0, Math.ceil(buttonWidth)) : givenMinWidth
  const close = useCallback(() => setOpen(false), [setOpen])
  const toggle = () => setOpen(!latestOpen.current.open)
  const anchored = side !== undefined || (portal !== undefined && portal !== false)
  const place = useCallback(() => {
    const trigger = triggerBox.current
    if (!trigger) return
    const box = trigger.getBoundingClientRect()
    const width = popover.current?.offsetWidth ?? 200
    const left = align === 'end' ? box.right - width : align === 'center' ? box.left + box.width / 2 - width / 2 : box.left
    const below = box.bottom + 4
    // Its whole height, borders included (it is measured before any max-height applies).
    const height = popover.current?.offsetHeight ?? 0
    const roomAbove = box.top - 4 - 8
    const x = Math.max(4, Math.min(left, window.innerWidth - width - 4))
    const cap = (room: number) => (maxHeight !== undefined ? Math.min(room, maxHeight) : room)
    if (placement === 'auto' && below + height > window.innerHeight - 8 && roomAbove > window.innerHeight - below - 8) {
      // Above its button: as tall as it is, at most the room above, its bottom 4 px over the button.
      const room = cap(Math.max(0, roomAbove))
      setPosition({ left: x, top: box.top - 4 - Math.min(height, room), maxHeight: room })
      return
    }
    // A long menu fills the room below its button and scrolls, its bottom 8 px inside the window
    // (the popover is border-box, so its border and padding are inside that room).
    setPosition({ left: x, top: below, maxHeight: cap(Math.max(0, window.innerHeight - below - 8)) })
  }, [align, placement, maxHeight])
  useLayoutEffect(() => {
    if (!open || anchored) {
      setPosition(null)
      return undefined
    }
    place()
    // A window that resizes while the menu is open (the host's pane) keeps it inside.
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open, place, anchored])
  useDismiss(open && !anchored, [popover, anchor], close)
  const triggerButton = () => anchor.current?.querySelector<HTMLElement>('button, [tabindex]') ?? null
  useMenuFocus(open && !anchored, position != null, popover, triggerButton, undefined, returnFocus)
  const menu = useMemo(() => ({ close }), [close])
  return (
    <span ref={anchor} className="kui-menu-button" style={{ display: 'contents' }}>
      {trigger({ open, toggle })}
      {anchored ? (
        <ContextMenu
          anchor={open ? triggerBox : null}
          onClose={close}
          label={label}
          testId={menuTestId}
          side={side}
          align={align}
          offset={offset}
          flip={flip}
          minWidth={minWidth}
          maxHeight={maxHeight}
          portal={portal}
          returnFocus={returnFocus === undefined ? triggerButton : returnFocus}
          holdFocus={false}
        >
          {children}
        </ContextMenu>
      ) : open ? (
        <div
          ref={popover}
          className="kui-popover"
          role="menu"
          aria-label={label}
          data-testid={menuTestId}
          style={position ? { left: position.left, top: position.top, maxHeight: position.maxHeight, minWidth } : { visibility: 'hidden', minWidth }}
          onKeyDown={(event) => menuKeyDown(event, close)}
          // A choice in the menu (an item, a swatch, a table size) closes it; a field in it does not.
          onClick={(event) => {
            if (closesMenu(event.target)) close()
          }}
        >
          <MenuContext.Provider value={menu}>{children}</MenuContext.Provider>
        </div>
      ) : null}
    </span>
  )
}

/** Whether the last input was a key rather than a pointer press, so a focus came from the keys. */
let lastInputKey = false
let trackingInput = false
function focusByKeys(): boolean {
  return lastInputKey
}
function trackInput() {
  if (trackingInput || typeof window === 'undefined') return
  trackingInput = true
  window.addEventListener('keydown', () => (lastInputKey = true), true)
  window.addEventListener('pointerdown', () => (lastInputKey = false), true)
}

export type MenuItemProps = {
  icon?: IconComponent
  /** The row's text; with `iconOnly`, its accessible name and tooltip. */
  label: string
  shortcut?: string | null
  onSelect: () => void
  disabled?: boolean
  checked?: boolean
  /**
   * The row opens another menu: a chevron (`kui-menu-item-submenu`) at its trailing edge, dimmed
   * with the row when it is disabled, and `aria-haspopup="menu"`. A click, Enter, Space or Right
   * closes this menu and then calls `onSelect`, which opens the next menu at once (a `ContextMenu`
   * at the same point, in this one's place); nothing closes it after `onSelect`. For a flyout
   * beside the row, use `SubMenu`.
   */
  submenu?: boolean
  /**
   * `danger`: the row destroys (Delete, Clear Table Style), drawn in the danger colour
   * (`data-tone="danger"`). `danger-hover`: drawn as any row, taking the danger colour only while
   * the pointer is on it or the keys moved to it (`data-tone="danger-hover"`), as WPS draws Clear
   * Table Style.
   */
  tone?: 'danger' | 'danger-hover'
  /**
   * Only the icon shows, in a square cell (`data-icon-only`); `label` is its accessible name and
   * tooltip. For a `MenuRow` of icon actions (Copy, Cut, Paste) or a smaller second choice beside
   * a row (Ungroup beside Group).
   */
  iconOnly?: boolean
  /** The row's tooltip (`label` for an icon-only row). */
  title?: string
  /** Added to `kui-menu-item`. */
  className?: string
  /** The row's inline style: a font list draws each font's row in its own face (`fontFamily`). */
  style?: CSSProperties
  /** The pointer came onto the row: a kit's own submenu closes when another row is hovered. */
  onPointerEnter?: (event: ReactPointerEvent<HTMLButtonElement>) => void
  /** More words a `ContextMenu`'s filter finds the row by (other names, the category). */
  keywords?: string
  /**
   * A small drawing at the row's trailing edge, before the shortcut (`kui-menu-item-art`): a
   * stroke's cap, a line's width, a colour. Decoration: the label names the row.
   */
  art?: ReactNode
  /** The pointer came onto the row or the keys moved to it: a live preview (a line width, a font). */
  onHover?: () => void
  /**
   * With `onHover`: the focus a menu gives its first row as it opens counts as a hover too, so
   * the first row previews at once (a menu of freeze choices). Off by default: only the pointer
   * and the keys preview.
   */
  hoverOnOpen?: boolean
  /** The pointer left the row: a kit's preview ends, or its own submenu closes. */
  onPointerLeave?: (event: ReactPointerEvent<HTMLButtonElement>) => void
  /** A second, smaller line under the label (`kui-menu-item-description`): what the choice does. */
  description?: ReactNode
  /** A colour dot before the label (`kui-menu-item-swatch`): a layer colour, a status. */
  swatch?: string
  /**
   * Kit content before the label, after the icon's column (`kui-menu-item-lead`): a colour dot of
   * the kit's own, an avatar. Decoration: the label names the row.
   */
  lead?: ReactNode
  /**
   * Choosing the row leaves the menu open (`data-keep-open`): a multi-choice list whose rows
   * check and uncheck (`checked`), a filter's fields to show.
   */
  keepOpen?: boolean
  testId?: string
  uiId?: string
} & DataProps

/**
 * A menu row. With `checked` set (true or false) it is a toggle: a check mark shows in the icon's
 * place while it is on (the state wins over the icon), and assistive technology hears it as a
 * checkbox item. With `submenu` it is a row that opens another menu: a chevron at its trailing
 * edge, and assistive technology hears that it opens a menu. While a `ContextMenu`'s filter has
 * words, a row whose label and `keywords` do not hold them all is not drawn.
 */
export function MenuItem({ icon: Icon, label, shortcut, onSelect, disabled, checked, submenu, tone, iconOnly, title, className, style, onPointerEnter, onPointerLeave, keywords, art, onHover, hoverOnOpen, description, swatch, lead, keepOpen, testId, uiId, ...rest }: MenuItemProps) {
  const menu = useContext(MenuContext)
  const words = useContext(MenuFilterContext)
  if (onHover) trackInput()
  if (words.length && !matchesFilter(words, label, keywords)) return null
  const glyph = checked ? <Check size={15} strokeWidth={ICON_STROKE} aria-hidden="true" /> : Icon ? <Icon size={15} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
      aria-checked={checked}
      aria-haspopup={submenu ? 'menu' : undefined}
      aria-label={iconOnly ? label : undefined}
      title={title ?? (iconOnly ? label : undefined)}
      className={joinClass('kui-menu-item', className)}
      style={style}
      disabled={disabled}
      data-tone={tone}
      data-icon-only={iconOnly || undefined}
      {...dataProps(rest)}
      data-testid={testId}
      data-kit-ui-id={uiId}
      data-keep-open={keepOpen ? '' : undefined}
      onPointerEnter={
        onPointerEnter || onHover
          ? (event) => {
              onPointerEnter?.(event)
              if (!disabled) onHover?.()
            }
          : undefined
      }
      onPointerLeave={onPointerLeave}
      onFocus={
        onHover
          ? () => {
              // The keys moved here (not a menu opening by the pointer and focusing its first row,
              // unless `hoverOnOpen`).
              if (focusByKeys() || hoverOnOpen) onHover()
            }
          : undefined
      }
      onClick={(event) => {
        // A pressed row has the keyboard (WebKit focuses no button it presses): a row that keeps
        // the menu open goes on with the arrows from it, and a menu that closes gives the focus back.
        if (event.detail > 0 && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true })
        // A submenu row closes its menu once, here, so the menu that `onSelect` opens stays open
        // (the menu's own close on a click in it would come after `onSelect`).
        if (submenu) event.stopPropagation()
        // A row that keeps the menu open (`keepOpen`) only chooses.
        if (!keepOpen) menu?.close()
        onSelect()
      }}
      onKeyDown={
        submenu
          ? (event) => {
              if (event.key !== 'ArrowRight') return
              event.preventDefault()
              event.stopPropagation()
              event.currentTarget.click()
            }
          : undefined
      }
    >
      {iconOnly ? (glyph ?? <span>{label}</span>) : (glyph ?? <span style={{ width: 15 }} />)}
      {lead !== undefined && lead !== null && !iconOnly ? (
        <span className="kui-menu-item-lead" aria-hidden="true">
          {lead}
        </span>
      ) : null}
      {swatch && !iconOnly ? <span className="kui-menu-item-swatch" style={{ background: swatch }} aria-hidden="true" /> : null}
      {iconOnly ? null : description !== undefined && description !== null ? (
        <span className="kui-menu-item-text">
          <span className="kui-menu-item-label">{label}</span>
          <span className="kui-menu-item-description">{description}</span>
        </span>
      ) : (
        <span className="kui-menu-item-label">{label}</span>
      )}
      {art !== undefined && art !== null && !iconOnly ? (
        <span className="kui-menu-item-art" aria-hidden="true">
          {art}
        </span>
      ) : null}
      {shortcut && !iconOnly ? <kbd>{shortcut}</kbd> : null}
      {submenu ? <ChevronRight className="kui-menu-item-submenu" size={13} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
    </button>
  )
}

export function MenuSeparator() {
  // A filtered menu is a list of what matched: no lines between groups that may be gone.
  if (useContext(MenuFilterContext).length) return null
  return <div className="kui-menu-separator" role="separator" />
}

/**
 * Menu items side by side, as one row of the menu (`kui-menu-row`): a top row of icon actions
 * (Copy, Cut, Paste, Paste Text Only), or a row with a smaller second choice beside it (Group,
 * and Ungroup as an icon-only item). An item that is not icon-only takes the room left. Up and
 * Down treat the row as one stop; Left and Right move between its items.
 */
export function MenuRow({ children, label, testId }: { children: ReactNode; /** The row's accessible name (Clipboard). */ label?: string; testId?: string }) {
  return (
    <div
      className="kui-menu-row"
      role="group"
      aria-label={label}
      data-testid={testId}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)')]
        const at = items.indexOf(document.activeElement as HTMLElement)
        const next = at + (event.key === 'ArrowRight' ? 1 : -1)
        // Past the row's ends the key is the menu's (Left closes a submenu).
        if (at < 0 || next < 0 || next >= items.length) return
        event.preventDefault()
        event.stopPropagation()
        items[next].focus()
      }}
    >
      {children}
    </div>
  )
}

/**
 * A heading over some of a menu's rows (`kui-menu-heading`): Recently Used and All Fonts, a
 * category of an Add menu. While a `ContextMenu`'s filter has words, a group none of whose rows
 * match is hidden, heading and all.
 */
export function MenuGroup({ label, children, testId }: { label: string; children: ReactNode; testId?: string }) {
  const words = useContext(MenuFilterContext)
  const box = useRef<HTMLDivElement>(null)
  const [empty, setEmpty] = useState(false)
  // Whether any row is left is known once the rows have drawn (they filter themselves).
  useLayoutEffect(() => {
    setEmpty(words.length > 0 && !box.current?.querySelector('[role^="menuitem"]'))
  })
  return (
    <div ref={box} className="kui-menu-group" role="group" aria-label={label} hidden={empty || undefined} data-testid={testId}>
      <div className="kui-menu-heading" aria-hidden="true">
        {label}
      </div>
      {children}
    </div>
  )
}

export type MenuCountItemProps = {
  /** The text before the count box ("Insert"). */
  before: string
  /** The text after it ("rows"). */
  after?: string
  icon?: IconComponent
  /** The count the box starts with; 1 by default. */
  defaultValue?: number
  /** The smallest count the row runs with; 1 by default. Below it (or empty) the row does nothing. */
  min?: number
  /** The largest count: a larger one typed shows as `max`. */
  max: number
  /** Runs the row with the count shown, then the menu closes. */
  onSelect: (count: number) => void
  disabled?: boolean
  /** The box's accessible name; `before` and `after` by default. */
  label?: string
  /** The row's test id; the box's is `${testId}-count`. */
  testId?: string
  uiId?: string
}

/**
 * A menu row with a small count box in it (Insert [3] rows): a press anywhere on the row but the
 * box runs it with the count shown, and so does Enter in the box or on the row; then the menu
 * closes. Typing in the box never closes the menu, and the box keeps its keys (the arrows, Home
 * and End move in its text) except Escape. It takes digits only: anything else typed is refused
 * whole and the box keeps what it had.
 */
export function MenuCountItem({ before, after, icon: Icon, defaultValue = 1, min = 1, max, onSelect, disabled, label, testId, uiId }: MenuCountItemProps) {
  const close = useMenuClose()
  const words = useContext(MenuFilterContext)
  const [text, setText] = useState(() => String(Math.max(min, Math.min(defaultValue, max))))
  if (words.length && !matchesFilter(words, before, after)) return null
  const count = Number(text)
  const usable = !disabled && text !== '' && Number.isInteger(count) && count >= min
  const run = () => {
    if (!usable) return
    onSelect(count)
    close()
  }
  return (
    <div
      className="kui-menu-item kui-menu-count-item"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      data-testid={testId}
      data-kit-ui-id={uiId}
      onClick={(event) => {
        if ((event.target as Element).closest('input')) return
        run()
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
        event.preventDefault()
        event.stopPropagation()
        run()
      }}
    >
      {Icon ? <Icon size={15} strokeWidth={ICON_STROKE} aria-hidden="true" /> : <span style={{ width: 15 }} />}
      <span>{before}</span>
      <input
        className="kui-menu-count-field"
        inputMode="numeric"
        value={text}
        disabled={disabled}
        aria-label={label ?? [before, after].filter(Boolean).join(' ')}
        onChange={(event) => {
          const value = event.target.value
          if (!/^\d*$/.test(value)) return
          setText(value === '' ? '' : String(Math.min(Number(value), max)))
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            run()
          }
          if (event.key !== 'Escape') event.stopPropagation()
        }}
        data-testid={testId ? `${testId}-count` : undefined}
      />
      {after ? <span>{after}</span> : null}
    </div>
  )
}

export type SubMenuProps = {
  /** The row's text, and the flyout's accessible name. */
  label: string
  icon?: IconComponent
  /** Dims the row and its chevron; it opens nothing. */
  disabled?: boolean
  /** The flyout's rows: `MenuItem`s, separators, `SubMenu`s to any depth, or any control (a `ColorGrid`). */
  children: ReactNode
  /** The row's test id. */
  testId?: string
  /** The flyout's test id; `${testId}-menu` by default. */
  menuTestId?: string
  /** A Kit UI id on the row. */
  uiId?: string
  /** Added to the row's `kui-menu-item`. */
  className?: string
}

/** How a submenu was opened: the pointer resting on its row, a click, or a key. */
type SubMenuOpen = 'pointer' | 'click' | 'key'

/**
 * How long the pointer may rest on another row on its way to an open flyout before that row takes
 * over (ms): the "safe triangle" of desktop menus.
 */
const AIM_REST = 300

/** The menu whose open flyout the pointer is heading for, while it crosses the rows between. */
let aimedMenu: Element | null = null

/**
 * Whether the pointer, moving from `from` to (`x`, `y`), heads into `box` (a flyout beside the
 * menu): inside the triangle from `from` to the flyout's near edge, its top and bottom corners.
 */
function headsInto(from: { x: number; y: number }, x: number, y: number, box: DOMRect): boolean {
  const edge = box.left >= from.x ? box.left : box.right
  const dx = edge - from.x
  if (Math.abs(dx) < 1) return false
  const t = (x - from.x) / dx
  if (t <= 0) return false
  const top = from.y + t * (box.top - from.y)
  const bottom = from.y + t * (box.bottom - from.y)
  return y >= top && y <= bottom
}

/**
 * A row that opens a menu beside it (a flyout, `kui-submenu-popover`), as desktop menus do: the
 * row is a real `button` (`role="menuitem"`, `aria-haspopup`, `aria-expanded`) with an icon and a
 * chevron, and may be disabled. The flyout opens when the pointer comes onto the row, on a click
 * (which also moves the focus into it; a second click closes it), and on Right, Enter or Space
 * (the focus goes to its first row). It stays open when the pointer leaves for the page, and
 * closes when the pointer or the focus goes to another row of the same menu, on Left or Escape
 * (back to its row), and with the menu. It opens on the row's right, on its left when the right has
 * no room, kept inside the window (scrolling when taller). A click on the row never closes the
 * menu around it; a choice in the flyout closes the whole menu. Inside a `MenuButton` or a
 * `ContextMenu`; while a `ContextMenu`'s filter has words, its rows show in place under its label
 * as a heading (a `MenuGroup` with the flyout's test id).
 */
export function SubMenu(props: SubMenuProps) {
  const words = useContext(MenuFilterContext)
  if (words.length)
    return props.disabled ? null : (
      <MenuGroup label={props.label} testId={props.menuTestId ?? (props.testId ? `${props.testId}-menu` : undefined)}>
        {props.children}
      </MenuGroup>
    )
  return <SubMenuRow {...props} />
}

function SubMenuRow({ label, icon: Icon, disabled, children, testId, menuTestId, uiId, className }: SubMenuProps) {
  const wrapper = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLButtonElement>(null)
  const flyout = useRef<HTMLDivElement>(null)
  const flyoutId = useId()
  const [open, setOpen] = useState<SubMenuOpen | null>(null)
  const [at, setAt] = useState<{ left: number; top: number; maxHeight: number } | null>(null)
  /** Set when the flyout's first row is to take the focus once it shows; `focusTick` asks again while it shows. */
  const focusFirst = useRef(false)
  const [focusTick, setFocusTick] = useState(0)
  const isOpen = open != null
  const show = (by: SubMenuOpen, focus: boolean) => {
    if (disabled) return
    setOpen(by)
    if (focus) {
      focusFirst.current = true
      setFocusTick((tick) => tick + 1)
    }
  }
  /** Closes it; the focus, if it was inside (or `toRow`), goes back to its row. */
  const hide = useCallback((toRow: boolean) => {
    if (toRow || flyout.current?.contains(document.activeElement)) row.current?.focus()
    setOpen(null)
  }, [])
  useEffect(() => {
    if (disabled) setOpen(null)
  }, [disabled])
  const place = useCallback(() => {
    const box = row.current?.getBoundingClientRect()
    const element = flyout.current
    if (!box || !element) return
    const maxHeight = Math.max(0, window.innerHeight - 16)
    const height = Math.min(Math.max(element.offsetHeight, element.scrollHeight), maxHeight)
    const width = element.offsetWidth
    // Beside the menu's edge (the row sits 4 px inside it), its first row level with this one.
    const right = box.right + 4
    const left = box.left - 4 - width
    const beside = right + width <= window.innerWidth - 4 ? right : left >= 4 ? left : right
    const next = { left: Math.max(4, Math.min(beside, window.innerWidth - width - 4)), top: Math.max(8, Math.min(box.top - 5, window.innerHeight - 8 - height)), maxHeight }
    setAt((shown) => (shown && shown.left === next.left && shown.top === next.top && shown.maxHeight === next.maxHeight ? shown : next))
  }, [])
  useLayoutEffect(() => {
    if (!isOpen) {
      setAt(null)
      return undefined
    }
    place()
    window.addEventListener('resize', place)
    const element = flyout.current
    const observer = element && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => place()) : null
    if (element) observer?.observe(element)
    return () => {
      window.removeEventListener('resize', place)
      observer?.disconnect()
    }
  }, [isOpen, place])
  useLayoutEffect(() => {
    if (!at || !focusFirst.current || !flyout.current) return
    focusFirst.current = false
    // Its first row; a flyout of other controls (a colour grid) gives its first control the focus.
    const element = flyout.current
    ;(menuRows(element)[0] ?? element.querySelector<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'))?.focus()
  }, [at, focusTick])
  // Another row of the same menu, hovered or focused, closes it; the page around the menu does not.
  // A pointer crossing rows on its way into the flyout (inside the triangle from where it was to
  // the flyout's near edge) does not close it until it rests there `AIM_REST` or turns away.
  useEffect(() => {
    if (!isOpen) return undefined
    const menu = wrapper.current?.parentElement?.closest('[role="menu"]')
    let from: { x: number; y: number; t: number } | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const settle = () => {
      if (timer !== undefined) clearTimeout(timer)
      timer = undefined
      if (aimedMenu === menu) aimedMenu = null
    }
    const heading = (x: number, y: number) => {
      const box = flyout.current?.getBoundingClientRect()
      return from != null && box != null && box.width > 0 && Date.now() - from.t <= AIM_REST && headsInto(from, x, y, box)
    }
    const wait = () => {
      if (timer !== undefined) clearTimeout(timer)
      aimedMenu = menu ?? null
      timer = setTimeout(() => {
        settle()
        hide(false)
      }, AIM_REST)
    }
    const elsewhere = (event: Event) => {
      const target = event.target as Element
      if (!menu || target === menu || !menu.contains(target) || target.classList?.contains('kui-menu-separator')) return
      if (wrapper.current?.contains(target)) {
        // Into the flyout (or back on its row): it stays.
        settle()
        return
      }
      if (event.type === 'pointerover' && event instanceof MouseEvent && heading(event.clientX, event.clientY)) {
        wait()
        return
      }
      settle()
      hide(false)
    }
    const moved = (event: PointerEvent) => {
      if (timer !== undefined && !(event.target instanceof Node && wrapper.current?.contains(event.target))) {
        // Still on its way in: wait again; turned away: the row under the pointer takes over.
        if (heading(event.clientX, event.clientY)) wait()
        else {
          settle()
          hide(false)
        }
      }
      from = { x: event.clientX, y: event.clientY, t: Date.now() }
    }
    document.addEventListener('pointerover', elsewhere, true)
    document.addEventListener('focusin', elsewhere, true)
    document.addEventListener('pointermove', moved, true)
    return () => {
      settle()
      document.removeEventListener('pointerover', elsewhere, true)
      document.removeEventListener('focusin', elsewhere, true)
      document.removeEventListener('pointermove', moved, true)
    }
  }, [isOpen, hide])
  // Crossed on the way into another row's flyout, this row opens only once the pointer rests on it.
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(pending.current), [])
  return (
    <div ref={wrapper} className="kui-submenu">
      <button
        ref={row}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? flyoutId : undefined}
        className={joinClass('kui-menu-item', className)}
        disabled={disabled}
        data-keep-open=""
        data-testid={testId}
        data-kit-ui-id={uiId}
        onPointerEnter={() => {
          if (isOpen) return
          const menu = wrapper.current?.parentElement?.closest('[role="menu"]')
          if (aimedMenu && aimedMenu === menu) {
            clearTimeout(pending.current)
            pending.current = setTimeout(() => show('pointer', false), AIM_REST)
          } else show('pointer', false)
        }}
        onPointerLeave={() => {
          clearTimeout(pending.current)
          pending.current = undefined
        }}
        onClick={() => {
          if (open === 'click' || open === 'key') hide(true)
          else show('click', true)
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowRight' && event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          event.stopPropagation()
          show('key', true)
        }}
      >
        {Icon ? <Icon size={15} strokeWidth={ICON_STROKE} aria-hidden="true" /> : <span style={{ width: 15 }} />}
        <span>{label}</span>
        <ChevronRight className="kui-menu-item-submenu" size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
      {isOpen ? (
        <div
          ref={flyout}
          id={flyoutId}
          className="kui-popover kui-submenu-popover"
          role="menu"
          aria-label={label}
          data-testid={menuTestId ?? (testId ? `${testId}-menu` : undefined)}
          style={at ? { left: at.left, top: at.top, maxHeight: at.maxHeight } : { left: 0, top: 0, visibility: 'hidden' }}
          // Left or Escape closes just this flyout and goes back to its row; Up and Down move through its rows.
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault()
              event.stopPropagation()
              hide(true)
            } else menuKeyDown(event, () => hide(true))
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}

/** Where a context menu opens: a point in the viewport (a pointer event's `clientX`/`clientY`). */
export type ContextMenuPoint = { x: number; y: number }

/** A `ContextMenu`'s filter field: its placeholder, accessible name, what shows when nothing matches, and its test id. */
export type ContextMenuFilter = {
  /** "Search" by default. */
  placeholder?: string
  /** The field's accessible name; the placeholder by default. */
  label?: string
  /** Shown when no row matches; "No matches" by default. */
  empty?: ReactNode
  /** The field's test id; `${testId}-filter` by default. */
  testId?: string
}

export type ContextMenuProps = {
  /** Where it opens: a point; `null` while it is closed (or give `anchor`). */
  at?: ContextMenuPoint | null
  /**
   * What it opens beside, in place of `at`: an element (a button), a ref to one, or a rectangle;
   * open while set. It goes on `side` of it at `align`, `offset` px away, flipping when there is no
   * room, as tall as the room it has (scrolling), and follows the anchor as the page scrolls or
   * resizes. A press on an anchor element is not a press outside (`anchorInside`): the button that
   * opened the menu closes it with its own click.
   */
  anchor?: LayerAnchor
  /** With an element `anchor`: a press on it does not close the menu (default true). */
  anchorInside?: boolean
  onClose: () => void
  /** Its accessible name. */
  label?: string
  children: ReactNode
  testId?: string
  /**
   * A filter field at the top (a node editor's Add menu): it has the focus as the menu opens, and
   * a character typed on a row goes into it. Rows whose label and `keywords` do not hold every
   * word typed are not drawn; a `SubMenu`'s rows show in place under its label, a `MenuGroup`
   * with nothing left hides, separators go. Up and Down move from the field to the rows, Enter in
   * it picks the first row left.
   */
  filter?: boolean | ContextMenuFilter
  /**
   * While open, the menu takes the focus back from an element outside it that grabs it (an
   * editor's hidden text field taking the keyboard after a pointer release): `true` for any
   * element, or a test of which. The focus goes back to the row that had it last.
   */
  holdFocus?: boolean | ((element: Element) => boolean)
  /** Also closes on a scroll of the wheel outside it, on the window resizing, and on the window losing the focus. */
  closeOnViewChange?: boolean
  /** No key pressed in the menu reaches the page around it (the editor's shortcuts, the tool's keys), not only the keys it uses. */
  ownKeys?: boolean
  /** Which row has the focus as it opens: the first (default), or the first checked one (a list of choices opening at the current one; a `MenuSelect`'s current choice). */
  firstFocus?: 'first' | 'checked'
  /** Letters typed on a row move to the next row whose text starts with them (not with `filter`, whose field takes them). */
  typeAhead?: boolean
  /** Where the focus goes as it closes; what had it as it opened by default (see `MenuReturnFocus`). */
  returnFocus?: MenuReturnFocus
} & AnchoredMenuOptions &
  DataProps

/** What `MenuFocusDefaults` gives the menus inside it. */
export type MenuFocusDefaultsProps = {
  /** `ContextMenu`'s `holdFocus` for every menu inside that gives none (a canvas's hidden text field: `(element) => element === textSink`). */
  holdFocus?: boolean | ((element: Element) => boolean)
  /**
   * `ContextMenu`'s `returnFocus` for every menu inside that gives none: where the keyboard goes as
   * it closes (the canvas's text field), in place of what had it as the menu opened.
   */
  returnFocus?: MenuReturnFocus
  children: ReactNode
}

const MenuFocusContext = createContext<Omit<MenuFocusDefaultsProps, 'children'>>({})

/**
 * Focus rules for every `ContextMenu` inside it that gives none of its own: a canvas kit whose
 * keyboard lives in a hidden text field wraps its editor once, rather than passing `holdFocus` and
 * `returnFocus` to each menu. A menu's own props win; `MenuButton`'s menu keeps going back to its
 * button. Without it, nothing changes.
 */
export function MenuFocusDefaults({ holdFocus, returnFocus, children }: MenuFocusDefaultsProps) {
  const value = useMemo(() => ({ holdFocus, returnFocus }), [holdFocus, returnFocus])
  return <MenuFocusContext.Provider value={value}>{children}</MenuFocusContext.Provider>
}

/**
 * A menu at a point (a row's right-click menu): open while `at` is set, kept inside the window,
 * its first row focused (Up, Down, Home, and End move through the rows; the focus goes back where
 * it was when it closes), and closed through `onClose` by a press outside it, Escape, or a choice
 * in it (a `MenuItem`, any button not inside an element marked `data-keep-open`, such as a
 * `SubMenu`'s row). Its rows are `MenuItem`s, `MenuSeparator`s, `SubMenu`s, `MenuRow`s,
 * `MenuGroup`s and `MenuCountItem`s, as in `MenuButton`.
 */
export function ContextMenu({ at = null, anchor, anchorInside = true, onClose, label, children, testId, filter, holdFocus: ownHold, closeOnViewChange, ownKeys, firstFocus = 'first', typeAhead, returnFocus: ownReturn, side, align, offset, flip, minWidth: givenMinWidth, matchWidth, maxHeight, portal: given, ...rest }: ContextMenuProps) {
  // `MenuFocusDefaults` around it: its focus rules where this menu gives none.
  const defaults = useContext(MenuFocusContext)
  const holdFocus = ownHold ?? defaults.holdFocus
  const returnFocus = ownReturn !== undefined ? ownReturn : defaults.returnFocus
  // `matchWidth`: the anchor element's width as the menu opens.
  const anchorWidth = matchWidth && anchor ? (anchorElementOf(anchor)?.getBoundingClientRect().width ?? 0) : 0
  const minWidth = anchorWidth > 0 ? Math.max(givenMinWidth ?? 0, Math.ceil(anchorWidth)) : givenMinWidth
  // Inside a `Modal` (`PortalLayers`) a menu given no `portal` draws at the end of the page.
  const fallback = usePortalDefault()
  const portal = given ?? fallback
  const t = useStrings()
  const popover = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [position, setPosition] = useState<(ContextMenuPoint & { maxHeight?: number }) | null>(null)
  const [query, setQuery] = useState('')
  const [nothing, setNothing] = useState(false)
  const latestClose = useRef(onClose)
  latestClose.current = onClose
  /** Set once it is closing: the focus it gives back is not taken again (`holdFocus`). */
  const closing = useRef(false)
  const close = useCallback(() => {
    closing.current = true
    latestClose.current()
  }, [])
  const menu = useMemo(() => ({ close }), [close])
  /**
   * Places it from its measured size, moved left and up to stay 4 px inside the window; again
   * whenever its size changes after it opened (rows that change once a right-click's selection
   * lands, a scroll bar that appears), so a grown menu is not left hanging past the edge.
   */
  const anchored = anchor != null
  const open = anchored || at != null
  const latestAt = useRef({ at, anchor, side, align, offset, flip, maxHeight })
  latestAt.current = { at, anchor, side, align, offset, flip, maxHeight }
  const place = useCallback(() => {
    const now = latestAt.current
    const element = popover.current
    if (now.anchor) {
      const rect = anchorRectOf(now.anchor)
      if (!rect || !element) return
      // Its whole height, before the room it is given cuts it short (borders included).
      const natural = { width: element.offsetWidth, height: Math.max(element.offsetHeight, element.scrollHeight + element.offsetHeight - element.clientHeight) }
      const placed = placeLayer(rect, natural, { side: now.side, align: now.align, offset: now.offset, flip: now.flip })
      const next = { x: placed.left, y: placed.top, maxHeight: now.maxHeight !== undefined ? Math.min(placed.maxHeight, now.maxHeight) : placed.maxHeight }
      setPosition((shown) => (shown && shown.x === next.x && shown.y === next.y && shown.maxHeight === next.maxHeight ? shown : next))
      return
    }
    const point = now.at
    if (!point) return
    const width = element?.offsetWidth ?? 200
    const height = element?.offsetHeight ?? 0
    const next = { x: Math.max(4, Math.min(point.x, window.innerWidth - width - 4)), y: Math.max(4, Math.min(point.y, window.innerHeight - height - 4)), maxHeight: now.maxHeight }
    setPosition((shown) => (shown && shown.x === next.x && shown.y === next.y && shown.maxHeight === next.maxHeight ? shown : next))
  }, [])
  const openedFor = anchored ? anchor : at
  useLayoutEffect(() => {
    if (!openedFor) {
      setPosition(null)
      setQuery('')
      return undefined
    }
    closing.current = false
    place()
    const element = popover.current
    const observer = element && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => place()) : null
    if (element) observer?.observe(element)
    // An anchored menu follows its anchor as the page scrolls or the window resizes.
    if (anchored) {
      window.addEventListener('resize', place)
      window.addEventListener('scroll', place, true)
    }
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [openedFor, anchored, place])
  // A press on the anchor element is the anchor's.
  const anchorElement = useRef<Element | null>(null)
  anchorElement.current = anchorInside ? anchorElementOf(anchor) : null
  useDismiss(open, [popover, anchorElement], close)
  // The element focused when the menu opened gets the focus back (the editor's keys keep working).
  useMenuFocus(
    open,
    position != null,
    popover,
    () => (document.activeElement instanceof HTMLElement ? document.activeElement : null),
    filter ? () => field.current : firstFocus === 'checked' ? () => (popover.current ? (menuRows(popover.current).find((row) => row.getAttribute('aria-checked') === 'true' || row.classList.contains('kui-menu-select-current')) ?? null) : null) : undefined,
    returnFocus,
    Boolean(portal),
  )
  const typed = useRef({ text: '', at: 0 })
  const latestHold = useRef(holdFocus)
  latestHold.current = holdFocus
  useEffect(() => {
    if (!open || !holdFocus) return undefined
    let last: HTMLElement | null = null
    const onFocus = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof HTMLElement) || closing.current) return
      if (popover.current?.contains(target)) {
        last = target
        return
      }
      const hold = latestHold.current
      if (!hold || (typeof hold === 'function' && !hold(target))) return
      const back = last?.isConnected ? last : popover.current ? (menuRows(popover.current)[0] ?? null) : null
      back?.focus({ preventScroll: true })
    }
    document.addEventListener('focusin', onFocus, true)
    return () => document.removeEventListener('focusin', onFocus, true)
  }, [open, holdFocus != null && holdFocus !== false])
  useEffect(() => {
    if (!open || !closeOnViewChange) return undefined
    const onWheel = (event: Event) => {
      if (!popover.current?.contains(event.target as Node)) close()
    }
    window.addEventListener('wheel', onWheel, true)
    window.addEventListener('resize', close)
    window.addEventListener('blur', close)
    return () => {
      window.removeEventListener('wheel', onWheel, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('blur', close)
    }
  }, [open, closeOnViewChange, close])
  const words = useMemo(() => filterWords(query), [query])
  // Whether any row is left is known once the rows have drawn (they filter themselves).
  useLayoutEffect(() => {
    setNothing(words.length > 0 && !popover.current?.querySelector('[role^="menuitem"]'))
  })
  if (!open) return null
  const options: ContextMenuFilter = typeof filter === 'object' ? filter : {}
  const placeholder = options.placeholder ?? t('menuFilter')
  const start = at ?? { x: 0, y: 0 }
  const menuElement = (
    <div
      ref={popover}
      className="kui-popover"
      role="menu"
      aria-label={label}
      {...dataProps(rest)}
      data-testid={testId}
      style={position ? { left: position.x, top: position.y, maxHeight: position.maxHeight, minWidth } : { left: start.x, top: start.y, visibility: 'hidden', minWidth, maxHeight }}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        // A character typed on a row filters: it goes into the field.
        const native = event.nativeEvent
        if (filter && field.current && event.target !== field.current && event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey && !native.isComposing && !(event.target as Element).closest('input, textarea')) {
          event.preventDefault()
          event.stopPropagation()
          setQuery((typed) => typed + event.key)
          field.current.focus()
          return
        }
        if (typeAhead && !filter && popover.current && event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey && !native.isComposing && !(event.target as Element).closest('input, textarea')) {
          event.preventDefault()
          event.stopPropagation()
          typeAheadIn(popover.current, event.key, typed.current)
          return
        }
        menuKeyDown(event, close)
        if (ownKeys) event.stopPropagation()
      }}
      onClick={(event) => {
        if (closesMenu(event.target)) close()
      }}
    >
      {filter ? (
        <div className="kui-menu-filter">
          <Search size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <input
            ref={field}
            className="kui-menu-filter-input"
            type="text"
            value={query}
            placeholder={placeholder}
            aria-label={options.label ?? placeholder}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              // Keys that move in the text stay in it; Up, Down and Escape are the menu's.
              if (['ArrowLeft', 'ArrowRight', 'Home', 'End', ' '].includes(event.key)) event.stopPropagation()
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && popover.current) {
                event.preventDefault()
                event.stopPropagation()
                menuRows(popover.current)[0]?.click()
              }
            }}
            data-testid={options.testId ?? (testId ? `${testId}-filter` : undefined)}
          />
        </div>
      ) : null}
      <MenuContext.Provider value={menu}>
        <MenuFilterContext.Provider value={words}>{children}</MenuFilterContext.Provider>
      </MenuContext.Provider>
      {nothing ? <div className="kui-menu-empty">{options.empty ?? t('noMatches')}</div> : null}
    </div>
  )
  return portal ? <LayerPortal container={portal instanceof Element ? portal : undefined}>{menuElement}</LayerPortal> : menuElement
}


/* Panels and status bar */

export type PanelProps = Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> & {
  /** The side of the window it stands on: its border faces the work. None: no border (a panel inside a dock). */
  side?: 'left' | 'right'
  /** Its width: px or any CSS width. */
  width?: number | string
  title?: ReactNode
  children: ReactNode
  testId?: string
  /** Controls at the header's end (Import, New Folder, Close); a header shows with `title` or `actions`. */
  actions?: ReactNode
  /** Content above the header, at the panel's top: a row of buttons choosing what the panel shows. */
  top?: ReactNode
  /** Attributes on the header (`kui-panel-header`): a test id, `data-*`; its `className` is added. */
  headerProps?: HTMLAttributes<HTMLDivElement> & DataProps
  /** Content between the header and the body, outside the scrolling body: a search field, a row of actions. */
  before?: ReactNode
  /** Content after the body, outside it: a footer (`PanelFooter`), a status line. */
  after?: ReactNode
  /** Attributes on the scrolling body (`kui-panel-body`): a list's `role`, `tabIndex`, handlers, `data-*`; its `className` is added. */
  bodyProps?: HTMLAttributes<HTMLDivElement> & DataProps
  /** The body element. */
  bodyRef?: Ref<HTMLDivElement>
}

/**
 * A side panel: an optional header (its title and actions), content above the body, a scrolling
 * body, and content under it. Other attributes (`className`, `aria-label`, `data-*`, `style`) go on
 * its `aside`.
 */
export function Panel({ side, width, title, children, testId, actions, top, headerProps, before, after, bodyProps, bodyRef, className, style, ...rest }: PanelProps) {
  const { className: bodyClassName, ...body } = bodyProps ?? {}
  const { className: headerClassName, ...header } = headerProps ?? {}
  return (
    <aside {...rest} className={joinClass('kui-panel', className)} data-side={side} style={width !== undefined ? { width, ...style } : style} data-testid={testId}>
      {top}
      {title || actions !== undefined ? (
        <div {...header} className={joinClass('kui-panel-header', headerClassName)}>
          {title}
          {actions !== undefined ? <span className="kui-panel-actions">{actions}</span> : null}
        </div>
      ) : null}
      {before}
      <div ref={bodyRef} {...body} className={joinClass('kui-panel-body', bodyClassName)}>
        {children}
      </div>
      {after}
    </aside>
  )
}

export type PanelSectionProps = {
  /** The section's title, at its start. */
  title: ReactNode
  /** Icon buttons at the header's end (add, a menu): `IconButton size="2xs"`. */
  actions?: ReactNode
  /** Content between the title and the actions: a mode menu, a count. */
  extra?: ReactNode
  /** The section's fields; none draws the header alone. */
  children?: ReactNode
  /**
   * Nothing set in it yet (no fill, no effects): the title is muted (`data-empty`), and a press
   * anywhere on the header runs `onEmptyPress` (its add action), as an inspector's empty
   * section does.
   */
  empty?: boolean
  onEmptyPress?: () => void
  /** A right-click on the header: the kit's menu. */
  onContextMenu?: (event: ReactMouseEvent<HTMLElement>) => void
  className?: string
  /** The section's test id; the header's is `${testId}-header`, the title's `${testId}-title`. */
  testId?: string
}

/**
 * A section of an inspector: a header (its title, content beside it, its icon actions at the end)
 * over its fields, divided from the next by a line. An empty section's header is muted and adds
 * on a press anywhere on it.
 */
export function PanelSection({ title, actions, extra, children, empty, onEmptyPress, onContextMenu, className, testId }: PanelSectionProps) {
  const part = (name: string) => (testId ? `${testId}-${name}` : undefined)
  return (
    <section className={joinClass('kui-panel-section', className)} data-empty={empty || undefined} data-testid={testId}>
      <div
        className="kui-panel-section-header"
        data-testid={part('header')}
        onContextMenu={onContextMenu}
        onClick={
          empty && onEmptyPress
            ? (event) => {
                // A press on the header's own controls is theirs.
                if (event.target instanceof Element && event.target.closest('button, input, select, textarea, a[href]')) return
                onEmptyPress()
              }
            : undefined
        }
      >
        <span className="kui-panel-section-title" data-testid={part('title')}>
          {title}
        </span>
        {extra !== undefined && extra !== null ? <span className="kui-panel-section-extra">{extra}</span> : null}
        {actions !== undefined && actions !== null ? <span className="kui-panel-section-actions">{actions}</span> : null}
      </div>
      {children !== undefined && children !== null ? <div className="kui-panel-section-body">{children}</div> : null}
    </section>
  )
}

export function StatusBar({ children, onClick }: { children: ReactNode; onClick?: (event: ReactMouseEvent<HTMLElement>) => void }) {
  return (
    <footer className="kui-status-bar" onClick={onClick}>
      {children}
    </footer>
  )
}

export function StatusSpacer() {
  return <div className="kui-status-spacer" />
}

/**
 * The next zoom of a zoom out or zoom in press that goes in steps of 10%: the next multiple of 10% past `zoom`,
 * up (`1`) or down (`-1`), so 129% goes to 130% and then 140% (WPS's and Office's status bar).
 */
export function zoomStepTens(zoom: number, direction: 1 | -1): number {
  const tens = zoom * 10
  const next = direction > 0 ? Math.floor(tens + 1e-6) + 1 : Math.ceil(tens - 1e-6) - 1
  return next / 10
}

/**
 * How zoom out and zoom in step the zoom: `ratio` multiplies or divides it by 1.25; `tens` goes to the next
 * multiple of 10% (`zoomStepTens`), kept within `min` and `max`; a function returns the zoom one
 * step from `zoom` (as it returns it).
 */
export type ZoomStep = 'ratio' | 'tens' | ((zoom: number, direction: 1 | -1) => number)

export type ZoomControlProps = {
  /** The zoom now: 1 is 100%. */
  zoom: number
  onZoom: (zoom: number) => void
  /** Fits the document in the view. Without it there is no Fit button (a sheet has no page to fit). */
  onFit?: () => void
  min?: number
  max?: number
  /**
   * `out` and `in` name the zoom out and zoom in buttons; `fit` the Fit button (and the menu's
   * Fit); `slider` the slider (by default `fit`'s text). With `menu`: `percent` names the field,
   * `fitWidth` and `actualSize` the menu's rows (Tessera's strings by default).
   */
  labels: { out: string; in: string; fit?: string; slider?: string; percent?: string; fitWidth?: string; actualSize?: string }
  /** How zoom out and zoom in step; `ratio` (×1.25) by default. */
  step?: ZoomStep
  /** The icons of the zoom out and zoom in buttons; Tessera's `MinusIcon` and `PlusIcon` by default. */
  icons?: { out: IconComponent; in: IconComponent }
  /**
   * Draws the percentage: given its text (`125%`), return what shows in its place, such as a
   * `MenuButton` whose trigger is a ghost `Button` with the text, or a field to type a zoom into.
   * By default it is text (`kui-zoom-value`, test id `kit-zoom`).
   */
  renderValue?: (text: string, zoom: number) => ReactNode
  /** Called when the slider is let go (a pointer up, a key up): to give the keyboard back to the canvas. */
  onSlideEnd?: () => void
  /** The test id of the row; its parts are `${testId}-out`, `-slider`, `-in` and `-fit`. */
  testId?: string
  /**
   * Which parts show, in which order, with the kit's own between them (an office status bar's:
   * layout switches, 1:1, Fit Page, Fit Width, the percent field and its menu, −, the slider, +,
   * Full Screen). A name is a part of its own (`fit` only with `onFit`); anything else is drawn
   * as it is. `['out', 'slider', 'in', 'value', 'fit']` by default.
   */
  parts?: readonly (ZoomPart | ReactElement)[]
  /** The slider's width (px or any CSS width). */
  sliderWidth?: number | string
  /**
   * The slider's own ends, when it spans less than `min` to `max` (10% to 400% on the slider, 1%
   * to 6400% typed); `min` and `max` by default. Zoom in, zoom out and a typed zoom keep to `min` and `max`.
   */
  sliderMin?: number
  sliderMax?: number
  /** Fit as an icon button (named by `labels.fit`) rather than a text button. */
  fitIcon?: IconComponent
  /**
   * The keys of zoom out, zoom in and Fit, shown in their tooltips after the name (`Zoom Out
   * (Ctrl+-)`); the accessible names stay `labels`. The kit gives them in its platform's form.
   */
  shortcuts?: { out?: string; in?: string; fit?: string }
  /** The buttons' icon size, px; 16 by default (a 14 px status bar row takes 14 or 12). */
  iconSize?: number
  /** Class names on the row (`div.kui-zoom`). */
  className?: string
  /**
   * The percentage is a field with a menu (KitCommon CM-S2): a value typed and Enter zooms to it
   * (`150`, `150%`, kept within `min` and `max`), Escape puts the zoom back; its arrow opens a menu
   * of Fit (with `onFit`), Fit Width (with `onFitWidth`), Actual Size and `presets`. Off: the
   * percentage is text (or `renderValue`'s). `renderValue` wins over it.
   */
  menu?: boolean
  /** The menu's zooms (1 is 100%); 25%, 50%, 75%, 100%, 150%, 200%, 400% within `min` and `max` by default. */
  presets?: readonly number[]
  /** Fit Width in the menu (a document with pages). */
  onFitWidth?: () => void
  /** Actual Size in the menu; `onZoom(1)` by default. */
  onActualSize?: () => void
  /**
   * With `menu`: after Enter in the percentage the field lets the keyboard go (it blurs), and this
   * gives it back where it belongs (the canvas).
   */
  returnFocus?: () => void
  /**
   * Test ids of single parts, over the defaults (`${testId}-out`, `-in`, `-slider`; `kit-zoom` for
   * the percentage; `${testId}-menu` for its arrow, `kit-zoom-menu` without `testId`).
   */
  testIds?: { out?: string; in?: string; slider?: string; value?: string; menu?: string }
}

const ZOOM_PRESETS: readonly number[] = [0.25, 0.5, 0.75, 1, 1.5, 2, 4]

/** A typed zoom: `150`, `150%`, `150,5 %` → 1.5, 1.505; null when it does not read. */
export function parseZoomPercent(text: string): number | null {
  const cleaned = text.trim().replace(/%$/, '').trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(cleaned)) return null
  const value = Number(cleaned)
  return Number.isFinite(value) && value > 0 ? value / 100 : null
}

/** The percentage of a `ZoomControl` with `menu`: a field to type a zoom into, and an arrow opening the zoom menu. */
function ZoomPercent({ zoom, text, min, max, onZoom, onFit, onFitWidth, onActualSize, returnFocus, presets, labels, base, valueTestId, menuTestId }: { zoom: number; text: string; min: number; max: number; onZoom: (zoom: number) => void; onFit?: () => void; onFitWidth?: () => void; onActualSize?: () => void; returnFocus?: () => void; presets: readonly number[]; labels: { percent: string; fit: string; fitWidth: string; actualSize: string }; base: string; valueTestId: string; menuTestId: string }) {
  const [typed, setTyped] = useState<string | null>(null)
  // A press that focuses the field: its mouseup would place the caret (WebKit) and drop the selection.
  const focusingPress = useRef(false)
  const commit = (input: HTMLInputElement) => {
    const value = typed === null ? null : parseZoomPercent(typed)
    setTyped(null)
    if (value !== null) onZoom(Math.min(max, Math.max(min, value)))
    // The keyboard goes back to the document.
    input.blur()
    returnFocus?.()
  }
  const shown = presets.filter((preset) => preset >= min - 1e-9 && preset <= max + 1e-9)
  return (
    <span className="kui-zoom-percent">
      <input
        type="text"
        className="kui-input kui-zoom-percent-field"
        data-size="2xs"
        inputMode="decimal"
        aria-label={labels.percent}
        value={typed ?? text}
        onMouseDown={(event) => {
          focusingPress.current = document.activeElement !== event.currentTarget
        }}
        onMouseUp={(event) => {
          // Only the mouseup of the press that focused it: a later click places the caret as usual.
          if (!focusingPress.current) return
          focusingPress.current = false
          event.preventDefault()
          event.currentTarget.select()
        }}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => setTyped(null)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return
          if (event.key === 'Enter') {
            event.preventDefault()
            commit(event.currentTarget)
          } else if (event.key === 'Escape' && typed !== null) {
            event.preventDefault()
            event.stopPropagation()
            setTyped(null)
          }
        }}
        data-testid={valueTestId}
      />
      <MenuButton
        align="end"
        placement="auto"
        label={labels.percent}
        menuTestId={`${base}-list`}
        trigger={({ open, toggle }) => (
          <button type="button" className="kui-icon-button kui-zoom-percent-arrow" aria-label={labels.percent} aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid={menuTestId}>
            <ChevronDown size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        )}
      >
        {onFit ? <MenuItem label={labels.fit} onSelect={onFit} testId={`${base}-menu-fit`} /> : null}
        {onFitWidth ? <MenuItem label={labels.fitWidth} onSelect={onFitWidth} testId={`${base}-menu-fit-width`} /> : null}
        <MenuItem label={labels.actualSize} onSelect={onActualSize ?? (() => onZoom(1))} testId={`${base}-menu-actual`} />
        {shown.length ? <MenuSeparator /> : null}
        {shown.map((preset) => (
          <MenuItem key={preset} label={`${Math.round(preset * 100)}%`} checked={Math.abs(preset - zoom) < 1e-6} onSelect={() => onZoom(preset)} testId={`${base}-menu-${Math.round(preset * 100)}`} />
        ))}
      </MenuButton>
    </span>
  )
}

/** A part of a `ZoomControl` (`parts`). */
export type ZoomPart = 'out' | 'slider' | 'in' | 'value' | 'fit'

const ZOOM_PARTS: readonly ZoomPart[] = ['out', 'slider', 'in', 'value', 'fit']

/**
 * Zoom out and zoom in (icon buttons, named by `labels`), a slider from `min` to `max` between them
 * (logarithmic, so 100% sits where people expect it), the percentage, and Fit.
 */
export function ZoomControl({ zoom, onZoom, onFit, min = 0.1, max = 4, labels, step = 'ratio', icons, renderValue, onSlideEnd, testId, parts = ZOOM_PARTS, sliderWidth, fitIcon: FitIcon, shortcuts, iconSize = 16, className, menu = false, presets = ZOOM_PRESETS, onFitWidth, onActualSize, returnFocus, testIds, sliderMin, sliderMax }: ZoomControlProps) {
  const t = useStrings()
  const tip = (name: string | undefined, keys: string | undefined) => (name !== undefined && keys ? `${name} (${keys})` : name)
  // The slider is logarithmic so 100% sits where people expect it.
  // The slider may span less than the field (`sliderMin`, `sliderMax`); a zoom past its ends holds the thumb there.
  const low = sliderMin ?? min
  const high = sliderMax ?? max
  const toSlider = (value: number) => Math.min(1, Math.max(0, Math.log(value / low) / Math.log(high / low)))
  const fromSlider = (value: number) => low * Math.pow(high / low, value)
  const next = (direction: 1 | -1) => {
    if (typeof step === 'function') return step(zoom, direction)
    if (step === 'tens') return Math.min(max, Math.max(min, zoomStepTens(zoom, direction)))
    return direction > 0 ? zoom * 1.25 : zoom / 1.25
  }
  const part = (name: string) => (testId ? `${testId}-${name}` : undefined)
  const text = `${Math.round(zoom * 100)}%`
  const Out = icons?.out ?? MinusIcon
  const In = icons?.in ?? PlusIcon
  const drawn: Record<ZoomPart, () => ReactNode> = {
    out: () => (
      <button type="button" className="kui-icon-button" aria-label={labels.out} title={tip(labels.out, shortcuts?.out)} onClick={() => onZoom(next(-1))} data-testid={testIds?.out ?? part('out')}>
        <Out size={iconSize} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
    ),
    slider: () => (
      <input
        type="range"
        min={0}
        max={1}
        step={0.001}
        value={toSlider(zoom)}
        onChange={(event) => onZoom(fromSlider(Number(event.target.value)))}
        onPointerUp={onSlideEnd}
        onKeyUp={onSlideEnd}
        aria-label={labels.slider ?? labels.fit}
        style={sliderWidth === undefined ? undefined : { width: sliderWidth }}
        data-testid={testIds?.slider ?? part('slider')}
      />
    ),
    in: () => (
      <button type="button" className="kui-icon-button" aria-label={labels.in} title={tip(labels.in, shortcuts?.in)} onClick={() => onZoom(next(1))} data-testid={testIds?.in ?? part('in')}>
        <In size={iconSize} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
    ),
    value: () =>
      renderValue ? (
        renderValue(text, zoom)
      ) : menu ? (
        <ZoomPercent
          zoom={zoom}
          text={text}
          min={min}
          max={max}
          onZoom={onZoom}
          onFit={onFit}
          onFitWidth={onFitWidth}
          onActualSize={onActualSize}
          presets={presets}
          labels={{ percent: labels.percent ?? t('zoomPercent'), fit: labels.fit ?? t('zoomFit'), fitWidth: labels.fitWidth ?? t('zoomFitWidth'), actualSize: labels.actualSize ?? t('zoomActualSize') }}
          base={testId ?? 'kit-zoom'}
          valueTestId={testIds?.value ?? 'kit-zoom'}
          menuTestId={testIds?.menu ?? `${testId ?? 'kit-zoom'}-menu`}
          returnFocus={returnFocus}
        />
      ) : (
        <span className="kui-zoom-value" data-testid={testIds?.value ?? 'kit-zoom'}>
          {text}
        </span>
      ),
    fit: () =>
      onFit ? (
        FitIcon ? (
          <button type="button" className="kui-icon-button" aria-label={labels.fit} title={tip(labels.fit, shortcuts?.fit)} onClick={onFit} data-testid={part('fit')}>
            <FitIcon size={iconSize} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="kui-button" data-variant="ghost" title={shortcuts?.fit ? tip(labels.fit, shortcuts.fit) : undefined} onClick={onFit} data-testid={part('fit')}>
            {labels.fit}
          </button>
        )
      ) : null,
  }
  return (
    <div className={className ? `kui-zoom ${className}` : 'kui-zoom'} data-testid={testId}>
      {parts.map((one, index) => (
        <Fragment key={typeof one === 'string' ? one : (one.key ?? `kit-${index}`)}>{typeof one === 'string' ? drawn[one]() : one}</Fragment>
      ))}
    </div>
  )
}

/* Dialogs */

export type DialogProps = {
  title: string
  children: ReactNode
  /** The buttons at the bottom (`kui-dialog-actions`); absent: no buttons row. */
  actions?: ReactNode
  onClose: () => void
  /** Called for Escape in place of `onClose` (a dialog that lets a field keep its own Escape). */
  onEscape?: (event: KeyboardEvent) => void
  /**
   * Blocks the page behind a backdrop (the default), where a press outside closes it. With
   * `false` the page stays usable: no backdrop, and the editor keeps its keys.
   */
  modal?: boolean
  /**
   * What the dialog changes shows on the page behind it while it is open (a colour adjustment on the
   * canvas): its backdrop blocks the page as ever and does not dim it, so the page has the colours OK
   * gives. With `modal={false}` there is no backdrop, and this changes nothing.
   */
  previewsBehind?: boolean
  uiId?: string
  /** Its test id; its parts take `${testId}-close` and `${testId}-fold`. */
  testId?: string
  /** Where the dialog's top left sits in the window (with `onMove`); null or absent: where the layout puts it. */
  position?: { x: number; y: number } | null
  /**
   * Makes the dialog movable by its title: a drag moves it, and its place is reported once, on
   * release (keep it, and give it back as `position`). Absent, the title does not move it.
   */
  onMove?: (position: { x: number; y: number }) => void
  /** A close button at the end of the title (`kui-dialog-close`, `${testId}-close`), calling `onClose`. */
  closeButton?: boolean
  /** The close button's test id; `${testId}-close` by default. */
  closeTestId?: string
  /**
   * A fold button at the start of the title (`kui-dialog-fold`, `${testId}-fold`): folded, only the
   * title band shows (`data-folded`). The dialog holds it, or the kit (`folded`, `onFoldChange`).
   */
  foldable?: boolean
  folded?: boolean
  onFoldChange?: (folded: boolean) => void
  /**
   * The width of its content (its 20 px padding is outside it), px or any CSS width; it lifts the
   * 560 px cap (it stays inside the window).
   */
  width?: number | string
  /** Where the layout puts it: centred (default), or along the window's top or bottom edge (`placementMargin` from it). */
  placement?: 'center' | 'top' | 'bottom'
  /** How far a `top` or `bottom` dialog stays from that edge, px (16 by default). */
  placementMargin?: number
  /**
   * Where Escape may come from to close a modeless dialog: `inside` (the default: the focus in it
   * or on nothing; elsewhere, Escape is that place's) or `anywhere` (an editor's dialog takes Escape
   * while the canvas has the keyboard). Only the newest open dialog closes, after any menu or
   * popover open above it. A modal dialog takes Escape from anywhere.
   */
  escapeFrom?: 'inside' | 'anywhere'
  /** Draws it at the end of the page (`LayerPortal`), or into the element given, above the editor's own windows. */
  portal?: boolean | Element
  /** Added to `kui-dialog`. */
  className?: string
  /**
   * Takes the keyboard as it opens: the element a selector given names (`'[data-testid=name]'`),
   * else one marked `data-dialog-initial-focus`, else its first control; a modal one keeps Tab
   * inside it; as it closes the keyboard goes back to what had it. Off by default: the keyboard
   * stays where it was (the document, a menu's button).
   */
  takeFocus?: boolean | string
  /**
   * With `takeFocus`, where the keyboard goes as it closes: back to what had it (true, the
   * default), nowhere (`false`), or where a function puts it (the document's text).
   */
  returnFocus?: boolean | (() => void)
  /** A modal dialog: `false` keeps it open on a press outside (Escape and its buttons still close it). True by default. */
  dismissible?: boolean
  /** A sentence under the title, read with it (`aria-describedby`). */
  description?: ReactNode
  /** The close button (`closeButton`) is disabled (while an import runs). */
  closeDisabled?: boolean
  /**
   * Attributes on the dialog's panel (`div.kui-dialog`): handlers (`onKeyDown`, `onPointerUp`),
   * `data-*`, `aria-*`. Its own role, name, class, test id and style win.
   */
  panelProps?: HTMLAttributes<HTMLDivElement> & DataProps
}

/**
 * A dialog with a title, content, and actions. Every open dialog is on Tessera's layer stack:
 * Escape closes the newest one only, after any menu or popover open above it.
 */
export function Dialog({
  title,
  children,
  actions,
  onClose,
  onEscape,
  modal = true,
  previewsBehind = false,
  uiId,
  testId,
  position,
  onMove,
  closeButton,
  closeTestId,
  foldable,
  folded: heldFold,
  onFoldChange,
  width,
  placement,
  placementMargin = 16,
  escapeFrom,
  portal,
  className,
  takeFocus = false,
  returnFocus = true,
  dismissible = true,
  description,
  closeDisabled = false,
  panelProps,
}: DialogProps) {
  const t = useStrings()
  const box = useRef<HTMLDivElement>(null)
  const descriptionId = useId()
  const focus = useDialogFocus<HTMLDivElement>({ trap: modal, enabled: takeFocus !== false, initial: typeof takeFocus === 'string' ? takeFocus : undefined, backToPressed: true, returnFocus })
  const latest = useRef({ onClose, onEscape })
  latest.current = { onClose, onEscape }
  // A modeless dialog leaves the page usable: by default an Escape pressed elsewhere (in a panel)
  // is that place's; inside the dialog, or with the focus nowhere, it closes.
  useLayer(true, box, {
    onEscape: (event) => {
      const now = latest.current
      if (now.onEscape) now.onEscape(event)
      else now.onClose()
    },
    escapeFrom: modal ? 'anywhere' : (escapeFrom ?? 'inside'),
    respectPrevented: false,
  })
  const [ownFold, setOwnFold] = useState(false)
  const folded = heldFold ?? ownFold
  const fold = () => {
    if (heldFold === undefined) setOwnFold(!folded)
    onFoldChange?.(!folded)
  }
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const [dragged, setDragged] = useState<{ x: number; y: number } | null>(null)
  // A new position from the kit wins over where a drag left the dialog.
  useEffect(() => {
    setDragged(null)
  }, [position?.x, position?.y])
  const shown = dragged ?? position ?? null
  // Kept inside the window: never past its top or left, and the title always reachable.
  const keep = (x: number, y: number) => ({ x: Math.round(Math.min(Math.max(0, x), Math.max(0, window.innerWidth - 48))), y: Math.round(Math.min(Math.max(0, y), Math.max(0, window.innerHeight - 32))) })
  const moves = onMove
    ? {
        'data-movable': 'true',
        onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
          if (event.button !== 0 || (event.target as Element).closest?.('button')) return
          const rect = box.current?.getBoundingClientRect()
          const from = shown ?? { x: rect?.left ?? 0, y: rect?.top ?? 0 }
          drag.current = { x: event.clientX, y: event.clientY, left: from.x, top: from.y }
          event.currentTarget.setPointerCapture?.(event.pointerId)
          event.preventDefault()
        },
        onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
          const start = drag.current
          if (start) setDragged(keep(start.left + event.clientX - start.x, start.top + event.clientY - start.y))
        },
        onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
          const start = drag.current
          drag.current = null
          if (!start) return
          const at = keep(start.left + event.clientX - start.x, start.top + event.clientY - start.y)
          setDragged(at)
          onMove(at)
        },
        onPointerCancel: () => {
          drag.current = null
        },
      }
    : {}
  const band = closeButton || foldable
  const style: CSSProperties = {
    ...(shown ? { position: 'absolute', left: shown.x, top: shown.y, margin: 0 } : null),
    ...(width !== undefined ? { width, maxWidth: 'calc(100vw - 56px)' } : null),
  }
  const layerStyle: CSSProperties | undefined = placement === 'top' ? { paddingTop: placementMargin } : placement === 'bottom' ? { paddingBottom: placementMargin } : undefined
  const dialog = (
    <div
      className={modal ? 'kui-dialog-backdrop' : 'kui-dialog-layer'}
      data-previews-behind={(modal && previewsBehind) || undefined}
      data-placement={placement && placement !== 'center' ? placement : undefined}
      style={layerStyle}
      onPointerDown={modal && dismissible ? (event) => event.target === event.currentTarget && onClose() : undefined}
    >
      <div
        {...panelProps}
        ref={(element) => {
          box.current = element
          focus.current = element
        }}
        tabIndex={takeFocus !== false ? -1 : undefined}
        className={className ? `kui-dialog ${className}` : 'kui-dialog'}
        role="dialog"
        aria-modal={modal}
        aria-label={title}
        aria-describedby={description !== undefined && description !== null ? descriptionId : panelProps?.['aria-describedby']}
        data-kit-ui-id={uiId}
        data-testid={testId}
        data-folded={folded || undefined}
        data-width={width !== undefined || undefined}
        style={shown || width !== undefined ? { ...panelProps?.style, ...style } : panelProps?.style}
      >
        {band ? (
          <div className="kui-dialog-title" {...moves}>
            {foldable ? (
              <button type="button" className="kui-dialog-fold" aria-label={t(folded ? 'dialogExpand' : 'dialogCollapse')} aria-expanded={!folded} onClick={fold} data-testid={testId ? `${testId}-fold` : undefined}>
                {folded ? <ChevronRight size={14} strokeWidth={ICON_STROKE} aria-hidden="true" /> : <ChevronDown size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />}
              </button>
            ) : null}
            <h2>{title}</h2>
            {closeButton ? (
              <button type="button" className="kui-dialog-close" aria-label={t('close')} disabled={closeDisabled} onClick={() => latest.current.onClose()} data-testid={closeTestId ?? (testId ? `${testId}-close` : undefined)}>
                <XIcon size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : (
          <h2 {...moves}>{title}</h2>
        )}
        {description !== undefined && description !== null && !folded ? (
          <p className="kui-dialog-description" id={descriptionId}>
            {description}
          </p>
        ) : null}
        {folded ? null : <div className="kui-dialog-body">{children}</div>}
        {folded || actions === undefined || actions === null ? null : <div className="kui-dialog-actions">{actions}</div>}
      </div>
    </div>
  )
  return portal ? <LayerPortal container={portal instanceof Element ? portal : undefined}>{dialog}</LayerPortal> : dialog
}

/* Notices */

/** A notice's kind; `loading` shows a spinner and stays until it is replaced or dismissed. */
export type ToastLevel = 'info' | 'success' | 'warning' | 'error' | 'loading'
export type ToastId = string | number

export type ToastOptions = {
  /** Replaces the notice with this id instead of stacking another (a loading notice turning into its result). */
  id?: ToastId
  description?: string
  /** How long it shows, in ms; `Infinity` keeps it until dismissed. By default 4 s, 6 s for errors, until replaced for loading. */
  duration?: number
  /** A button in the notice (Undo, Retry); pressing it closes the notice. */
  action?: { label: string; onClick: () => void }
}

type Toast = { id: ToastId; level: ToastLevel; title: string; description?: string; action?: ToastOptions['action'] }
const listeners = new Set<(toasts: Toast[]) => void>()
let toasts: Toast[] = []
let nextToast = 1
const expiries = new Map<ToastId, ReturnType<typeof setTimeout>>()

const publish = () => {
  for (const listener of listeners) listener(toasts)
}

function defaultDuration(level: ToastLevel) {
  return level === 'loading' ? Number.POSITIVE_INFINITY : level === 'error' ? 6000 : 4000
}

/** Removes the notice `id` after `duration`, starting the count again if it was already running. */
function expire(id: ToastId, duration: number) {
  clearTimeout(expiries.get(id))
  expiries.delete(id)
  if (!Number.isFinite(duration)) return
  expiries.set(
    id,
    setTimeout(() => dismiss(id), duration),
  )
}

/**
 * Where notices show and how many at once, for every `Toaster` (`toast.configure`): a kit sets it
 * for the Toaster its editor frame mounts. A Toaster's own props win over it.
 */
export type ToasterOptions = {
  /** `top` (centred, the default), `bottom` (centred), or a corner: `top-end`, `bottom-end`, `top-start`, `bottom-start`. */
  placement?: 'top' | 'bottom' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'
  /** The distance from that edge in px (12 by default): below a host's tab strip, above a status bar. */
  offset?: number
  /** One notice at a time: a new notice replaces the one showing. */
  single?: boolean
  /** The notices' container's test id; each notice's is `${testId}-item`. */
  testId?: string
  /** Each notice has a close button (true by default). */
  closeButton?: boolean
}

let configured: ToasterOptions = {}
/** The `single` of the Toasters mounted now (a prop given to one of them). */
const singleToasters = new Set<object>()
const configListeners = new Set<() => void>()

function show(level: ToastLevel, title: string, options: ToastOptions = {}): ToastId {
  const { id: given, description, action, duration = defaultDuration(level) } = options
  // The same notice again while it shows (a command failing stroke after stroke) refreshes it.
  const same = given === undefined ? toasts.find((item) => item.level === level && item.title === title && item.description === description && !item.action) : undefined
  const id = given ?? same?.id ?? `toast-${nextToast++}`
  const next: Toast = { id, level, title, description, action }
  if (configured.single || singleToasters.size) {
    // One at a time: the notices showing give way to this one.
    for (const item of toasts) if (item.id !== id) {
      clearTimeout(expiries.get(item.id))
      expiries.delete(item.id)
    }
    toasts = toasts.filter((item) => item.id === id)
  }
  toasts = toasts.some((item) => item.id === id) ? toasts.map((item) => (item.id === id ? next : item)) : [...toasts, next]
  publish()
  expire(id, duration)
  return id
}

/** Closes the notice `id`, or every notice without an id. */
function dismiss(id?: ToastId) {
  const gone = id === undefined ? toasts.map((item) => item.id) : [id]
  for (const item of gone) {
    clearTimeout(expiries.get(item))
    expiries.delete(item)
  }
  toasts = id === undefined ? [] : toasts.filter((item) => item.id !== id)
  publish()
}

/**
 * Shows a notice at the top of the window: `toast(level, title, description?)`, or
 * `toast.success(title, options)` and its siblings. `toast.loading` stays until replaced (pass its
 * id to the result), `toast.promise` does that for a promise, and `toast.dismiss` closes notices.
 */
export const toast = Object.assign(
  function toast(level: ToastLevel, title: string, description?: string): ToastId {
    return show(level, title, { description })
  },
  {
    info: (title: string, options?: ToastOptions) => show('info', title, options),
    /**
     * Sets where notices show and how many at once, for every Toaster (one mounted by the editor
     * frame too); what is left out stays as it was. `toast.configure({})` keeps everything.
     */
    configure(options: ToasterOptions) {
      configured = { ...configured, ...options }
      for (const listener of configListeners) listener()
    },
    /** What `toast.configure` has set. */
    configuration: (): Readonly<ToasterOptions> => configured,
    success: (title: string, options?: ToastOptions) => show('success', title, options),
    warning: (title: string, options?: ToastOptions) => show('warning', title, options),
    error: (title: string, options?: ToastOptions) => show('error', title, options),
    loading: (title: string, options?: ToastOptions) => show('loading', title, options),
    dismiss,
    /** A loading notice while `promise` runs, replaced by its success or error notice. */
    promise<T>(promise: Promise<T>, messages: { loading: string; success: string | ((value: T) => string); error: string | ((error: unknown) => string) }, options: ToastOptions = {}): Promise<T> {
      const id = show('loading', messages.loading, { ...options, duration: Number.POSITIVE_INFINITY })
      promise.then(
        (value) => show('success', typeof messages.success === 'function' ? messages.success(value) : messages.success, { ...options, id }),
        (error: unknown) => show('error', typeof messages.error === 'function' ? messages.error(error) : messages.error, { ...options, id }),
      )
      return promise
    },
  },
)

/**
 * Where notices appear: centred at the top, `offset` px down (below a host's tab strip), unless
 * its props or `toast.configure` say otherwise (`ToasterOptions`).
 */
export function Toaster(props: ToasterOptions) {
  const t = useStrings()
  const [shown, setShown] = useState(toasts)
  const [, setConfig] = useState(configured)
  useEffect(() => {
    listeners.add(setShown)
    setShown(toasts)
    const onConfig = () => setConfig(configured)
    configListeners.add(onConfig)
    return () => {
      listeners.delete(setShown)
      configListeners.delete(onConfig)
    }
  }, [])
  const own = useRef({})
  useEffect(() => {
    if (!props.single) return undefined
    const key = own.current
    singleToasters.add(key)
    return () => {
      singleToasters.delete(key)
    }
  }, [props.single])
  const given = (Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as ToasterOptions)
  const { placement = 'top', offset = 12, single, testId, closeButton = true } = { ...configured, ...given }
  const bottom = placement.startsWith('bottom')
  const side = placement.endsWith('-end') ? 'end' : placement.endsWith('-start') ? 'start' : undefined
  const list = single ? shown.slice(-1) : shown
  return (
    <div className="kui-toasts" aria-live="polite" style={bottom ? { bottom: offset } : { top: offset }} data-placement={placement === 'top' ? undefined : placement} data-side={side} data-testid={testId}>
      {list.map((item) => (
        <div key={item.id} className="kui-toast" data-level={item.level} role={item.level === 'error' ? 'alert' : 'status'} data-testid={testId ? `${testId}-item` : undefined}>
          {item.level === 'loading' ? <Spinner size={16} className="kui-toast-icon" /> : null}
          <div className="kui-toast-text">
            <div className="kui-toast-title">{item.title}</div>
            {item.description ? <div className="kui-toast-description">{item.description}</div> : null}
          </div>
          {item.action ? (
            <button
              type="button"
              className="kui-toast-action"
              onClick={() => {
                item.action?.onClick()
                dismiss(item.id)
              }}
            >
              {item.action.label}
            </button>
          ) : null}
          {closeButton ? (
            <button type="button" className="kui-toast-close" aria-label={t('close')} onClick={() => dismiss(item.id)}>
              <XIcon size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ))}
    </div>
  )
}

/** The standard colors under a color menu (Office's row). */
export const STANDARD_COLORS = ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0']

/** A grid of tints and shades of `base` colors, as color menus show them. */
export const PALETTE_COLORS = [
  '#FFFFFF', '#000000', '#E7E6E6', '#44546A', '#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47',
  '#F2F2F2', '#7F7F7F', '#D0CECE', '#D6DCE4', '#D9E2F3', '#FBE5D5', '#EDEDED', '#FFF2CC', '#DEEBF6', '#E2EFD9',
  '#D8D8D8', '#595959', '#AEABAB', '#ADB9CA', '#B4C6E7', '#F7CBAC', '#DBDBDB', '#FEE599', '#BDD7EE', '#C5E0B3',
  '#BFBFBF', '#3F3F3F', '#757070', '#8496B0', '#8EAADB', '#F4B183', '#C9C9C9', '#FFD965', '#9DC3E6', '#A8D08D',
]

/**
 * A swatch of a `ColorGrid` with its own name, test id and pick value. `V` is what a pick of it
 * gives: its colour (`string`) by default, or a kit's own reference (a theme colour by name).
 */
export type ColorSwatch<V = string> = {
  /** The colour it shows (`#RRGGBB`, any CSS colour; `''` shows none yet, a theme still loading). */
  color: string
  /**
   * What picking it gives `onPick`, when that is not the colour it shows: a theme colour's name
   * (`'accent2'`) or a tint of it (`{ scheme: 'accent2', lumMod: 60000, lumOff: 40000 }`), so the
   * object keeps following the theme. `color` by default.
   */
  value?: V
  /** Its tooltip and accessible name ("Dark Red", "Accent 2, Lighter 40%"); the colour itself by default. */
  label?: string
  testId?: string
  /** `data-*` attributes on the swatch, named without the prefix: `{ color: 'accent2' }` is `data-color="accent2"`. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
  /** Any CSS image drawn as the swatch in place of `color` (a pattern, a gradient ramp, `url()`); `data-paint`. */
  paint?: string
  /** No paint ("None"): a diagonal stroke in the danger colour, as `SwatchButton` draws an empty one; `data-none`. */
  none?: boolean
  /** A mixed value (the selection's objects differ): a "?" on the muted surface; `data-mixed`. */
  mixed?: boolean
  /** A small mark drawn on the swatch (`span.kui-swatch-mark`): a global or spot colour's corner, a pattern's icon. */
  mark?: ReactNode
  /**
   * Where `mark` sits: `center` (the default, filling the swatch's middle) or a corner
   * (`top-start`, `top-end`, `bottom-start`, `bottom-end`); `data-mark-at`.
   */
  markAt?: 'center' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'
  /**
   * Its tooltip when that is not its accessible name (`label`): "Global, CMYK 0/100/100/0" over a
   * swatch named "Red"; `null` for no tooltip. `label` by default.
   */
  title?: string | null
}

export type ColorGridProps<V = string> = {
  /** The swatches, in rows of ten: colours, or swatches with their own name, test id and pick value. */
  colors?: readonly (string | ColorSwatch<V>)[]
  /**
   * Gets the swatch's `value` when it has one, else its colour as given (`#RRGGBB`). A kit that
   * wants more of the swatch back puts it in `value`.
   */
  onPick: (value: string | V, event: ReactMouseEvent<HTMLButtonElement>) => void
  /** A double-click on a swatch (its options). The click before it still picks. */
  onActivate?: (value: string | V, event: ReactMouseEvent<HTMLButtonElement>) => void
  /**
   * The colour chosen now: the swatch it names is marked selected (`aria-pressed`, a ring). A
   * string matches a swatch's `value` when that is a string, else its colour (both without
   * case); a function says of each swatch whether it is the one (a tint picked as an object).
   * Given (even `null`), every swatch is a toggle button.
   */
  selected?: string | null | ((swatch: ColorSwatch<V>) => boolean)
  /**
   * Swatches a row: 10 by default (Office's palette); `fit`: as many as the grid's width holds, the
   * rest wrapping (a swatches panel that grows with its window).
   */
  columns?: number | 'fit'
  /** A swatch's size, px: 18 by default. */
  swatchSize?: number
  /** Every swatch is disabled (a markup bar with nothing to colour). */
  disabled?: boolean
  testId?: string
  /** The grid's accessible name: it is then a `role="group"` named so ("Stroke colour"). */
  label?: string
  /** A press anywhere in the grid: `event.preventDefault()` keeps the keyboard where it was (the canvas). */
  onMouseDown?: (event: ReactMouseEvent<HTMLDivElement>) => void
}

/** A swatch given as a colour, as a swatch. */
function swatchOf<V>(entry: string | ColorSwatch<V>): ColorSwatch<V> {
  return typeof entry === 'string' ? { color: entry } : entry
}

/** Whether `swatch` is the one `selected` names (see `ColorGridProps.selected`); `undefined` when nothing is asked. */
function swatchSelected<V>(swatch: ColorSwatch<V>, selected: string | null | ((swatch: ColorSwatch<V>) => boolean) | undefined): boolean | undefined {
  if (selected === undefined) return undefined
  if (typeof selected === 'function') return selected(swatch)
  const key = typeof swatch.value === 'string' ? swatch.value : swatch.color
  return (selected ?? '').toLowerCase() === key.toLowerCase() && selected !== null
}

/** A swatch's `data` as attributes. */
function dataAttributes(data: ColorSwatch<unknown>['data']): Record<string, string | number | boolean | undefined> | undefined {
  if (!data) return undefined
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [`data-${name}`, value]))
}

/**
 * A grid of colour swatches. `onPick` gets the swatch's `value`, or its colour (`#RRGGBB`) when
 * it has none.
 */
export function ColorGrid<V = string>({ colors = [...PALETTE_COLORS, ...STANDARD_COLORS], onPick, onActivate, selected, columns, swatchSize, disabled, testId, label, onMouseDown }: ColorGridProps<V>) {
  const shaped = columns !== undefined || swatchSize !== undefined
  return (
    <div className="kui-color-grid" role={label === undefined ? undefined : 'group'} aria-label={label} onMouseDown={onMouseDown} data-testid={testId} data-columns={columns === 'fit' ? 'fit' : undefined} style={shaped ? { gridTemplateColumns: `repeat(${columns === 'fit' ? 'auto-fill' : (columns ?? 10)}, ${swatchSize ?? 18}px)` } : undefined}>
      {colors.map((entry, index) => {
        const swatch = swatchOf(entry)
        const label = swatch.label ?? swatch.color
        const marked = swatch.mark !== undefined && swatch.mark !== null
        // A paint, None or mixed draws through the stylesheet (and `paint` as the background image).
        const fill = swatch.none || swatch.mixed ? undefined : swatch.paint ? { backgroundImage: swatch.paint } : { background: swatch.color || undefined }
        return (
          <button
            key={`${index}-${swatch.color}`}
            type="button"
            title={swatch.title === null ? undefined : (swatch.title ?? label)}
            aria-label={label}
            aria-pressed={swatchSelected(swatch, selected)}
            disabled={disabled}
            className="kui-swatch"
            style={swatchSize !== undefined ? { ...fill, width: swatchSize, height: swatchSize } : fill}
            onClick={(event) => onPick(swatch.value === undefined ? swatch.color : swatch.value, event)}
            onDoubleClick={onActivate ? (event) => onActivate(swatch.value === undefined ? swatch.color : swatch.value, event) : undefined}
            data-testid={swatch.testId}
            data-paint={swatch.paint && !swatch.none && !swatch.mixed ? true : undefined}
            data-none={swatch.none || undefined}
            data-mixed={swatch.mixed || undefined}
            data-mark={marked || undefined}
            data-mark-at={marked && swatch.markAt && swatch.markAt !== 'center' ? swatch.markAt : undefined}
            {...dataAttributes(swatch.data)}
          >
            {swatch.mixed ? (
              <span className="kui-swatch-mark" aria-hidden="true">
                ?
              </span>
            ) : null}
            {marked ? (
              <span className="kui-swatch-mark" aria-hidden="true">
                {swatch.mark}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

/** The two paints of a `PaintPair`. */
export type PaintPairSide = 'fill' | 'stroke'

/** What a `PaintPair` square shows: `SwatchButton`'s sample (no colour: `null`, the crossed None). */
export type PaintPairPaint = Pick<SwatchButtonProps, 'color' | 'alpha' | 'paint' | 'mark' | 'mixed'>

export type PaintPairProps = {
  fill: PaintPairPaint
  stroke: PaintPairPaint
  /** The paint in front, the one the colour controls edit. */
  active: PaintPairSide
  /** A press on the square behind brings it to the front: the kit sets `active`. */
  onActiveChange: (side: PaintPairSide) => void
  /** A press on the square in front, or a double-click on either: open its picker (see `openOn`). */
  onOpen?: (side: PaintPairSide, event: ReactMouseEvent<HTMLButtonElement>) => void
  /**
   * What opens a square's picker: `press` (the default) a click on the square in front or a
   * double-click on either; `double-click` only a double-click (a click on the one in front does
   * nothing more), as Illustrator's proxy does.
   */
  openOn?: 'press' | 'double-click'
  /** The swap button is drawn but disabled (a read-only document). */
  swapDisabled?: boolean
  /** The default button is drawn but disabled. */
  defaultDisabled?: boolean
  /** Swaps the two paints (the corner arrow at the top right). Without it there is none. */
  onSwap?: () => void
  /** Puts the default paints back (the small pair at the bottom left). Without it there is none. */
  onDefault?: () => void
  /** The buttons' names and tooltips; Tessera's strings (Fill, Stroke, …) by default. */
  labels?: { fill?: string; stroke?: string; swap?: string; default?: string }
  /** The whole pair's side, px; 40 by default. */
  size?: number
  className?: string
  /** On the pair; its parts are `${testId}-fill`, `-stroke`, `-swap`, `-default`. */
  testId?: string
}

/**
 * The fill and stroke of a vector editor's tools panel: two overlapping squares, the fill's top
 * left and the stroke's (a ring) bottom right, the active one in front (`aria-pressed`). A press on
 * the one behind brings it forward; a press on the one in front (or a double-click) opens its
 * picker. Optional swap and default buttons sit at the free corners. The kit holds the paints.
 */
export function PaintPair({ fill, stroke, active, onActiveChange, onOpen, openOn = 'press', swapDisabled, defaultDisabled, onSwap, onDefault, labels, size = 40, className, testId }: PaintPairProps) {
  const t = useStrings()
  const part = (name: string) => (testId ? `${testId}-${name}` : undefined)
  const square = Math.round(size * 0.68)
  const corner = Math.max(10, size - square - 2)
  const name = { fill: labels?.fill ?? t('paintFill'), stroke: labels?.stroke ?? t('paintStroke') }
  const swatch = (side: PaintPairSide) => {
    const paint = side === 'fill' ? fill : stroke
    const front = side === active
    return (
      <SwatchButton
        key={side}
        className={`kui-paint-pair-${side}`}
        color={paint.color}
        alpha={paint.alpha}
        paint={paint.paint}
        mark={paint.mark}
        mixed={paint.mixed}
        ring={side === 'stroke'}
        aria-label={name[side]}
        title={name[side]}
        aria-pressed={front}
        data-front={front || undefined}
        style={{ width: square, height: square, zIndex: front ? 2 : 1, ...(side === 'fill' ? { left: 0, top: 0 } : { right: 0, bottom: 0 }) }}
        onClick={(event) => {
          if (!front) onActiveChange(side)
          else if (openOn === 'press') onOpen?.(side, event)
        }}
        onDoubleClick={onOpen ? (event) => onOpen(side, event) : undefined}
        data-testid={part(side)}
      />
    )
  }
  const swapName = labels?.swap ?? t('paintSwap')
  const defaultName = labels?.default ?? t('paintDefault')
  return (
    <div className={joinClass('kui-paint-pair', className)} role="group" aria-label={`${name.fill}, ${name.stroke}`} data-active={active} style={{ width: size, height: size }} data-testid={testId}>
      {swatch('fill')}
      {swatch('stroke')}
      {onSwap ? (
        <button type="button" className="kui-paint-pair-swap" aria-label={swapName} title={swapName} style={{ width: corner, height: corner }} disabled={swapDisabled} onClick={onSwap} data-testid={part('swap')}>
          <ArrowLeftRightIcon size={Math.min(12, corner - 2)} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      ) : null}
      {onDefault ? (
        <button type="button" className="kui-paint-pair-default" aria-label={defaultName} title={defaultName} style={{ width: corner, height: corner }} disabled={defaultDisabled} onClick={onDefault} data-testid={part('default')}>
          <span aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

/** A theme colour, or a tint or shade of it, by reference (Office's `schemeClr` with `lumMod` and `lumOff`, in 1/100000). */
export type ThemeColorRef = string | { scheme: string; lumMod: number; lumOff?: number }

/** A step of the tints and shades under a theme colour: its HSL lightness times `lumMod`, plus `lumOff` (1/100000 each). */
export type ThemeShade = { key: string; lumMod: number; lumOff?: number; label: string }

/** The tints and shades office editors show under each theme colour: lighter 80, 60 and 40 %, darker 25 and 50 %. */
export const THEME_SHADES: readonly ThemeShade[] = [
  { key: 'lighter80', lumMod: 20000, lumOff: 80000, label: 'Lighter 80%' },
  { key: 'lighter60', lumMod: 40000, lumOff: 60000, label: 'Lighter 60%' },
  { key: 'lighter40', lumMod: 60000, lumOff: 40000, label: 'Lighter 40%' },
  { key: 'darker25', lumMod: 75000, label: 'Darker 25%' },
  { key: 'darker50', lumMod: 50000, label: 'Darker 50%' },
]

/**
 * `#RRGGBB` (or `#RGB`) with its HSL lightness times `lumMod` and raised by `lumOff` (both in
 * 1/100000), as a document's colour transforms compute it; in capitals. Anything else comes back
 * as given.
 */
export function shadeColor(hex: string, lumMod: number, lumOff = 0): string {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return hex
  const full = match[1].length === 3 ? [...match[1]].map((c) => c + c).join('') : match[1]
  const [r, g, b] = [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16) / 255)
  const high = Math.max(r, g, b)
  const low = Math.min(r, g, b)
  let h = 0
  let s = 0
  let l = (high + low) / 2
  if (high !== low) {
    const d = high - low
    s = l > 0.5 ? d / (2 - high - low) : d / (high + low)
    h = high === r ? (g - b) / d + (g < b ? 6 : 0) : high === g ? (b - r) / d + 2 : (r - g) / d + 4
    h /= 6
  }
  l = Math.min(1, Math.max(0, (l * lumMod) / 100000 + lumOff / 100000))
  const hue = (p: number, q: number, t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t
    return u < 1 / 6 ? p + (q - p) * 6 * u : u < 1 / 2 ? q : u < 2 / 3 ? p + (q - p) * (2 / 3 - u) * 6 : p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const rgb = s === 0 ? [l, l, l] : [hue(p, q, h + 1 / 3), hue(p, q, h), hue(p, q, h - 1 / 3)]
  return `#${rgb.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

/** A theme colour for `themeSwatches`: its name in the theme (`accent2`), the colour it is now, and its name for people. */
export type ThemeColor = { scheme: string; color: string; label?: string }

/**
 * The swatches of a theme's colours as office editors lay them out: a row of the colours, then a
 * row per tint or shade (`THEME_SHADES` by default). A colour's swatch picks its name
 * (`'accent2'`), a tint's picks `{ scheme, lumMod, lumOff }`, so what is coloured follows a
 * change of theme; each carries `data-color` (`accent2`, `accent2-lighter40`). `label` names a
 * tint's swatch (`Accent 2, Lighter 40%` by default: give your own words).
 */
export function themeSwatches(colors: readonly ThemeColor[], options: { shades?: readonly ThemeShade[]; label?: (color: ThemeColor, shade: ThemeShade) => string; testId?: (key: string) => string | undefined } = {}): ColorSwatch<ThemeColorRef>[] {
  const { shades = THEME_SHADES, label, testId } = options
  const base = colors.map((color) => ({ color: color.color, value: color.scheme as ThemeColorRef, label: color.label ?? color.scheme, data: { color: color.scheme }, testId: testId?.(color.scheme) }))
  const tints = shades.flatMap((shade) =>
    colors.map((color) => {
      const key = `${color.scheme}-${shade.key}`
      return {
        color: color.color ? shadeColor(color.color, shade.lumMod, shade.lumOff) : '',
        value: { scheme: color.scheme, lumMod: shade.lumMod, ...(shade.lumOff ? { lumOff: shade.lumOff } : {}) } as ThemeColorRef,
        label: label ? label(color, shade) : `${color.label ?? color.scheme}, ${shade.label}`,
        data: { color: key },
        testId: testId?.(key),
      }
    }),
  )
  return [...base, ...tints]
}

export type SwatchButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> & {
  /** The colour it shows (any CSS colour); `null` or `''` shows no colour (a crossed sample). */
  color: string | null
  /** Text after the sample (its hex, "Automatic"). Without it the button is the sample alone: give it an `aria-label`. */
  label?: ReactNode
  /** Its height on the control scale, or `4xs` (16px) and `5xs` (14px) below it; `xs` (28px) by default. */
  size?: IconButtonSize
  /**
   * A toggle of the colour (`aria-pressed`): while on, the sample is filled; while off, only its
   * outline is drawn in the colour (a marker colour shown or hidden in a filter).
   */
  pressed?: boolean
  /**
   * The colour's opacity, 0–1: the sample is drawn over a checkerboard (`data-alpha`). Below 1 the
   * checkerboard shows through; see `alphaSample`.
   */
  alpha?: number
  /** How a translucent colour shows: `full` (the default, all of it translucent) or `split` (opaque on the left half, translucent on the right). */
  alphaSample?: 'full' | 'split'
  /**
   * A paint that is not one colour, as a CSS image drawn over the checkerboard (`data-paint`): a
   * gradient's ramp (`linear-gradient(90deg, #f00, #00f)`), an image (`url(…)`). Wins over `color`.
   */
  paint?: string
  /** A mark in the sample (`span.kui-swatch-button-mark`): an image or pattern icon. */
  mark?: ReactNode
  /** The selection's objects have different paints: the sample shows a question mark (`data-mixed`). */
  mixed?: boolean
  /** The sample is a ring, hollow in its middle (`data-ring`): a stroke's paint beside a fill's. */
  ring?: boolean
}

/** The checkerboard under a translucent sample: quarters of its side, in the surface and a faint tint of the text. */
const CHECKER = 'repeating-conic-gradient(color-mix(in srgb, var(--kit-text) 12%, var(--kit-surface)) 0 25%, var(--kit-surface) 0 50%) 0 0 / 50% 50%'

/** The sample's background: a paint or a colour (translucent over the checkerboard). */
function sampleBackground(color: string, alpha: number | undefined, split: boolean, paint: string | undefined): string | undefined {
  if (paint) return `${paint}, ${CHECKER}`
  if (alpha === undefined || alpha >= 0.999) return alpha === undefined ? undefined : color
  const clear = `color-mix(in srgb, ${color} ${Math.round(Math.max(0, alpha) * 1000) / 10}%, transparent)`
  return split ? `linear-gradient(to right, ${color} 50%, ${clear} 50%), ${CHECKER}` : `linear-gradient(${clear}, ${clear}), ${CHECKER}`
}

/**
 * A button that is a colour sample, and opens something to change it (a `ColorPicker` in a
 * `Popover`, a colour menu): the colour well of a property panel. Its ref and props reach the
 * button, so it can be a `PopoverTrigger`'s child (`asChild`).
 */
export const SwatchButton = forwardRef<HTMLButtonElement, SwatchButtonProps>(function SwatchButton({ color, label, size = 'xs', pressed, alpha, alphaSample = 'full', paint, mark, mixed, ring, className, ...props }, ref) {
  const none = !color && !paint && !mixed
  const off = pressed === false
  const layered = !mixed ? sampleBackground(color ?? '', alpha, alphaSample === 'split', paint) : undefined
  const style = mixed ? undefined : none ? undefined : off && color ? { borderColor: color } : layered !== undefined ? { background: layered } : color ? { background: color } : undefined
  return (
    <button
      ref={ref}
      type="button"
      className={joinClass('kui-swatch-button', className)}
      data-size={size}
      data-label={label === undefined || label === null ? undefined : true}
      data-empty={none || undefined}
      aria-pressed={pressed}
      data-off={off || undefined}
      data-alpha={alpha !== undefined && alpha < 0.999 && !paint ? true : undefined}
      data-paint={paint ? true : undefined}
      data-mixed={mixed || undefined}
      data-ring={ring || undefined}
      {...props}
    >
      <span className="kui-swatch-button-sample" style={style} aria-hidden="true">
        {mixed ? <span className="kui-swatch-button-mark">?</span> : mark !== undefined && mark !== null ? <span className="kui-swatch-button-mark">{mark}</span> : null}
      </span>
      {label === undefined || label === null ? null : <span className="kui-swatch-button-label">{label}</span>}
    </button>
  )
})

export type TableSizePickerProps = {
  rows?: number
  columns?: number
  onPick: (rows: number, columns: number) => void
  /** The label over the grid and each cell's name, for a size (`0, 0` before any cell is lit). */
  label: (rows: number, columns: number) => string
  /**
   * The keyboard: the arrow keys move between cells (and keep their keys from a menu around it),
   * Enter or Space picks, and a focused cell lights the cells up to it, as the pointer does.
   */
  keys?: boolean
  /** The cells' role: `menuitem` inside a menu (assistive technology hears menu items); buttons by default. */
  cellRole?: 'menuitem'
  /** The cells' test ids are `${testId}-${row}x${column}` (and the grid's `testId`); `kui-table-${row}x${column}` by default. */
  testId?: string
  /** The size label's test id (`div.kui-table-picker-label`). */
  labelTestId?: string
  /** Class names added to the size label (a menu heading's look). */
  labelClassName?: string
  /**
   * How the lit cells are marked: `on` (the default) sets `data-on="true"` or `"false"` on every
   * cell; `lit` sets `data-lit` on the lit cells only (`[data-lit]` counts them).
   */
  cellMark?: 'on' | 'lit'
  /** A cell's size, px: 16 by default. */
  cellSize?: number
}

/**
 * Choosing a table's size by pointing at a grid of cells (Insert > Table). Each cell carries
 * `data-cell="row x column"` (`3x4`).
 */
export function TableSizePicker({ rows = 8, columns = 10, onPick, label, keys, cellRole, testId, labelTestId, labelClassName, cellMark = 'on', cellSize }: TableSizePickerProps) {
  const [hover, setHover] = useState<[number, number]>([0, 0])
  const grid = useRef<HTMLDivElement>(null)
  const focusCell = (row: number, column: number) => {
    grid.current?.querySelector<HTMLElement>(`[data-cell="${row}x${column}"]`)?.focus()
  }
  return (
    <div className="kui-table-picker" onPointerLeave={() => setHover([0, 0])} data-testid={testId}>
      <div className={joinClass('kui-table-picker-label', labelClassName)} data-testid={labelTestId}>
        {hover[0] ? label(hover[0], hover[1]) : label(0, 0)}
      </div>
      <div
        ref={grid}
        className="kui-table-picker-grid"
        style={{ gridTemplateColumns: `repeat(${columns}, ${cellSize ?? 16}px)` }}
        onKeyDown={
          keys
            ? (event) => {
                const cell = (event.target as HTMLElement).dataset.cell
                if (!cell) return
                const [row, column] = cell.split('x').map(Number)
                const to =
                  event.key === 'ArrowRight' ? [row, Math.min(columns, column + 1)] : event.key === 'ArrowLeft' ? [row, Math.max(1, column - 1)] : event.key === 'ArrowDown' ? [Math.min(rows, row + 1), column] : event.key === 'ArrowUp' ? [Math.max(1, row - 1), column] : null
                if (!to) return
                event.preventDefault()
                event.stopPropagation()
                focusCell(to[0], to[1])
              }
            : undefined
        }
        onBlur={
          keys
            ? (event) => {
                if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setHover([0, 0])
              }
            : undefined
        }
      >
        {Array.from({ length: rows * columns }, (_, index) => {
          const row = Math.floor(index / columns) + 1
          const column = (index % columns) + 1
          return (
            <button
              key={index}
              type="button"
              role={cellRole}
              aria-label={label(row, column)}
              className="kui-table-picker-cell"
              style={cellSize !== undefined ? { width: cellSize, height: cellSize } : undefined}
              data-on={cellMark === 'on' ? row <= hover[0] && column <= hover[1] : undefined}
              data-lit={cellMark === 'lit' && row <= hover[0] && column <= hover[1] ? true : undefined}
              data-cell={`${row}x${column}`}
              onPointerEnter={() => setHover([row, column])}
              onFocus={keys ? () => setHover([row, column]) : undefined}
              onClick={() => onPick(row, column)}
              data-testid={testId ? `${testId}-${row}x${column}` : `kui-table-${row}x${column}`}
            />
          )
        })}
      </div>
    </div>
  )
}

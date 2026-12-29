/** @jsxRuntime automatic */
/**
 * One stack of floating layers for the whole page: Tessera's menus, popovers, flyouts, drop panels,
 * dialogs and sheets register with it while they are open, and so may a kit's own floating window
 * (`useLayer`). The stack decides who hears Escape and an outside press:
 *
 * - Escape goes to the topmost layer that takes it, and to it alone (a drag that takes Escape for
 *   itself on the window still hears it first). With the focus inside that
 *   layer, its own controls hear the key first (a field that puts its text back and prevents the
 *   default keeps it); with the focus elsewhere (the editor's canvas, a layer below) the topmost
 *   layer takes it before anything else does.
 * - A press closes every layer it is outside of, counting the layers above a layer as inside it (a
 *   menu opened from a popover does not close the popover when it is pressed), and a layer's own
 *   `inside` elements (the button that opened it).
 *
 * Radix-based layers (`Popover`, `Modal`) register too: they leave Escape and a press to a layer
 * above them. `LayerPortal` draws a layer at the end of the page, above the editor's own windows,
 * outside any transformed or clipped container, and counted inside a modal's focus trap.
 * `placeLayer` places a layer beside an anchor.
 */
import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { FocusScope } from 'radix-ui/internal'
import { composing } from './colorGesture'

/** Where Escape may come from to close a layer: anywhere (the default), or only from inside it or nowhere. */
export type LayerEscape = 'anywhere' | 'inside'

export type LayerOptions = {
  /**
   * Escape, when this is the topmost layer that takes it. Absent: the layer does not take Escape
   * (the one under it does).
   */
  onEscape?: (event: KeyboardEvent) => void
  /**
   * `anywhere` (default): the topmost layer takes Escape wherever the focus is (an editor's canvas
   * keeps the keyboard while its window is open). `inside`: only while the focus is in the layer or
   * on nothing (a modeless dialog that leaves the panels their Escape).
   */
  escapeFrom?: LayerEscape
  /** A press outside the layer, its `inside` elements and every layer above it. */
  onPressOutside?: (event: PointerEvent) => void
  /** More elements that count as the layer's own for presses and Escape: the button that opened it, its anchor. */
  inside?: () => readonly (Element | null | undefined)[]
  /**
   * More elements that count as the layer's own for presses only (the button that opened it): a
   * press on one is not outside, but an Escape pressed on one closes the layer at once, before the
   * page's keys hear it (the focus is not in the layer).
   */
  pressInside?: () => readonly (Element | null | undefined)[]
  /**
   * With the focus inside the layer, an Escape its controls prevented (a field putting its text
   * back) does not close it. True by default.
   */
  respectPrevented?: boolean
}

/** A layer the stack knows: its element, its options, and whether Radix runs its keys and presses. */
type Entry = { id: number; element: () => Element | null; options: () => LayerOptions; radix: boolean }

const stack: Entry[] = []
let nextId = 1
/** Escapes the topmost layer's own controls hear first (the focus is inside it), to close it as they bubble out. */
const waiting = new WeakMap<KeyboardEvent, number>()
/** Escapes a Radix layer under another prevented so Radix would not close it: they still close the layer above. */
const preventedForStack = new WeakSet<Event>()
let listening = false

function containsTarget(entry: Entry, target: EventTarget | null, withInside: boolean, withPressInside = false): boolean {
  if (!(target instanceof Node)) return false
  if (entry.element()?.contains(target)) return true
  if (!withInside) return false
  const options = entry.options()
  return [...(options.inside?.() ?? []), ...(withPressInside ? (options.pressInside?.() ?? []) : [])].some((element) => element?.contains(target))
}

/** The topmost layer that takes Escape (Radix layers always do). */
function escapeTop(): Entry | undefined {
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    const entry = stack[index]
    if (entry.radix || entry.options().onEscape) return entry
  }
  return undefined
}

const nowhere = (target: EventTarget | null) => target === null || target === document.body || target === document.documentElement || (target instanceof Node && !target.isConnected)

/** Where a key comes from: its target, or the focused element for a key sent to the window. */
const sourceOf = (event: KeyboardEvent): EventTarget | null => (event.target instanceof Node ? event.target : document.activeElement)

function onKeyCapture(event: KeyboardEvent) {
  if (event.key !== 'Escape' || composing(event) || (event.defaultPrevented && !preventedForStack.has(event))) return
  const top = escapeTop()
  if (!top) return
  const from = sourceOf(event)
  if (containsTarget(top, from, true)) {
    // Its own controls first; it closes as the key bubbles out of them (`onKeyBubble`).
    waiting.set(event, top.id)
    return
  }
  // A Radix layer hears the key next, on the document, and closes itself.
  if (top.radix) return
  const options = top.options()
  if (options.escapeFrom === 'inside' && !nowhere(from)) return
  options.onEscape?.(event)
  event.preventDefault()
  event.stopPropagation()
}

function onKeyBubble(event: KeyboardEvent) {
  // A key sent to the window itself (a script's) never passed the document: heard here as it would have been there.
  if (!(event.target instanceof Node) && !waiting.has(event)) {
    // No control hears it on its way: a layer holding the focus closes at once.
    onKeyCapture(event)
    if (!waiting.has(event)) return
  }
  const id = waiting.get(event)
  if (id === undefined) return
  waiting.delete(event)
  const top = escapeTop()
  if (!top || top.id !== id || top.radix) return
  const options = top.options()
  if (event.defaultPrevented && !preventedForStack.has(event) && options.respectPrevented !== false) return
  options.onEscape?.(event)
  event.preventDefault()
}

function onPointerCapture(event: PointerEvent) {
  const layers = [...stack]
  for (let index = layers.length - 1; index >= 0; index -= 1) {
    const options = layers[index].options()
    if (!options.onPressOutside) continue
    if (containsTarget(layers[index], event.target, true, true)) continue
    if (layers.slice(index + 1).some((above) => containsTarget(above, event.target, false))) continue
    options.onPressOutside(event)
  }
}

function listen() {
  if (listening || typeof window === 'undefined') return
  listening = true
  // On the document, so a control's own Escape on the window (a drag that ends) is heard first,
  // and the topmost layer's before the rest of the page's.
  document.addEventListener('keydown', onKeyCapture, true)
  window.addEventListener('keydown', onKeyBubble)
  window.addEventListener('pointerdown', onPointerCapture, true)
}

/** What `useLayer` answers about the layer it registered. */
export type LayerHandle = {
  /** Whether the layer is open and the topmost of the stack (counting layers that take neither Escape nor presses). */
  isTop: () => boolean
  /**
   * Whether the layer is open and the topmost of those that take Escape (`escape`: an `onEscape`,
   * or a Radix layer) or presses outside (`press`: an `onPressOutside`).
   */
  isTopFor: (what: 'escape' | 'press') => boolean
  /** Whether `target` is inside a layer registered above this one. */
  aboveContains: (target: EventTarget | null) => boolean
  /**
   * For the layer element's `onKeyDown`: an Escape from inside it that its controls did not take
   * (`preventDefault`) closes it (`onEscape`) when it is the topmost layer that takes Escape, and
   * goes no further, so an ancestor in the component tree (the editor's frame, whose tools take
   * Escape) does not hear it first. Without it, an ancestor that prevents Escape keeps the layer
   * open while the focus is inside it.
   */
  onKeyDown: (event: ReactKeyboardEvent<Element> | KeyboardEvent) => void
}

function topFor(what: 'escape' | 'press'): Entry | undefined {
  if (what === 'escape') return escapeTop()
  for (let index = stack.length - 1; index >= 0; index -= 1) if (stack[index].options().onPressOutside) return stack[index]
  return undefined
}

function handleFor(id: { current: number | null }, options: () => LayerOptions): LayerHandle {
  return {
    isTop: () => id.current !== null && stack[stack.length - 1]?.id === id.current,
    isTopFor: (what) => id.current !== null && topFor(what)?.id === id.current,
    aboveContains: (target) => {
      const at = stack.findIndex((entry) => entry.id === id.current)
      return at >= 0 && stack.slice(at + 1).some((entry) => containsTarget(entry, target, false))
    },
    onKeyDown: (event) => {
      const native = 'nativeEvent' in event ? event.nativeEvent : event
      if (event.key !== 'Escape' || event.defaultPrevented || composing(native)) return
      const onEscape = options().onEscape
      if (!onEscape || id.current === null || escapeTop()?.id !== id.current) return
      event.preventDefault()
      event.stopPropagation()
      onEscape(native)
    },
  }
}

function useRegistered(open: boolean, ref: RefObject<Element | null>, options: LayerOptions, radix: boolean): LayerHandle {
  const latest = useRef(options)
  latest.current = options
  const id = useRef<number | null>(null)
  const [handle] = useState(() => handleFor(id, () => latest.current))
  useLayoutEffect(() => {
    if (!open) return undefined
    listen()
    const entry: Entry = { id: nextId++, element: () => ref.current, options: () => latest.current, radix }
    id.current = entry.id
    stack.push(entry)
    return () => {
      const at = stack.indexOf(entry)
      if (at >= 0) stack.splice(at, 1)
      if (id.current === entry.id) id.current = null
    }
  }, [open, ref, radix])
  return handle
}

/**
 * Registers a floating layer (a kit's own window, palette or popup) with Tessera's layer stack
 * while `open`: Escape and outside presses then go to the topmost of Tessera's menus, popovers,
 * dialogs and the kit's own layers, in the order they opened. `ref` is the layer's element. Give
 * that element the handle's `onKeyDown`, so an Escape pressed inside it closes it before the
 * editor's frame around it (in the component tree) takes the key.
 *
 * ```tsx
 * const box = useRef<HTMLDivElement>(null)
 * const layer = useLayer(open, box, { onEscape: close, onPressOutside: close, inside: () => [button.current] })
 * return <div ref={box} onKeyDown={layer.onKeyDown}>…</div>
 * ```
 */
export function useLayer(open: boolean, ref: RefObject<Element | null>, options: LayerOptions = {}): LayerHandle {
  return useRegistered(open, ref, options, false)
}

/** A Radix layer (Popover, Modal): Radix runs its own Escape and presses; the stack only orders them. */
export function useRadixLayer(open: boolean, ref: RefObject<Element | null>): LayerHandle {
  return useRegistered(open, ref, {}, true)
}

/**
 * For a Radix layer's `onEscapeKeyDown`: when a layer above it is open, Radix must not close it;
 * the layer above closes instead. An input method's own Escape (it closes its candidates) closes none.
 */
export function keepEscapeForAbove(event: KeyboardEvent, layer: LayerHandle) {
  if (composing(event)) return event.preventDefault()
  if (layer.isTop()) return
  event.preventDefault()
  preventedForStack.add(event)
}

/** Layers drawn by `LayerPortal` now, in the order they opened (each draws above the one before). */
let portals = 0

/**
 * Draws a floating layer at the end of the page (or into `container`), so a menu or dialog opened
 * inside a transformed, clipped or styled container is placed in the window and does not take that
 * container's CSS. Its box (`kui-layer`) covers the window without taking presses and stacks above
 * the editor's windows (`--kui-z-layer`, 1000 by default) and above the layers opened before it.
 * Inside a modal it counts as part of the modal's focus trap.
 */
export function LayerPortal({ children, container }: { children: ReactNode; container?: Element | null }) {
  const [depth, setDepth] = useState(0)
  useLayoutEffect(() => {
    portals += 1
    setDepth(portals)
    return () => {
      portals -= 1
    }
  }, [])
  if (typeof document === 'undefined') return null
  return createPortal(
    <FocusScope.Root asChild onMountAutoFocus={(event) => event.preventDefault()} onUnmountAutoFocus={(event) => event.preventDefault()}>
      {/* No tabindex (the scope's own -1 would make the layer the element a press focuses in WebKit,
          which focuses no button it presses: the keyboard would be left on the layer). */}
      <div className="kui-layer" tabIndex={undefined} style={{ '--kui-layer-depth': depth } as CSSProperties}>
        {children}
      </div>
    </FocusScope.Root>,
    container ?? document.body,
  )
}

/** How many layers `LayerPortal` draws now: a layer opened above them (a Radix popover from a menu) stacks over them. */
export function openLayerPortals(): number {
  return portals
}

/** Whether the menus opened inside draw through `LayerPortal` when they do not say (`PortalLayers`). */
const PortalDefaultContext = createContext<boolean | Element>(false)

/**
 * Inside it, Tessera's menus and anchored panels that are given no `portal` draw through
 * `LayerPortal` (or into the element given): for a container that is transformed or clips, where a
 * menu placed in the window's coordinates would land elsewhere. A `Modal`'s content is one.
 * `portal={false}` on a menu still keeps it in place.
 */
export function PortalLayers({ portal = true, children }: { portal?: boolean | Element; children: ReactNode }) {
  return <PortalDefaultContext.Provider value={portal}>{children}</PortalDefaultContext.Provider>
}

/** The `portal` a menu takes when it is given none: `PortalLayers`' around it, else none. */
export function usePortalDefault(): boolean | Element {
  return useContext(PortalDefaultContext)
}

/** A rectangle in the window: an element's bounding box, or a point (`left === right`). */
export type AnchorRect = { left: number; top: number; right: number; bottom: number }

/** What a layer opens beside: an element, a ref to one, or a rectangle (a point, for a right-click). */
export type LayerAnchor = Element | RefObject<Element | null> | AnchorRect | null | undefined

/** Which side of its anchor a layer opens on: `below`, `above`, `start` (left) or `end` (right). */
export type LayerSide = 'below' | 'above' | 'start' | 'end'

/** How a layer lines up with its anchor along that side: their starts, centres or ends. */
export type LayerAlign = 'start' | 'center' | 'end'

export type LayerPlacement = {
  side?: LayerSide
  align?: LayerAlign
  /** The gap between the anchor and the layer, px (4 by default). */
  offset?: number
  /**
   * When the layer does not fit on its side and the other side has more room, it opens there; when
   * it does not fit at its alignment, it tries the other end before it is pushed inside the window.
   * True by default.
   */
  flip?: boolean
  /** How far it stays inside the window's edges, px (8 by default). */
  margin?: number
  /**
   * Follows its anchor every frame while open, not only when the window resizes or scrolls: an
   * anchor that moves on its own (a caret marker as the text is typed, an object on a canvas).
   * Read by `AnchoredPanel`, `SuggestionList` and `useAnchoredPlacement`. Off by default.
   */
  follow?: boolean
}

/** The rectangle of an anchor now; null when there is none. */
export function anchorRectOf(anchor: LayerAnchor): AnchorRect | null {
  if (!anchor) return null
  const element = anchor instanceof Element ? anchor : 'current' in anchor ? anchor.current : null
  if (element) {
    const box = element.getBoundingClientRect()
    return { left: box.left, top: box.top, right: box.right, bottom: box.bottom }
  }
  return 'left' in anchor ? anchor : null
}

/** The anchor element, when the anchor is one (a press on it is the anchor's, not an outside press). */
export function anchorElementOf(anchor: LayerAnchor): Element | null {
  if (!anchor) return null
  if (anchor instanceof Element) return anchor
  return 'current' in anchor ? anchor.current : null
}

/**
 * Where a layer of `size` goes beside `anchor`: its top left, the side it ended on, and the height it
 * has room for there (give it as `max-height`, so a long menu scrolls). Kept `margin` inside a
 * window of `viewport` (the browser window by default).
 */
export function placeLayer(anchor: AnchorRect, size: { width: number; height: number }, placement: LayerPlacement = {}, viewport?: { width: number; height: number }): { left: number; top: number; side: LayerSide; maxHeight: number } {
  const { offset = 4, flip = true, margin = 8 } = placement
  let side = placement.side ?? 'below'
  let align = placement.align ?? 'start'
  const vw = viewport?.width ?? window.innerWidth
  const vh = viewport?.height ?? window.innerHeight
  const { width, height } = size
  const clampTo = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))
  if (side === 'below' || side === 'above') {
    const room = (which: LayerSide) => (which === 'below' ? vh - margin - (anchor.bottom + offset) : anchor.top - offset - margin)
    const other = side === 'below' ? 'above' : 'below'
    if (flip && height > room(side) && room(other) > room(side)) side = other
    const maxHeight = Math.max(0, room(side))
    const shown = Math.min(height, maxHeight)
    const top = side === 'below' ? anchor.bottom + offset : anchor.top - offset - shown
    const leftAt = (which: LayerAlign) => (which === 'start' ? anchor.left : which === 'end' ? anchor.right - width : (anchor.left + anchor.right) / 2 - width / 2)
    if (flip && align === 'start' && leftAt('start') + width > vw - margin && leftAt('end') >= margin) align = 'end'
    else if (flip && align === 'end' && leftAt('end') < margin && leftAt('start') + width <= vw - margin) align = 'start'
    const left = clampTo(leftAt(align), margin, Math.max(margin, vw - margin - width))
    return { left: Math.round(left), top: Math.round(clampTo(top, margin, Math.max(margin, vh - margin - shown))), side, maxHeight: Math.floor(maxHeight) }
  }
  const room = (which: LayerSide) => (which === 'end' ? vw - margin - (anchor.right + offset) : anchor.left - offset - margin)
  const other = side === 'end' ? 'start' : 'end'
  if (flip && width > room(side) && room(other) > room(side)) side = other
  const left = side === 'end' ? anchor.right + offset : anchor.left - offset - width
  const maxHeight = Math.max(0, vh - 2 * margin)
  const shown = Math.min(height, maxHeight)
  const topAt = (which: LayerAlign) => (which === 'start' ? anchor.top : which === 'end' ? anchor.bottom - shown : (anchor.top + anchor.bottom) / 2 - shown / 2)
  const top = clampTo(topAt(align), margin, Math.max(margin, vh - margin - shown))
  return { left: Math.round(clampTo(left, margin, Math.max(margin, vw - margin - width))), top: Math.round(top), side, maxHeight: Math.floor(maxHeight) }
}

/** For tests: the stack's layers, bottom first. */
export function layerCount(): number {
  return stack.length
}

export type AnchoredPanelProps = {
  /** Shown while true. */
  open: boolean
  /** What it opens beside: an element, a ref to one, or a rectangle (a point on the canvas). */
  anchor: LayerAnchor
  /** Escape, or a press outside it, its anchor element and the layers above it. */
  onClose: () => void
  /** A press outside closes it (default true); Escape always does. */
  closeOnPressOutside?: boolean
  /** It takes the focus as it opens (its first control) and gives it back as it closes; by default the keyboard stays where it is. */
  takeFocus?: boolean
  /**
   * What takes the focus as it opens, once it is placed and shown (an element under
   * `visibility: hidden` cannot take it, so `autoFocus` inside does nothing): a ref, or a selector
   * inside the panel (`input[type=search]`). It then gives the focus back as it closes, as with
   * `takeFocus`.
   */
  initialFocus?: RefObject<HTMLElement | null> | string
  /** No key pressed in the panel reaches the page around it (the editor's shortcuts), not only Escape. */
  ownKeys?: boolean
  /**
   * Escape pressed while the keyboard is inside the panel (a field in it) closes it and gives the
   * keyboard to its anchor element (the button that opened it), when nothing else took it. Off by
   * default: the focus goes with the panel (to the page), unless `takeFocus` gives it back.
   */
  escapeToAnchor?: boolean
  /** Draws it at the end of the page (default true), or into the element given; `false`: where it is rendered. */
  portal?: boolean | Element
  /** Its width, px or any CSS width. */
  width?: number | string
  role?: string
  /** Its accessible name. */
  label?: string
  className?: string
  style?: CSSProperties
  testId?: string
  /** The panel's element. */
  panelRef?: RefObject<HTMLDivElement | null>
  children: ReactNode
} & LayerPlacement

/**
 * Where a floating element opened beside `anchor` goes while `open`: `placeLayer`'s answer for the
 * element's size now, again whenever the element's size changes, the window is resized or anything
 * scrolls; `null` until it is placed (draw it under `visibility: hidden` until then).
 */
export function useAnchoredPlacement(open: boolean, anchor: LayerAnchor, element: RefObject<HTMLElement | null>, placement: LayerPlacement = {}): { left: number; top: number; maxHeight: number; side: LayerSide } | null {
  const follow = Boolean(placement.follow)
  const [at, setAt] = useState<{ left: number; top: number; maxHeight: number; side: LayerSide } | null>(null)
  const latest = useRef({ anchor, placement })
  latest.current = { anchor, placement }
  useLayoutEffect(() => {
    if (!open) {
      setAt(null)
      return undefined
    }
    const place = () => {
      const now = latest.current
      const rect = anchorRectOf(now.anchor)
      const box = element.current
      if (!rect || !box) return
      const { side, align, offset, flip, margin } = now.placement
      const placed = placeLayer(rect, { width: box.offsetWidth, height: Math.max(box.offsetHeight, box.scrollHeight) }, { side, align, offset, flip, margin })
      setAt((shown) => (shown && shown.left === placed.left && shown.top === placed.top && shown.maxHeight === placed.maxHeight && shown.side === placed.side ? shown : placed))
    }
    place()
    const observer = typeof ResizeObserver !== 'undefined' && element.current ? new ResizeObserver(place) : null
    if (element.current) observer?.observe(element.current)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    // `follow`: each frame, when the anchor's rectangle moved.
    let frame = 0
    let last = ''
    const watch = () => {
      const rect = anchorRectOf(latest.current.anchor)
      const now = rect ? `${rect.left},${rect.top},${rect.right},${rect.bottom}` : ''
      if (now !== last) {
        last = now
        place()
      }
      frame = requestAnimationFrame(watch)
    }
    if (follow && typeof requestAnimationFrame !== 'undefined') frame = requestAnimationFrame(watch)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [open, anchor, element, follow])
  return at
}

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

/**
 * A panel opened beside an element or a point, that is not a menu: a font picker, type settings,
 * an export's options, a comment thread. Placed by `placeLayer` (flipping, kept in the window,
 * following its anchor), drawn at the end of the page (`LayerPortal`), and on the layer stack:
 * Escape and a press outside close the topmost layer first; a press on its anchor element is the
 * anchor's (its click toggles the panel). By default it leaves the keyboard where it is.
 */
export function AnchoredPanel({ open, anchor, onClose, closeOnPressOutside = true, takeFocus: focusFirst, initialFocus, ownKeys, escapeToAnchor = false, portal = true, width, role = 'dialog', label, className, style, testId, panelRef, children, side, align, offset, flip, margin, follow }: AnchoredPanelProps) {
  const takeFocus = focusFirst || initialFocus !== undefined
  const own = useRef<HTMLDivElement | null>(null)
  const panel = panelRef ?? own
  const latest = useRef({ anchor, onClose, escapeToAnchor })
  latest.current = { anchor, onClose, escapeToAnchor }
  // `escapeToAnchor`: the anchor to give the keyboard to as the panel goes, after an Escape inside it.
  const escapeBack = useRef<HTMLElement | null>(null)
  const layer = useLayer(open, panel, {
    onEscape: () => {
      const element = anchorElementOf(latest.current.anchor)
      const inside = panel.current?.contains(document.activeElement) ?? false
      escapeBack.current = latest.current.escapeToAnchor && inside && element instanceof HTMLElement ? element : null
      latest.current.onClose()
    },
    onPressOutside: closeOnPressOutside ? () => latest.current.onClose() : undefined,
    // A press on the anchor is the anchor's (its click toggles the panel); Escape on it closes the panel.
    pressInside: () => [anchorElementOf(latest.current.anchor)],
  })
  useLayoutEffect(() => {
    if (!open) return undefined
    const element = panel.current
    return () => {
      const target = escapeBack.current
      escapeBack.current = null
      const now = document.activeElement
      if (target?.isConnected && (!now || now === document.body || !now.isConnected || (element?.contains(now) ?? false))) target.focus({ preventScroll: true })
    }
  }, [open])
  const at = useAnchoredPlacement(open, anchor, panel, { side, align, offset, flip, margin, follow })
  // With `takeFocus`: its first control as it shows, back to what had the focus as it closes.
  const placed = at !== null
  useLayoutEffect(() => {
    if (!open || !takeFocus) return undefined
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => {
      const now = document.activeElement
      if (back?.isConnected && (!now || now === document.body || !now.isConnected)) back.focus({ preventScroll: true })
    }
  }, [open, takeFocus])
  useLayoutEffect(() => {
    const element = panel.current
    if (!open || !takeFocus || !placed || !element || element.contains(document.activeElement)) return
    const chosen = typeof initialFocus === 'string' ? element.querySelector<HTMLElement>(initialFocus) : (initialFocus?.current ?? null)
    ;(chosen ?? element.querySelector<HTMLElement>(FOCUSABLE) ?? element).focus({ preventScroll: true })
  }, [open, takeFocus, placed, panel])
  if (!open) return null
  const box = (
    <div
      ref={panel}
      className={className ? `kui-anchored-panel ${className}` : 'kui-anchored-panel'}
      role={role}
      aria-label={label}
      tabIndex={-1}
      data-testid={testId}
      style={{ ...style, width, ...(at ? { left: at.left, top: at.top, maxHeight: at.maxHeight } : { left: 0, top: 0, visibility: 'hidden' }) }}
      // Escape pressed in it closes it here, before the editor's frame (its parent in the component tree) takes the key.
      onKeyDown={(event) => {
        layer.onKeyDown(event)
        if (ownKeys) event.stopPropagation()
      }}
    >
      {children}
    </div>
  )
  return portal ? <LayerPortal container={portal instanceof Element ? portal : undefined}>{box}</LayerPortal> : box
}

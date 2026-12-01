/**
 * Behavior hooks for hosts' own overlays: focus kept inside a dialog, a layer that closes on an
 * outside press or Escape, and a media query.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/** Tabbable descendants in document order, skipping anything not rendered or hidden from assistive technology. */
function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) =>
      element.getAttribute('aria-hidden') !== 'true' &&
      !element.closest('[aria-hidden="true"]') &&
      (typeof element.checkVisibility !== 'function' || element.checkVisibility()),
  )
}

/** What a press can give the keyboard to: the control around the pressed element. */
const PRESSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]'

/**
 * The control the last input pressed, when that press was left to take the focus (its mousedown
 * not prevented: a toolbar button that keeps the canvas's keyboard is not noted), and no key came
 * after it. In Chromium that control has the focus already; in WebKit a pressed button takes none,
 * so a dialog it opens would go back to whatever had the keyboard before the press.
 */
let lastPress: HTMLElement | null = null
let watching = false
export function watchPresses() {
  if (watching || typeof window === 'undefined') return
  watching = true
  // Bubbling on the window: after the page's own handlers, so their preventDefault is known.
  window.addEventListener('mousedown', (event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(PRESSABLE) : null
    lastPress = event.button === 0 && !event.defaultPrevented && target instanceof HTMLElement ? target : null
  })
  window.addEventListener('keydown', () => {
    lastPress = null
  }, true)
}

// Listening from the start: the press that opens a dialog comes before the dialog mounts.
watchPresses()

/** The control the last press focused or would have (see `lastPress`), when it is not `focused` (nor holds it). */
export function pressedControl(focused: Element | null): HTMLElement | null {
  return lastPress?.isConnected && lastPress !== focused && !lastPress.contains(focused) ? lastPress : null
}

/**
 * Focus management for a dialog that mounts while open. On mount, focus moves to the descendant
 * marked `data-dialog-initial-focus` (a search field, say, rather than a close button that would
 * otherwise be first in tab order), or else the first tabbable descendant, or the container itself
 * (which must have `tabIndex={-1}`); Tab and Shift+Tab move through the dialog's own tabbable
 * elements and wrap inside; on unmount focus returns to the element that had it before. Every Tab
 * is handled here rather than by the browser: WebKit (WKWebView, like Safari) tabs only between
 * text fields by default, skipping buttons, and would leave the dialog.
 */
export function useDialogFocus<T extends HTMLElement>(options: { trap?: boolean; /** False: nothing at all (read as it mounts). */ enabled?: boolean; /** A selector for the element to focus first, in place of `[data-dialog-initial-focus]`. */ initial?: string; /** Gives the keyboard back to the control pressed to open it (WebKit gives a pressed button no focus), else to what had it. */ backToPressed?: boolean; /** As it closes: `false` leaves the keyboard where it is; a function is called in place of giving it back (the kit puts it in its document). Read as it closes. */ returnFocus?: boolean | (() => void) } = {}) {
  const ref = useRef<T | null>(null)
  const trap = options.trap ?? true
  const enabled = options.enabled ?? true
  const initialSelector = options.initial ?? '[data-dialog-initial-focus]'
  const backToPressed = options.backToPressed ?? false
  const returnFocus = useRef(options.returnFocus)
  returnFocus.current = options.returnFocus
  useEffect(() => {
    if (backToPressed) watchPresses()
  }, [backToPressed])

  useEffect(() => {
    const container = ref.current
    if (!container || !enabled) return
    const had = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const pressed = backToPressed ? pressedControl(had && had !== document.body ? had : null) : null
    if (!container.contains(document.activeElement)) {
      const candidates = focusableElements(container)
      const preferred = container.querySelector<HTMLElement>(initialSelector)
      const initial = (preferred && candidates.includes(preferred) ? preferred : candidates[0]) ?? container
      initial.focus()
    }

    function onKeyDown(event: KeyboardEvent) {
      // An editor inside the dialog may use Tab itself (indenting); it then prevents the default.
      // Without `trap` (a panel beside the page) Tab goes on out of it.
      if (!trap || event.key !== 'Tab' || event.defaultPrevented) return
      const elements = focusableElements(container!)
      if (elements.length === 0) {
        event.preventDefault()
        container!.focus()
        return
      }
      event.preventDefault()
      const active = document.activeElement
      const index = elements.indexOf(active as HTMLElement)
      let next: number
      if (index !== -1) {
        next = (index + (event.shiftKey ? -1 : 1) + elements.length) % elements.length
      } else if (active instanceof Node && container!.contains(active)) {
        // Focus on something inside the dialog that is not in the list (an editable region): the
        // neighbour in document order.
        const after = elements.findIndex((element) => active.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
        next = event.shiftKey ? (after === -1 ? elements.length : after) - 1 : after === -1 ? 0 : after
        if (next < 0) next = elements.length - 1
      } else {
        next = event.shiftKey ? elements.length - 1 : 0
      }
      elements[next]!.focus()
    }

    container.addEventListener('keydown', onKeyDown)
    return () => {
      container.removeEventListener('keydown', onKeyDown)
      const back = returnFocus.current
      if (back === false) return
      if (typeof back === 'function') {
        back()
        return
      }
      const previous = pressed?.isConnected ? pressed : had
      if (previous && previous.isConnected) previous.focus()
    }
  }, [])

  return ref
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Calls `handler` on a press (`mousedown` by default) outside the element `ref` holds. */
export function useOnClickOutside<T extends HTMLElement = HTMLElement>(ref: RefObject<T | null>, handler?: (event: MouseEvent) => void, mouseEvent: 'mousedown' | 'mouseup' = 'mousedown') {
  const saved = useRef(handler)
  useIsomorphicLayoutEffect(() => {
    saved.current = handler
  }, [handler])
  useEffect(() => {
    if (!handler) return
    const listener = (event: MouseEvent) => {
      const element = ref.current
      if (!element || element.contains(event.target as Node)) return
      saved.current?.(event)
    }
    window.addEventListener(mouseEvent, listener)
    return () => window.removeEventListener(mouseEvent, listener)
  }, [handler, mouseEvent, ref])
}

/** While `open`, calls `onDismiss` on a press outside the element `ref` holds or on Escape. */
export function useDismissableLayer<T extends HTMLElement = HTMLElement>(ref: RefObject<T | null>, open: boolean, onDismiss: () => void, mouseEvent: 'mousedown' | 'mouseup' = 'mousedown') {
  useOnClickOutside(ref, open ? () => onDismiss() : undefined, mouseEvent)
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onDismiss, open])
}

/** Whether the viewport matches `query` (`(min-width: 768px)`), following changes. */
export function useMediaQuery(query: string): boolean {
  const matches = () => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false)
  const [value, setValue] = useState(matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const update = () => setValue(list.matches)
    update()
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])
  return value
}

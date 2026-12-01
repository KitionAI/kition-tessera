/** @jsxRuntime automatic */
/**
 * Navigation for product screens: tabs over the sections of one page, and the sidebar menu of an
 * app's pages. Styled through the theme tokens (styles.css, "Navigation").
 */
import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type AnchorHTMLAttributes, type CSSProperties, type KeyboardEvent, type Key, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode } from 'react'
import { XIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { RenameField } from './PanelParts'
import type { IconComponent } from './icon'
import { ICON_STROKE } from './ui'

function join(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ')
}

/* Tabs */

export type TabItem = {
  key: string
  label: ReactNode
  /** The tab's panel. Leave it out when the kit draws the panel itself (`panelId`). */
  children?: ReactNode
  disabled?: boolean
  /** The tab button's test id. */
  testId?: string
  /** The tab's tooltip (a disabled mode's reason). */
  title?: string
  /** `data-kit-ui-id` on the tab button. */
  uiId?: string
  /** `data-*` attributes on the tab button, named without the prefix: `{ mode: 'edit' }` is `data-mode="edit"`. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
  /** With the Tabs' `onClose`: whether this tab has a close button and closes on a middle click (true by default). */
  closable?: boolean
  /** The close button's test id; `${testId}-close` by default. */
  closeTestId?: string
  /** `data-kit-ui-id` on the close button. */
  closeUiId?: string
  /** The tab as text, for its close button's name ("Close Sequence 01") when `label` is not a string. */
  text?: string
  /**
   * Kit content inside the tab, after its label (`span.kui-tabs-action`): a view's menu button, a
   * sheet's menu arrow on the open tab (give it only to that item). A press in it neither opens nor
   * drags the tab. The tab is then drawn as one box around its button and this.
   */
  action?: ReactNode
  /**
   * Inline style on the tab's outer element, `span.kui-tabs-item` (a colour stripe through a CSS
   * variable: `{ '--sheet-tab-color': color }`). A tab given `style`, `className` or `action` is
   * always wrapped in that element.
   */
  style?: CSSProperties
  /** Class names on the tab's outer element, `span.kui-tabs-item` (see `style`). */
  className?: string
}

export type TabsProps = {
  items: readonly TabItem[]
  /**
   * The open tab, when the screen holds it (with `onChange`); otherwise `defaultActiveKey` or the
   * first. `null`: no tab is open (a rail whose panel is closed); the first tab takes the Tab key.
   */
  activeKey?: string | null
  defaultActiveKey?: string
  /**
   * A tab opens; `how` says whether by the pointer (a click, a press with `selectOn="press"`) or the
   * keyboard (the arrows, Home, End, Enter, Space), for a kit that sends the keys on after a click
   * but leaves them on the tab after Enter.
   */
  onChange?: (key: string, how: TabChangeHow) => void
  /**
   * A click (or Enter, Space) on the tab that is already open: a rail's tab closes its panel
   * (the kit then gives `activeKey={null}`). `onChange` is not called for it.
   */
  onReselect?: (key: string, how: TabChangeHow) => void
  /**
   * `vertical`: the tabs stand in a column (a left rail), `aria-orientation="vertical"`, Up and
   * Down move between them (Left and Right too), and a drag moves them up and down. `horizontal` by default.
   */
  orientation?: 'horizontal' | 'vertical'
  /**
   * With `onReorder`: the kit's items reorder while the tab is dragged, as it passes the others
   * (`onReorder` on each pass; the tabs swap places live); Escape or the window losing the focus
   * calls `onReorder` once more with the tab's first index, putting it back.
   */
  reorderLive?: boolean
  /**
   * A press inside the rename field that is dragged out of the tab's box drags the tab: the rename
   * ends first, keeping what was typed (`onRename` with the text, or `null` when `renameCheck`
   * refuses it). Inside the box the press selects text as usual.
   */
  renameDrag?: boolean
  /** Content at the end of the tab row (a filter, an action). */
  extra?: ReactNode
  className?: string
  testId?: string
  /**
   * The id of a panel the kit draws itself, under or beside the tab row (a dialog whose pages are
   * its own): every tab's `aria-controls` names it, and each tab's id is `${panelId}-tab-${key}`,
   * for the panel's `aria-labelledby`. Give the panel `role="tabpanel"`. Tabs then draws no
   * panel of its own, whatever the items hold.
   */
  panelId?: string
  /**
   * The row moves between pages (a document's tables and dashboards) rather than showing a panel:
   * a `navigation` landmark named by `label`, its tabs plain buttons in the Tab order, the open one
   * `aria-current="page"`; no `role="tab"`, `aria-selected`, `aria-controls` or panel, and the
   * arrows do not move between them. The look is the same.
   */
  navigation?: boolean
  /**
   * Closable tabs: each tab (but those with `closable: false`) gets a close button
   * (`kui-tabs-close`, out of the tab order), and a middle click or Delete on the tab closes it.
   * The kit removes the item (and picks the next tab: `onChange` is not called).
   */
  onClose?: (key: string) => void
  /** Which closable tabs show their close button: `every` (the default), only the `active` one, or each on `hover` and while active. */
  closeButton?: 'every' | 'active' | 'hover'
  /** The close button's side of the label: `end` (the default) or `start`. */
  closeSide?: 'start' | 'end'
  /**
   * Tabs dragged along the row with the pointer: the tab `key` dropped so that it ends at `index`
   * of `items` (counted without it). The kit reorders the items. A press without a drag still
   * opens the tab. Escape, the window losing the focus, or a button let go of outside the page
   * puts it back.
   */
  onReorder?: (key: string, index: number) => void
  /**
   * How a drag shows where the tab goes: `line` (the default) marks the tab it would land beside;
   * `mark` draws a copy of the tab under the pointer (`${testId}-drag-ghost`) and an insertion mark
   * in the gap (`span.kui-tabs-drop-mark`, `${testId}-drop-mark`, `data-slot` the index
   * `onReorder` would get), the other tabs staying put, as a spreadsheet's sheet tabs do; `live`
   * also moves the other tabs aside as the copy passes them.
   */
  dragPreview?: 'line' | 'mark' | 'live'
  /**
   * How far above and below the row (CSS pixels) a dragged tab can still be dropped; further away
   * the row is marked `data-drop="none"`, no mark shows, and letting go puts the tab back. Anywhere
   * by default. `{ block, inline }`: `block` is that distance, `inline` how far past the first tab's
   * start and the last tab's end (a New Sheet button beside them takes no drop). In a vertical row
   * `block` is the distance beside it and `inline` past its top and bottom tabs. `inlineFrom: 'row'`
   * counts `inline` from the row's own box instead of the tabs' ends (0 by default then): the
   * row's empty end takes a drop (as the last place), only past the row's box is none.
   */
  dropBand?: number | { block?: number; inline?: number; inlineFrom?: 'tabs' | 'row' }
  /** A tab dragged to either end of a row that scrolls scrolls it, bringing the next tabs into view. */
  dragScroll?: boolean
  /** A right-click on a tab (or the Context Menu key on it): open the kit's `ContextMenu` at the event's point. */
  onContextMenu?: (key: string, event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void
  /**
   * Compact tabs on the control scale, for a status bar or a panel's strip: boxed, the open one
   * raised, `2xs` (24px) or `3xs` (18px) tall, in the small type. Without it, a page's 40px tabs.
   */
  size?: '2xs' | '3xs'
  /** The tab being renamed in place: it shows a `RenameField` (starting from its text) instead of its label. */
  renaming?: string | null
  /**
   * The rename's end: the text on Enter or a blur, `null` on Escape. Set `renaming` back to `null`.
   * A blur on a name `renameCheck` refuses ends it with `null` too, and `refused` says what was
   * typed and why (`problem`, `renameCheck`'s answer), for the kit's own message.
   */
  onRename?: (key: string, text: string | null, refused?: { text: string; problem: string | true }) => void
  /** A double-click on a tab, or F2 on the focused one, asks for its rename: the kit sets `renaming`. */
  onRenameRequest?: (key: string) => void
  /**
   * Why `text` cannot be the tab's new name: a message, shown under the field
   * (`div.kui-tabs-rename-message`, `role="alert"`, `${renameTestId}-message`), or `true` for no
   * message; nothing when it can. Enter on such a name keeps the field open, marked invalid, until
   * the name is one the kit takes; leaving the field then puts the old name back
   * (`onRename(key, null)`).
   */
  renameCheck?: (key: string, text: string) => string | boolean | null | undefined
  /** The most characters a new name takes. */
  renameMaxLength?: number
  /** The rename field grows with the name typed (wide characters count twice), as the tab fits its name. */
  renameGrow?: boolean
  /** The rename field's accessible name ("Rename" by default) and test id. */
  renameLabel?: string
  renameTestId?: string
  /**
   * Where the keyboard goes when a rename ends with it in the field (Enter, Escape): `tab` (the
   * default) back to the renamed tab once it is drawn again (in a tab list, the open tab); `none`:
   * nowhere, the kit moves it in `onRename` (a spreadsheet sends it to the grid).
   */
  renameFocus?: 'tab' | 'none'
  /**
   * `false`: the row takes no keys (Left, Right, Home, End, Delete, Context Menu reach the editor,
   * as an NLE's sequence tabs leave the arrows to the playhead). Keys the row takes do not reach
   * the page around it.
   */
  keys?: boolean
  /** The tab row's accessible name (`aria-label` on the tablist, or the `nav` with `navigation`). */
  label?: string
  /** When a tab opens: on `click` (the default), or as it is `press`ed (pointer down), as an NLE's sequence tabs do. */
  selectOn?: 'click' | 'press'
  /**
   * A press on a tab leaves the keyboard where it was (the timeline, the grid): the tab opens but
   * takes no focus, so Space and Enter stay the editor's. The keys still move between tabs once a
   * tab has the focus (Tab into the row). Off by default.
   */
  keepFocus?: boolean
  /**
   * With `keepFocus`: a press on a tab while a text field outside the row holds the keyboard (a
   * value being typed) ends that edit as a click elsewhere would: the field is blurred (it commits
   * on its own blur), and a function given is then called with it, to give the keyboard to the
   * editor. Without it the field keeps the keyboard. Off by default.
   */
  pressEndsEdit?: boolean | ((field: HTMLElement) => void)
  /**
   * Keys pressed with Ctrl, Cmd or Alt held are left to the page (the editor's Cmd/Ctrl+Arrow,
   * Alt+Delete): the row takes only unmodified keys (and Shift+F10). Off by default: the row takes
   * the arrows, Home, End and Delete with any modifier.
   */
  passModifiedKeys?: boolean
  /** The test id of the row of tabs that scrolls (`div.kui-tabs-list`). */
  listTestId?: string
  /**
   * While a tab is renamed it keeps its item's `action`, `style`, `className`, `data` and `uiId`
   * (a sheet tab's menu arrow and colour band stay beside the field). Off by default: the rename
   * field stands alone.
   */
  renameKeepsTab?: boolean
  /**
   * Enter on a name `renameCheck` refuses: the field stays open, and the kit hears why (`problem`,
   * what `renameCheck` answered) to say it its own way (a toast).
   */
  onRenameRefused?: (key: string, text: string, problem: string | true) => void
  /** The open tab is scrolled into view in a row that scrolls, whenever it changes (and as the row first shows). */
  keepActiveInView?: boolean
  /** The wheel over a row that scrolls along its length scrolls it (a vertical wheel moves a horizontal row). */
  wheelScroll?: boolean
  /**
   * `manual`: the arrows, Home and End move the focus between the tabs without opening them;
   * Enter or Space opens the focused tab (a board's pages, where opening one is costly). `auto`
   * (the default): the arrows open the tab they reach.
   */
  activation?: 'auto' | 'manual'
  /** Escape on a focused tab (not while renaming): the kit gives the keyboard back to its canvas. */
  onEscape?: (key: string, event: KeyboardEvent<HTMLElement>) => void
}

/** What opened a tab: the pointer or the keyboard (`TabsProps.onChange`). */
export type TabChangeHow = 'pointer' | 'keyboard'

/** The id of the tab `key` of a `Tabs` given `panelId`: the kit's panel's `aria-labelledby`. */
export function tabIdOf(panelId: string, key: string) {
  return `${panelId}-tab-${key}`
}

function dataAttributes(data: TabItem['data']): Record<string, string | number | boolean | undefined> | undefined {
  if (!data) return undefined
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [`data-${name}`, value]))
}

/** How far the pointer moves before a press on a tab becomes a drag. */
const DRAG_START = 4
/** The band at each end of a scrolling row that scrolls it while a tab is dragged there, and the step. */
const SCROLL_EDGE = 28
const SCROLL_STEP = 12

/** A tab being dragged: where its row's tabs were when it began (in the row's content), and where it is. */
type TabDrag = {
  key: string
  /** Where it would land among the others (`onReorder`'s index), and the tab it is beside. */
  index: number
  side: 'before' | 'after'
  over: string
  /** Off the row, past `dropBand`: no drop. */
  off: boolean
  x: number
  y: number
}

/** The other tabs' boxes when a drag began, in the row's content (scroll included), and the dragged tab's. */
type TabSlots = {
  /** Along the row (`left`, `width` are top and height in a vertical row). */
  others: { key: string; left: number; width: number }[]
  /** The dragged tab: along the row (`left`, `width`), in the window (`top`, `height`, and `cross`, `crossSize` across a vertical row), and where it was grabbed. */
  own: { left: number; width: number; top: number; height: number; cross: number; crossSize: number; grab: number }
  gap: number
  from: number
  /** The first tab's start and the last tab's end along the row. */
  ends: { start: number; end: number }
}

/** Sections of one page under a row of tabs; arrow keys move between tabs. */
export function Tabs({
  items,
  activeKey,
  defaultActiveKey,
  onChange,
  onReselect,
  orientation = 'horizontal',
  reorderLive = false,
  renameDrag = false,
  extra,
  className,
  testId,
  panelId,
  navigation,
  onClose,
  closeButton = 'every',
  closeSide = 'end',
  onReorder,
  dragPreview = 'line',
  dropBand,
  dragScroll,
  onContextMenu,
  size,
  renaming,
  onRename,
  onRenameRequest,
  renameCheck,
  renameMaxLength,
  renameGrow,
  renameLabel,
  renameTestId,
  renameFocus = 'tab',
  keys = true,
  label,
  selectOn = 'click',
  keepFocus = false,
  renameKeepsTab = false,
  onRenameRefused,
  keepActiveInView = false,
  wheelScroll = false,
  activation = 'auto',
  onEscape,
  pressEndsEdit,
  passModifiedKeys = false,
  listTestId,
}: TabsProps) {
  const t = useStrings()
  // What is typed in the rename field, for the tab it was typed for; until then the tab's text, so
  // the field takes the focus with the name in it, selected (also a tab drawn after `renaming`).
  const [renameEdit, setRenameEdit] = useState<{ key: string; text: string } | null>(null)
  // Why the name typed cannot be used, once an Enter has been refused (and while it still cannot).
  const [problem, setProblem] = useState<string | true | null>(null)
  // Where the message stands (the row scrolls, so it would clip one under the field).
  const renameBox = useRef<HTMLSpanElement>(null)
  const [messageAt, setMessageAt] = useState<{ left: number; top: number } | null>(null)
  useLayoutEffect(() => {
    const box = typeof problem === 'string' ? renameBox.current?.getBoundingClientRect() : undefined
    setMessageAt(box ? { left: box.left, top: box.bottom + 4 } : null)
  }, [problem, renaming])
  const renamed = renaming != null && onRename ? items.find((item) => item.key === renaming) : undefined
  const renameText = renameEdit !== null && renameEdit.key === renaming ? renameEdit.text : renamed ? (renamed.text ?? (typeof renamed.label === 'string' ? renamed.label : '')) : ''
  const setRenameText = (text: string) => {
    if (renaming != null) setRenameEdit({ key: renaming, text })
  }
  /** The rename ended because its field was dragged out of the tab (`renameDrag`): its own end is not heard again. */
  const renameDragged = useRef<string | null>(null)
  useLayoutEffect(() => {
    setRenameEdit(null)
    setProblem(null)
    // A dragged rename's field is gone by now, with or without the blur it waits for (WebKit sends
    // none to a removed field): the next rename, of any tab, ends on its own Enter.
    renameDragged.current = null
  }, [renaming])
  // The tab whose rename ended with the keyboard in it: it takes the focus back once it is a tab
  // again (it is drawn as one only after the kit clears `renaming`).
  const refocus = useRef<string | null>(null)
  useLayoutEffect(() => {
    const key = refocus.current
    if (key === null || key === renaming) return
    refocus.current = null
    const now = document.activeElement
    if (now && now !== document.body && now.isConnected && !list.current?.contains(now)) return
    const tabs = [...(list.current?.querySelectorAll<HTMLElement>('.kui-tabs-tab[data-key]') ?? [])]
    const target = navigation ? (tabs.find((tab) => tab.dataset.key === key) ?? tabs.find((tab) => tab.getAttribute('aria-current') === 'page')) : (tabs.find((tab) => tab.dataset.key === key && tab.tabIndex === 0) ?? tabs.find((tab) => tab.tabIndex === 0))
    target?.focus({ preventScroll: true })
  })
  const [own, setOwn] = useState(defaultActiveKey ?? items.find((item) => !item.disabled)?.key)
  const active = activeKey !== undefined ? (activeKey ?? undefined) : own
  const vertical = orientation === 'vertical'
  const band = typeof dropBand === 'number' ? { block: dropBand, inline: undefined, fromRow: false } : dropBand ? { block: dropBand.block, inline: dropBand.inlineFrom === 'row' ? (dropBand.inline ?? 0) : dropBand.inline, fromRow: dropBand.inlineFrom === 'row' } : { block: undefined, inline: undefined, fromRow: false }
  // With no open tab, the first usable one holds the tab stop.
  const tabStop = active ?? items.find((item) => !item.disabled)?.key
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  // A tab button that had the keyboard as this render began. A tab that gains or loses its outer
  // `span.kui-tabs-item` (an `action` moving to the newly open tab) is a new button: it takes the
  // keyboard back once drawn.
  const hadFocus = useRef<{ key: string; element: HTMLElement } | null>(null)
  if (typeof document !== 'undefined') {
    const now = document.activeElement
    const tab = now instanceof HTMLElement && list.current?.contains(now) ? now.closest<HTMLElement>('.kui-tabs-tab[data-key]') : null
    hadFocus.current = tab && tab === now ? { key: tab.dataset.key as string, element: tab } : null
  }
  useLayoutEffect(() => {
    const was = hadFocus.current
    hadFocus.current = null
    if (!was || was.element.isConnected) return
    const now = document.activeElement
    if (now && now !== document.body && now !== document.documentElement) return
    ;[...(list.current?.querySelectorAll<HTMLElement>('.kui-tabs-tab[data-key]') ?? [])].find((tab) => tab.dataset.key === was.key)?.focus({ preventScroll: true })
  })
  // `keepActiveInView`: the open tab scrolled into the row's view (the row alone, not the page),
  // whenever it, the tabs' order or the row's size changes.
  const order = items.map((item) => item.key).join('\u0000')
  const inView = useRef(() => {})
  inView.current = () => {
    const row = list.current
    if (!keepActiveInView || !row || active === undefined) return
    const tab = [...row.querySelectorAll<HTMLElement>('.kui-tabs-tab[data-key]')].find((one) => one.dataset.key === active)
    if (!tab) return
    const box = (tab.closest('.kui-tabs-item') ?? tab).getBoundingClientRect()
    const view = row.getBoundingClientRect()
    if (vertical) {
      if (box.top < view.top) row.scrollTop -= view.top - box.top
      else if (box.bottom > view.bottom) row.scrollTop += box.bottom - view.bottom
    } else if (box.left < view.left) row.scrollLeft -= view.left - box.left
    else if (box.right > view.right) row.scrollLeft += box.right - view.right
  }
  useLayoutEffect(() => inView.current(), [keepActiveInView, active, vertical, order])
  useEffect(() => {
    const row = list.current
    if (!keepActiveInView || !row || typeof ResizeObserver === 'undefined') return undefined
    // The row resized, or the open tab did (renamed, its label grown): in view again.
    const observer = new ResizeObserver(() => inView.current())
    observer.observe(row)
    const tab = [...row.querySelectorAll<HTMLElement>('.kui-tabs-tab[data-key]')].find((one) => one.dataset.key === active)
    if (tab) observer.observe(tab.closest('.kui-tabs-item') ?? tab)
    return () => observer.disconnect()
  }, [keepActiveInView, active, order])
  // `wheelScroll`: a listener that may keep the page from scrolling (React's wheel is passive).
  useEffect(() => {
    const row = list.current
    if (!wheelScroll || !row) return undefined
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return
      const room = vertical ? row.scrollHeight - row.clientHeight : row.scrollWidth - row.clientWidth
      if (room <= 0) return
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      if (delta === 0) return
      const before = vertical ? row.scrollTop : row.scrollLeft
      if (vertical) row.scrollTop = before + delta
      else row.scrollLeft = before + delta
      if ((vertical ? row.scrollTop : row.scrollLeft) !== before || (before > 0 && before < room)) event.preventDefault()
    }
    row.addEventListener('wheel', wheel, { passive: false })
    return () => row.removeEventListener('wheel', wheel)
  }, [wheelScroll, vertical])
  const [dragging, setDragging] = useState<TabDrag | null>(null)
  const slots = useRef<TabSlots | null>(null)
  // A drag just ended: the click that follows it does not open the tab again.
  const dragged = useRef(false)
  const select = (key: string, how: TabChangeHow) => {
    if (key === active && onReselect) {
      onReselect(key, how)
      return
    }
    if (activeKey === undefined) setOwn(key)
    onChange?.(key, how)
  }
  /** `keepFocus` with `pressEndsEdit`: a press on a tab ends the edit of a field outside the row. */
  const endEdit = () => {
    if (!pressEndsEdit) return
    const field = document.activeElement
    if (!(field instanceof HTMLElement) || list.current?.contains(field) || !field.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return
    field.blur()
    if (typeof pressEndsEdit === 'function') pressEndsEdit(field)
  }
  const closable = (item: TabItem) => Boolean(onClose) && item.closable !== false
  const tabsOf = () => [...(list.current?.querySelectorAll<HTMLElement>('.kui-tabs-tab[data-key]') ?? [])]
  const focusedKey = (event: KeyboardEvent<HTMLElement>) => (event.target as HTMLElement).closest<HTMLElement>('.kui-tabs-tab[data-key]')?.dataset.key
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!keys) return
    // `passModifiedKeys`: the editor's Cmd/Ctrl/Alt shortcuts go on past the row.
    if (passModifiedKeys && (event.ctrlKey || event.metaKey || event.altKey)) return
    tabKeys(event)
    // A key the row used is its own: the editor's shortcuts around it do not hear it too.
    if (event.defaultPrevented) event.stopPropagation()
  }
  const tabKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((item) => !item.disabled)
    // `manual`: the arrows go on from the focused tab, which need not be the open one.
    const from = activation === 'manual' ? (focusedKey(event) ?? active) : active
    const at = enabled.findIndex((item) => item.key === from)
    if (event.key === 'Escape' && onEscape) {
      const focused = focusedKey(event)
      if (focused === undefined) return
      event.preventDefault()
      onEscape(focused, event)
      return
    }
    if (onContextMenu && (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) {
      const focused = focusedKey(event)
      if (focused === undefined) return
      event.preventDefault()
      onContextMenu(focused, event)
      return
    }
    if (event.key === 'F2' && onRenameRequest) {
      const focused = items.find((one) => one.key === focusedKey(event))
      if (!focused || focused.disabled) return
      event.preventDefault()
      onRenameRequest(focused.key)
      return
    }
    if (event.key === 'Delete' && onClose) {
      const item = items.find((one) => one.key === focusedKey(event))
      if (item && closable(item) && !item.disabled) {
        event.preventDefault()
        onClose(item.key)
      }
      return
    }
    // Navigation buttons are each in the Tab order: the arrows are the page's.
    if (navigation) return
    const step = event.key === 'ArrowRight' || (vertical && event.key === 'ArrowDown') ? 1 : event.key === 'ArrowLeft' || (vertical && event.key === 'ArrowUp') ? -1 : 0
    const to = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled[enabled.length - 1] : step ? enabled[(at + step + enabled.length) % enabled.length] : undefined
    if (!to) return
    event.preventDefault()
    // The arrows open the tab they move to (not with `manual`); never a reselect of the open one.
    if (activation !== 'manual' && to.key !== active) select(to.key, 'keyboard')
    tabsOf()
      .find((tab) => tab.dataset.key === to.key)
      ?.focus()
  }
  /** Along the row: x, or y in a vertical one. */
  const along = (x: number, y: number) => (vertical ? y : x)
  const startOf = (box: DOMRect) => (vertical ? box.top : box.left)
  const sizeOf = (box: DOMRect) => (vertical ? box.height : box.width)
  const endOf = (box: DOMRect) => (vertical ? box.bottom : box.right)
  const scrollOf = (row: HTMLElement | null) => (vertical ? (row?.scrollTop ?? 0) : (row?.scrollLeft ?? 0))
  /** The tabs' boxes as a drag of `key` begins, measured once (moving tabs aside must not move them). */
  const measure = (key: string, tab: HTMLElement, x: number, y: number): TabSlots => {
    const row = list.current
    const rowBox = row?.getBoundingClientRect()
    const base = (rowBox ? startOf(rowBox) : 0) - scrollOf(row ?? null)
    const boxes = tabsOf().map((one) => ({ key: one.dataset.key as string, box: (one.closest('.kui-tabs-item') ?? one).getBoundingClientRect() }))
    const own = (tab.closest('.kui-tabs-item') ?? tab).getBoundingClientRect()
    const others = boxes.filter((one) => one.key !== key).map(({ key: name, box }) => ({ key: name, left: startOf(box) - base, width: sizeOf(box) }))
    const at = boxes.findIndex((one) => one.key === key)
    const next = boxes[at + 1]?.box
    const first = boxes[0]?.box
    const last = boxes[boxes.length - 1]?.box
    return {
      others,
      own: { left: startOf(own) - base, width: sizeOf(own), top: own.top, height: own.height, cross: own.left, crossSize: own.width, grab: along(x, y) - startOf(own) },
      gap: next ? Math.max(0, startOf(next) - endOf(own)) : 0,
      from: items.findIndex((one) => one.key === key),
      ends: first && last ? { start: startOf(first) - base, end: endOf(last) - base } : { start: 0, end: 0 },
    }
  }
  /** Where along the row a drag at `x`, `y` would put the tab: the index among the others, and the tab it is beside. */
  const dropAt = (key: string, x: number, y: number): Omit<TabDrag, 'key' | 'x' | 'y'> => {
    const row = list.current
    const box = row?.getBoundingClientRect()
    const cross = vertical ? x : y
    const content = along(x, y) - (box ? startOf(box) : 0) + scrollOf(row ?? null)
    const measured = slots.current
    const offBlock = band.block !== undefined && box !== undefined && (vertical ? cross < box.left - band.block || cross > box.right + band.block : cross < box.top - band.block || cross > box.bottom + band.block)
    const offInline =
      band.inline !== undefined &&
      (band.fromRow
        ? box !== undefined && (along(x, y) < startOf(box) - band.inline || along(x, y) > endOf(box) + band.inline)
        : measured !== null && (content < measured.ends.start - band.inline || content > measured.ends.end + band.inline))
    const others = measured?.others ?? []
    let index = others.length
    if (reorderLive && measured) {
      // Live, the dragged tab stands among the others already: it goes past one once its middle
      // passes that one's middle in the row without it, plus half its own length.
      const middle = content - measured.own.grab + measured.own.width / 2
      index = others.filter((one) => {
        const left = one.left > measured.own.left ? one.left - measured.own.width - measured.gap : one.left
        return middle > left + one.width / 2 + measured.own.width / 2
      }).length
    } else {
      for (let at = 0; at < others.length; at += 1) {
        if (content < others[at].left + others[at].width / 2) {
          index = at
          break
        }
      }
    }
    const over = index < others.length ? others[index] : others[others.length - 1]
    return { index, side: index < others.length ? 'before' : 'after', over: over?.key ?? key, off: offBlock || offInline }
  }
  /** A drag of `item`'s tab from a press at `from`; `started`: it is already past the threshold (a press dragged out of the rename field). */
  const beginDrag = (item: TabItem, tab: HTMLElement, from: { x: number; y: number }, pointerId: number, started: boolean) => {
    if (!onReorder) return
    dragged.current = false
    let moving = false
    let last = from
    // Live: the index the kit has put the tab at so far.
    let liveIndex = items.findIndex((one) => one.key === item.key)
    const firstIndex = liveIndex
    slots.current = measure(item.key, tab, from.x, from.y)
    const place = (x: number, y: number) => {
      last = { x, y }
      const landing = dropAt(item.key, x, y)
      setDragging({ key: item.key, x, y, ...landing })
      if (reorderLive && !landing.off && landing.index !== liveIndex) {
        liveIndex = landing.index
        onReorder(item.key, landing.index)
      }
    }
    const move = (next: globalThis.PointerEvent) => {
      // The button was let go where this page did not see it (outside the window): the drag is over.
      if (moving && (next.buttons & 1) === 0) {
        cancel()
        return
      }
      if (!moving && Math.hypot(next.clientX - from.x, next.clientY - from.y) < DRAG_START) return
      moving = true
      place(next.clientX, next.clientY)
    }
    // A dragged tab held at either end of a row that scrolls scrolls it.
    const timer = dragScroll
      ? window.setInterval(() => {
          const row = list.current
          if (!moving || !row || (vertical ? row.scrollHeight <= row.clientHeight : row.scrollWidth <= row.clientWidth)) return
          const box = row.getBoundingClientRect()
          const cross = vertical ? last.x : last.y
          if (band.block !== undefined && (vertical ? cross < box.left - band.block || cross > box.right + band.block : cross < box.top - band.block || cross > box.bottom + band.block)) return
          const at = along(last.x, last.y)
          const step = at > endOf(box) - SCROLL_EDGE ? SCROLL_STEP : at < startOf(box) + SCROLL_EDGE ? -SCROLL_STEP : 0
          if (!step) return
          const before = scrollOf(row)
          if (vertical) row.scrollTop = before + step
          else row.scrollLeft = before + step
          if (scrollOf(row) !== before) place(last.x, last.y)
        }, 30)
      : 0
    const stop = () => {
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', end, true)
      window.removeEventListener('pointercancel', cancel, true)
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('blur', cancel)
      if (timer) window.clearInterval(timer)
      if (tab.isConnected && tab.hasPointerCapture?.(pointerId)) tab.releasePointerCapture(pointerId)
      slots.current = null
      setDragging(null)
      if (moving) {
        // The click that follows the release is this press's.
        dragged.current = true
        window.setTimeout(() => {
          dragged.current = false
        }, 0)
      }
    }
    /** Ended without a drop: a live drag puts the tab back where it was. */
    const cancel = () => {
      stop()
      if (reorderLive && liveIndex !== firstIndex) onReorder(item.key, firstIndex)
    }
    const end = (next: globalThis.PointerEvent) => {
      const landing = moving ? dropAt(item.key, next.clientX, next.clientY) : null
      if (reorderLive) {
        // Already where it lands; let go off the row, it goes back.
        if (landing?.off) cancel()
        else stop()
        return
      }
      stop()
      // Dropped where it already was, or off the row: nothing to do.
      if (landing && !landing.off && landing.index !== items.findIndex((one) => one.key === item.key)) onReorder(item.key, landing.index)
    }
    // Escape during a drag puts the tab back.
    const escape = (key: globalThis.KeyboardEvent) => {
      if (key.key !== 'Escape' || !moving) return
      key.preventDefault()
      key.stopPropagation()
      cancel()
    }
    if (tab instanceof HTMLButtonElement) tab.setPointerCapture?.(pointerId)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', end, true)
    window.addEventListener('pointercancel', cancel, true)
    window.addEventListener('keydown', escape, true)
    // The window losing the focus (another window, another tab) puts it back.
    window.addEventListener('blur', cancel)
    if (started) {
      moving = true
      place(from.x, from.y)
    }
  }
  const startDrag = (item: TabItem, event: PointerEvent<HTMLButtonElement>) => {
    if (!onReorder || item.disabled || event.button !== 0) return
    beginDrag(item, event.currentTarget, { x: event.clientX, y: event.clientY }, event.pointerId, false)
  }
  /** `renameDrag`: a press in the rename field becomes a drag of the tab once it leaves the tab's box. */
  const renamePress = (item: TabItem, event: PointerEvent<HTMLSpanElement>) => {
    if (!renameDrag || !onReorder || event.button !== 0) return
    const tab = event.currentTarget
    const box = tab.getBoundingClientRect()
    const pointerId = event.pointerId
    const leave = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return
      if (next.clientX >= box.left && next.clientX <= box.right && next.clientY >= box.top && next.clientY <= box.bottom) return
      done()
      // The rename ends, keeping what was typed (unless the kit refuses it), and the tab drags.
      const text = latestRename.current.text
      const refused = renameCheck ? (renameCheck(item.key, text) || null) !== null : false
      renameDragged.current = item.key
      setProblem(null)
      onRename?.(item.key, refused ? null : text)
      window.getSelection?.()?.removeAllRanges()
      beginDrag(item, tab, { x: next.clientX, y: next.clientY }, pointerId, true)
    }
    const done = () => {
      window.removeEventListener('pointermove', leave, true)
      window.removeEventListener('pointerup', done, true)
      window.removeEventListener('pointercancel', done, true)
    }
    window.addEventListener('pointermove', leave, true)
    window.addEventListener('pointerup', done, true)
    window.addEventListener('pointercancel', done, true)
  }
  const latestRename = useRef({ text: renameText })
  latestRename.current = { text: renameText }
  const current = items.find((item) => item.key === active)
  // Live reordering moves the tab itself: no copy, no mark, no line.
  const marked = dragPreview !== 'line' && !reorderLive
  const measured = slots.current
  // The drop moves the tab: the mark shows (and, live, the tabs move aside).
  const moves = dragging !== null && measured !== null && !dragging.off && dragging.index !== measured.from
  /** How far a tab moves aside, live, for the dragged tab to land at its index. */
  const shift = (key: string): number => {
    if (dragPreview !== 'live' || reorderLive || !dragging || !measured || dragging.off || key === dragging.key) return 0
    const other = measured.others.findIndex((one) => one.key === key)
    if (other < 0) return 0
    const now = other < measured.from ? other : other + 1
    const then = other < dragging.index ? other : other + 1
    return (then - now) * (measured.own.width + measured.gap)
  }
  /** Where the insertion mark stands, in the viewport: in the gap the tab would land in. */
  const markLeft = (): number | null => {
    if (!moves || !dragging || !measured) return null
    const row = list.current
    const rowRect = row?.getBoundingClientRect()
    const base = (rowRect ? startOf(rowRect) : 0) - scrollOf(row ?? null)
    const others = measured.others
    if (dragPreview === 'live') {
      // Where the dragged tab will stand once dropped: after the others before its index.
      const start = Math.min(measured.own.left, others[0]?.left ?? measured.own.left)
      const left = others.slice(0, dragging.index).reduce((at, one) => at + one.width + measured.gap, start)
      return base + left - measured.gap / 2
    }
    const next = others[dragging.index]
    const prior = others[dragging.index - 1]
    return base + (next ? next.left - measured.gap / 2 : prior ? prior.left + prior.width + measured.gap / 2 : measured.own.left)
  }
  const mark = marked ? markLeft() : null
  const rowBox = marked && dragging ? list.current?.getBoundingClientRect() : undefined
  const moveBy = (moved: number) => (vertical ? `translateY(${moved}px)` : `translateX(${moved}px)`)
  const dragItem = dragging ? items.find((item) => item.key === dragging.key) : undefined
  return (
    <div className={join('kui-tabs', className)} data-size={size} data-orientation={vertical ? 'vertical' : undefined} data-testid={testId} data-drop={dragging?.off ? 'none' : undefined}>
      <div className="kui-tabs-bar">
        <div
          ref={list}
          className="kui-tabs-list"
          role={navigation ? 'navigation' : 'tablist'}
          aria-label={label}
          aria-orientation={vertical && !navigation ? 'vertical' : undefined}
          onKeyDown={onKeyDown}
          data-testid={listTestId}
          data-reordering={dragging ? (reorderLive ? 'swap' : dragPreview === 'line' ? true : dragPreview) : undefined}
        >
          {items.map((item) => {
            const selected = item.key === active
            const outer = (content: ReactNode, extraProps: Record<string, unknown> = {}) => {
              const moved = shift(item.key)
              return (
                <span
                  key={item.key}
                  className={join('kui-tabs-item', item.className)}
                  role="presentation"
                  data-selected={selected || undefined}
                  data-action={item.action !== undefined || undefined}
                  style={moved ? { ...item.style, transform: moveBy(moved) } : item.style}
                  {...extraProps}
                >
                  {content}
                </span>
              )
            }
            if (renamed && item.key === renamed.key) {
              const message = problem !== null && renameTestId ? `${renameTestId}-message` : problem !== null ? `${id}-rename-message` : undefined
              const field = (
                <span
                  key={item.key}
                  ref={renameBox}
                  className="kui-tabs-tab kui-tabs-rename"
                  role={navigation ? undefined : 'tab'}
                  aria-selected={navigation ? undefined : selected}
                  data-key={item.key}
                  data-testid={item.testId}
                  data-kit-ui-id={renameKeepsTab ? item.uiId : undefined}
                  {...(renameKeepsTab ? dataAttributes(item.data) : undefined)}
                  onPointerDownCapture={renameDrag && onReorder ? (event) => renamePress(item, event) : undefined}
                  // The name's selected text is never dragged out (that would cancel the tab's drag).
                  onDragStartCapture={renameDrag ? (event) => event.preventDefault() : undefined}
                >
                  <RenameField
                    value={renameText}
                    label={renameLabel ?? t('listRename')}
                    onChange={(text) => {
                      setRenameText(text)
                      if (problem !== null) setProblem(renameCheck?.(item.key, text) || null)
                    }}
                    check={
                      renameCheck
                        ? (text) => {
                            const found = renameCheck(item.key, text) || null
                            setProblem(found)
                            return found === null
                          }
                        : undefined
                    }
                    onRefused={onRenameRefused ? (text) => onRenameRefused(item.key, text, renameCheck?.(item.key, text) || true) : undefined}
                    invalid={problem !== null}
                    describedBy={typeof problem === 'string' ? message : undefined}
                    maxLength={renameMaxLength}
                    grow={renameGrow}
                    onDone={(commit, how) => {
                      // Already ended by a drag out of the field.
                      if (renameDragged.current === item.key) {
                        renameDragged.current = null
                        return
                      }
                      const back = list.current?.contains(document.activeElement)
                      setProblem(null)
                      if (back && renameFocus !== 'none') refocus.current = item.key
                      // A blur on a name the kit refuses: it hears why.
                      const why = !commit && how === 'blur' && renameCheck ? renameCheck(item.key, renameText) || null : null
                      if (why !== null) onRename?.(item.key, null, { text: renameText, problem: why })
                      else onRename?.(item.key, commit ? renameText : null)
                    }}
                    testId={renameTestId}
                  />
                  {typeof problem === 'string' ? (
                    <div className="kui-tabs-rename-message" role="alert" id={message} style={messageAt ?? undefined} data-testid={renameTestId ? `${renameTestId}-message` : undefined}>
                      {problem}
                    </div>
                  ) : null}
                </span>
              )
              if (!renameKeepsTab || (item.action === undefined && item.style === undefined && item.className === undefined)) return field
              return outer(
                <>
                  {field}
                  {item.action !== undefined ? (
                    <span className="kui-tabs-action" onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}>
                      {item.action}
                    </span>
                  ) : null}
                </>,
              )
            }
            const tab = (
              <button
                key={item.key}
                type="button"
                role={navigation ? undefined : 'tab'}
                id={navigation ? undefined : panelId ? tabIdOf(panelId, item.key) : `${id}-tab-${item.key}`}
                data-key={item.key}
                data-testid={item.testId}
                data-kit-ui-id={item.uiId}
                title={item.title}
                aria-selected={navigation ? undefined : selected}
                aria-current={navigation && selected ? 'page' : undefined}
                aria-controls={navigation ? undefined : (panelId ?? `${id}-panel`)}
                tabIndex={navigation ? undefined : item.key === tabStop ? 0 : -1}
                disabled={item.disabled}
                className="kui-tabs-tab"
                data-dragging={dragging?.key === item.key || undefined}
                data-drop={!marked && !reorderLive && dragging && dragging.over === item.key && dragging.key !== item.key && !dragging.off ? dragging.side : undefined}
                onClick={(event) => {
                  // A click with no press before it is the keyboard's (Enter, Space).
                  if (!dragged.current && selectOn !== 'press') select(item.key, event.detail === 0 ? 'keyboard' : 'pointer')
                }}
                onDoubleClick={onRenameRequest && !item.disabled ? () => onRenameRequest(item.key) : undefined}
                onPointerDown={
                  onReorder || selectOn === 'press'
                    ? (event) => {
                        if (selectOn === 'press' && event.button === 0 && !item.disabled && item.key !== active) select(item.key, 'pointer')
                        if (onReorder) startDrag(item, event)
                      }
                    : undefined
                }
                onContextMenu={
                  onContextMenu
                    ? (event) => {
                        event.preventDefault()
                        onContextMenu(item.key, event)
                      }
                    : undefined
                }
                onMouseDown={
                  onClose || keepFocus
                    ? (event) => {
                        // A middle press would start the browser's autoscroll.
                        if (event.button === 1 && onClose) event.preventDefault()
                        // keepFocus: the press opens the tab but leaves the keyboard where it was.
                        if (keepFocus && event.button === 0) {
                          event.preventDefault()
                          endEdit()
                        }
                      }
                    : undefined
                }
                onAuxClick={
                  onClose
                    ? (event) => {
                        if (event.button !== 1 || !closable(item) || item.disabled) return
                        event.preventDefault()
                        onClose(item.key)
                      }
                    : undefined
                }
                {...dataAttributes(item.data)}
              >
                {item.label}
              </button>
            )
            const action =
              item.action !== undefined ? (
                <span className="kui-tabs-action" onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}>
                  {item.action}
                </span>
              ) : null
            const wrapped = item.action !== undefined || item.style !== undefined || item.className !== undefined
            if (!closable(item)) {
              if (!wrapped) {
                const moved = shift(item.key)
                return moved ? cloneTab(tab, moved, vertical) : tab
              }
              return outer(
                <>
                  {tab}
                  {action}
                </>,
              )
            }
            const shown = closeButton === 'every' || selected
            const name = item.text ?? (typeof item.label === 'string' ? item.label : (item.title ?? ''))
            const close = (
              <button
                type="button"
                className="kui-tabs-close"
                tabIndex={-1}
                aria-label={t('tabClose', { label: name }).trim()}
                title={t('tabClose', { label: name }).trim()}
                disabled={item.disabled}
                onPointerDown={(event) => event.stopPropagation()}
                // keepFocus: the close button takes no focus either (its tab goes; the keys stay).
                onMouseDown={keepFocus ? (event) => event.button === 0 && event.preventDefault() : undefined}
                onClick={() => onClose?.(item.key)}
                data-testid={item.closeTestId ?? (item.testId ? `${item.testId}-close` : undefined)}
                data-kit-ui-id={item.closeUiId}
              >
                <XIcon size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            )
            return outer(
              <>
                {closeSide === 'start' && (shown || closeButton === 'hover') ? close : null}
                {tab}
                {action}
                {closeSide === 'end' && (shown || closeButton === 'hover') ? close : null}
              </>,
              { 'data-close': closeButton === 'every' ? undefined : closeButton, 'data-close-side': closeSide === 'start' ? 'start' : undefined },
            )
          })}
        </div>
        {extra ? <div className="kui-tabs-extra">{extra}</div> : null}
      </div>
      {marked && dragging && measured && dragItem ? (
        // The dragged tab, following the pointer above the others.
        <span
          className="kui-tabs-tab kui-tabs-ghost"
          aria-hidden="true"
          data-testid={testId ? `${testId}-drag-ghost` : undefined}
          style={vertical ? { left: measured.own.cross, top: dragging.y - measured.own.grab, width: measured.own.crossSize, height: measured.own.width } : { left: dragging.x - measured.own.grab, top: measured.own.top, width: measured.own.width, height: measured.own.height }}
        >
          {dragItem.label}
        </span>
      ) : null}
      {mark !== null && dragging && rowBox ? (
        <span
          className="kui-tabs-drop-mark"
          aria-hidden="true"
          data-slot={dragging.index}
          data-testid={testId ? `${testId}-drop-mark` : undefined}
          style={vertical ? { top: mark - 1, left: rowBox.left + 4, width: Math.max(0, rowBox.width - 8), height: 2 } : { left: mark - 1, top: rowBox.top + 4, height: Math.max(0, rowBox.height - 8) }}
        />
      ) : null}
      {!navigation && !panelId && current?.children !== undefined ? (
        <div className="kui-tabs-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${current.key}`}>
          {current.children}
        </div>
      ) : null}
    </div>
  )
}

/** A bare tab button moved aside while another is dragged past it (`dragPreview="live"`). */
function cloneTab(tab: ReactElement<{ style?: CSSProperties }>, moved: number, vertical = false) {
  return cloneElement(tab, { style: { transform: vertical ? `translateY(${moved}px)` : `translateX(${moved}px)` } })
}

/* NavMenu */

export type NavItem = { key: string; label: ReactNode; icon?: IconComponent; href: string; /** A count or mark after the label. */ badge?: ReactNode }
export type NavGroup = { key: Key; label: ReactNode; items: readonly NavItem[] }

export type NavMenuProps = {
  /** Pages, or groups of pages under a heading. */
  items: readonly (NavItem | NavGroup)[]
  /** The current page's key. */
  selectedKey?: string
  /** Icons only, each page's label in its tooltip (a collapsed sidebar). */
  collapsed?: boolean
  /** Draws a link; a router passes its own (`<Link to={href} … />`). A plain `<a>` by default. */
  renderLink?: (href: string, props: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => ReactNode
  label: string
  className?: string
}

const isGroup = (item: NavItem | NavGroup): item is NavGroup => 'items' in item

/** An app's sidebar: its pages as links, grouped under headings, the current one marked. */
export function NavMenu({ items, selectedKey, collapsed, renderLink, label, className }: NavMenuProps) {
  const link = (item: NavItem) => {
    const Icon = item.icon
    const props = {
      className: 'kui-nav-item',
      'aria-current': item.key === selectedKey ? ('page' as const) : undefined,
      title: collapsed && typeof item.label === 'string' ? item.label : undefined,
      children: (
        <>
          {Icon ? <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
          <span className="kui-nav-label">{item.label}</span>
          {item.badge !== undefined && !collapsed ? <span className="kui-nav-badge">{item.badge}</span> : null}
        </>
      ),
    }
    return <li key={item.key}>{renderLink ? renderLink(item.href, props) : <a href={item.href} {...props} />}</li>
  }
  return (
    <nav className={join('kui-nav', className)} aria-label={label} data-collapsed={collapsed || undefined}>
      <ul>
        {items.map((item) =>
          isGroup(item) ? (
            <li key={item.key} className="kui-nav-group">
              <div className="kui-nav-heading">{item.label}</div>
              <ul>{item.items.map(link)}</ul>
            </li>
          ) : (
            link(item)
          ),
        )}
      </ul>
    </nav>
  )
}

/* AppRail */

export type AppRailItem = { key: string; label: ReactNode; icon: IconComponent; href: string; /** A count or mark on the icon (unread items). */ badge?: ReactNode }

export type AppRailProps = {
  /** The suite's apps, top to bottom. */
  items: readonly AppRailItem[]
  /** The open app's key. */
  selectedKey?: string
  /** Above the apps: the product mark. */
  header?: ReactNode
  /** At the bottom: settings, the account. */
  footer?: ReactNode
  /** Icons only: each app's name becomes its tooltip, and stays its accessible name. */
  compact?: boolean
  /** Draws a link; a router passes its own (`<Link to={href} … />`). A plain `<a>` by default. */
  renderLink?: (href: string, props: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => ReactNode
  label: string
  className?: string
}

/**
 * A suite's app switcher: a narrow rail on the left edge with each app's icon over its name, the
 * open one marked, a badge on an icon, the product mark above and the account below. Each app has
 * its own sidebar (NavMenu) beside the rail.
 */
export function AppRail({ items, selectedKey, header, footer, compact, renderLink, label, className }: AppRailProps) {
  return (
    <nav className={join('kui-app-rail', className)} aria-label={label} data-compact={compact || undefined}>
      {header ? <div className="kui-app-rail-header">{header}</div> : null}
      <ul>
        {items.map((item) => {
          const Icon = item.icon
          const props = {
            className: 'kui-app-rail-item',
            'aria-current': item.key === selectedKey ? ('page' as const) : undefined,
            title: compact && typeof item.label === 'string' ? item.label : undefined,
            children: (
              <>
                <span className="kui-app-rail-icon">
                  <Icon size={20} strokeWidth={ICON_STROKE} aria-hidden="true" />
                  {item.badge !== undefined ? <span className="kui-app-rail-badge">{item.badge}</span> : null}
                </span>
                <span className={compact ? 'kui-app-rail-label kui-visually-hidden' : 'kui-app-rail-label'}>{item.label}</span>
              </>
            ),
          }
          return <li key={item.key}>{renderLink ? renderLink(item.href, props) : <a href={item.href} {...props} />}</li>
        })}
      </ul>
      {footer ? <div className="kui-app-rail-footer">{footer}</div> : null}
    </nav>
  )
}

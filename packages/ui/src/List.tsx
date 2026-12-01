/** @jsxRuntime automatic */
/**
 * Selectable lists of a panel: `ListBox` (a flat list: layers' sibling lists, bones, vertex groups,
 * hidden sheets, workspaces) and `TreeView` (the same rows with depth, and toggles that open and
 * close a row's children: an outliner, a project's bins), and `SuggestionList` (the rows a field or
 * a document offers while the keyboard stays there: a slash menu, a command palette, completions).
 * One row model and one keyboard model for all three. The rows are an array in display order,
 * addressed by index; with `rowHeight` every row has that height, and `virtual` then draws only the
 * rows in view.
 *
 * The list owns focus, selection gestures and keys; the kit owns the data: which rows are
 * selected (`selected`, `onSelect`), open (`expanded`, `onToggle`), renamed (`renaming`,
 * `onRename`) and what a drag carries (the drag callbacks receive the native `DragEvent`, or the
 * keys a pointer drag carries).
 * Styled only through the theme tokens (styles.css, "Lists").
 */
import {
  Fragment,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type UIEvent as ReactUIEvent,
  type Ref,
  type RefObject,
} from 'react'
import { ChevronRightIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import type { IconComponent } from './icon'
import { LayerPortal, anchorElementOf, useAnchoredPlacement, useLayer, type LayerAnchor, type LayerPlacement } from './layers'
import { RenameField } from './PanelParts'
import { ICON_STROKE } from './ui'

/** One row of a `ListBox`, `TreeView` or `SuggestionList`. */
export type ListRow = {
  /** Its identity: what `selected`, `onSelect` and the callbacks name. Unique in the list. */
  key: string
  /** What the row shows: a name, or the kit's own content (columns, two lines). */
  label: ReactNode
  /**
   * The row as text: type-ahead matches it, a rename starts from it, and it is the accessible
   * name when `label` is not a string. `label` when that is a string.
   */
  text?: string
  /** An icon before the label (a Tessera or lucide-react icon). */
  icon?: IconComponent
  /** Content before the label instead of an icon or after it (a colour bar, a thumbnail). */
  lead?: ReactNode
  /**
   * Content at the row's end: marks (a count, a kind, badges) and actions (an eye, a lock, a
   * delete button). A press on a button, field or link in it does not select the row.
   */
  trailing?: ReactNode
  /**
   * A second line under the label, in the muted colour (`span.kui-list-description`): what a
   * command does, an effect's settings. The label and it then sit in `span.kui-list-body`.
   */
  description?: ReactNode
  /** A key or shortcut shown at the row's end before `trailing` (`kbd.kui-list-shortcut`): `Ctrl+K`, `/h1`. */
  shortcut?: ReactNode
  /**
   * Content at the row's very start, before a tree's indent and toggle (`span.kui-list-start`): the
   * eye and lock columns of a layers panel, which line up whatever the row's depth.
   */
  start?: ReactNode
  /**
   * Content under the row's line, inside the row (`div.kui-list-detail`): an editor for the row (a
   * comment's text, its status, a reply field), replies. Presses and keys in it are its own: they
   * neither select nor activate the row, open its menu or start a drag. The row's line is then
   * `div.kui-list-line`, and `rowHeight` is the line's height.
   */
  detail?: ReactNode
  /** The heading the row is listed under (`ListBoxProps.groups`, by its key). */
  group?: string
  /**
   * What kind of row it is when a list holds two (layers and objects): `data-kind`. With
   * `selection="multiple"` a run or an added row stays within one kind (a press on a row of another
   * kind selects it alone), and a pointer drag carries the selected rows of its kind.
   */
  kind?: string
  /** Not selectable, skipped by the keys; drawn muted (`aria-disabled`). */
  disabled?: boolean
  /** `aria-current`: the row that is the current one in a sequence (`'step'`: a history's state). */
  current?: boolean | 'step' | 'location' | 'page'
  /** A `TreeView` row's level, from 0 (the default): it is indented by `indent` px per level. */
  depth?: number
  /**
   * A `TreeView` row with children: `true` open, `false` closed (the rows under it, of a greater
   * depth, are not drawn). Leave it out for a row without children.
   */
  expanded?: boolean
  /** Whether the row can be dragged (`onDragStart`, `pointerDrag`); the list's `draggable` by default. */
  draggable?: boolean
  /** The row's tooltip. */
  title?: string
  className?: string
  /**
   * Drawn muted (`data-muted`): its label, icon and `lead` in the muted text colour (a hidden
   * object, an unused item). It is still selectable.
   */
  muted?: boolean
  /** Classes on the label's element (`kui-list-label`): a test that clicks the name finds it. */
  labelClassName?: string
  style?: CSSProperties
  testId?: string
  /** A `TreeView` toggle's test id; `${testId}-toggle` by default. */
  toggleTestId?: string
  /** `data-kit-ui-id` on a `TreeView` row's toggle. */
  toggleUiId?: string
  /**
   * The text a rename starts from when it is not `text` (the accessible name and type-ahead stay
   * `text`): a file's name without its path, a layer's name without its count.
   */
  renameText?: string
  /** `data-kit-ui-id` on the row. */
  uiId?: string
  /** `data-*` attributes on the row, named without the prefix: `{ name: 'Cube' }` is `data-name="Cube"`. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
}

/** A heading rows are listed under (`ListBoxProps.groups`): Recently Used, a category, a page. */
export type ListGroup = {
  /** What rows name in their `group`. */
  key: string
  /** The heading's text or content. */
  label: ReactNode
  /** Its accessible name when `label` is not a string. */
  text?: string
  /**
   * The group folds: `true` open, `false` folded (its rows are not drawn, and the keys pass them).
   * Leave it out for a heading that does not fold. The heading is then a button
   * (`button.kui-list-heading-toggle`, `aria-expanded`).
   */
  expanded?: boolean
  /** Content at the heading's end: a count. */
  trailing?: ReactNode
  className?: string
  /** On the group's element (`div.kui-list-group`, `role="group"`); the heading's is `${testId}-heading`, its toggle's `${testId}-toggle`. */
  testId?: string
  /** `data-*` on the group's element, named without the prefix. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
}

/** Where a drop lands: on the row (`inside`), or in the gap above or below it. */
export type ListDropPosition = 'before' | 'after' | 'inside'

/** A drop's target: a row's key and where on it, or `key: null` for the list's empty space. */
export type ListDropTarget = { key: string | null; position: ListDropPosition }

/**
 * Where a drag is over, before the kit's `resolveDrop`: the row (`null`: the list's empty space),
 * the position `dropPositions` gives there, and how far down the row the pointer is (0 its top, 1
 * its bottom).
 */
export type ListDropOver = ListDropTarget & { fraction: number }

/** A pointer drag of rows (`pointerDrag`): the rows it carries, the row it started from, and the pointer event now. */
export type ListPointerDrag = {
  /** The rows moving, in the order `pointerDrag.keys` gave (by default the selection's). */
  keys: string[]
  /** The row the press was on. */
  from: string
  /** The pointer event now (at a drop, the release: `altKey` for a copy). */
  event: PointerEvent
}

/**
 * How a pointer drag of rows ended (`ListPointerDragOptions.onEnd`'s second argument): the rows, the
 * point it was let go of, the element under it (`null` when cancelled), so a kit can take rows let
 * go outside the list (on its canvas) itself.
 */
export type ListDragEnd = { keys: string[]; from: string; x: number; y: number; element: Element | null; cancelled: boolean }

/** Dragging rows with the pointer rather than the platform's drag and drop (`ListBoxProps.pointerDrag`). */
export type ListPointerDragOptions = {
  /** What a drag from `key` carries; by default the selected rows (of its `kind`) when `key` is one of them, else `key` alone. */
  keys?: (key: string) => readonly string[]
  /** Whether the rows may land at `target` (after `resolveDrop`). Without it every target takes them; a row that is moving is never one. */
  canDrop?: (target: ListDropTarget, drag: ListPointerDrag) => boolean
  /** The rows let go at `target`; called before `onEnd`, so the kit's drag state is still there. */
  onDrop: (target: ListDropTarget, drag: ListPointerDrag) => void
  /** The press became a drag (past `threshold`). */
  onStart?: (drag: ListPointerDrag) => void
  /**
   * The drag ended: `dropped` false when it was let go where nothing takes it, cancelled with Escape, or the window lost the focus.
   * Called last, after `onDrop` (a kit clears its drag state here).
   */
  onEnd?: (dropped: boolean, end: ListDragEnd) => void
  /**
   * A CSS selector inside a row (`'.design-grip'`, `'[data-drag-handle]'`): only a press on it
   * starts a drag; a press elsewhere on the row selects as a click does. Any press by default.
   */
  handle?: string
  /** How far the pointer moves before a press is a drag, px; 4 by default. */
  threshold?: number
  /** Held near the top or bottom edge of the box that scrolls (the list, or the nearest one around it: a panel) it scrolls; true by default. */
  autoScroll?: boolean
  /** How long the pointer is held at an edge before it scrolls, ms (0 by default): a quick drop on an edge row does not scroll. */
  scrollDelay?: number
  /** A floating copy under the pointer while dragging (`div.kui-list-drag-preview`, `${testId}-drag-preview`): the rows moving, their count. */
  preview?: (drag: ListPointerDrag) => ReactNode
  /**
   * The other rows move aside while dragging (a slide list): the moving rows stand where they would
   * land (`data-dragging`), and the target carries `data-drop` but no line is drawn. Aims at where
   * the rows stood when the drag began. A drop `inside` a row moves nothing aside.
   */
  live?: boolean
}

/** How a selection changed: one row alone, a row added or taken away, a run, every row, none. */
export type ListSelectHow = 'replace' | 'toggle' | 'range' | 'all' | 'clear'

/** What a `ListBox` or `TreeView` lets a kit do through `handle`. */
export type ListHandle = {
  /** The active row: the focused one (`focus="rows"`) or the one `aria-activedescendant` names. */
  active: () => string | null
  /** Makes `key` the active row and scrolls it into view (with `focus="rows"` the row takes the focus if the list has it). */
  setActive: (key: string | null) => void
  /** Gives the list the keyboard: its active row, or the list itself with `focus="list"`. */
  focus: () => void
  /** Scrolls `key` into view (drawing it first in a `virtual` list). */
  scrollTo: (key: string) => void
}

export type ListBoxProps = {
  /** The rows, in display order. */
  rows: readonly ListRow[]
  /** The list's accessible name. */
  label: string
  /** `single` (the default): one row at a time; `multiple`: Ctrl/Cmd and Shift add rows; `none`: rows are not selected. */
  selection?: 'single' | 'multiple' | 'none'
  /** The selected rows' keys, when the kit holds them (with `onSelect`). */
  selected?: readonly string[]
  /** The rows selected first, when the list holds its own selection. */
  defaultSelected?: readonly string[]
  /**
   * The selection a click or a key asks for: `keys` in display order (or in click order, with
   * `selectionOrder="click"`), `key` the row it started from (`null` for `clear`), `how` the
   * gesture, so a kit with its own "extend" can map it.
   */
  onSelect?: (keys: string[], detail: { key: string | null; how: ListSelectHow }) => void
  /**
   * With `multiple`: what Shift adds. `range` (the default) selects the run from the last row
   * clicked; `toggle` adds or removes the row, as Ctrl/Cmd do (editors where Shift extends).
   */
  shiftSelect?: 'range' | 'toggle'
  /**
   * The order `onSelect` gives the keys in: `display` (the default, the rows' order) or `click`
   * (the order they were added in: a row Ctrl/Cmd adds goes last, a run goes from the row it began
   * at to the row it ends at), for an editor where the first chosen is the key object.
   */
  selectionOrder?: 'display' | 'click'
  /**
   * Whether the arrows select the row they move to (the default). `false`: they move the focus
   * only, and Space or Enter selects the row, as a click does: a list whose rows apply something
   * when chosen (a swatch, a style, a font). A double-click still activates.
   */
  selectionFollowsFocus?: boolean
  /** A double-click or Enter on a row: open it, apply it, step to it. */
  onActivate?: (key: string, event: ReactMouseEvent | ReactKeyboardEvent) => void
  /** A right-click on a row (an unselected row is selected first) or the Context Menu key; open your `ContextMenu` at the event's point. */
  onContextMenu?: (key: string, event: ReactMouseEvent | ReactKeyboardEvent) => void
  /**
   * Whether a right-click on an unselected row selects it before `onContextMenu` (the default).
   * `false`: the selection stays as it is (the row becomes the active one); the kit decides, as an
   * editor whose menu acts on the row under the pointer does.
   */
  contextMenuSelects?: boolean
  /**
   * A press on a row leaves the keyboard where it was (the canvas, a field), as a panel next to
   * the work does: the row is selected and becomes the active one, but takes no focus. Presses on
   * controls in a row, and the rename field, still take it. Off by default.
   */
  keepFocus?: boolean
  /**
   * The row that held the keyboard left the list (deleted, folded under its parent, filtered out)
   * and the focus went with it (to the page). The kit gives the keyboard where it belongs (its
   * canvas; `handle.focus()` for the row that took its place: the next one, or the one before it at
   * the end, unless the kit made another row active). Called once the handle knows the rows drawn
   * now, so `handle.focus()` works right inside it. Without it the focus stays on the page.
   */
  onFocusLost?: (key: string) => void
  /**
   * The part of the name a rename selects as it opens, `[start, end]` in the text (`renameStem`
   * keeps a file's extension out); the whole name by default.
   */
  renameSelect?: (text: string, key: string) => readonly [number, number]
  /** The row being renamed in place (a `RenameField` in its label), when the kit says so. */
  renaming?: string | null
  /** The rename's end: the text on Enter or a blur, `null` on Escape. Set `renaming` back to `null`. */
  onRename?: (key: string, text: string | null) => void
  /** F2 on a row: the kit starts its rename (sets `renaming`), as it does on its own Rename command. */
  onRenameRequest?: (key: string) => void
  /** The rename field's test id. */
  renameTestId?: string
  /** The rename field's accessible name; "Rename" by default. */
  renameLabel?: string
  /** The list's own keys (arrows, Home, End, Enter, F2, Ctrl/Cmd+A, type-ahead). `false` leaves every key to the kit. */
  keys?: boolean
  /**
   * Keys (`KeyboardEvent.key`; `' '` is Space) the list leaves to the page: it neither acts on them
   * nor stops them, so an editor's shortcut hears them (Space pans the canvas). None by default.
   */
  pageKeys?: readonly string[]
  /**
   * What holds the keyboard. `rows` (the default): the rows, one of them in the Tab order (a roving
   * tab stop). `list`: the list element itself (`tabIndex=0`), naming its active row with
   * `aria-activedescendant` (`data-active` on the row); a click on a row leaves the focus on the
   * list, so `document.activeElement` is the list.
   */
  focus?: 'rows' | 'list'
  /** The active row (focused, or named by `aria-activedescendant`), when the kit holds it (with `onActiveChange`). */
  active?: string | null
  /** The active row first, when the list holds it. */
  defaultActive?: string | null
  /** The active row changed: an arrow, a click, the pointer (in a `SuggestionList`), a row leaving the list. */
  onActiveChange?: (key: string | null) => void
  /** Up past the last row goes to the first, and Down past the first to the last. */
  wrap?: boolean
  /** Typing letters moves to the next row whose text starts with them. Off by default. */
  typeAhead?: boolean
  /**
   * Headings the rows are listed under, by key (rows name theirs in `group`). A heading shows where
   * a run of rows of its group begins; a group with `expanded` folds (`onGroupToggle`). Rows and
   * headings are in `div.kui-list-group` elements (`role="group"`). With `virtual` (and
   * `rowHeight`), only the headings and rows in view are drawn (a heading is `groupHeight` tall).
   */
  groups?: readonly ListGroup[]
  /** With `groups` and `virtual`: a heading's height, px; `rowHeight` by default. */
  groupHeight?: number
  /**
   * The keys fold groups: Left on a row of an open foldable group folds it and moves the focus to
   * its heading's toggle; on the toggle, Left folds, Right unfolds (Enter and Space press it), and
   * Down and Up go on to the rows. In a list whose focus stays elsewhere (`SuggestionList`) the kit
   * folds groups itself (`onGroupToggle`).
   */
  foldKeys?: boolean
  /** A foldable heading pressed: the kit sets the group's `expanded`. Without it the list folds groups itself. */
  onGroupToggle?: (key: string, expanded: boolean) => void
  /**
   * With `rowHeight`: only the rows in view are drawn (and a few around them), so a list of
   * thousands scrolls as one of tens. Give the list a height (`style`, `className`). Rows carry
   * `aria-setsize` and `aria-posinset`.
   */
  virtual?: boolean
  /** Whether rows can be dragged (`onDragStart`, `pointerDrag`); a row's own `draggable` wins. With `pointerDrag`, true by default. */
  draggable?: boolean
  /** A row's drag starts: put the kit's data on `event.dataTransfer`. */
  onDragStart?: (key: string, event: ReactDragEvent) => void
  /** A drag the list let go of (dropped anywhere or cancelled). */
  onDragEnd?: (key: string, event: ReactDragEvent) => void
  /**
   * Where a drop may land: `inside` rows only (the default: into a bin, onto a parent), `between`
   * rows (reordering), or `any` (the top and bottom quarters between, the middle inside).
   */
  dropPositions?: 'inside' | 'between' | 'any'
  /**
   * Where a drag over a row really lands, or `null` for nowhere: an item's folder (the folder is
   * marked `data-drop="inside"`, not the item), a place that depends on the row's kind (a layer
   * takes `inside`, an object only `before` and `after`). Before `canDrop`; both drag kinds.
   */
  resolveDrop?: (over: ListDropOver) => ListDropTarget | null
  /** Whether what is dragged may drop at `target` (read `event.dataTransfer.types`). Without it, nothing drops. */
  canDrop?: (target: ListDropTarget, event: ReactDragEvent) => boolean
  /** A drop at `target`: read the kit's data from `event.dataTransfer`. */
  onDrop?: (target: ListDropTarget, event: ReactDragEvent) => void
  /**
   * Rows dragged with the pointer (down, move, up) instead of the platform's drag and drop: every
   * browser and a test's mouse drive it alike, and the drop is the kit's own (`onDrop` gets the
   * keys). The moving rows and the list carry `data-dragging`, the target `data-drop`; the click
   * after a drag is not a click; Escape cancels. A press with Shift or Ctrl/Cmd selects, it does not drag.
   */
  pointerDrag?: ListPointerDragOptions
  /** A press on the list's empty space clears the selection. */
  clearOnBackground?: boolean
  onBackgroundClick?: (event: ReactMouseEvent) => void
  onBackgroundDoubleClick?: (event: ReactMouseEvent) => void
  onBackgroundContextMenu?: (event: ReactMouseEvent) => void
  /** Every row's height in px (dense, fixed-height lists); without it, at least 24px and as tall as its content. */
  rowHeight?: number
  /**
   * With `rowHeight`: the distance from one row's top to the next one's, px, when it is more than
   * `rowHeight` (a layers panel's 32 px rows 38 px apart). The gap belongs to the row above it: a
   * pointer drag over the gap aims at that row (no drop zone of its own), and `virtual` counts it.
   */
  rowPitch?: number
  /** What shows when there are no rows. */
  empty?: ReactNode
  /** No row can be selected, focused or dragged; drawn muted. */
  disabled?: boolean
  /** Keys pressed in the list, before its own; `preventDefault` keeps the list from acting. */
  onKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void
  /** Reaches the list: `focus()`, the active row, `scrollTo`. */
  handle?: Ref<ListHandle>
  /** The list element's id (with `focus="list"` its rows' ids are `${id}-${index}`). */
  id?: string
  className?: string
  style?: CSSProperties
  testId?: string
  /** `data-kit-ui-id` on the list. */
  uiId?: string
  /** `data-*` on the list element, named without the prefix: `{ panel: 'project' }` is `data-panel="project"`. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
  /** The pointer came onto a row (its key), or left the list (`null`): a preview, a hover card. */
  onHover?: (key: string | null) => void
  /** The list scrolled: a `ColumnHeader` over it follows its `scrollLeft`. */
  onScroll?: (event: ReactUIEvent<HTMLDivElement>) => void
}

export type TreeViewProps = ListBoxProps & {
  /**
   * A toggle's press, or Right on a closed row and Left on an open one: the kit sets the row's
   * `expanded`. `deep` is true for an Alt-press on the toggle (open or close every row under it
   * too). Without it the tree opens and closes rows itself (Alt: the rows under it too).
   */
  onToggle?: (key: string, expanded: boolean, detail: { deep: boolean }) => void
  /** The indent per level in px; 14 by default. */
  indent?: number
}

/** A flat list of rows of which one or several are selected (`role="listbox"`). */
export function ListBox({ onActivate, handle, ...props }: ListBoxProps) {
  // Only React events reach `onActivate` here (the rows' own keys and clicks).
  return <SelectableList {...props} onActivate={onActivate as Inner['onActivate']} handle={handle as Ref<InnerHandle> | undefined} tree={false} />
}

/** A list of rows in a hierarchy, each level indented, rows with children opening and closing (`role="tree"`). */
export function TreeView({ onActivate, handle, ...props }: TreeViewProps) {
  return <SelectableList {...props} onActivate={onActivate as Inner['onActivate']} handle={handle as Ref<InnerHandle> | undefined} tree />
}

/** A key event from React or from the page (a kit's own listener). */
type AnyKeyEvent = ReactKeyboardEvent<Element> | KeyboardEvent
type AnyEvent = AnyKeyEvent | ReactMouseEvent<Element> | MouseEvent

type Inner = Omit<TreeViewProps, 'onActivate' | 'focus' | 'handle'> & {
  tree: boolean
  focus?: 'rows' | 'list' | 'none'
  onActivate?: (key: string, event: AnyEvent) => void
  handle?: Ref<InnerHandle>
  /** A click activates (a suggestion), not a double-click. */
  activateOnClick?: boolean
  /** Escape, when the list takes it (a suggestion list with `onClose`). */
  onEscape?: (event: AnyKeyEvent) => void
  tabActivates?: boolean
  homeEnd?: boolean
  resetKey?: unknown
  keysFrom?: 'window' | RefObject<HTMLElement | null>
}

type InnerHandle = ListHandle & {
  handleKey: (event: AnyKeyEvent) => boolean
  move: (by: number) => void
  activate: (event?: AnyEvent) => boolean
  optionId: (key: string) => string | undefined
}

function textOf(row: ListRow): string {
  return row.text ?? (typeof row.label === 'string' ? row.label : '')
}

/**
 * For `renameSelect`: the name without its extension (`Intro.mp4` selects `Intro`); a name with no
 * dot after its first character is selected whole.
 */
export function renameStem(text: string): readonly [number, number] {
  const dot = text.lastIndexOf('.')
  return [0, dot > 0 ? dot : text.length]
}

function dataAttributes(data: ListRow['data']): Record<string, string | number | boolean | undefined> | undefined {
  if (!data) return undefined
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [`data-${name}`, value]))
}

/** Whether a press inside a row landed on a control of its own (an eye, a field) or in its `detail`, not on the row. */
function onControl(target: EventTarget, row: Element): boolean {
  const control = target instanceof Element ? target.closest('button, input, select, textarea, a[href], [data-list-control], .kui-list-detail') : null
  return control != null && control !== row && row.contains(control)
}

/** A press on a field keeps its own focus; a press anywhere else in a suggestion list leaves the keyboard where it is. */
const TAKES_FOCUS = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'

function SelectableList({
  rows,
  label,
  selection = 'single',
  selected: held,
  defaultSelected,
  onSelect,
  shiftSelect = 'range',
  selectionOrder = 'display',
  selectionFollowsFocus = true,
  onActivate,
  onContextMenu,
  contextMenuSelects = true,
  keepFocus = false,
  onFocusLost,
  renameSelect,
  pageKeys,
  renaming,
  onRename,
  onRenameRequest,
  renameTestId,
  renameLabel,
  keys = true,
  focus: mode = 'rows',
  active: heldActive,
  defaultActive,
  onActiveChange,
  wrap = false,
  typeAhead = false,
  groups,
  onGroupToggle,
  groupHeight,
  foldKeys = false,
  virtual = false,
  draggable,
  onDragStart,
  onDragEnd,
  dropPositions = 'inside',
  resolveDrop,
  canDrop,
  onDrop,
  pointerDrag,
  clearOnBackground,
  onBackgroundClick,
  onBackgroundDoubleClick,
  onBackgroundContextMenu,
  rowHeight,
  rowPitch,
  empty,
  disabled,
  onKeyDown,
  handle,
  id,
  className,
  style,
  testId,
  uiId,
  data,
  onHover,
  onScroll,
  tree,
  onToggle,
  indent = 14,
  activateOnClick = false,
  onEscape,
  tabActivates = false,
  homeEnd = mode !== 'none',
  resetKey,
  keysFrom,
}: Inner) {
  const t = useStrings()
  const ownId = useId()
  const baseId = id ?? `kui-list${ownId.replace(/[^A-Za-z0-9_-]/g, '')}`
  const [own, setOwn] = useState<readonly string[]>(defaultSelected ?? [])
  const chosen = held ?? own
  const chosenSet = useMemo(() => new Set(chosen), [chosen])
  const [ownOpen, setOwnOpen] = useState<Readonly<Record<string, boolean>>>({})
  const openOf = (row: ListRow) => (onToggle ? row.expanded : (ownOpen[row.key] ?? row.expanded))
  const [ownFolds, setOwnFolds] = useState<Readonly<Record<string, boolean>>>({})
  const groupOf = useMemo(() => new Map((groups ?? []).map((group) => [group.key, group])), [groups])
  const groupOpen = (group: ListGroup) => (onGroupToggle ? group.expanded : (ownFolds[group.key] ?? group.expanded))
  const rowIndex = useMemo(() => new Map(rows.map((row, index) => [row.key, index])), [rows])
  const kindOf = (key: string) => {
    const at = rowIndex.get(key)
    return at === undefined ? undefined : rows[at].kind
  }
  // The rows drawn: a tree's rows under a closed row are not, nor the rows of a folded group.
  const treeShown = useMemo(() => {
    if (!tree) return rows
    const out: ListRow[] = []
    let hiddenBelow = Number.POSITIVE_INFINITY
    for (const row of rows) {
      const depth = row.depth ?? 0
      if (depth > hiddenBelow) continue
      hiddenBelow = Number.POSITIVE_INFINITY
      out.push(row)
      if (openOf(row) === false) hiddenBelow = depth
    }
    return out
    // openOf reads onToggle and ownOpen.
  }, [rows, tree, onToggle, ownOpen])
  const { shown, segments } = useMemo(() => {
    if (!groups?.length) return { shown: treeShown, segments: null }
    const runs: { group: ListGroup | undefined; key: string; rows: ListRow[] }[] = []
    let run: (typeof runs)[number] | null = null
    for (const row of treeShown) {
      const group = row.group === undefined ? undefined : groupOf.get(row.group)
      if (!run || run.group !== group) {
        run = { group, key: `${group?.key ?? ''}:${runs.length}`, rows: [] }
        runs.push(run)
      }
      if (group && groupOpen(group) === false) continue
      run.rows.push(row)
    }
    return { shown: runs.flatMap((one) => one.rows), segments: runs }
    // groupOpen reads onGroupToggle and ownFolds.
  }, [treeShown, groups, groupOf, onGroupToggle, ownFolds])

  const [ownActive, setOwnActive] = useState<string | null>(defaultActive ?? null)
  const activeKey = heldActive !== undefined ? heldActive : ownActive
  const activeNow = useRef(activeKey)
  activeNow.current = activeKey
  /** The row the list itself made active last (the keys, the pointer): the kit handing it back is not scrolled to again. */
  const ownSet = useRef<string | null | undefined>(undefined)
  const setActive = (key: string | null) => {
    ownSet.current = key
    if (heldActive === undefined) setOwnActive(key)
    if (key !== activeNow.current) {
      activeNow.current = key
      onActiveChange?.(key)
    }
  }
  const anchor = useRef<string | null>(null)
  const rowElements = useRef(new Map<string, HTMLDivElement>())
  const list = useRef<HTMLDivElement>(null)
  /** The row holding the keyboard (`focus="rows"`), to tell the kit when it leaves the list with it (`onFocusLost`). */
  const focusedRow = useRef<string | null>(null)
  const typed = useRef({ text: '', at: 0 })
  const [drop, setDrop] = useState<ListDropTarget | null>(null)
  // What is typed in the rename field, for the row it was typed for. A rename starts from the
  // row's text, in the field's first render (so the field takes the focus with the name in it,
  // selected), also for a row that is drawn only after `renaming` names it.
  const [renameEdit, setRenameEdit] = useState<{ key: string; text: string } | null>(null)
  const renamingRow = renaming != null ? rows.find((row) => row.key === renaming) : undefined
  const renameText = renameEdit !== null && renameEdit.key === renaming ? renameEdit.text : renamingRow ? (renamingRow.renameText ?? textOf(renamingRow)) : ''
  const setRenameText = (text: string) => {
    if (renaming != null) setRenameEdit({ key: renaming, text })
  }
  useLayoutEffect(() => {
    setRenameEdit(null)
  }, [renaming])

  const usable = (row: ListRow | undefined) => row !== undefined && !row.disabled && !disabled
  // The row that holds the tab stop: the active one while it is drawn, else the first selected, else the first usable.
  const stop = (shown.find((row) => row.key === activeKey && usable(row)) ?? shown.find((row) => chosenSet.has(row.key) && usable(row)) ?? shown.find(usable))?.key
  // A list that leaves the focus elsewhere always has an active row while it has usable rows: the
  // first, again whenever `resetKey` changes (what is typed) or the active row leaves.
  const lastReset = useRef(resetKey)
  useLayoutEffect(() => {
    if (mode !== 'none') return
    const reset = !Object.is(lastReset.current, resetKey)
    lastReset.current = resetKey
    const valid = activeKey != null && shown.some((row) => row.key === activeKey && usable(row))
    if (reset || !valid) {
      const first = shown.find(usable)?.key ?? null
      if (first !== activeKey || (reset && first !== null)) {
        setActive(first)
        if (first !== null && reset) scrollToKey(first)
      }
    }
  })

  // Only the rows in view are drawn, with room kept above and below them.
  const isVirtual = Boolean(virtual && rowHeight)
  const [view, setView] = useState({ top: 0, height: 0 })
  useLayoutEffect(() => {
    const element = list.current
    if (!isVirtual || !element) return undefined
    const measure = () => setView((was) => (was.top === element.scrollTop && was.height === element.clientHeight ? was : { top: element.scrollTop, height: element.clientHeight }))
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(element)
    return () => observer?.disconnect()
  }, [isVirtual])
  // A row's pitch: its height and the gap under it (`rowPitch`).
  const pitch = rowHeight !== undefined && rowPitch !== undefined && rowPitch > rowHeight ? rowPitch : undefined
  const step = pitch ?? rowHeight ?? 24
  const viewHeight = view.height || 600
  const first = isVirtual && !segments ? Math.max(0, Math.floor(view.top / step) - 6) : 0
  const last = isVirtual && !segments ? Math.min(shown.length, Math.ceil((view.top + viewHeight) / step) + 6) : shown.length
  // A virtual list with groups: each run's heading and rows stacked, and the part of each in view.
  const headHeight = groupHeight ?? rowHeight ?? 24
  const grouped = useMemo(() => {
    if (!isVirtual || !segments) return null
    let top = 0
    const rowTop = new Map<string, number>()
    const parts = segments.map((run) => {
      const head = run.group ? headHeight : 0
      const start = top
      run.rows.forEach((row, index) => rowTop.set(row.key, start + head + index * step))
      top += head + run.rows.length * step
      return { run, top: start, head, end: top }
    })
    return { parts, total: top, rowTop }
  }, [isVirtual, segments, headHeight, step])
  const window_ = { low: view.top - 6 * step, high: view.top + viewHeight + 6 * step }
  const parts = grouped
    ? grouped.parts
        .filter((part) => part.end > window_.low && part.top < window_.high)
        .map((part) => {
          const rowsTop = part.top + part.head
          const from = Math.max(0, Math.min(part.run.rows.length, Math.floor((window_.low - rowsTop) / step)))
          const to = Math.max(from, Math.min(part.run.rows.length, Math.ceil((window_.high - rowsTop) / step)))
          return { ...part, from, to }
        })
    : null
  const drawn = parts ? parts.flatMap((part) => part.run.rows.slice(part.from, part.to)) : isVirtual ? shown.slice(first, last) : shown
  /** Where a row's top is in a virtual list. */
  const rowTopOf = (key: string, at: number) => grouped?.rowTop.get(key) ?? at * step
  const indexInShown = useMemo(() => new Map(shown.map((row, index) => [row.key, index])), [shown])
  // The row with the keyboard left the list, and the focus went to the page with it: the kit's turn.
  const focusLost = useRef(onFocusLost)
  focusLost.current = onFocusLost
  // The rows as drawn last, for the neighbour of a row that left (`handle.focus()` goes there).
  const lastShown = useRef<readonly string[]>([])
  const lost = useRef<{ key: string; tell: boolean } | null>(null)
  const neighbour = useRef<string | null>(null)
  useLayoutEffect(() => {
    const key = focusedRow.current
    const before = lastShown.current
    lastShown.current = shown.map((row) => row.key)
    if (key === null || indexInShown.has(key)) return
    const element = rowElements.current.get(key)
    if (element?.isConnected) return
    focusedRow.current = null
    // The row that took its place: the next one still shown, else the one before it.
    const at = before.indexOf(key)
    const still = (one: string | undefined) => one !== undefined && indexInShown.has(one) && usable(shown[indexInShown.get(one) as number])
    neighbour.current = null
    if (at >= 0) {
      for (let next = at + 1; next < before.length && neighbour.current === null; next += 1) if (still(before[next])) neighbour.current = before[next]
      for (let next = at - 1; next >= 0 && neighbour.current === null; next -= 1) if (still(before[next])) neighbour.current = before[next]
    }
    const now = document.activeElement
    // Told once the list's handle knows the rows drawn now (it is set after this effect).
    lost.current = { key, tell: now === null || now === document.body || now === document.documentElement }
  })

  const pendingFocus = useRef<string | null>(null)
  useLayoutEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    const element = rowElements.current.get(key)
    if (!element) return
    pendingFocus.current = null
    element.focus({ preventScroll: true })
  })
  const scrollToKey = (key: string) => {
    const element = list.current
    const at = indexInShown.get(key)
    if (isVirtual && element && at !== undefined) {
      const height = element.clientHeight || viewHeight
      const rowTop = rowTopOf(key, at)
      let top = element.scrollTop
      if (rowTop < top) top = rowTop
      else if (rowTop + step > top + height) top = rowTop + step - height
      if (top !== element.scrollTop) element.scrollTop = top
      setView({ top, height: element.clientHeight })
      return
    }
    rowElements.current.get(key)?.scrollIntoView?.({ block: 'nearest' })
  }
  const focusRow = (key: string) => {
    if (mode === 'list') {
      list.current?.focus({ preventScroll: true })
      scrollToKey(key)
      return
    }
    if (mode === 'none') {
      scrollToKey(key)
      return
    }
    const element = rowElements.current.get(key)
    if (element) {
      element.focus({ preventScroll: true })
      element.scrollIntoView?.({ block: 'nearest' })
    } else {
      pendingFocus.current = key
      scrollToKey(key)
    }
  }
  const goTo = (key: string) => {
    setActive(key)
    focusRow(key)
  }
  // A row the kit makes active (an engine picking the function under the caret) is scrolled into
  // view, as one the keys move to is.
  useLayoutEffect(() => {
    if (heldActive === undefined || heldActive === null || heldActive === ownSet.current) return
    scrollToKey(heldActive)
  }, [heldActive])

  const choose = (keys: string[], key: string | null, how: ListSelectHow) => {
    if (selection === 'none') return
    let next: string[]
    if (selectionOrder === 'click') next = [...new Set(keys)]
    else {
      const ordered = shown.filter((row) => keys.includes(row.key)).map((row) => row.key)
      // Selected rows that are not drawn (under a closed row) stay as they were for a toggle.
      const rest = how === 'toggle' ? keys.filter((one) => !ordered.includes(one)) : []
      next = [...ordered, ...rest]
    }
    if (held === undefined) setOwn(next)
    onSelect?.(next, { key, how })
  }
  /** The usable rows from `from` to `to`, in that direction (of `to`'s kind when rows have kinds). */
  const range = (from: string | null, to: string) => {
    const a = shown.findIndex((row) => row.key === from)
    const b = shown.findIndex((row) => row.key === to)
    if (a < 0) return [to]
    const kind = kindOf(to)
    const run = shown.slice(Math.min(a, b), Math.max(a, b) + 1).filter((row) => usable(row) && row.kind === kind).map((row) => row.key)
    return a > b ? run.reverse() : run
  }
  const selectBy = (key: string, gesture: { toggle: boolean; extend: boolean }) => {
    const kind = kindOf(key)
    // A row of another kind than the selection's is selected alone.
    const clash = kind !== undefined && chosen.some((one) => kindOf(one) !== kind)
    if (selection === 'multiple' && gesture.extend && shiftSelect === 'range' && !clash) {
      choose(range(anchor.current, key), key, 'range')
      return
    }
    anchor.current = key
    if (selection === 'multiple' && (gesture.toggle || gesture.extend) && !clash) {
      choose(chosenSet.has(key) ? chosen.filter((one) => one !== key) : [...chosen, key], key, 'toggle')
      return
    }
    choose([key], key, 'replace')
  }
  const toggle = (row: ListRow, open: boolean, deep = false) => {
    if (onToggle) {
      onToggle(row.key, open, { deep })
      return
    }
    setOwnOpen((was) => {
      const next = { ...was, [row.key]: open }
      if (deep) {
        const at = rows.indexOf(row)
        const depth = row.depth ?? 0
        for (let index = at + 1; index < rows.length && (rows[index].depth ?? 0) > depth; index += 1) if (rows[index].expanded !== undefined) next[rows[index].key] = open
      }
      return next
    })
  }
  const toggleGroup = (group: ListGroup) => {
    const open = groupOpen(group) === false
    if (onGroupToggle) onGroupToggle(group.key, open)
    else setOwnFolds((was) => ({ ...was, [group.key]: open }))
  }

  /** `foldKeys`: the stops in order, foldable headings among the rows. */
  const foldStops = (): ({ heading: string } | { row: ListRow })[] =>
    (segments ?? []).flatMap((run) => [...(run.group && groupOpen(run.group) !== undefined ? [{ heading: run.group.key }] : []), ...run.rows.filter(usable).map((row) => ({ row }))])
  /** The foldable heading the arrows reach next from the row `key`, before any row, if there is one. */
  const headingBetween = (key: string, by: 1 | -1): string | null => {
    const stops = foldStops()
    const at = stops.findIndex((stop) => 'row' in stop && stop.row.key === key)
    const next = at < 0 ? undefined : stops[at + by]
    return next && 'heading' in next ? next.heading : null
  }
  /** A heading's toggle to focus once it is drawn (after a fold). */
  const pendingHeading = useRef<string | null>(null)
  const headingToggle = (key: string) => [...(list.current?.querySelectorAll<HTMLElement>('.kui-list-heading-toggle') ?? [])].find((one) => one.dataset.groupKey === key)
  const focusHeading = (key: string) => {
    pendingHeading.current = key
    const toggle = headingToggle(key)
    if (toggle) {
      pendingHeading.current = null
      toggle.focus({ preventScroll: true })
      toggle.scrollIntoView?.({ block: 'nearest' })
    }
  }
  useLayoutEffect(() => {
    const key = pendingHeading.current
    if (key === null) return
    pendingHeading.current = null
    headingToggle(key)?.focus({ preventScroll: true })
  })
  /** The arrows landing on the row `key` from a heading: as an arrow from a row would. */
  const arriveAt = (key: string) => {
    goTo(key)
    if (selection === 'none' || !selectionFollowsFocus) return
    anchor.current = key
    choose([key], key, 'replace')
  }
  /** A foldable heading's keys (`foldKeys`): Left folds, Right unfolds, Down and Up go on. */
  const headingKeys = (group: ListGroup, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const open = groupOpen(group)
    const stops = foldStops()
    const at = stops.findIndex((stop) => 'heading' in stop && stop.heading === group.key)
    const step = (by: 1 | -1) => {
      const next = stops[at + by]
      if (!next) return
      if ('heading' in next) focusHeading(next.heading)
      else arriveAt(next.row.key)
    }
    if (event.key === 'ArrowLeft' && open === true) toggleGroup(group)
    else if (event.key === 'ArrowRight' && open === false) toggleGroup(group)
    else if (event.key === 'ArrowDown') step(1)
    else if (event.key === 'ArrowUp') step(-1)
    else return
    event.preventDefault()
    event.stopPropagation()
  }

  const rowClick = (row: ListRow, event: ReactMouseEvent<HTMLDivElement>) => {
    if (swallowClick.current) {
      swallowClick.current = false
      return
    }
    if (!usable(row) || onControl(event.target, event.currentTarget)) return
    setActive(row.key)
    if (mode === 'list' && !keepFocus) list.current?.focus({ preventScroll: true })
    selectBy(row.key, { toggle: event.ctrlKey || event.metaKey, extend: event.shiftKey })
    if (activateOnClick) onActivate?.(row.key, event)
  }

  /** The list's answer to a key, for the row `key` (the active one): whether it took the key. */
  const keyAction = (event: AnyKeyEvent, key: string | null): boolean => {
    const at = key === null ? -1 : (indexInShown.get(key) ?? -1)
    const current = at >= 0 ? shown[at] : undefined
    const mod = event.ctrlKey || event.metaKey
    const moveTo = (index: number): boolean => {
      const target = shown[index]
      if (!target) return false
      event.preventDefault()
      goTo(target.key)
      if (selection === 'none' || !selectionFollowsFocus) return true
      if (selection === 'multiple' && event.shiftKey && shiftSelect === 'range') choose(range(anchor.current ?? key ?? target.key, target.key), target.key, 'range')
      else if (selection === 'multiple' && mod) return true
      else {
        anchor.current = target.key
        choose([target.key], target.key, 'replace')
      }
      return true
    }
    const stepFrom = (from: number, by: number) => {
      for (let index = from + by; index >= 0 && index < shown.length; index += by) if (usable(shown[index])) return index
      if (!wrap) return -1
      for (let index = by > 0 ? 0 : shown.length - 1; index >= 0 && index < shown.length && index !== from; index += by) if (usable(shown[index])) return index
      return -1
    }
    const firstUsable = () => stepFrom(-1, 1)
    const lastUsable = () => {
      for (let index = shown.length - 1; index >= 0; index -= 1) if (usable(shown[index])) return index
      return -1
    }
    const page = () => Math.max(1, Math.floor((list.current?.clientHeight || 240) / step) - 1)
    const pageFrom = (by: number) => {
      let index = at < 0 ? (by > 0 ? -1 : shown.length) : at
      let target = -1
      for (let moved = 0; moved < page(); moved += 1) {
        const next = (() => {
          for (let probe = index + Math.sign(by); probe >= 0 && probe < shown.length; probe += Math.sign(by)) if (usable(shown[probe])) return probe
          return -1
        })()
        if (next < 0) break
        index = next
        target = next
      }
      return target
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (mode === 'none' && (event.altKey || mod || (event.shiftKey && selection !== 'multiple'))) return false
      const by = event.key === 'ArrowDown' ? 1 : -1
      // With `foldKeys`, a foldable heading between this row and the next is a stop of its own.
      if (foldKeys && mode !== 'none' && current && !event.shiftKey) {
        const heading = headingBetween(current.key, by)
        if (heading) {
          event.preventDefault()
          focusHeading(heading)
          return true
        }
      }
      return moveTo(current ? stepFrom(at, by) : by > 0 ? firstUsable() : lastUsable())
    }
    if (event.key === 'Home' || event.key === 'End') {
      if (!homeEnd) return false
      return moveTo(event.key === 'Home' ? firstUsable() : lastUsable())
    }
    if ((event.key === 'PageDown' || event.key === 'PageUp') && mode !== 'rows') {
      const to = pageFrom(event.key === 'PageDown' ? 1 : -1)
      // A list that leaves the keyboard elsewhere keeps its page keys at its ends too (the
      // document under it would scroll).
      if (to < 0 && mode === 'none' && shown.some(usable)) {
        event.preventDefault()
        return true
      }
      return moveTo(to)
    }
    if (event.key === 'Escape') {
      if (!onEscape) return false
      event.preventDefault()
      onEscape(event)
      return true
    }
    if (!current) return false
    if (event.key === 'ArrowRight' && tree && mode !== 'none') {
      event.preventDefault()
      if (openOf(current) === false) toggle(current, true)
      else if (openOf(current) === true) {
        const child = shown[at + 1]
        if (child && (child.depth ?? 0) > (current.depth ?? 0) && usable(child)) moveTo(at + 1)
      }
      return true
    }
    if (event.key === 'ArrowLeft' && foldKeys && !tree && mode !== 'none' && current.group !== undefined) {
      const group = groupOf.get(current.group)
      if (!group || groupOpen(group) !== true) return false
      event.preventDefault()
      toggleGroup(group)
      focusHeading(group.key)
      return true
    }
    if (event.key === 'ArrowLeft' && tree && mode !== 'none') {
      event.preventDefault()
      if (openOf(current) === true) toggle(current, false)
      else {
        const depth = current.depth ?? 0
        for (let index = at - 1; index >= 0; index -= 1)
          if ((shown[index].depth ?? 0) < depth) {
            if (usable(shown[index])) moveTo(index)
            break
          }
      }
      return true
    }
    if (event.key === 'Enter' || (event.key === 'Tab' && tabActivates && !event.shiftKey && !mod && !event.altKey && mode === 'none')) {
      if (!selectionFollowsFocus && selection !== 'none' && event.key === 'Enter') {
        event.preventDefault()
        if (usable(current)) selectBy(current.key, { toggle: mod, extend: event.shiftKey })
        return true
      }
      if (!onActivate) return false
      event.preventDefault()
      if (usable(current)) onActivate(current.key, event)
      return true
    }
    if (mode === 'none') return false
    if (event.key === ' ' && selection !== 'none') {
      event.preventDefault()
      selectBy(current.key, { toggle: mod, extend: event.shiftKey })
      return true
    }
    if (event.key === 'F2' && onRenameRequest) {
      event.preventDefault()
      onRenameRequest(current.key)
      return true
    }
    if ((event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) && onContextMenu) {
      event.preventDefault()
      if ('nativeEvent' in event) onContextMenu(current.key, event)
      return true
    }
    if (mod && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'a' && selection === 'multiple') {
      event.preventDefault()
      choose(
        shown.filter((row) => usable(row) && (current.kind === undefined || row.kind === current.kind)).map((row) => row.key),
        null,
        'all',
      )
      return true
    }
    if (typeAhead && event.key.length === 1 && !mod && !event.altKey && event.key !== ' ') {
      const now = event.timeStamp || Date.now()
      const text = now - typed.current.at < 700 ? typed.current.text + event.key.toLowerCase() : event.key.toLowerCase()
      typed.current = { text, at: now }
      const order = [...shown.slice(at + (text.length === 1 ? 1 : 0)), ...shown.slice(0, at + (text.length === 1 ? 1 : 0))]
      const found = order.find((one) => usable(one) && textOf(one).toLowerCase().startsWith(text))
      if (found) return moveTo(shown.indexOf(found))
    }
    return false
  }
  const composing = (event: AnyKeyEvent) => ('nativeEvent' in event ? event.nativeEvent.isComposing : event.isComposing) || event.keyCode === 229
  const rowKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !keys || disabled || composing(event) || pageKeys?.includes(event.key)) return
    let key: string | null
    if (mode === 'list') {
      // Keys typed into a row's own field or button are theirs.
      if (event.target !== event.currentTarget) return
      key = shown.some((row) => row.key === activeKey) ? activeKey : (stop ?? null)
    } else if (mode === 'rows') {
      const row = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('.kui-list-row') : null
      if (!row || row !== event.target) return
      key = row.dataset.key ?? ''
    } else return
    // A key the list used is its own: an editor's shortcuts on the page around it do not hear it.
    if (keyAction(event, key)) event.stopPropagation()
  }
  const handleKey = (event: AnyKeyEvent): boolean => {
    if (!keys || disabled || composing(event) || event.defaultPrevented || pageKeys?.includes(event.key)) return false
    const took = keyAction(event, activeKey)
    if (took) event.stopPropagation()
    return took
  }
  const latestKeys = useRef(handleKey)
  latestKeys.current = handleKey
  // A list that leaves the keyboard elsewhere hears the keys where the kit says.
  useEffect(() => {
    if (!keysFrom || mode !== 'none') return undefined
    const target = keysFrom === 'window' ? window : keysFrom.current
    if (!target) return undefined
    const capture = keysFrom === 'window'
    const listener = (event: Event) => {
      latestKeys.current(event as KeyboardEvent)
    }
    target.addEventListener('keydown', listener, capture)
    return () => target.removeEventListener('keydown', listener, capture)
  }, [keysFrom, mode])
  const optionId = (key: string) => {
    const at = rowIndex.get(key)
    return at === undefined ? undefined : `${baseId}-${at}`
  }
  // The field the keys come from names the list and its active row.
  useLayoutEffect(() => {
    if (!keysFrom || keysFrom === 'window') return
    const element = keysFrom.current
    if (!element) return
    element.setAttribute('aria-controls', baseId)
    const named = activeKey === null ? undefined : optionId(activeKey)
    if (named) element.setAttribute('aria-activedescendant', named)
    else element.removeAttribute('aria-activedescendant')
  })
  useEffect(() => {
    if (!keysFrom || keysFrom === 'window') return undefined
    const element = keysFrom.current
    return () => {
      element?.removeAttribute('aria-activedescendant')
      element?.removeAttribute('aria-controls')
    }
  }, [keysFrom])

  useImperativeHandle(handle, () => ({
    active: () => activeNow.current,
    setActive: (key) => {
      setActive(key)
      if (key !== null) {
        if (mode === 'rows' && list.current?.contains(document.activeElement)) focusRow(key)
        else scrollToKey(key)
      }
    },
    focus: () => {
      if (mode === 'list') list.current?.focus({ preventScroll: true })
      else if (mode === 'rows') {
        // Just after the row with the keyboard left: its neighbour, unless the active row is drawn.
        const next = neighbour.current
        neighbour.current = null
        const activeShown = activeKey !== null && shown.some((row) => row.key === activeKey && usable(row))
        const target = !activeShown && next !== null && indexInShown.has(next) ? next : stop
        if (target !== undefined) focusRow(target)
      }
    },
    scrollTo: scrollToKey,
    handleKey,
    move: (by) => {
      const at = activeKey === null ? -1 : (indexInShown.get(activeKey) ?? -1)
      const usableRows = shown.map((row, index) => (usable(row) ? index : -1)).filter((index) => index >= 0)
      if (!usableRows.length) return
      const from = usableRows.indexOf(at)
      let to = from < 0 ? (by > 0 ? 0 : usableRows.length - 1) : from + by
      if (wrap) to = ((to % usableRows.length) + usableRows.length) % usableRows.length
      else to = Math.max(0, Math.min(usableRows.length - 1, to))
      goTo(shown[usableRows[to]].key)
    },
    activate: (event) => {
      const row = activeKey === null ? undefined : shown.find((one) => one.key === activeKey)
      if (!row || !usable(row) || !onActivate) return false
      onActivate(row.key, event ?? new KeyboardEvent('keydown', { key: 'Enter' }))
      return true
    },
    optionId,
  }))
  // `onFocusLost`, after the handle above holds this render's rows.
  useLayoutEffect(() => {
    const was = lost.current
    lost.current = null
    if (was?.tell) focusLost.current?.(was.key)
  })

  // Drops: where on a row the pointer is, by the row's height.
  const fractionAt = (clientY: number, element: Element) => {
    const box = element.getBoundingClientRect()
    return box.height > 0 ? Math.max(0, Math.min(1, (clientY - box.top) / box.height)) : 0.5
  }
  const positionFor = (fraction: number): ListDropPosition => {
    if (dropPositions === 'inside') return 'inside'
    if (dropPositions === 'between') return fraction < 0.5 ? 'before' : 'after'
    return fraction < 0.25 ? 'before' : fraction > 0.75 ? 'after' : 'inside'
  }
  /** The target a drag over `key` at `fraction` lands on, after the kit's `resolveDrop`. */
  const targetOf = (key: string | null, fraction: number): ListDropTarget | null => {
    const over: ListDropOver = { key, position: key === null ? 'inside' : positionFor(fraction), fraction }
    if (!resolveDrop) return { key: over.key, position: over.position }
    return resolveDrop(over)
  }
  const over = (target: ListDropTarget | null, event: ReactDragEvent<HTMLElement>) => {
    if (disabled || !target || !canDrop?.(target, event)) {
      if (drop) setDrop(null)
      return false
    }
    event.preventDefault()
    if (drop?.key !== target.key || drop.position !== target.position) setDrop(target)
    return true
  }
  // A drag that leaves the list or ends anywhere takes its mark with it.
  useEffect(() => {
    if (!drop || pointerDrag) return undefined
    const clear = () => setDrop(null)
    window.addEventListener('dragend', clear, true)
    window.addEventListener('drop', clear, true)
    return () => {
      window.removeEventListener('dragend', clear, true)
      window.removeEventListener('drop', clear, true)
    }
  }, [drop, pointerDrag])

  // Pointer drags: the press, then past the threshold a drag whose target follows the pointer.
  const [dragging, setDragging] = useState<readonly string[] | null>(null)
  /** Where the pointer is while dragging, and its last event (for `pointerDrag.preview`). */
  const [dragAt, setDragAt] = useState<{ x: number; y: number; event: PointerEvent; from: string } | null>(null)
  /** Each drawn row's top and pitch in the list's content when a live drag began. */
  const liveSlots = useRef<Map<string, { top: number; height: number }> | null>(null)
  const draggingSet = useMemo(() => new Set(dragging ?? []), [dragging])
  // A live drag: how far each drawn row moves for the order the drop would give.
  const liveShift = new Map<string, number>()
  const slotsNow = liveSlots.current
  if (dragging && slotsNow && drop && drop.position !== 'inside') {
    const ordered = [...slotsNow.keys()]
    const others = ordered.filter((key) => !draggingSet.has(key))
    const moving = ordered.filter((key) => draggingSet.has(key))
    let insert = drop.key === null ? others.length : others.indexOf(drop.key)
    if (insert < 0) insert = others.length
    else if (drop.key !== null && drop.position === 'after') insert += 1
    const order = [...others.slice(0, insert), ...moving, ...others.slice(insert)]
    let top = slotsNow.get(ordered[0])?.top ?? 0
    for (const key of order) {
      const slot = slotsNow.get(key)
      if (!slot) continue
      if (top !== slot.top) liveShift.set(key, top - slot.top)
      top += slot.height
    }
  }
  const swallowClick = useRef(false)
  const endPress = useRef<(() => void) | null>(null)
  useEffect(() => () => endPress.current?.(), [])
  const latestDrag = useRef({ pointerDrag, targetOf, selection, chosen })
  latestDrag.current = { pointerDrag, targetOf, selection, chosen }
  const canPointerDrag = (row: ListRow) => Boolean(pointerDrag) && !disabled && !row.disabled && (row.draggable ?? draggable ?? true)
  const pointerOver = (x: number, y: number): { key: string | null; fraction: number } | null => {
    const element = list.current
    if (!element) return null
    const box = element.getBoundingClientRect()
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null
    // A live drag moves the rows aside: it aims at where they stood when it began.
    const slots = liveSlots.current
    if (slots) {
      const content = y - box.top + element.scrollTop
      for (const [key, slot] of slots) if (content >= slot.top && content < slot.top + slot.height) return { key, fraction: (content - slot.top) / slot.height }
      return { key: null, fraction: 0.5 }
    }
    for (const [key, row] of rowElements.current) {
      const rect = row.getBoundingClientRect()
      // With `rowPitch` the gap under a row is the row's.
      const height = pitch !== undefined && !row.hasAttribute('data-detail') ? Math.max(rect.height, pitch) : rect.height
      if (y >= rect.top && y < rect.top + height && height > 0) return { key, fraction: (y - rect.top) / height }
    }
    return { key: null, fraction: 0.5 }
  }
  const startPress = (row: ListRow, event: ReactPointerEvent<HTMLDivElement>) => {
    const options = pointerDrag
    if (!options || event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey || !canPointerDrag(row) || renaming === row.key) return
    // `handle`: only a press on it drags (it may be a control of the row's own); else not on a control.
    const grip = options.handle && event.target instanceof Element ? event.target.closest(options.handle) : null
    if (options.handle ? !(grip && event.currentTarget.contains(grip)) : onControl(event.target, event.currentTarget)) return
    endPress.current?.()
    const pointer = event.pointerId
    const x0 = event.clientX
    const y0 = event.clientY
    let moving: string[] | null = null
    let target: ListDropTarget | null = null
    let at = { x: x0, y: y0 }
    let frame = 0
    const carry = () => {
      const now = latestDrag.current
      const own = now.pointerDrag?.keys?.(row.key)
      if (own) return [...own]
      const kind = row.kind
      if (now.selection !== 'none' && now.chosen.includes(row.key)) return now.chosen.filter((one) => kindOf(one) === kind)
      return [row.key]
    }
    const dragOf = (pointerEvent: PointerEvent): ListPointerDrag => ({ keys: moving ?? [row.key], from: row.key, event: pointerEvent })
    const aim = (pointerEvent: PointerEvent) => {
      const now = latestDrag.current
      const found = pointerOver(pointerEvent.clientX, pointerEvent.clientY)
      let next = found ? now.targetOf(found.key, found.fraction) : null
      if (next && next.key !== null && moving?.includes(next.key)) next = null
      if (next && now.pointerDrag?.canDrop && !now.pointerDrag.canDrop(next, dragOf(pointerEvent))) next = null
      target = next
      setDrop((was) => (was?.key === next?.key && was?.position === next?.position ? was : next))
    }
    // Since when the pointer has been in an edge's band (`scrollDelay`).
    let edgeSince = 0
    const scrollStep = () => {
      frame = 0
      const element = list.current
      if (!moving || !element || latestDrag.current.pointerDrag?.autoScroll === false) return
      // The box that scrolls: the list, or the nearest one around it (a panel's body).
      let scroller: HTMLElement | null = element
      while (scroller && scroller.scrollHeight <= scroller.clientHeight) scroller = scroller.parentElement
      if (!scroller) return
      const box = scroller.getBoundingClientRect()
      const zone = Math.min(24, box.height / 4)
      const by = at.y < box.top + zone ? -Math.ceil((box.top + zone - at.y) / 2) : at.y > box.bottom - zone ? Math.ceil((at.y - (box.bottom - zone)) / 2) : 0
      if (!by || zone < 4) {
        edgeSince = 0
        return
      }
      const delay = latestDrag.current.pointerDrag?.scrollDelay ?? 0
      const now = Date.now()
      if (!edgeSince) edgeSince = now
      if (now - edgeSince < delay) {
        frame = requestAnimationFrame(scrollStep)
        return
      }
      const before = scroller.scrollTop
      scroller.scrollTop = before + by
      if (scroller.scrollTop === before) return
      if (isVirtual && scroller === element) setView({ top: element.scrollTop, height: element.clientHeight })
      frame = requestAnimationFrame(scrollStep)
    }
    const finish = () => {
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('pointercancel', onCancel, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('blur', onCancel)
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      endPress.current = null
    }
    const end = (dropped: boolean, cancelled: boolean) => {
      setDrop(null)
      setDragging(null)
      setDragAt(null)
      liveSlots.current = null
      // The click that follows the release is the drag's end, not a click.
      swallowClick.current = true
      setTimeout(() => {
        swallowClick.current = false
      }, 0)
      // What is under the pointer, past the floating preview.
      let element: Element | null = null
      if (!cancelled && typeof document !== 'undefined' && typeof document.elementsFromPoint === 'function') element = document.elementsFromPoint(at.x, at.y).find((one) => !one.closest('.kui-list-drag-preview')) ?? null
      else if (!cancelled && typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') element = document.elementFromPoint(at.x, at.y)
      latestDrag.current.pointerDrag?.onEnd?.(dropped, { keys: moving ?? [row.key], from: row.key, x: at.x, y: at.y, element, cancelled })
    }
    function onMove(pointerEvent: PointerEvent) {
      if (pointerEvent.pointerId !== pointer) return
      at = { x: pointerEvent.clientX, y: pointerEvent.clientY }
      if (!moving) {
        if (Math.hypot(at.x - x0, at.y - y0) < (latestDrag.current.pointerDrag?.threshold ?? 4)) return
        moving = carry()
        setDragging(moving)
        if (latestDrag.current.pointerDrag?.live && list.current) {
          const element = list.current
          const base = element.getBoundingClientRect().top - element.scrollTop
          const slots = new Map<string, { top: number; height: number }>()
          for (const [key, one] of rowElements.current) {
            const rect = one.getBoundingClientRect()
            slots.set(key, { top: rect.top - base, height: pitch !== undefined && !one.hasAttribute('data-detail') ? Math.max(rect.height, pitch) : rect.height })
          }
          liveSlots.current = new Map([...slots].sort((a, b) => a[1].top - b[1].top))
        }
        latestDrag.current.pointerDrag?.onStart?.(dragOf(pointerEvent))
      }
      pointerEvent.preventDefault()
      if (latestDrag.current.pointerDrag?.preview) setDragAt({ x: at.x, y: at.y, event: pointerEvent, from: row.key })
      aim(pointerEvent)
      if (!frame) frame = requestAnimationFrame(scrollStep)
    }
    function onUp(pointerEvent: PointerEvent) {
      if (pointerEvent.pointerId !== pointer) return
      finish()
      if (!moving) return
      at = { x: pointerEvent.clientX, y: pointerEvent.clientY }
      aim(pointerEvent)
      const landing = target
      // The drop first, then the end: a kit that clears its drag in `onEnd` still has it in `onDrop`.
      try {
        if (landing) latestDrag.current.pointerDrag?.onDrop(landing, dragOf(pointerEvent))
      } finally {
        end(landing !== null, false)
      }
    }
    function onCancel() {
      finish()
      if (moving) end(false, true)
    }
    function onKey(keyEvent: KeyboardEvent) {
      if (keyEvent.key !== 'Escape' || !moving) return
      keyEvent.preventDefault()
      keyEvent.stopPropagation()
      onCancel()
    }
    window.addEventListener('pointermove', onMove, true)
    window.addEventListener('pointerup', onUp, true)
    window.addEventListener('pointercancel', onCancel, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('blur', onCancel)
    endPress.current = finish
  }

  const lastPointer = useRef<{ x: number; y: number } | null>(null)
  /** A press on the list is under way: the focus it gives the list is not a Tab into it. */
  const pressing = useRef(false)
  const background = (event: ReactMouseEvent) => event.target === event.currentTarget || (event.target instanceof Element && (event.target.classList.contains('kui-list-empty') || event.target.classList.contains('kui-list-spacer')))
  const stopDrawn = stop !== undefined && drawn.some((row) => row.key === stop)
  const listTabIndex = mode === 'list' ? (disabled ? -1 : 0) : mode === 'rows' && isVirtual && !stopDrawn && stop !== undefined && !disabled ? 0 : undefined
  const named = mode !== 'rows'
  const activeShown = activeKey !== null && indexInShown.has(activeKey) ? activeKey : mode === 'list' ? (stop ?? null) : null

  const drawRow = (row: ListRow) => {
    const isSelected = selection !== 'none' && chosenSet.has(row.key)
    const isActive = named && activeShown === row.key
    const open = tree ? openOf(row) : undefined
    const depth = row.depth ?? 0
    const canDrag = !pointerDrag && !disabled && !row.disabled && (row.draggable ?? draggable ?? false) && Boolean(onDragStart)
    const Icon = row.icon
    const text = textOf(row)
    const isRenaming = renaming != null && renaming === row.key && Boolean(onRename)
    const dropHere = drop && drop.key === row.key ? drop.position : undefined
    const hasDetail = row.detail !== undefined && row.detail !== null
    const hasStart = row.start !== undefined && row.start !== null
    const height = rowHeight === undefined ? undefined : rowHeight
    const at = indexInShown.get(row.key) ?? 0
    const toggleButton = tree ? (
      open === undefined ? (
        <span className="kui-list-toggle-space" aria-hidden="true" />
      ) : (
        <button
          type="button"
          className="kui-list-toggle"
          tabIndex={-1}
          aria-expanded={open}
          aria-label={t(open ? 'listCollapse' : 'listExpand', { label: text }).trim()}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation()
            toggle(row, !open, event.altKey)
          }}
          onDoubleClick={(event) => event.stopPropagation()}
          data-testid={row.toggleTestId ?? (row.testId ? `${row.testId}-toggle` : undefined)}
          data-kit-ui-id={row.toggleUiId}
          // With keepFocus the toggle leaves the keyboard where it was too.
          onMouseDown={keepFocus ? (event) => event.preventDefault() : undefined}
        >
          <ChevronRightIcon size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      )
    ) : null
    const labelElement = (
      <span className={row.labelClassName ? `kui-list-label ${row.labelClassName}` : 'kui-list-label'}>
        {isRenaming ? (
          <RenameField
            value={renameText}
            label={renameLabel ?? t('listRename')}
            onChange={setRenameText}
            selection={renameSelect ? renameSelect(renameText, row.key) : undefined}
            onDone={(commit) => {
              const back = list.current?.contains(document.activeElement)
              onRename?.(row.key, commit ? renameText : null)
              // The keyboard goes back to the row it was renaming (a press elsewhere keeps it there).
              if (back) (mode === 'list' ? list.current : rowElements.current.get(row.key))?.focus({ preventScroll: true })
            }}
            testId={renameTestId}
          />
        ) : (
          row.label
        )}
      </span>
    )
    const line = (
      <>
        {hasStart ? <span className="kui-list-start">{row.start}</span> : null}
        {hasStart && tree ? <span className="kui-list-indent" style={{ width: depth * indent }} aria-hidden="true" /> : null}
        {toggleButton}
        {Icon ? <Icon className="kui-list-icon" size={14} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
        {row.lead !== undefined && row.lead !== null ? <span className="kui-list-lead">{row.lead}</span> : null}
        {row.description !== undefined && row.description !== null ? (
          <span className="kui-list-body">
            {labelElement}
            <span className="kui-list-description">{row.description}</span>
          </span>
        ) : (
          labelElement
        )}
        {row.shortcut !== undefined && row.shortcut !== null ? <kbd className="kui-list-shortcut">{row.shortcut}</kbd> : null}
        {row.trailing !== undefined && row.trailing !== null ? <span className="kui-list-trailing">{row.trailing}</span> : null}
      </>
    )
    const indentStyle = tree && !hasStart ? { paddingInlineStart: 4 + depth * indent } : null
    return (
      <div
        key={row.key}
        ref={(element) => {
          if (element) rowElements.current.set(row.key, element)
          else rowElements.current.delete(row.key)
        }}
        id={named ? optionId(row.key) : undefined}
        className={row.className ? `kui-list-row ${row.className}` : 'kui-list-row'}
        role={tree ? 'treeitem' : 'option'}
        data-key={row.key}
        aria-selected={selection === 'none' ? (named ? isActive : undefined) : isSelected}
        aria-disabled={row.disabled || disabled || undefined}
        aria-level={tree ? depth + 1 : undefined}
        aria-expanded={tree ? open : undefined}
        aria-current={row.current === true ? 'true' : row.current || undefined}
        aria-label={typeof row.label === 'string' || !row.text ? undefined : row.text}
        aria-setsize={isVirtual ? shown.length : undefined}
        aria-posinset={isVirtual ? at + 1 : undefined}
        tabIndex={mode === 'rows' ? (!disabled && row.key === stop ? 0 : -1) : undefined}
        title={row.title}
        data-selected={isSelected || undefined}
        data-active={isActive || undefined}
        data-muted={row.muted || undefined}
        data-drop={dropHere}
        data-kind={row.kind}
        data-detail={hasDetail || undefined}
        data-dragging={draggingSet.has(row.key) || undefined}
        style={{ ...row.style, ...(hasDetail ? null : indentStyle), ...(height === undefined || hasDetail ? null : { height }), ...(pitch !== undefined && !hasDetail ? { marginBottom: pitch - (rowHeight ?? 0) } : null), ...(liveShift.has(row.key) ? { transform: `translateY(${liveShift.get(row.key)}px)` } : null) }}
        draggable={canDrag || undefined}
        onFocus={(event) => {
          if (event.target !== event.currentTarget) return
          focusedRow.current = row.key
          neighbour.current = null
          setActive(row.key)
        }}
        onBlur={(event) => {
          if (event.target !== event.currentTarget) return
          // A row removed with the focus in it may blur on its way out: only a row still there lets go.
          const element = event.currentTarget
          const key = row.key
          queueMicrotask(() => {
            if (element.isConnected && focusedRow.current === key) focusedRow.current = null
          })
        }}
        onPointerEnter={onHover ? () => onHover(row.key) : undefined}
        onPointerMove={
          mode === 'none'
            ? (event) => {
                // Only a pointer that moves takes the active row: a list scrolled by the keys under a still pointer keeps theirs.
                const was = lastPointer.current
                lastPointer.current = { x: event.clientX, y: event.clientY }
                if (was && was.x === event.clientX && was.y === event.clientY) return
                if (usable(row) && activeNow.current !== row.key) setActive(row.key)
              }
            : undefined
        }
        onPointerDown={pointerDrag ? (event) => startPress(row, event) : undefined}
        onMouseDown={(event) => {
          // Shift-click selects a run; it should not select the page's text.
          if (event.shiftKey && selection === 'multiple') event.preventDefault()
          // keepFocus: the row takes no focus (a control in it, or the rename field, still does).
          else if (keepFocus && !isRenaming && !onControl(event.target, event.currentTarget)) event.preventDefault()
        }}
        onClick={(event) => rowClick(row, event)}
        onDoubleClick={(event) => {
          if (activateOnClick || !usable(row) || onControl(event.target, event.currentTarget) || isRenaming) return
          onActivate?.(row.key, event)
        }}
        onContextMenu={(event) => {
          if (!onContextMenu || onControl(event.target, event.currentTarget) || isRenaming) return
          if (contextMenuSelects && usable(row) && !chosenSet.has(row.key)) {
            anchor.current = row.key
            choose([row.key], row.key, 'replace')
          }
          setActive(row.key)
          // The kit's menu, not the browser's.
          event.preventDefault()
          onContextMenu(row.key, event)
        }}
        onDragStart={(event) => {
          if (!canDrag) return
          onDragStart?.(row.key, event)
        }}
        onDragEnd={(event) => {
          setDrop(null)
          onDragEnd?.(row.key, event)
        }}
        onDragOver={(event) => {
          event.stopPropagation()
          over(targetOf(row.key, fractionAt(event.clientY, event.currentTarget)), event)
        }}
        onDrop={(event) => {
          event.stopPropagation()
          const target = targetOf(row.key, fractionAt(event.clientY, event.currentTarget))
          setDrop(null)
          if (disabled || !target || !canDrop?.(target, event)) return
          event.preventDefault()
          onDrop?.(target, event)
        }}
        data-testid={row.testId}
        data-kit-ui-id={row.uiId}
        {...dataAttributes(row.data)}
      >
        {hasDetail ? (
          <>
            <div className="kui-list-line" style={{ ...indentStyle, ...(height === undefined ? null : { height }) }}>
              {line}
            </div>
            <div className="kui-list-detail">{row.detail}</div>
          </>
        ) : (
          line
        )}
      </div>
    )
  }

  const drawGroup = (run: NonNullable<typeof segments>[number], slice?: { from: number; to: number }) => {
    const group = run.group
    // A virtual list draws the rows of the run in view, with room kept for the others.
    const rowsOf = () =>
      slice ? (
        <>
          {slice.from > 0 ? <div className="kui-list-spacer" aria-hidden="true" style={{ height: slice.from * step }} /> : null}
          {run.rows.slice(slice.from, slice.to).map(drawRow)}
          {slice.to < run.rows.length ? <div className="kui-list-spacer" aria-hidden="true" style={{ height: (run.rows.length - slice.to) * step }} /> : null}
        </>
      ) : (
        run.rows.map(drawRow)
      )
    if (!group) return slice ? <Fragment key={`run-${run.key}`}>{rowsOf()}</Fragment> : run.rows.map(drawRow)
    const open = groupOpen(group)
    const headingId = `${baseId}-group-${run.key.replace(/[^A-Za-z0-9_-]/g, '_')}`
    return (
      <div key={`group-${run.key}`} className={group.className ? `kui-list-group ${group.className}` : 'kui-list-group'} role="group" aria-labelledby={headingId} data-key={group.key} data-folded={open === false || undefined} data-testid={group.testId} {...dataAttributes(group.data)}>
        <div className="kui-list-heading" id={headingId} aria-label={typeof group.label === 'string' || !group.text ? undefined : group.text} style={slice ? { height: headHeight, boxSizing: 'border-box' } : undefined} data-testid={group.testId ? `${group.testId}-heading` : undefined}>
          {open === undefined ? (
            <span className="kui-list-heading-label">{group.label}</span>
          ) : (
            <button
              type="button"
              className="kui-list-heading-toggle"
              tabIndex={-1}
              aria-expanded={open}
              disabled={disabled}
              data-group-key={group.key}
              onClick={(event) => {
                event.stopPropagation()
                toggleGroup(group)
              }}
              onKeyDown={foldKeys ? (event) => headingKeys(group, event) : undefined}
              data-testid={group.testId ? `${group.testId}-toggle` : undefined}
            >
              <ChevronRightIcon className="kui-list-heading-chevron" size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
              <span className="kui-list-heading-label">{group.label}</span>
            </button>
          )}
          {group.trailing !== undefined && group.trailing !== null ? <span className="kui-list-trailing">{group.trailing}</span> : null}
        </div>
        {rowsOf()}
      </div>
    )
  }

  return (
    <div
      ref={list}
      id={named || id !== undefined ? baseId : undefined}
      className={className ? `kui-list ${className}` : 'kui-list'}
      role={tree ? 'tree' : 'listbox'}
      aria-label={label}
      aria-multiselectable={selection === 'multiple' || undefined}
      aria-disabled={disabled || undefined}
      aria-activedescendant={mode === 'list' && activeShown !== null ? optionId(activeShown) : undefined}
      tabIndex={listTabIndex}
      data-tree={tree || undefined}
      data-disabled={disabled || undefined}
      data-drop={drop && drop.key === null ? drop.position : undefined}
      data-row-height={rowHeight === undefined ? undefined : true}
      data-focus={mode === 'rows' ? undefined : mode}
      data-virtual={isVirtual || undefined}
      data-dragging={dragging ? (pointerDrag?.live ? 'live' : true) : undefined}
      style={rowHeight === undefined ? style : ({ ...style, '--kui-list-row-height': `${rowHeight}px` } as CSSProperties)}
      onKeyDown={rowKeys}
      onFocus={(event) => {
        if (event.target !== event.currentTarget) return
        // A virtual list whose tab stop is not drawn takes the Tab, and gives it to that row.
        if (mode === 'rows' && stop !== undefined && !pressing.current) focusRow(stop)
        else if (mode === 'list' && activeKey === null && stop !== undefined) setActive(stop)
      }}
      onScroll={
        isVirtual || onScroll
          ? (event) => {
              const element = event.currentTarget
              if (isVirtual) setView({ top: element.scrollTop, height: element.clientHeight })
              onScroll?.(event)
            }
          : undefined
      }
      onMouseDown={
        mode === 'none'
          ? (event) => {
              // The list never takes the keyboard: it stays in the field or the document.
              if (!(event.target instanceof Element && event.target.closest(TAKES_FOCUS))) event.preventDefault()
            }
          : listTabIndex !== undefined && mode === 'rows'
            ? () => {
                pressing.current = true
                setTimeout(() => {
                  pressing.current = false
                }, 0)
              }
            : undefined
      }
      onClick={(event) => {
        if (swallowClick.current) {
          swallowClick.current = false
          return
        }
        if (!background(event)) return
        if (clearOnBackground && !disabled && chosen.length) choose([], null, 'clear')
        onBackgroundClick?.(event)
      }}
      onDoubleClick={(event) => {
        if (background(event)) onBackgroundDoubleClick?.(event)
      }}
      onContextMenu={(event) => {
        if (!background(event) || !onBackgroundContextMenu) return
        // The kit's menu, not the browser's.
        event.preventDefault()
        onBackgroundContextMenu(event)
      }}
      onDragOver={(event) => {
        if (background(event)) over(targetOf(null, 0.5), event)
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDrop(null)
      }}
      onDrop={(event) => {
        if (!background(event)) return
        const target = targetOf(null, 0.5)
        if (!target || !canDrop?.(target, event)) return
        event.preventDefault()
        setDrop(null)
        onDrop?.(target, event)
      }}
      onPointerLeave={
        onHover || mode === 'none'
          ? () => {
              lastPointer.current = null
              onHover?.(null)
            }
          : undefined
      }
      {...dataAttributes(data)}
      data-testid={testId}
      data-kit-ui-id={uiId}
    >
      {grouped && parts ? (
        <>
          <div className="kui-list-spacer" aria-hidden="true" style={{ height: parts[0]?.top ?? grouped.total }} />
          {parts.map((part) => drawGroup(part.run, part))}
          {parts.length ? <div className="kui-list-spacer" aria-hidden="true" style={{ height: grouped.total - parts[parts.length - 1].end }} /> : null}
        </>
      ) : (
        <>
          {isVirtual ? <div className="kui-list-spacer" aria-hidden="true" style={{ height: first * step }} /> : null}
          {segments ? segments.map((run) => drawGroup(run)) : drawn.map(drawRow)}
          {isVirtual ? <div className="kui-list-spacer" aria-hidden="true" style={{ height: (shown.length - last) * step }} /> : null}
        </>
      )}
      {shown.length === 0 && empty !== undefined && !segments?.length ? <div className="kui-list-empty">{empty}</div> : null}
      {dragging && dragAt && pointerDrag?.preview ? (
        <LayerPortal>
          <div className="kui-list-drag-preview" aria-hidden="true" style={{ left: dragAt.x + 12, top: dragAt.y + 12 }} data-testid={testId ? `${testId}-drag-preview` : undefined}>
            {pointerDrag.preview({ keys: [...dragging], from: dragAt.from, event: dragAt.event })}
          </div>
        </LayerPortal>
      ) : null}
    </div>
  )
}

/** What a `SuggestionList` lets the kit do through `handle`: forward the keys of its field or document. */
export type SuggestionListHandle = {
  /**
   * A key pressed where the keyboard is (the kit's field, its canvas): Up and Down (PageUp,
   * PageDown; Home and End with `homeEnd`) move the active row, Enter (Tab with `tabActivates`)
   * activates it, Escape closes the list (`onClose`). Answers whether the list took the key; a key
   * it took is prevented and goes no further.
   */
  handleKey: (event: ReactKeyboardEvent<Element> | KeyboardEvent) => boolean
  /** The active row's key. */
  active: () => string | null
  /** Makes `key` the active row, scrolled into view. */
  setActive: (key: string | null) => void
  /** Moves the active row by `by` usable rows (wrapping with `wrap`). */
  move: (by: number) => void
  /** Activates the active row (as Enter does); false when there is none or it is disabled. */
  activate: () => boolean
  /** The element id of the row `key` (for the field's `aria-activedescendant`). */
  optionId: (key: string) => string | undefined
}

/** What activated a suggestion: the click, or the key (forwarded or heard from `keysFrom`). */
export type SuggestionEvent = ReactKeyboardEvent<Element> | KeyboardEvent | ReactMouseEvent<Element> | MouseEvent

export type SuggestionListProps = {
  /** The rows, in display order: icon, label, `description`, `shortcut`, `trailing` actions, `group`, `testId`, `data`. */
  rows: readonly ListRow[]
  /** The list's accessible name. */
  label: string
  /** A row chosen: a click, or Enter (Tab with `tabActivates`) on the active row. Disabled rows are never activated. */
  onActivate: (key: string, event: SuggestionEvent) => void
  /**
   * Escape (forwarded, from `keysFrom`, or heard by the layer stack when it is anchored) and, when
   * anchored, a press outside the list and its anchor element. Without it the list does not take
   * Escape.
   */
  onClose?: (reason: 'escape' | 'outside') => void
  /** The active row, when the kit holds it (with `onActiveChange`). */
  active?: string | null
  /** The active row first; by default the first usable row. */
  defaultActive?: string | null
  /** The active row changed: a key, the pointer moving over a row, the rows changing. */
  onActiveChange?: (key: string | null) => void
  /** A value whose change makes the first usable row active again: the text typed. */
  resetKey?: unknown
  /**
   * Where the list hears keys by itself while it is drawn: `window` (in the capture phase, before
   * the editor's own keys: a canvas that keeps the caret), or the kit's field (a ref), which then
   * also gets `aria-controls` and `aria-activedescendant`. Without it, forward keys through
   * `handle.handleKey`.
   */
  keysFrom?: 'window' | RefObject<HTMLElement | null>
  /** `handleKey`, `move`, `activate`, `active`, `setActive`, `optionId`. */
  handle?: Ref<SuggestionListHandle>
  /** Down past the last row goes to the first, Up past the first to the last. */
  wrap?: boolean
  /** Tab activates the active row too (completions). */
  tabActivates?: boolean
  /** Home and End move to the first and last row (off by default: in a field they move the caret). */
  homeEnd?: boolean
  /** Headings the rows are listed under, by key (rows name theirs in `group`); a group with `expanded` folds. */
  groups?: readonly ListGroup[]
  /** A foldable heading pressed; without it the list folds groups itself. */
  onGroupToggle?: (key: string, expanded: boolean) => void
  /**
   * Where it opens: beside an element, a ref, or a point (`{ left, top, right, bottom }` in the
   * window, the caret's box). It is then drawn at the end of the page (`LayerPortal`), on the layer
   * stack, in a panel (`div.kui-suggestion-panel`, `${testId}-panel`) that flips and stays in the
   * window. Without it, the list is drawn where it is rendered (under a dialog's field).
   */
  anchor?: LayerAnchor
  /** The panel's width (px or CSS); at least as wide as an element anchor by default. */
  width?: number | string
  /** The panel's or the list's greatest height: px, or any CSS length (`40vh`, `calc(100% - 8px)`); the room there is, at most. */
  maxHeight?: number | string
  /** With `anchor`: draw it at the end of the page (the default), into the element given, or where it is rendered (`false`). */
  portal?: boolean | Element
  /** What shows when there are no rows (nothing by default: a kit usually draws no list then). */
  empty?: ReactNode
  /** Every row's height, px. */
  rowHeight?: number
  /** The pointer came onto a row (its key), or left the list (`null`). */
  onHover?: (key: string | null) => void
  /** The list element's id; its rows' ids are `${id}-${index}`. */
  id?: string
  className?: string
  style?: CSSProperties
  /** The list's test id; the anchored panel's is `${testId}-panel`. */
  testId?: string
  uiId?: string
  /** `data-*` on the list element, named without the prefix. */
  data?: Readonly<Record<string, string | number | boolean | undefined>>
} & LayerPlacement

/**
 * The rows a field or a document offers while the keyboard stays there: a slash menu at the caret,
 * tag completions, a command palette under its search field, an effect browser. The list never
 * takes the focus (`aria-activedescendant`): the kit forwards its keys (`handle.handleKey`, or
 * `keysFrom`), and the list moves its active row (`data-active`, `aria-selected`), activates it on
 * Enter or a click, and reports it (`onActiveChange`). The pointer over a row makes it active; a
 * press on the list leaves the keyboard where it is. With `anchor` it opens beside an element or a
 * point, on the layer stack.
 */
export function SuggestionList({ rows, label, onActivate, onClose, active, defaultActive, onActiveChange, resetKey, keysFrom, handle, wrap, tabActivates, homeEnd = false, groups, onGroupToggle, anchor, width, maxHeight, portal = true, empty, rowHeight, onHover, id, className, style, testId, uiId, data, side, align, offset, flip, margin, follow }: SuggestionListProps) {
  const inner = useRef<InnerHandle | null>(null)
  useImperativeHandle(handle, () => ({
    handleKey: (event) => inner.current?.handleKey(event) ?? false,
    active: () => inner.current?.active() ?? null,
    setActive: (key) => inner.current?.setActive(key),
    move: (by) => inner.current?.move(by),
    activate: () => inner.current?.activate() ?? false,
    optionId: (key) => inner.current?.optionId(key),
  }))
  const latest = useRef(onClose)
  latest.current = onClose
  const panel = useRef<HTMLDivElement | null>(null)
  const anchored = anchor !== undefined && anchor !== null
  const layer = useLayer(anchored, panel, {
    onEscape: onClose ? () => latest.current?.('escape') : undefined,
    onPressOutside: onClose ? () => latest.current?.('outside') : undefined,
    inside: () => [anchorElementOf(anchor)],
  })
  const at = useAnchoredPlacement(anchored, anchor, panel, { side, align, offset, flip, margin, follow })
  const listBox = (
    <SelectableList
      tree={false}
      rows={rows}
      label={label}
      selection="none"
      focus="none"
      handle={inner}
      onActivate={onActivate}
      activateOnClick
      onEscape={onClose ? () => onClose('escape') : undefined}
      active={active}
      defaultActive={defaultActive}
      onActiveChange={onActiveChange}
      resetKey={resetKey}
      keysFrom={keysFrom}
      wrap={wrap}
      tabActivates={tabActivates}
      homeEnd={homeEnd}
      groups={groups}
      onGroupToggle={onGroupToggle}
      empty={empty}
      rowHeight={rowHeight}
      onHover={onHover}
      id={id}
      className={className ? `kui-suggestion-list ${className}` : 'kui-suggestion-list'}
      style={anchored ? style : maxHeight === undefined ? style : { maxHeight, ...style }}
      testId={testId}
      uiId={uiId}
      data={data}
    />
  )
  if (!anchored) return listBox
  const element = anchorElementOf(anchor)
  // As wide as an element anchor at least, never under the panel's own least width (a caret mark is 0 px).
  const anchorWidth = width === undefined && element ? element.getBoundingClientRect().width : 0
  const minWidth = anchorWidth > 0 ? `max(180px, ${anchorWidth}px)` : undefined
  const box = (
    <div
      ref={panel}
      className="kui-suggestion-panel"
      style={{
        width,
        minWidth,
        ...(at ? { left: at.left, top: at.top, maxHeight: maxHeight === undefined ? at.maxHeight : typeof maxHeight === 'number' ? Math.min(maxHeight, at.maxHeight) : `min(${maxHeight}, ${at.maxHeight}px)` } : { left: 0, top: 0, visibility: 'hidden' as const, maxHeight }),
      }}
      // A press on the panel's padding leaves the keyboard where it is, as a press on the list does.
      onMouseDown={(event) => {
        if (!(event.target instanceof Element && event.target.closest(TAKES_FOCUS))) event.preventDefault()
      }}
      onKeyDown={layer.onKeyDown}
      data-side={at?.side}
      data-testid={testId ? `${testId}-panel` : undefined}
    >
      {listBox}
    </div>
  )
  return portal ? <LayerPortal container={portal instanceof Element ? portal : undefined}>{box}</LayerPortal> : box
}

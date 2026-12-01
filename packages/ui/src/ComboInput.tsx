/** @jsxRuntime automatic */
/**
 * A box to type a value into with a list of values under it (a ribbon's Font and Font Size): the
 * typed text or a row of the list is the value. Styled through the theme tokens (styles.css,
 * "ComboInput").
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { CheckIcon, ChevronDownIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { ICON_STROKE, Spinner, type ControlSize } from './ui'

function join(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ')
}

/** A row of a `ComboInput`'s list. */
export type ComboInputOption = {
  /** The value a pick commits, and the text the box then shows. */
  value: string
  /** What the row shows; `value` by default. */
  label?: ReactNode
  /** A heading the row is listed under (Recently Used, All Fonts); rows in a run with one heading share it. */
  group?: string
  /** More words the list's filter finds the row by (another name, its pinyin). */
  keywords?: string
  /** The row's inline style: a font list draws each font in its own face (`fontFamily`). */
  style?: CSSProperties
  disabled?: boolean
  /** The row's content is on its way (a font being loaded): a spinner at its end (`kui-combo-input-loading`), `aria-busy`. */
  loading?: boolean
  testId?: string
}

/** A search field at the top of a `ComboInput`'s list (`ComboInputProps.search`). */
export type ComboInputSearch = {
  /** Its placeholder; "Search" by default. */
  placeholder?: string
  /** Its accessible name; the placeholder by default. */
  label?: string
  /**
   * The rows a search lists, the kit's own matching (initials, pinyin) and test ids; by default
   * the options whose value, label text or `keywords` hold the text, each value once.
   */
  results?: (query: string) => readonly (string | ComboInputOption)[]
  /** The heading over the results; "Results (n)" by default. */
  heading?: (count: number) => ReactNode
  /** Its test id; `${testId}-search` by default. */
  testId?: string
}

export type ComboInputProps = {
  /** What the box shows while nothing is typed: the value now (the selection's font). `''` when it is mixed. */
  value: string
  /** The list's rows: values, or rows with their own label, heading, style and test id. */
  options: readonly (string | ComboInputOption)[]
  /** A value chosen: typed and Enter, or a row of the list picked. The kit checks it (a size out of range). */
  onCommit: (value: string) => void
  /** The box's accessible name (Font, Font Size). */
  label: string
  /** Its height on the control scale; `2xs` (24px, a ribbon row) by default. */
  size?: ControlSize
  /** Its width (a number is px). */
  width?: number | string
  disabled?: boolean
  placeholder?: string
  /** The typed text filters the list to the rows whose value, label text or `keywords` hold it. */
  filter?: boolean
  /**
   * A search field of its own at the top of the list (a font list's), which stays put while the
   * rows under it scroll (the list is then inside a panel, `kui-combo-input-panel`,
   * `${testId}-panel`). While it holds text the list shows the results, without group headings,
   * under a heading that counts them (`${testId}-results`); Down and Up move through them, Enter
   * picks the row moved to or the first result, Escape closes the list. The arrow opening the list
   * puts the keyboard in the search field, except with `keepFocus`.
   */
  search?: boolean | ComboInputSearch
  /**
   * Test ids of groups, by their heading (`{ 'Recently Used': 'sheet-font-recent' }`): a group
   * given one draws its heading and rows inside an element of their own (`kui-combo-input-group`,
   * `role="group"`) that carries it.
   */
  groupTestIds?: Readonly<Record<string, string>>
  /**
   * The arrow opens the list without moving the keyboard, and a pick from the list moves nothing
   * either: the focus stays where it was (the caret in the document's text), as WPS keeps it. The
   * list then takes the pointer only (and the keys, with `listKeys`); Escape closes it.
   */
  keepFocus?: boolean
  /**
   * With `keepFocus`: while the list is open, the keys pressed where the keyboard stayed (the
   * caret in the document) drive it, as they do in the box: Down and Up (PageDown, PageUp) move
   * through its rows and Enter picks the row moved to; Escape closes it. Those keys then do not
   * reach the document; every other key does (typing goes on into the text). Enter with no row
   * moved to goes on to the document too, and closes the list.
   */
  listKeys?: boolean
  /**
   * The box is a field of a form or a dialog: Enter with no row of the list moved to commits what
   * is typed and goes on to the form (its OK, a `<form>`'s submit), and Escape with the list
   * closed drops what is typed and goes on (its Cancel), as a native field's do. Off by default:
   * the box keeps both keys.
   */
  formKeys?: boolean
  /** Typing ended (a commit, Escape in the box) or a pick from the list: the kit gives the keyboard back to the document. */
  onDone?: () => void
  /**
   * Leaving the box with text typed in it commits that text (`onCommit`), as Enter does (a form's
   * field filled on blur); without it the typed text is dropped. Escape still drops it first.
   */
  commitOnBlur?: boolean
  /** Shown when the filter leaves no row; "No matches" by default. */
  emptyText?: ReactNode
  /**
   * A row of actions under the list (`kui-combo-input-footer`, `${testId}-footer`): Load Font…. A
   * function gets `close`, to close the list after its action. The list then sits in a panel, as
   * with `search`.
   */
  footer?: ReactNode | ((close: () => void) => ReactNode)
  /** The arrow's accessible name and tooltip; `label` by default. */
  arrowLabel?: string
  /** Shown in the one-row ribbon (`line`) (`data-primary`). */
  primary?: boolean
  className?: string
  /**
   * The box's test id; the arrow's is `${testId}-arrow`, the list's `${testId}-list`, the
   * empty state's `${testId}-empty`; with `search`, also `-panel`, `-search` and `-results`.
   */
  testId?: string
}

const rowOf = (option: string | ComboInputOption): ComboInputOption => (typeof option === 'string' ? { value: option } : option)

/** The text a row is found by: its value, its label's text and its keywords. */
const textOf = (row: ComboInputOption) => [row.value, typeof row.label === 'string' ? row.label : '', row.keywords ?? ''].join(' ').toLowerCase()

/** The rows that hold `query`, each value once (a font both under Recently Used and All Fonts). */
function matching(rows: readonly ComboInputOption[], query: string): ComboInputOption[] {
  const seen = new Set<string>()
  return rows.filter((row) => {
    if (!textOf(row).includes(query) || seen.has(row.value)) return false
    seen.add(row.value)
    return true
  })
}

/**
 * A box to type a value into, with an arrow that opens a list of values under it: Font and Font
 * Size in a ribbon. Enter commits what is typed; Down and Up move through the list and Enter picks
 * the row; Escape closes the list, then drops what is typed. The box selects its text when it gets
 * the focus, and keeps its keys from the editor's shortcuts. With `keepFocus`, the arrow and the
 * list leave the keyboard where it was (the caret in the document). The row equal to `value` is
 * checked and scrolled into view as the list opens.
 */
export function ComboInput({ value, options, onCommit, label, size = '2xs', width, disabled, placeholder, filter, search, groupTestIds, keepFocus, listKeys: openKeys, formKeys = false, onDone, commitOnBlur, emptyText, footer, arrowLabel, primary, className, testId }: ComboInputProps) {
  const t = useStrings()
  const [typed, setTypedState] = useState<string | null>(null)
  /** The typed text as of now: a blur that an `onDone` causes comes before the next render. */
  const typedNow = useRef<string | null>(null)
  const setTyped = (next: string | null) => {
    typedNow.current = next
    setTypedState(next)
  }
  const [sought, setSought] = useState('')
  const searchField = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  /** Set when the search field is to take the keyboard once the list shows. */
  const focusSearch = useRef(false)
  const searching = search ? (search === true ? {} : search) : null
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [place, setPlace] = useState<{ left: number; top: number; minWidth: number; maxHeight: number } | null>(null)
  const box = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const listId = useId()
  const rows = options.map(rowOf)
  const soughtText = searching ? sought.trim() : ''
  const query = soughtText ? soughtText.toLowerCase() : filter && typed ? typed.trim().toLowerCase() : ''
  const shown = soughtText
    ? searching?.results
      ? searching.results(soughtText).map(rowOf)
      : matching(rows, query)
    : query
      ? rows.filter((row) => textOf(row).includes(query))
      : rows
  const current = value.trim().toLowerCase()

  const close = () => {
    setOpen(false)
    setActive(-1)
    setSought('')
  }
  const commit = (next: string) => {
    setTyped(null)
    close()
    onCommit(next)
    onDone?.()
  }
  const openList = () => {
    if (disabled) return
    setOpen(true)
    setActive(-1)
  }

  // Under the box, at least as wide, filling the room below it and scrolling.
  useLayoutEffect(() => {
    if (!open) {
      setPlace(null)
      return
    }
    const rect = box.current?.getBoundingClientRect()
    if (!rect) return
    const top = rect.bottom + 2
    setPlace({ left: Math.max(4, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 120) - 4)), top, minWidth: rect.width, maxHeight: Math.max(120, window.innerHeight - top - 8) })
  }, [open])
  // The current row in view as the list shows; the search field takes the keyboard only now that
  // the panel is placed and shown (a browser does not focus a field under `visibility: hidden`).
  useLayoutEffect(() => {
    if (!place) return
    if (focusSearch.current) {
      focusSearch.current = false
      searchField.current?.focus()
    }
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' })
  }, [place])
  useLayoutEffect(() => {
    if (active < 0) return
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active])
  // A press outside closes the list; so does Escape, wherever the keyboard is.
  useEffect(() => {
    if (!open) return undefined
    const onDown = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing) return
      if (event.key !== 'Escape') {
        elsewhereKeys.current(event)
        return
      }
      event.preventDefault()
      event.stopPropagation()
      // The keyboard was in the search field, which goes with the list: back to the box.
      const inSearch = searchField.current != null && searchField.current === document.activeElement
      close()
      if (inSearch) {
        if (keepFocus) onDone?.()
        else input.current?.focus()
      }
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])
  useEffect(() => {
    if (disabled) close()
  }, [disabled])

  const move = (by: number) => {
    const usable = shown.map((row, index) => (row.disabled ? -1 : index)).filter((index) => index >= 0)
    if (!usable.length) return
    const at = usable.indexOf(active)
    const fromCurrent = shown.findIndex((row) => row.value.toLowerCase() === current)
    const next = at >= 0 ? usable[Math.max(0, Math.min(usable.length - 1, at + by))] : fromCurrent >= 0 && !query ? fromCurrent : usable[by > 0 ? 0 : usable.length - 1]
    setActive(next)
  }
  /** With `keepFocus` and `listKeys`: a key pressed outside the box (the document) while the list is open. */
  const elsewhereKeys = useRef((_event: KeyboardEvent) => undefined as void)
  elsewhereKeys.current = (event) => {
    if (!keepFocus || !openKeys || !open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target instanceof Node && box.current?.contains(event.target)) return
    const page = Math.max(1, Math.floor((list.current?.clientHeight || 240) / 24) - 1)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') move(event.key === 'ArrowDown' ? 1 : -1)
    else if (event.key === 'PageDown' || event.key === 'PageUp') move(event.key === 'PageDown' ? page : -page)
    else if (event.key === 'Enter' && active >= 0 && shown[active] && !shown[active].disabled) commit(shown[active].value)
    else {
      // An Enter that goes on to the document (no row moved to) is the end of choosing: the list closes.
      if (event.key === 'Enter' && !event.isComposing) close()
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  const optionId = (index: number) => `${listId}-${index}`
  /** A blur that leaves the whole control (the box, its search field) drops what is typed and closes the list. */
  const leaves = (next: EventTarget | null) => !(next instanceof Node && box.current?.contains(next))
  /** The keys of the box and of the search field: their own, never the editor's shortcuts. */
  const boxKeys = (event: ReactKeyboardEvent<HTMLInputElement>, fromSearch: boolean) => {
    const composing = event.nativeEvent.isComposing || event.keyCode === 229
    // `formKeys`: an Enter no row takes, and an Escape with the list closed, are the form's too.
    if (formKeys && !fromSearch && !composing) {
      if (event.key === 'Enter' && !(open && active >= 0 && shown[active] && !shown[active].disabled)) {
        commit(event.currentTarget.value)
        return
      }
      if (event.key === 'Escape' && !open) {
        setTyped(null)
        onDone?.()
        return
      }
    }
    if (event.key !== 'Tab') event.stopPropagation()
    if (composing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openList()
      move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (open && active >= 0 && shown[active] && !shown[active].disabled) commit(shown[active].value)
      else if (fromSearch) {
        const first = soughtText ? shown.find((row) => !row.disabled) : undefined
        if (first) commit(first.value)
      } else commit(event.currentTarget.value)
    } else if (event.key === 'Escape' && !fromSearch) {
      event.preventDefault()
      if (open) close()
      else {
        setTyped(null)
        onDone?.()
      }
    }
  }
  const results = soughtText ? (searching?.heading ? searching.heading(shown.length) : t('comboInputResults', { count: shown.length })) : null
  // Rows in runs under their headings; a group with a test id gets an element of its own.
  const drawn: ReactNode[] = []
  let run: { group: string | undefined; nodes: ReactNode[] } | null = null
  const flush = () => {
    if (!run) return
    const id = run.group !== undefined ? groupTestIds?.[run.group] : undefined
    if (id !== undefined && run.group !== undefined)
      drawn.push(
        <div key={`group-${drawn.length}`} className="kui-combo-input-group" role="group" aria-label={run.group} data-testid={id}>
          {run.nodes}
        </div>,
      )
    else drawn.push(...run.nodes)
    run = null
  }
  shown.forEach((row, index) => {
    const group = soughtText ? undefined : row.group
    if (!run || group !== run.group) {
      flush()
      run = { group, nodes: [] }
      if (group)
        run.nodes.push(
          <div key={`heading-${index}`} className="kui-combo-input-heading" role="presentation">
            {group}
          </div>,
        )
    }
    const selected = row.value.toLowerCase() === current
    run.nodes.push(
      <div
        key={`${index}-${row.value}`}
        id={optionId(index)}
        className="kui-combo-input-option"
        role="option"
        aria-selected={selected}
        aria-disabled={row.disabled || undefined}
        aria-busy={row.loading || undefined}
        data-active={index === active || undefined}
        data-index={index}
        style={row.style}
        onPointerEnter={() => {
          if (!row.disabled) setActive(index)
        }}
        onClick={() => {
          if (!row.disabled) commit(row.value)
        }}
        data-testid={row.testId}
      >
        <CheckIcon className="kui-combo-input-check" data-shown={selected || undefined} size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
        <span>{row.label ?? row.value}</span>
        {row.loading ? <Spinner size={12} className="kui-combo-input-loading" /> : null}
      </div>,
    )
  })
  flush()
  const empty =
    shown.length === 0 ? (
      <div className="kui-combo-input-empty" data-testid={testId ? `${testId}-empty` : undefined}>
        {emptyText ?? t('noMatches')}
      </div>
    ) : null
  const placed = place ? { left: place.left, top: place.top, minWidth: place.minWidth, maxHeight: place.maxHeight } : { visibility: 'hidden' as const }
  // A press on the list leaves the keyboard where it is (the search field takes its own presses).
  const keepKeyboard = (event: ReactMouseEvent) => {
    if (event.target !== searchField.current) event.preventDefault()
  }
  return (
    <span ref={box} className={join('kui-combo-input', className)} data-size={size} data-primary={primary || undefined} data-disabled={disabled || undefined} style={width === undefined ? undefined : { width }}>
      <input
        ref={input}
        className="kui-combo-input-field"
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        value={typed ?? value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => {
          setTyped(event.target.value)
          if (filter && !open) openList()
          if (filter) setActive(-1)
        }}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={(event) => {
          const text = typedNow.current
          setTyped(null)
          if (!leaves(event.relatedTarget)) return
          close()
          // A form's field keeps what was typed in it.
          if (commitOnBlur && text !== null && text !== value) onCommit(text)
        }}
        onKeyDown={(event) => boxKeys(event, false)}
        data-testid={testId}
      />
      <button
        type="button"
        className="kui-combo-input-arrow"
        tabIndex={-1}
        aria-label={arrowLabel ?? label}
        title={arrowLabel ?? label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        // A press on the arrow leaves the focus where it is.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (open) {
            close()
            return
          }
          if (searching && !keepFocus) focusSearch.current = true
          else if (!keepFocus) input.current?.focus()
          openList()
        }}
        data-testid={testId ? `${testId}-arrow` : undefined}
      >
        <ChevronDownIcon size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
      {open && (searching || footer) ? (
        <div ref={panel} className="kui-popover kui-combo-input-panel" style={placed} onMouseDown={keepKeyboard} data-testid={testId ? `${testId}-panel` : undefined}>
          {searching ? <div className="kui-combo-input-search">
            <input
              ref={searchField}
              className="kui-input"
              data-size="2xs"
              type="search"
              value={sought}
              placeholder={searching.placeholder ?? t('menuFilter')}
              aria-label={searching.label ?? searching.placeholder ?? t('menuFilter')}
              aria-controls={listId}
              aria-activedescendant={active >= 0 ? optionId(active) : undefined}
              onChange={(event) => {
                setSought(event.target.value)
                setActive(-1)
              }}
              onBlur={(event) => {
                if (leaves(event.relatedTarget)) close()
              }}
              onKeyDown={(event) => boxKeys(event, true)}
              data-testid={searching.testId ?? (testId ? `${testId}-search` : undefined)}
            />
          </div> : null}
          <div ref={list} id={listId} className="kui-combo-input-list" role="listbox" aria-label={label} data-testid={testId ? `${testId}-list` : undefined}>
            {results !== null ? (
              <div className="kui-combo-input-heading kui-combo-input-results" role="presentation" data-testid={testId ? `${testId}-results` : undefined}>
                {results}
              </div>
            ) : null}
            {empty}
            {drawn}
          </div>
          {footer ? (
            <div className="kui-combo-input-footer" data-testid={testId ? `${testId}-footer` : undefined}>
              {typeof footer === 'function' ? footer(close) : footer}
            </div>
          ) : null}
        </div>
      ) : open ? (
        <div
          ref={list}
          id={listId}
          className="kui-popover kui-combo-input-list"
          role="listbox"
          aria-label={label}
          style={placed}
          // The list never takes the focus: a press on it leaves the keyboard where it is.
          onMouseDown={keepKeyboard}
          data-testid={testId ? `${testId}-list` : undefined}
        >
          {empty}
          {drawn}
        </div>
      ) : null}
    </span>
  )
}

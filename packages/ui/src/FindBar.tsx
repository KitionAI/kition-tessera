/** @jsxRuntime automatic */
/**
 * Find and replace in every kit with text (KitCommon 1.0, CM-S7): a bar at the top right of the
 * content with the find field, the match count, previous and next, Match Case and Whole Word, and
 * a Replace row that opens on demand. It knows no document: the kit (or `@kition/sdk/editor`, which
 * binds Mod+F and Mod+Alt+F to `edit.find` and `edit.replace`) holds the text and the matches and
 * answers its callbacks.
 */
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type Ref } from 'react'
import { CaseSensitiveIcon, ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, ReplaceIcon, SearchIcon, WholeWordIcon, XIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { Button, ICON_STROKE, IconButton } from './ui'

/** How the text is matched: the parameters `matchCase` and `wholeWord` of `edit.find`. */
export type FindOptions = { matchCase: boolean; wholeWord: boolean }

/** What a caller can do with the bar (`handleRef`). */
export type FindBarHandle = {
  /** Puts the keyboard in the find field, its text selected unless `select` is false (Mod+F again). */
  focus: (select?: boolean) => void
  /** Puts the keyboard in the Replace field, when its row shows. */
  focusReplace: () => void
}

export type FindBarLabels = {
  find: string
  replace: string
  replaceAll: string
  replaceWith: string
  previous: string
  next: string
  matchCase: string
  wholeWord: string
  toggleReplace: string
  close: string
  /** `{current}` of `{count}`. */
  count: string
  /** `{count}` matches, none chosen yet. */
  countOnly: string
  none: string
  bar: string
}

export type FindBarProps = {
  /** The text to find (`text`). */
  query: string
  onQueryChange: (query: string) => void
  /** How many matches there are; absent or null: nothing counted yet (no text, or counting). */
  count?: number | null
  /** The match shown now, from 1; absent: none chosen. */
  current?: number | null
  /** Enter, and the Next button. */
  onNext: () => void
  /** Shift+Enter, and the Previous button. */
  onPrevious: () => void
  options?: FindOptions
  /** Match Case and Whole Word; absent: those buttons do not show. */
  onOptionsChange?: (options: FindOptions) => void
  /** The replacement (`replacement`); with `onReplace`, the bar has a Replace row. */
  replacement?: string
  onReplacementChange?: (replacement: string) => void
  /** Replaces the match shown now (Enter in the Replace field). */
  onReplace?: () => void
  /** Replaces every match (`all`). */
  onReplaceAll?: () => void
  /** The Replace row shows, when the kit holds it (Mod+Alt+F opens the bar with it); otherwise the bar's toggle does. */
  replaceOpen?: boolean
  onReplaceOpenChange?: (open: boolean) => void
  /** Escape, and the close button. The kit gives the keyboard back to the document. */
  onClose: () => void
  /** The find field takes the keyboard as the bar opens, its text selected. True by default. */
  autoFocus?: boolean
  /** The find field selects its text whenever it takes the keyboard. */
  selectOnFocus?: boolean
  /**
   * Earlier queries, oldest first (the caller keeps the list): Up in the find field recalls the
   * one before, Down the one after, and Down past the newest gives back what was typed.
   */
  history?: readonly string[]
  /**
   * Keys in either field, before the bar's own: `preventDefault()` keeps the bar from handling
   * the key. `field` says which field has it.
   */
  onKeyDown?: (event: ReactKeyboardEvent<HTMLInputElement>, field: 'find' | 'replace') => void
  /** The find field's element. */
  inputRef?: Ref<HTMLInputElement>
  /** `focus()` and `focusReplace()` for the caller. */
  handleRef?: Ref<FindBarHandle>
  labels?: Partial<FindBarLabels>
  /** The bar's test id; its parts take `${testId}-input`, `-count`, `-previous`, `-next`, `-match-case`, `-whole-word`, `-toggle`, `-replace-input`, `-replace`, `-replace-all`, `-close`. */
  testId?: string
}

function useLabels(given: Partial<FindBarLabels> | undefined): FindBarLabels {
  const t = useStrings()
  return {
    find: t('findBarFind'),
    replace: t('findBarReplace'),
    replaceAll: t('findBarReplaceAll'),
    replaceWith: t('findBarReplaceWith'),
    previous: t('findBarPrevious'),
    next: t('findBarNext'),
    matchCase: t('findBarMatchCase'),
    wholeWord: t('findBarWholeWord'),
    toggleReplace: t('findBarToggleReplace'),
    close: t('close'),
    count: t('findBarCount'),
    countOnly: t('findBarCountOnly'),
    none: t('findBarNone'),
    bar: t('findBarLabel'),
    ...given,
  }
}

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))

const typingKey = (event: ReactKeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === 229

/** The words looked for and put in are taken as they are typed: nothing corrects or capitalizes them. */
const AS_TYPED = { autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'off', spellCheck: false } as const

/** The find bar of KitCommon 1.0 (CM-S7): Enter goes to the next match, Shift+Enter to the previous, Escape closes. */
export function FindBar({ query, onQueryChange, count = null, current = null, onNext, onPrevious, options = { matchCase: false, wholeWord: false }, onOptionsChange, replacement = '', onReplacementChange, onReplace, onReplaceAll, replaceOpen: heldOpen, onReplaceOpenChange, onClose, autoFocus = true, selectOnFocus = false, history, onKeyDown, inputRef, handleRef, labels: given, testId = 'find-bar' }: FindBarProps) {
  const labels = useLabels(given)
  const part = (name: string) => `${testId}-${name}`
  const [ownOpen, setOwnOpen] = useState(false)
  const canReplace = onReplace !== undefined || onReplaceAll !== undefined
  const replaceOpen = canReplace && (heldOpen ?? ownOpen)
  const setReplaceOpen = (open: boolean) => {
    if (heldOpen === undefined) setOwnOpen(open)
    onReplaceOpenChange?.(open)
  }
  const field = useRef<HTMLInputElement>(null)
  const replaceField = useRef<HTMLInputElement>(null)
  useImperativeHandle(inputRef, () => field.current as HTMLInputElement, [])
  useImperativeHandle(
    handleRef,
    () => ({
      focus: (select = true) => {
        field.current?.focus()
        if (select) field.current?.select()
      },
      focusReplace: () => replaceField.current?.focus(),
    }),
    [],
  )
  // Where Up and Down stand in `history` (null: the text typed), and that text.
  const recall = useRef<{ at: number | null; typed: string }>({ at: null, typed: '' })
  // A query set from outside (cleared as the bar opens empty) ends a walk through `history`: the
  // bar keeps no text of its own, so nothing brings the old query back.
  useEffect(() => {
    const now = recall.current
    if (now.at !== null && history?.[now.at] !== query) recall.current = { at: null, typed: '' }
  }, [query, history])
  useEffect(() => {
    if (!autoFocus) return
    field.current?.focus()
    field.current?.select()
  }, [autoFocus])
  // Opened for Replace (Mod+Alt+F) while the bar shows: the Replace field takes the keyboard.
  const wasOpen = useRef(replaceOpen)
  useEffect(() => {
    if (replaceOpen && !wasOpen.current) replaceField.current?.focus()
    wasOpen.current = replaceOpen
  }, [replaceOpen])

  const matches = count !== null && count !== undefined
  const countText = !query ? '' : !matches ? '' : count === 0 ? labels.none : current ? fill(labels.count, { current, count }) : fill(labels.countOnly, { count })
  const nothing = !query || count === 0
  const onFindKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event, 'find')
    if (event.defaultPrevented || typingKey(event)) return
    if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && history?.length && !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault()
      const now = recall.current
      if (event.key === 'ArrowUp') {
        if (now.at === null) now.typed = query
        const at = now.at === null ? history.length - 1 : Math.max(0, now.at - 1)
        now.at = at
        onQueryChange(history[at])
      } else if (now.at !== null) {
        const at = now.at + 1
        if (at >= history.length) {
          now.at = null
          onQueryChange(now.typed)
        } else {
          now.at = at
          onQueryChange(history[at])
        }
      }
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.shiftKey) onPrevious()
      else onNext()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
  }
  const onReplaceKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event, 'replace')
    if (event.defaultPrevented || typingKey(event)) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.altKey || event.metaKey || event.ctrlKey) onReplaceAll?.()
      else onReplace?.()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
  }
  const option = (name: keyof FindOptions, label: string, icon: typeof CaseSensitiveIcon, id: string) => (
    <IconButton icon={icon} label={label} size="2xs" pressed={options[name]} onClick={() => onOptionsChange?.({ ...options, [name]: !options[name] })} data-testid={part(id)} />
  )
  return (
    <div className="kui-find-bar" role="search" aria-label={labels.bar} data-replace={replaceOpen || undefined} data-testid={testId}>
      <div className="kui-find-row">
        {canReplace ? (
          <IconButton icon={replaceOpen ? ChevronDownIcon : ChevronRightIcon} label={labels.toggleReplace} size="2xs" aria-expanded={replaceOpen} onClick={() => setReplaceOpen(!replaceOpen)} data-testid={part('toggle')} />
        ) : null}
        <span className="kui-find-field">
          <SearchIcon size={14} strokeWidth={ICON_STROKE} aria-hidden="true" className="kui-find-field-icon" />
          <input ref={field} type="text" {...AS_TYPED} className="kui-find-input" placeholder={labels.find} aria-label={labels.find} value={query}
            onChange={(event) => {
              recall.current.at = null
              onQueryChange(event.target.value)
            }}
            onFocus={selectOnFocus ? (event) => event.currentTarget.select() : undefined}
            onKeyDown={onFindKey} data-testid={part('input')} />
          <span className="kui-find-count" role="status" aria-live="polite" data-none={count === 0 && query ? true : undefined} data-testid={part('count')}>
            {countText}
          </span>
          {onOptionsChange ? (
            <>
              {option('matchCase', labels.matchCase, CaseSensitiveIcon, 'match-case')}
              {option('wholeWord', labels.wholeWord, WholeWordIcon, 'whole-word')}
            </>
          ) : null}
        </span>
        <IconButton icon={ChevronUpIcon} label={labels.previous} size="2xs" disabled={nothing} onClick={onPrevious} data-testid={part('previous')} />
        <IconButton icon={ChevronDownIcon} label={labels.next} size="2xs" disabled={nothing} onClick={onNext} data-testid={part('next')} />
        <IconButton icon={XIcon} label={labels.close} size="2xs" onClick={onClose} data-testid={part('close')} />
      </div>
      {replaceOpen ? (
        <div className="kui-find-row kui-find-replace-row">
          <span className="kui-find-field">
            <ReplaceIcon size={14} strokeWidth={ICON_STROKE} aria-hidden="true" className="kui-find-field-icon" />
            <input ref={replaceField} type="text" {...AS_TYPED} className="kui-find-input" placeholder={labels.replaceWith} aria-label={labels.replaceWith} value={replacement} onChange={(event) => onReplacementChange?.(event.target.value)} onKeyDown={onReplaceKey} data-testid={part('replace-input')} />
          </span>
          {onReplace ? (
            <Button size="2xs" disabled={nothing} onClick={onReplace} data-testid={part('replace')}>
              {labels.replace}
            </Button>
          ) : null}
          {onReplaceAll ? (
            <Button size="2xs" disabled={nothing} onClick={onReplaceAll} data-testid={part('replace-all')}>
              {labels.replaceAll}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

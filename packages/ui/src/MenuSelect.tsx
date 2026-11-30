/** @jsxRuntime automatic */
/**
 * A drop-down that is not a native select: a button showing the current option (its icon or
 * colour dot, its label), opening a Tessera menu of the options beside it. The typed variant is
 * `ComboInput`; the native one is `Select`.
 */
import { Fragment, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { ChevronDownIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import type { IconComponent } from './icon'
import { ContextMenu, controlIconSize, ICON_STROKE, MenuGroup, MenuItem, MenuSeparator, type ControlSize, type MenuReturnFocus } from './ui'
import type { LayerAlign, LayerSide } from './layers'

/** One choice of a `MenuSelect`. */
export type MenuSelectChoice<V extends string = string> = {
  value: V
  /** Its text, in its menu row and (without `buttonLabel`) in the button when it is the current choice. */
  label: string
  /** What the button shows when it is the current choice, when that is not `label` (the row "Fixed", the button "Fixed gap"). */
  buttonLabel?: string
  icon?: IconComponent
  /** A colour dot before the label (a layer colour, a device frame's colour). */
  color?: string
  /** A second, smaller line under the label in the menu: what the choice does. */
  description?: ReactNode
  /** A shortcut shown at the row's end. */
  shortcut?: string
  disabled?: boolean
  /** Its row's test id; `${testId}-${value}` by default. */
  testId?: string
  /** A heading the row goes under: consecutive choices with the same group share one heading. */
  group?: string
  /** Its row's tooltip. */
  title?: string
  /** Checked in the menu though it is not the value (a menu of settings under a fixed label). */
  checked?: boolean
  /**
   * A small drawing at the row's end, before its shortcut (`kui-menu-item-art`): a stroke's cap, a
   * width profile, an easing curve. Decoration: the label names the row. To show it in the button
   * too, draw it with `renderValue`.
   */
  art?: ReactNode
}

/** A line between groups of choices. */
export type MenuSelectSeparator = { separator: true }

export type MenuSelectOption<V extends string = string> = MenuSelectChoice<V> | MenuSelectSeparator

export type MenuSelectProps<V extends string = string> = {
  /** The current choice; `null` for none (then `mixed`, or `placeholder`). */
  value: V | null
  options: readonly MenuSelectOption<V>[]
  /** A choice picked in the menu, or typed to on the closed button. */
  onChange: (value: V) => void
  /** Its accessible name (the button and the menu). */
  label: string
  /** The selection's objects have different values: the button shows `mixedLabel`, greyed (`data-mixed`). */
  mixed?: boolean
  /** What a `mixed` button shows; Tessera's "Mixed" by default. */
  mixedLabel?: string
  /** What the button shows when there is no value and it is not mixed. */
  placeholder?: string
  /** An icon before the label in the button, whatever the choice (a Blend icon); the current choice's own icon otherwise. */
  icon?: IconComponent
  /** A colour dot before the label in the button; the current choice's own colour otherwise. */
  color?: string
  /** Height on the control scale; `sm` (32 px) by default, as `Select`. */
  size?: ControlSize
  /** The button's width (px or any CSS width); as wide as its text by default. */
  width?: number | string
  /** The menu's width at least, px; the button's width by default. */
  menuWidth?: number
  /** The menu scrolls past this height, px. */
  maxHeight?: number
  /** Marks the current choice in the menu with a check (default true). */
  checks?: boolean
  disabled?: boolean
  /** The side of the button the menu opens on (default `below`, flipping above without room). */
  side?: LayerSide
  align?: LayerAlign
  /** The gap between the button and the menu, px (4 by default). */
  offset?: number
  /** The menu draws at the end of the page (default true), or into the element given; `false`: beside the button. */
  portal?: boolean | Element
  /** Where the focus goes as the menu closes; the button by default (see `MenuReturnFocus`). */
  returnFocus?: MenuReturnFocus
  /** The menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** The button's tooltip. */
  title?: string
  /** Added to `kui-menu-select`. */
  className?: string
  /** The button's test id; the menu's is `${testId}-menu`, each row's `${testId}-${value}`. */
  testId?: string
  /** The menu's test id; `${testId}-menu` by default. */
  menuTestId?: string
  /** `data-kit-ui-id` on the button. */
  uiId?: string
  /** `data-*` attributes on the button, named without the prefix (`{ tip: 'Pass through' }`). */
  data?: Record<string, string | number | boolean | undefined>
  /**
   * What the button shows in place of its text (`span.kui-menu-select-label` holds it): the
   * current choice (none when mixed or empty) and the text it would show. The lead icon, the dot
   * and the chevron stay.
   */
  renderValue?: (choice: MenuSelectChoice<V> | undefined, text: string) => ReactNode
  /** What the menu shows when there are no choices (`div.kui-menu-empty`, `${testId}-empty`): "No fields to filter by". */
  emptyText?: ReactNode
}

const isChoice = <V extends string>(option: MenuSelectOption<V>): option is MenuSelectChoice<V> => !('separator' in option)

/** How long letters typed on the closed button count as one word (ms). */
const TYPED_MS = 700

/**
 * A drop-down button that opens a Tessera menu of its choices: each with an icon, a colour dot, a
 * description, a test id, disabled, under group headings; `mixed` for a selection of several
 * values. Down, Up, Enter and Space open it at the current choice; in the menu the arrows move,
 * letters jump to a choice (type-ahead), Enter picks, Escape closes; letters typed on the closed
 * button pick the next choice that starts with them, as a native select does.
 */
export function MenuSelect<V extends string = string>({
  value,
  options,
  onChange,
  label,
  mixed,
  mixedLabel,
  placeholder,
  icon,
  color,
  size = 'sm',
  width,
  menuWidth,
  maxHeight,
  checks = true,
  disabled,
  side,
  align,
  offset,
  portal = true,
  returnFocus,
  onOpenChange,
  title,
  className,
  testId,
  menuTestId,
  uiId,
  data,
  renderValue,
  emptyText,
}: MenuSelectProps<V>) {
  const t = useStrings()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const typed = useRef({ text: '', at: 0 })
  const choices = options.filter(isChoice)
  const current = mixed ? undefined : choices.find((choice) => choice.value === value)
  const show = (next: boolean) => {
    setOpen(next)
    onOpenChange?.(next)
  }
  const Lead = icon ?? current?.icon
  const dot = color ?? current?.color
  const text = current ? (current.buttonLabel ?? current.label) : mixed ? (mixedLabel ?? t('menuSelectMixed')) : (placeholder ?? '')
  const iconSize = controlIconSize(size)

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled || event.nativeEvent.isComposing) return
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !event.altKey) {
      event.preventDefault()
      event.stopPropagation()
      show(true)
      return
    }
    if (event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return
    // Letters on the closed button pick the next choice whose label starts with them.
    const now = Date.now()
    const word = now - typed.current.at < TYPED_MS ? typed.current.text + event.key.toLowerCase() : event.key.toLowerCase()
    typed.current = { text: word, at: now }
    const usable = choices.filter((choice) => !choice.disabled)
    const at = current ? usable.indexOf(current) : -1
    const from = word.length === 1 ? at + 1 : Math.max(0, at)
    const found = [...usable.slice(from), ...usable.slice(0, from)].find((choice) => choice.label.toLowerCase().startsWith(word))
    event.preventDefault()
    event.stopPropagation()
    if (found && found.value !== value) onChange(found.value)
  }

  // Rows in order; consecutive choices of one group under one heading.
  const rows: ReactNode[] = []
  let index = 0
  while (index < options.length) {
    const option = options[index]
    if (!isChoice(option)) {
      rows.push(<MenuSeparator key={`separator-${index}`} />)
      index += 1
      continue
    }
    if (option.group === undefined) {
      rows.push(<Fragment key={`choice-${option.value}`}>{row(option)}</Fragment>)
      index += 1
      continue
    }
    const group = option.group
    const members: MenuSelectChoice<V>[] = []
    while (index < options.length) {
      const next = options[index]
      if (!isChoice(next) || next.group !== group) break
      members.push(next)
      index += 1
    }
    rows.push(
      <MenuGroup key={`group-${index}-${group}`} label={group}>
        {members.map((member) => (
          <Fragment key={member.value}>{row(member)}</Fragment>
        ))}
      </MenuGroup>,
    )
  }

  function row(choice: MenuSelectChoice<V>) {
    const isCurrent = choice.value === value && !mixed
    return (
      <MenuItem
        label={choice.label}
        icon={choice.icon}
        swatch={choice.color}
        description={choice.description}
        shortcut={choice.shortcut}
        disabled={choice.disabled}
        title={choice.title}
        art={choice.art}
        checked={checks ? (choice.checked ?? isCurrent) : choice.checked}
        className={isCurrent ? 'kui-menu-select-current' : undefined}
        testId={choice.testId ?? (testId ? `${testId}-${choice.value}` : undefined)}
        onSelect={() => {
          if (choice.value !== value || mixed) onChange(choice.value)
        }}
      />
    )
  }

  const dataAttributes = data ? Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined && v !== false).map(([k, v]) => [`data-${k}`, v === true ? '' : String(v)])) : undefined
  return (
    <>
      <button
        ref={button}
        type="button"
        className={className ? `kui-menu-select ${className}` : 'kui-menu-select'}
        data-size={size}
        style={width === undefined ? undefined : { width }}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={title}
        data-mixed={(!current && mixed) || undefined}
        data-placeholder={(!current && !mixed) || undefined}
        data-testid={testId}
        data-kit-ui-id={uiId}
        {...dataAttributes}
        onClick={() => show(!open)}
        onKeyDown={onKeyDown}
      >
        {dot ? <span className="kui-menu-select-dot" style={{ background: dot }} aria-hidden="true" /> : null}
        {Lead ? <Lead className="kui-menu-select-icon" size={iconSize} strokeWidth={ICON_STROKE} aria-hidden="true" /> : null}
        <span className="kui-menu-select-label">{renderValue ? renderValue(current, text) : text}</span>
        <ChevronDownIcon className="kui-menu-select-chevron" size={Math.min(12, iconSize)} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
      <ContextMenu
        anchor={open ? button : null}
        onClose={() => show(false)}
        label={label}
        testId={menuTestId ?? (testId ? `${testId}-menu` : undefined)}
        side={side}
        align={align}
        offset={offset}
        minWidth={menuWidth ?? button.current?.offsetWidth}
        maxHeight={maxHeight}
        portal={portal}
        firstFocus="checked"
        typeAhead
        returnFocus={returnFocus === undefined ? () => button.current : returnFocus}
      >
        {rows}
        {choices.length === 0 && emptyText !== undefined && emptyText !== null ? (
          <div className="kui-menu-empty" data-testid={testId ? `${testId}-empty` : undefined}>
            {emptyText}
          </div>
        ) : null}
      </ContextMenu>
    </>
  )
}

/** @jsxRuntime automatic */
/**
 * The colours of a colour menu, as office editors draw them: Automatic or No Fill, the theme and
 * standard colours, recent colours, a hex field, and More Colors (a `ColorPicker`). Styled through
 * the theme tokens (styles.css, "Colour menu").
 */
import { isValidElement, useEffect, useRef, useState, type ReactElement } from 'react'
import { PaletteIcon } from '@kition/tessera/icons/react'
import { useStrings } from './context'
import { ColorPicker, parseHex, rgbToHex, type RGB } from './ColorPicker'
import type { IconComponent } from './icon'
import { Button, ColorGrid, ICON_STROKE, MenuItem, MenuSeparator, PALETTE_COLORS, STANDARD_COLORS, useMenuClose, type ColorSwatch } from './ui'
import { TextInput } from './forms'

/** The words a `ColorMenu` draws; each defaults to Tessera's string. */
export type ColorMenuLabels = {
  /** "Theme Colors". */
  theme?: string
  /** "Standard Colors". */
  standard?: string
  /** "Recent Colors". */
  recent?: string
  /** The hex field's name, "Hex color". */
  hex?: string
  /** The hex field's placeholder, `#3C5593`. */
  hexPlaceholder?: string
  /** "Apply". */
  apply?: string
  /** "More Colors…". */
  more?: string
  /** "Back", from More Colors to the grids. */
  back?: string
}

/** A part of a `ColorMenu` that has a test id (`ColorMenuProps.testIds`). */
export type ColorMenuPart = 'none' | 'theme' | 'standard' | 'colors' | 'recent' | 'hex' | 'hex-apply' | 'more' | 'picker' | 'picker-apply' | 'picker-back'

export type ColorMenuProps<V = string> = {
  /**
   * The colour chosen now: its swatch is marked (a hex compares without case, as does a swatch's
   * string `value`, such as `'accent2'`). `null` when none is (Automatic, No Fill).
   */
  value?: string | null
  /** Says of each swatch whether it is the chosen one, in place of `value` (a tint picked as an object). */
  selected?: (swatch: ColorSwatch<V>) => boolean
  /**
   * A colour chosen: a swatch's `value` when it has one (a theme colour's name, a tint), else its
   * colour as given; a typed or picked colour as `#RRGGBB` in capitals.
   */
  onPick: (color: string | V) => void
  /** The row at the top that sets no colour: its label ("Automatic", "No Fill"), what choosing it does, an icon, a test id. */
  none?: { label: string; onPick: () => void; icon?: IconComponent; testId?: string }
  /** The theme colours, in rows of ten (`PALETTE_COLORS` by default; `themeSwatches` for a theme's own); `null` draws none. */
  theme?: readonly (string | ColorSwatch<V>)[] | null
  /** The standard colours, one row (`STANDARD_COLORS` by default); `null` draws none. */
  standard?: readonly (string | ColorSwatch<V>)[] | null
  /**
   * Theme and standard colours in one grid, without their headings (`${testId}-colors`), as a
   * spreadsheet's colour menus draw them.
   */
  oneGrid?: boolean
  /** Colours chosen lately, latest first (the kit remembers them); shown when there are any. */
  recent?: readonly (string | ColorSwatch<V>)[]
  /** A field to type a hex colour into (`#RGB` or `#RRGGBB`, the `#` optional), with Apply; on by default. */
  hex?: boolean
  /**
   * What a text that is no colour does: `'always'` (the default) lets Apply and Enter try it, and
   * marks the field (`aria-invalid`) with the menu kept open; `'valid'` disables Apply until the
   * field holds a colour, Enter then does nothing, and nothing is marked.
   */
  hexApply?: 'always' | 'valid'
  /**
   * The field is marked (`aria-invalid`) while it holds text that is no colour, as it is typed:
   * with `hexApply="valid"` as Apply stays disabled; with `"always"` before Apply too (which still
   * calls `onBadHex`, for the kit's own message). Off by default.
   */
  markBadHex?: boolean
  /** Apply or Enter on a text that is no colour (with `hexApply="always"`): the kit shows its own message. */
  onBadHex?: (text: string) => void
  /**
   * More Colors: `true` (the default) opens a `ColorPicker` in the menu, with Apply and Back; a
   * function is called instead (the kit opens its own dialog, and the menu closes); `'native'`
   * draws the system's colour well (`input type="color"`, `${testId}-picker`) under a More Colors
   * heading, beside the hex field, which it fills (without the hex field, a colour chosen in it
   * picks); an element is drawn in the entry's place (the kit's own row); `false` draws no entry.
   */
  more?: boolean | (() => void) | 'native' | ReactElement
  labels?: ColorMenuLabels
  /**
   * Its test id; its parts are `${testId}-none`, `-theme`, `-standard`, `-colors` (one grid),
   * `-recent` (the grids), `-hex`, `-hex-apply`, `-more`, `-picker`, `-picker-apply` and
   * `-picker-back`.
   */
  testId?: string
  /** Test ids of single parts in place of `${testId}-<part>` (a kit's own: `{ 'hex-apply': 'sheet-fill-hex-ok' }`). */
  testIds?: Partial<Record<ColorMenuPart, string>>
}

/** A typed colour as `#RRGGBB` in capitals: `#RGB` or `#RRGGBB`, the `#` optional; `null` for anything else. */
function readHex(text: string): string | null {
  const rgb = parseHex(text)
  return rgb ? rgbToHex(rgb).toUpperCase() : null
}

/** The system's colour well: fills the hex field, or (`pick`) picks once the colour is chosen in it. */
function ColorWell({ value, label, onInput, onPick, testId }: { value: string; label: string; onInput?: (color: string) => void; onPick?: (color: string) => void; testId?: string }) {
  const well = useRef<HTMLInputElement>(null)
  const latest = useRef(onPick)
  latest.current = onPick
  // `change` is the colour chosen (the dialog closed); React's onChange is every `input` on the way.
  useEffect(() => {
    const element = well.current
    if (!element) return undefined
    const changed = () => latest.current?.(element.value.toUpperCase())
    element.addEventListener('change', changed)
    return () => element.removeEventListener('change', changed)
  }, [])
  return <input ref={well} type="color" className="kui-color-menu-well" aria-label={label} title={label} value={value.toLowerCase()} onChange={(event) => onInput?.(event.target.value.toUpperCase())} data-testid={testId} />
}

/**
 * A colour menu's content, for a `MenuButton` (the arrow of a `RibbonSplit` whose main button
 * applies the last colour) or a `Popover`: a row that sets no colour, the theme and standard
 * grids (the chosen colour marked), recent colours, a hex field with Apply, and More Colors. A
 * swatch, Apply or the none row picks and closes the menu; a bad hex marks the field and keeps the
 * menu open; More Colors shows a `ColorPicker` in the menu's place until Apply or Back. Swatches
 * may pick a value other than the colour they show (`ColorSwatch.value`: a theme colour by name).
 */
export function ColorMenu<V = string>({
  value,
  selected,
  onPick,
  none,
  theme = PALETTE_COLORS,
  standard = STANDARD_COLORS,
  oneGrid,
  recent = [],
  hex = true,
  hexApply = 'always',
  markBadHex,
  onBadHex,
  more = true,
  labels = {},
  testId,
  testIds = {},
}: ColorMenuProps<V>) {
  const t = useStrings()
  const close = useMenuClose()
  const [text, setText] = useState('')
  const [bad, setBad] = useState(false)
  const [picking, setPicking] = useState<RGB | null>(null)
  const part = (name: ColorMenuPart) => testIds[name] ?? (testId ? `${testId}-${name}` : undefined)
  const chosen: string | null | ((swatch: ColorSwatch<V>) => boolean) | undefined = selected ?? value
  const words = {
    theme: labels.theme ?? t('colorMenuTheme'),
    standard: labels.standard ?? t('colorMenuStandard'),
    recent: labels.recent ?? t('colorMenuRecent'),
    hex: labels.hex ?? t('colorPickerHex'),
    hexPlaceholder: labels.hexPlaceholder ?? '#3C5593',
    apply: labels.apply ?? t('colorMenuApply'),
    more: labels.more ?? t('colorMenuMore'),
    back: labels.back ?? t('colorMenuBack'),
  }
  const typed = readHex(text)
  const strict = hexApply === 'valid'
  const pick = (color: string) => {
    setText('')
    setBad(false)
    onPick(color)
    close()
  }
  const applyHex = () => {
    if (!typed) {
      if (strict) return
      setBad(true)
      onBadHex?.(text)
      return
    }
    pick(typed)
  }
  if (picking) {
    return (
      <div className="kui-color-menu" data-keep-open="" data-testid={testId}>
        <ColorPicker value={picking} onChange={(rgb) => setPicking(rgb)} testId={part('picker')} />
        <div className="kui-color-menu-actions">
          <Button variant="ghost" size="2xs" onClick={() => setPicking(null)} data-testid={part('picker-back')}>
            {words.back}
          </Button>
          <Button
            variant="primary"
            size="2xs"
            onClick={() => {
              onPick(rgbToHex(picking).toUpperCase())
              setPicking(null)
              close()
            }}
            data-testid={part('picker-apply')}
          >
            {words.apply}
          </Button>
        </div>
      </div>
    )
  }
  const native = more === 'native'
  const wellColor = typed ?? readHex(value ?? '') ?? '#000000'
  const well = native ? <ColorWell value={wellColor} label={words.more} onInput={
        hex
          ? (color) => {
              setText(color)
              setBad(false)
            }
          : undefined
      } onPick={hex ? undefined : pick} testId={part('picker')} /> : null
  return (
    <div className="kui-color-menu" data-testid={testId}>
      {none ? (
        <>
          <MenuItem icon={none.icon} label={none.label} checked={value === null ? true : undefined} onSelect={none.onPick} testId={none.testId ?? part('none')} />
          <MenuSeparator />
        </>
      ) : null}
      {oneGrid ? (
        theme || standard ? <ColorGrid<V> colors={[...(theme ?? []), ...(standard ?? [])]} onPick={(color) => onPick(color)} selected={chosen} testId={part('colors')} /> : null
      ) : (
        <>
          {theme ? (
            <>
              <div className="kui-color-menu-heading">{words.theme}</div>
              <ColorGrid<V> colors={theme} onPick={(color) => onPick(color)} selected={chosen} testId={part('theme')} />
            </>
          ) : null}
          {standard ? (
            <>
              <div className="kui-color-menu-heading">{words.standard}</div>
              <ColorGrid<V> colors={standard} onPick={(color) => onPick(color)} selected={chosen} testId={part('standard')} />
            </>
          ) : null}
        </>
      )}
      {recent.length ? (
        <>
          <div className="kui-color-menu-heading">{words.recent}</div>
          <ColorGrid<V> colors={recent} onPick={(color) => onPick(color)} selected={chosen} testId={part('recent')} />
        </>
      ) : null}
      {hex || more ? <MenuSeparator /> : null}
      {native ? <div className="kui-color-menu-heading">{words.more}</div> : null}
      {hex ? (
        <div className="kui-color-menu-hex" data-keep-open="">
          {well}
          <TextInput
            size="2xs"
            width={96}
            value={text}
            placeholder={words.hexPlaceholder}
            aria-label={words.hex}
            invalid={Boolean(markBadHex && text.trim() && !typed) || (!strict && bad)}
            onChange={(event) => {
              setText(event.target.value)
              setBad(false)
            }}
            onKeyDown={(event) => {
              // The field keeps its keys from the menu, Escape aside.
              if (event.key !== 'Escape') event.stopPropagation()
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                applyHex()
              }
            }}
            data-testid={part('hex')}
          />
          <Button variant="ghost" size="2xs" disabled={strict && !typed} onClick={applyHex} data-testid={part('hex-apply')}>
            {words.apply}
          </Button>
        </div>
      ) : native ? (
        <div className="kui-color-menu-hex" data-keep-open="">
          {well}
        </div>
      ) : null}
      {native || !more ? null : isValidElement(more) ? (
        more
      ) : typeof more === 'function' ? (
        <MenuItem icon={PaletteIcon} label={words.more} onSelect={more} testId={part('more')} />
      ) : (
        <div data-keep-open="">
          <button type="button" role="menuitem" className="kui-menu-item" onClick={() => setPicking(parseHex(value ?? '') ?? parseHex(text) ?? [0, 0, 0])} data-testid={part('more')}>
            <PaletteIcon size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span>{words.more}</span>
          </button>
        </div>
      )}
    </div>
  )
}

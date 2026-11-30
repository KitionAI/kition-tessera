import { useState } from 'react'
import { ColorMenu, MenuButton, RibbonButton, RibbonGroup, RibbonSplit, RibbonSplitArrow, STANDARD_COLORS, shadeColor, themeSwatches, type ThemeColorRef } from '@kition/tessera/ui'
import { BaselineIcon, BanIcon, PaintBucketIcon } from '@kition/tessera/icons/react'

// The document's theme: its colours by name, as the document has them now.
const THEME: Record<string, string> = {
  tx1: '#000000',
  bg1: '#FFFFFF',
  tx2: '#44546A',
  bg2: '#E7E6E6',
  accent1: '#4472C4',
  accent2: '#ED7D31',
  accent3: '#A5A5A5',
  accent4: '#FFC000',
  accent5: '#5B9BD5',
  accent6: '#70AD47',
}
const NAMES: Record<string, string> = { tx1: 'Text 1', bg1: 'Background 1', tx2: 'Text 2', bg2: 'Background 2' }
const nameOf = (scheme: string) => NAMES[scheme] ?? `Accent ${scheme.slice(6)}`

/** The colour a reference shows in the theme. */
function shown(color: ThemeColorRef): string {
  if (typeof color === 'string') return THEME[color] ?? color
  return shadeColor(THEME[color.scheme], color.lumMod, color.lumOff)
}

const same = (a: ThemeColorRef | null, b: ThemeColorRef) => JSON.stringify(a) === JSON.stringify(b)

export default function Demo() {
  // A shape's fill keeps a theme reference, so it follows a change of theme.
  const [fill, setFill] = useState<ThemeColorRef | null>({ scheme: 'accent1', lumMod: 60000, lumOff: 40000 })
  const [font, setFont] = useState('#C00000')
  const [message, setMessage] = useState('')
  const swatches = themeSwatches(
    Object.entries(THEME).map(([scheme, color]) => ({ scheme, color, label: nameOf(scheme) })),
    { testId: (key) => `fill-${key}` },
  )
  return (
    <div className="demo-stack">
      <div className="demo-ribbon">
        <RibbonGroup label="Shape">
          <RibbonSplit>
            <RibbonButton icon={PaintBucketIcon} label="Fill" size="icon" swatch={fill ? shown(fill) : 'transparent'} onClick={() => undefined} />
            <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Fill: more colours" open={open} onClick={toggle} />}>
              {/* Theme swatches pick a reference; Apply stays disabled until the field holds a colour. */}
              <ColorMenu<ThemeColorRef>
                theme={swatches}
                selected={(swatch) => swatch.value !== undefined && same(fill, swatch.value)}
                value={fill === null ? null : undefined}
                none={{ label: 'No Fill', icon: BanIcon, onPick: () => setFill(null) }}
                hexApply="valid"
                labels={{ hexPlaceholder: '#RRGGBB' }}
                onPick={(color) => setFill(color)}
                testId="fill"
              />
            </MenuButton>
          </RibbonSplit>
          <RibbonSplit>
            <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch={font} onClick={() => undefined} />
            <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} />}>
              {/* One grid, the system's colour well, and the kit's own message for a bad hex. */}
              <ColorMenu
                value={font}
                standard={STANDARD_COLORS}
                oneGrid
                more="native"
                onBadHex={(text) => setMessage(`“${text}” is not a colour: type #RGB or #RRGGBB.`)}
                onPick={(color) => {
                  setFont(color)
                  setMessage('')
                }}
                testId="font-color"
                testIds={{ 'hex-apply': 'font-color-hex-ok' }}
              />
            </MenuButton>
          </RibbonSplit>
        </RibbonGroup>
      </div>
      {message ? <span role="alert">{message}</span> : null}
    </div>
  )
}

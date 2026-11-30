import { useState } from 'react'
import { ColorMenu, MenuButton, RibbonButton, RibbonGroup, RibbonSplit, RibbonSplitArrow } from '@kition/tessera/ui'
import { BaselineIcon, BanIcon, PaintBucketIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [font, setFont] = useState<string | null>('#C00000')
  const [fill, setFill] = useState<string | null>(null)
  const [recent, setRecent] = useState<string[]>([])
  const remember = (color: string) => setRecent((list) => [color, ...list.filter((other) => other !== color)].slice(0, 10))
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Font">
        <RibbonSplit>
          <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch={font ?? '#000000'} onClick={() => undefined} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} />}>
            <ColorMenu
              value={font}
              none={{ label: 'Automatic', onPick: () => setFont(null) }}
              recent={recent}
              onPick={(color) => {
                setFont(color)
                remember(color)
              }}
              testId="font-color"
            />
          </MenuButton>
        </RibbonSplit>
        <RibbonSplit>
          <RibbonButton icon={PaintBucketIcon} label="Fill Color" size="icon" swatch={fill ?? 'transparent'} onClick={() => undefined} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Fill Color: more colours" open={open} onClick={toggle} />}>
            <ColorMenu value={fill} none={{ label: 'No Fill', icon: BanIcon, onPick: () => setFill(null) }} recent={recent} onPick={(color) => { setFill(color); remember(color) }} />
          </MenuButton>
        </RibbonSplit>
      </RibbonGroup>
    </div>
  )
}

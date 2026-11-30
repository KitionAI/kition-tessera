import { useState } from 'react'
import { ColorGrid, MenuButton, RibbonButton, RibbonGroup, RibbonSplit, RibbonSplitArrow } from '@kition/tessera/ui'
import { BaselineIcon, CrosshairIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [color, setColor] = useState('#FF0000')
  const [focus, setFocus] = useState(false)
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Font">
        <RibbonSplit testId="font-color">
          <RibbonButton icon={BaselineIcon} label="Font Color" size="icon" swatch={color} onClick={() => undefined} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Font Color: more colours" open={open} onClick={toggle} />}>
            <ColorGrid selected={color} onPick={setColor} />
          </MenuButton>
        </RibbonSplit>
      </RibbonGroup>
      <RibbonGroup label="View">
        <RibbonSplit size="large">
          <RibbonButton icon={CrosshairIcon} label="Focus" size="large" pressed={focus} onClick={() => setFocus(!focus)} />
          <MenuButton trigger={({ open, toggle }) => <RibbonSplitArrow label="Focus colours" open={open} onClick={toggle} />}>
            <ColorGrid colors={['#FFF2CC', '#DEEBF6', '#E2EFD9']} onPick={() => setFocus(true)} />
          </MenuButton>
        </RibbonSplit>
      </RibbonGroup>
    </div>
  )
}

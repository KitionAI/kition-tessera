import { useState } from 'react'
import { PaintPair, type PaintPairSide } from '@kition/tessera/ui'

export default function Demo() {
  const [fill, setFill] = useState<string | null>('#5645d4')
  const [stroke, setStroke] = useState<string | null>('#1a1a1a')
  const [active, setActive] = useState<PaintPairSide>('fill')
  return (
    <div className="demo-row">
      <PaintPair
        fill={{ color: fill }}
        stroke={{ color: stroke }}
        active={active}
        onActiveChange={setActive}
        onOpen={(side) => (side === 'fill' ? setFill('#ff6b6b') : setStroke(null))}
        onSwap={() => {
          setFill(stroke)
          setStroke(fill)
        }}
        onDefault={() => {
          setFill('#ffffff')
          setStroke('#000000')
        }}
      />
      <span>Editing the {active}</span>
    </div>
  )
}

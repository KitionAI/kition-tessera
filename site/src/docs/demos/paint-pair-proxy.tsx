import { useState } from 'react'
import { PaintPair, type PaintPairSide } from '@kition/tessera/ui'

export default function Demo() {
  const [active, setActive] = useState<PaintPairSide>('fill')
  const [readOnly, setReadOnly] = useState(false)
  const [said, setSaid] = useState('A click brings a square forward; only a double-click opens it.')
  return (
    <div className="demo-stack">
      <PaintPair
        testId="demo-proxy"
        fill={{ color: '#5645d4' }}
        stroke={{ color: '#1a1a1a' }}
        active={active}
        onActiveChange={setActive}
        openOn="double-click"
        onOpen={(side) => setSaid(`Open the ${side} picker`)}
        onSwap={() => setSaid('Swapped')}
        onDefault={() => setSaid('Defaults')}
        swapDisabled={readOnly}
        defaultDisabled={readOnly}
      />
      <label className="demo-row">
        <input type="checkbox" checked={readOnly} onChange={(event) => setReadOnly(event.target.checked)} /> Read-only document
      </label>
      <span style={{ color: 'var(--kit-text-muted)' }}>{said}</span>
    </div>
  )
}

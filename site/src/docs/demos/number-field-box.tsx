import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [opacity, setOpacity] = useState(80)
  const [start, setStart] = useState(1.234567)
  return (
    <div className="demo-row">
      {/* Drag the number itself; click it without dragging to type. */}
      <NumberField label="Opacity" lead={false} scrubBox pixelsPerStep={1} min={0} max={100} unit="%" value={opacity} onChange={(value) => setOpacity(value)} width={80} size="2xs" />
      {/* A narrow field: shortened while not typed in, the whole value in its tooltip. */}
      <NumberField label="Start" lead={false} scrubBox fit={4} precision={6} step={0.01} unit="s" value={start} onChange={(value) => setStart(value)} width={64} size="2xs" />
    </div>
  )
}

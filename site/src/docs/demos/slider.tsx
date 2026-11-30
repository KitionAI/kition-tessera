import { useState } from 'react'
import { Slider } from '@kition/tessera/ui'

export default function Demo() {
  const [opacity, setOpacity] = useState(80)
  const [zoom, setZoom] = useState(1)
  return (
    <div className="demo-stack">
      <label className="demo-row">
        Opacity <Slider value={opacity} onChange={setOpacity} label="Opacity" width={160} testId="opacity" /> {opacity}%
      </label>
      <label className="demo-row">
        Zoom <Slider scale="log" min={0.1} max={4} step={0.01} value={zoom} onChange={setZoom} label="Zoom" width={160} /> {Math.round(zoom * 100)}%
      </label>
    </div>
  )
}

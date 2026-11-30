import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  // Two shapes are selected: their widths differ, so the field is mixed.
  const [widths, setWidths] = useState([120, 80])
  const [delay, setDelay] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const [opacity, setOpacity] = useState(100)
  const [preview, setPreview] = useState<number | null>(null)
  const [steps, setSteps] = useState(0)
  const mixed = widths[0] !== widths[1]
  return (
    <div className="demo-stack">
      {/* Type a width to give both shapes the same one. */}
      <NumberField label="W" value={mixed ? null : widths[0]} mixed={mixed} min={1} max={10000} unit="px" onChange={(value) => setWidths([value, value])} />
      {/* No transition yet: blank, with its placeholder. */}
      <NumberField label="Delay" value={delay} placeholder="None" min={0} max={60} step={0.1} unit="s" onChange={(value) => setDelay(value)} />
      {/* No bounds: any number. */}
      <NumberField label="Offset" value={offset} onChange={(value) => setOffset(value)} />
      {/* The kit shows each value of a drag at once; the drag still ends with one final value, one step. */}
      <NumberField
        label="Opacity"
        value={preview ?? opacity}
        min={0}
        max={100}
        unit="%"
        onChange={(value, final) => {
          if (!final) {
            setPreview(value)
            return
          }
          setPreview(null)
          setOpacity(value)
          setSteps((count) => count + 1)
        }}
      />
      <span>Steps: {steps}</span>
    </div>
  )
}

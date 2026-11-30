import { useState } from 'react'
import { NumberField, parseNumberExpression } from '@kition/tessera/ui'
import { ApertureIcon, ClockIcon, RotateCwIcon } from '@kition/tessera/icons/react'

// Every length in metres; a field in millimetres says so with `{ unit: 'mm' }`.
const LENGTHS = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048 }
const ANGLES = { deg: 1, '°': 1, rad: 180 / Math.PI }

export default function Demo() {
  const [duration, setDuration] = useState(0.5)
  const [x, setX] = useState(1.5)
  const [lens, setLens] = useState(50)
  const [angle, setAngle] = useState(90)
  return (
    <div className="demo-stack">
      {/* Arrows step 0.25 s; a typed 1.37 s keeps its hundredths. */}
      <NumberField label="Duration" icon={ClockIcon} value={duration} min={0} max={60} step={0.25} precision={2} unit="s" size="2xs" selectOnFocus onChange={setDuration} />
      {/* Type 50cm, 1m 20cm, 2*0.3 or 2 + 2mm (4 mm); a bad entry shakes and goes back. */}
      <NumberField label="Location X" grip value={x} min={-1000} max={1000} step={0.1} precision={4} unit="m" parse={(text) => parseNumberExpression(text, LENGTHS, { unit: 'm' })} fineShift onChange={(value) => setX(value)} />
      {/* In millimetres: 35 is 35 mm, 5cm is 50 mm. */}
      <NumberField label="Focal Length" icon={ApertureIcon} value={lens} min={1} max={5000} step={1} precision={2} unit="mm" parse={(text) => parseNumberExpression(text, LENGTHS, { unit: 'mm' })} onChange={(value) => setLens(value)} />
      <NumberField label="Rotation" icon={RotateCwIcon} value={angle} min={-360} max={360} step={1} precision={2} unit="°" parse={(text) => parseNumberExpression(text, ANGLES, { unit: '°' })} wheel onChange={(value) => setAngle(value)} />
    </div>
  )
}

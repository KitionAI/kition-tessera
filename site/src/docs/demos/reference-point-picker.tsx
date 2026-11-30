import { useState } from 'react'
import { NumberField, ReferencePointPicker, type ReferencePoint } from '@kition/tessera/ui'

export default function Demo() {
  const [point, setPoint] = useState<ReferencePoint>(0)
  const [box] = useState({ x: 40, y: 20, width: 120, height: 80 })
  // X and Y of the point chosen on the box.
  const x = box.x + ((point % 3) * box.width) / 2
  const y = box.y + (Math.floor(point / 3) * box.height) / 2
  return (
    <div className="demo-row">
      <ReferencePointPicker value={point} onChange={setPoint} label="Reference point" testId="ref" />
      <NumberField label="X" value={x} size="2xs" width={88} onChange={() => {}} />
      <NumberField label="Y" value={y} size="2xs" width={88} onChange={() => {}} />
    </div>
  )
}

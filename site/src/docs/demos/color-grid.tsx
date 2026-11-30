import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const GRIDLINES = [
  { color: '#D4D4D4', label: 'Light Gray' },
  { color: '#808080', label: 'Gray' },
  { color: '#000000', label: 'Black' },
  { color: '#4472C4', label: 'Blue' },
  { color: '#C00000', label: 'Dark Red' },
]

export default function Demo() {
  const [color, setColor] = useState('#808080')
  return <ColorGrid colors={GRIDLINES.map((swatch, index) => ({ ...swatch, testId: `gridline-${index}` }))} selected={color} onPick={setColor} testId="gridline-colors" />
}

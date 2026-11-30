import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const MARKERS = ['#e03131', '#f08c00', '#fcc419', '#2f9e44', '#1c7ed6', '#7048e8', '#c2255c', '#495057']

export default function Demo() {
  const [color, setColor] = useState('#1c7ed6')
  return <ColorGrid colors={MARKERS} columns={4} swatchSize={24} selected={color} onPick={(picked) => setColor(String(picked))} />
}

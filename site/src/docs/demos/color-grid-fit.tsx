import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const SWATCHES = [
  { color: '#c00000', label: 'Red', title: 'Red: global, CMYK 0/100/100/25', mark: <span>◤</span>, markAt: 'top-start' as const },
  { color: '#ffc000', label: 'Gold', title: 'Gold: spot colour', mark: <span>●</span>, markAt: 'bottom-end' as const },
  { color: '#00b050', label: 'Green' },
  { color: '#0070c0', label: 'Blue', title: null },
  ...['#7030a0', '#5645d4', '#262626', '#7f7f7f', '#d9d9d9', '#ffffff', '#f4b183', '#a9d18e', '#9dc3e6', '#ffd966'].map((color) => ({ color, label: color })),
]

export default function Demo() {
  const [picked, setPicked] = useState<string | null>('#c00000')
  return (
    <div className="demo-stack" style={{ resize: 'horizontal', overflow: 'auto', width: 220, minWidth: 80, border: '1px dashed var(--kit-border)' }}>
      <ColorGrid label="Swatches" testId="demo-fit-grid" columns="fit" swatchSize={22} colors={SWATCHES} selected={picked} onPick={(value) => setPicked(String(value))} />
    </div>
  )
}

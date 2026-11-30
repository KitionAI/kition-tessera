import { useState } from 'react'
import { ColorGrid } from '@kition/tessera/ui'

const SWATCHES = ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0']

export default function Demo() {
  const [picked, setPicked] = useState<string[]>(['#FFC000'])
  const [options, setOptions] = useState<string | null>(null)
  return (
    <div className="demo-stack">
      <ColorGrid
        colors={SWATCHES}
        selected={(swatch) => picked.includes(swatch.color)}
        onPick={(color, event) => {
          const value = String(color)
          if (event.shiftKey || event.metaKey || event.ctrlKey) setPicked((was) => (was.includes(value) ? was.filter((one) => one !== value) : [...was, value]))
          else setPicked([value])
        }}
        onActivate={(color) => setOptions(String(color))}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>Picked {picked.join(', ')}{options ? ` · options of ${options}` : ''}</span>
    </div>
  )
}

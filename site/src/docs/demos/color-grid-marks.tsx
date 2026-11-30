import { ColorGrid } from '@kition/tessera/ui'
import { Grid3x3Icon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <ColorGrid
      label="Swatches"
      columns={6}
      swatchSize={20}
      colors={[
        { color: '', none: true, label: 'None' },
        { color: '', mixed: true, label: 'Mixed' },
        { color: '#5645d4', label: 'Brand' },
        { color: '#e03131', label: 'Spot red', mark: <span style={{ fontSize: 8 }}>●</span> },
        { color: '', paint: 'linear-gradient(90deg, #5645d4, #ff6b6b)', label: 'Gradient' },
        { color: '', paint: 'linear-gradient(var(--kit-surface-muted), var(--kit-surface-muted))', mark: <Grid3x3Icon size={12} />, label: 'Pattern' },
      ]}
      onMouseDown={(event) => event.preventDefault()}
      onPick={() => undefined}
    />
  )
}

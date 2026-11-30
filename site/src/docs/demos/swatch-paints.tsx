import { SwatchButton } from '@kition/tessera/ui'
import { ImageIcon, Grid3x3Icon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-row">
      <SwatchButton color="#5645d4" alpha={0.4} aria-label="Fill, 40%" />
      <SwatchButton color="#5645d4" alpha={0.4} alphaSample="split" aria-label="Fill, 40%, split" />
      <SwatchButton color={null} paint="linear-gradient(90deg, #ff6b6b, #5645d4)" aria-label="Linear gradient" />
      <SwatchButton color={null} paint="linear-gradient(var(--kit-surface-muted), var(--kit-surface-muted))" mark={<ImageIcon size={12} />} aria-label="Image" />
      <SwatchButton color={null} paint="linear-gradient(var(--kit-surface-muted), var(--kit-surface-muted))" mark={<Grid3x3Icon size={12} />} aria-label="Pattern" />
      <SwatchButton color={null} mixed aria-label="Mixed fills" />
      <SwatchButton color="#1a1a1a" ring aria-label="Stroke" />
      <SwatchButton color="#e8590c" alpha={0.6} label="#E8590C 60%" />
    </div>
  )
}

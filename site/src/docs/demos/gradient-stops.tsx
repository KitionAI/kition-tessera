import { useState } from 'react'
import { GradientStops, SwatchButton, gradientCss, type GradientStop } from '@kition/tessera/ui'

export default function Demo() {
  const [stops, setStops] = useState<GradientStop[]>([
    { key: 'a', at: 0, color: '#5645d4' },
    { key: 'b', at: 0.6, color: '#ff6b6b' },
    { key: 'c', at: 1, color: '#ffd43b', alpha: 0.5 },
  ])
  const [midpoints, setMidpoints] = useState([0.5, 0.5])
  const [chosen, setChosen] = useState<string | null>('a')
  const next = stops.length
  return (
    <div className="demo-stack" style={{ width: 280 }}>
      <GradientStops
        stops={stops}
        midpoints={midpoints}
        selected={chosen}
        onSelect={setChosen}
        onMove={(key, at) => setStops((all) => all.map((stop) => (stop.key === key ? { ...stop, at } : stop)))}
        onAdd={(at) => {
          const key = `s${next}`
          setStops((all) => [...all, { key, at, color: '#868e96' }])
          setMidpoints((all) => [...all, 0.5])
          setChosen(key)
        }}
        onRemove={(key) => {
          setStops((all) => all.filter((stop) => stop.key !== key))
          setMidpoints((all) => all.slice(1))
        }}
        onMidpoint={(index, fraction) => setMidpoints((all) => all.map((mid, at) => (at === index ? fraction : mid)))}
      />
      <div className="demo-row">
        <SwatchButton color={null} paint={gradientCss(stops, midpoints)} aria-label="The gradient" />
        <span>{chosen ? `Stop ${chosen}` : 'No stop chosen'}</span>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { GradientStops, type GradientStop } from '@kition/tessera/ui'

let next = 3

export default function Demo() {
  const [stops, setStops] = useState<GradientStop[]>([
    { key: 's1', at: 0, color: '#5645d4' },
    { key: 's2', at: 1, color: '#f5a623' },
  ])
  const [mids, setMids] = useState([0.5])
  const [selected, setSelected] = useState<string | null>('s1')
  return (
    <div className="demo-stack" style={{ maxWidth: 320 }}>
      <GradientStops
        testId="demo-design-gradient"
        data={{ path: 'fill' }}
        barTitle="Press under the bar to add a stop"
        trackAdds
        removeOff="away"
        removeDistance={16}
        midpointRange={[0.13, 0.87]}
        stops={stops}
        midpoints={mids}
        selected={selected}
        onSelect={setSelected}
        onAdd={(at) => {
          const key = `s${next++}`
          setStops((was) => [...was, { key, at, color: '#2bb673' }])
          setMids((was) => [...was, 0.5])
          setSelected(key)
          return key
        }}
        onMove={(key, at) => setStops((was) => was.map((stop) => (stop.key === key ? { ...stop, at } : stop)))}
        onRemove={(key) => {
          setStops((was) => was.filter((stop) => stop.key !== key))
          setMids((was) => was.slice(0, -1))
        }}
        onMidpoint={(index, fraction) => setMids((was) => was.map((mid, at) => (at === index ? fraction : mid)))}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>{stops.length} stops; a press under the bar adds one and drags it; drag one 16 px above or below to remove it.</span>
    </div>
  )
}

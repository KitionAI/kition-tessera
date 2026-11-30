import { useState } from 'react'
import { Gallery } from '@kition/tessera/ui'

const CLIPS = [
  { key: 'a', label: 'Interview.mov', width: 128 },
  { key: 'b', label: 'Phone.mp4', width: 40 },
  { key: 'c', label: 'Drone.mov', width: 128 },
  { key: 'd', label: 'Logo.png', width: 72 },
  { key: 'e', label: 'Square.mp4', width: 72 },
]

export default function Demo() {
  const [chosen, setChosen] = useState<string[]>(['a'])
  const [dropped, setDropped] = useState('Drag clips here')
  return (
    <div className="demo-stack">
      <Gallery
        label="Clips"
        flow
        cellSize={{ width: 72, height: 72 }}
        gap={6}
        selected={chosen}
        onPick={(key, event) => setChosen((was) => (event.shiftKey || event.metaKey || event.ctrlKey ? (was.includes(key) ? was.filter((one) => one !== key) : [...was, key]) : [key]))}
        items={CLIPS.map((clip) => ({ key: clip.key, label: clip.label, width: clip.width, preview: <span>{clip.label}</span> }))}
        onDragStart={(_key, event, keys) => event.dataTransfer.setData('text/plain', keys.join(','))}
      />
      <div
        className="demo-target"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          setDropped(`Dropped: ${event.dataTransfer.getData('text/plain')}`)
        }}
      >
        {dropped}
      </div>
    </div>
  )
}

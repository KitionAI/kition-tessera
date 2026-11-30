import { useRef, useState } from 'react'
import { Button, Gallery, type GalleryHandle } from '@kition/tessera/ui'

const ITEMS = [
  { key: 'bin-a', label: 'Bin A', bin: true },
  { key: 'bin-b', label: 'Bin B', bin: true },
  ...Array.from({ length: 10 }, (_, index) => ({ key: `clip-${index + 1}`, label: `Clip ${index + 1}.mov`, bin: false })),
]

export default function Demo() {
  const [chosen, setChosen] = useState<string[]>(['clip-1'])
  const [said, setSaid] = useState('A press picks; the keyboard stays on the editor (the frame).')
  const strip = useRef<GalleryHandle>(null)
  return (
    <div className="demo-stack">
      <div
        tabIndex={0}
        className="demo-frame"
        data-testid="demo-editor"
        onKeyDown={(event) => {
          if (event.key.startsWith('Arrow')) setSaid(`The editor heard ${event.key}`)
        }}
      >
        <Gallery
          label="Project"
          testId="demo-icons"
          data={{ view: 'icons' }}
          cell="card"
          keepFocus
          keys={false}
          cellSize={{ width: 96, height: 72 }}
          gap={6}
          style={{ maxHeight: 180, overflow: 'auto' }}
          selected={chosen}
          onPick={(key, event) => setChosen((was) => (event.shiftKey || event.metaKey || event.ctrlKey ? [...new Set([...was, key])] : [key]))}
          onContextMenu={(key) => setSaid(`Menu for ${key}; the focus did not move`)}
          onDragStart={(_key, event, keys) => event.dataTransfer.setData('text/plain', keys.join(','))}
          cellDrop={{
            canDrop: (key) => key.startsWith('bin-'),
            onDrop: (key, event) => setSaid(`Dropped ${event.dataTransfer.getData('text/plain') || 'files'} on ${key}`),
          }}
          onRangeChange={(from, to) => setSaid(`Drawing cells ${from}–${to - 1}`)}
          handle={strip}
          items={ITEMS.map((item) => ({ key: item.key, label: item.label, draggable: !item.bin, preview: <span>{item.bin ? '📁' : '▶'}</span>, body: <span>{item.label}</span> }))}
        />
      </div>
      <div className="demo-row">
        <Button size="sm" onClick={() => strip.current?.scrollTo('clip-10')}>
          Scroll to Clip 10
        </Button>
        <span style={{ color: 'var(--kit-text-muted)' }} data-testid="demo-icons-said">
          {said}
        </span>
      </div>
    </div>
  )
}

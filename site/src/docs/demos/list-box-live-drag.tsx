import { useState } from 'react'
import { ListBox } from '@kition/tessera/ui'

export default function Demo() {
  const [slides, setSlides] = useState(['Title', 'Agenda', 'Results', 'Roadmap', 'Team', 'Questions'])
  const [selected, setSelected] = useState<string[]>(['Results'])
  return (
    <ListBox
      label="Slides"
      selection="multiple"
      selected={selected}
      onSelect={(keys) => setSelected(keys)}
      rows={slides.map((name, at) => ({ key: name, label: `${at + 1}  ${name}` }))}
      rowHeight={40}
      rowPitch={46}
      dropPositions="between"
      pointerDrag={{
        live: true,
        scrollDelay: 350,
        preview: (drag) => <span>{drag.keys.length === 1 ? drag.keys[0] : `${drag.keys.length} slides`}</span>,
        onDrop: (target, drag) =>
          setSlides((was) => {
            const rest = was.filter((name) => !drag.keys.includes(name))
            const at = target.key === null ? rest.length : rest.indexOf(target.key) + (target.position === 'after' ? 1 : 0)
            return [...rest.slice(0, at), ...was.filter((name) => drag.keys.includes(name)), ...rest.slice(at)]
          }),
      }}
      style={{ width: 220, height: 300 }}
    />
  )
}

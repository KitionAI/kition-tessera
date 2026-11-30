import { useState } from 'react'
import { Gallery, MenuButton, Button } from '@kition/tessera/ui'
import { StarIcon } from '@kition/tessera/icons/react'

const tint = (color: string) => (
  <span style={{ display: 'grid', gridTemplateRows: 'repeat(4, 1fr)', gap: 1, width: '100%', height: '100%' }}>
    <span style={{ background: color }} />
    <span style={{ background: `color-mix(in srgb, ${color} 25%, transparent)` }} />
    <span />
    <span style={{ background: `color-mix(in srgb, ${color} 25%, transparent)` }} />
  </span>
)

export default function Demo() {
  const [styles, setStyles] = useState(['Light 1', 'Medium 2', 'Dark 3', 'My style'])
  const [current, setCurrent] = useState('Medium 2')
  const colors: Record<string, string> = { 'Light 1': '#9aa5b1', 'Medium 2': '#5645d4', 'Dark 3': '#1a1a1a', 'My style': '#18794e' }
  return (
    <MenuButton portal trigger={({ toggle }) => <Button size="xs" onClick={toggle}>Table styles ▾</Button>}>
      <Gallery
        label="Table styles"
        cellRole="button"
        cellSize={{ width: 56, height: 40 }}
        gap={4}
        selected={current}
        onPick={(key) => setCurrent(key)}
        onRemove={(key) => setStyles((all) => all.filter((name) => name !== key))}
        items={styles.map((name) => ({ key: name, label: name, preview: tint(colors[name]), removable: name === 'My style', mark: name === 'Medium 2' ? <StarIcon size={10} /> : undefined }))}
      />
    </MenuButton>
  )
}

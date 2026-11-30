import { useState } from 'react'
import { ContextMenu, MenuItem, MenuSeparator, SubMenu, toast, type ContextMenuPoint } from '@kition/tessera/ui'

const CATEGORIES = [
  { label: 'Input', nodes: ['Image', 'Render Layers', 'Value', 'RGB'] },
  { label: 'Color', nodes: ['Mix', 'Invert Color', 'Hue/Saturation', 'Brightness/Contrast'] },
  { label: 'Filter', nodes: ['Blur', 'Glare', 'Sharpen'] },
]

export default function Demo() {
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  return (
    <>
      <div
        className="demo-target"
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        Right-click to add a node
      </div>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Add" filter={{ placeholder: 'Search nodes' }}>
        {CATEGORIES.map((category) => (
          <SubMenu key={category.label} label={category.label}>
            {category.nodes.map((node) => (
              <MenuItem key={node} label={node} keywords={category.label} onSelect={() => toast('info', `Add ${node}`)} />
            ))}
          </SubMenu>
        ))}
        <MenuSeparator />
        <MenuItem label="Frame" onSelect={() => toast('info', 'Add Frame')} />
      </ContextMenu>
    </>
  )
}

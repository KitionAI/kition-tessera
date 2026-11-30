import { useState } from 'react'
import { TreeView, type ListRow } from '@kition/tessera/ui'
import { ClapperboardIcon, FolderIcon, ImageIcon, VideoIcon } from '@kition/tessera/icons/react'

type Item = { id: string; name: string; type: 'folder' | 'comp' | 'video' | 'image'; parent: string | null }

const START: Item[] = [
  { id: 'f1', name: 'Footage', type: 'folder', parent: null },
  { id: 'v1', name: 'interview.mov', type: 'video', parent: 'f1' },
  { id: 'v2', name: 'b-roll.mp4', type: 'video', parent: 'f1' },
  { id: 'f2', name: 'Stills', type: 'folder', parent: null },
  { id: 'i1', name: 'logo.png', type: 'image', parent: 'f2' },
  { id: 'c1', name: 'Main Comp', type: 'comp', parent: null },
]
const ICONS = { folder: FolderIcon, comp: ClapperboardIcon, video: VideoIcon, image: ImageIcon }

export default function Demo() {
  const [items, setItems] = useState(START)
  const [open, setOpen] = useState<Record<string, boolean>>({ f1: true, f2: true })
  const [selected, setSelected] = useState<string[]>([])
  const byId = (id: string | null) => items.find((item) => item.id === id)
  // Tree order: each folder's items under it.
  const rows: ListRow[] = []
  const walk = (parent: string | null, depth: number) => {
    for (const item of items.filter((each) => each.parent === parent)) {
      rows.push({ key: item.id, label: item.name, icon: ICONS[item.type], depth, expanded: item.type === 'folder' ? (open[item.id] ?? true) : undefined, testId: `item-${item.id}` })
      if (item.type === 'folder' && open[item.id] !== false) walk(item.id, depth + 1)
    }
  }
  walk(null, 0)
  return (
    <div className="demo-stack">
      <div className="demo-frame" style={{ width: 280 }}>
        <TreeView
          label="Project"
          rows={rows}
          // The list itself holds the keyboard, and the selection keeps the order it was made in.
          focus="list"
          selection="multiple"
          selectionOrder="click"
          selected={selected}
          onSelect={setSelected}
          onToggle={(key, expanded) => setOpen((now) => ({ ...now, [key]: expanded }))}
          clearOnBackground
          // A drop over an item lands in its folder, which is marked.
          resolveDrop={({ key }) => {
            const over = byId(key)
            const folder = over ? (over.type === 'folder' ? over.id : over.parent) : null
            return { key: folder, position: 'inside' }
          }}
          pointerDrag={{
            canDrop: (target, drag) => !drag.keys.includes(target.key ?? ''),
            onDrop: (target, drag) => setItems((now) => now.map((item) => (drag.keys.includes(item.id) ? { ...item, parent: target.key } : item))),
          }}
          data={{ selection: selected.join(' ') }}
          style={{ height: 200 }}
          testId="project"
        />
      </div>
      <span>Selected in order: {selected.map((id) => byId(id)?.name).join(', ') || 'nothing'}</span>
    </div>
  )
}

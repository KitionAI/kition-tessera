import { useState } from 'react'
import { IconButton, TreeView, type ListRow } from '@kition/tessera/ui'
import { BoxIcon, CameraIcon, EyeIcon, EyeOffIcon, LightbulbIcon } from '@kition/tessera/icons/react'

type Item = { id: string; name: string; parent: string | null; kind: 'mesh' | 'light' | 'camera' }

const START: Item[] = [
  { id: 'cube', name: 'Cube', parent: null, kind: 'mesh' },
  { id: 'bevel', name: 'Bevel', parent: 'cube', kind: 'mesh' },
  { id: 'light', name: 'Light', parent: null, kind: 'light' },
  { id: 'camera', name: 'Camera', parent: null, kind: 'camera' },
]
const ICONS = { mesh: BoxIcon, light: LightbulbIcon, camera: CameraIcon }
const MIME = 'application/x-outliner-object'

export default function Demo() {
  const [items, setItems] = useState(START)
  const [open, setOpen] = useState<Record<string, boolean>>({ cube: true })
  const [hidden, setHidden] = useState<string[]>([])
  const [selected, setSelected] = useState<string[]>([])
  // Rows in display order: each object, then its children, one level deeper.
  const rows: ListRow[] = []
  const add = (parent: string | null, depth: number) => {
    for (const item of items.filter((one) => one.parent === parent)) {
      const children = items.some((one) => one.parent === item.id)
      const off = hidden.includes(item.id)
      rows.push({
        key: item.id,
        label: item.name,
        icon: ICONS[item.kind],
        depth,
        expanded: children ? (open[item.id] ?? true) : undefined,
        testId: 'outliner-item',
        data: { name: item.name, hidden: off || undefined },
        trailing: <IconButton icon={off ? EyeOffIcon : EyeIcon} label={off ? `Show ${item.name}` : `Hide ${item.name}`} size="4xs" tabIndex={-1} onClick={() => setHidden((all) => (off ? all.filter((id) => id !== item.id) : [...all, item.id]))} />,
      })
      add(item.id, depth + 1)
    }
  }
  add(null, 0)
  const within = (id: string, ancestor: string): boolean => {
    const parent = items.find((one) => one.id === id)?.parent
    return parent != null && (parent === ancestor || within(parent, ancestor))
  }
  return (
    <div className="demo-frame" style={{ width: 280, height: 180 }}>
      <TreeView
        label="Outliner"
        selection="multiple"
        shiftSelect="toggle"
        rows={rows}
        selected={selected}
        onSelect={setSelected}
        onToggle={(key, expanded) => setOpen((was) => ({ ...was, [key]: expanded }))}
        draggable
        onDragStart={(key, event) => event.dataTransfer.setData(MIME, key)}
        canDrop={(target, event) => event.dataTransfer.types.includes(MIME)}
        onDrop={(target, event) => {
          const id = event.dataTransfer.getData(MIME)
          // Onto an object: it becomes the parent (never one inside the object); onto the empty space: no parent.
          if (!id || target.key === id || (target.key && within(target.key, id))) return
          setItems((all) => all.map((one) => (one.id === id ? { ...one, parent: target.key } : one)))
        }}
        clearOnBackground
        style={{ height: '100%' }}
        testId="outliner"
      />
    </div>
  )
}

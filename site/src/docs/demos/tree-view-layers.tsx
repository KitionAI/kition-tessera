import { useMemo, useRef, useState } from 'react'
import { EyeButton, TreeView, type ListDropPosition, type ListHandle, type ListRow } from '@kition/tessera/ui'
import { CircleIcon, LayersIcon, SquareIcon } from '@kition/tessera/icons/react'

type Node = { id: string; name: string; kind: 'layer' | 'object'; visible: boolean; children: string[] }

/** Two layers, the first holding 400 objects: the list draws only the rows in view. */
function start(): Record<string, Node> {
  const nodes: Record<string, Node> = {}
  const objects = Array.from({ length: 400 }, (_, index) => `o${index}`)
  for (const [index, id] of objects.entries()) nodes[id] = { id, name: `${index % 2 ? 'Ellipse' : 'Rectangle'} ${index + 1}`, kind: 'object', visible: true, children: [] }
  nodes.l1 = { id: 'l1', name: 'Artwork', kind: 'layer', visible: true, children: objects }
  nodes.l2 = { id: 'l2', name: 'Guides', kind: 'layer', visible: true, children: [] }
  return nodes
}

export default function Demo() {
  const [nodes, setNodes] = useState(start)
  const [layers, setLayers] = useState(['l1', 'l2'])
  const [open, setOpen] = useState<Record<string, boolean>>({ l1: true, l2: true })
  const [selected, setSelected] = useState<string[]>([])
  const tree = useRef<ListHandle>(null)
  const parentOf = (id: string) => layers.find((layer) => nodes[layer].children.includes(id))
  const rows = useMemo(() => {
    const out: ListRow[] = []
    for (const layer of layers) {
      const node = nodes[layer]
      const eye = (target: Node) => <EyeButton visible={target.visible} label={target.visible ? 'Hide' : 'Show'} tabIndex={-1} onPress={() => setNodes((now) => ({ ...now, [target.id]: { ...target, visible: !target.visible } }))} />
      out.push({ key: layer, label: node.name, kind: 'layer', icon: LayersIcon, expanded: open[layer] ?? true, start: eye(node), testId: `layer-${layer}` })
      if (open[layer] === false) continue
      for (const id of node.children) {
        const child = nodes[id]
        out.push({ key: id, label: child.name, kind: 'object', depth: 1, icon: child.name.startsWith('Ellipse') ? CircleIcon : SquareIcon, muted: !child.visible || !node.visible, start: eye(child) })
      }
    }
    return out
  }, [layers, nodes, open])
  // A layer goes before or after another layer; objects go into a layer or between objects.
  const move = (keys: string[], target: string | null, position: ListDropPosition) => {
    if (target === null) return
    if (nodes[keys[0]].kind === 'layer') {
      const rest = layers.filter((layer) => !keys.includes(layer))
      const at = rest.indexOf(target) + (position === 'after' ? 1 : 0)
      setLayers([...rest.slice(0, at), ...keys, ...rest.slice(at)])
      return
    }
    setNodes((now) => {
      const next = { ...now }
      for (const layer of layers) next[layer] = { ...next[layer], children: next[layer].children.filter((id) => !keys.includes(id)) }
      const into = now[target].kind === 'layer' ? target : parentOf(target)!
      const children = next[into].children
      const at = now[target].kind === 'layer' ? 0 : children.indexOf(target) + (position === 'after' ? 1 : 0)
      next[into] = { ...next[into], children: [...children.slice(0, at), ...keys, ...children.slice(at)] }
      return next
    })
  }
  return (
    <div className="demo-frame" style={{ width: 300 }}>
      <TreeView
        label="Layers"
        rows={rows}
        rowHeight={26}
        virtual
        selection="multiple"
        selected={selected}
        onSelect={setSelected}
        onToggle={(key, expanded) => setOpen((now) => ({ ...now, [key]: expanded }))}
        // Where a row may land depends on what is dragged and what it is over.
        dropPositions="any"
        resolveDrop={({ key, position }) => (key === null ? null : { key, position: nodes[key].kind === 'layer' && position === 'inside' ? 'inside' : position === 'inside' ? 'after' : position })}
        pointerDrag={{
          canDrop: (target, drag) => nodes[drag.keys[0]].kind === nodes[target.key!].kind || (target.position === 'inside' && nodes[target.key!].kind === 'layer'),
          onDrop: (target, drag) => move(drag.keys, target.key, target.position),
        }}
        // Delete removes the object with the keyboard; the row that takes its place gets the keyboard.
        handle={tree}
        onKeyDown={(event) => {
          const key = tree.current?.active()
          if (event.key !== 'Delete' || !key || nodes[key]?.kind !== 'object') return
          event.preventDefault()
          setNodes((now) => {
            const next = { ...now }
            for (const layer of layers) next[layer] = { ...next[layer], children: next[layer].children.filter((id) => id !== key) }
            return next
          })
        }}
        onFocusLost={() => tree.current?.focus()}
        data={{ rows: rows.length }}
        style={{ height: 280 }}
        testId="layers"
      />
    </div>
  )
}

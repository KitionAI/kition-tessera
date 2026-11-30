import { DockArea, type DockGroup } from '@kition/tessera/ui'

const GROUPS: DockGroup[] = [
  { id: 'pages', defaultHeight: 200, tabs: [{ id: 'pages', label: 'Pages', render: () => <p>Pages</p> }] },
  { id: 'layers', defaultHeight: 200, tabs: [{ id: 'layers', label: 'Layers', render: () => <p>Layers</p> }] },
  { id: 'swatches', defaultHeight: 160, column: 1, tabs: [{ id: 'swatches', label: 'Swatches', render: () => <p>Swatches</p> }, { id: 'stroke', label: 'Stroke', render: () => <p>Stroke</p> }] },
  { id: 'effects', defaultHeight: 160, column: 1, tabs: [{ id: 'effects', label: 'Effects', render: () => <p>Effects</p> }] },
]

export default function Demo() {
  return (
    <div className="demo-frame" style={{ height: 360 }}>
      <DockArea kit="docs.dock-columns" groups={GROUPS} shown={new Set(GROUPS.map((group) => group.id))} columns={[{ width: 220 }, { width: 180, minWidth: 140 }]} />
    </div>
  )
}

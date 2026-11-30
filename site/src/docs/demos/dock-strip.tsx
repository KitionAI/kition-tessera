import { useState } from 'react'
import { DockArea } from '@kition/tessera/ui'

export default function Demo() {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set(['pages', 'layers']))
  return (
    <div style={{ height: 320, display: 'flex', justifyContent: 'flex-end' }}>
      <DockArea
        kit="tessera-docs-strip"
        testId="demo-strip-dock"
        width={260}
        stripCollapses
        shown={shown}
        onShownChange={setShown}
        groups={[
          { id: 'pages', defaultHeight: 140, tabs: [{ id: 'pages', label: 'Pages', render: () => <div className="demo-pane">Pages</div> }, { id: 'links', label: 'Links', render: () => <div className="demo-pane">Links</div> }] },
          { id: 'layers', defaultHeight: 160, tabs: [{ id: 'layers', label: 'Layers', render: () => <div className="demo-pane">Layers</div> }] },
        ]}
      />
    </div>
  )
}

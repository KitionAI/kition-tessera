import { useState } from 'react'
import { Button, ListBox } from '@kition/tessera/ui'

const HIDDEN = ['Q1 Budget', 'Q2 Budget', 'Archive', 'Notes']

export default function Demo() {
  const [selected, setSelected] = useState<string[]>([HIDDEN[0]])
  const [shown, setShown] = useState<string | null>(null)
  return (
    <div className="demo-stack">
      <div className="demo-frame">
        <ListBox
          label="Unhide sheet"
          rows={HIDDEN.map((name) => ({ key: name, label: name, testId: `unhide-option-${name}` }))}
          selected={selected}
          onSelect={setSelected}
          onActivate={(key) => setShown(key)}
          typeAhead
          style={{ maxHeight: 160 }}
          testId="unhide-list"
        />
      </div>
      <div className="demo-row">
        <Button variant="primary" size="xs" disabled={!selected.length} onClick={() => setShown(selected[0])}>
          Unhide
        </Button>
        <span>{shown ? `Unhid ${shown}` : 'Double-click or Enter unhides too.'}</span>
      </div>
    </div>
  )
}

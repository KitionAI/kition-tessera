import { useState } from 'react'
import { EyeButton, PanelFooter, RenameField } from '@kition/tessera/ui'

export default function Demo() {
  const [visible, setVisible] = useState(true)
  const [locked, setLocked] = useState(false)
  const [name, setName] = useState('Background')
  const [editing, setEditing] = useState(false)
  return (
    <div className="demo-frame" style={{ width: 280 }}>
      <div className="demo-layer-row">
        <EyeButton visible={visible} label={`Show ${name}`} onPress={() => setVisible(!visible)} />
        <EyeButton kind="lock" visible={locked} label={`Lock ${name}`} onPress={() => setLocked(!locked)} />
        {editing ? (
          <RenameField value={name} label="Layer name" onChange={setName} onDone={() => setEditing(false)} />
        ) : (
          <span onDoubleClick={() => setEditing(true)}>{name}</span>
        )}
      </div>
      <div className="demo-layer-row">
        <EyeButton visible={false} inherited label="Show Shadow (hidden with its group)" onPress={() => undefined} />
        <EyeButton kind="lock" visible={false} inherited label="Lock Shadow (locked with its group)" onPress={() => undefined} />
        <span>Shadow</span>
      </div>
      <PanelFooter start={<span>2 layers</span>} end={<span>Double-click to rename</span>} />
    </div>
  )
}

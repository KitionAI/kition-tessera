import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator } from '@kition/tessera/ui'

const STATUSES = [
  { name: 'Not started', color: '#868e96' },
  { name: 'In progress', color: '#1c7ed6' },
  { name: 'Done', color: '#2f9e44' },
]

export default function Demo() {
  const [shown, setShown] = useState(['In progress', 'Done'])
  const toggle = (name: string) => setShown((now) => (now.includes(name) ? now.filter((one) => one !== name) : [...now, name]))
  return (
    <div className="demo-row">
      {/* Each row checks or unchecks a status and the menu stays open; Show all closes it. */}
      <MenuButton menuTestId="status-filter" trigger={({ open, toggle: openMenu }) => <Button aria-expanded={open} onClick={openMenu}>Status: {shown.length} ▾</Button>}>
        {STATUSES.map((status) => (
          <MenuItem
            key={status.name}
            label={status.name}
            checked={shown.includes(status.name)}
            keepOpen
            lead={<span style={{ display: 'block', width: 8, height: 8, borderRadius: '50%', background: status.color }} />}
            data-status={status.name}
            onSelect={() => toggle(status.name)}
          />
        ))}
        <MenuSeparator />
        <MenuItem label="Show all" onSelect={() => setShown(STATUSES.map((status) => status.name))} />
      </MenuButton>
    </div>
  )
}

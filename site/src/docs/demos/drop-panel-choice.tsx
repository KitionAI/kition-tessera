import { useRef, useState } from 'react'
import { Button, DropPanel, MenuButton, MenuItem, useDropPanelClose } from '@kition/tessera/ui'

/** A menu inside the panel: picking a row is the choice, so the panel closes too. */
function FreezeMenu({ onPick }: { onPick: (rows: number) => void }) {
  const close = useDropPanelClose()
  return (
    <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Freeze Panes ▾</Button>}>
      {[1, 2, 3].map((rows) => (
        <MenuItem
          key={rows}
          label={`Freeze to Row ${rows + 1}`}
          onSelect={() => {
            onPick(rows)
            close?.()
          }}
        />
      ))}
    </MenuButton>
  )
}

export default function Demo() {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('nothing yet')
  return (
    <span ref={anchor}>
      <Button onClick={() => setOpen(!open)}>View ▾</Button>
      <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="View">
        <div style={{ padding: 12, display: 'flex', gap: 8 }}>
          <Button data-closes-panel="" onClick={() => setPicked('gridlines')}>
            Gridlines
          </Button>
          <FreezeMenu onPick={(rows) => setPicked(`${rows} frozen rows`)} />
        </div>
      </DropPanel>
      <span style={{ marginLeft: 12 }}>Picked: {picked}</span>
    </span>
  )
}

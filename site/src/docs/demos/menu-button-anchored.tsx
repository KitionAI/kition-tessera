import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [zoom, setZoom] = useState(100)
  return (
    <div className="demo-row">
      <MenuButton
        open={open}
        onOpenChange={setOpen}
        side="above"
        align="end"
        portal
        minWidth={180}
        label="Zoom"
        menuTestId="zoom-menu"
        trigger={({ toggle }) => (
          <Button size="xs" aria-expanded={open} onClick={toggle}>
            {zoom}% ▴
          </Button>
        )}
      >
        {[50, 100, 200].map((value) => (
          <MenuItem key={value} label={`${value}%`} checked={zoom === value} onSelect={() => setZoom(value)} />
        ))}
        <MenuSeparator />
        <MenuItem label="Zoom to fit" onSelect={() => setZoom(75)} />
      </MenuButton>
      <span>{open ? 'Open' : 'Closed'}</span>
    </div>
  )
}

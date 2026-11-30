import { useRef, useState } from 'react'
import { Button, ContextMenu, MenuItem } from '@kition/tessera/ui'

const FILLS = ['Solid', 'Linear gradient', 'Radial gradient', 'Image']

export default function Demo() {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [fill, setFill] = useState(FILLS[0])
  return (
    <div className="demo-frame" style={{ transform: 'scale(0.9)', overflow: 'hidden' }}>
      <Button ref={button} size="xs" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
        {fill}
      </Button>
      <ContextMenu
        anchor={open ? button : null}
        onClose={() => setOpen(false)}
        side="end"
        align="start"
        offset={6}
        minWidth={180}
        maxHeight={240}
        portal
        firstFocus="checked"
        typeAhead
        label="Fill type"
      >
        {FILLS.map((name) => (
          <MenuItem key={name} label={name} checked={fill === name} onSelect={() => setFill(name)} />
        ))}
      </ContextMenu>
    </div>
  )
}

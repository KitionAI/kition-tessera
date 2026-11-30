import { useRef, useState } from 'react'
import { Button, MenuButton, MenuItem, useLayer } from '@kition/tessera/ui'

/** A kit's own floating window: on Tessera's layer stack, Escape closes it before what lies under it. */
function KitWindow({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useLayer(true, box, { onEscape: onClose })
  return (
    <div ref={box} className="demo-frame" role="dialog" aria-label="Variables">
      <div className="demo-row">
        <strong>Variables</strong>
        <MenuButton portal trigger={({ toggle }) => <Button size="xs" onClick={toggle}>Mode ▾</Button>}>
          <MenuItem label="Light" onSelect={() => {}} />
          <MenuItem label="Dark" onSelect={() => {}} />
        </MenuButton>
        <Button size="xs" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}

export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <div className="demo-stack">
      <Button size="xs" onClick={() => setOpen(true)}>
        Open the window
      </Button>
      {open ? <KitWindow onClose={() => setOpen(false)} /> : <span>Escape closes an open menu first, then the window.</span>}
    </div>
  )
}

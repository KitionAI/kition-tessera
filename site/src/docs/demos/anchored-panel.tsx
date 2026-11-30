import { useRef, useState } from 'react'
import { AnchoredPanel, Button, MenuButton, MenuItem, NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [tracking, setTracking] = useState(0)
  const [weight, setWeight] = useState('Regular')
  return (
    <>
      <Button ref={button} size="xs" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
        Type settings
      </Button>
      <AnchoredPanel open={open} anchor={button} side="below" align="start" width={240} label="Type settings" onClose={() => setOpen(false)}>
        <div className="demo-stack">
          <NumberField label="Tracking" value={tracking} min={-100} max={100} unit="%" size="xs" onChange={(value) => setTracking(value)} />
          <MenuButton portal trigger={({ toggle }) => <Button size="xs" onClick={toggle}>{weight}</Button>}>
            {['Light', 'Regular', 'Bold'].map((name) => (
              <MenuItem key={name} label={name} checked={weight === name} onSelect={() => setWeight(name)} />
            ))}
          </MenuButton>
        </div>
      </AnchoredPanel>
    </>
  )
}

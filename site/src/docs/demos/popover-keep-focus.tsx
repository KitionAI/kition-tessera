import { useState } from 'react'
import { Popover, PopoverAnchor, PopoverContent, SwatchButton, ColorGrid } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [color, setColor] = useState('#5645D4')
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <SwatchButton color={color} label={color} aria-label="Stroke colour" aria-expanded={open} onClick={() => setOpen((was) => !was)} />
      </PopoverAnchor>
      <PopoverContent keepFocus anchorInside align="start" style={{ width: 'auto', padding: 8 }}>
        <ColorGrid
          selected={color}
          onPick={(picked) => {
            setColor(picked)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

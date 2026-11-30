import { useState } from 'react'
import { ColorPicker, Popover, PopoverContent, PopoverTrigger, SwatchButton, rgbToHex, type RGB } from '@kition/tessera/ui'

export default function Demo() {
  const [color, setColor] = useState<RGB>([60, 85, 147])
  const hex = rgbToHex(color)
  return (
    <div className="demo-row">
      <Popover>
        <PopoverTrigger asChild>
          <SwatchButton color={hex} label={<code>{hex}</code>} aria-label="Base Color" data-testid="base-color" />
        </PopoverTrigger>
        <PopoverContent align="start">
          <ColorPicker value={color} onChange={(rgb) => setColor(rgb)} />
        </PopoverContent>
      </Popover>
      <SwatchButton color={hex} aria-label="Base Color (sample alone)" />
      <SwatchButton color={hex} size="3xs" aria-label="Node colour" />
      <SwatchButton color={null} label="No Fill" size="2xs" />
    </div>
  )
}

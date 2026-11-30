import { useState } from 'react'
import { Button, MenuButton, MenuItem, MenuSeparator, toast } from '@kition/tessera/ui'
import { EraserIcon } from '@kition/tessera/icons/react'

const WIDTHS = [0.5, 1, 2, 4, 6]

export default function Demo() {
  const [width, setWidth] = useState(1)
  const [preview, setPreview] = useState<number | null>(null)
  return (
    <div className="demo-row">
      <svg width="120" height="24" role="img" aria-label={`A line ${preview ?? width} px wide`}>
        <line x1="4" y1="12" x2="116" y2="12" stroke="currentColor" strokeWidth={preview ?? width} />
      </svg>
      <MenuButton
        trigger={({ toggle }) => (
          <Button
            onClick={() => {
              setPreview(null)
              toggle()
            }}
          >
            Line Width ▾
          </Button>
        )}
      >
        {/* Each row draws its width; hovering it (or moving to it with the keys) previews it. */}
        {WIDTHS.map((each) => (
          <MenuItem
            key={each}
            label={`${each} px`}
            checked={each === width}
            art={
              <svg width="40" height="12" aria-hidden="true">
                <line x1="0" y1="6" x2="40" y2="6" stroke="currentColor" strokeWidth={each} />
              </svg>
            }
            onHover={() => setPreview(each)}
            onSelect={() => {
              setWidth(each)
              setPreview(null)
            }}
          />
        ))}
        <MenuSeparator />
        {/* Red only while hovered, as WPS draws it. */}
        <MenuItem icon={EraserIcon} label="Clear Line Style" tone="danger-hover" onSelect={() => toast('info', 'Line style cleared')} />
      </MenuButton>
    </div>
  )
}

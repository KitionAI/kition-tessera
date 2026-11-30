import { useState } from 'react'
import { Button, MenuButton, MenuItem, StatusBar, StatusSpacer, ZoomControl } from '@kition/tessera/ui'

export default function Demo() {
  const [zoom, setZoom] = useState(1.29)
  return (
    <div className="demo-frame">
      <StatusBar>
        <span>Sheet1</span>
        <StatusSpacer />
        <ZoomControl
          zoom={zoom}
          onZoom={setZoom}
          step="tens"
          labels={{ out: 'Zoom out', in: 'Zoom in', slider: 'Zoom' }}
          testId="sheet-zoom"
          renderValue={(text) => (
            <MenuButton
              align="end"
              placement="auto"
              trigger={({ open, toggle }) => (
                <Button variant="ghost" size="2xs" aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid="kit-zoom">
                  {text}
                </Button>
              )}
            >
              {[50, 100, 150, 200].map((percent) => (
                <MenuItem key={percent} label={`${percent}%`} checked={Math.round(zoom * 100) === percent} onSelect={() => setZoom(percent / 100)} />
              ))}
            </MenuButton>
          )}
        />
      </StatusBar>
    </div>
  )
}

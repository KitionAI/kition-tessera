import { useState } from 'react'
import { IconButton, MenuButton, MenuItem, MenuSeparator, StatusBar, StatusSpacer, TextInput, ZoomControl } from '@kition/tessera/ui'
import { ChevronDownIcon, ExpandIcon, MaximizeIcon, ScanIcon } from '@kition/tessera/icons/react'

const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 4]

export default function Demo() {
  const [zoom, setZoom] = useState(1)
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <StatusBar>
      <span>Page 1 of 12</span>
      <StatusSpacer />
      <ZoomControl
        zoom={zoom}
        onZoom={(next) => setZoom(Math.min(8, Math.max(0.1, next)))}
        onFit={() => setZoom(0.8)}
        fitIcon={MaximizeIcon}
        min={0.1}
        max={8}
        labels={{ out: 'Zoom out', in: 'Zoom in', fit: 'Fit page', slider: 'Zoom' }}
        sliderWidth={120}
        parts={[
          <IconButton key="actual" icon={ScanIcon} label="Actual size" size="2xs" onClick={() => setZoom(1)} />,
          'fit',
          <IconButton key="width" icon={ExpandIcon} label="Fit width" size="2xs" onClick={() => setZoom(1.3)} />,
          'value',
          'out',
          'slider',
          'in',
        ]}
        renderValue={(text) => (
          <span className="demo-row" style={{ gap: 0 }}>
            <TextInput
              aria-label="Zoom"
              size="2xs"
              width={56}
              value={typed ?? text}
              onChange={(event) => setTyped(event.target.value)}
              onBlur={() => setTyped(null)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                const percent = Number.parseFloat(typed ?? '')
                if (Number.isFinite(percent)) setZoom(percent / 100)
                setTyped(null)
              }}
            />
            <MenuButton portal label="Zoom" trigger={({ toggle }) => <IconButton icon={ChevronDownIcon} label="Zoom presets" size="2xs" onClick={toggle} />}>
              <MenuItem label="Fit page" onSelect={() => setZoom(0.8)} />
              <MenuItem label="Actual size" onSelect={() => setZoom(1)} />
              <MenuSeparator />
              {STEPS.map((step) => (
                <MenuItem key={step} label={`${step * 100}%`} checked={zoom === step} onSelect={() => setZoom(step)} />
              ))}
            </MenuButton>
          </span>
        )}
        testId="zoom"
      />
    </StatusBar>
  )
}

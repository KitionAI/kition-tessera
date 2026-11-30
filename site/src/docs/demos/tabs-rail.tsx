import { useState } from 'react'
import { Tabs } from '@kition/tessera/ui'

const PANELS = [
  { key: 'file', label: 'File' },
  { key: 'assets', label: 'Assets' },
  { key: 'layers', label: 'Layers' },
]

export default function Demo() {
  const [open, setOpen] = useState<string | null>('layers')
  return (
    <div style={{ display: 'flex', gap: 12, height: 180 }}>
      <Tabs
        orientation="vertical"
        size="2xs"
        label="Left panels"
        items={PANELS}
        activeKey={open}
        onChange={setOpen}
        onReselect={() => setOpen(null)}
        testId="rail"
      />
      <div style={{ flex: 1, padding: 12, border: '1px solid var(--kit-border)', borderRadius: 8 }}>
        {open ? `The ${open} panel` : 'Panel closed: press a tab to open it.'}
      </div>
    </div>
  )
}

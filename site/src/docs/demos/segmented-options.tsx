import { useState } from 'react'
import { Segmented } from '@kition/tessera/ui'
import { AlignCenterVerticalIcon, AlignEndVerticalIcon, AlignStartVerticalIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  // Three layers aligned differently: nothing is pressed until one is chosen.
  const [align, setAlign] = useState<'start' | 'center' | 'end' | null>(null)
  const [anchor, setAnchor] = useState<'screen' | 'trigger'>('screen')
  return (
    <div className="demo-stack" style={{ width: 280 }}>
      <Segmented
        label="Horizontal alignment"
        value={align}
        size="2xs"
        cellWidth={30}
        onChange={setAlign}
        segments={[
          { value: 'start', icon: AlignStartVerticalIcon, label: 'Align left' },
          { value: 'center', icon: AlignCenterVerticalIcon, label: 'Align center' },
          { value: 'end', icon: AlignEndVerticalIcon, label: 'Align right' },
        ]}
      />
      <Segmented
        label="Relative to"
        value={anchor}
        fill
        size="2xs"
        onChange={setAnchor}
        segments={[
          { value: 'screen', label: 'Whole screen' },
          { value: 'trigger', label: 'Trigger layer' },
        ]}
      />
    </div>
  )
}

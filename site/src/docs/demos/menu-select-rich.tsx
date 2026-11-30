import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'
import { LaptopIcon, MonitorIcon, MonitorSmartphoneIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [device, setDevice] = useState('phone')
  const [frame, setFrame] = useState('graphite')
  return (
    <div className="demo-row">
      <MenuSelect
        value={device}
        onChange={setDevice}
        label="Device"
        width={200}
        menuWidth={240}
        options={[
          { value: 'phone', label: 'Phone', icon: MonitorSmartphoneIcon, description: '390 × 844' },
          { value: 'laptop', label: 'Laptop', icon: LaptopIcon, description: '1280 × 832' },
          { value: 'desktop', label: 'Desktop', icon: MonitorIcon, description: '1440 × 1024', disabled: true },
        ]}
        testId="device"
      />
      <MenuSelect
        value={frame}
        onChange={setFrame}
        label="Frame colour"
        size="xs"
        options={[
          { value: 'graphite', label: 'Graphite', color: '#33373e' },
          { value: 'silver', label: 'Silver', color: '#d7d9dc' },
          { value: 'gold', label: 'Gold', color: '#e3c99b' },
        ]}
      />
    </div>
  )
}

import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'

export default function Demo() {
  const [gap, setGap] = useState('fixed')
  const [size, setSize] = useState('hug')
  return (
    <div className="demo-row">
      {/* The menu says "Fixed"; the button, standing alone in the panel, says "Fixed gap". */}
      <MenuSelect
        value={gap}
        onChange={setGap}
        label="Gap between items"
        size="xs"
        options={[
          { value: 'auto', label: 'Auto', buttonLabel: 'Auto gap' },
          { value: 'fixed', label: 'Fixed', buttonLabel: 'Fixed gap' },
        ]}
        testId="gap"
      />
      <MenuSelect
        value={size}
        onChange={setSize}
        label="Width"
        size="xs"
        options={[
          { value: 'fixed', label: 'Fixed width', description: '240 px' },
          { value: 'hug', label: 'Hug contents' },
          { value: 'fill', label: 'Fill container' },
        ]}
        renderValue={(choice, text) => (
          <>
            <b>W</b> {choice?.value === 'fixed' ? '240' : text}
          </>
        )}
        testId="width"
      />
    </div>
  )
}

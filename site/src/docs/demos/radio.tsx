import { useState } from 'react'
import { RadioGroup } from '@kition/tessera/ui'

type Shift = 'right' | 'down' | 'row' | 'column'

export default function Demo() {
  const [shift, setShift] = useState<Shift>('right')
  const [join, setJoin] = useState<'and' | 'or'>('and')
  return (
    <div className="demo-stack">
      <RadioGroup
        label="Insert"
        legend="Insert"
        value={shift}
        onChange={setShift}
        testId="cells"
        options={[
          { value: 'right', label: 'Shift cells right' },
          { value: 'down', label: 'Shift cells down' },
          { value: 'row', label: 'Entire row' },
          { value: 'column', label: 'Entire column' },
        ]}
      />
      <RadioGroup label="Join the conditions" orientation="horizontal" value={join} onChange={setJoin} testId="join" options={[{ value: 'and', label: 'And' }, { value: 'or', label: 'Or' }]} />
    </div>
  )
}

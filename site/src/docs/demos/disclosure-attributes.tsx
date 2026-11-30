import { Disclosure, NumberField } from '@kition/tessera/ui'
import { useState } from 'react'

export default function Demo() {
  const [offset, setOffset] = useState(0.2)
  return (
    <div style={{ maxWidth: 280 }}>
      <Disclosure title="Extrude Region" defaultOpen testId="adjust-last" role="group" aria-label="Adjust Last Operation" data-command="mesh.extrude" triggerProps={{ title: 'Show or hide the last operation (F9)', 'data-testid': 'adjust-last-title' }}>
        <NumberField label="Offset" value={offset} onChange={setOffset} min={-10} max={10} step={0.1} />
      </Disclosure>
    </div>
  )
}

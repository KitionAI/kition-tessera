import { useState } from 'react'
import { ComboInput } from '@kition/tessera/ui'

export default function Demo() {
  const [status, setStatus] = useState('Draft')
  return (
    <div className="demo-stack" style={{ maxWidth: 240 }}>
      <ComboInput label="Status" value={status} options={['Draft', 'In review', 'Approved']} onCommit={setStatus} commitOnBlur size="xs" width={200} />
      <span style={{ color: 'var(--kit-text-muted)' }}>Field value: {status}</span>
    </div>
  )
}

import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'

const cap = (kind: 'butt' | 'round' | 'square') => (
  <svg width="40" height="12" viewBox="0 0 40 12" aria-hidden="true">
    <line x1="6" y1="6" x2="34" y2="6" stroke="currentColor" strokeWidth="6" strokeLinecap={kind} />
  </svg>
)

export default function Demo() {
  const [value, setValue] = useState<'butt' | 'round' | 'square'>('round')
  return (
    <div className="demo-row">
      <MenuSelect
        label="Cap"
        value={value}
        onChange={setValue}
        size="xs"
        width={150}
        options={(['butt', 'round', 'square'] as const).map((kind) => ({ value: kind, label: kind[0].toUpperCase() + kind.slice(1), art: cap(kind) }))}
        renderValue={(choice, text) => (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {text}
            {choice ? cap(choice.value) : null}
          </span>
        )}
      />
      <MenuSelect label="Filter by" value={null} placeholder="Field" options={[]} onChange={() => undefined} emptyText="No fields to filter by" size="xs" width={150} />
    </div>
  )
}

import { useState } from 'react'
import { TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [name, setName] = useState('Header')
  const [log, setLog] = useState<string[]>([])
  return (
    <div className="demo-stack">
      {/* Enter or a click away commits; Escape puts the name back; the focus selects it all. */}
      <TextInput
        aria-label="Layer name"
        size="xs"
        width={180}
        value={name}
        onCommit={(next) => {
          setName(next)
          setLog((lines) => [`Renamed to ${next}`, ...lines].slice(0, 3))
        }}
      />
      {log.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </div>
  )
}

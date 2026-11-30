import { useState } from 'react'
import { TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [name, setName] = useState('Header / Logo')
  const [link, setLink] = useState('https://kition.ai')
  return (
    <div className="demo-stack" style={{ width: 240 }}>
      {/* An inspector's fields: no spell checking, and Enter or Escape leave the field. */}
      <TextInput size="2xs" mode="property" aria-label="Layer name" value={name} onCommit={setName} blurOnDone />
      <TextInput size="2xs" mode="property" aria-label="Link" value={link} onCommit={setLink} blurOnDone />
      <span>
        {name} · {link}
      </span>
    </div>
  )
}

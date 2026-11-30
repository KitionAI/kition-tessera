import { useState } from 'react'
import { Textarea } from '@kition/tessera/ui'

export default function Demo() {
  const [text, setText] = useState('Opening title')
  const [undos, setUndos] = useState(0)
  return (
    <div className="demo-stack" style={{ maxWidth: 320 }}>
      <Textarea
        aria-label="Source text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        undoTyping="steps"
        fallthroughWhen="untouched"
        onUndoFallthrough={() => setUndos((was) => was + 1)}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>Editor Undo ran {undos} times (only before anything is typed in a visit).</span>
    </div>
  )
}

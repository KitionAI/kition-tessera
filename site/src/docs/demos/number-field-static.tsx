import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [dash, setDash] = useState(4)
  const [undone, setUndone] = useState(0)
  return (
    <div
      className="demo-stack"
      // The editor's own Undo: it hears Ctrl/Cmd+Z only once the field has nothing of its own to undo.
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.defaultPrevented) setUndone((count) => count + 1)
      }}
    >
      <NumberField label="Dash" value={dash} min={0} unit="pt" leadScrub={false} undoTyping onChange={(value, final) => final && setDash(value)} width={120} />
      <span>Editor undos: {undone}</span>
    </div>
  )
}

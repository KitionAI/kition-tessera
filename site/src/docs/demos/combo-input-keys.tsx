import { useRef, useState } from 'react'
import { ComboInput } from '@kition/tessera/ui'

const SIZES = ['8', '9', '10', '11', '12', '14', '16', '18', '24', '36', '48']

export default function Demo() {
  const text = useRef<HTMLTextAreaElement>(null)
  const [size, setSize] = useState('12')
  return (
    <div className="demo-stack">
      <ComboInput
        value={size}
        options={SIZES}
        label="Font Size"
        width={64}
        // The list opens and is picked from without the caret leaving the text; with it open, Down,
        // Up and Enter pressed in the text drive the list.
        keepFocus
        listKeys
        onCommit={(value) => Number(value) > 0 && setSize(value)}
        onDone={() => text.current?.focus()}
        testId="size"
      />
      <textarea ref={text} className="kui-textarea" rows={3} aria-label="Text" defaultValue="Click here, then open the size list." style={{ width: 320, fontSize: Number(size) }} />
    </div>
  )
}

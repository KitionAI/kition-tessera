import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  const [value, setValue] = useState(100)
  const [past, setPast] = useState<number[]>([])
  const [future, setFuture] = useState<number[]>([])
  return (
    <div className="demo-stack" style={{ maxWidth: 260 }}>
      <NumberField
        label="Opacity"
        unit="%"
        min={0}
        max={100}
        value={value}
        undoTyping="steps"
        inputTestId="opacity-input"
        inputProps={{ 'data-property': 'opacity' }}
        pixelsPerStep={0.5}
        onChange={(next, final) => {
          if (!final) return
          setPast((was) => [...was, value])
          setFuture([])
          setValue(next)
        }}
        onUndoFallthrough={() => {
          if (!past.length) return
          setFuture((was) => [value, ...was])
          setValue(past[past.length - 1])
          setPast((was) => was.slice(0, -1))
        }}
        onRedoFallthrough={() => {
          if (!future.length) return
          setPast((was) => [...was, value])
          setValue(future[0])
          setFuture((was) => was.slice(1))
        }}
      />
      <span style={{ color: 'var(--kit-text-muted)' }}>Editor history: {past.join(' → ') || 'empty'}</span>
    </div>
  )
}

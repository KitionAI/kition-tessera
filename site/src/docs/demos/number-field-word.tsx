import { useState } from 'react'
import { NumberField } from '@kition/tessera/ui'

export default function Demo() {
  // Auto: the line height the font gives (16.8 here); a number once the person sets one.
  const [height, setHeight] = useState<{ value: number; auto: boolean }>({ value: 16.8, auto: true })
  return (
    <div className="demo-stack" style={{ width: 200 }}>
      <NumberField
        label="Line height"
        value={height.value}
        valueText={height.auto ? 'Auto' : undefined}
        precision={1}
        onChange={(value, final) => final && setHeight({ value, auto: false })}
        onTextEntry={(text) => {
          if (text.trim().toLowerCase() !== 'auto') return false
          setHeight((was) => ({ ...was, auto: true }))
          return true
        }}
      />
      <NumberField label="Width" value={240} readOnly onChange={() => undefined} />
    </div>
  )
}

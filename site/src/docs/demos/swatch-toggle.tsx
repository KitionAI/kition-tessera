import { useState } from 'react'
import { SwatchButton } from '@kition/tessera/ui'

const COLORS = [
  ['Green', '#2f9e44'],
  ['Red', '#e03131'],
  ['Violet', '#7048e8'],
  ['Orange', '#f08c00'],
] as const

export default function Demo() {
  const [shown, setShown] = useState<string[]>(['Green', 'Red'])
  return (
    <div className="demo-row">
      <span>Show markers</span>
      {COLORS.map(([name, color]) => {
        const on = shown.includes(name)
        return <SwatchButton key={name} color={color} size="4xs" pressed={on} aria-label={`${name} markers`} title={`${name} markers`} onClick={() => setShown(on ? shown.filter((one) => one !== name) : [...shown, name])} />
      })}
    </div>
  )
}

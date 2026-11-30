import { useState } from 'react'
import { Button, NumberField } from '@kition/tessera/ui'

/** Stands in for a CAD engine: reads feet and inches (5'-6"), or inches, a moment later. */
function readLength(text: string): Promise<number | null> {
  const feet = /^\s*(\d+)'\s*-?\s*(\d+(?:\.\d+)?)?"?\s*$/.exec(text)
  const inches = /^\s*(\d+(?:\.\d+)?)"?\s*$/.exec(text)
  const value = feet ? Number(feet[1]) * 12 + Number(feet[2] ?? 0) : inches ? Number(inches[1]) : null
  return new Promise((resolve) => setTimeout(() => resolve(value), 80))
}

const display = (inches: number) => `${Math.floor(inches / 12)}'-${Math.round((inches % 12) * 100) / 100}"`

export default function Demo() {
  const [length, setLength] = useState(66)
  const [valid, setValid] = useState(true)
  return (
    <div className="demo-row">
      <NumberField
        label="Length"
        value={length}
        min={0}
        step={1}
        precision={2}
        parse={readLength}
        format={display}
        markInvalid
        onEntry={(entry) => setValid(entry.value !== null)}
        onChange={(value) => setLength(value)}
        width={160}
      />
      <Button variant="primary" size="xs" disabled={!valid}>
        OK
      </Button>
    </div>
  )
}

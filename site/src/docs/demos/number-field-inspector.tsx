import { useRef, useState } from 'react'
import { NumberField, parseNumberExpression, type NumberFieldRelative } from '@kition/tessera/ui'
import { AngleIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  // Three selected layers at different x: the field is mixed, and still acts on each one.
  const [xs, setXs] = useState([12, 40, 96])
  const [angle, setAngle] = useState(0)
  const [columns, setColumns] = useState(3)
  // Each layer's value when a scrub began: its delta applies to it, not to the moved value.
  const start = useRef<number[] | null>(null)
  const same = xs.every((x) => x === xs[0])
  const relative = (edit: NumberFieldRelative, final: boolean) => {
    const from = edit.source === 'scrub' ? (start.current ??= xs) : xs
    setXs(from.map((x) => edit.apply(x)))
    if (final || edit.source !== 'scrub') start.current = null
  }
  return (
    <div className="demo-stack">
      {/* Drag X, press Up or Down, or type +10, -5, *2 or x2: each layer moves from its own x. */}
      <NumberField
        label="X"
        name="X position"
        value={same ? xs[0] : null}
        mixed={!same}
        pixelsPerStep={1}
        scrubLock
        parse={(text) => parseNumberExpression(text, {}, { unit: 'px', base: same ? xs[0] : undefined })}
        onChange={(value) => setXs(xs.map(() => value))}
        onRelative={relative}
        onCancel={() => {
          if (start.current) setXs(start.current)
          start.current = null
        }}
        width="var(--demo-column, 120px)"
        size="2xs"
      />
      <span>Layers: {xs.join(', ')}</span>
      {/* An icon lead with the kit's own tooltip (data-tip), no native title. */}
      <NumberField label="Rotation" icon={AngleIcon} tooltip="none" leadData={{ tip: 'Rotation' }} value={angle} unit="°" relative pixelsPerStep={1} onChange={(value) => setAngle(value)} width="50%" size="2xs" />
      {/* No lead at all: the box alone, named by its label. */}
      <NumberField label="Columns" lead={false} value={columns} min={1} relative onChange={(value) => setColumns(value)} width={64} size="2xs" />
    </div>
  )
}

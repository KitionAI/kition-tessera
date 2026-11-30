import { useRef, useState } from 'react'
import { EyeButton } from '@kition/tessera/ui'

const LAYERS = ['Title', 'Logo', 'Photo', 'Background']

export default function Demo() {
  const [hidden, setHidden] = useState<Set<string>>(new Set(['Logo']))
  const [locked, setLocked] = useState<Set<string>>(new Set())
  const [steps, setSteps] = useState(0)
  // The sweep's preview: the visibility the first press set, given to every eye it reaches.
  const sweepTo = useRef(false)
  const toggle = (name: string, to: boolean) => setHidden((was) => {
    const next = new Set(was)
    if (to) next.add(name)
    else next.delete(name)
    return next
  })
  return (
    <div className="demo-frame" style={{ width: 280 }}>
      {LAYERS.map((name) => (
        <div key={name} className="demo-layer-row">
          <EyeButton
            visible={!hidden.has(name)}
            off="icon"
            role="switch"
            checkedWhen="off"
            tooltip="none"
            label={`Hidden: ${name}`}
            onPress={() => {
              sweepTo.current = !hidden.has(name)
              toggle(name, sweepTo.current)
            }}
            sweep={{ id: name, group: 'eyes', rows: '.demo-layer-row', onOver: (id) => toggle(id, sweepTo.current), onEnd: () => setSteps((was) => was + 1) }}
          />
          <EyeButton kind="lock" off="icon" visible={locked.has(name)} disabled={name === 'Background'} label={`Lock ${name}`} onPress={() => setLocked((was) => new Set(was.has(name) ? [...was].filter((one) => one !== name) : [...was, name]))} />
          <span>{name}</span>
        </div>
      ))}
      <span style={{ color: 'var(--kit-text-muted)' }}>{steps} undo steps (one per sweep)</span>
    </div>
  )
}

import { useState } from 'react'
import { Disclosure, IconButton, Slider } from '@kition/tessera/ui'
import { EffectIcon, PlusIcon, RotateCcwIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [on, setOn] = useState(true)
  const [amount, setAmount] = useState(12)
  const [selected, setSelected] = useState(false)
  return (
    <div className="demo-stack" style={{ width: 300 }}>
      {/* An effect row: only the chevron opens it; the row selects and drags; an fx toggle before the name; Reset at the end. */}
      <Disclosure
        title="Gaussian Blur"
        toggleOn="chevron"
        defaultOpen
        lead={<IconButton icon={EffectIcon} label={on ? 'Turn the effect off' : 'Turn the effect on'} size="4xs" pressed={on} onClick={() => setOn(!on)} />}
        actions={<IconButton icon={RotateCcwIcon} label="Reset" size="2xs" onClick={() => setAmount(12)} />}
        headerProps={{ draggable: true, onClick: () => setSelected(!selected), 'aria-selected': selected, onDragStart: (event) => event.dataTransfer.setData('text/plain', 'Gaussian Blur') }}
      >
        <Slider aria-label="Blurriness" value={amount} min={0} max={100} onChange={setAmount} />
      </Disclosure>
      {/* A section header with an action: the title still opens and closes it. */}
      <Disclosure title="Fill" actions={<IconButton icon={PlusIcon} label="Add fill" size="2xs" />}>
        One fill.
      </Disclosure>
    </div>
  )
}

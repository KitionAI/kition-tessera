import { useState } from 'react'
import { MenuSelect } from '@kition/tessera/ui'
import { BlendIcon } from '@kition/tessera/icons/react'

const BLENDS = [
  { value: 'pass', label: 'Pass through' },
  { value: 'normal', label: 'Normal' },
  { separator: true as const },
  { value: 'darken', label: 'Darken', group: 'Darken' },
  { value: 'multiply', label: 'Multiply', group: 'Darken' },
  { value: 'burn', label: 'Color burn', group: 'Darken' },
  { value: 'lighten', label: 'Lighten', group: 'Lighten' },
  { value: 'screen', label: 'Screen', group: 'Lighten' },
]

export default function Demo() {
  const [blend, setBlend] = useState<string | null>('normal')
  const [mixed, setMixed] = useState<string | null>(null)
  return (
    <div className="demo-row">
      <MenuSelect value={blend} options={BLENDS} onChange={setBlend} label="Blend mode" icon={BlendIcon} size="2xs" width={170} testId="blend" />
      <MenuSelect value={mixed} mixed={mixed === null} options={BLENDS} onChange={setMixed} label="Blend mode of the selection" size="2xs" width={170} />
    </div>
  )
}

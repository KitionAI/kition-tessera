import { useState } from 'react'
import { IconButton } from '@kition/tessera/ui'
import { EyeIcon, EyeOffIcon, LockIcon, LockOpenIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [shown, setShown] = useState(true)
  const [locked, setLocked] = useState(false)
  return (
    <div className="demo-row">
      <span>Rectangle 4</span>
      <IconButton icon={shown ? EyeIcon : EyeOffIcon} label={shown ? 'Hide' : 'Show'} size="4xs" onClick={() => setShown(!shown)} />
      {/* A kit with its own tooltips: no native title, the name stays for assistive technology. */}
      <IconButton icon={locked ? LockIcon : LockOpenIcon} label={locked ? 'Unlock' : 'Lock'} size="5xs" tooltip="none" data-tip={locked ? 'Unlock layer' : 'Lock layer'} pressed={locked} onClick={() => setLocked(!locked)} />
    </div>
  )
}

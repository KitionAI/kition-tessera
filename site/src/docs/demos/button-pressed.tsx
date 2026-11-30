import { useState } from 'react'
import { Button } from '@kition/tessera/ui'
import { PipetteIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [picking, setPicking] = useState(true)
  const [wrap, setWrap] = useState(false)
  return (
    <div className="demo-row">
      <Button size="xs" pressed={picking} onClick={() => setPicking(!picking)}>
        <PipetteIcon />
        Pick
      </Button>
      <Button variant="ghost" size="2xs" pressed={wrap} onClick={() => setWrap(!wrap)}>
        Wrap Text
      </Button>
    </div>
  )
}

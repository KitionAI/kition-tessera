import { useState } from 'react'
import { Checkbox } from '@kition/tessera/ui'

export default function Demo() {
  const [header, setHeader] = useState(true)
  // Three selected layers, two of them visible: the box is mixed.
  const [visible, setVisible] = useState([true, true, false])
  const all = visible.every(Boolean)
  const some = visible.some(Boolean)
  return (
    <div className="demo-stack">
      <Checkbox label="My data has headers" checked={header} onChange={setHeader} testId="sort-header" />
      <Checkbox label="Match case" defaultChecked={false} />
      <div className="demo-row">
        <span>Use Alpha</span>
        <Checkbox aria-label="Use Alpha" size="3xs" defaultChecked />
      </div>
      <Checkbox label="Read-only" checked disabled />
      <Checkbox label="Visible" checked={all} indeterminate={some && !all} onChange={(on) => setVisible(visible.map(() => on))} />
    </div>
  )
}

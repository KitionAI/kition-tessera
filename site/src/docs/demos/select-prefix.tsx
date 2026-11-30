import { MinusIcon } from '@kition/tessera/icons/react'
import { Select } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <Select size="2xs" width={132} prefix={<MinusIcon size={14} />} aria-label="Line style" defaultValue="solid">
        <option value="solid">Solid</option>
        <option value="dash">Dash</option>
        <option value="dot">Dot</option>
      </Select>
      <Select size="sm" width={180} prefix={<span style={{ fontFamily: 'Georgia' }}>Aa</span>} aria-label="Font" defaultValue="Georgia">
        <option>Georgia</option>
        <option>Courier New</option>
      </Select>
    </div>
  )
}

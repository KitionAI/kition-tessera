import { Button, Select, TextInput } from '@kition/tessera/ui'
import { BoldIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-stack" style={{ maxWidth: 'none' }}>
      <div className="demo-row" style={{ gap: 4 }}>
        <Select size="2xs" width={132} defaultValue="Inter" aria-label="Font">
          <option>Inter</option>
          <option>Noto Serif</option>
        </Select>
        <Select size="2xs" width={62} defaultValue="11" aria-label="Font size">
          {[9, 10, 11, 12, 14, 18].map((size) => (
            <option key={size}>{size}</option>
          ))}
        </Select>
        <Button size="2xs" iconOnly variant="ghost" aria-label="Bold">
          <BoldIcon />
        </Button>
      </div>
      <div className="demo-row" style={{ gap: 6 }}>
        <TextInput size="xs" width={120} defaultValue="A1:D20" aria-label="Range" />
        <Select size="xs" inline defaultValue="sum" aria-label="Function">
          <option value="sum">Sum</option>
          <option value="average">Average</option>
        </Select>
      </div>
    </div>
  )
}

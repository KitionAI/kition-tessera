import { Button, Checkbox, IconButton, Select, TextInput } from '@kition/tessera/ui'
import { LinkIcon } from '@kition/tessera/icons/react'
import type { ControlSize } from '@kition/tessera/ui'

const SIZES: [ControlSize, string][] = [
  ['md', 'md 36'],
  ['sm', 'sm 32'],
  ['xs', 'xs 28'],
  ['2xs', '2xs 24'],
  ['3xs', '3xs 18'],
]

export default function Demo() {
  return (
    <div className="demo-stack" style={{ maxWidth: 'none' }}>
      {SIZES.map(([size, name]) => (
        <div key={size} className="demo-row" style={{ gap: 6 }}>
          <code style={{ width: 56 }}>{name}</code>
          <TextInput size={size} width={96} defaultValue="0.5" aria-label={`Value (${name})`} />
          <Select size={size} width={96} defaultValue="mix" aria-label={`Blend (${name})`}>
            <option value="mix">Mix</option>
            <option value="add">Add</option>
          </Select>
          <Button size={size}>Apply</Button>
          <IconButton size={size} icon={LinkIcon} label={`Link (${name})`} />
          <Checkbox size={size} label="Clamp" defaultChecked />
        </div>
      ))}
    </div>
  )
}

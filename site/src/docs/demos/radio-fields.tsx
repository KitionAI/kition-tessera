import { useState } from 'react'
import { Radio, RadioGroup, Select, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [target, setTarget] = useState<'url' | 'slide'>('url')
  return (
    <RadioGroup label="Link to" value={target} onChange={setTarget} testId="link-to" className="demo-stack">
      <Radio value="url" label="Web address" />
      <TextInput placeholder="https://" aria-label="Web address" onFocus={() => setTarget('url')} />
      <Radio value="slide" label="Slide in this presentation" />
      <Select aria-label="Slide" onFocus={() => setTarget('slide')}>
        <option>1. Title</option>
        <option>2. Agenda</option>
      </Select>
    </RadioGroup>
  )
}

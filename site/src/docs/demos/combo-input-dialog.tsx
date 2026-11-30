import { useRef, useState } from 'react'
import { Button, ComboInput } from '@kition/tessera/ui'

export default function Demo() {
  const [font, setFont] = useState('Inter')
  // The commit lands just before the form hears the same Enter.
  const latest = useRef(font)
  const [said, setSaid] = useState('Enter is OK, Escape is Cancel, as in a native field.')
  return (
    <form
      className="demo-stack"
      style={{ maxWidth: 260 }}
      onSubmit={(event) => {
        event.preventDefault()
        setSaid(`OK with ${latest.current}`)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setSaid('Cancel')
      }}
    >
      <ComboInput label="Font" testId="demo-form-font" formKeys value={font} options={['Inter', 'Georgia', 'Menlo', 'Noto Sans SC']} onCommit={(next) => {
          latest.current = next
          setFont(next)
        }} size="xs" width={200} />
      <div className="demo-row">
        <Button type="submit" variant="primary" size="sm">
          OK
        </Button>
        <span style={{ color: 'var(--kit-text-muted)' }}>{said}</span>
      </div>
    </form>
  )
}

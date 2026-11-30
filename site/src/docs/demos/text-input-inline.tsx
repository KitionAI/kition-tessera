import { TextInput } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-stack">
      <label>
        Zoom <TextInput size="xs" width={64} inputMode="numeric" defaultValue="125" aria-label="Zoom" /> %
      </label>
      <label>
        Name <TextInput size="2xs" inline defaultValue="Table1" aria-label="Table name" />
      </label>
    </div>
  )
}

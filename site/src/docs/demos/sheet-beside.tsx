import { useState } from 'react'
import { Button, Field, Sheet, TextInput } from '@kition/tessera/ui'

const RECORDS = ['Acme', 'Globex', 'Initech']

export default function Demo() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div style={{ position: 'relative', height: 240, overflow: 'hidden', border: '1px solid var(--kit-border)', borderRadius: 8 }}>
      <div className="demo-stack" style={{ padding: 12 }}>
        {RECORDS.map((name) => (
          <Button key={name} variant="secondary" size="xs" onClick={() => setOpen(name)}>
            Open {name}
          </Button>
        ))}
      </div>
      <Sheet open={open !== null} modal={false} within="container" width={240} title={open ?? ''} onClose={() => setOpen(null)} testId="record">
        <Field label="Name">
          <TextInput defaultValue={open ?? ''} key={open} />
        </Field>
      </Sheet>
    </div>
  )
}

import { useState } from 'react'
import { Button, ExportDialog, type ExportField, type ExportValue } from '@kition/tessera/ui'

// Options that depend on the scope, free text with suggestions, and a check box that may stay unset.
function fields(value: ExportValue, scope: string | undefined): ExportField[] {
  return [
    { kind: 'text', name: 'paper', label: 'Paper', placeholder: 'A4', options: ['A4', 'A3', 'Letter'] },
    { kind: 'boolean', name: 'marks', label: 'Crop marks', optional: true },
    { kind: 'scale', name: 'scale', label: 'Scale', formats: ['png'], default: 2 },
    ...(scope === 'range' ? [{ kind: 'boolean' as const, name: 'collate', label: `Collate the ${value.format.toUpperCase()} pages` }] : []),
  ]
}

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'pdf' })
  const [scope, setScope] = useState('all')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button>
      {open ? (
        <ExportDialog
          formats={[
            { id: 'pdf', label: 'PDF', extension: 'pdf' },
            { id: 'png', label: 'PNG', extension: 'png' },
          ]}
          scopes={[
            { id: 'all', label: 'All sheets' },
            { id: 'range', label: 'Sheets', range: true },
          ]}
          scope={scope}
          onScopeChange={setScope}
          fields={fields}
          value={value}
          onChange={setValue}
          onExport={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

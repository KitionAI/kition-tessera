import { useState } from 'react'
import { Button, ExportDialog, type ExportField, type ExportValue } from '@kition/tessera/ui'

// The kit's formats, scopes and the options of each format; the values are the parameters of `file.export`.
const FORMATS = [
  { id: 'png', label: 'PNG', extension: 'png' },
  { id: 'jpg', label: 'JPEG', extension: 'jpg' },
  { id: 'pdf', label: 'PDF', extension: 'pdf' },
  { id: 'svg', label: 'SVG', extension: 'svg' },
]
const SCOPES = [
  { id: 'all', label: 'All artboards' },
  { id: 'current', label: 'Current artboard' },
  { id: 'selection', label: 'Selection' },
]
const FIELDS: ExportField[] = [
  { kind: 'scale', name: 'scale', label: 'Scale', formats: ['png', 'jpg'], ppi: 72 },
  { kind: 'slider', name: 'quality', label: 'Quality', formats: ['jpg'], min: 1, default: 85 },
  { kind: 'color', name: 'background', label: 'Background', formats: ['png', 'jpg', 'svg'] },
  { kind: 'boolean', name: 'outlineText', label: 'Text as outlines', formats: ['svg', 'pdf'] },
]

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'png', scale: 2, background: 'transparent' })
  const [scope, setScope] = useState('all')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button>
      {open ? (
        <ExportDialog
          formats={FORMATS}
          scopes={SCOPES}
          scope={scope}
          onScopeChange={setScope}
          fields={FIELDS}
          value={value}
          onChange={setValue}
          destination={{ label: 'Documents/Brochure', onChoose: () => undefined }}
          onExport={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

import { useState } from 'react'
import { Button, ExportDialog, type ExportValue } from '@kition/tessera/ui'

// A kit with a render queue: Add to Queue before Cancel, a size in pixels, and a clearable frame rate.
export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'mp4', width: 1920, height: 1080 })
  const [queued, setQueued] = useState<string[]>([])
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button> {queued.length ? `${queued.length} in the queue` : null}
      {open ? (
        <ExportDialog
          formats={[
            { id: 'mp4', label: 'MP4', extension: 'mp4' },
            { id: 'gif', label: 'GIF', extension: 'gif' },
          ]}
          scopes={[
            { id: 'all', label: 'Whole film' },
            { id: 'selection', label: 'Selected clips' },
          ]}
          defaultScope="selection"
          fields={[
            { kind: 'size', name: 'size', label: 'Size' },
            { kind: 'number', name: 'fps', label: 'Frame rate', unit: 'fps', clearable: true, default: 30 },
          ]}
          value={value}
          onChange={setValue}
          extraActions={(current) => (
            <Button
              onClick={() => {
                setQueued((now) => [...now, `${current.format} ${current.scope}`])
                setOpen(false)
              }}
            >
              Add to Queue
            </Button>
          )}
          onExport={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

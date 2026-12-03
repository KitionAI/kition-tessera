import { useEffect, useState } from 'react'
import { Button, ExportDialog, type ExportState, type ExportValue } from '@kition/tessera/ui'

// A slow export: the dialog shows its progress and a phrase for the step, and Stop because it can be stopped.
// A failure stays in the dialog with the values.
export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<ExportValue>({ format: 'mp4' })
  const [state, setState] = useState<ExportState>({ status: 'idle' })
  useEffect(() => {
    if (state.status !== 'running') return
    const timer = setTimeout(() => {
      const done = (state.progress ?? 0) + 0.1
      if (done >= 1) setState({ status: 'error', reason: 'the disk is full' })
      else setState({ status: 'running', progress: done, phrase: `Rendering frame ${Math.round(done * 240)} of 240` })
    }, 300)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <>
      <Button onClick={() => setOpen(true)}>Export…</Button>
      {open ? (
        <ExportDialog
          formats={[
            { id: 'mp4', label: 'MP4', extension: 'mp4' },
            { id: 'gif', label: 'GIF', extension: 'gif' },
          ]}
          value={value}
          onChange={setValue}
          preview={{ content: <span>Frame 1</span>, width: 1920, height: 1080, bytes: 48_200_000 }}
          state={state}
          onExport={() => setState({ status: 'running', progress: 0, phrase: 'Starting' })}
          onStop={() => setState({ status: 'stopped' })}
          onClose={() => {
            setOpen(false)
            setState({ status: 'idle' })
          }}
        />
      ) : null}
    </>
  )
}

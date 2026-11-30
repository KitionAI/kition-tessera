import { useState } from 'react'
import { Button, Dialog, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Untitled')
  return (
    <div className="demo-row">
      <Button onClick={() => setOpen(true)} data-testid="demo-focus-open">
        Rename note…
      </Button>
      <span>{name}</span>
      {open ? (
        <Dialog
          title="Rename note"
          testId="demo-focus-dialog"
          takeFocus="[data-testid=demo-focus-name]"
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                OK
              </Button>
            </>
          }
        >
          <TextInput data-testid="demo-focus-name" value={name} onChange={(event) => setName(event.target.value)} />
        </Dialog>
      ) : null}
    </div>
  )
}

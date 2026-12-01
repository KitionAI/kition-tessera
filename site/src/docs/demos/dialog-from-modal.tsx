import { useState } from 'react'
import { Button, Dialog } from '@kition/tessera/ui'

// What a Modal did, as a Dialog: a description, no close on a press outside, the keyboard back to the document.
export default function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Delete Sheet…</Button>
      {open ? (
        <Dialog
          title="Delete Sheet"
          description="The sheet and everything on it are deleted."
          dismissible={false}
          takeFocus
          returnFocus={() => document.querySelector<HTMLElement>('[data-demo-document]')?.focus()}
          width={360}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => setOpen(false)}>
                Delete Sheet
              </Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>Sheet 2 holds 1,204 cells.</p>
        </Dialog>
      ) : null}
      <div data-demo-document tabIndex={-1} />
    </>
  )
}

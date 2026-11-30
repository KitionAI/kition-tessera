import { useState } from 'react'
import { Button, Dialog, TextInput } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [find, setFind] = useState('')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Find and replace…</Button>
      {open ? (
        <Dialog
          title="Find and replace"
          modal={false}
          escapeFrom="anywhere"
          closeButton
          foldable
          width={320}
          placement="bottom"
          portal
          onClose={() => setOpen(false)}
          testId="find-dialog"
        >
          <TextInput size="xs" aria-label="Find" placeholder="Find" value={find} onChange={(event) => setFind(event.target.value)} />
        </Dialog>
      ) : null}
    </>
  )
}

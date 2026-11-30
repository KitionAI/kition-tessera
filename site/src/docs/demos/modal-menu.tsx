import { useState } from 'react'
import { Button, ColorMenu, MenuButton, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, ModalTitle, SwatchButton } from '@kition/tessera/ui'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [color, setColor] = useState<string | null>('#C00000')
  return (
    <Modal open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)}>Font…</Button>
      <ModalContent size="sm" aria-describedby={undefined}>
        <ModalHeader>
          <ModalTitle>Font</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <MenuButton portal trigger={({ open: shown, toggle }) => <SwatchButton color={color} label={color ?? 'Automatic'} aria-label="Font colour" aria-expanded={shown} onClick={toggle} />}>
            <ColorMenu value={color} more={false} none={{ label: 'Automatic', onPick: () => setColor(null) }} onPick={(picked) => setColor(String(picked))} />
          </MenuButton>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={() => setOpen(false)}>
            OK
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

import { CopyIcon, PlusIcon, TrashIcon } from '@kition/tessera/icons/react'
import { Button, IconButton } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <Button variant="secondary" size="sm">Duplicate</Button>
      <IconButton icon={CopyIcon} label="Copy" variant="secondary" size="sm" />
      <IconButton icon={PlusIcon} label="Add" variant="subtle" size="sm" />
      <IconButton icon={TrashIcon} label="Delete" size="sm" />
    </div>
  )
}

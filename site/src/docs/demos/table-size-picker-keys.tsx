import { useState } from 'react'
import { MenuButton, Button, TableSizePicker } from '@kition/tessera/ui'

export default function Demo() {
  const [picked, setPicked] = useState('none')
  return (
    <div className="demo-row">
      <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Table</Button>}>
        <TableSizePicker rows={8} columns={10} keys cellRole="menuitem" testId="insert-table" onPick={(rows, columns) => setPicked(`${rows} × ${columns}`)} label={(rows, columns) => (rows ? `${columns} × ${rows} table` : 'Insert table')} />
      </MenuButton>
      <span>Inserted: {picked}</span>
    </div>
  )
}

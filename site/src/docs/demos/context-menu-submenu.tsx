import { useState } from 'react'
import { ContextMenu, MenuItem, MenuSeparator, toast, type ContextMenuPoint } from '@kition/tessera/ui'
import { BringToFrontIcon, CopyIcon, SendToBackIcon, TrashIcon } from '@kition/tessera/icons/react'

type Menu = { at: ContextMenuPoint; rows: 'layer' | 'order' }

export default function Demo() {
  const [menu, setMenu] = useState<Menu | null>(null)
  const pick = (name: string) => toast('info', name)
  return (
    <>
      <div
        className="demo-target"
        onContextMenu={(event) => {
          event.preventDefault()
          setMenu({ at: { x: event.clientX, y: event.clientY }, rows: 'layer' })
        }}
      >
        Right-click here
      </div>
      {/* A key per menu: the next menu takes the focus as it opens. */}
      <ContextMenu key={menu?.rows} at={menu?.at ?? null} onClose={() => setMenu(null)} label={menu?.rows === 'order' ? 'Order' : 'Layer'}>
        {menu?.rows === 'order' ? (
          <>
            <MenuItem icon={BringToFrontIcon} label="Bring to front" onSelect={() => pick('Bring to front')} />
            <MenuItem icon={SendToBackIcon} label="Send to back" onSelect={() => pick('Send to back')} />
          </>
        ) : (
          <>
            <MenuItem icon={CopyIcon} label="Duplicate layer" onSelect={() => pick('Duplicate layer')} />
            <MenuItem label="Order" submenu onSelect={() => menu && setMenu({ ...menu, rows: 'order' })} />
            <MenuItem label="Recent commands" submenu disabled onSelect={() => {}} />
            <MenuSeparator />
            <MenuItem icon={TrashIcon} label="Delete layer" onSelect={() => pick('Delete layer')} />
          </>
        )}
      </ContextMenu>
    </>
  )
}

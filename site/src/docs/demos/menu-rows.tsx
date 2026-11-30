import { Button, MenuButton, MenuCountItem, MenuGroup, MenuItem, MenuSeparator, toast } from '@kition/tessera/ui'
import { Rows3Icon, TrashIcon } from '@kition/tessera/icons/react'

const FONTS = ['Georgia', 'Courier New', 'Trebuchet MS']

export default function Demo() {
  return (
    <div className="demo-row">
      <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Font ▾</Button>}>
        <MenuGroup label="Recently Used">
          <MenuItem label="Georgia" style={{ fontFamily: 'Georgia' }} checked onSelect={() => toast('info', 'Georgia')} />
        </MenuGroup>
        <MenuGroup label="All Fonts">
          {FONTS.map((font) => (
            <MenuItem key={font} label={font} title={font} style={{ fontFamily: font }} onSelect={() => toast('info', font)} />
          ))}
        </MenuGroup>
      </MenuButton>
      <MenuButton trigger={({ toggle }) => <Button onClick={toggle}>Rows ▾</Button>}>
        <MenuCountItem icon={Rows3Icon} before="Insert" after="rows above" max={1000} onSelect={(count) => toast('info', `Insert ${count} rows above`)} />
        <MenuCountItem before="Insert" after="rows below" max={1000} onSelect={(count) => toast('info', `Insert ${count} rows below`)} />
        <MenuSeparator />
        <MenuItem icon={TrashIcon} label="Delete rows" tone="danger" onSelect={() => toast('info', 'Delete rows')} />
      </MenuButton>
    </div>
  )
}

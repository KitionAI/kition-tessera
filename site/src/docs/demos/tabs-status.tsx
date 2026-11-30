import { useState } from 'react'
import { ContextMenu, MenuItem, Tabs, type ContextMenuPoint } from '@kition/tessera/ui'

export default function Demo() {
  const [layouts, setLayouts] = useState(['Model', 'Layout1', 'Layout2'])
  const [space, setSpace] = useState('Model')
  const [menu, setMenu] = useState<(ContextMenuPoint & { key: string }) | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  return (
    <div className="demo-row" style={{ padding: 4, background: 'var(--kit-surface-muted)' }}>
      <Tabs
        size="3xs"
        items={layouts.map((name) => ({ key: name, label: name, title: name, testId: `layout-${name}` }))}
        activeKey={space}
        onChange={setSpace}
        onContextMenu={(key, event) => {
          const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
          setMenu({ key, x: 'clientX' in event ? event.clientX : box.left, y: 'clientY' in event ? event.clientY : box.bottom })
        }}
        renaming={renaming}
        onRename={(key, text) => {
          setRenaming(null)
          const name = text?.trim()
          if (!name || name === key || layouts.includes(name)) return
          setLayouts(layouts.map((one) => (one === key ? name : one)))
          if (space === key) setSpace(name)
        }}
        renameLabel="Rename layout"
      />
      <ContextMenu at={menu} onClose={() => setMenu(null)} label="Layout">
        <MenuItem label="Rename" disabled={menu?.key === 'Model'} onSelect={() => setRenaming(menu?.key ?? null)} />
        <MenuItem label="Copy" disabled={menu?.key === 'Model'} onSelect={() => menu && setLayouts([...layouts, `${menu.key} (2)`])} />
        <MenuItem label="Delete" disabled={menu?.key === 'Model'} onSelect={() => menu && setLayouts(layouts.filter((one) => one !== menu.key))} />
      </ContextMenu>
    </div>
  )
}

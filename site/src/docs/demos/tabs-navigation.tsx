import { useState } from 'react'
import { EllipsisIcon } from '@kition/tessera/icons/react'
import { IconButton, MenuButton, MenuItem, Tabs } from '@kition/tessera/ui'

export default function Demo() {
  const [views, setViews] = useState(['Grid', 'Kanban', 'Gallery'])
  const [shown, setShown] = useState('Grid')
  const [renaming, setRenaming] = useState<string | null>(null)
  return (
    <Tabs
      navigation
      label="Views"
      size="2xs"
      items={views.map((view) => ({
        key: view,
        label: view,
        testId: `view-tab-${view}`,
        // The open view's menu button, inside its tab, with its own test id.
        action:
          view === shown ? (
            <MenuButton portal label={`Options for ${view}`} trigger={({ open, toggle }) => <IconButton icon={EllipsisIcon} label="View options" size="4xs" aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid={`view-menu-${view}`} />}>
              <MenuItem label="Rename" onSelect={() => setRenaming(view)} />
              <MenuItem label="Duplicate" onSelect={() => setViews([...views, `${view} copy`])} />
              <MenuItem label="Delete" tone="danger" disabled={views.length === 1} onSelect={() => setViews(views.filter((one) => one !== view))} />
            </MenuButton>
          ) : undefined,
      }))}
      activeKey={shown}
      onChange={setShown}
      renaming={renaming}
      onRename={(key, text) => {
        setRenaming(null)
        const name = text?.trim()
        if (!name || views.includes(name)) return
        setViews(views.map((view) => (view === key ? name : view)))
        if (shown === key) setShown(name)
      }}
    />
  )
}

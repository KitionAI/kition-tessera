import { useState } from 'react'
import { IconButton, ListBox, type ListRow } from '@kition/tessera/ui'
import { GroupIcon, TrashIcon } from '@kition/tessera/icons/react'

type Group = { id: string; name: string; count: number }

export default function Demo() {
  const [groups, setGroups] = useState<Group[]>([
    { id: 'g1', name: 'Arm.L', count: 412 },
    { id: 'g2', name: 'Arm.R', count: 409 },
    { id: 'g3', name: 'Spine', count: 1280 },
    { id: 'g4', name: 'Head', count: 960 },
  ])
  const [selected, setSelected] = useState<string[]>(['g1'])
  const [renaming, setRenaming] = useState<string | null>(null)
  const rows: ListRow[] = groups.map((group) => ({
    key: group.id,
    label: group.name,
    icon: GroupIcon,
    testId: 'group-item',
    data: { name: group.name },
    trailing: (
      <>
        <span>{group.count}</span>
        <IconButton icon={TrashIcon} label={`Delete ${group.name}`} size="4xs" tabIndex={-1} onClick={() => setGroups((all) => all.filter((one) => one.id !== group.id))} />
      </>
    ),
  }))
  return (
    <div className="demo-frame" style={{ width: 280 }}>
      <ListBox
        label="Vertex groups"
        selection="multiple"
        rows={rows}
        selected={selected}
        onSelect={setSelected}
        renaming={renaming}
        onRenameRequest={setRenaming}
        onActivate={setRenaming}
        onRename={(key, text) => {
          if (text) setGroups((all) => all.map((one) => (one.id === key ? { ...one, name: text } : one)))
          setRenaming(null)
        }}
        rowHeight={24}
        empty="No vertex groups"
      />
    </div>
  )
}

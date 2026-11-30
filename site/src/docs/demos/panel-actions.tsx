import { useState } from 'react'
import { FolderPlusIcon, UploadIcon } from '@kition/tessera/icons/react'
import { IconButton, Panel, PanelFooter, TextInput } from '@kition/tessera/ui'

const ITEMS = ['Intro.mov', 'Logo.png', 'Music.wav', 'Title card']

export default function Demo() {
  const [search, setSearch] = useState('')
  const shown = ITEMS.filter((item) => item.toLowerCase().includes(search.toLowerCase()))
  return (
    <div style={{ display: 'flex', height: 260 }}>
      <Panel
        side="left"
        width={240}
        title="Project"
        aria-label="Project"
        className="demo-project"
        actions={
          <>
            <IconButton icon={UploadIcon} label="Import" size="2xs" />
            <IconButton icon={FolderPlusIcon} label="New folder" size="2xs" />
          </>
        }
        before={
          <div style={{ padding: '0 8px 8px' }}>
            <TextInput size="2xs" value={search} placeholder="Search" aria-label="Search" onChange={(event) => setSearch(event.target.value)} />
          </div>
        }
        bodyProps={{ role: 'list', 'aria-label': 'Items', 'data-panel': 'project' }}
        after={<PanelFooter start={<span>{shown.length} items</span>} />}
        testId="project"
      >
        {shown.map((item) => (
          <div key={item} role="listitem" style={{ padding: '4px 12px' }}>
            {item}
          </div>
        ))}
      </Panel>
    </div>
  )
}

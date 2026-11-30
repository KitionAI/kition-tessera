import { useState } from 'react'
import { ListBox, type ListRow } from '@kition/tessera/ui'

const FAMILIES = ['Inter', 'Roboto', 'Source Serif', 'IBM Plex Mono', 'Noto Sans', 'Merriweather', 'Lato', 'Fira Code', 'Playfair Display', 'Work Sans']
const ALL = Array.from({ length: 400 }, (_, at) => `${FAMILIES[at % FAMILIES.length]} ${Math.floor(at / FAMILIES.length) + 1}`)
const RECENT = ['Inter 1', 'Fira Code 2', 'Lato 3']

export default function Demo() {
  const [font, setFont] = useState('Inter 1')
  const [open, setOpen] = useState({ recent: true, all: true })
  const rows: ListRow[] = [
    ...RECENT.map((name) => ({ key: `recent:${name}`, label: name, group: 'recent', style: { fontFamily: name.replace(/ \d+$/, '') } })),
    ...ALL.map((name) => ({ key: `all:${name}`, label: name, group: 'all', style: { fontFamily: name.replace(/ \d+$/, '') } })),
  ]
  return (
    <ListBox
      label="Fonts"
      rows={rows}
      groups={[
        { key: 'recent', label: 'Recent', expanded: open.recent },
        { key: 'all', label: 'All fonts', expanded: open.all, trailing: ALL.length },
      ]}
      onGroupToggle={(key, expanded) => setOpen((was) => ({ ...was, [key]: expanded }))}
      foldKeys
      virtual
      rowHeight={26}
      rowPitch={30}
      groupHeight={28}
      selectionFollowsFocus={false}
      selected={[`all:${font}`, `recent:${font}`]}
      onSelect={(_keys, { key }) => key && setFont(key.slice(key.indexOf(':') + 1))}
      style={{ height: 260, width: 260 }}
      testId="font-families"
    />
  )
}

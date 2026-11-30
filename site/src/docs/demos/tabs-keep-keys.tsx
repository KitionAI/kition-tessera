import { useState } from 'react'
import { IconButton, Tabs, TextInput } from '@kition/tessera/ui'
import { ChevronDownIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [tabs, setTabs] = useState(['Sequence 01', 'Sequence 02', 'Rough cut', 'Final'])
  const [open, setOpen] = useState('Sequence 01')
  const [said, setSaid] = useState('Click a tab: the keys stay in the box below.')
  const [note, setNote] = useState('')
  return (
    <div className="demo-stack" style={{ maxWidth: 360 }}>
      <Tabs
        size="2xs"
        label="Sequences"
        testId="demo-sequences"
        listTestId="demo-sequences-list"
        keepFocus
        pressEndsEdit
        passModifiedKeys
        keepActiveInView
        activeKey={open}
        onChange={(key, how) => {
          setOpen(key)
          setSaid(`${key} opened by the ${how}`)
        }}
        onClose={(key) => setTabs((was) => was.filter((one) => one !== key))}
        onReorder={(key, index) =>
          setTabs((was) => {
            const rest = was.filter((one) => one !== key)
            return [...rest.slice(0, index), key, ...rest.slice(index)]
          })
        }
        items={tabs.map((name) => ({
          key: name,
          label: name,
          // The open tab's menu arrow: Enter on another tab moves it there and keeps the keyboard.
          action: name === open ? <IconButton size="4xs" icon={ChevronDownIcon} label={`${name} menu`} tabIndex={-1} /> : undefined,
        }))}
      />
      <TextInput size="xs" placeholder="A field being edited" value={note} onChange={(event) => setNote(event.target.value)} />
      <span style={{ color: 'var(--kit-text-muted)' }}>{said}</span>
    </div>
  )
}

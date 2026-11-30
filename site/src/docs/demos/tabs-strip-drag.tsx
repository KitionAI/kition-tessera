import { useRef, useState } from 'react'
import { IconButton, Tabs } from '@kition/tessera/ui'
import { PlusIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [sheets, setSheets] = useState(['Sheet1', 'Sheet2', 'Sheet3'])
  const [active, setActive] = useState('Sheet1')
  const [renaming, setRenaming] = useState<string | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const move = (name: string, index: number) =>
    setSheets((was) => {
      const rest = was.filter((one) => one !== name)
      return [...rest.slice(0, index), name, ...rest.slice(index)]
    })
  return (
    <div className="demo-stack" style={{ maxWidth: 460 }}>
      <div ref={grid} tabIndex={-1} style={{ height: 60, border: '1px solid var(--kit-border)', borderRadius: 8, padding: 8 }}>
        The grid (it takes the keyboard after a rename)
      </div>
      <div className="demo-row" style={{ gap: 4 }}>
        <Tabs
          size="2xs"
          label="Sheets"
          items={sheets.map((name) => ({ key: name, label: name, text: name }))}
          activeKey={active}
          onChange={setActive}
          onReorder={move}
          reorderLive
          dropBand={{ block: 12, inline: 0 }}
          onRenameRequest={setRenaming}
          renaming={renaming}
          renameDrag
          renameFocus="none"
          onRename={(from, to) => {
            setRenaming(null)
            if (to && to.trim() && to !== from) {
              setSheets((was) => was.map((one) => (one === from ? to.trim() : one)))
              if (active === from) setActive(to.trim())
            }
            grid.current?.focus()
          }}
        />
        <IconButton icon={PlusIcon} label="New sheet" size="2xs" onClick={() => setSheets((was) => [...was, `Sheet${was.length + 1}`])} />
      </div>
    </div>
  )
}

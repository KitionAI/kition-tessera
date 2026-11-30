import { useState, type CSSProperties } from 'react'
import { MenuButton, MenuItem, RibbonSplitArrow, Tabs } from '@kition/tessera/ui'

type Sheet = { name: string; color?: string }

export default function Demo() {
  const [sheets, setSheets] = useState<Sheet[]>([{ name: 'Budget', color: '#2f9e44' }, { name: 'Q1' }, { name: 'Q2', color: '#e8590c' }, { name: 'Q3' }, { name: 'Q4' }, { name: 'Notes' }])
  const [active, setActive] = useState('Budget')
  const [renaming, setRenaming] = useState<string | null>(null)
  const move = (name: string, index: number) => {
    const rest = sheets.filter((sheet) => sheet.name !== name)
    rest.splice(index, 0, sheets.find((sheet) => sheet.name === name) as Sheet)
    setSheets(rest)
  }
  return (
    <div style={{ maxWidth: 420, padding: 4, background: 'var(--kit-surface-muted)' }}>
      <Tabs
        size="2xs"
        label="Sheets"
        items={sheets.map((sheet) => ({
          key: sheet.name,
          label: sheet.name,
          testId: `sheet-tab-${sheet.name}`,
          // A colour stripe under the name, through the tab's own style.
          style: sheet.color ? ({ boxShadow: `inset 0 -3px 0 ${sheet.color}` } as CSSProperties) : undefined,
          // The open sheet's menu arrow, inside its tab.
          action:
            sheet.name === active ? (
              <MenuButton portal label="Sheet" trigger={({ open, toggle }) => <RibbonSplitArrow label="Sheet menu" open={open} onClick={toggle} data-testid="sheet-menu-arrow" />}>
                <MenuItem label="Rename" onSelect={() => setRenaming(sheet.name)} />
                <MenuItem label="Delete" disabled={sheets.length === 1} onSelect={() => setSheets(sheets.filter((one) => one.name !== sheet.name))} />
              </MenuButton>
            ) : undefined,
        }))}
        activeKey={active}
        onChange={setActive}
        // Drag a tab: a copy follows the pointer and the others move aside; held at the row's end it
        // scrolls; let go far below the row and it stays where it was.
        onReorder={move}
        dragPreview="live"
        dragScroll
        dropBand={12}
        // Double-click or F2 to rename; a name in use or one with : \ / ? * [ ] keeps the field open.
        onRenameRequest={setRenaming}
        renaming={renaming}
        renameMaxLength={31}
        renameGrow
        renameCheck={(key, text) => {
          const name = text.trim()
          if (!name) return 'A sheet needs a name.'
          if (/[:\\/?*[\]]/.test(name)) return 'A sheet name cannot hold : \\ / ? * [ or ].'
          if (sheets.some((sheet) => sheet.name !== key && sheet.name.toLowerCase() === name.toLowerCase())) return 'Another sheet has this name.'
          return null
        }}
        onRename={(key, text) => {
          setRenaming(null)
          const name = text?.trim()
          if (!name || name === key) return
          setSheets(sheets.map((sheet) => (sheet.name === key ? { ...sheet, name } : sheet)))
          if (active === key) setActive(name)
        }}
        renameTestId="sheet-rename"
        testId="sheet-tabs"
      />
    </div>
  )
}

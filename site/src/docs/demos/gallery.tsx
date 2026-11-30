import { useState } from 'react'
import { Gallery, ContextMenu, MenuItem, type ContextMenuPoint } from '@kition/tessera/ui'

const SYMBOLS = '§¶©®™°±×÷µ←↑→↓↔√∞≈≠≤≥∑∏∫'.split('')

export default function Demo() {
  const [chosen, setChosen] = useState<string | null>('©')
  const [inserted, setInserted] = useState('')
  const [menu, setMenu] = useState<{ at: ContextMenuPoint; key: string } | null>(null)
  return (
    <div className="demo-stack">
      <Gallery
        label="Symbols"
        columns={8}
        cellSize={30}
        selected={chosen}
        items={SYMBOLS.map((glyph) => ({ key: glyph, glyph, label: `U+${glyph.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')} ${glyph}`, data: { symbol: glyph } }))}
        onPick={(key) => setChosen(key)}
        onActivate={(key) => setInserted((text) => text + key)}
        onContextMenu={(key, event) => setMenu({ key, at: 'clientX' in event ? { x: event.clientX, y: event.clientY } : { x: 40, y: 40 } })}
        testId="symbols"
      />
      <span>Inserted: {inserted || 'double-click a symbol'}</span>
      <ContextMenu at={menu?.at ?? null} onClose={() => setMenu(null)} label="Symbol">
        <MenuItem label="Insert" onSelect={() => menu && setInserted((text) => text + menu.key)} />
      </ContextMenu>
    </div>
  )
}

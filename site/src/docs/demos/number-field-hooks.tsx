import { useRef, useState } from 'react'
import { ContextMenu, MenuItem, NumberField, toast, type ContextMenuPoint } from '@kition/tessera/ui'

const DEFAULT = 1

export default function Demo() {
  const [scale, setScale] = useState(DEFAULT)
  // The value a drag started from, while one is under way.
  const start = useRef<number | null>(null)
  const [menu, setMenu] = useState<ContextMenuPoint | null>(null)
  return (
    <>
      <NumberField
        label="Scale"
        value={scale}
        min={0}
        max={10}
        step={0.01}
        precision={3}
        onChange={(value, final) => {
          if (!final && start.current === null) start.current = scale
          if (final) start.current = null
          setScale(value)
        }}
        // Escape mid-drag: the kit puts back the value from before the drag.
        onCancel={() => {
          if (start.current !== null) setScale(start.current)
          start.current = null
        }}
        // Alt+Backspace resets; the field never sees the key.
        onKeyDown={(event) => {
          if (event.key === 'Backspace' && event.altKey) {
            event.preventDefault()
            setScale(DEFAULT)
          }
        }}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenu({ x: event.clientX, y: event.clientY })
        }}
      />
      <ContextMenu at={menu} onClose={() => setMenu(null)} label="Scale">
        <MenuItem label="Reset to Default" onSelect={() => setScale(DEFAULT)} />
        <MenuItem label="Insert Keyframe" shortcut="I" onSelect={() => toast('info', `Keyframe at ${scale}`)} />
      </ContextMenu>
    </>
  )
}

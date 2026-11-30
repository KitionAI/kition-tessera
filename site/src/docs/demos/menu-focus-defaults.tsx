import { useRef, useState } from 'react'
import { ContextMenu, MenuFocusDefaults, MenuItem, type ContextMenuPoint } from '@kition/tessera/ui'

export default function Demo() {
  // A canvas kit's keyboard lives in a hidden text field: every menu gives the keyboard back to it.
  const sink = useRef<HTMLTextAreaElement>(null)
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  const [said, setSaid] = useState('Right-click the canvas; Escape gives the keyboard back to its text field.')
  return (
    <MenuFocusDefaults holdFocus={(element) => element === sink.current} returnFocus={() => sink.current}>
      <div
        className="demo-frame"
        style={{ height: 120 }}
        data-testid="demo-canvas"
        onPointerDown={() => queueMicrotask(() => sink.current?.focus())}
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        <textarea ref={sink} aria-label="Canvas text" data-testid="demo-sink" style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} onFocus={() => setSaid('The canvas has the keyboard')} />
        <span>{said}</span>
      </div>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Canvas" testId="demo-canvas-menu">
        <MenuItem label="Cut" onSelect={() => setSaid('Cut')} />
        <MenuItem label="Copy" onSelect={() => setSaid('Copy')} />
      </ContextMenu>
    </MenuFocusDefaults>
  )
}

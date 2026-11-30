import { useState } from 'react'
import { ColorGrid, ContextMenu, MenuItem, MenuRow, MenuSeparator, SubMenu, toast, type ContextMenuPoint } from '@kition/tessera/ui'
import { BringToFrontIcon, ClipboardPasteIcon, CopyIcon, GroupIcon, LayersIcon, PaintBucketIcon, ScissorsIcon, SendToBackIcon, TypeIcon, UngroupIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [at, setAt] = useState<ContextMenuPoint | null>(null)
  const pick = (name: string) => toast('info', name)
  return (
    <>
      <div
        className="demo-target"
        onContextMenu={(event) => {
          event.preventDefault()
          setAt({ x: event.clientX, y: event.clientY })
        }}
      >
        Right-click here
      </div>
      <ContextMenu at={at} onClose={() => setAt(null)} label="Shape" closeOnViewChange ownKeys testId="shape-menu">
        <MenuRow label="Clipboard">
          <MenuItem icon={CopyIcon} label="Copy" iconOnly onSelect={() => pick('Copy')} />
          <MenuItem icon={ScissorsIcon} label="Cut" iconOnly onSelect={() => pick('Cut')} />
          <MenuItem icon={ClipboardPasteIcon} label="Paste" iconOnly onSelect={() => pick('Paste')} />
          <MenuItem icon={TypeIcon} label="Paste Text Only" iconOnly onSelect={() => pick('Paste Text Only')} />
        </MenuRow>
        <MenuSeparator />
        <MenuRow>
          <MenuItem icon={GroupIcon} label="Group" onSelect={() => pick('Group')} />
          <MenuItem icon={UngroupIcon} label="Ungroup" iconOnly onSelect={() => pick('Ungroup')} />
        </MenuRow>
        <SubMenu label="Order" icon={LayersIcon} testId="shape-order">
          <MenuItem icon={BringToFrontIcon} label="Bring to Front" onSelect={() => pick('Bring to Front')} />
          <MenuItem icon={SendToBackIcon} label="Send to Back" onSelect={() => pick('Send to Back')} />
        </SubMenu>
        <SubMenu label="Fill" icon={PaintBucketIcon} testId="shape-fill">
          <ColorGrid onPick={(color) => pick(`Fill ${color}`)} />
        </SubMenu>
        <SubMenu label="Hyperlink" disabled>
          <MenuItem label="Edit Link" onSelect={() => undefined} />
        </SubMenu>
      </ContextMenu>
    </>
  )
}

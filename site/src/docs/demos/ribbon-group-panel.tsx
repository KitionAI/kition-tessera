import { useRef, useState } from 'react'
import { DropPanel, RibbonButton, RibbonGroupPanel } from '@kition/tessera/ui'
import { TextAlignCenterIcon, TextAlignEndIcon, TextAlignStartIcon, ChevronDownIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span ref={anchor} style={{ display: 'inline-flex' }}>
      <RibbonButton icon={ChevronDownIcon} label="Paragraph" aria-expanded={open} onClick={() => setOpen((was) => !was)} />
      <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="Paragraph">
        <RibbonGroupPanel label="Paragraph">
          <RibbonButton icon={TextAlignStartIcon} label="Align left" />
          <RibbonButton icon={TextAlignCenterIcon} label="Center" />
          <RibbonButton icon={TextAlignEndIcon} label="Align right" />
        </RibbonGroupPanel>
      </DropPanel>
    </span>
  )
}

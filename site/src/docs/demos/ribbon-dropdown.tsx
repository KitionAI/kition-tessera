import { useRef, useState } from 'react'
import { DropPanel, RibbonButton, RibbonGroup } from '@kition/tessera/ui'
import { EllipsisIcon, ShapesIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Draw">
        <span ref={anchor} style={{ display: 'inline-flex' }}>
          <RibbonButton icon={EllipsisIcon} label="More" size="large" dropdown aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)} />
        </span>
        <DropPanel open={open} anchor={anchor} onClose={() => setOpen(false)} label="More drawing tools">
          <div style={{ padding: 12 }}>Spline, ellipse, donut, revision cloud…</div>
        </DropPanel>
        <RibbonButton icon={ShapesIcon} label="Shapes" dropdown aria-haspopup="menu" />
      </RibbonGroup>
    </div>
  )
}

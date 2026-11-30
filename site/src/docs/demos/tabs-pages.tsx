import { useRef, useState } from 'react'
import { Tabs } from '@kition/tessera/ui'

const PAGES = ['Page 1', 'Page 2', 'Page 3'].map((label, at) => ({ key: `p${at + 1}`, label, text: label }))

export default function Demo() {
  const [open, setOpen] = useState('p1')
  const canvas = useRef<HTMLDivElement>(null)
  return (
    <div className="demo-stack">
      <div ref={canvas} className="demo-target" tabIndex={0}>
        Canvas ({PAGES.find((page) => page.key === open)?.label})
      </div>
      <Tabs items={PAGES} activeKey={open} onChange={setOpen} size="2xs" activation="manual" keepFocus onEscape={() => canvas.current?.focus()} keepActiveInView wheelScroll label="Pages" />
    </div>
  )
}

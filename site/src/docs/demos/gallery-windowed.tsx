import { useState } from 'react'
import { Gallery } from '@kition/tessera/ui'

const PAGES = Array.from({ length: 2000 }, (_, at) => ({ key: `p${at + 1}`, label: `Page ${at + 1}`, preview: <span>{at + 1}</span> }))

export default function Demo() {
  const [chosen, setChosen] = useState('p1')
  return <Gallery label="Pages" items={PAGES} virtual columns={1} cellSize={{ width: 120, height: 80 }} gap={8} selected={chosen} onPick={setChosen} style={{ height: 280 }} />
}

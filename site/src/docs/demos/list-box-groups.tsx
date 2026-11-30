import { useState } from 'react'
import { ListBox, type ListRow } from '@kition/tessera/ui'

const DOCUMENT = ['Inter', 'Source Serif', 'Noto Sans SC']
const COMPUTER = ['Georgia', 'Helvetica', 'Menlo', 'Palatino', 'Verdana']

export default function Demo() {
  const [font, setFont] = useState('Inter')
  const rows: ListRow[] = [
    ...DOCUMENT.map((name) => ({ key: name, label: name, group: 'document', style: { fontFamily: name } })),
    ...COMPUTER.map((name) => ({ key: name, label: name, group: 'computer', style: { fontFamily: name } })),
  ]
  return (
    <div className="demo-stack">
      <div className="demo-frame" style={{ width: 240 }}>
        <ListBox
          label="Fonts"
          rows={rows}
          groups={[
            { key: 'document', label: 'In this document' },
            { key: 'computer', label: 'On this computer', expanded: true, trailing: COMPUTER.length },
          ]}
          selected={[font]}
          // A click applies the font; the arrows only move, Space or Enter applies.
          selectionFollowsFocus={false}
          onSelect={([key]) => key && setFont(key)}
          style={{ maxHeight: 220 }}
          testId="fonts"
        />
      </div>
      <span style={{ fontFamily: font }}>The quick brown fox, in {font}</span>
    </div>
  )
}

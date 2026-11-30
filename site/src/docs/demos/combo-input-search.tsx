import { useState } from 'react'
import { ComboInput, type ComboInputOption } from '@kition/tessera/ui'

const FONTS = ['Arial', 'Calibri', 'Georgia', 'Times New Roman', 'Verdana', 'SimSun', 'SimHei', 'KaiTi']
// The words a font is found by besides its name: its Chinese name, its pinyin and initials.
const ALSO: Record<string, string> = { SimSun: '宋体 songti st', SimHei: '黑体 heiti ht', KaiTi: '楷体 kaiti kt' }

const row = (name: string, testId: string, group?: string): ComboInputOption => ({ value: name, group, style: { fontFamily: name }, keywords: ALSO[name], testId: `${testId}-${name}` })

export default function Demo() {
  const [font, setFont] = useState('Calibri')
  const [recent, setRecent] = useState<string[]>(['Georgia'])
  return (
    <ComboInput
      value={font}
      label="Font"
      width={150}
      options={[...recent.map((name) => row(name, 'font-recent', 'Recently Used')), ...FONTS.map((name) => row(name, 'font-item', 'All Fonts'))]}
      groupTestIds={{ 'Recently Used': 'font-recent', 'All Fonts': 'font-all' }}
      search={{
        placeholder: 'Search fonts',
        // The kit's own matching and test ids; each font once.
        results: (query) => FONTS.filter((name) => `${name} ${ALSO[name] ?? ''}`.toLowerCase().includes(query.toLowerCase())).map((name) => row(name, 'font-result')),
      }}
      emptyText="No fonts found"
      onCommit={(name) => {
        setFont(name)
        setRecent((list) => [name, ...list.filter((other) => other !== name)].slice(0, 3))
      }}
      testId="font"
    />
  )
}

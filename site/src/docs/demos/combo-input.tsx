import { useState } from 'react'
import { ComboInput, RibbonGroup, RibbonRow, toast, type ComboInputOption } from '@kition/tessera/ui'

const FONTS = ['Georgia', 'Courier New', 'Trebuchet MS', 'Verdana']
const SIZES = ['8', '9', '10', '10.5', '11', '12', '14', '16', '18', '20', '24', '28', '36', '48', '72']

export default function Demo() {
  const [font, setFont] = useState('Georgia')
  const [size, setSize] = useState('11')
  const [recent, setRecent] = useState<string[]>([])
  const options: ComboInputOption[] = [
    ...recent.map((name) => ({ value: name, group: 'Recently Used', style: { fontFamily: name } })),
    ...FONTS.map((name) => ({ value: name, group: 'All Fonts', style: { fontFamily: name } })),
  ]
  return (
    <div className="demo-ribbon">
      <RibbonGroup label="Font">
        <RibbonRow>
          {/* keepFocus: the arrow and the list leave the caret in the document. */}
          <ComboInput
            value={font}
            options={options}
            filter
            keepFocus
            label="Font"
            width={128}
            onCommit={(name) => {
              setFont(name)
              setRecent((list) => [name, ...list.filter((other) => other !== name)].slice(0, 3))
            }}
          />
          <ComboInput
            value={size}
            options={SIZES}
            keepFocus
            label="Font Size"
            width={48}
            onCommit={(typed) => {
              const points = Number(typed)
              if (!Number.isFinite(points) || points < 1 || points > 409) toast('error', 'Enter a size from 1 to 409')
              else setSize(String(points))
            }}
          />
        </RibbonRow>
      </RibbonGroup>
    </div>
  )
}

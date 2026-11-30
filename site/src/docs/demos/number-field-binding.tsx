import { useState } from 'react'
import { IconButton, NumberField, parseNumberExpression } from '@kition/tessera/ui'
import { PaddingHorizontalIcon, PaddingVerticalIcon, VariableIcon } from '@kition/tessera/icons/react'

const VARIABLES = { 'spacing/sm': 8, 'spacing/md': 16 }

export default function Demo() {
  const [width, setWidth] = useState(240)
  const [variable, setVariable] = useState<keyof typeof VARIABLES | null>(null)
  const [padding, setPadding] = useState({ vertical: 8, horizontal: 16 })
  const bind = () => setVariable((now) => (now === 'spacing/md' ? 'spacing/sm' : 'spacing/md'))
  return (
    <div className="demo-stack">
      {/* Hover the field: the variable button shows at its end. Bound, a chip takes the box's place. */}
      <NumberField
        label="W"
        value={variable ? VARIABLES[variable] : width}
        min={0}
        relative
        parse={(text) => parseNumberExpression(text, {}, { unit: 'px', base: width })}
        onChange={(value) => setWidth(value)}
        addon={<IconButton icon={VariableIcon} label="Apply variable" size="4xs" tabIndex={-1} onClick={bind} />}
        bound={variable ? { label: variable.split('/').pop() ?? variable, title: variable, onClick: bind, onDetach: () => setVariable(null) } : undefined}
        width={120}
        size="2xs"
        testId="demo-width"
      />
      {/* Type "8, 24" (or "8 24") into either field: both paddings at once. */}
      <div className="demo-row">
        <NumberField label="Vertical padding" icon={PaddingVerticalIcon} value={padding.vertical} min={0} onChange={(vertical) => setPadding({ ...padding, vertical })} onPair={(vertical, horizontal) => setPadding({ vertical, horizontal })} width={88} size="2xs" />
        <NumberField label="Horizontal padding" icon={PaddingHorizontalIcon} value={padding.horizontal} min={0} onChange={(horizontal) => setPadding({ ...padding, horizontal })} onPair={(vertical, horizontal) => setPadding({ vertical, horizontal })} width={88} size="2xs" />
      </div>
    </div>
  )
}

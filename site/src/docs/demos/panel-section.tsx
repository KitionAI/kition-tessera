import { useState } from 'react'
import { IconButton, NumberField, Panel, PanelSection } from '@kition/tessera/ui'
import { FileTextIcon, LayersIcon, MinusIcon, PlusIcon, SearchIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [shown, setShown] = useState('pages')
  const [effects, setEffects] = useState<string[]>([])
  const [opacity, setOpacity] = useState(100)
  return (
    <div style={{ display: 'flex', gap: 16, height: 300 }}>
      <Panel
        side="left"
        width={200}
        title={shown === 'pages' ? 'Pages' : shown === 'layers' ? 'Layers' : 'Search'}
        top={
          <div className="demo-row" role="tablist" aria-label="Panels" style={{ gap: 2, padding: 4 }}>
            {[
              { key: 'pages', icon: FileTextIcon, label: 'Pages' },
              { key: 'layers', icon: LayersIcon, label: 'Layers' },
              { key: 'search', icon: SearchIcon, label: 'Search' },
            ].map((tab) => (
              <IconButton key={tab.key} icon={tab.icon} label={tab.label} size="2xs" pressed={shown === tab.key} onClick={() => setShown(tab.key)} />
            ))}
          </div>
        }
        headerProps={{ 'data-testid': 'panel-header' }}
      >
        <p style={{ padding: 12 }}>The {shown} panel</p>
      </Panel>
      <div style={{ width: 240, border: '1px solid var(--kit-border)', borderRadius: 8 }}>
        <PanelSection title="Layer">
          <NumberField label="Opacity" unit="%" min={0} max={100} value={opacity} onChange={(next) => setOpacity(next)} size="2xs" />
        </PanelSection>
        <PanelSection
          title="Effects"
          empty={effects.length === 0}
          onEmptyPress={() => setEffects(['Drop shadow'])}
          actions={
            <>
              <IconButton icon={MinusIcon} label="Remove effect" size="2xs" disabled={!effects.length} onClick={() => setEffects((was) => was.slice(1))} />
              <IconButton icon={PlusIcon} label="Add effect" size="2xs" onClick={() => setEffects((was) => [...was, 'Drop shadow'])} />
            </>
          }
        >
          {effects.length ? effects.map((effect, at) => <div key={at}>{effect}</div>) : null}
        </PanelSection>
      </div>
    </div>
  )
}

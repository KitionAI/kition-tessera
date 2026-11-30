import { useState } from 'react'
import { Button, Gallery } from '@kition/tessera/ui'

const TEMPLATES = [
  { id: 'crm', name: 'Client CRM', about: 'Contacts, deals and their stages.', color: '#5645d4' },
  { id: 'tasks', name: 'Tasks', about: 'A team’s work by owner and due date.', color: '#2f9e44' },
  { id: 'inventory', name: 'Inventory', about: 'Stock by place, with reorder levels.', color: '#e8590c' },
  { id: 'events', name: 'Events', about: 'Dates, places and who comes.', color: '#1c7ed6' },
]

export default function Demo() {
  const [chosen, setChosen] = useState<string | null>('crm')
  const [used, setUsed] = useState<string | null>(null)
  return (
    <div className="demo-stack" style={{ maxWidth: 640 }}>
      <Gallery
        label="Templates"
        cell="card"
        fill
        cellSize={{ width: 180, height: 'auto' }}
        gap={16}
        selected={chosen}
        onPick={(key) => setChosen(key)}
        onActivate={(key) => setUsed(key)}
        items={TEMPLATES.map((template) => ({
          key: template.id,
          label: template.name,
          title: null,
          testId: `template-${template.id}`,
          preview: <span style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', background: `color-mix(in srgb, ${template.color} 18%, var(--kit-surface))` }} />,
          body: (
            <>
              <strong>{template.name}</strong>
              <span style={{ color: "var(--kit-text-muted)" }}>{template.about}</span>
            </>
          ),
          actions: (
            <>
              <Button size="xs" variant="secondary" onClick={() => setChosen(template.id)}>Preview</Button>
              <Button size="xs" variant="primary" onClick={() => setUsed(template.id)}>Use</Button>
            </>
          ),
        }))}
      />
      <span style={{ color: "var(--kit-text-muted)" }}>{used ? `Using ${used}` : 'Hover a card for Preview and Use; a double-click uses it.'}</span>
    </div>
  )
}

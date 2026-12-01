import { useState } from 'react'
import { CommentMarker } from '@kition/tessera/ui'

// The marker follows the anchor's kind: a pin for points and objects, a tint and a flag for text, a corner for cells.
export default function Demo() {
  const [selected, setSelected] = useState<string | null>(null)
  const pick = (id: string) => setSelected((now) => (now === id ? null : id))
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
      <CommentMarker variant="pin" name="Kai" selected={selected === 'pin'} onPress={() => pick('pin')} />
      <CommentMarker variant="pin" count={3} selected={selected === 'cluster'} onPress={() => pick('cluster')} />
      <CommentMarker variant="pin" name="Robin" resolved />
      <p style={{ margin: 0 }}>
        Revenue{' '}
        <CommentMarker variant="range" name="Kai" selected={selected === 'range'} onPress={() => pick('range')}>
          grew by a third
        </CommentMarker>{' '}
        this year.
      </p>
      <div style={{ position: 'relative', width: 80, height: 24, border: '1px solid var(--kit-border)', padding: '2px 6px' }}>
        1,250
        <CommentMarker variant="cell" name="Kai" selected={selected === 'cell'} onPress={() => pick('cell')} />
      </div>
    </div>
  )
}

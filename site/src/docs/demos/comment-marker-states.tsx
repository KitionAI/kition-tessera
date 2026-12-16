import { CommentMarker } from '@kition/tessera/ui'

// The same range and pin at rest, hovered (its thread's row in the panel has the pointer), selected, and pending (a comment being written there).
export default function Demo() {
  const states = [
    { title: 'At rest', props: {} },
    { title: 'Hovered', props: { hovered: true } },
    { title: 'Selected', props: { selected: true } },
    { title: 'Pending', props: { pending: true } },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto', alignItems: 'center', gap: '12px 24px' }}>
      {states.map(({ title, props }) => (
        <div key={title} style={{ display: 'contents' }}>
          <span style={{ color: 'var(--kit-text-muted)' }}>{title}</span>
          <p style={{ margin: 0 }}>
            Revenue{' '}
            <CommentMarker variant="range" name="Kai" {...props}>
              grew by a third
            </CommentMarker>{' '}
            this year.
          </p>
          <CommentMarker variant="pin" name="Kai" {...props} />
        </div>
      ))}
    </div>
  )
}

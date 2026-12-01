import { CommentsPanel } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div style={{ height: 320, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel threads={[]} me="user:me" onNew={() => undefined} />
    </div>
  )
}

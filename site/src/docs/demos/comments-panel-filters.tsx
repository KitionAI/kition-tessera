import { useState } from 'react'
import { CommentsPanel, type CommentSort, type CommentThreadData } from '@kition/tessera/ui'

const THREADS: CommentThreadData[] = [
  { id: 't1', anchor: { label: 'Frame 1' }, resolved: false, comments: [{ id: 'c1', author: 'user:me', name: 'Robin', body: 'Tighten the header spacing.', created: '2026-12-01T09:15:00Z' }] },
  { id: 't2', anchor: { label: 'Frame 2' }, resolved: false, comments: [{ id: 'c2', author: 'user:kai', name: 'Kai', body: 'New icon for the menu?', created: '2026-12-01T11:05:00Z' }] },
  { id: 't3', anchor: { label: 'Frame 3' }, resolved: true, comments: [{ id: 'c3', author: 'user:kai', name: 'Kai', body: 'Colours match the brand now.', created: '2026-12-01T10:30:00Z' }] },
]

export default function Demo() {
  const [sort, setSort] = useState<CommentSort>('position')
  return (
    <div style={{ height: 440, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel threads={THREADS} me="user:me" filters={['all', 'open', 'mine', 'unread']} unreadIds={['t2']} sort={sort} onSortChange={setSort} searchable formatTime={(created) => created.slice(11, 16)} />
    </div>
  )
}

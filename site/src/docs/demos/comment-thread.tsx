import { useState } from 'react'
import { CommentThread, type CommentThreadData } from '@kition/tessera/ui'

// A thread beside its marker: Enter sends, Shift+Enter breaks the line, Escape closes.
export default function Demo() {
  const [thread, setThread] = useState<CommentThreadData>({
    id: 't1',
    anchor: { ids: ['B4'], label: 'B4' },
    resolved: false,
    comments: [{ id: 'c1', author: 'user:kai', name: 'Kai', body: 'Should this total include tax?', created: '2026-12-01T09:15:00Z' }],
  })
  return (
    <div style={{ width: 300 }}>
      <CommentThread
        thread={thread}
        me="user:me"
        autoFocus
        formatTime={(created) => created.slice(11, 16)}
        onReply={(body) => setThread((now) => ({ ...now, comments: [...now.comments, { id: `c${now.comments.length + 1}`, author: 'user:me', name: 'Robin', body, created: new Date().toISOString() }] }))}
        onEdit={(comment, body) => setThread((now) => ({ ...now, comments: now.comments.map((each) => (each.id === comment ? { ...each, body, edited: new Date().toISOString() } : each)) }))}
        onDelete={(comment) => setThread((now) => ({ ...now, comments: now.comments.filter((each) => each.id !== comment) }))}
        onResolve={(resolved) => setThread((now) => ({ ...now, resolved }))}
      />
    </div>
  )
}

import { useState } from 'react'
import { CommentsPanel, type CommentThreadData } from '@kition/tessera/ui'

const START: CommentThreadData[] = [
  {
    id: 't1',
    anchor: { ids: ['title'], label: 'Slide 2' },
    resolved: false,
    comments: [
      { id: 'c1', author: 'user:me', name: 'Robin', body: 'Make the title larger?', created: '2026-12-01T09:15:00Z' },
      { id: 'c2', author: 'user:kai', name: 'Kai', body: 'Done, 44 pt now.', created: '2026-12-01T09:40:00Z' },
    ],
  },
  {
    id: 't2',
    anchor: { ids: ['p-4'], quote: 'grew by a third', label: 'Slide 5' },
    resolved: false,
    comments: [{ id: 'c3', author: 'user:kai', name: 'Kai', body: 'Is this figure from Q3?', created: '2026-12-01T10:05:00Z' }],
  },
]

// The kit holds the threads and runs comment.reply, comment.edit, comment.resolve and comment.delete.
export default function Demo() {
  const [threads, setThreads] = useState(START)
  const [selected, setSelected] = useState<string | null>('t1')
  const change = (id: string, edit: (thread: CommentThreadData) => CommentThreadData) => setThreads((all) => all.map((thread) => (thread.id === id ? edit(thread) : thread)))
  return (
    <div style={{ height: 460, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel
        threads={threads}
        me="user:me"
        selected={selected}
        onSelect={setSelected}
        onNew={() => undefined}
        isOrphaned={(thread) => thread.id === 't2'}
        formatTime={(created) => created.slice(11, 16)}
        onReply={(id, body) => change(id, (thread) => ({ ...thread, comments: [...thread.comments, { id: `c${Date.now()}`, author: 'user:me', name: 'Robin', body, created: new Date().toISOString() }] }))}
        onEdit={(id, comment, body) => change(id, (thread) => ({ ...thread, comments: thread.comments.map((each) => (each.id === comment ? { ...each, body, edited: new Date().toISOString() } : each)) }))}
        onResolve={(id, resolved) => change(id, (thread) => ({ ...thread, resolved }))}
        onDelete={(id, comment) => change(id, (thread) => ({ ...thread, comments: thread.comments.filter((each) => each.id !== comment) }))}
      />
    </div>
  )
}

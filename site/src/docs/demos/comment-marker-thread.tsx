import { useState } from 'react'
import { CommentMarker, CommentThread, type CommentThreadData } from '@kition/tessera/ui'

// A range over two lines, drawn from the kit's rectangles; a press opens the thread beside it.
export default function Demo() {
  const [thread, setThread] = useState<CommentThreadData>({
    id: 't1',
    anchor: { label: 'Page 1' },
    resolved: false,
    comments: [{ id: 'c1', author: 'user:kai', name: 'Kai', body: 'Can we cite the source here?', created: '2026-12-01T09:15:00Z' }],
  })
  return (
    <div style={{ position: 'relative', height: 120, lineHeight: '20px', padding: 16 }}>
      Revenue in the third quarter grew by a third over the same quarter last year, driven by the
      new product line and two large contracts signed in the spring.
      <CommentMarker
        variant="range"
        name="Kai"
        rects={[
          { x: 300, y: 18, width: 260, height: 20 },
          { x: 16, y: 38, width: 180, height: 20 },
        ]}
        renderThread={(close) => (
          <CommentThread
            thread={thread}
            me="user:me"
            onClose={close}
            autoFocus
            formatTime={(created) => created.slice(11, 16)}
            onReply={(body) => setThread((now) => ({ ...now, comments: [...now.comments, { id: `c${now.comments.length + 1}`, author: 'user:me', name: 'Robin', body, created: new Date().toISOString() }] }))}
          />
        )}
      />
    </div>
  )
}

import { useState } from 'react'
import { CommentsPanel, IconButton, MenuItem, type CommentThreadData } from '@kition/tessera/ui'
import { ArrowRightIcon } from '@kition/tessera/icons/react'

const THREADS: CommentThreadData[] = [
  {
    id: 't1',
    anchor: { page: '2', label: 'Page 2' },
    resolved: true,
    comments: [{ id: 'c1', author: 'user:kai', name: 'Kai', body: 'Fixed the caption.', created: '2026-12-01T09:15:00Z' }],
  },
  {
    id: 't2',
    anchor: { page: '4', label: 'Page 4' },
    resolved: false,
    comments: [{ id: 'c2', author: 'user:kai', name: 'Kai', body: 'Swap these two figures?', created: '2026-12-01T10:05:00Z' }],
  },
]

// A reviewer may delete anyone's comment; each thread has the kit's Go To button and menu.
export default function Demo() {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div style={{ height: 360, display: 'flex', justifyContent: 'flex-end' }}>
      <CommentsPanel
        threads={THREADS}
        me="user:me"
        selected={selected}
        onSelect={setSelected}
        onDelete={() => undefined}
        onResolve={() => undefined}
        canDelete={() => true}
        formatTime={(created) => created.slice(11, 16)}
        threadActions={(thread) => <IconButton icon={ArrowRightIcon} label={`Go to ${thread.anchor.label}`} size="2xs" onClick={() => setSelected(thread.id)} />}
        threadMenu={(thread) => <MenuItem label="Copy Link" onSelect={() => void navigator.clipboard?.writeText(`#comment-${thread.id}`)} />}
      />
    </div>
  )
}

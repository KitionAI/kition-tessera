import { useState } from 'react'
import { Button, ListBox, Select, Textarea, type ListRow } from '@kition/tessera/ui'

type Comment = { id: string; page: number; author: string; text: string; status: string }

const START: Comment[] = [
  { id: 'c1', page: 1, author: 'Ana', text: 'Move the logo up.', status: 'none' },
  { id: 'c2', page: 2, author: 'Bo', text: 'Typo in the second line.', status: 'accepted' },
  { id: 'c3', page: 4, author: 'Ana', text: 'Is this the final figure?', status: 'none' },
]

export default function Demo() {
  const [comments, setComments] = useState(START)
  const [chosen, setChosen] = useState<string | null>('c1')
  const [draft, setDraft] = useState<string | null>(null)
  const change = (id: string, patch: Partial<Comment>) => setComments((now) => now.map((comment) => (comment.id === id ? { ...comment, ...patch } : comment)))
  const rows: ListRow[] = comments.map((comment) => ({
    key: comment.id,
    label: comment.text,
    description: `Page ${comment.page} · ${comment.author}`,
    // The chosen comment holds its editor: its keys and presses are its own, not the list's.
    detail:
      comment.id === chosen ? (
        <div className="demo-stack" style={{ gap: 6 }}>
          {draft !== null ? (
            <Textarea size="xs" rows={2} aria-label="Edit comment" value={draft} autoFocus onChange={(event) => setDraft(event.target.value)} />
          ) : null}
          <div className="demo-row">
            <Select size="xs" aria-label="Status" value={comment.status} onChange={(event) => change(comment.id, { status: event.target.value })}>
              <option value="none">No status</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </Select>
            {draft === null ? (
              <Button size="xs" onClick={() => setDraft(comment.text)}>Edit</Button>
            ) : (
              <Button
                size="xs"
                variant="primary"
                onClick={() => {
                  change(comment.id, { text: draft })
                  setDraft(null)
                }}
              >
                Save
              </Button>
            )}
          </div>
        </div>
      ) : undefined,
    testId: `comment-${comment.id}`,
  }))
  return (
    <div className="demo-frame" style={{ width: 320 }}>
      <ListBox
        label="Comments"
        rows={rows}
        selected={chosen ? [chosen] : []}
        onSelect={([key]) => {
          setChosen(key ?? null)
          setDraft(null)
        }}
        onActivate={(key) => {
          setChosen(key)
          setDraft(comments.find((comment) => comment.id === key)?.text ?? '')
        }}
        testId="comments"
      />
    </div>
  )
}

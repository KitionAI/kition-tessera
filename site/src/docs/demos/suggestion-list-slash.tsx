import { useRef, useState } from 'react'
import { SuggestionList, type ListRow } from '@kition/tessera/ui'
import { CodeIcon, ListIcon, ListOrderedIcon, MinusIcon, QuoteIcon, TableIcon, TypeIcon } from '@kition/tessera/icons/react'

const BLOCKS: ListRow[] = [
  { key: 'heading', label: 'Heading', icon: TypeIcon, description: 'A section title', shortcut: '#', data: { command: 'format.heading1' } },
  { key: 'bullet', label: 'Bulleted list', icon: ListIcon, shortcut: '-', data: { command: 'list.bullet' } },
  { key: 'numbered', label: 'Numbered list', icon: ListOrderedIcon, shortcut: '1.', data: { command: 'list.numbered' } },
  { key: 'quote', label: 'Quote', icon: QuoteIcon, shortcut: '>', data: { command: 'format.quote' } },
  { key: 'code', label: 'Code block', icon: CodeIcon, shortcut: '```', data: { command: 'codeBlock.insert' } },
  { key: 'table', label: 'Table', icon: TableIcon, description: 'Not in this note', disabled: true, data: { command: 'table.insert' } },
  { key: 'divider', label: 'Divider', icon: MinusIcon, shortcut: '---', data: { command: 'rule.insert' } },
]

/** `/` at a line's start, then letters: the query the list is filtered by. */
const SLASH = /(?:^|\n)\/(\w*)$/

export default function Demo() {
  const note = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('Type / at the start of a line.\n')
  const [caret, setCaret] = useState(text.length)
  const [dismissed, setDismissed] = useState<number | null>(null)
  const query = SLASH.exec(text.slice(0, caret))?.[1]
  const rows = query === undefined ? [] : BLOCKS.filter((row) => String(row.label).toLowerCase().includes(query.toLowerCase()))
  const open = rows.length > 0 && dismissed !== caret
  const insert = (key: string) => {
    const row = BLOCKS.find((block) => block.key === key)
    if (!row || query === undefined) return
    // The `/query` goes; the block's mark takes its place, and the keyboard never left the note.
    const start = caret - query.length - 1
    const next = `${text.slice(0, start)}${row.shortcut} ${text.slice(caret)}`
    setText(next)
    setCaret(start + String(row.shortcut).length + 1)
  }
  return (
    <div className="demo-stack">
      <textarea
        ref={note}
        className="kui-textarea"
        rows={6}
        value={text}
        aria-label="Note"
        onChange={(event) => {
          setText(event.target.value)
          setCaret(event.target.selectionStart)
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
        style={{ width: 360 }}
      />
      {open ? (
        <SuggestionList
          label="Blocks"
          rows={rows}
          anchor={note}
          side="below"
          width={240}
          keysFrom={note}
          resetKey={query}
          wrap
          tabActivates
          onActivate={insert}
          onClose={() => setDismissed(caret)}
          testId="slash"
        />
      ) : null}
    </div>
  )
}

import { useState } from 'react'
import { TextInput, Textarea } from '@kition/tessera/ui'
import { SearchIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [query, setQuery] = useState('')
  const [name, setName] = useState('Rectangle 4')
  const [note, setNote] = useState('')
  return (
    <div className="demo-stack" style={{ width: 260 }}>
      <TextInput aria-label="Search layers" placeholder="Search layers" prefix={<SearchIcon size={14} />} clearable value={query} onChange={(event) => setQuery(event.target.value)} />
      <TextInput aria-label="Layer name" value={name} onCommit={setName} undoTyping="steps" mode="property" />
      <Textarea aria-label="Note" value={note} onChange={(event) => setNote(event.target.value)} undoTyping="steps" autoSize={{ minRows: 2, maxRows: 5 }} />
    </div>
  )
}

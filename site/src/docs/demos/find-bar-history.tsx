import { useEffect, useRef, useState } from 'react'
import { Button, FindBar, type FindBarHandle } from '@kition/tessera/ui'

// The caller keeps the history and adds a key of its own (F3); a button focuses the bar's query.
export default function Demo() {
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<string[]>(['revenue', 'total'])
  const [said, setSaid] = useState('')
  const bar = useRef<FindBarHandle>(null)
  useEffect(() => bar.current?.focus(), [])
  const remember = () => query && setHistory((now) => [...now.filter((entry) => entry !== query), query])
  return (
    <div style={{ position: 'relative', height: 140, padding: '64px 16px 0', border: '1px solid var(--kit-border)' }}>
      <Button size="xs" onClick={() => bar.current?.focus()}>
        Find…
      </Button>{' '}
      {said}
      <FindBar
        handleRef={bar}
        query={query}
        onQueryChange={setQuery}
        history={history}
        selectOnFocus
        autoFocus={false}
        onKeyDown={(event, field) => {
          if (event.key === 'F3' && field === 'find') {
            event.preventDefault()
            setSaid(`F3: next "${query}"`)
          }
        }}
        onNext={() => {
          remember()
          setSaid(`Next "${query}"`)
        }}
        onPrevious={() => setSaid(`Previous "${query}"`)}
        onClose={() => setSaid('Closed')}
      />
    </div>
  )
}

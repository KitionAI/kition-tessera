import { useMemo, useState } from 'react'
import { FindBar, type FindOptions } from '@kition/tessera/ui'

const TEXT = 'The colour of the cover and the colour of the spine match. Colour proofs follow.'

// The kit holds the text, the options and the matches; the bar sits at the top right of the content.
export default function Demo() {
  const [query, setQuery] = useState('colour')
  const [replacement, setReplacement] = useState('color')
  const [options, setOptions] = useState<FindOptions>({ matchCase: false, wholeWord: false })
  const [current, setCurrent] = useState(1)
  const count = useMemo(() => {
    if (!query) return null
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(options.wholeWord ? `\\b${escaped}\\b` : escaped, options.matchCase ? 'g' : 'gi')
    return TEXT.match(pattern)?.length ?? 0
  }, [query, options])
  const step = (by: number) => count && setCurrent((now) => ((now - 1 + by + count) % count) + 1)
  return (
    <div style={{ position: 'relative', height: 160, padding: '72px 16px 0', border: '1px solid var(--kit-border)' }}>
      {TEXT}
      <FindBar
        query={query}
        onQueryChange={(next) => {
          setQuery(next)
          setCurrent(1)
        }}
        count={count}
        current={count ? Math.min(current, count) : null}
        onNext={() => step(1)}
        onPrevious={() => step(-1)}
        options={options}
        onOptionsChange={setOptions}
        replacement={replacement}
        onReplacementChange={setReplacement}
        onReplace={() => undefined}
        onReplaceAll={() => undefined}
        onClose={() => undefined}
        autoFocus={false}
      />
    </div>
  )
}

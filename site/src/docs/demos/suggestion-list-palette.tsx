import { useRef, useState } from 'react'
import { IconButton, SuggestionList, TextInput, type ListGroup, type ListRow, type SuggestionListHandle } from '@kition/tessera/ui'
import { SearchIcon, StarIcon } from '@kition/tessera/icons/react'

const EFFECTS = [
  { id: 'gaussian', name: 'Gaussian Blur', category: 'Blur & Sharpen', about: 'Softens the layer evenly' },
  { id: 'radial', name: 'Radial Blur', category: 'Blur & Sharpen', about: 'Blurs around a centre' },
  { id: 'sharpen', name: 'Sharpen', category: 'Blur & Sharpen', about: 'Brings out edges' },
  { id: 'curves', name: 'Curves', category: 'Color Correction', about: 'Tone by a curve per channel' },
  { id: 'levels', name: 'Levels', category: 'Color Correction', about: 'Black, grey and white points' },
  { id: 'glow', name: 'Glow', category: 'Stylize', about: 'Light around bright areas' },
]

export default function Demo() {
  const list = useRef<SuggestionListHandle>(null)
  const [typed, setTyped] = useState('')
  const [favourites, setFavourites] = useState<string[]>(['curves'])
  const [active, setActive] = useState<string | null>(null)
  const [applied, setApplied] = useState('')
  const query = typed.trim().toLowerCase()
  const star = (id: string) => (
    <IconButton
      icon={StarIcon}
      size="3xs"
      tabIndex={-1}
      label={favourites.includes(id) ? 'Remove from favourites' : 'Add to favourites'}
      pressed={favourites.includes(id)}
      onClick={() => setFavourites((now) => (now.includes(id) ? now.filter((each) => each !== id) : [...now, id]))}
    />
  )
  const row = (effect: (typeof EFFECTS)[number], group: string): ListRow => ({ key: `${group}:${effect.id}`, label: effect.name, description: effect.about, group, trailing: star(effect.id), testId: `effect-${effect.id}` })
  // With nothing typed: the favourites, then every category (folded); typed: the matches, flat.
  const rows: ListRow[] = query
    ? EFFECTS.filter((effect) => effect.name.toLowerCase().includes(query)).map((effect) => ({ ...row(effect, 'matches'), group: undefined }))
    : [...EFFECTS.filter((effect) => favourites.includes(effect.id)).map((effect) => row(effect, 'favourites')), ...EFFECTS.map((effect) => row(effect, effect.category))]
  const groups: ListGroup[] = [{ key: 'favourites', label: 'Favourites' }, ...[...new Set(EFFECTS.map((effect) => effect.category))].map((category) => ({ key: category, label: category, expanded: false, trailing: EFFECTS.filter((effect) => effect.category === category).length }))]
  const apply = (key: string) => setApplied(EFFECTS.find((effect) => key.endsWith(`:${effect.id}`))?.name ?? '')
  return (
    <div className="demo-stack" style={{ width: 340 }}>
      <TextInput
        prefix={<SearchIcon size={14} aria-hidden="true" />}
        placeholder="Find an effect"
        aria-label="Find an effect"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        // The field keeps the keyboard; the list hears Up, Down, Enter.
        onKeyDown={(event) => {
          list.current?.handleKey(event)
        }}
      />
      <SuggestionList handle={list} label="Effects" rows={rows} groups={query ? undefined : groups} resetKey={query} onActivate={apply} onActiveChange={setActive} maxHeight={220} empty="No effect has that name." testId="effects" />
      <span>{applied ? `Applied ${applied}` : `Active: ${active ?? 'none'}`}</span>
    </div>
  )
}

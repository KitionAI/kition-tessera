import { useState } from 'react'
import { Gallery } from '@kition/tessera/ui'
import { CircleIcon, MinusIcon, SquareIcon, TriangleIcon, StarIcon, HexagonIcon, ArrowRightIcon, SlashIcon } from '@kition/tessera/icons/react'

const LINES = [
  { key: 'line', label: 'Line', icon: MinusIcon },
  { key: 'arrow', label: 'Arrow', icon: ArrowRightIcon },
  { key: 'slash', label: 'Diagonal', icon: SlashIcon },
]
const SHAPES = [
  { key: 'rect', label: 'Rectangle', icon: SquareIcon },
  { key: 'oval', label: 'Oval', icon: CircleIcon },
  { key: 'triangle', label: 'Triangle', icon: TriangleIcon },
  { key: 'star', label: 'Star', icon: StarIcon },
  { key: 'hexagon', label: 'Hexagon', icon: HexagonIcon },
]

export default function Demo() {
  const [pages, setPages] = useState(['1', '2', '3', '4', '5', '6'])
  const [selected, setSelected] = useState<string[]>(['2'])
  const pick = (key: string, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => {
    if (event.metaKey || event.ctrlKey) setSelected((was) => (was.includes(key) ? was.filter((one) => one !== key) : [...was, key]))
    else if (event.shiftKey && selected.length) {
      const [from, to] = [pages.indexOf(selected[0]), pages.indexOf(key)].sort((a, b) => a - b)
      setSelected(pages.slice(from, to + 1))
    } else setSelected([key])
  }
  return (
    <div className="demo-stack">
      <div className="demo-stack" style={{ gap: 4 }}>
        <span style={{ color: "var(--kit-text-muted)" }}>Lines</span>
        <Gallery label="Lines" group="shapes" cellRole="menuitem" columns={4} cellSize={26} items={LINES} />
        <span style={{ color: "var(--kit-text-muted)" }}>Basic shapes</span>
        <Gallery label="Basic shapes" group="shapes" cellRole="menuitem" columns={4} cellSize={26} items={SHAPES} />
      </div>
      <Gallery
        label="Pages"
        columns={6}
        cellSize={{ width: 48, height: 64 }}
        gap={8}
        selected={selected}
        onPick={(key, event) => pick(key, event)}
        items={pages.map((page) => ({ key: page, label: `Page ${page}`, glyph: page }))}
        pointerDrag={{
          live: true,
          scrollDelay: 350,
          preview: (drag) => <span className="kui-badge">{drag.keys.length === 1 ? 'Page' : `${drag.keys.length} pages`}</span>,
          onDrop: (target, drag) =>
            setPages((was) => {
              const rest = was.filter((page) => !drag.keys.includes(page))
              const at = target.key === null ? rest.length : rest.indexOf(target.key) + (target.position === 'after' ? 1 : 0)
              return [...rest.slice(0, at), ...was.filter((page) => drag.keys.includes(page)), ...rest.slice(at)]
            }),
        }}
      />
    </div>
  )
}

import { useState } from 'react'
import { ColumnHeader, ListBox, columnLayout, type ListColumn, type ListSort } from '@kition/tessera/ui'

const CLIPS = [
  { id: 'a', Name: 'interview.mov', Type: 'Movie', Rate: '25 fps', Duration: '00:04:12' },
  { id: 'b', Name: 'b-roll.mp4', Type: 'Movie', Rate: '50 fps', Duration: '00:01:03' },
  { id: 'c', Name: 'logo.png', Type: 'Still', Rate: '', Duration: '00:00:05' },
  { id: 'd', Name: 'music.wav', Type: 'Audio', Rate: '48 kHz', Duration: '00:03:40' },
]
type Clip = (typeof CLIPS)[number]

export default function Demo() {
  const [columns, setColumns] = useState<ListColumn[]>([
    { key: 'Name', label: 'Name', width: 150, required: true },
    { key: 'Type', label: 'Media Type', width: 90 },
    { key: 'Rate', label: 'Frame Rate', width: 80, hidden: true },
    { key: 'Duration', label: 'Duration', width: 90, align: 'end' },
  ])
  const [sort, setSort] = useState<ListSort>({ key: 'Name', descending: false })
  const [scroll, setScroll] = useState(0)
  const layout = columnLayout(columns)
  const sorted = [...CLIPS].sort((a, b) => a[sort.key as keyof Clip].localeCompare(b[sort.key as keyof Clip]) * (sort.descending ? -1 : 1))
  return (
    <div className="demo-frame" style={{ width: 340, display: 'flex', flexDirection: 'column' }}>
      <ColumnHeader
        columns={columns}
        sort={sort}
        lead={8}
        scrollLeft={scroll}
        onSort={(key) => setSort((was) => ({ key, descending: was.key === key ? !was.descending : false }))}
        onResize={(key, width) => setColumns((now) => now.map((column) => (column.key === key ? { ...column, width } : column)))}
        onColumnShown={(key, shown) => setColumns((now) => now.map((column) => (column.key === key ? { ...column, hidden: !shown } : column)))}
        testId="project-header"
      />
      <ListBox
        label="Project"
        selection="multiple"
        rows={sorted.map((clip) => ({
          key: clip.id,
          text: clip.Name,
          // The row's cells take the header's widths.
          label: (
            <span style={{ display: 'grid', gridTemplateColumns: layout.template, width: layout.total }}>
              {layout.columns.map((column) => (
                <span key={column.key} style={{ overflow: 'hidden', textOverflow: 'ellipsis', textAlign: column.align === 'end' ? 'end' : 'start', paddingInline: 6 }}>
                  {clip[column.key as keyof Clip]}
                </span>
              ))}
            </span>
          ),
        }))}
        onScroll={(event) => setScroll(event.currentTarget.scrollLeft)}
        style={{ maxHeight: 160, padding: 0 }}
      />
    </div>
  )
}

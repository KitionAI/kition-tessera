import { useState } from 'react'
import { TableSizePicker } from '@kition/tessera/ui'

export default function Demo() {
  const [inserted, setInserted] = useState<string | null>(null)
  return (
    <div className="demo-stack">
      <TableSizePicker
        rows={8}
        columns={10}
        keys
        cellSize={18}
        cellMark="lit"
        labelTestId="table-size"
        label={(rows, columns) => (rows ? `${rows} × ${columns} Table` : 'Table')}
        onPick={(rows, columns) => setInserted(`${rows} × ${columns}`)}
        testId="table-grid"
      />
      <span>{inserted ? `Inserted ${inserted}` : 'Point at the grid'}</span>
    </div>
  )
}

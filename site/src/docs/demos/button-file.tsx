import { useState } from 'react'
import { FileUpIcon } from '@kition/tessera/icons/react'
import { FileButton } from '@kition/tessera/ui'

export default function Demo() {
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <div className="demo-row">
      <FileButton variant="secondary" accept=".csv,.tsv,.xlsx" onFiles={(files) => setChosen(files.map((file) => file.name))} inputTestId="import-input">
        <FileUpIcon size={16} />
        Import a table
      </FileButton>
      <FileButton iconOnly aria-label="Add images" accept="image/*" multiple onFiles={(files) => setChosen(files.map((file) => file.name))}>
        <FileUpIcon size={16} />
      </FileButton>
      <span>{chosen.length ? chosen.join(', ') : 'No file chosen'}</span>
    </div>
  )
}

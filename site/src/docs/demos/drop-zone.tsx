import { useRef, useState } from 'react'
import { Button, DropZone, FileButton, openFileChooser } from '@kition/tessera/ui'
import { UploadIcon } from '@kition/tessera/icons/react'

const ACCEPT = '.csv,.tsv,.xlsx'

export default function Demo() {
  const [files, setFiles] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  const take = (chosen: File[]) => setFiles(chosen.map((file) => file.name))
  return (
    <div className="demo-stack" style={{ maxWidth: 420 }}>
      <DropZone onFiles={take} accept={ACCEPT} style={{ padding: 20, textAlign: 'center' }} testId="import-zone">
        <p>Drop a CSV or an Excel file here, or</p>
        <FileButton variant="secondary" size="xs" accept={ACCEPT} onFiles={take} inputRef={input} dropFiles inputTestId="import-input">
          <UploadIcon size={14} /> Choose a file
        </FileButton>
      </DropZone>
      <div className="demo-row">
        <Button size="xs" onClick={() => void openFileChooser({ accept: ACCEPT, multiple: true }).then(take)}>Import… (from an action)</Button>
        <Button size="xs" variant="ghost" onClick={() => input.current?.click()}>Open the button’s picker</Button>
      </div>
      <span style={{ color: 'var(--kit-text-muted)' }}>{files.length ? files.join(', ') : 'No file yet'}</span>
    </div>
  )
}

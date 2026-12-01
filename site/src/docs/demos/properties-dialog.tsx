import { useState } from 'react'
import { Button, PropertiesDialog } from '@kition/tessera/ui'

// The facts and metadata come from `file.properties`; Save sends the changed metadata as its `set`.
export default function Demo() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<Record<string, string>>({ title: 'Annual report', author: 'Robin', keywords: 'finance, 2026' })
  return (
    <>
      <Button onClick={() => setOpen(true)}>Properties…</Button>
      {open ? (
        <PropertiesDialog
          facts={[
            { label: 'Size', value: '2.4 MB' },
            { label: 'Pages', value: '12' },
            { label: 'Words', value: '3,418' },
            { label: 'Modified', value: '1 December 2026, 09:40' },
          ]}
          fields={[
            { name: 'title', label: 'Title' },
            { name: 'author', label: 'Author' },
            { name: 'keywords', label: 'Keywords' },
            { name: 'description', label: 'Description', kind: 'multiline' },
          ]}
          value={value}
          onChange={setValue}
          onSave={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

# DropZone and file choosers

An area that takes files dropped from the desktop, and a file picker opened from code.

Category: General · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/drop-zone/)

```ts
import { DropZone, FileButton } from '@kition/tessera/ui'
```

## When to use

- An import dialog’s drop target, with a FileButton inside for those who would rather choose.
- An Import action, a menu row or a shortcut that opens the file picker (`openFileChooser`).

## When not to

- A button that opens the picker: use FileButton (`dropFiles` also takes files dropped on it).
- Files the host reads through its own picker: use the host’s.

## Example: Drop, choose, or import from an action

DropZone is marked while files are over it (`data-drop-over`) and gives `onFiles` the files of the types `accept` names (`fileAccepted` checks one). `openFileChooser({ accept, multiple })` opens the picker from code and resolves with the files chosen (none when it was closed, where the browser says so); call it from a click or a key. FileButton’s `inputRef` reaches its hidden input, and `dropFiles` takes dropped files too.

```tsx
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
```

## DropZone props

An area files are dropped on from the desktop (`kui-drop-zone`): marked while files are over it
(`data-drop-over`), handing over the files of the types it takes. Put a `FileButton` inside it
for those who would rather choose.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  |  |
| `onFiles` (required) | `(files: File[]) => void` |  | The files dropped on it (of the types `accept` names). |
| `accept` | `string` |  | The file types it takes, as a file input's `accept`; files of other types are left out. |
| `disabled` | `boolean` |  | Takes nothing (`data-disabled`). |
| `testId` | `string` |  |  |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## FileButton props

A `Button` that opens the platform's file picker (a hidden `input type="file"` beside it) and
hands over the files chosen; the same file can be chosen again. Its `onClick` runs first, and
`preventDefault()` in it keeps the picker closed.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Without `size` a button keeps the editor chrome's 30px. |
| `variant` | `ButtonVariant`: `'link'`, `'danger'`, `'primary'`, `'secondary'`, `'subtle'`, `'ghost'`, `'danger-outline'` |  |  |
| `iconOnly` | `boolean` |  | A square button holding only an icon; give it an `aria-label`. |
| `loading` | `boolean` |  | Shows a spinner before the label and marks the button busy, while its action runs. |
| `pressed` | `boolean` |  | Makes it a toggle (`aria-pressed`): while true it draws pressed, in the primary tint, as IconButton and ribbon buttons do. An `aria-pressed` given directly draws the same. |
| `onFiles` (required) | `(files: File[]) => void` |  | The files chosen; not called when the picker is closed without a choice. |
| `accept` | `string` |  | The file types offered (`.csv,.xlsx`, `image/*`), as a file input's `accept`. |
| `multiple` | `boolean` |  | Several files may be chosen at once. |
| `inputTestId` | `string` |  | The hidden file input's test id: a test gives it files (Playwright's `setInputFiles`). |
| `inputRef` | `Ref<HTMLInputElement>` |  | The hidden file input: `inputRef.current?.click()` opens the picker from code (an action, a shortcut). |
| `dropFiles` | `boolean` |  | Files dragged onto the button are taken too (`data-drop-over` while they are over it): the same `onFiles`, only the types `accept` names (by extension or MIME type). |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [Button](button.md): Starts an action. One primary button per view; the rest secondary or ghost.
- [Spinner](spinner.md): A spinning circle for work in progress.
- [IconButton](icon-button.md): An icon-only button with an accessible label; `pressed` makes it a toggle, `size` sets its square box on the control scale.
- [Badge](badge.md): A small count or status beside a label.
- [Card](card.md): A product card: 12px radius, a hairline, a light shadow.
- [Disclosure](disclosure.md): A section that opens and closes under its title.

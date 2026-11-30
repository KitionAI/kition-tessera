# Button

Starts an action. One primary button per view; the rest secondary or ghost.

Category: General · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/button/)

```ts
import { Button, ButtonLink, FileButton } from '@kition/tessera/ui'
```

## When to use

- The main action of a dialog or panel (primary).
- Other actions beside it (secondary, ghost).
- Destructive actions after a choice (danger).

## When not to

- Navigation to another page: use a link.
- Toolbar commands: use IconButton or a ribbon button.

## Example: Variants

Secondary is outlined; subtle is a quiet filled button; a disabled filled button turns muted, not faint.

```tsx
import { Button } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <Button variant="primary" size="md">Save</Button>
      <Button variant="secondary" size="md">Cancel</Button>
      <Button variant="subtle" size="md">Duplicate</Button>
      <Button variant="ghost" size="md">More</Button>
      <Button variant="danger" size="md">Delete</Button>
      <Button variant="danger-outline" size="md">Disable</Button>
      <Button variant="primary" size="md" disabled>Disabled</Button>
    </div>
  )
}
```

## Example: Sizes

The control scale (Control sizes): lg, md, sm in medium weight; xs, 2xs, 3xs in the editor’s regular weight. Without a size the button keeps the 30px of editor chrome.

```tsx
import { Button } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-stack" style={{ maxWidth: 'none' }}>
      <div className="demo-row">
        <Button variant="primary" size="lg">Large (40)</Button>
        <Button variant="primary" size="md">Medium (36)</Button>
        <Button variant="primary" size="sm">Small (32)</Button>
        <Button>Editor chrome (30)</Button>
      </div>
      <div className="demo-row">
        <Button size="xs">Dense panel (28)</Button>
        <Button size="2xs">Ribbon row (24)</Button>
        <Button size="3xs">In a node (18)</Button>
      </div>
    </div>
  )
}
```

## Example: Toggles

With `pressed` (or `aria-pressed`) a button is a toggle and draws pressed in the primary tint while on.

```tsx
import { useState } from 'react'
import { Button } from '@kition/tessera/ui'
import { PipetteIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [picking, setPicking] = useState(true)
  const [wrap, setWrap] = useState(false)
  return (
    <div className="demo-row">
      <Button size="xs" pressed={picking} onClick={() => setPicking(!picking)}>
        <PipetteIcon />
        Pick
      </Button>
      <Button variant="ghost" size="2xs" pressed={wrap} onClick={() => setWrap(!wrap)}>
        Wrap Text
      </Button>
    </div>
  )
}
```

## Example: Loading, icons, icon only

Icons inside a button draw at 16px; an icon-only button is square and needs an aria-label.

```tsx
import { useState } from 'react'
import { Button } from '@kition/tessera/ui'
import { PlusIcon, SettingsIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [saving, setSaving] = useState(false)
  return (
    <div className="demo-row">
      <Button
        variant="primary"
        size="md"
        loading={saving}
        onClick={() => {
          setSaving(true)
          setTimeout(() => setSaving(false), 1500)
        }}
      >
        {saving ? 'Saving…' : 'Save'}
      </Button>
      <Button variant="secondary" size="md">
        <PlusIcon /> New record
      </Button>
      <Button variant="ghost" size="md" iconOnly aria-label="Settings">
        <SettingsIcon />
      </Button>
      <Button variant="secondary" size="sm" iconOnly aria-label="Add">
        <PlusIcon />
      </Button>
    </div>
  )
}
```

## Example: Links drawn as buttons

```tsx
import { ButtonLink } from '@kition/tessera/ui'
import { ArrowLeftIcon, MailIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-row">
      <ButtonLink variant="primary" size="md" href="#sign-in">
        Sign in again
      </ButtonLink>
      <ButtonLink size="md" href="#home">
        <ArrowLeftIcon size={16} />
        Back to the console
      </ButtonLink>
      <ButtonLink variant="ghost" size="md" href="mailto:hello@example.com">
        <MailIcon size={16} />
        Contact support
      </ButtonLink>
    </div>
  )
}
```

## Example: A button drawn as a link

`variant="link"`: primary text with no box, underlined on hover, for an action in a line of text or a panel (Show missing fonts). For navigation to another page, use ButtonLink.

```tsx
import { Button } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <span>Fonts missing from this file are replaced.</span>
      <Button variant="link" size="xs" onClick={() => undefined}>
        Show missing fonts
      </Button>
      <Button variant="link" size="xs" disabled>
        Reset to defaults
      </Button>
    </div>
  )
}
```

## Example: A button that opens the file picker

FileButton is a Button that opens a hidden file input (`accept`, `multiple`) and gives `onFiles` the files chosen; the same file can be chosen again, and `inputTestId` lets a test give it files. A kit that reads files through its host’s picker uses the host’s instead.

```tsx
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
```

## Button props

A button. Its `className` adds to Tessera's, so a host can adjust one button's layout.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant`: `'link'`, `'danger'`, `'primary'`, `'secondary'`, `'subtle'`, `'ghost'`, `'danger-outline'` |  |  |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  | Without `size` a button keeps the editor chrome's 30px. |
| `iconOnly` | `boolean` |  | A square button holding only an icon; give it an `aria-label`. |
| `loading` | `boolean` |  | Shows a spinner before the label and marks the button busy, while its action runs. |
| `pressed` | `boolean` |  | Makes it a toggle (`aria-pressed`): while true it draws pressed, in the primary tint, as IconButton and ribbon buttons do. An `aria-pressed` given directly draws the same. |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## ButtonLink props

A link that looks like a button: for navigation (another page, a sign-in URL, a mail link) drawn as an action.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant`: `'link'`, `'danger'`, `'primary'`, `'secondary'`, `'subtle'`, `'ghost'`, `'danger-outline'` |  |  |
| `size` | `ControlSize`: `'3xs'`, `'2xs'`, `'xs'`, `'sm'`, `'md'`, `'lg'` |  |  |
| `render` | `(props: AnchorHTMLAttributes<HTMLAnchorElement> & { className: string; children?: ReactNode }) => ReactNode` |  | Draws the link another way: a router passes its own (`(props) => <Link to="/" {...props} />`). |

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

- [DropZone and file choosers](drop-zone.md): An area that takes files dropped from the desktop, and a file picker opened from code.
- [Spinner](spinner.md): A spinning circle for work in progress.
- [IconButton](icon-button.md): An icon-only button with an accessible label; `pressed` makes it a toggle, `size` sets its square box on the control scale.
- [Badge](badge.md): A small count or status beside a label.
- [Card](card.md): A product card: 12px radius, a hairline, a light shadow.
- [Disclosure](disclosure.md): A section that opens and closes under its title.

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

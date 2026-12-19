import { useState } from 'react'
import { Button, NoticeCard } from '@kition/tessera/ui'
import { SparklesIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const update = () => {
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      setShown(false)
    }, 1500)
  }
  return (
    <div className="demo-row">
      <Button onClick={() => setShown(true)} disabled={shown}>
        Show the notice
      </Button>
      {shown ? (
        <NoticeCard
          title="A new version is ready"
          icon={SparklesIcon}
          primary={{ label: 'Restart to update', onClick: update, busy }}
          secondary={{ label: 'Later', onClick: () => setShown(false) }}
          onClose={() => setShown(false)}
          offset={{ x: 16, y: 40 }}
        >
          It brings comments to every kit. Your open documents come back as they are.
        </NoticeCard>
      ) : null}
    </div>
  )
}

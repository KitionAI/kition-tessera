import { useEffect } from 'react'
import { Button, toast } from '@kition/tessera/ui'

export default function Demo() {
  // A kit sets this once for the Toaster its editor frame mounts; here it is put back on leaving.
  useEffect(() => {
    const before = toast.configuration()
    return () => toast.configure({ placement: undefined, offset: undefined, single: undefined, testId: undefined, ...before })
  }, [])
  return (
    <div className="demo-row">
      <Button onClick={() => toast.configure({ placement: 'bottom', offset: 36, single: true, testId: 'design-toasts' })}>At the bottom, one at a time</Button>
      <Button onClick={() => toast.configure({ placement: 'top', offset: 12, single: false })}>Back to the top</Button>
      <Button variant="primary" onClick={() => toast.success(`Exported at ${new Date().toLocaleTimeString()}`)}>
        Show a notice
      </Button>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { LevelMeter, type LevelMeterHandle } from '@kition/tessera/ui'

export default function Demo() {
  const meter = useRef<LevelMeterHandle>(null)
  useEffect(() => {
    // Live levels draw through the handle, never a React render; each channel's data-db follows.
    const timer = setInterval(() => meter.current?.draw([0.2 + Math.random() * 0.5, 0.2 + Math.random() * 0.5]), 80)
    return () => clearInterval(timer)
  }, [])
  return (
    <div style={{ width: 14, height: 140 }}>
      <LevelMeter ref={meter} peaks={[0, 0]} bare channels={[{ name: 'L', testId: 'mix-meter-L' }, { name: 'R', testId: 'mix-meter-R' }]} />
    </div>
  )
}

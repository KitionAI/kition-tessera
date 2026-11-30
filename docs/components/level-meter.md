# LevelMeter

Audio levels with peak hold, drawn on a canvas.

Category: Media and time · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/level-meter/)

```ts
import { LevelMeter } from '@kition/tessera/ui'
```

## Example: Stereo

```tsx
import { useEffect, useState } from 'react'
import { LevelMeter } from '@kition/tessera/ui'

export default function Demo() {
  const [peaks, setPeaks] = useState([-12, -9])
  useEffect(() => {
    const timer = setInterval(() => setPeaks([-6 - Math.random() * 30, -4 - Math.random() * 30]), 100)
    return () => clearInterval(timer)
  }, [])
  return (
    <div style={{ height: 180 }}>
      <LevelMeter peaks={peaks} labels={['L', 'R']} />
    </div>
  )
}
```

## Example: Bare bars, a level per channel

`bare` draws only the bars, filling the box (a mixer strip’s meter). `channels` puts an element over each bar with `data-db` (dB to one decimal) and an accessible name, both kept current by the handle’s `draw` without a React render.

```tsx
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
```

## LevelMeter props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `peaks` (required) | `readonly number[]` |  | Current peak per channel, linear 0..1+ (above 1 clips). |
| `floor` | `number` | `-60` | dB at the bottom of the scale (-60 by default). |
| `holds` | `readonly number[]` |  | Peak hold per channel, linear. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` |  |
| `labels` | `readonly string[]` |  | Channel captions under the bars ("L" "R", or "S" "S" over a row of solo buttons). |
| `ref` | `Ref<LevelMeterHandle>` |  | Draws live levels without a React render. |
| `testId` | `string` |  |  |
| `bare` | `boolean` | `false` | The bars alone, filling the box: no dB scale, no "dB", no captions (a strip's small meter). `labels` are then not drawn. |
| `channels` | `readonly LevelMeterChannel[]` |  | An element per channel over its bar (`kui-meter-channel`), for tests and assistive technology: `data-db`, the channel's level in dB to one decimal (the floor for silence), and an `aria-label` ("L: -12.0 dB"), both kept up to date by every draw without a React render. |

## See also

- [Timecode and transport](timecode-transport.md): A timecode field you can type or scrub, and the transport buttons of a player.
- [KeyframeLane](keyframe-lane.md): Keyframes on a time lane: select, drag, and their interpolation shapes.

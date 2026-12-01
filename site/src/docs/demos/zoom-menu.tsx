import { useState } from 'react'
import { StatusBar, StatusSpacer, ZoomControl } from '@kition/tessera/ui'

// The zoom of every kit's status bar: zoom out, the slider, zoom in, and the percentage, a field with a menu.
export default function Demo() {
  const [zoom, setZoom] = useState(1)
  return (
    <StatusBar>
      <span>Page 1 of 12</span>
      <StatusSpacer />
      <ZoomControl
        zoom={zoom}
        onZoom={setZoom}
        onFit={() => setZoom(0.8)}
        onFitWidth={() => setZoom(1.1)}
        labels={{ out: 'Zoom Out', in: 'Zoom In', fit: 'Fit' }}
        parts={['out', 'slider', 'in', 'value']}
        menu
      />
    </StatusBar>
  )
}

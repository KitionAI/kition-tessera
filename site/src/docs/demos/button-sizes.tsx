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

import { IconButton } from '@kition/tessera/ui'
import { ChevronDownIcon, LayersIcon } from '@kition/tessera/icons/react'

export default function Demo() {
  return (
    <div className="demo-row">
      <IconButton icon={LayersIcon} label="Layers (md, 36)" size="md" />
      <IconButton icon={LayersIcon} label="Layers (sm, 32)" size="sm" />
      <IconButton icon={LayersIcon} label="Layers (default and xs, 28)" />
      <IconButton icon={LayersIcon} label="Layers (2xs, 24)" size="2xs" />
      <IconButton icon={ChevronDownIcon} label="Sheet menu (3xs, 18)" size="3xs" />
      <IconButton icon={ChevronDownIcon} label="Sheet menu (3xs, a 10px icon)" size="3xs" iconSize={10} />
    </div>
  )
}

# DockArea

A column of collapsible, resizable panel groups, remembered per kit.

Category: Workspace · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/dock-area/)

```ts
import { DockArea } from '@kition/tessera/ui'
```

## Example: Right dock

```tsx
import { useState } from 'react'
import { DockArea } from '@kition/tessera/ui'

export default function Demo() {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set(['color', 'layers']))
  return (
    <div style={{ height: 320, display: 'flex', justifyContent: 'flex-end' }}>
      <DockArea
        kit="tessera-docs"
        width={260}
        shown={shown}
        onShownChange={setShown}
        groups={[
          { id: 'color', defaultHeight: 140, tabs: [{ id: 'color', label: 'Color', render: () => <div className="demo-pane">Color</div> }, { id: 'swatches', label: 'Swatches', render: () => <div className="demo-pane">Swatches</div> }] },
          { id: 'layers', defaultHeight: 160, tabs: [{ id: 'layers', label: 'Layers', render: () => <div className="demo-pane">Layers</div> }] },
        ]}
      />
    </div>
  )
}
```

## Example: Columns

Each group stands in its `column`; the handle between two columns resizes the column before it (drag, or Left and Right), remembered per kit.

```tsx
import { DockArea, type DockGroup } from '@kition/tessera/ui'

const GROUPS: DockGroup[] = [
  { id: 'pages', defaultHeight: 200, tabs: [{ id: 'pages', label: 'Pages', render: () => <p>Pages</p> }] },
  { id: 'layers', defaultHeight: 200, tabs: [{ id: 'layers', label: 'Layers', render: () => <p>Layers</p> }] },
  { id: 'swatches', defaultHeight: 160, column: 1, tabs: [{ id: 'swatches', label: 'Swatches', render: () => <p>Swatches</p> }, { id: 'stroke', label: 'Stroke', render: () => <p>Stroke</p> }] },
  { id: 'effects', defaultHeight: 160, column: 1, tabs: [{ id: 'effects', label: 'Effects', render: () => <p>Effects</p> }] },
]

export default function Demo() {
  return (
    <div className="demo-frame" style={{ height: 360 }}>
      <DockArea kit="docs.dock-columns" groups={GROUPS} shown={new Set(GROUPS.map((group) => group.id))} columns={[{ width: 220 }, { width: 180, minWidth: 140 }]} />
    </div>
  )
}
```

## Example: Folded from the strip

`stripCollapses`: a click on a group’s open tab, or on the empty part of its strip, folds the group or opens it again.

```tsx
import { useState } from 'react'
import { DockArea } from '@kition/tessera/ui'

export default function Demo() {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set(['pages', 'layers']))
  return (
    <div style={{ height: 320, display: 'flex', justifyContent: 'flex-end' }}>
      <DockArea
        kit="tessera-docs-strip"
        testId="demo-strip-dock"
        width={260}
        stripCollapses
        shown={shown}
        onShownChange={setShown}
        groups={[
          { id: 'pages', defaultHeight: 140, tabs: [{ id: 'pages', label: 'Pages', render: () => <div className="demo-pane">Pages</div> }, { id: 'links', label: 'Links', render: () => <div className="demo-pane">Links</div> }] },
          { id: 'layers', defaultHeight: 160, tabs: [{ id: 'layers', label: 'Layers', render: () => <div className="demo-pane">Layers</div> }] },
        ]}
      />
    </div>
  )
}
```

## DockArea props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `kit` (required) | `string` |  | Remembers the layout per kit, in the kit's store (`kit:<kit>:dock`, see `kitStore`). |
| `groups` (required) | `readonly DockGroup[]` |  |  |
| `shown` (required) | `ReadonlySet<string>` |  | Groups the Window menu shows; others are not drawn. |
| `onShownChange` | `(shown: ReadonlySet<string>) => void` |  |  |
| `width` | `number` |  |  |
| `columns` | `readonly DockColumn[]` |  | Columns side by side (a layout editor's panel docks: a wide one of tabs beside a narrow one): each group goes in its `column`. Between two columns a handle (`${testId}-column-handle-${i}`, a vertical `separator`) resizes the column before it by dragging, or Left and Right (Shift: more); widths are remembered per kit (`kit:<kit>:dock-columns`). Each column is a `.kui-dock` (`${testId}-column-${i}`) laid out as a one-column dock. Without it, and with every group in column 0, the dock is one column, as before. |
| `handle` | `Ref<DockAreaHandle>` |  | Receives the dock's `DockAreaHandle`. |
| `testId` | `string` | `'dock'` |  |
| `stripCollapses` | `boolean` | `false` | A click on a group's open tab, or on the empty part of its strip, folds the group (or opens it again), as a page layout tool's panels do. Off by default: only the chevron folds it. |

## See also

- [WorkspaceLayout](workspace-layout.md): Split, tabbed, resizable panels in a tree, as video and photo editors lay out their workspaces.
- [FloatingPanels](floating-panels.md): Movable, resizable windows over the workspace, remembered per kit.

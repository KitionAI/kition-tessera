import { useState } from 'react'
import { Tabs, type TabItem } from '@kition/tessera/ui'

export default function Demo() {
  const [tabs, setTabs] = useState(['Sequence 01', 'Sequence 02', 'Interview', 'B-roll'])
  const [active, setActive] = useState('Sequence 01')
  const items: TabItem[] = tabs.map((name) => ({ key: name, label: name, testId: `seq-tab-${name}`, uiId: 'control:timeline.tab', closeUiId: 'control:timeline.tab.close', data: { sequence: name } }))
  return (
    <Tabs
      items={items}
      activeKey={active}
      onChange={setActive}
      onClose={(key) => {
        const at = tabs.indexOf(key)
        const rest = tabs.filter((name) => name !== key)
        setTabs(rest)
        if (key === active) setActive(rest[Math.min(at, rest.length - 1)] ?? '')
      }}
      closeButton="hover"
      onReorder={(key, index) => {
        const rest = tabs.filter((name) => name !== key)
        rest.splice(index, 0, key)
        setTabs(rest)
      }}
      extra={<span>{tabs.length} open</span>}
    />
  )
}

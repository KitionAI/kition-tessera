import { useState } from 'react'
import { Tabs, tabIdOf } from '@kition/tessera/ui'

const PAGES = { number: 'Number', alignment: 'Alignment', font: 'Font', border: 'Border' } as const
type Page = keyof typeof PAGES

export default function Demo() {
  const [page, setPage] = useState<Page>('number')
  return (
    <div>
      <Tabs panelId="format-page" activeKey={page} onChange={(key) => setPage(key as Page)} items={Object.entries(PAGES).map(([key, label]) => ({ key, label, testId: `fc-tab-${key}` }))} />
      <div id="format-page" role="tabpanel" aria-labelledby={tabIdOf('format-page', page)} data-testid={`fc-page-${page}`} style={{ padding: '12px 0' }}>
        The {PAGES[page]} page, drawn by the dialog itself.
      </div>
    </div>
  )
}

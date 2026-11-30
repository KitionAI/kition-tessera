# Tag

A short status or category label on a soft tint of its tone.

Category: Data display · Package: `@kition/tessera` (`@kition/tessera/ui`) · [Live examples](https://tessera.kition.ai/docs/tag/)

```ts
import { Tag } from '@kition/tessera/ui'
```

## When to use

- A record’s status in a table or header.

## When not to

- A count beside a label: use Badge.

## Example: Tones

```tsx
import { Tag } from '@kition/tessera/ui'

export default function Demo() {
  return (
    <div className="demo-row">
      <Tag>Draft</Tag>
      <Tag tone="info">Processing</Tag>
      <Tag tone="success">Paid</Tag>
      <Tag tone="warning">Pending</Tag>
      <Tag tone="danger">Failed</Tag>
    </div>
  )
}
```

## Tag props

A short status or category label on a soft tint of its tone.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `Tone`: `'neutral'`, `'info'`, `'success'`, `'warning'`, `'danger'` | `'neutral'` |  |

Also takes the attributes of its HTML element (`className`, `aria-*`, events).

## See also

- [Table](table.md): Records in rows and columns: columns say what each shows, dataSource holds the records; pages, pinned columns, loading and empty states.
- [ListBox and TreeView](list-box.md): A list of rows of which one or several are selected: flat (ListBox) or in a hierarchy whose rows open and close (TreeView), with icons, row actions, group headings, editors in rows, rename in place, drops, and only the rows in view drawn.
- [SuggestionList](suggestion-list.md): The rows a field or a document offers while the keyboard stays there: the list never takes the focus, the kit forwards its keys, and the list moves its active row, activates it on Enter or a click, and reports it.
- [ColumnHeader](column-header.md): The header of a list whose rows the kit draws in columns: a click sorts by a column, its edge resizes it, a right-click shows and hides columns.
- [Alert](alert.md): A message in the page, in its tone, with an optional action or close.
- [Descriptions](descriptions.md): Labelled values of one record, in columns; with Breadcrumb, Avatar, and Divider for a detail page.
- [Empty and Result](empty-result.md): Nothing to show yet, and the outcome of a whole page or flow, each with what to do next.
- [Skeleton](skeleton.md): A placeholder in the shape of content that is loading.
- [Charts](line-chart.md): LineChart and BarChart draw one or more series over ordered categories; PieChart draws parts of a whole, as a pie or a donut. A legend, a readout under the pointer, the chart palette tokens or a colour of yours; height="fill" takes the height of its box.

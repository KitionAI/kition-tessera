/** @jsxRuntime automatic */
/**
 * File ▸ Properties… in every kit (KitCommon 1.0, CM-S10): the facts of the file (size, pages,
 * counts) as read-only rows, and the metadata a person may change (title, author, keywords) as
 * fields, from `file.properties`. Cancel, then Save; with no metadata to change, one Close button.
 * It knows no host and no engine: the kit gives the facts and the values, and saves them with
 * `file.properties { set }`.
 */
import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useRef } from 'react'
import { useStrings } from './context'
import { Textarea, TextInput } from './forms'
import { composing, entersOk } from './PreviewDialog'
import { Button, Dialog } from './ui'

/** A fact of the file: a label and its value, read only. */
export type PropertiesFact = { label: string; value: ReactNode }

/** A metadata field a person may change: the key of `value` it reads and writes (the parameter's name in `set`). */
export type PropertiesField = {
  name: string
  label: string
  /** `multiline` for a description or comments; a one-line field by default. */
  kind?: 'text' | 'multiline'
  placeholder?: string
  readOnly?: boolean
}

export type PropertiesDialogLabels = { title: string; facts: string; metadata: string; cancel: string; save: string; close: string }

export type PropertiesDialogProps = {
  facts: readonly PropertiesFact[]
  /** The metadata fields; none: the dialog only shows the facts, with one Close button. */
  fields?: readonly PropertiesField[]
  value?: Readonly<Record<string, string>>
  /** The new values, whole. */
  onChange?: (value: Record<string, string>) => void
  /** Save, or Enter in a one-line field. */
  onSave?: () => void
  /** Cancel, Close, Escape, a press outside. */
  onClose: () => void
  /** Save is disabled (nothing changed, a value that does not fit). */
  saveDisabled?: boolean
  /** Why saving failed: shown in the dialog, which keeps the values. */
  error?: string
  labels?: Partial<PropertiesDialogLabels>
  uiId?: string
  /** The dialog's test id; its parts take `${testId}-fact-${index}`, `-field-${name}`, `-cancel`, `-save`, `-close`, `-error`. */
  testId?: string
}

/** The file's properties (CM-S10): facts, then the metadata a person may change; Cancel then Save. */
export function PropertiesDialog({ facts, fields = [], value = {}, onChange, onSave, onClose, saveDisabled = false, error, labels: given, uiId, testId = 'properties-dialog' }: PropertiesDialogProps) {
  const t = useStrings()
  const labels: PropertiesDialogLabels = { title: t('propertiesTitle'), facts: t('propertiesFacts'), metadata: t('propertiesMetadata'), cancel: t('cancel'), save: t('propertiesSave'), close: t('close'), ...given }
  const part = (name: string) => `${testId}-${name}`
  const editable = fields.length > 0 && onSave !== undefined
  const body = useRef<HTMLDivElement>(null)
  const save = () => {
    if (editable && !saveDisabled) onSave?.()
  }
  const onKeyDownCapture = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Enter' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || composing(event.nativeEvent)) return
    if (entersOk(event.target, body.current?.closest('[role="dialog"]'))) {
      event.preventDefault()
      save()
    }
  }
  return (
    <Dialog
      title={labels.title}
      onClose={onClose}
      takeFocus
      uiId={uiId}
      testId={testId}
      className="kui-properties-dialog"
      width={460}
      actions={
        editable ? (
          <>
            <Button onClick={onClose} data-testid={part('cancel')}>
              {labels.cancel}
            </Button>
            <Button variant="primary" disabled={saveDisabled} onClick={save} data-testid={part('save')}>
              {labels.save}
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={onClose} data-testid={part('close')}>
            {labels.close}
          </Button>
        )
      }
    >
      <div ref={body} className="kui-properties" onKeyDownCapture={onKeyDownCapture}>
        {facts.length ? (
          <dl className="kui-properties-facts" aria-label={labels.facts}>
            {facts.map((fact, index) => (
              <div key={`${fact.label}-${index}`} className="kui-properties-row" data-testid={part(`fact-${index}`)}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {fields.length ? (
          <div className="kui-properties-fields" role="group" aria-label={labels.metadata}>
            {fields.map((field) => {
              const shown = value[field.name] ?? ''
              const set = (next: string) => onChange?.({ ...value, [field.name]: next })
              const readOnly = field.readOnly || !editable
              return (
                <label key={field.name} className="kui-properties-row">
                  <span className="kui-properties-label">{field.label}</span>
                  {field.kind === 'multiline' ? (
                    <Textarea value={shown} placeholder={field.placeholder} readOnly={readOnly} rows={3} onChange={(event) => set(event.target.value)} data-testid={part(`field-${field.name}`)} />
                  ) : (
                    <TextInput value={shown} placeholder={field.placeholder} readOnly={readOnly} onChange={(event) => set(event.target.value)} data-testid={part(`field-${field.name}`)} />
                  )}
                </label>
              )
            })}
          </div>
        ) : null}
      </div>
      {error ? (
        <div className="kui-dialog-notice" role="alert" data-testid={part('error')}>
          {error}
        </div>
      ) : null}
    </Dialog>
  )
}

/** @jsxRuntime automatic */
/**
 * The one export dialog of every kit (KitCommon 1.0, CM-F7 to CM-F14): a form over the kit's
 * `file.export` command. It knows no host and no engine: the kit (or `@kition/sdk/editor`) gives
 * it the formats, the scopes, a description of the chosen format's options, the values, and what
 * an export is doing now, and it calls back. Every option it shows is one key of `value`, named as
 * the command's parameter.
 *
 * Rows from the top: format, scope, the format's options, destination; a preview on the left
 * when the kit gives one; Cancel then Export at the bottom right. While an export runs it shows its
 * progress, and Stop when the export can be stopped; a failure shows inside it and keeps the values.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { useStrings } from './context'
import { Checkbox, Segmented } from './BarControls'
import { Select, TextInput } from './forms'
import { NumberField } from './NumberField'
import { composing, entersOk } from './PreviewDialog'
import { Slider } from './Slider'
import { Button, Dialog } from './ui'

/** A format the kit writes: one entry of the manifest's `exports`. */
export type ExportFormat = {
  /** The value of the `format` parameter (the extension the manifest lists: `pdf`, `png`). */
  id: string
  /** What the person reads (`PDF`, `PNG image`). */
  label: string
  /** The file name's extension, without the dot. */
  extension: string
}

/** What to export, named with the kit's own nouns (the whole file, the current page, the selection, a range). */
export type ExportScope = {
  id: string
  label: string
  /** A range the person types (`1-3,5`), kept in `value.pages`: a field shows under the scope while it is chosen. */
  range?: boolean
  disabled?: boolean
}

type ExportFieldBase = {
  /** The parameter's name: the key of `value` it reads and writes. */
  name: string
  label: string
  /** The formats it applies to (CM-F3); absent: every format. It is not shown for another format. */
  formats?: readonly string[]
  /** Shown while `value` has no entry for it. */
  default?: unknown
}

/** One option of the chosen format, drawn as the control of its kind. */
export type ExportField = ExportFieldBase &
  (
    /**
     * A number. With `clearable`, the field may be emptied: the key leaves `value` ("use the
     * default"), and the field shows `default` greyed as its placeholder.
     */
    | { kind: 'number'; min?: number; max?: number; step?: number; unit?: string; clearable?: boolean }
    /**
     * Width × height in pixels, two parameters (`widthName`, `heightName`: `width` and `height` by
     * default) with a link between them that keeps their ratio (on at first unless `linked` is
     * false). `default` may be `{ width, height }`. A preset sets both dimensions together.
     */
    | { kind: 'size'; widthName?: string; heightName?: string; min?: number; max?: number; linked?: boolean; presets?: readonly { id: string; label: string; width: number; height: number }[] }
    /**
     * A number on a slider with its field (`quality`): from `min` to `max` (0 and 100 by default)
     * in steps of `step` (1) from `min`. A value off those steps or outside them is not exported.
     */
    | { kind: 'slider'; min?: number; max?: number; step?: number }
    /**
     * A check box. With `optional`, the parameter may be left unset: while `value` has no entry
     * the box is mixed with `unsetLabel` beside it ("Document default") and the key is absent
     * from `value`; a click goes unset → on → off → unset.
     */
    | { kind: 'boolean'; optional?: boolean; unsetLabel?: string }
    /** Free text (a paper name), with `options` offered as suggestions. */
    | { kind: 'text'; placeholder?: string; options?: readonly string[] }
    | { kind: 'choice'; options: readonly { value: string; label: string }[] }
    /** A colour (`#rrggbb`), or `"transparent"` when `transparent` is not false (`background`). */
    | { kind: 'color'; transparent?: boolean }
    /**
     * A raster scale (`scale`): `1×`, `2×`, `3×` (or `presets`) and a custom value (CM-F14). With
     * `ppi` (the document's resolution at `1×`), a Resolution field in ppi shows the same value.
     */
    | { kind: 'scale'; presets?: readonly number[]; ppi?: number; min?: number; max?: number }
  )

/** The dialog's values: `format` and the command's other parameters, by name. */
export type ExportValue = { format: string; pages?: string; fileName?: string; [parameter: string]: unknown }

/** A picture of the result, beside the rows. */
export type ExportPreview = {
  /** The picture: a node, or a function that draws it. */
  content: ReactNode | (() => ReactNode)
  /** The result's size in pixels. */
  width?: number
  height?: number
  /** The result's size in bytes. */
  bytes?: number
  /** The picture is being made for the current values. */
  pending?: boolean
  /** Why there is no picture. */
  error?: string
}

/**
 * What the export is doing: nothing, running (with how far it is and a phrase for the step),
 * stopped by the person (a notice, values kept), or failed with a reason.
 */
export type ExportState = { status: 'idle' } | { status: 'running'; progress?: number | null; phrase?: string } | { status: 'stopped' } | { status: 'error'; reason: string }

export type ExportDialogLabels = {
  title: string
  format: string
  scope: string
  pages: string
  pagesPlaceholder: string
  destination: string
  fileName: string
  invalidFileName: string
  choose: string
  cancel: string
  export: string
  stop: string
  transparent: string
  custom: string
  resolution: string
  /** `{reason}` is the reason. */
  failed: string
  /** The notice after Stop. */
  stopped: string
  exporting: string
  previewPending: string
  /** Beside an optional check box left unset. */
  unset: string
  width: string
  height: string
  /** The link between a size's width and height. */
  link: string
}

export type ExportDialogProps = {
  /** The formats, in the manifest's order. Up to 6 show as a segmented choice, more as a drop-down. */
  formats: readonly ExportFormat[]
  /** The scopes the kit has; none (or one) draws no scope row. */
  scopes?: readonly ExportScope[]
  /** The chosen scope's id, when the kit holds it; absent, the dialog holds it, starting at `defaultScope`. */
  scope?: string
  /** The scope at first while the dialog holds it (the selection, when there is one). */
  defaultScope?: string
  onScopeChange?: (scope: string) => void
  /**
   * The options; a field whose `formats` does not name `value.format` is not shown. A function
   * gives the fields for the values and scope now. A size field accepts `presets` of
   * `{ id, label, width, height }`. Editing either dimension selects Custom. A slider takes `min`,
   * `max` and `step` (0, 100 and 1 by default); its field keeps a typed value within them.
   */
  fields?: readonly ExportField[] | ((value: ExportValue, scope: string | undefined) => readonly ExportField[])
  /** Defaults by format and parameter. Switching formats keeps valid values, then tries these defaults. */
  formatDefaults?: Readonly<Record<string, Readonly<Record<string, unknown>>>>
  value: ExportValue
  /** The edited values. Switching formats removes unsupported fields and clears choices without a valid default. */
  onChange: (value: ExportValue) => void
  preview?: ExportPreview
  /** Destination folder and optional Choose… action. `suggestedName` enables editing the stem and may include a listed extension. `onFileNameChange` receives the valid stem, using the suggestion when empty. An illegal character blocks Export until corrected. */
  destination?: { label: string; onChoose?: () => void; suggestedName?: string; onFileNameChange?: (stem: string) => void }
  state?: ExportState
  /**
   * The kit's own buttons, at the bottom before Cancel (Add to Queue), given what the dialog
   * holds now: the format, the scope and every value.
   */
  extraActions?: (current: { format: string; scope: string | undefined; fields: ExportValue }) => ReactNode
  /** Export or Enter submits the selected format's fields. With an editable name, `value.fileName` includes the format's extension. */
  onExport: (value: ExportValue) => void
  /**
   * Stops a running export (Stop, and the first Escape while it runs; a second Escape closes the
   * dialog); absent: the export cannot be stopped and no Stop shows. The kit then sets `state` to
   * `stopped`, which says so until the next export.
   */
  onStop?: () => void
  /** Cancel, Escape, a press outside. Not while an export runs. */
  onClose: () => void
  /** Export is disabled (a value that does not read). */
  exportDisabled?: boolean
  labels?: Partial<ExportDialogLabels>
  /** The dialog's Kit UI id. */
  uiId?: string
  /** The dialog's test id; its parts take `${testId}-format`, `-scope`, `-pages`, `-field-${name}`, `-destination`, `-choose`, `-preview`, `-progress`, `-stopped`, `-error`, `-cancel`, `-export`, `-stop`. */
  testId?: string
}

function useLabels(given: Partial<ExportDialogLabels> | undefined): ExportDialogLabels {
  const t = useStrings()
  return {
    title: t('exportDialogTitle'),
    format: t('exportDialogFormat'),
    scope: t('exportDialogScope'),
    pages: t('exportDialogPages'),
    pagesPlaceholder: t('exportDialogPagesPlaceholder'),
    destination: t('exportDialogDestination'),
    fileName: t('exportDialogFileName'),
    invalidFileName: t('exportDialogInvalidFileName'),
    choose: t('exportDialogChoose'),
    cancel: t('cancel'),
    export: t('exportDialogExport'),
    stop: t('exportDialogStop'),
    transparent: t('exportDialogTransparent'),
    custom: t('exportDialogCustom'),
    resolution: t('exportDialogResolution'),
    failed: t('exportDialogFailed'),
    stopped: t('exportDialogStopped'),
    exporting: t('exportDialogExporting'),
    previewPending: t('exportDialogPreviewPending'),
    unset: t('exportDialogUnset'),
    width: t('exportDialogWidth'),
    height: t('exportDialogHeight'),
    link: t('exportDialogLink'),
    ...given,
  }
}

/** A byte count for people: `512 B`, `3.4 KB`, `1.2 MB`. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

const DEFAULT_PRESETS = [1, 2, 3] as const
const MAX_SEGMENTED_FORMATS = 6
const MAX_SEGMENTED_SCOPES = 4

/** A slider's range and step. */
const sliderRange = (field: ExportField & { kind: 'slider' }) => ({ min: field.min ?? 0, max: field.max ?? 100, step: field.step && field.step > 0 ? field.step : 1 })

/** The value a field shows: `value`'s entry, else its default. */
const shownValue = (field: ExportField, value: ExportValue) => (value[field.name] !== undefined ? value[field.name] : field.default)

function accepts(field: ExportField, entry: unknown): boolean {
  const between = (min: number, max: number) => typeof entry === 'number' && Number.isFinite(entry) && entry >= min && entry <= max
  switch (field.kind) {
    case 'choice': return (typeof entry === 'string' || typeof entry === 'number') && field.options.some((option) => option.value === String(entry))
    case 'boolean': return typeof entry === 'boolean'
    case 'text': return typeof entry === 'string'
    case 'color': return typeof entry === 'string' && (/^#[\da-f]{6}$/i.test(entry) || (entry === 'transparent' && field.transparent !== false))
    case 'slider': {
      const { min, max, step } = sliderRange(field)
      const steps = ((entry as number) - min) / step
      return between(min, max) && Math.abs(steps - Math.round(steps)) < 1e-9
    }
    case 'scale': return between(field.min ?? 0.01, field.max ?? 32)
    case 'number': return between(field.min ?? -Infinity, field.max ?? Infinity)
    case 'size': return Number.isInteger(entry) && between(field.min ?? 1, field.max ?? 100000)
  }
}

/** Copy only parameters described by the offered controls. Size writes two independent keys. */
function offeredValues(value: ExportValue, fieldsFor: (next: ExportValue) => readonly ExportField[], range: boolean, defaults?: Readonly<Record<string, unknown>>): ExportValue {
  const result = { ...defaults, ...value }
  // A reset can change the kit's other fields. Each pass replaces an invalid entry with its
  // one possible default or removes a key. Removed keys stay absent.
  for (;;) {
    const offered = new Set(['format'])
    if (range && typeof result.pages === 'string') offered.add('pages')
    let reset = false
    for (const field of fieldsFor(result)) {
      const names = field.kind === 'size' ? [field.widthName ?? 'width', field.heightName ?? 'height'] : [field.name]
      for (const name of names) {
        offered.add(name)
        if (!Object.hasOwn(result, name) || accepts(field, result[name])) continue
        if (defaults && accepts(field, defaults[name])) result[name] = defaults[name]
        else delete result[name]
        reset = true
      }
    }
    if (reset) continue
    const hidden = Object.keys(result).filter((name) => !offered.has(name))
    if (!hidden.length) return result
    for (const name of hidden) delete result[name]
  }
}

const illegalFileName = /[<>:"/\\|?*\x00-\x1f\x7f]/

function validStem(text: string, suggestion: string) {
  const stem = text.trim() || suggestion
  return illegalFileName.test(text) || illegalFileName.test(stem) ? '' : stem
}

/** Remove a known output extension while preserving dots in the document's own name. */
function suggestedStem(name: string, formats: readonly ExportFormat[]) {
  const suffix = formats.map(({ extension }) => `.${extension}`).filter((ext) => name.toLowerCase().endsWith(ext.toLowerCase())).sort((a, b) => b.length - a.length)[0]
  return suffix && name.length > suffix.length ? name.slice(0, -suffix.length) : name
}

/** The export dialog of KitCommon 1.0 (CM-F7, CM-F8): format, scope, options, destination; Cancel, then Export. */
export function ExportDialog({ formats, scopes = [], scope: heldScope, defaultScope, onScopeChange: kitScopeChange, extraActions, fields = [], formatDefaults, value, onChange, preview, destination, state = { status: 'idle' }, onExport, onStop, onClose, exportDisabled = false, labels: given, uiId, testId = 'export-dialog' }: ExportDialogProps) {
  const labels = useLabels(given)
  const part = (name: string) => `${testId}-${name}`
  const running = state.status === 'running'
  const [ownScope, setOwnScope] = useState(defaultScope)
  const scope = heldScope ?? ownScope
  const onScopeChange = (next: string) => {
    if (heldScope === undefined) setOwnScope(next)
    kitScopeChange?.(next)
  }
  // Escape while an export runs: the first stops it, the next closes the dialog.
  const escapedWhileRunning = useRef(false)
  useEffect(() => {
    if (running) escapedWhileRunning.current = false
  }, [running])
  const onEscape = () => {
    if (!running) return onClose()
    if (!escapedWhileRunning.current) {
      escapedWhileRunning.current = true
      onStop?.()
      return
    }
    onClose()
  }
  const rows = useRef<HTMLDivElement>(null)
  // `undefined` leaves the parameter out of `value` (an optional field left unset).
  const set = (name: string, next: unknown) => {
    const changed: ExportValue = { ...value, [name]: next }
    if (next === undefined) delete changed[name]
    onChange(changed)
  }
  const fieldsFor = (next: ExportValue) => {
    const all = typeof fields === 'function' ? fields(next, scope) : fields
    return all.filter((field) => !field.formats || field.formats.includes(next.format))
  }
  const [clearedChoices, setClearedChoices] = useState<{ format: string; names: Set<string> }>()
  const changeFormat = (format: string) => {
    const defaults = formatDefaults?.[format]
    // Keep the person's range draft while a range can be selected.
    const next = offeredValues({ ...value, format }, fieldsFor, scopes.some((item) => item.range), defaults)
    const removed = Object.keys({ ...defaults, ...value }).filter((name) => !Object.hasOwn(next, name))
    setClearedChoices({ format, names: new Set(removed) })
    onChange(next)
  }
  const shownFields = fieldsFor(value)
  const chosenScope = scopes.find((each) => each.id === scope)
  const submitted = offeredValues(value, () => shownFields, !!chosenScope?.range)
  const exportButton = useRef<HTMLButtonElement>(null)
  const nameId = useId()
  const editableName = destination?.suggestedName !== undefined
  const suggestion = suggestedStem(destination?.suggestedName ?? '', formats)
  const [nameDraft, setNameDraft] = useState<string>()
  const stem = validStem(nameDraft ?? suggestion, suggestion)
  const invalidName = editableName && !stem
  const extension = formats.find((format) => format.id === value.format)?.extension ?? value.format
  if (editableName && !invalidName) submitted.fileName = `${stem}.${extension}`
  const editName = (text: string) => {
    setNameDraft(text)
    const next = validStem(text, suggestion)
    if (next) destination?.onFileNameChange?.(next)
  }
  const close = () => {
    if (!running) onClose()
  }
  const onKeyDownCapture = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Enter' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || composing(event.nativeEvent)) return
    if (!entersOk(event.target, rows.current?.closest('[role="dialog"]'))) return
    // The field's own Enter (a commit) runs first; Export reads the values once it has been drawn.
    setTimeout(() => exportButton.current?.click(), 0)
  }

  const formatRow =
    formats.length <= MAX_SEGMENTED_FORMATS ? (
      <Segmented label={labels.format} value={value.format} segments={formats.map((format) => ({ value: format.id, label: format.label }))} onChange={changeFormat} testId={part('format')} groupTestId={part('format')} />
    ) : (
      <Select aria-label={labels.format} value={value.format} onChange={(event) => changeFormat(event.target.value)} data-testid={part('format')}>
        {formats.map((format) => (
          <option key={format.id} value={format.id}>
            {format.label}
          </option>
        ))}
      </Select>
    )

  const scopeRow =
    scopes.length <= MAX_SEGMENTED_SCOPES ? (
      <Segmented label={labels.scope} value={scope ?? null} segments={scopes.map((each) => ({ value: each.id, label: each.label, disabled: each.disabled }))} onChange={(next) => onScopeChange?.(next)} testId={part('scope')} groupTestId={part('scope')} />
    ) : (
      <Select aria-label={labels.scope} value={scope ?? ''} onChange={(event) => onScopeChange?.(event.target.value)} data-testid={part('scope')}>
        {scopes.map((each) => (
          <option key={each.id} value={each.id} disabled={each.disabled}>
            {each.label}
          </option>
        ))}
      </Select>
    )

  const facts = preview ? [preview.width !== undefined && preview.height !== undefined ? `${preview.width} × ${preview.height} px` : null, preview.bytes !== undefined ? formatBytes(preview.bytes) : null].filter(Boolean).join(' · ') : ''

  return (
    <Dialog
      title={labels.title}
      onClose={close}
      onEscape={onEscape}
      takeFocus
      testId={testId}
      uiId={uiId}
      className="kui-export-dialog"
      width={preview ? 680 : 440}
      actions={
        <>
          {extraActions ? <span className="kui-export-extra">{extraActions({ format: value.format, scope, fields: submitted })}</span> : null}
          {running && onStop ? (
            <Button onClick={onStop} data-testid={part('stop')}>
              {labels.stop}
            </Button>
          ) : (
            <Button onClick={close} disabled={running} data-testid={part('cancel')}>
              {labels.cancel}
            </Button>
          )}
          <Button ref={exportButton} variant="primary" onClick={() => onExport(submitted)} disabled={running || exportDisabled || invalidName} loading={running} data-testid={part('export')}>
            {labels.export}
          </Button>
        </>
      }
    >
      <div className="kui-export" data-preview={preview ? 'true' : undefined}>
        {preview ? (
          <div className="kui-export-preview" data-testid={part('preview')} aria-busy={preview.pending || undefined}>
            <div className="kui-export-picture">{preview.error ? <span className="kui-export-preview-error">{preview.error}</span> : typeof preview.content === 'function' ? preview.content() : preview.content}</div>
            <div className="kui-export-facts" data-testid={part('facts')}>
              {preview.pending ? labels.previewPending : facts}
            </div>
          </div>
        ) : null}
        <div ref={rows} onKeyDownCapture={onKeyDownCapture} className="kui-export-rows-box">
          <fieldset className="kui-export-rows" disabled={running}>
            <ExportRow label={labels.format}>{formatRow}</ExportRow>
            {scopes.length > 1 ? <ExportRow label={labels.scope}>{scopeRow}</ExportRow> : null}
            {chosenScope?.range ? (
              <ExportRow label={labels.pages}>
                <TextInput aria-label={labels.pages} placeholder={labels.pagesPlaceholder} value={value.pages ?? ''} onChange={(event) => set('pages', event.target.value)} data-testid={part('pages')} />
              </ExportRow>
            ) : null}
            {shownFields.map((field) => (
              <ExportFieldRow key={`${value.format}:${field.name}`} field={field} value={value} set={set} change={onChange} cleared={clearedChoices?.format === value.format && clearedChoices.names.has(field.name)} labels={labels} testId={part(`field-${field.name}`)} />
            ))}
            {destination ? (
              <ExportRow label={labels.destination}>
                <span className="kui-export-destination">
                  {editableName ? (
                    <span className="kui-export-name">
                      <TextInput aria-label={labels.fileName} aria-describedby={invalidName ? `${nameId}-ext ${nameId}-error` : `${nameId}-ext`} invalid={invalidName} value={nameDraft ?? suggestion} placeholder={suggestion} onChange={(event) => editName(event.target.value)} data-testid={part('file-name')} />
                      <span id={`${nameId}-ext`}>.{extension}</span>
                      {invalidName ? <span id={`${nameId}-error`} role="alert">{labels.invalidFileName}</span> : null}
                    </span>
                  ) : null}
                  <span className="kui-export-folder" data-testid={part('destination')} title={destination.label}>
                    {destination.label}
                  </span>
                  {destination.onChoose ? (
                    <Button onClick={destination.onChoose} data-testid={part('choose')}>
                      {labels.choose}
                    </Button>
                  ) : null}
                </span>
              </ExportRow>
            ) : null}
          </fieldset>
        </div>
      </div>
      {state.status === 'running' ? <ExportProgress progress={state.progress} phrase={state.phrase ?? labels.exporting} testId={part('progress')} /> : null}
      {state.status === 'stopped' ? (
        <div className="kui-dialog-notice" role="status" data-testid={part('stopped')}>
          {labels.stopped}
        </div>
      ) : null}
      {state.status === 'error' ? (
        <div className="kui-dialog-notice" role="alert" data-testid={part('error')}>
          {labels.failed.replace('{reason}', state.reason)}
        </div>
      ) : null}
    </Dialog>
  )
}

function ExportRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="kui-export-row">
      <span className="kui-export-label" aria-hidden="true">
        {label}
      </span>
      <div className="kui-export-control">{children}</div>
    </div>
  )
}

function ExportProgress({ progress, phrase, testId }: { progress?: number | null; phrase: string; testId: string }) {
  const fraction = progress === undefined || progress === null || !Number.isFinite(progress) ? null : Math.min(1, Math.max(0, progress))
  return (
    <div className="kui-export-progress" data-testid={testId}>
      <div className="kui-progress" role="progressbar" aria-label={phrase} aria-valuemin={0} aria-valuemax={100} aria-valuenow={fraction === null ? undefined : Math.round(fraction * 100)} data-indeterminate={fraction === null || undefined}>
        <div className="kui-progress-bar" style={fraction === null ? undefined : { width: `${fraction * 100}%` }} />
      </div>
      <span className="kui-export-phrase" role="status">
        {phrase}
      </span>
    </div>
  )
}

function ExportFieldRow({ field, value, set, change, cleared, labels, testId }: { field: ExportField; value: ExportValue; set: (name: string, next: unknown) => void; change: (value: ExportValue) => void; cleared: boolean; labels: ExportDialogLabels; testId: string }) {
  const shown = shownValue(field, value)
  const setPair = (size: ExportField & { kind: 'size' }, width: number, height: number) => change({ ...value, [size.widthName ?? 'width']: width, [size.heightName ?? 'height']: height })
  switch (field.kind) {
    case 'number':
      if (field.clearable) {
        const own = value[field.name]
        return (
          <ExportRow label={field.label}>
            <NumberField label={field.label} lead={false} value={typeof own === 'number' ? own : null} placeholder={typeof field.default === 'number' ? String(field.default) : undefined} onEmpty={() => set(field.name, undefined)} min={field.min} max={field.max} step={field.step} unit={field.unit} onChange={(next) => set(field.name, next)} testId={testId} inputTestId={`${testId}-input`} width={120} />
          </ExportRow>
        )
      }
      return (
        <ExportRow label={field.label}>
          <NumberField label={field.label} lead={false} value={typeof shown === 'number' ? shown : null} min={field.min} max={field.max} step={field.step} unit={field.unit} onChange={(next) => set(field.name, next)} testId={testId} inputTestId={`${testId}-input`} width={120} />
        </ExportRow>
      )
    case 'slider': {
      const { min, max, step } = sliderRange(field)
      // The nearest step from `min`, within the range (a typed 0 on a 1–100 slider is 1).
      const snap = (next: number) => Math.min(max, Math.max(min, Number((min + Math.round((next - min) / step) * step).toFixed(10))))
      const put = (next: number) => set(field.name, snap(next))
      return (
        <ExportRow label={field.label}>
          <span className="kui-export-slider">
            <Slider label={field.label} value={typeof shown === 'number' ? shown : min} min={min} max={max} step={step} onChange={put} testId={`${testId}-slider`} />
            <NumberField label={field.label} lead={false} value={typeof shown === 'number' ? shown : null} min={min} max={max} step={step} onChange={put} testId={testId} inputTestId={`${testId}-input`} width={64} />
          </span>
        </ExportRow>
      )
    }
    case 'boolean': {
      if (!field.optional) {
        return (
          <ExportRow label="">
            <Checkbox label={field.label} checked={shown === true} onChange={(next) => set(field.name, next)} testId={testId} />
          </ExportRow>
        )
      }
      const own = value[field.name]
      const unset = own === undefined
      return (
        <ExportRow label="">
          <span className="kui-export-optional">
            <Checkbox label={field.label} checked={own === true} indeterminate={unset} onChange={() => set(field.name, unset ? true : own === true ? false : undefined)} testId={testId} data-state={unset ? 'unset' : own === true ? 'on' : 'off'} />
            {unset ? (
              <span className="kui-export-hint" data-testid={`${testId}-unset`}>
                {field.unsetLabel ?? labels.unset}
              </span>
            ) : null}
          </span>
        </ExportRow>
      )
    }
    case 'text': {
      const listId = field.options?.length ? `${testId}-options` : undefined
      return (
        <ExportRow label={field.label}>
          <TextInput aria-label={field.label} placeholder={field.placeholder} list={listId} value={typeof shown === 'string' ? shown : ''} onChange={(event) => set(field.name, event.target.value)} data-testid={testId} />
          {listId ? (
            <datalist id={listId}>
              {field.options!.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          ) : null}
        </ExportRow>
      )
    }
    case 'choice': {
      const choice = cleared ? value[field.name] : shown
      const selected = accepts(field, choice) ? String(choice) : ''
      return (
        <ExportRow label={field.label}>
          <Select aria-label={field.label} value={selected} onChange={(event) => set(field.name, event.target.value)} data-testid={testId}>
            {selected === '' && !field.options.some((option) => option.value === '') ? <option value="" hidden /> : null}
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </ExportRow>
      )
    }
    case 'color':
      return <ColorRow field={field} shown={shown} set={set} labels={labels} testId={testId} />
    case 'size':
      return <SizeRow field={field} value={value} onChange={(width, height) => setPair(field, width, height)} labels={labels} testId={testId} />
    case 'scale':
      return <ScaleRow field={field} shown={shown} set={set} labels={labels} testId={testId} />
  }
}

function ColorRow({ field, shown, set, labels, testId }: { field: ExportField & { kind: 'color' }; shown: unknown; set: (name: string, next: unknown) => void; labels: ExportDialogLabels; testId: string }) {
  const transparent = shown === 'transparent'
  const color = typeof shown === 'string' && shown !== 'transparent' ? shown : null
  // The colour to go back to when Transparent is turned off.
  const last = useRef(color ?? (typeof field.default === 'string' && field.default !== 'transparent' ? field.default : '#ffffff'))
  if (color) last.current = color
  return (
    <ExportRow label={field.label}>
      <span className="kui-export-color">
        <input type="color" className="kui-export-swatch" aria-label={field.label} value={last.current} disabled={transparent} onChange={(event) => set(field.name, event.target.value)} data-testid={testId} />
        {field.transparent === false ? null : <Checkbox label={labels.transparent} checked={transparent} onChange={(on) => set(field.name, on ? 'transparent' : last.current)} testId={`${testId}-transparent`} />}
      </span>
    </ExportRow>
  )
}

const scaleText = (scale: number) => `${Number(scale.toFixed(2))}×`

function ScaleRow({ field, shown, set, labels, testId }: { field: ExportField & { kind: 'scale' }; shown: unknown; set: (name: string, next: unknown) => void; labels: ExportDialogLabels; testId: string }) {
  const presets = field.presets ?? DEFAULT_PRESETS
  const scale = typeof shown === 'number' && shown > 0 ? shown : 1
  const isPreset = presets.some((preset) => Math.abs(preset - scale) < 1e-9)
  // Custom stays chosen while the person types a value that happens to equal a preset.
  const [custom, setCustom] = useState(!isPreset)
  const chosen = custom || !isPreset ? 'custom' : String(scale)
  const min = field.min ?? 0.01
  const max = field.max ?? 32
  return (
    <>
      <ExportRow label={field.label}>
        <span className="kui-export-scale">
          <Segmented
            label={field.label}
            value={chosen}
            segments={[...presets.map((preset) => ({ value: String(preset), label: scaleText(preset) })), { value: 'custom', label: labels.custom }]}
            onChange={(next) => {
              if (next === 'custom') {
                setCustom(true)
                return
              }
              setCustom(false)
              set(field.name, Number(next))
            }}
            testId={testId}
            groupTestId={testId}
          />
          {chosen === 'custom' ? <NumberField label={labels.custom} lead={false} value={scale} min={min} max={max} step={0.1} precision={2} unit="×" onChange={(next) => set(field.name, next)} testId={`${testId}-custom-field`} inputTestId={`${testId}-custom-input`} width={80} /> : null}
        </span>
      </ExportRow>
      {field.ppi ? (
        <ExportRow label={labels.resolution}>
          <NumberField label={labels.resolution} lead={false} value={Math.round(scale * field.ppi)} min={Math.max(1, Math.round(min * field.ppi))} max={Math.round(max * field.ppi)} step={1} unit="ppi" onChange={(next) => set(field.name, next / field.ppi!)} testId={`${testId}-ppi`} inputTestId={`${testId}-ppi-input`} width={100} />
        </ExportRow>
      ) : null}
    </>
  )
}

function SizeRow({ field, value, onChange, labels, testId }: { field: ExportField & { kind: 'size' }; value: ExportValue; onChange: (width: number, height: number) => void; labels: ExportDialogLabels; testId: string }) {
  const fallback = field.default && typeof field.default === 'object' ? (field.default as { width?: number; height?: number }) : {}
  const read = (name: string, other: number | undefined) => (typeof value[name] === 'number' ? (value[name] as number) : (other ?? 0))
  const width = read(field.widthName ?? 'width', fallback.width)
  const height = read(field.heightName ?? 'height', fallback.height)
  const [linked, setLinked] = useState(field.linked !== false)
  const [presetId, setPresetId] = useState<string>()
  const presets = field.presets ?? []
  const matching = presets.filter((preset) => preset.width === width && preset.height === height)
  const selected = presetId === '' ? '' : matching.find((preset) => preset.id === presetId)?.id ?? matching[0]?.id ?? ''
  const choosePreset = (id: string) => {
    setPresetId(id)
    const preset = presets.find((item) => item.id === id)
    if (preset) onChange(preset.width, preset.height)
  }
  const edit = (width: number, height: number) => {
    setPresetId('')
    onChange(width, height)
  }
  const onEntry = ({ typing }: { typing: boolean }) => {
    if (typing) setPresetId('')
  }
  const ratio = width > 0 && height > 0 ? width / height : 1
  const min = field.min ?? 1
  const max = field.max ?? 100000
  const keep = (next: number) => Math.min(max, Math.max(min, Math.round(next)))
  return (
    <ExportRow label={field.label}>
      <span className="kui-export-size">
        {presets.length > 0 ? (
          <Select aria-label={field.label} value={selected} onChange={(event) => choosePreset(event.target.value)} data-testid={`${testId}-preset`}>
            <option value="">{labels.custom}</option>
            {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
          </Select>
        ) : null}
        <NumberField label={labels.width} lead={false} value={width || null} min={min} max={max} step={1} unit="px" onEntry={presets.length ? onEntry : undefined} onChange={(next) => edit(keep(next), linked ? keep(next / ratio) : height)} testId={`${testId}-width`} inputTestId={`${testId}-width-input`} width={96} />
        <span className="kui-export-times" aria-hidden="true">
          ×
        </span>
        <NumberField label={labels.height} lead={false} value={height || null} min={min} max={max} step={1} unit="px" onEntry={presets.length ? onEntry : undefined} onChange={(next) => edit(linked ? keep(next * ratio) : width, keep(next))} testId={`${testId}-height`} inputTestId={`${testId}-height-input`} width={96} />
        <Checkbox label={labels.link} checked={linked} onChange={setLinked} testId={`${testId}-link`} />
      </span>
    </ExportRow>
  )
}

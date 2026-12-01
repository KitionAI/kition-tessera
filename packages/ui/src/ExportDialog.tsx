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
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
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
     * false). `default` may be `{ width, height }`.
     */
    | { kind: 'size'; widthName?: string; heightName?: string; min?: number; max?: number; linked?: boolean }
    /** A whole number from 0 to 100 with a slider (`quality`). */
    | { kind: 'slider' }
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
export type ExportValue = { format: string; pages?: string; [parameter: string]: unknown }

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

/** What the export is doing: nothing, running (with how far it is and a phrase for the step), or failed with a reason. */
export type ExportState = { status: 'idle' } | { status: 'running'; progress?: number | null; phrase?: string } | { status: 'error'; reason: string }

export type ExportDialogLabels = {
  title: string
  format: string
  scope: string
  pages: string
  pagesPlaceholder: string
  destination: string
  choose: string
  cancel: string
  export: string
  stop: string
  transparent: string
  custom: string
  resolution: string
  /** `{reason}` is the reason. */
  failed: string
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
   * gives the fields for the values and scope now (options that only a page range has).
   */
  fields?: readonly ExportField[] | ((value: ExportValue, scope: string | undefined) => readonly ExportField[])
  value: ExportValue
  /** The new values, whole: a changed key and every other key as it was. */
  onChange: (value: ExportValue) => void
  preview?: ExportPreview
  /** Where the file goes: the folder's name (the document's folder by default), and Choose… when the host has a save dialog (CM-F11, CM-H1). Absent: no row. */
  destination?: { label: string; onChoose?: () => void }
  state?: ExportState
  /**
   * The kit's own buttons, at the bottom before Cancel (Add to Queue), given what the dialog
   * holds now: the format, the scope and every value.
   */
  extraActions?: (current: { format: string; scope: string | undefined; fields: ExportValue }) => ReactNode
  /** Export, or Enter in a field: once per press. */
  onExport: () => void
  /**
   * Stops a running export (Stop, and the first Escape while it runs; a second Escape closes the
   * dialog); absent: the export cannot be stopped and no Stop shows.
   */
  onStop?: () => void
  /** Cancel, Escape, a press outside. Not while an export runs. */
  onClose: () => void
  /** Export is disabled (a value that does not read). */
  exportDisabled?: boolean
  labels?: Partial<ExportDialogLabels>
  /** The dialog's Kit UI id. */
  uiId?: string
  /** The dialog's test id; its parts take `${testId}-format`, `-scope`, `-pages`, `-field-${name}`, `-destination`, `-choose`, `-preview`, `-progress`, `-error`, `-cancel`, `-export`, `-stop`. */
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
    choose: t('exportDialogChoose'),
    cancel: t('cancel'),
    export: t('exportDialogExport'),
    stop: t('exportDialogStop'),
    transparent: t('exportDialogTransparent'),
    custom: t('exportDialogCustom'),
    resolution: t('exportDialogResolution'),
    failed: t('exportDialogFailed'),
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

/** The value a field shows: `value`'s entry, else its default. */
const shownValue = (field: ExportField, value: ExportValue) => (value[field.name] !== undefined ? value[field.name] : field.default)

/** The export dialog of KitCommon 1.0 (CM-F7, CM-F8): format, scope, options, destination; Cancel, then Export. */
export function ExportDialog({ formats, scopes = [], scope: heldScope, defaultScope, onScopeChange: kitScopeChange, extraActions, fields = [], value, onChange, preview, destination, state = { status: 'idle' }, onExport, onStop, onClose, exportDisabled = false, labels: given, uiId, testId = 'export-dialog' }: ExportDialogProps) {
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
  const allFields = typeof fields === 'function' ? fields(value, scope) : fields
  const shownFields = allFields.filter((field) => !field.formats || field.formats.includes(value.format))
  const chosenScope = scopes.find((each) => each.id === scope)

  const run = () => {
    if (running || exportDisabled) return
    onExport()
  }
  const close = () => {
    if (!running) onClose()
  }
  const onKeyDownCapture = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Enter' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || composing(event.nativeEvent)) return
    if (!entersOk(event.target, rows.current?.closest('[role="dialog"]'))) return
    // The field's own Enter (a commit) runs first; Export reads the values once it has been drawn.
    setTimeout(run, 0)
  }

  const formatRow =
    formats.length <= MAX_SEGMENTED_FORMATS ? (
      <Segmented label={labels.format} value={value.format} segments={formats.map((format) => ({ value: format.id, label: format.label }))} onChange={(format) => set('format', format)} testId={part('format')} groupTestId={part('format')} />
    ) : (
      <Select aria-label={labels.format} value={value.format} onChange={(event) => set('format', event.target.value)} data-testid={part('format')}>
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
          {extraActions ? <span className="kui-export-extra">{extraActions({ format: value.format, scope, fields: value })}</span> : null}
          {running && onStop ? (
            <Button onClick={onStop} data-testid={part('stop')}>
              {labels.stop}
            </Button>
          ) : (
            <Button onClick={close} disabled={running} data-testid={part('cancel')}>
              {labels.cancel}
            </Button>
          )}
          <Button variant="primary" onClick={run} disabled={running || exportDisabled} loading={running} data-testid={part('export')}>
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
              <ExportFieldRow key={field.name} field={field} value={value} set={set} change={onChange} labels={labels} testId={part(`field-${field.name}`)} />
            ))}
            {destination ? (
              <ExportRow label={labels.destination}>
                <span className="kui-export-destination">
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

function ExportFieldRow({ field, value, set, change, labels, testId }: { field: ExportField; value: ExportValue; set: (name: string, next: unknown) => void; change: (value: ExportValue) => void; labels: ExportDialogLabels; testId: string }) {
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
    case 'slider':
      return (
        <ExportRow label={field.label}>
          <span className="kui-export-slider">
            <Slider label={field.label} value={typeof shown === 'number' ? shown : 0} min={0} max={100} step={1} onChange={(next) => set(field.name, Math.round(next))} testId={`${testId}-slider`} />
            <NumberField label={field.label} lead={false} value={typeof shown === 'number' ? shown : null} min={0} max={100} step={1} onChange={(next) => set(field.name, Math.round(next))} testId={testId} inputTestId={`${testId}-input`} width={64} />
          </span>
        </ExportRow>
      )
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
    case 'choice':
      return (
        <ExportRow label={field.label}>
          <Select aria-label={field.label} value={typeof shown === 'string' ? shown : ''} onChange={(event) => set(field.name, event.target.value)} data-testid={testId}>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </ExportRow>
      )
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
  const ratio = width > 0 && height > 0 ? width / height : 1
  const min = field.min ?? 1
  const max = field.max ?? 100000
  const keep = (next: number) => Math.min(max, Math.max(min, Math.round(next)))
  return (
    <ExportRow label={field.label}>
      <span className="kui-export-size">
        <NumberField label={labels.width} lead={false} value={width || null} min={min} max={max} step={1} unit="px" onChange={(next) => onChange(keep(next), linked ? keep(next / ratio) : height)} testId={`${testId}-width`} inputTestId={`${testId}-width-input`} width={96} />
        <span className="kui-export-times" aria-hidden="true">
          ×
        </span>
        <NumberField label={labels.height} lead={false} value={height || null} min={min} max={max} step={1} unit="px" onChange={(next) => onChange(linked ? keep(next * ratio) : width, keep(next))} testId={`${testId}-height`} inputTestId={`${testId}-height-input`} width={96} />
        <Checkbox label={labels.link} checked={linked} onChange={setLinked} testId={`${testId}-link`} />
      </span>
    </ExportRow>
  )
}

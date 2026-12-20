import { showError } from '../../api/client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { geocode } from '../../lib/geo'
import { cx } from '../../lib/format'
import { Icon } from '../common/Icon'
import { Modal } from '../common/Modal'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
export type FieldValue = string | number | boolean | string[]
export type FormValues = Record<string, FieldValue>

export interface FieldOption {
  value: string
  label: string
}

export type FieldType = 'text' | 'number' | 'date' | 'textarea' | 'select' | 'checkboxes' | 'checkbox' | 'tags' | 'photo' | 'geocode'

export interface EditorField {
  name: string
  label?: string
  type?: FieldType
  options?: (string | FieldOption)[]
  required?: boolean
  placeholder?: string
  /** Spans both columns */
  full?: boolean
  help?: string
  min?: number
  step?: string
  rows?: number
}

export interface EditorConfig {
  eyebrow: string
  title: string
  fields: EditorField[]
  values: FormValues
  submitLabel?: string
  /** Return false to keep the dialog open */
  onSubmit: (values: FormValues) => Promise<boolean | void>
  /** Shows the "Sil" button; return false to keep the dialog open */
  onDelete?: () => Promise<boolean | void>
}

/* ------------------------------------------------------------------ */
/* Value helpers (typed access to FormValues)                           */
/* ------------------------------------------------------------------ */
export const str = (v: FieldValue | undefined): string => (typeof v === 'string' ? v : v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v))
export const num = (v: FieldValue | undefined): number => (typeof v === 'number' ? v : Number(str(v)) || 0)
export const bool = (v: FieldValue | undefined): boolean => v === true
export const list = (v: FieldValue | undefined): string[] => (Array.isArray(v) ? v : [])

const optionOf = (o: string | FieldOption): FieldOption => (typeof o === 'string' ? { value: o, label: o } : o)

/** Draft state while editing: text-like fields are strings, checkboxes arrays/booleans */
type Draft = Record<string, string | boolean | string[]>

function toDraft(fields: EditorField[], values: FormValues): Draft {
  const d: Draft = {}
  fields.forEach((f) => {
    const v = values[f.name]
    if (f.type === 'geocode') return
    if (f.type === 'checkboxes') d[f.name] = list(v)
    else if (f.type === 'checkbox') d[f.name] = bool(v)
    else d[f.name] = str(v)
  })
  return d
}

function fromDraft(fields: EditorField[], draft: Draft): FormValues {
  const out: FormValues = {}
  fields.forEach((f) => {
    const v = draft[f.name]
    if (f.type === 'geocode') return
    if (f.type === 'checkboxes') out[f.name] = Array.isArray(v) ? v : []
    else if (f.type === 'checkbox') out[f.name] = v === true
    else if (f.type === 'tags')
      out[f.name] = String(v ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    else if (f.type === 'number') out[f.name] = v === '' ? 0 : Number(v)
    else out[f.name] = String(v ?? '').trim()
  })
  return out
}

const INPUT = 'w-full rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-md text-charcoal focus:border-charcoal focus:ring-0'
export const BTN_GHOST =
  'inline-flex items-center justify-center gap-xs rounded-full bg-alabaster border border-border-crisp hover:border-charcoal text-charcoal px-md py-sm font-label text-label-md transition-colors duration-state-change'
export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm font-label text-label-md transition-colors duration-state-change'

interface EditorModalProps {
  config: EditorConfig | null
  photoSuggestions: string[]
  onClose: () => void
}

/** Shared add / edit dialog of the staff panel; every form is generated from field definitions */
export function EditorModal({ config, photoSuggestions, onClose }: EditorModalProps) {
  const [draft, setDraft] = useState<Draft>({})
  const [geoMsg, setGeoMsg] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (!config) return
    setDraft(toDraft(config.fields, config.values))
    setGeoMsg('')
    // Focus the first text control
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('input:not([type=checkbox]), select, textarea')?.focus())
  }, [config])

  const set = (name: string, value: string | boolean | string[]) => setDraft((d) => ({ ...d, [name]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!config) return
    try {
      if (await config.onSubmit(fromDraft(config.fields, draft)) !== false) onClose()
    } catch (error) { showError(error) }
  }

  const handleDelete = async () => {
    try {
      if (config?.onDelete && await config.onDelete() !== false) onClose()
    } catch (error) { showError(error) }
  }

  // Address → coordinates for shelters (local place list in this phase)
  const findLocation = () => {
    const q = [draft.address, draft.district].filter((x) => typeof x === 'string' && x).join(', ')
    if (q.length < 3) {
      setGeoMsg('Önce adres yazın.')
      return
    }
    const hit = geocode(q)
    if (!hit) {
      setGeoMsg('Bulunamadı; enlem/boylamı elle girebilirsiniz.')
      return
    }
    setDraft((d) => ({ ...d, lat: hit.lat.toFixed(5), lng: hit.lng.toFixed(5) }))
    setGeoMsg('Konum bulundu: ' + hit.label)
  }

  const renderField = (f: EditorField) => {
    const id = `ed-${f.name}`
    const value = draft[f.name]
    const text = typeof value === 'string' ? value : ''
    const label = (
      <label htmlFor={id} className="font-label text-label-md text-charcoal">
        {f.label}
        {f.required && <span className="text-light-primary"> *</span>}
      </label>
    )
    let help = f.help ? <span className="font-body text-body-sm text-light-on-surface-muted">{f.help}</span> : null
    let control
    let showLabel = true

    switch (f.type) {
      case 'textarea':
        control = <textarea id={id} name={f.name} rows={f.rows ?? 3} required={f.required} placeholder={f.placeholder} className={INPUT} value={text} onChange={(e) => set(f.name, e.target.value)} />
        break
      case 'select':
        control = (
          <select id={id} name={f.name} required={f.required} className={INPUT} value={text} onChange={(e) => set(f.name, e.target.value)}>
            {(f.options ?? []).map(optionOf).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )
        break
      case 'checkboxes': {
        const vals = Array.isArray(value) ? value : []
        showLabel = false
        control = (
          <>
            <span className="font-label text-label-md text-charcoal">{f.label}</span>
            <div className="flex flex-wrap gap-sm">
              {(f.options ?? []).map(optionOf).map((o) => (
                <label
                  key={o.value}
                  className="inline-flex items-center gap-xs rounded-full bg-alabaster border border-border-crisp px-md py-xs cursor-pointer has-[:checked]:bg-olive-tint has-[:checked]:border-olive"
                >
                  <input
                    type="checkbox"
                    name={f.name}
                    value={o.value}
                    checked={vals.includes(o.value)}
                    onChange={(e) => set(f.name, e.target.checked ? [...vals, o.value] : vals.filter((x) => x !== o.value))}
                    className="rounded border-border-crisp text-olive focus:ring-0"
                  />
                  <span className="font-label text-label-md text-charcoal">{o.label}</span>
                </label>
              ))}
            </div>
          </>
        )
        break
      }
      case 'checkbox':
        showLabel = false
        control = (
          <label className="inline-flex items-center gap-sm cursor-pointer pt-sm">
            <input id={id} type="checkbox" name={f.name} checked={value === true} onChange={(e) => set(f.name, e.target.checked)} className="rounded border-border-crisp text-terracotta focus:ring-0" />
            <span className="font-label text-label-md text-charcoal">{f.label}</span>
          </label>
        )
        break
      case 'tags':
        control = <input id={id} type="text" name={f.name} placeholder={f.placeholder} className={INPUT} value={text} onChange={(e) => set(f.name, e.target.value)} />
        help = help ?? <span className="font-body text-body-sm text-light-on-surface-muted">Virgülle ayırın.</span>
        break
      case 'photo':
        control = (
          <div className="flex items-center gap-sm">
            <img src={text || undefined} alt="" hidden={!text} className="w-[52px] h-[52px] rounded-lg object-cover border border-border-crisp bg-alabaster shrink-0" />
            <input
              id={id}
              type="text"
              name={f.name}
              list="ed-photo-list"
              required={f.required}
              placeholder="assets/... veya https://..."
              className={INPUT}
              value={text}
              onChange={(e) => set(f.name, e.target.value)}
            />
          </div>
        )
        help = help ?? <span className="font-body text-body-sm text-light-on-surface-muted">Listeden seçin ya da görsel adresi yapıştırın.</span>
        break
      case 'geocode':
        showLabel = false
        control = (
          <div className="flex flex-wrap items-center gap-sm">
            <button type="button" className={BTN_GHOST} onClick={findLocation}>
              <Icon name="travel_explore" className="text-[16px]" />
              <span>Adresten konumu bul</span>
            </button>
            <span className="font-body text-body-sm text-light-on-surface-muted">{geoMsg}</span>
          </div>
        )
        break
      default:
        control = (
          <input
            id={id}
            type={f.type ?? 'text'}
            name={f.name}
            required={f.required}
            placeholder={f.placeholder}
            min={f.min}
            step={f.step}
            className={INPUT}
            value={text}
            onChange={(e) => set(f.name, e.target.value)}
          />
        )
    }

    return (
      <div key={f.name} className={cx('flex flex-col gap-xs', f.full && 'sm:col-span-2')}>
        {showLabel && label}
        {control}
        {help}
      </div>
    )
  }

  return (
    <Modal
      id="editor-modal"
      open={!!config}
      onClose={onClose}
      labelledBy="editor-title"
      overlayClassName="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm flex items-center justify-center p-md"
      dialogClassName="w-full max-w-[680px] max-h-[92vh] bg-ivory border border-border-crisp rounded-xl flex flex-col overflow-hidden"
    >
      <div className="flex items-start justify-between gap-md p-xl pb-md border-b border-border-crisp">
        <div className="flex flex-col gap-xs">
          <span id="editor-eyebrow" className="font-label text-label-sm text-olive">{config?.eyebrow}</span>
          <h2 id="editor-title" className="font-headline text-headline-md text-charcoal">{config?.title}</h2>
        </div>
        <button
          type="button"
          id="editor-close"
          aria-label="Kapat"
          onClick={onClose}
          className="inline-flex items-center justify-center w-xl h-xl rounded-full bg-alabaster border border-border-crisp text-charcoal hover:border-charcoal shrink-0"
        >
          <Icon name="close" className="text-[18px]" />
        </button>
      </div>
      <form ref={formRef} id="editor-form" className="flex flex-col min-h-0" onSubmit={handleSubmit}>
        <div id="editor-fields" className="grid grid-cols-1 sm:grid-cols-2 gap-md p-xl overflow-y-auto">
          {config?.fields.map(renderField)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-sm px-xl py-md border-t border-border-crisp bg-alabaster">
          <button
            type="button"
            id="editor-delete"
            hidden={!config?.onDelete}
            onClick={handleDelete}
            className="inline-flex items-center gap-xs rounded-full bg-ivory border border-border-crisp hover:border-light-primary hover:text-light-primary text-light-on-surface-muted px-md py-sm font-label text-label-md transition-colors duration-state-change"
          >
            <Icon name="delete" className="text-[17px]" />
            <span>Sil</span>
          </button>
          <div className="flex items-center gap-sm ml-auto">
            <button type="button" id="editor-cancel" onClick={onClose} className="rounded-full bg-ivory border border-border-crisp px-lg py-sm font-label text-label-lg text-charcoal">
              Vazgeç
            </button>{' '}
            <button type="submit" className="inline-flex items-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover px-lg py-sm font-label text-label-lg text-charcoal">
              <Icon name="save" className="text-[18px]" />
              <span id="editor-submit-label">{config?.submitLabel ?? 'Kaydet'}</span>
            </button>
          </div>
        </div>
      </form>
      <datalist id="ed-photo-list">
        {photoSuggestions.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
    </Modal>
  )
}

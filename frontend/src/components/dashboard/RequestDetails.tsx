import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from '../../api/client'
import { usePatiData } from '../../context/DataContext'
import { volunteerExperienceOptions } from '../../data/mock'
import { longDate, money } from '../../lib/format'
import type { RequestDetail, StaffRequest } from '../../types'
import { Icon } from '../common/Icon'
import { BTN_GHOST, BTN_PRIMARY } from './EditorModal'
import { PanelBadge } from './PanelBadge'
import { REQUEST_TYPE_LABEL } from './panelMappings'

const housing = { apartment: 'Apartman dairesi', garden: 'Bahçeli ev', detached: 'Müstakil ev' }
const timestamp = (iso: string) => new Date(iso).toLocaleString('tr-TR', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul',
})
const yesNo = (value?: boolean) => value == null ? null : value ? 'Evet' : 'Hayır'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 flex flex-col gap-xs">
      <dt className="font-label text-label-sm text-light-on-surface-muted">{label}</dt>
      <dd className="font-body text-body-md text-charcoal whitespace-pre-wrap [overflow-wrap:anywhere]">
        {children || 'Belirtilmedi'}
      </dd>
    </div>
  )
}

function FormFields({ request: r }: { request: RequestDetail }) {
  const { data } = usePatiData()
  const d = r.details
  const role = data.roles.find(item => item.id === r.role_id)
  const shift = data.shifts.find(item => item.id === r.shift_id)
  const campaign = data.supports.find(item => item.id === r.campaign_id)
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-md">
      <Field label="Ad soyad">{r.applicant}</Field>
      <Field label="Başvuru zamanı">{timestamp(r.created_at)}</Field>
      <Field label="Telefon">{r.phone}</Field>
      <Field label="E-posta">{r.email}</Field>
      {r.type === 'adoption' && <>
        <Field label="Konut tipi">{d.housing && housing[d.housing]}</Field>
        <Field label="Başka evcil hayvan">{d.other_pets && yesNo(d.other_pets === 'yes')}</Field>
        <div className="sm:col-span-2"><Field label="Sahiplenme gerekçesi">{d.reason}</Field></div>
      </>}
      {r.type === 'volunteer' && <>
        <Field label="Gönüllü rolü">{role?.summary_label}</Field>
        <Field label="Vardiya">{shift && `${shift.label} • ${shift.time}`}</Field>
        <Field label="Hayvan bakımı deneyimi">{volunteerExperienceOptions.find(o => o.value === d.experience)?.label ?? d.experience}</Field>
      </>}
      {(r.type === 'adoption' || r.type === 'volunteer') && <Field label="Form onayı">{yesNo(d.consent)}</Field>}
      {r.type === 'visit' && <Field label="Tercih edilen ziyaret tarihi">{d.preferred_date && longDate(d.preferred_date)}</Field>}
      {(r.type === 'visit' || r.type === 'volunteer') && <div className="sm:col-span-2"><Field label="Başvuranın notu">{d.note}</Field></div>}
      {r.type === 'contribution' && <>
        <Field label="Katkı miktarı">{`${r.quantity} ${campaign?.unit ?? 'adet'}`}</Field>
        <Field label="Toplam tutar">{money(r.amount)}</Field>
        <Field label="Anonim bağış">{yesNo(d.anonymous)}</Field>
        <Field label="Kampanyaya eklendi">{yesNo(r.counted)}</Field>
        {r.note_animal_ids.length > 0 && <Field label="Destek alan hayvanlar">{r.note_animal_ids.map(id => data.animals.find(a => a.id === id)?.name ?? id).join(', ')}</Field>}
      </>}
      {(r.public_details || r.public_note) && <div className="sm:col-span-2"><Field label="Takip ekranındaki açıklama">{r.public_details || r.public_note}</Field></div>}
      {r.reply && <div className="sm:col-span-2 rounded-lg bg-alabaster p-md">
        <Field label="Personel yanıtı">{r.reply}</Field>
        <p className="mt-xs font-label text-label-sm text-light-on-surface-muted">
          {[r.reply_author, r.replied_at && timestamp(r.replied_at)].filter(Boolean).join(' • ')}
        </p>
      </div>}
    </dl>
  )
}

interface Props {
  id: string
  target: (request: StaffRequest) => ReactNode
  onClose: () => void
  onResolve: (request: RequestDetail) => void
}

export function RequestDetails({ id, target, onClose, onResolve }: Props) {
  const { currentUser, mutate } = usePatiData()
  const [deleting, setDeleting] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [request, setRequest] = useState<RequestDetail>()
  const [error, setError] = useState('')
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    let active = true
    api<RequestDetail>('/requests/' + encodeURIComponent(id))
      .then(row => { if (active) setRequest(row) })
      .catch(err => { if (active) setError(err.message) })
    return () => { active = false; node.close() }
  }, [id])

  async function remove() {
    if (!request || deleting) return
    const adjustment = request.counted && request.campaign_id
      ? ' Sayılan katkı kampanya toplamından düşülecek.' : ''
    if (!window.confirm(`#${id} numaralı talep kalıcı olarak silinsin mi?${adjustment}`)) return
    setDeleting(true)
    try {
      await mutate('/requests/' + encodeURIComponent(id), 'DELETE')
      onClose()
    } catch (err) {
      setDeleting(false)
      window.alert(err instanceof Error ? err.message : 'Talep silinemedi.')
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="request-heading" onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      className="m-auto w-full max-w-2xl max-h-[90dvh] overflow-hidden rounded-xl border border-border-crisp bg-ivory p-0 backdrop:bg-charcoal/50">
      <div className="flex flex-col max-h-[90dvh] text-charcoal">
        <div className="flex items-center justify-between gap-md p-lg border-b border-border-crisp">
          <div>
            <p className="font-label text-label-sm text-olive">#{id}</p>
            <h2 id="request-heading" className="font-headline text-headline-md">{request ? REQUEST_TYPE_LABEL[request.type] : 'Talep'} detayları</h2>
          </div>
          <button type="button" aria-label="Kapat" className={BTN_GHOST} onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="overflow-y-auto p-lg flex flex-col gap-lg">
          {request ? <>
            <div className="flex flex-wrap items-center gap-sm">
              <PanelBadge label={request.status} />
              <span className="font-title text-title-md [overflow-wrap:anywhere]">{target(request)}</span>
            </div>
            <FormFields request={request} />
          </> : <p role="status">{error || 'Talep yükleniyor…'}</p>}
        </div>
        <div className="flex flex-wrap justify-end gap-sm p-lg border-t border-border-crisp">
          {request && currentUser?.role === 'admin' && (
            <button type="button" className="mr-auto inline-flex items-center gap-xs font-label text-label-md text-light-primary" disabled={deleting} onClick={remove}>
              <Icon name="delete" className="text-[18px]" />{deleting ? 'Siliniyor…' : 'Talebi sil'}
            </button>
          )}
          <button type="button" className={BTN_GHOST} onClick={onClose}>Kapat</button>
          {request && <button type="button" disabled={deleting} className={BTN_PRIMARY} onClick={() => onResolve(request)}>Yanıtla &amp; Sonuçlandır</button>}
        </div>
      </div>
    </dialog>
  )
}

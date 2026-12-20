import { useCitizenFields } from '../../context/DataContext'
import { useSmsConfirmation } from '../common/useSmsConfirmation'
import { useState, type FormEvent } from 'react'
import type { Animal } from '../../types'
import { Icon } from '../common/Icon'

export interface AdoptionFormValues {
  name: string
  phone: string
  email: string
  housing: 'apartment' | 'garden' | 'detached'
  other_pets: 'no' | 'yes'
  reason: string
}

interface AdoptionFormProps {
  animal: Animal
  /** Label text of the reason field */
  reasonLabel: string
  onSubmit: (values: AdoptionFormValues, consent: boolean, sms_code: string) => Promise<unknown>
}

const INPUT =
  'w-full rounded-md bg-alabaster border border-border-crisp text-charcoal placeholder:text-light-on-surface-muted font-body text-body-md px-md py-sm focus:border-charcoal focus:ring-0'
const RADIO_LABEL =
  'flex items-center gap-sm rounded-md bg-alabaster border border-border-crisp px-md py-sm cursor-pointer hover:border-light-outline-strong'

const EMPTY: AdoptionFormValues = { name: '', phone: '', email: '', housing: 'apartment', other_pets: 'no', reason: '' }

/** "Sahiplenme Başvurusu" card on the animal detail page */
export function AdoptionForm({ animal, reasonLabel, onSubmit }: AdoptionFormProps) {
  const profile = useCitizenFields()
  const sms = useSmsConfirmation()
  const [values, setValues] = useState<AdoptionFormValues>(() => ({ ...EMPTY, name: profile.name, phone: profile.phone }))
  const [consent, setConsent] = useState(false)
  const [sent, setSent] = useState(false)

  const set = <K extends keyof AdoptionFormValues>(key: K, value: AdoptionFormValues[K]) => setValues((v) => ({ ...v, [key]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (profile.disabled) return
    const contact = { ...values, name: profile.name || values.name, phone: profile.phone || values.phone, email: profile.email || values.email }
    await sms.start(contact.phone, async sms_code => {
      await onSubmit(contact, consent, sms_code)
      setSent(true)
      profile.rememberContact(contact.name, contact.email)
      setValues({ ...EMPTY, name: profile.phone ? values.name.trim() : '', phone: profile.phone })
      setConsent(false)
    })
  }

  return (
    <section aria-labelledby="application-heading" className="bg-ivory border border-border-crisp rounded-lg p-xl flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 id="application-heading" className="font-headline text-headline-md text-charcoal">Sahiplenme Başvurusu</h2>
        <p className="font-body text-body-sm text-light-on-surface-muted text-pretty">
          Ön başvurunuz barınak ekibimiz tarafından 48 saat içinde değerlendirilerek sizinle iletişime geçilir.
        </p>
      </div>
      {profile.disabled && <p className="font-body text-body-sm text-light-on-surface-muted">Yönetici oturumunda başvuru yapılamaz.</p>}
      <form id="adoption-form" onSubmit={handleSubmit}>
        <fieldset disabled={profile.disabled} className="min-w-0 flex flex-col gap-md disabled:opacity-50">
        <div className="flex flex-col gap-xs">
          <label htmlFor="applicant-name" className="font-label text-label-md text-charcoal">Adınız Soyadınız</label>
          <input id="applicant-name" name="name" type="text" required maxLength={120} pattern=".*\S.*" placeholder="Örn. Zeynep Kaya" className={INPUT} readOnly={!!profile.name} value={profile.name || values.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="applicant-phone" className="font-label text-label-md text-charcoal">Telefon Numaranız</label>
            <input id="applicant-phone" name="phone" type="tel" required placeholder="0532 000 00 00" className={INPUT} readOnly={!!profile.phone} value={profile.phone || values.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="applicant-email" className="font-label text-label-md text-charcoal">E-posta Adresiniz</label>
            <input id="applicant-email" name="email" type="email" required placeholder="zeynep@ornek.com" className={INPUT} readOnly={!!profile.email} value={profile.email || values.email} onChange={(e) => set('email', e.target.value)} />
          </div>
        </div>
        <div className="flex flex-col gap-xs">
          <label htmlFor="housing-type" className="font-label text-label-md text-charcoal">Yaşadığınız Konut Tipi</label>
          <select
            id="housing-type"
            name="housing"
            className="w-full rounded-md bg-alabaster border border-border-crisp text-charcoal font-body text-body-md px-md py-sm focus:border-charcoal focus:ring-0"
            value={values.housing}
            onChange={(e) => set('housing', e.target.value as AdoptionFormValues['housing'])}
          >
            <option value="apartment">Apartman Dairesi</option>
            <option value="garden">Bahçeli Ev</option>
            <option value="detached">Müstakil Ev</option>
          </select>
        </div>
        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-md text-charcoal">Evde Başka Evcil Hayvan Var mı?</span>
          <div className="grid grid-cols-2 gap-sm">
            <label className={RADIO_LABEL}>
              <input type="radio" name="other_pets" value="no" checked={values.other_pets === 'no'} onChange={() => set('other_pets', 'no')} className="text-charcoal focus:ring-charcoal border-light-outline-strong" />{' '}
              <span className="font-body text-body-sm text-charcoal">Hayır, yok</span>
            </label>{' '}
            <label className={RADIO_LABEL}>
              <input type="radio" name="other_pets" value="yes" checked={values.other_pets === 'yes'} onChange={() => set('other_pets', 'yes')} className="text-charcoal focus:ring-charcoal border-light-outline-strong" />{' '}
              <span className="font-body text-body-sm text-charcoal">Evet, var</span>
            </label>
          </div>
        </div>
        <div className="flex flex-col gap-xs">
          <label id="reason-label" htmlFor="adoption-reason" className="font-label text-label-md text-charcoal">{reasonLabel}</label>
          <textarea
            id="adoption-reason"
            name="reason"
            rows={3}
            placeholder="Günlük yaşam düzeniniz ve beklentileriniz hakkında kısa bir not..."
            className={INPUT}
            value={values.reason}
            onChange={(e) => set('reason', e.target.value)}
          />
        </div>
        <label className="flex items-start gap-sm cursor-pointer pt-xs">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-xs rounded-sm border-light-outline-strong text-charcoal focus:ring-charcoal" />{' '}
          <span className="font-body text-body-sm text-light-on-surface-muted">Belediye sahiplendirme koşullarını ve ön görüşme sürecini okudum, onaylıyorum.</span>
        </label>
        <button
          type="submit"
          className="w-full mt-xs inline-flex items-center justify-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-md transition-colors duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
        >
          <span className="font-label text-label-lg">Başvuruyu Gönder</span>{' '}
          <Icon name="arrow_forward" className="text-[18px]" />
        </button>
        </fieldset>
      </form>
      <div id="application-success" hidden={!sent} className="rounded-md bg-olive-tint border border-olive p-md flex flex-col gap-xs">
        <div className="flex items-center gap-sm text-olive">
          <Icon name="check_circle" className="text-[18px]" />{' '}
          <span className="font-label text-label-lg">Başvurunuz Alındı</span>
        </div>
        <p id="success-detail-msg" className="font-body text-body-sm text-charcoal">
          {animal.name} için sahiplenme ön başvurunuz belediye barınak ekibimize iletildi. En kısa sürede telefonla randevu için dönüş yapılacaktır.
        </p>
      </div>
      {sms.modal}
    </section>
  )
}

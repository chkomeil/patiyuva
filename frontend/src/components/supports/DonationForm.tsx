import { useCitizenFields } from '../../context/DataContext'
import { useSmsConfirmation } from '../common/useSmsConfirmation'
import { useState, type FormEvent } from 'react'
import { cx, money, quantityLabel } from '../../lib/format'
import type { SupportNotification } from '../../types'
import { Icon } from '../common/Icon'

const PACKAGE_QTY = [1, 2, 5] as const

const INPUT =
  'w-full rounded-md bg-alabaster border border-border-crisp text-charcoal placeholder:text-light-on-surface-muted font-body text-body-md px-md py-sm focus:border-charcoal focus:ring-0'

export interface DonationValues {
  quantity: number
  amount: number
  donor_phone: string
  sms_code: string
  donor_name: string
  donor_email: string
  anonymous: boolean
}

interface DonationFormProps {
  support: SupportNotification
  onSubmit: (values: DonationValues) => Promise<unknown>
}

/** "Katkıda Bulun" card: package choice + donor details */
export function DonationForm({ support, onSubmit }: DonationFormProps) {
  const [selected, setSelected] = useState(1) // the 2-unit package is preselected
  const profile = useCitizenFields()
  const sms = useSmsConfirmation()
  const [name, setName] = useState(profile.name)
  const [phone, setPhone] = useState(profile.phone)
  const [email, setEmail] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [sent, setSent] = useState(false)

  const amountOf = (i: number) => PACKAGE_QTY[i] * support.unit_price

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (profile.disabled) return
    await sms.start(profile.phone || phone, async sms_code => {
      await onSubmit({ quantity: PACKAGE_QTY[selected], amount: amountOf(selected), donor_phone: profile.phone || phone, sms_code, donor_name: profile.name || name, donor_email: profile.email || email, anonymous })
      setSent(true)
      profile.rememberContact(profile.name || name, profile.email || email)
      setName(profile.phone ? name.trim() : '')
      setEmail('')
      setAnonymous(false)
    })
  }

  return (
    <section aria-labelledby="contribute-heading" className="bg-ivory border border-border-crisp rounded-lg p-xl flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 id="contribute-heading" className="font-headline text-headline-md text-charcoal">Katkıda Bulun</h2>
        <p id="camp-contribute-text" className="font-body text-body-sm text-light-on-surface-muted text-pretty">{support.contribute_text}</p>
      </div>
      {profile.disabled && <p className="font-body text-body-sm text-light-on-surface-muted">Yönetici oturumunda başvuru yapılamaz.</p>}
      <form id="donation-form" onSubmit={handleSubmit}>
        <fieldset disabled={profile.disabled} className="min-w-0 flex flex-col gap-md disabled:opacity-50">
        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-md text-charcoal">Paket Seçimi</span>
          <div id="package-group" className="grid grid-cols-1 gap-sm" role="group" aria-label={`${support.unit} seçenekleri`}>
            {PACKAGE_QTY.map((qty, i) => {
              const active = i === selected
              return (
                <button
                  key={qty}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelected(i)}
                  className={cx(
                    'package-option flex items-center justify-between rounded-md px-md py-md text-left transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal',
                    active ? 'bg-terracotta-tint border-2 border-charcoal' : 'bg-alabaster border border-border-crisp hover:border-light-outline-strong',
                  )}
                >
                  <div className="flex flex-col gap-xs">
                    <span className="font-label text-label-lg text-charcoal">{quantityLabel(support, qty)}</span>{' '}
                    <span className={cx('font-body text-body-sm', active ? 'text-charcoal' : 'text-light-on-surface-muted')}>{support.package_notes[i]}</span>
                  </div>
                  <span className="font-body text-title-md text-charcoal tabular-nums">{money(amountOf(i))}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex flex-col gap-xs">
          <label htmlFor="donor-name" className="font-label text-label-md text-charcoal">Adınız Soyadınız</label>
          <input id="donor-name" name="donor_name" type="text" required maxLength={120} pattern=".*\S.*" placeholder="Örn. Emre Yılmaz" className={INPUT} readOnly={!!profile.name} value={profile.name || name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-xs">
          <label htmlFor="donor-phone" className="font-label text-label-md text-charcoal">Telefon Numaranız</label>
          <input id="donor-phone" type="tel" required maxLength={40} className={INPUT} readOnly={!!profile.phone} value={profile.phone || phone} onChange={e => setPhone(e.target.value)} />
        </div>
        <div className="flex flex-col gap-xs">
          <label htmlFor="donor-email" className="font-label text-label-md text-charcoal">E-posta Adresiniz</label>
          <input id="donor-email" name="donor_email" type="email" required placeholder="Teslimat tutanağı için e-posta" className={INPUT} readOnly={!!profile.email} value={profile.email || email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <label className="flex items-center gap-sm cursor-pointer pt-xs">
          <input type="checkbox" name="anonymous" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="rounded-sm border-light-outline-strong text-charcoal focus:ring-charcoal" />{' '}
          <span className="font-body text-body-sm text-light-on-surface-muted">Destekçi listesinde ismim gizli kalsın</span>
        </label>
        <button
          id="submit-donation-btn"
          type="submit"
          className="w-full mt-xs inline-flex items-center justify-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-md transition-colors duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
        >
          <span id="submit-donation-label" className="font-label text-label-lg tabular-nums">Destek Ol — {money(amountOf(selected))}</span>{' '}
          <Icon name="arrow_forward" className="text-[18px]" />
        </button>
        </fieldset>
      </form>
      <div id="donation-success" hidden={!sent} className="rounded-md bg-olive-tint border border-olive p-md flex flex-col gap-xs">
        <div className="flex items-center gap-sm text-olive">
          <Icon name="check_circle" className="text-[18px]" />{' '}
          <span className="font-label text-label-lg">Katkınız Kaydedildi</span>
        </div>
        <p className="font-body text-body-sm text-charcoal">Teşekkür ederiz. Resmi teslimat tutanağınız ve barınak kabul numaranız e-posta adresinize gönderildi.</p>
      </div>
      {sms.modal}
    </section>
  )
}

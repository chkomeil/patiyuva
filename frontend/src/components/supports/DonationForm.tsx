import { ContactFields } from '../common/ContactFields'
import { useSubmission } from '../../context/useSubmission'
import { SubmissionReceipt } from '../../components/common/SubmissionReceipt'
import { useCitizenFields } from '../../context/DataContext'
import { useSmsConfirmation } from '../common/useSmsConfirmation'
import { useState, type FormEvent } from 'react'
import { cx, money, quantityLabel } from '../../lib/format'
import type { SupportNotification } from '../../types'
import { Icon } from '../common/Icon'

const PACKAGE_QTY = [1, 2, 5] as const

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
  onSubmit: (values: DonationValues) => Promise<{ id: string }>
}

/** "Katkıda Bulun" card: package choice + donor details */
export function DonationForm({ support, onSubmit }: DonationFormProps) {
  const [selected, setSelected] = useState(1) // the 2-unit package is preselected
  const submission = useSubmission('donation', support.id)
  const profile = useCitizenFields()
  const sms = useSmsConfirmation()
  const [anonymous, setAnonymous] = useState(false)

  const amountOf = (i: number) => PACKAGE_QTY[i] * support.unit_price

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (profile.disabled || profile.saving) return
    await sms.start(profile.phone, async sms_code => {
      await profile.save()
      const request = await onSubmit({ quantity: PACKAGE_QTY[selected], amount: amountOf(selected), donor_phone: profile.phone, sms_code, donor_name: profile.name, donor_email: profile.email, anonymous })
      submission.setSubmitted(request.id)
      profile.rememberContact(profile.name, profile.email)
      setAnonymous(false)
    })
  }

  if (submission.id) return <SubmissionReceipt id={submission.id} />
  if (submission.error || submission.loading) return <p role="status">{submission.error || 'Başvurular kontrol ediliyor…'}</p>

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
        <ContactFields profile={profile} prefix="donor" />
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
      {sms.modal}
    </section>
  )
}

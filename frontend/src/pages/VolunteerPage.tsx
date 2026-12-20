import { useSmsConfirmation } from '../components/common/useSmsConfirmation'
import { createRequest } from '../api/client'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/common/Icon'
import { TogglePill } from '../components/common/TogglePill'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { useCitizenFields, usePatiData } from '../context/DataContext'
import { volunteerExperienceOptions, volunteerPerks, weekendQuotas } from '../data/mock'
import { cx } from '../lib/format'
import type { VolunteerRole, VolunteerShift } from '../types'

const INPUT =
  'rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-md text-charcoal placeholder:text-light-on-surface-muted focus:border-charcoal focus:ring-0'

const roleSummary = (r: VolunteerRole | undefined) => (r ? r.summary_label || r.title : '')
const shiftLabel = (s: VolunteerShift | undefined) => (s ? `${s.label} (${s.time})` : '')

export function VolunteerPage() {
  const { data } = usePatiData()
  const [roleId, setRoleId] = useState(data.roles[0]?.id ?? '')
  const [shiftId, setShiftId] = useState(data.shifts[0]?.id ?? '')
  const profile = useCitizenFields()
  const sms = useSmsConfirmation()
  const [name, setName] = useState(profile.name)
  const [phone, setPhone] = useState(profile.phone)
  const [email, setEmail] = useState('')
  const [experience, setExperience] = useState(volunteerExperienceOptions[0].value)
  const [note, setNote] = useState('')
  const [consent, setConsent] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [applicationId, setApplicationId] = useState('')

  const role = data.roles.find((r) => r.id === roleId) ?? data.roles[0]
  const shift = data.shifts.find((s) => s.id === shiftId) ?? data.shifts[0]

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (profile.disabled) return
    await sms.start(profile.phone || phone, async sms_code => {
      const applicant = profile.name || name.trim()
      const request = await createRequest('/volunteer/applications', {
        full_name: applicant, sms_code, phone: profile.phone || phone, email: profile.email || email, experience, note, consent, role_id: role?.id, shift_id: shift?.id,
      })
      profile.rememberContact(applicant, profile.email || email)
      setApplicationId(request.id)
      setSuccessMessage(
        `Teşekkürler ${applicant}! ${roleSummary(role)} alanı için ${shiftLabel(shift)} vardiyasına ön kaydın oluşturuldu. Oryantasyon saati bilgisi SMS ve e-posta ile iletilecek.`,
      )
    })
  }

  return (
    <PageContainer title="Pati Gönüllüsü Başvuru Formu — PatiYuva">
      <Navbar />
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-md lg:px-xl pt-xl pb-3xl flex flex-col gap-2xl">
          <section aria-labelledby="volunteer-heading" className="flex flex-col gap-md">
            <Link to="/" className="inline-flex items-center gap-xs self-start text-light-on-surface-muted hover:text-charcoal transition-colors duration-state-change">
              <Icon name="arrow_back" className="text-[16px]" />{' '}
              <span className="font-label text-label-md">Ana Sayfaya Dön</span>
            </Link>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-md">
              <div className="flex flex-col gap-xs max-w-2xl">
                <h1 id="volunteer-heading" className="font-headline text-headline-lg-mobile lg:text-display-lg text-charcoal">Pati Gönüllüsü Ol</h1>
                <p className="font-body text-body-lg text-light-on-surface-muted text-pretty">
                  Haftada sadece birkaç saatini ayırarak barınak dostlarımızın yürüyüşlerine, bakımına ve yeni yuvalarına kavuşma sürecine doğrudan katkı sağla.
                </p>
              </div>
              <div className="inline-flex items-center gap-sm self-start rounded-full bg-olive-tint border border-border-crisp px-md py-sm text-charcoal">
                <Icon name="verified" className="text-[18px] text-olive" />{' '}
                <span className="font-label text-label-md">Ücretsiz Oryantasyon & Gönüllü Kartı</span>
              </div>
            </div>
          </section>

          <section aria-label="Gönüllü Başvuru Alanı" className="grid grid-cols-1 lg:grid-cols-[1fr_1.45fr] gap-xl lg:gap-2xl items-start">
            <div className="flex flex-col gap-lg">
              <div className="relative bg-charcoal text-ivory rounded-xl p-xl flex flex-col gap-lg">
                <div className="relative z-10 flex items-center justify-between gap-sm">
                  <span className="inline-flex items-center gap-xs rounded-full bg-olive-tint text-charcoal px-md py-xs">
                    <Icon name="volunteer_activism" className="text-[15px]" />{' '}
                    <span className="font-label text-label-sm">Başvuru Özeti</span>
                  </span>{' '}
                  <span className="font-label text-label-sm text-dark-on-surface-muted tabular-nums">Süre: ~2 dk</span>
                </div>
                <div className="relative z-10 flex flex-col gap-sm">
                  <h2 className="font-title text-title-lg text-ivory">Seçtiğin Gönüllü Rolü</h2>
                  <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline p-md flex flex-col gap-xs">
                    <span id="summary-role" className="font-body text-title-md text-olive-tint">{roleSummary(role)}</span>{' '}
                    <span id="summary-shift" className="font-body text-body-sm text-dark-on-surface-muted">{shiftLabel(shift)}</span>
                  </div>
                </div>
                <ul className="relative z-10 flex flex-col gap-sm pt-sm border-t border-dark-outline">
                  {volunteerPerks.map((perk) => (
                    <li key={perk} className="flex items-center gap-sm">
                      <Icon name="check_circle" className="text-[18px] text-terracotta shrink-0" />{' '}
                      <span className="font-body text-body-sm text-dark-on-surface">{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-olive-tint border border-border-crisp rounded-xl p-lg flex flex-col gap-md">
                <div className="flex items-center justify-between gap-sm">
                  <h3 className="font-body text-title-md text-charcoal">Bu Hafta Sonu Kontenjanları</h3>
                  <span className="font-label text-label-sm text-olive tabular-nums">Güncel</span>
                </div>
                <div className="flex flex-col gap-sm">
                  {weekendQuotas.map((q) => (
                    <div key={q.id} className="bg-ivory border border-border-crisp rounded-lg px-md py-sm flex items-center justify-between gap-sm">
                      <span className="font-body text-body-sm text-charcoal">{q.label}</span>{' '}
                      <span className={cx('font-label text-label-sm tabular-nums', q.tone === 'olive' ? 'text-olive' : 'text-light-primary')}>{q.remaining_label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-ivory border border-border-crisp rounded-xl p-xl lg:p-3xl flex flex-col gap-2xl">
              {profile.disabled && <p className="font-body text-body-sm text-light-on-surface-muted">Yönetici oturumunda başvuru yapılamaz.</p>}
              <form id="volunteer-form" hidden={successMessage !== null} onSubmit={handleSubmit}>
                <fieldset disabled={profile.disabled} className="min-w-0 flex flex-col gap-2xl disabled:opacity-50">
                <fieldset className="flex flex-col gap-lg">
                  <legend className="font-title text-title-lg text-charcoal mb-md">1. Hangi Alanda Destek Olmak İstersin?</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                    {data.roles.map((r) => {
                      const active = r.id === role?.id
                      return (
                        <button
                          key={r.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setRoleId(r.id)}
                          className={cx(
                            'role-option text-left rounded-lg border p-md flex items-center gap-md transition-colors duration-state-change',
                            active ? 'border-charcoal bg-olive-tint' : 'border-border-crisp bg-alabaster hover:border-light-outline-strong',
                          )}
                        >
                          <span
                            className={cx(
                              'inline-flex items-center justify-center w-xl h-xl rounded-full shrink-0',
                              active ? 'bg-charcoal text-ivory' : 'bg-ivory border border-border-crisp text-olive',
                            )}
                          >
                            <Icon name={r.icon} className="text-[18px]" />
                          </span>
                          <div className="flex flex-col">
                            <span className="font-label text-label-lg text-charcoal">{r.title}</span>{' '}
                            <span className={cx('font-body text-body-sm', active ? 'text-charcoal' : 'text-light-on-surface-muted')}>{r.description}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
                <fieldset className="flex flex-col gap-lg">
                  <legend className="font-title text-title-lg text-charcoal mb-md">2. Uygun Olduğun Vardiya</legend>
                  <div className="flex flex-wrap gap-md">
                    {data.shifts.map((s) => (
                      <TogglePill
                        key={s.id}
                        active={s.id === shift?.id}
                        onClick={() => setShiftId(s.id)}
                        className="shift-pill rounded-full px-md py-sm transition-colors duration-state-change"
                      >
                        <span className="font-label text-label-md">{shiftLabel(s)}</span>
                      </TogglePill>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="flex flex-col gap-lg">
                  <legend className="font-title text-title-lg text-charcoal mb-md">3. İletişim ve Deneyim Bilgilerin</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                    <div className="flex flex-col gap-xs">
                      <label htmlFor="vol-name" className="font-label text-label-md text-charcoal">Ad Soyad</label>{' '}
                      <input id="vol-name" type="text" required maxLength={120} pattern=".*\S.*" placeholder="Örn. Zeynep Kaya" className={INPUT} readOnly={!!profile.name} value={profile.name || name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-xs">
                      <label htmlFor="vol-phone" className="font-label text-label-md text-charcoal">Telefon Numarası</label>{' '}
                      <input id="vol-phone" type="tel" required placeholder="05XX XXX XX XX" className={INPUT} readOnly={!!profile.phone} value={profile.phone || phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-xs">
                      <label htmlFor="vol-email" className="font-label text-label-md text-charcoal">E-posta Adresi</label>{' '}
                      <input id="vol-email" type="email" required placeholder="zeynep@ornek.com" className={INPUT} readOnly={!!profile.email} value={profile.email || email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-xs">
                      <label htmlFor="vol-exp" className="font-label text-label-md text-charcoal">Hayvan Bakım Deneyimin</label>{' '}
                      <select
                        id="vol-exp"
                        className="rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-md text-charcoal focus:border-charcoal focus:ring-0"
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                      >
                        {volunteerExperienceOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label htmlFor="vol-note" className="font-label text-label-md text-charcoal">Kısa Notun (İsteğe Bağlı)</label>{' '}
                    <textarea
                      id="vol-note"
                      rows={3}
                      placeholder="Özel bir yeteneğin, alerji durumun veya eklemek istediğin bir detay varsa paylaşabilirsin..."
                      className={INPUT}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                  <label className="flex items-start gap-sm cursor-pointer pt-xs">
                    <input
                      id="vol-consent"
                      type="checkbox"
                      required
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-xs rounded-sm border-border-crisp text-charcoal focus:ring-charcoal"
                    />{' '}
                    <span className="font-body text-body-sm text-light-on-surface-muted">
                      Barınak güvenlik kurallarını okudum; oryantasyon eğitimi sonrasında gönüllü faaliyetlere katılmayı onaylıyorum.
                    </span>
                  </label>
                </fieldset>
                <div className="pt-xl border-t border-border-crisp flex flex-col sm:flex-row sm:items-center justify-between gap-lg">
                  <span className="font-body text-body-sm text-light-on-surface-muted">Başvurun aynı gün gönüllü koordinatörümüzce incelenir.</span>{' '}
                  <button
                    type="submit"
                    className="group inline-flex items-center justify-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-xl py-md transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal shrink-0"
                  >
                    <span className="font-label text-label-lg">Gönüllü Başvurusunu Gönder</span>{' '}
                    <Icon name="arrow_forward" className="text-[18px] transition-transform duration-state-change group-hover:translate-x-xs" />
                  </button>
                </div>
                </fieldset>
              </form>
              <div id="volunteer-success" hidden={successMessage === null} className="bg-olive-tint border border-olive rounded-xl p-xl flex flex-col gap-md">
                <div className="flex items-center gap-sm">
                  <span className="inline-flex items-center justify-center w-xl h-xl rounded-full bg-olive text-ivory shrink-0">
                    <Icon name="check" className="text-[18px]" />
                  </span>
                  <h2 className="font-headline text-headline-md text-charcoal">Gönüllü Başvurun Alındı!</h2>
                </div>
                <p id="success-message" className="font-body text-body-md text-charcoal text-pretty">{successMessage}</p>
                <div className="flex flex-wrap items-center justify-between gap-md pt-sm border-t border-light-outline-strong">
                  <span className="font-label text-label-md text-olive tabular-nums">Başvuru No: #{applicationId}</span>{' '}
                  <Link to="/dostlarimiz" className="inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
                    <span className="font-label text-label-lg">Dostlarımızı Keşfet</span>{' '}
                    <Icon name="arrow_forward" className="text-[16px]" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      {sms.modal}
      <Footer volunteerCurrent />
    </PageContainer>
  )
}

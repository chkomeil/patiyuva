import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AdoptionStatusCard } from '../components/adoptions/AdoptionStatusCard'
import { StaffLoginModal } from '../components/adoptions/StaffLoginModal'
import { Icon } from '../components/common/Icon'
import { TogglePill } from '../components/common/TogglePill'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { findAnimal, usePatiData } from '../context/DataContext'
import { trackingDemoPhones } from '../data/mock'
import { cx } from '../lib/format'
import { api, showError, verifySms, logout } from '../api/client'
import type { TrackingCategory, TrackingRecord } from '../types'

type CategoryFilter = TrackingCategory | 'all'

const CATEGORIES: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'adoption', label: 'Sahiplenme Talepleri' },
  { value: 'volunteer', label: 'Gönüllü Başvuruları' },
  { value: 'donation', label: 'Bağış & Katkı Geçmişi' },
  { value: 'visit', label: 'Ziyaret Randevuları' },
]

export function AdoptionTrackingPage() {
  const { data, currentUser } = usePatiData()
  const citizen = currentUser?.role === 'citizen'
  const [input, setInput] = useState('')
  const [requested, setRequested] = useState('')
  const [code, setCode] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [staffPhone, setStaffPhone] = useState('')
  const phone = citizen ? currentUser.phone : staffPhone
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [staffOpen, setStaffOpen] = useState(false)
  const [records, setRecords] = useState<TrackingRecord[]>([])
  const [query, setQuery] = useState(0)
  useEffect(() => {
    if (!currentUser || !phone) return
    let active = true
    api<TrackingRecord[]>(citizen ? '/me/requests' : '/tracking?phone=' + encodeURIComponent(phone))
      .then(rows => { if (active) setRecords(rows) })
      .catch(error => { if (active) showError(error) })
    return () => { active = false }
  }, [phone, query, citizen, currentUser])
  const hasRecords = records.length > 0
  const matches = (c: TrackingCategory) => category === 'all' || c === category
  const visibleCount = records.filter((r) => matches(r.category)).length
  const countOf = (c: CategoryFilter) => (c === 'all' ? records.length : records.filter((r) => r.category === c).length)

  const send = async (value: string) => {
    if (busy) return
    if (currentUser) {
      setRecords([])
      setStaffPhone(value)
      setQuery(n => n + 1)
      return
    }
    setBusy(true)
    try {
      const result = await api<{demo_code: string}>('/auth/sms/request', 'POST', {phone: value})
      setRequested(value)
      setDemoCode(result.demo_code)
      setCode(result.demo_code)
      await new Promise(resolve => window.setTimeout(resolve, 900))
      await verifySms(value, result.demo_code)
      setRequested('')
      setCode('')
      setDemoCode('')
    } catch (error) { showError(error) }
    finally { setBusy(false) }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!requested) return send(input)
    if (busy) return
    setBusy(true)
    try {
      await verifySms(requested, code)
      setRequested('')
      setDemoCode('')
      setCode('')
    } catch (error) { showError(error) }
    finally { setBusy(false) }
  }

  const badge = `${visibleCount} kayıt gösteriliyor`

  return (
    <PageContainer title="Başvuru ve Katkı Takip — PatiYuva">
      <Navbar trackingCurrent onStaffLogin={() => setStaffOpen(true)} />
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-md lg:px-xl pt-xl pb-3xl flex flex-col gap-2xl">
          <section
            aria-labelledby="tracking-heading"
            className="bg-ivory border border-border-crisp rounded-xl p-xl lg:p-2xl grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-xl items-center"
          >
            <div className="flex flex-col gap-md">
              <div className="inline-flex items-center gap-xs self-start rounded-full bg-olive-tint text-charcoal px-md py-xs">
                <Icon name="phone_iphone" className="text-[16px]" />{' '}
                <span className="font-label text-label-sm">Üyeliksiz & Şifresiz Sorgulama</span>
              </div>
              <h1 id="tracking-heading" className="font-headline text-headline-lg-mobile lg:text-display-lg text-charcoal text-balance">
                Başvuru ve Katkılarını Takip Et
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-muted text-pretty">
                Sahiplenme, gönüllülük veya destek formlarında paylaştığın telefon numaranı yaz; tüm taleplerinin durumunu, barınak ekibimizin yanıtlarını ve katkı geçmişini tek yerden gör.
              </p>
            </div>
            <div className="bg-alabaster border border-border-crisp rounded-xl p-lg flex flex-col gap-md">
              {citizen ? (
                <div className="flex flex-col gap-sm">
                  <span className="font-label text-label-lg text-charcoal">{phone} ile oturum açık</span>
                  <button type="button" className="font-label text-label-md text-light-primary" onClick={logout}>Çıkış yap</button>
                </div>
              ) : <>
              {requested && (
                <div role="status" className="rounded-lg bg-ivory border border-border-crisp p-md flex flex-col gap-xs">
                  <span className="font-label text-label-md text-olive">PatiYuva • SMS önizlemesi</span>
                  <span className="font-body text-body-md text-charcoal">{requested} için doğrulama kodun <strong>{demoCode}</strong>. Kod 5 dakika geçerli.</span>
                </div>
              )}
              <form id="lookup-form" className="flex flex-col gap-sm" onSubmit={handleSubmit}>
                <label htmlFor="phone-lookup-input" className="font-label text-label-md text-charcoal">{requested ? 'SMS doğrulama kodu' : 'Telefon Numaran'}</label>
                <div className="flex flex-col sm:flex-row gap-sm">
                  <input
                    id="phone-lookup-input"
                    type="tel"
                    autoComplete={requested ? 'one-time-code' : 'tel'}
                    maxLength={requested ? 6 : 40}
                    disabled={busy}
                    placeholder={requested ? '6 haneli kod' : '05XX XXX XX XX'}
                    required
                    className="flex-1 rounded-full bg-ivory border border-border-crisp px-lg py-sm font-body text-body-md text-charcoal placeholder:text-light-on-surface-muted focus:border-charcoal focus:ring-0 tabular-nums"
                    value={requested ? code : input}
                    onChange={(e) => requested ? setCode(e.target.value.replace(/\D/g, '')) : setInput(e.target.value)}
                  />{' '}
                  <button disabled={busy} type="submit" className="inline-flex items-center justify-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-xl py-sm transition-colors duration-state-change shrink-0">
                    <Icon name="search" className="text-[18px]" />{' '}
                    <span className="font-label text-label-lg">{busy ? 'Bekleyin…' : currentUser ? 'Sorgula' : requested ? 'Doğrula' : 'Giriş yap'}</span>
                  </button>
                </div>
              </form>
              <div className="flex flex-wrap items-center gap-xs pt-xs border-t border-border-crisp">
                {requested ? <>
                  <button type="button" disabled={busy} onClick={() => setRequested('')}>Numarayı değiştir</button>
                  <button type="button" disabled={busy} onClick={() => send(requested)}>Yeni kod al</button>
                </> : <>
                <span className="font-body text-body-sm text-light-on-surface-muted">Hızlı dene:</span>
                {trackingDemoPhones.map((d) => (
                  <button
                    disabled={busy}
                    key={d.phone}
                    type="button"
                    onClick={() => {
                      setInput(d.phone)
                      void send(d.phone)
                    }}
                    className={cx(
                      'demo-phone-btn rounded-full bg-ivory border border-border-crisp hover:border-charcoal px-sm py-xs font-label text-label-sm tabular-nums transition-colors duration-state-change',
                      d.registered ? 'text-charcoal' : 'text-light-on-surface-muted',
                    )}
                  >
                    {d.label}
                  </button>
                ))}
                </>}
              </div>
              </>}
            </div>
          </section>

          {currentUser && phone && <section id="results-section" aria-label="Talep ve Katkı Sonuçları" className="flex flex-col gap-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <h2 className="font-headline text-headline-md text-charcoal">
                  <span id="queried-phone-label" className="tabular-nums">{phone}</span> Numarasına Ait Kayıtlar
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-muted">Kategorilere göre filtreleyerek yanıtları ve geçmiş katkıları inceleyebilirsin.</p>
              </div>
              <span id="total-records-badge" className="font-label text-label-md text-olive tabular-nums">{badge}</span>
            </div>
            <div className="flex flex-wrap items-center gap-sm" role="tablist" aria-label="Kayıt kategorileri">
              {CATEGORIES.map((c) => (
                <TogglePill
                  key={c.value}
                  role="tab"
                  aria="selected"
                  active={category === c.value}
                  onClick={() => setCategory(c.value)}
                  className="cat-tab rounded-full px-lg py-sm transition-colors duration-state-change"
                  inactiveClassName="bg-ivory border border-border-crisp hover:border-light-outline-strong text-charcoal"
                >
                  <span className="font-label text-label-md">
                    {c.label} ({countOf(c.value)})
                  </span>
                </TogglePill>
              ))}
            </div>
            <div id="records-list" className="flex flex-col gap-lg" hidden={visibleCount === 0}>
              {records.map((r) => (
                <AdoptionStatusCard key={r.id} record={r} hidden={!matches(r.category)} getAnimal={(id) => findAnimal(data.animals, id)} />
              ))}
            </div>
            <div id="empty-state" hidden={visibleCount > 0} className="bg-ivory border border-border-crisp rounded-xl p-2xl flex flex-col items-center text-center gap-md">
              <span className="inline-flex items-center justify-center w-3xl h-3xl rounded-full bg-olive-tint text-charcoal">
                <Icon name="inbox" className="text-[28px]" />
              </span>
              <div className="flex flex-col gap-xs max-w-md">
                <h3 id="empty-title" className="font-headline text-headline-md text-charcoal">
                  {hasRecords ? 'Bu Kategoride Henüz Kaydınız Yok' : 'Henüz Başvuru veya Katkı Kaydınız Yok'}
                </h3>
                <p id="empty-desc" className="font-body text-body-md text-light-on-surface-muted text-pretty">
                  {hasRecords
                    ? 'Seçtiğin kategoriye ait bir başvuru veya randevu bulunmuyor. Diğer sekmelere geçebilir veya yeni bir talep oluşturabilirsin.'
                    : 'Bu telefon numarasıyla eşleşen bir talep veya destek geçmişi bulunamadı. Yeni bir başvuru oluşturarak hemen başlayabilirsin.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-sm pt-sm">
                <Link to="/dostlarimiz" className="inline-flex items-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change">
                  <span className="font-label text-label-lg">Dostlarımızı Keşfet</span>
                </Link>{' '}
                <Link to="/gonullu-basvuru" className="inline-flex items-center gap-xs rounded-full bg-alabaster border border-border-crisp hover:border-charcoal text-charcoal px-lg py-sm transition-colors duration-state-change">
                  <span className="font-label text-label-lg">Gönüllü Ol</span>
                </Link>{' '}
                <Link to="/acil-destek" className="inline-flex items-center gap-xs rounded-full bg-alabaster border border-border-crisp hover:border-charcoal text-charcoal px-lg py-sm transition-colors duration-state-change">
                  <span className="font-label text-label-lg">Acil Destek Ol</span>
                </Link>
              </div>
            </div>
          </section>}
        </div>
      </main>
      <Footer />
      <StaffLoginModal open={staffOpen} onClose={() => setStaffOpen(false)} />
    </PageContainer>
  )
}

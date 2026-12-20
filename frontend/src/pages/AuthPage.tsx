import { login, showError } from '../api/client'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/common/Icon'
import { AuthHeader } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { usePatiData } from '../context/DataContext'

const PORTAL_FEATURES = [
  { icon: 'assignment_turned_in', tone: 'text-terracotta', title: 'Talep Görüntüleme ve Sonuçlandırma', text: 'Sahiplenme, gönüllülük ve ziyaret başvurularını yanıtlayın.' },
  { icon: 'pets', tone: 'text-olive-tint', title: 'Yeni Dost Ekleme ve Durum Güncelleme', text: 'Barınağa yeni gelen dostlarımızı dakikalar içinde yayınlayın.' },
  { icon: 'star', tone: 'text-ochre', title: 'Ayın Hayvanını Seçme', text: 'Ana sayfada öne çıkarılacak dostumuzu tek tıkla belirleyin.' },
]


export function AuthPage() {
  const navigate = useNavigate()
  const { currentUser } = usePatiData()
  const [email, setEmail] = useState(import.meta.env.VITE_DEMO_STAFF_ID ?? '')
  const [password, setPassword] = useState(import.meta.env.VITE_DEMO_STAFF_PASSWORD ?? '')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [forgotOpen, setForgotOpen] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      await login(email, password, remember)
      navigate('/barinak-paneli')
    } catch (error) { showError(error) }
  }

  return (
    <PageContainer title="Personel Girişi — PatiYuva" minHeightClassName="min-h-screen">
      <AuthHeader />
      <main className="flex-1 flex items-start justify-center px-md lg:px-xl py-2xl">
        <div className="w-full max-w-[980px] grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] bg-ivory border border-border-crisp rounded-xl overflow-hidden">
          <div className="bg-charcoal text-ivory p-xl lg:p-2xl flex flex-col justify-between gap-xl">
            <div className="flex flex-col gap-md">
              <span className="inline-flex items-center gap-xs self-start rounded-full bg-olive-tint text-charcoal px-md py-xs">
                <Icon name="verified_user" className="text-[15px]" />{' '}
                <span className="font-label text-label-sm">Yetkili Personel Portalı</span>
              </span>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-ivory text-balance">Barınak Yönetim ve Değerlendirme Paneli</h1>
              <p className="font-body text-body-md text-dark-on-surface-muted text-pretty">
                Yalnızca belediye barınak veterinerleri ve koordinatörleri içindir. Tek ekrandan tüm sahiplenme ve gönüllü süreçlerini yönetin.
              </p>
            </div>
            <ul className="flex flex-col gap-md">
              {PORTAL_FEATURES.map((f) => (
                <li key={f.title} className="flex items-start gap-sm">
                  <Icon name={f.icon} className={`text-[20px] ${f.tone} shrink-0 mt-xs`} />
                  <div className="flex flex-col">
                    <span className="font-label text-label-lg text-ivory">{f.title}</span>{' '}
                    <span className="font-body text-body-sm text-dark-on-surface-muted">{f.text}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline p-md flex items-center justify-between gap-md">
              <span className="font-body text-body-sm text-dark-on-surface">Vatandaş veya gönüllü müsünüz?</span>{' '}
              <Link to="/basvuru-takip" className="inline-flex items-center gap-xs text-olive-tint hover:text-ivory transition-colors duration-state-change shrink-0">
                <span className="font-label text-label-md">Numara ile Takip</span>{' '}
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>
          </div>
          <div className="p-xl lg:p-2xl flex flex-col justify-center gap-xl">
            <div className="flex flex-col gap-xs">
              <h2 className="font-headline text-headline-md text-charcoal">Personel Girişi</h2>
              <p className="font-body text-body-md text-light-on-surface-muted">Kurumsal e-posta adresiniz veya personel sicil numaranız ile oturum açın.</p>
            </div>
            <form id="staff-login-form" className="flex flex-col gap-lg" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-xs">
                <label htmlFor="staff-email" className="font-label text-label-md text-charcoal">Personel E-posta veya Sicil No</label>
                <div className="relative">
                  <Icon name="badge" className="text-[18px] text-light-on-surface-muted absolute left-md top-1/2 -translate-y-1/2 pointer-events-none" />{' '}
                  <input
                    id="staff-email"
                    type="text"
                    required
                    placeholder="ad.soyad@patiyuva.bel.tr"
                    className="w-full rounded-lg bg-alabaster border border-border-crisp pl-2xl pr-md py-sm font-body text-body-md text-charcoal placeholder:text-light-on-surface-muted focus:border-charcoal focus:ring-0"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between gap-sm">
                  <label htmlFor="staff-password" className="font-label text-label-md text-charcoal">Şifre</label>{' '}
                  <button type="button" id="forgot-trigger" onClick={() => setForgotOpen((v) => !v)} className="text-light-primary hover:text-charcoal transition-colors duration-state-change">
                    <span className="font-label text-label-sm">Şifremi Unuttum</span>
                  </button>
                </div>
                <div className="relative">
                  <Icon name="lock" className="text-[18px] text-light-on-surface-muted absolute left-md top-1/2 -translate-y-1/2 pointer-events-none" />{' '}
                  <input
                    id="staff-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    className="w-full rounded-lg bg-alabaster border border-border-crisp pl-2xl pr-2xl py-sm font-body text-body-md text-charcoal placeholder:text-light-on-surface-muted focus:border-charcoal focus:ring-0"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />{' '}
                  <button
                    type="button"
                    id="toggle-password"
                    aria-label="Şifreyi göster veya gizle"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-md top-1/2 -translate-y-1/2 text-light-on-surface-muted hover:text-charcoal transition-colors duration-state-change"
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-md">
                <label className="inline-flex items-center gap-sm cursor-pointer">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded-sm border-border-crisp text-charcoal focus:ring-charcoal" />{' '}
                  <span className="font-body text-body-sm text-light-on-surface-muted">Bu cihazda oturumu açık tut</span>
                </label>
              </div>
              <div id="forgot-notice" hidden={!forgotOpen} className="rounded-lg bg-olive-tint border border-border-crisp p-md flex items-center gap-sm">
                <Icon name="info" className="text-[18px] text-olive shrink-0" />{' '}
                <span className="font-body text-body-sm text-charcoal">Şifre sıfırlama bağlantısı için Bilgi İşlem Koordinatörlüğü (#1042) ile iletişime geçin.</span>
              </div>
              <Link
                to="/barinak-paneli"
                onClick={e => { e.preventDefault(); e.currentTarget.closest('form')?.requestSubmit() }}
                className="w-full inline-flex items-center justify-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-xl py-md transition-colors duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
              >
                <Icon name="login" className="text-[18px]" />{' '}
                <span className="font-label text-label-lg">Panele Giriş Yap</span>
              </Link>
            </form>
            <div className="pt-md border-t border-border-crisp flex items-center justify-between gap-md">
              <span className="font-body text-body-sm text-light-on-surface-muted">Örnek Demo: {currentUser?.title ?? 'Sistem Yöneticisi'}</span>{' '}
              <Link to="/barinak-paneli" onClick={e => {
                if (!currentUser || currentUser.role === 'citizen') {
                  e.preventDefault()
                  document.querySelector<HTMLFormElement>('#staff-login-form')?.requestSubmit()
                }
              }} className="inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
                <span className="font-label text-label-md">Panele Doğrudan Geç</span>{' '}
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>
          </div>
        </div>
      </main>
    </PageContainer>
  )
}

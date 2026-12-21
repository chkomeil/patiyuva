import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { AnimalCard } from '../components/animals/AnimalCard'
import { AnimalGrid } from '../components/animals/AnimalGrid'
import { AnimalNameLink, animalPath } from '../components/animals/AnimalNameLink'
import { FilterBar, type FilterOption } from '../components/common/FilterBar'
import { Icon } from '../components/common/Icon'
import { StatusBadge } from '../components/common/StatusBadge'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { PageLoader } from '../components/layout/PageLoader'
import { ShelterMap } from '../components/shelters/ShelterMap'
import { SupportCard } from '../components/supports/SupportCard'
import { featuredAnimal, findAnimal, listedAnimals, publishedSupports, usePatiData } from '../context/DataContext'
import { PageReadyContext } from '../context/PageReadyContext'
import { heroStats, homeTestimonial, homeVolunteerSlots, processSteps, visitBanner } from '../data/mock'
import { ageGroup, animalStatusMeta } from '../lib/format'
import { initPawTrails } from '../lib/pawTrail'
import type { AgeGroup, Species } from '../types'

type SpeciesFilter = Species | 'all'
type StatusFilter = 'all' | 'available' | 'treatment'

const SPECIES_OPTIONS: FilterOption<SpeciesFilter>[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'dog', label: 'Köpek' },
  { value: 'cat', label: 'Kedi' },
]

const SELECT = 'rounded-full bg-alabaster border border-border-crisp text-charcoal font-label text-label-md pl-md pr-xl py-sm focus:border-charcoal focus:ring-0'

// The loading screen is shown once per app session (on the first home page visit)
let loaderShown = false

export function HomePage() {
  const { data } = usePatiData()
  const [showLoader] = useState(() => !loaderShown)
  const [ready, setReady] = useState(loaderShown)
  const videoRef = useRef<HTMLVideoElement>(null)
  const heroRef = useRef<HTMLElement>(null)

  const [species, setSpecies] = useState<SpeciesFilter>('all')
  const [age, setAge] = useState<AgeGroup | 'all'>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    loaderShown = true
  }, [])

  // Paw trails start after the loading screen
  useEffect(() => {
    if (!ready || !heroRef.current) return
    return initPawTrails(heroRef.current)
  }, [ready])

  // Hero video stops at its end and restarts whenever the user scrolls afterward.
  useEffect(() => {
    const video = videoRef.current
    if (!ready || !video) return
    let stoppedAtEnd = false
    const playFromStart = () => {
      stoppedAtEnd = false
      try {
        video.currentTime = 0
      } catch {
        /* not seekable yet */
      }
      video.play().catch(() => {
        stoppedAtEnd = true
      })
    }
    const onEnded = () => {
      stoppedAtEnd = true
    }
    const onScroll = () => {
      if (stoppedAtEnd) playFromStart()
    }
    video.loop = false
    video.preload = 'auto'
    video.addEventListener('ended', onEnded)
    window.addEventListener('scroll', onScroll, { passive: true })
    playFromStart()
    return () => {
      video.removeEventListener('ended', onEnded)
      window.removeEventListener('scroll', onScroll)
    }
  }, [ready])

  const listed = useMemo(() => listedAnimals(data.animals), [data.animals])
  const featured = featuredAnimal(data.animals)
  const supports = publishedSupports(data.supports).slice(0, 3)
  const avatars = heroStats.waiting.avatarIds.map((id) => findAnimal(data.animals, id)).filter((a) => !!a)

  const q = query.trim().toLocaleLowerCase('tr')
  const isVisible = (a: (typeof listed)[number]) =>
    (species === 'all' || a.species === species) &&
    (age === 'all' || ageGroup(a.age_months) === age) &&
    (status === 'all' || (status === 'treatment' ? a.status === 'under_treatment' : a.status === 'available')) &&
    (!q || `${a.name} ${a.breed}`.toLocaleLowerCase('tr').includes(q))
  const visibleCount = listed.filter(isVisible).length

  return (
    <PageReadyContext.Provider value={ready}>
      <PageContainer title="PatiYuva — Belediye Hayvan Barınağı ve Sahiplendirme Platformu">
        <Navbar />
        <main className="flex-1">
          <div className="max-w-[1280px] mx-auto px-md lg:px-xl pt-lg pb-2xl lg:pt-lg lg:pb-3xl flex flex-col gap-3xl">
            {/* Hero */}
            <section ref={heroRef} aria-labelledby="hero-heading" className="relative flex flex-col items-center -mb-md">
              <svg className="paw-trail paw-trail--left" data-paw-trail="" data-paw-dir="down" viewBox="0 0 180 290" aria-hidden="true" focusable="false">
                <path d="M150 6 C50 40 170 130 96 160 S14 250 34 284" />
              </svg>{' '}
              <svg className="paw-trail paw-trail--right" data-paw-trail="" data-paw-dir="up" viewBox="0 0 180 290" aria-hidden="true" focusable="false">
                <path d="M30 6 C130 40 10 130 84 160 S166 250 146 284" />
              </svg>
              <div className="flex flex-col items-center text-center max-w-5xl mx-auto relative z-10 mb-[28px]">
                <h1
                  id="hero-heading"
                  data-motion="type"
                  className="font-display text-[44px] sm:text-[66px] lg:text-[92px] leading-none tracking-tight font-bold text-charcoal text-balance"
                >
                  Dostlarımız İçin
                  <br />
                  Sıcak Bir Yuva
                </h1>
              </div>
              <div data-motion="off" className="hero-strip w-full grid grid-cols-1 md:grid-cols-[1fr_1.5fr_1fr] rounded-xl border border-border-crisp relative z-20">
                <div className="relative bg-olive-tint text-charcoal px-xl py-2xl flex flex-col items-center justify-center text-center gap-sm rounded-none md:rounded-l-xl">
                  <div className="hero-fig hero-fig--photo pointer-events-none z-20" style={{ '--fig-w': '260px', '--fig-y': '48px' } as CSSProperties}>
                    <img src={heroStats.photos.left.url} alt={heroStats.photos.left.alt} className="w-full h-auto block" />
                  </div>
                  <div className="relative z-10 flex items-center gap-sm">
                    <span
                      className="font-headline text-[32px] leading-[39px] lg:text-[41px] lg:leading-[48px] tracking-[-0.75px] font-semibold text-charcoal tabular-nums"
                      data-count-up=""
                    >
                      {heroStats.waiting.value}
                    </span>
                    <div className="flex items-center -space-x-2">
                      {avatars.map((a) => (
                        <img key={a.id} src={a.photos[0]?.url} alt={a.name} className="w-[37px] h-[37px] rounded-full object-cover border-2 border-ivory" />
                      ))}{' '}
                      <span className="w-[37px] h-[37px] rounded-full bg-charcoal text-ivory inline-flex items-center justify-center font-label text-[14px] font-semibold border-2 border-ivory">
                        +
                      </span>
                    </div>
                  </div>
                  <p className="relative z-10 font-body text-[15px] leading-[21px] text-charcoal max-w-[276px]">{heroStats.waiting.label}</p>
                </div>
                <div className="relative order-first md:order-none bg-charcoal text-ivory px-xl py-2xl flex flex-col items-center justify-center text-center gap-md rounded-t-xl md:rounded-none">
                  <div className="hero-fig hero-fig--video aspect-[4/3] pointer-events-none z-20 bg-transparent" style={{ '--fig-w': '640px', '--fig-y': '145px' } as CSSProperties}>
                    <video
                      ref={videoRef}
                      data-kopek-video=""
                      muted
                      playsInline
                      preload="none"
                      aria-label={heroStats.video.label}
                      className="w-full h-full object-cover object-bottom bg-transparent"
                    >
                      {heroStats.video.sources.map((s) => (
                        <source key={s.src} src={s.src} type={s.type} />
                      ))}
                    </video>
                  </div>
                  <p
                    data-motion="blur-in"
                    className="relative z-10 font-body text-[20px] leading-[26px] md:text-[22px] md:leading-[29px] tracking-[-0.2px] font-semibold text-ivory"
                  >
                    Güvenli ve Şeffaf
                    <br />
                    Sahiplendirme
                  </p>
                  <Link
                    to="/dostlarimiz"
                    className="btn-vip relative z-10 group inline-flex items-center gap-sm rounded-full text-charcoal pl-lg pr-xs py-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ivory focus-visible:ring-offset-2 focus-visible:ring-offset-charcoal"
                  >
                    <span className="btn-vip__label font-label text-[16px] leading-[23px] font-semibold">Dostlarımızı Keşfet</span>{' '}
                    <span className="btn-vip__icon inline-flex items-center justify-center w-[37px] h-[37px] rounded-full text-charcoal">
                      <Icon name="arrow_forward" className="text-[18px]" />
                    </span>
                  </Link>
                </div>
                <div className="relative bg-olive-tint text-charcoal px-xl py-2xl flex flex-col items-center justify-center text-center gap-sm rounded-b-xl md:rounded-bl-none md:rounded-r-xl max-md:border-t max-md:border-charcoal/15">
                  <div className="hero-fig hero-fig--photo pointer-events-none z-20" style={{ '--fig-w': '260px', '--fig-y': '49px' } as CSSProperties}>
                    <img src={heroStats.photos.right.url} alt={heroStats.photos.right.alt} className="w-full h-auto block" />
                  </div>
                  <div className="relative z-10 flex items-center gap-xs">
                    <span
                      className="font-headline text-[32px] leading-[39px] lg:text-[41px] lg:leading-[48px] tracking-[-0.75px] font-semibold text-charcoal tabular-nums"
                      data-count-up=""
                    >
                      {heroStats.adoptions.value}
                    </span>{' '}
                    <Icon name="star" filled className="text-[28px] text-terracotta" />
                  </div>
                  <p className="relative z-10 font-body text-[15px] leading-[21px] text-charcoal max-w-[276px]">{heroStats.adoptions.label}</p>
                </div>
              </div>
            </section>

            {/* Discovery grid */}
            <section id="dostlarimiz" aria-labelledby="discovery-heading" className="flex flex-col gap-xl">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 id="discovery-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">Yuva Bekleyen Dostlarımız</h2>
                  <p className="font-body text-body-md text-light-on-surface-muted">Tüm sağlık kontrolleri belediye veteriner hekimlerimizce düzenli olarak yapılmaktadır.</p>
                </div>
                <span id="results-count" className="font-label text-label-md text-light-on-surface-muted tabular-nums">
                  {visibleCount} dostumuz listeleniyor
                </span>
              </div>
              <div className="bg-ivory border border-border-crisp rounded-lg p-md flex flex-col lg:flex-row lg:items-center justify-between gap-md">
                <FilterBar
                  options={SPECIES_OPTIONS}
                  value={species}
                  onChange={setSpecies}
                  ariaLabel="Tür filtresi"
                  pillClassName="species-toggle inline-flex items-center rounded-full px-lg py-sm transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
                  labelClassName="font-label text-label-md"
                />
                <div className="flex flex-wrap items-center gap-sm">
                  <label htmlFor="age-filter" className="sr-only">Yaş</label>{' '}
                  <select id="age-filter" className={SELECT} value={age} onChange={(e) => setAge(e.target.value as AgeGroup | 'all')}>
                    <option value="all">Yaş: Tümü</option>
                    <option value="young">0–1 Yaş</option>
                    <option value="adult">2–3 Yaş</option>
                    <option value="senior">4+ Yaş</option>
                  </select>{' '}
                  <label htmlFor="status-filter" className="sr-only">Durum</label>{' '}
                  <select id="status-filter" className={SELECT} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
                    <option value="all">Durum: Tümü</option>
                    <option value="available">Sahiplenilebilir</option>
                    <option value="treatment">Tedavide</option>
                  </select>
                  <form id="animal-search-form" role="search" className="relative flex items-center w-full sm:w-[220px]" onSubmit={(e) => e.preventDefault()}>
                    <input
                      id="search-input-01"
                      type="search"
                      aria-label="İsim veya ırk ara"
                      placeholder="İsim veya ırk ara..."
                      className="w-full rounded-full bg-alabaster border border-border-crisp text-charcoal placeholder:text-light-on-surface-muted font-body text-body-sm pl-md pr-2xl py-sm focus:border-charcoal focus:ring-0"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />{' '}
                    <button type="submit" aria-label="Ara" className="absolute right-md inline-flex items-center text-light-on-surface-muted hover:text-charcoal">
                      <Icon name="search" className="text-[18px]" />
                    </button>
                  </form>
                </div>
              </div>
              <AnimalGrid id="animal-grid">
                {listed.map((a) => (
                  <AnimalCard key={a.id} animal={a} hidden={!isVisible(a)} />
                ))}
              </AnimalGrid>
            </section>

            {/* Featured friend */}
            {featured && (
              <section
                aria-labelledby="featured-friend-heading"
                className="bg-olive-tint border border-border-crisp rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] items-stretch"
              >
                <div className="relative min-h-[280px] bg-light-surface-container-low">
                  <img src={featured.photos[0]?.url} alt={featured.photos[0]?.alt ?? featured.name} className="w-full h-full object-cover" />
                  <StatusBadge tone="star" icon="star" label="Haftanın Öne Çıkan Dostu" />
                </div>
                <div className="p-xl lg:p-2xl flex flex-col justify-between gap-lg">
                  <div className="flex flex-col gap-md">
                    <div className="flex items-center justify-between gap-sm">
                      <h2 id="featured-friend-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">
                        <AnimalNameLink id={featured.id} name={featured.name} /> ile Tanışın
                      </h2>
                      <span className="inline-flex items-center rounded-full bg-olive text-ivory px-md py-xs shrink-0">
                        <span className="font-label text-label-sm">{animalStatusMeta[featured.status].label}</span>
                      </span>
                    </div>
                    <p className="font-body text-body-md text-charcoal text-pretty">{featured.description}</p>
                    {featured.caretaker_note && (
                      <div className="bg-ivory border border-border-crisp rounded-lg p-md flex items-center gap-md">
                        <Icon name="format_quote" className="text-[20px] text-olive shrink-0" />
                        <p className="font-body text-body-sm text-charcoal">
                          “{featured.caretaker_note.text}” — {featured.caretaker_note.author}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-md pt-md border-t border-light-outline-strong">
                    <Link to="/dostlarimiz" className="inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
                      <span className="font-label text-label-lg">Tüm Dostlarımızı Gör</span>{' '}
                      <Icon name="arrow_forward" className="text-[16px]" />
                    </Link>{' '}
                    <Link
                      to={animalPath(featured.id)}
                      className="group inline-flex items-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change"
                    >
                      <span className="font-label text-label-lg">{featured.name}’u İncele</span>{' '}
                      <Icon name="arrow_forward" className="text-[16px] transition-transform duration-state-change group-hover:translate-x-xs" />
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Process */}
            <section id="surec" aria-labelledby="process-heading" className="flex flex-col gap-xl pt-lg border-t border-border-crisp">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 id="process-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">Sahiplenme Süreci Nasıl İşler?</h2>
                  <p className="font-body text-body-md text-light-on-surface-muted">Şeffaf, güvenli ve veteriner hekim onaylı 4 adımda yeni dostunuzla buluşun.</p>
                </div>
                <span className="font-label text-label-md text-olive">Ortalama Süre: 2–3 Gün</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg items-stretch">
                {processSteps.map((step) => (
                  <div key={step.title} className="bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md">
                    <span className="inline-flex items-center justify-center w-2xl h-2xl rounded-full bg-olive-tint text-charcoal">
                      <Icon name={step.icon} className="text-[22px]" />
                    </span>
                    <div className="flex flex-col gap-xs">
                      <h3 className="font-body text-title-md text-charcoal">{step.title}</h3>
                      <p className="font-body text-body-sm text-light-on-surface-muted text-pretty">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-charcoal text-ivory rounded-xl p-xl flex flex-col md:flex-row md:items-center justify-between gap-lg">
                <div className="flex items-start sm:items-center gap-md">
                  <span className="inline-flex items-center justify-center w-2xl h-2xl rounded-full bg-dark-surface-container-low text-olive-tint shrink-0">
                    <Icon name="calendar_month" className="text-[22px]" />
                  </span>
                  <div className="flex flex-col gap-xs">
                    <h3 className="font-title text-title-lg text-ivory">{visitBanner.title}</h3>
                    <p className="font-body text-body-sm text-dark-on-surface-muted">{visitBanner.text}</p>
                  </div>
                </div>
                <Link
                  to="/hayvan"
                  className="group inline-flex items-center justify-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change shrink-0"
                >
                  <span className="font-label text-label-lg">Ziyaret Randevusu Al</span>{' '}
                  <Icon name="arrow_forward" className="text-[16px] transition-transform duration-state-change group-hover:translate-x-xs" />
                </Link>
              </div>
            </section>

            {/* Urgent support */}
            <section id="acil-destek" aria-labelledby="urgent-heading" className="flex flex-col gap-lg pt-lg border-t border-border-crisp">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 id="urgent-heading" className="font-headline text-headline-md text-charcoal">Acil Destek Bildirimleri</h2>
                  <p className="font-body text-body-md text-light-on-surface-muted">Barınağımızın güncel mama ve klinik ihtiyaçlarına doğrudan katkı sağlayabilirsiniz.</p>
                </div>
                <Link to="/acil-destek" className="group inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
                  <span className="font-label text-label-lg">Tüm İhtiyaçları Gör</span>{' '}
                  <Icon name="arrow_forward" className="text-[18px] transition-transform duration-state-change group-hover:translate-x-xs" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
                {supports.map((s) => (
                  <SupportCard key={s.id} support={s} />
                ))}
              </div>
            </section>

            {/* Volunteering & happy tails */}
            <section aria-label="Gönüllülük ve Mutlu Sonlar" className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-lg items-stretch">
              <div className="bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col justify-between gap-lg">
                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-md text-olive">Gönüllü Takvimi</span>
                  <h2 className="font-headline text-headline-md text-charcoal">Hafta Sonu Pati Gönüllüsü Ol</h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted">
                    Sahiplendiremesen bile yürüyüşlere ve sosyalleşme saatlerine katılarak dostlarımıza destek olabilirsin.
                  </p>
                </div>
                <div className="flex flex-col gap-sm">
                  {homeVolunteerSlots.map((slot) => (
                    <div key={slot.id} className="flex items-center justify-between gap-md rounded-lg bg-alabaster border border-border-crisp px-md py-sm">
                      <div className="flex items-center gap-sm">
                        <Icon name={slot.icon ?? 'pets'} className="text-[18px] text-olive" />{' '}
                        <span className="font-label text-label-lg text-charcoal">{slot.label}</span>
                      </div>
                      <span className="font-label text-label-sm text-light-primary tabular-nums">{slot.remaining_label}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-end pt-md border-t border-border-crisp">
                  <Link to="/gonullu-basvuru" className="inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
                    <span className="font-label text-label-lg">Gönüllü Başvurusu Yap</span>{' '}
                    <Icon name="arrow_forward" className="text-[16px]" />
                  </Link>
                </div>
              </div>
              <div className="bg-olive-tint border border-border-crisp rounded-xl p-xl flex flex-col justify-between gap-lg">
                <div className="flex items-center justify-between gap-md">
                  <div className="flex items-center -space-x-2">
                    {data.tails.slice(0, 3).map((t) => (
                      <img key={t.id} src={t.photo} alt={t.animal_name} className="w-2xl h-2xl rounded-full object-cover border-2 border-ivory" />
                    ))}
                  </div>
                  <span className="font-label text-label-md text-charcoal tabular-nums">Bu ay {data.settings.monthly_adoptions} yeni yuva</span>
                </div>
                <p className="font-body text-body-md text-charcoal text-pretty">“{homeTestimonial.quote}”</p>
                <div className="flex items-center justify-between gap-md pt-md border-t border-light-outline-strong">
                  <span className="font-label text-label-sm text-charcoal">— {homeTestimonial.author}</span>{' '}
                  <Link to="/dostlarimiz" className="inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
                    <span className="font-label text-label-lg">Dostlarımızı Keşfet</span>{' '}
                    <Icon name="arrow_forward" className="text-[16px]" />
                  </Link>
                </div>
              </div>
            </section>

            {/* Shelters map */}
            <section id="barinaklar" aria-labelledby="shelters-heading" className="flex flex-col gap-lg pt-lg border-t border-border-crisp">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-olive">Barınak Noktalarımız</span>
                <h2 id="shelters-heading" className="font-headline text-headline-md text-charcoal">İzmir’deki Barınaklarımız</h2>
                <p className="font-body text-body-md text-light-on-surface-muted">Şehrin farklı mahallelerindeki barınaklarımızı haritada gör, sana en yakın olanı ziyaret et.</p>
              </div>
              <ShelterMap shelters={data.shelters} />
            </section>
          </div>
        </main>
        <Footer />
      </PageContainer>
      {showLoader && <PageLoader heroRef={heroRef} videoRef={videoRef} onDone={() => setReady(true)} />}
    </PageReadyContext.Provider>
  )
}

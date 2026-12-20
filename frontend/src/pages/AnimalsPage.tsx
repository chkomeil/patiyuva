import { useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShowcaseAnimalCard } from '../components/animals/AnimalCard'
import { AnimalGrid } from '../components/animals/AnimalGrid'
import { AnimalNameLink, animalPath } from '../components/animals/AnimalNameLink'
import { QuickViewModal } from '../components/animals/QuickViewModal'
import { SpotlightCard } from '../components/animals/SpotlightCard'
import { EmptyState } from '../components/common/EmptyState'
import { FilterBar, type FilterOption } from '../components/common/FilterBar'
import { Icon } from '../components/common/Icon'
import { StatusBadge } from '../components/common/StatusBadge'
import { TogglePill } from '../components/common/TogglePill'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { ShelterFinder, type ShelterSelection } from '../components/shelters/ShelterFinder'
import { findAnimal, listedAnimals, usePatiData } from '../context/DataContext'
import { lifestyleOptions } from '../data/mock'
import { animalStatusMeta, cx, searchText } from '../lib/format'
import type { Animal, Lifestyle, Species } from '../types'

type SpeciesFilter = Species | 'all'
type StatusFilter = 'all' | 'available' | 'under_treatment'

const SPECIES_OPTIONS: FilterOption<SpeciesFilter>[] = [
  { value: 'all', label: 'Tümü', icon: <Icon name="pets" className="text-[16px]" /> },
  { value: 'dog', label: 'Köpekler' },
  { value: 'cat', label: 'Kediler' },
]

const PILL_INACTIVE = 'bg-alabaster border border-border-crisp hover:border-light-outline-strong text-charcoal'

export function AnimalsPage() {
  const { data } = usePatiData()
  const listed = useMemo(() => listedAnimals(data.animals), [data.animals])

  const [lifestyle, setLifestyle] = useState<Lifestyle | 'all'>('all')
  const [species, setSpecies] = useState<SpeciesFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set())
  const [onlyShortlist, setOnlyShortlist] = useState(false)
  const [quickView, setQuickView] = useState<Animal | null>(null)
  const [selection, setSelection] = useState<ShelterSelection | null>(null)
  const shelterSectionRef = useRef<HTMLElement>(null)

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const q = query.trim().toLocaleLowerCase('tr')
  const isVisible = (a: Animal) =>
    (lifestyle === 'all' || a.lifestyles.includes(lifestyle)) &&
    (species === 'all' || a.species === species) &&
    (status === 'all' || a.status === status) &&
    (!q || searchText(a).includes(q)) &&
    (!onlyShortlist || favorites.has(a.id))
  const visibleCount = listed.filter(isVisible).length
  const isMatch = (a: Animal) => lifestyle !== 'all' && a.lifestyles.includes(lifestyle)

  const shelterAnimals = selection ? listed.filter((a) => a.shelter_id === selection.shelter.id) : []
  const story = data.story
  const storyAnimal = findAnimal(data.animals, story.animal_id)

  const renderCard = (a: Animal, hidden = false) => (
    <ShowcaseAnimalCard
      key={a.id}
      animal={a}
      hidden={hidden}
      favorite={favorites.has(a.id)}
      matched={isMatch(a)}
      onToggleFavorite={toggleFavorite}
      onQuickView={setQuickView}
    />
  )

  const scrollToShelter = () => shelterSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <PageContainer title="Dostlarımız — PatiYuva Belediye Hayvan Barınağı">
      <Navbar current="animals" />
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-md lg:px-xl pt-xl pb-3xl flex flex-col gap-3xl">
          {/* Matchmaker + spotlight */}
          <section aria-labelledby="matchmaker-heading" className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-xl items-stretch">
            <div className="bg-ivory border border-border-crisp rounded-xl p-xl lg:p-2xl flex flex-col justify-between gap-lg">
              <div className="flex flex-col gap-md">
                <div className="inline-flex items-center gap-xs self-start rounded-full bg-olive-tint text-charcoal px-md py-xs">
                  <Icon name="auto_awesome" className="text-[16px]" />{' '}
                  <span className="font-label text-label-sm">Yaşam Tarzına Göre Eşleştir</span>
                </div>
                <h1 id="matchmaker-heading" className="font-headline text-headline-lg-mobile lg:text-display-lg text-charcoal text-balance">
                  Sana En Yakın Dostunu Keşfet
                </h1>
                <p className="font-body text-body-lg text-light-on-surface-muted max-w-prose text-pretty">
                  Sadece türe göre değil; evine, günlük ritmine ve enerjine uyum sağlayacak barınak dostlarımızı seçtik. Bir yaşam tarzı seç, uyumlu dostların öne çıksın.
                </p>
              </div>
              <div className="flex flex-col gap-sm">
                <span className="font-label text-label-md text-light-on-surface-muted">Ev ve Yaşam Ritmin:</span>
                <div className="flex flex-wrap gap-sm" role="group" aria-label="Yaşam tarzı filtresi">
                  <TogglePill
                    active={lifestyle === 'all'}
                    onClick={() => setLifestyle('all')}
                    className="lifestyle-pill inline-flex items-center gap-xs rounded-full px-md py-sm transition-colors duration-state-change"
                    inactiveClassName={PILL_INACTIVE}
                  >
                    <Icon name="apps" className="text-[16px]" />{' '}
                    <span className="font-label text-label-md">Hepsini Göster</span>
                  </TogglePill>
                  {lifestyleOptions.map((o) => (
                    <TogglePill
                      key={o.value}
                      active={lifestyle === o.value}
                      onClick={() => setLifestyle(o.value)}
                      className="lifestyle-pill inline-flex items-center gap-xs rounded-full px-md py-sm transition-colors duration-state-change"
                      inactiveClassName={PILL_INACTIVE}
                    >
                      <Icon name={o.icon} className="text-[16px] text-olive" />{' '}
                      <span className="font-label text-label-md">{o.label}</span>
                    </TogglePill>
                  ))}
                </div>
              </div>
              <ShelterFinder shelters={data.shelters} onSelect={setSelection} onShowResults={scrollToShelter} />
            </div>
            <SpotlightCard animals={listed} />
          </section>

          {/* Animals of the selected shelter */}
          <section
            ref={shelterSectionRef}
            id="barinak-dostlari"
            aria-labelledby="shelter-animals-heading"
            className="flex flex-col gap-lg scroll-mt-[96px]"
            hidden={!selection}
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <span id="shelter-animals-district" className="font-label text-label-md text-olive">{selection?.shelter.district}</span>
                <h2 id="shelter-animals-heading" className="font-headline text-headline-md text-charcoal">
                  {selection ? `${selection.shelter.name} Dostları` : 'Barınaktaki Dostlar'}
                </h2>
                <p id="shelter-animals-meta" className="font-body text-body-md text-light-on-surface-muted">
                  {selection &&
                    selection.shelter.address +
                      (selection.distanceKm != null ? ` • Sana yaklaşık ${selection.distanceKm.toFixed(1).replace('.', ',')} km uzakta` : '')}
                </p>
              </div>
            </div>
            {shelterAnimals.length > 0 && <AnimalGrid id="shelter-animals-grid">{shelterAnimals.map((a) => renderCard(a))}</AnimalGrid>}
            {shelterAnimals.length === 0 && (
              <EmptyState
                icon="pets"
                className="bg-ivory border border-dashed border-light-outline-strong rounded-xl p-xl flex flex-col items-center text-center gap-sm"
                iconClassName="text-[32px] text-olive"
              >
                <p className="font-body text-body-md text-light-on-surface-muted">Bu barınaktaki dostlarımız yakında burada listelenecek.</p>
              </EmptyState>
            )}
          </section>

          {/* Story of the week */}
          {storyAnimal && (
            <section aria-labelledby="story-heading" className="bg-ivory border border-border-crisp rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] items-stretch">
              <div className="relative min-h-[280px] bg-light-surface-container-low">
                <img src={storyAnimal.photos[0]?.url} alt={`Haftanın hikayesi ${storyAnimal.name}`} className="w-full h-full object-cover" />
                <StatusBadge tone="star" icon="favorite" label="Haftanın Hikayesi" />
              </div>
              <div className="p-xl lg:p-2xl flex flex-col justify-between gap-lg">
                <div className="flex flex-col gap-md">
                  <div className="flex items-center justify-between gap-sm">
                    <h2 id="story-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">
                      <AnimalNameLink id={storyAnimal.id} name={storyAnimal.name} />
                      {story.title.startsWith(storyAnimal.name) ? story.title.slice(storyAnimal.name.length) : ` — ${story.title}`}
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-olive text-ivory px-md py-xs">
                      <span className="font-label text-label-sm">{animalStatusMeta[storyAnimal.status].label}</span>
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-muted text-pretty">{story.summary}</p>
                  <div className="bg-alabaster border border-border-crisp rounded-lg p-md flex items-center gap-md">
                    <Icon name="format_quote" className="text-[20px] text-olive shrink-0 mt-xs" />
                    <div className="flex flex-col gap-xs">
                      <p className="font-body text-body-sm text-charcoal">“{story.note}”</p>
                      <span className="font-label text-label-sm text-light-on-surface-muted">— {story.author}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md pt-md border-t border-border-crisp">
                  <div className="flex flex-wrap gap-sm">
                    {story.badges.map((b) => (
                      <span key={b.label} className="inline-flex items-center gap-xs rounded-full bg-light-surface-container-low text-charcoal px-sm py-xs">
                        <Icon name={b.icon} className="text-[14px] text-olive" />{' '}
                        <span className="font-label text-label-sm">{b.label}</span>
                      </span>
                    ))}
                  </div>
                  <Link
                    to={animalPath(storyAnimal.id)}
                    className="group inline-flex items-center justify-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change shrink-0"
                  >
                    <span className="font-label text-label-lg">{storyAnimal.name}’u İncele</span>{' '}
                    <Icon name="arrow_forward" className="text-[16px] transition-transform duration-state-change group-hover:translate-x-xs" />
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Showcase */}
          <section id="vitrin" aria-labelledby="vitrin-heading" className="flex flex-col gap-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <h2 id="vitrin-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">Yuva Bekleyen Tüm Dostlarımız</h2>
                <p className="font-body text-body-md text-light-on-surface-muted">Beğendiğin dostları kalp simgesiyle tanışma listene ekleyip hızlıca karşılaştırabilirsin.</p>
              </div>
              <div className="flex items-center gap-md">
                <button
                  id="shortlist-filter-btn"
                  type="button"
                  aria-pressed={onlyShortlist}
                  onClick={() => setOnlyShortlist((v) => !v)}
                  className={cx(
                    'inline-flex items-center gap-xs rounded-full border border-border-crisp hover:border-light-outline-strong px-md py-sm transition-colors duration-state-change',
                    onlyShortlist ? 'bg-charcoal text-ivory' : 'bg-ivory text-charcoal',
                  )}
                >
                  <Icon name="favorite" filled className="text-[16px] text-terracotta" />{' '}
                  <span className="font-label text-label-md">
                    Tanışma Listem (<span id="shortlist-count" className="tabular-nums">{favorites.size}</span>)
                  </span>
                </button>{' '}
                <span id="results-count" className="font-label text-label-md text-light-on-surface-muted tabular-nums">
                  {visibleCount} dostumuz listeleniyor
                </span>
              </div>
            </div>
            <div className="bg-ivory border border-border-crisp rounded-xl p-md lg:p-lg flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-md">
              <FilterBar
                options={SPECIES_OPTIONS}
                value={species}
                onChange={setSpecies}
                ariaLabel="Tür filtresi"
                pillClassName="species-toggle inline-flex items-center gap-xs rounded-full px-lg py-sm transition-colors duration-state-change"
                labelClassName="font-label text-label-lg"
              />
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-sm flex-1 lg:justify-end">
                <select
                  id="status-filter"
                  aria-label="Durum filtresi"
                  className="rounded-full bg-alabaster border border-border-crisp text-charcoal font-label text-label-md px-md py-sm focus:border-charcoal focus:ring-0"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StatusFilter)}
                >
                  <option value="all">Durum: Tümü</option>
                  <option value="available">Sahiplenilebilir</option>
                  <option value="under_treatment">Tedavide</option>
                </select>
                <form
                  id="animal-search-form"
                  className="flex items-center bg-alabaster border border-border-crisp rounded-full px-md py-xs gap-sm focus-within:border-charcoal min-w-[240px]"
                  onSubmit={(e) => e.preventDefault()}
                >
                  <Icon name="search" className="text-[18px] text-light-on-surface-muted" />{' '}
                  <input
                    id="search-input-dostlar"
                    type="search"
                    placeholder="İsim veya karakter ara..."
                    aria-label="Dostlarımız arasında ara"
                    className="w-full bg-transparent border-none p-0 font-body text-body-md text-charcoal placeholder:text-light-on-surface-muted focus:ring-0 focus:outline-none"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </form>
              </div>
            </div>
            <AnimalGrid id="animals-grid">{listed.map((a) => renderCard(a, !isVisible(a)))}</AnimalGrid>
          </section>

          {/* Happy tails */}
          <section aria-labelledby="happy-tails-heading" className="bg-olive-tint border border-border-crisp rounded-xl p-xl lg:p-2xl flex flex-col gap-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-olive">Mutlu Sonlar</span>
                <h2 id="happy-tails-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">Yuvasına Kavuşan Dostlarımız</h2>
              </div>
              <span className="font-body text-body-sm text-charcoal tabular-nums">Bu ay {data.settings.monthly_adoptions} dostumuz yeni ailesiyle buluştu</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
              {data.tails.map((t) => (
                <div key={t.id} className="bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md">
                  <div className="flex items-center gap-md">
                    <img src={t.photo} alt={t.animal_name} className="w-3xl h-3xl rounded-full object-cover border border-border-crisp shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-body text-title-md text-charcoal">
                        {t.animal_name} & {t.family}
                      </span>{' '}
                      <span className="font-body text-body-sm text-light-on-surface-muted">{t.adopted_when} sahiplenildi</span>
                    </div>
                  </div>
                  <p className="font-body text-body-sm text-charcoal text-pretty">“{t.quote}”</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
      <QuickViewModal animal={quickView} onClose={() => setQuickView(null)} />
    </PageContainer>
  )
}

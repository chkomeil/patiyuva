import { Link, Navigate, useParams } from 'react-router-dom'
import { PhotoGallery } from '../components/animals/PhotoGallery'
import { VaccinationTimeline } from '../components/animals/VaccinationTimeline'
import { AdoptionForm, type AdoptionFormValues } from '../components/adoptions/AdoptionForm'
import { Icon } from '../components/common/Icon'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { createRequest, findAnimal, usePatiData } from '../context/DataContext'
import { ageLabel, genderLabel, vaccineLabel, weightLabel } from '../lib/format'

/** Animal shown when the URL has no id (same as the original page) */
const DEFAULT_ANIMAL_ID = 'poyraz'

export function AnimalDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, update } = usePatiData()
  const animal = findAnimal(data.animals, (id ?? DEFAULT_ANIMAL_ID).toLowerCase())

  if (!animal) return <Navigate to="/dostlarimiz" replace />

  // Without an id the page keeps its original static wording
  const hasId = !!id
  const storyHeading = hasId ? `${animal.name} — Hikayesi` : `${animal.name}’ın Hikayesi`
  const reasonLabel = hasId ? `Neden ${animal.name} için Sahiplenme Başvurusu Yapıyorsunuz?` : `Neden ${animal.name}’ı Sahiplenmek İstiyorsunuz?`
  const photos = hasId ? animal.photos.map((p) => ({ ...p, alt: animal.name, thumb_alt: animal.name })) : animal.photos

  const facts = [
    { label: 'Aşı Durumu', value: vaccineLabel[animal.vaccine_status], className: 'p-md border-b sm:border-b-0 border-r border-border-crisp flex flex-col gap-xs', tone: 'text-olive' },
    { label: 'Kısırlaştırma', value: animal.is_neutered ? 'Yapıldı' : 'Yapılmadı', className: 'p-md border-b sm:border-b-0 sm:border-r border-border-crisp flex flex-col gap-xs', tone: 'text-charcoal' },
    { label: 'Karakter', value: animal.character, className: 'p-md border-r border-border-crisp flex flex-col gap-xs', tone: 'text-charcoal' },
    { label: 'Ev Uyumu', value: animal.home_fit, className: 'p-md flex flex-col gap-xs', tone: 'text-charcoal' },
  ]

  const handleAdoption = (values: AdoptionFormValues) => {
    update('requests', (prev) => [
      createRequest({
        type: 'adoption',
        applicant: values.name,
        phone: values.phone,
        animal_id: animal.id,
        target: `${animal.name} (${animal.breed})`,
      }),
      ...prev,
    ])
  }

  return (
    <PageContainer title={`${animal.name} — Hayvan Detay ve Sahiplenme Başvurusu | PatiYuva`}>
      <Navbar variant="solid" highlighted="animals" />
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-md lg:px-xl py-xl lg:py-2xl flex flex-col gap-xl">
          <div className="flex flex-wrap items-center justify-between gap-md pb-md border-b border-border-crisp">
            <Link
              to="/dostlarimiz"
              className="group inline-flex items-center gap-sm text-charcoal hover:text-light-primary transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal rounded-sm"
            >
              <Icon name="arrow_back" className="text-[18px] transition-transform duration-state-change group-hover:-translate-x-xs" />{' '}
              <span className="font-label text-label-lg">Tüm Dostlarımıza Dön</span>
            </Link>
            <div className="flex items-center gap-sm text-light-on-surface-muted">
              <span className="font-label text-label-sm">Dostlarımız</span> <span aria-hidden="true">/</span>{' '}
              <span id="breadcrumb-name" className="font-label text-label-sm text-charcoal">{animal.name}</span> <span aria-hidden="true">•</span>{' '}
              <span id="breadcrumb-code" className="font-label text-label-sm tabular-nums">Kayıt #{animal.code}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2xl lg:gap-xl items-start">
            <div className="lg:col-span-7 flex flex-col gap-xl">
              <PhotoGallery key={animal.id} animal={{ ...animal, photos }} />
              <section aria-labelledby="animal-name-heading" className="flex flex-col gap-lg">
                <div className="flex flex-col gap-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-md">
                    <h1 id="animal-name-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">{animal.name}</h1>
                    <span className="font-label text-label-md text-light-on-surface-muted">{animal.location_label}</span>
                  </div>
                  <p id="detail-subtitle" className="font-body text-body-lg text-light-on-surface-muted">
                    {[animal.breed, genderLabel[animal.gender], ageLabel(animal.age_months), weightLabel(animal.weight_kg)].join(' • ')}
                  </p>
                </div>
                <div className="bg-ivory border border-border-crisp rounded-lg grid grid-cols-2 sm:grid-cols-4">
                  {facts.map((f) => (
                    <div key={f.label} className={f.className}>
                      <span className="font-label text-label-sm text-light-on-surface-muted">{f.label}</span>{' '}
                      <span className={`font-label text-label-lg ${f.tone}`}>{f.value}</span>
                    </div>
                  ))}
                </div>
              </section>
              <section aria-labelledby="story-heading" className="flex flex-col gap-md">
                <h2 id="story-heading" className="font-headline text-headline-md text-charcoal">{storyHeading}</h2>
                <div id="detail-story" className="flex flex-col gap-md max-w-prose">
                  {animal.story.map((p, i) => (
                    <p key={i} className={`font-body text-body-md ${i === 0 ? 'text-charcoal' : 'text-light-on-surface-muted'} text-pretty`}>
                      {p}
                    </p>
                  ))}
                </div>
              </section>
              <VaccinationTimeline records={animal.vaccinations} />
            </div>
            <aside className="lg:col-span-5 flex flex-col gap-md lg:sticky lg:top-[100px]">
              <AdoptionForm key={animal.id} animal={animal} reasonLabel={reasonLabel} onSubmit={handleAdoption} />
              <div className="px-sm flex items-start gap-sm text-light-on-surface-muted">
                <Icon name="info" className="text-[18px] shrink-0" />
                <p className="font-body text-body-sm">Tüm sahiplendirme işlemleri ücretsizdir. Ön onay sonrasında barınağımızda tanışma görüşmesi düzenlenir.</p>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </PageContainer>
  )
}

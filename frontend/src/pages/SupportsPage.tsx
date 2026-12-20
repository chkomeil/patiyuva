import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/common/Icon'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { DonationForm, type DonationValues } from '../components/supports/DonationForm'
import { SupportCard } from '../components/supports/SupportCard'
import { UrgentBanner } from '../components/supports/UrgentBanner'
import { createRequest, publishedSupports, usePatiData } from '../context/DataContext'
import { money, quantityLabel } from '../lib/format'

export function SupportsPage() {
  const { campaignId } = useParams<{ campaignId: string }>()
  const { data, update } = usePatiData()
  const published = publishedSupports(data.supports)
  // Unknown or missing id → the featured campaign (or the first published one)
  const support =
    published.find((s) => s.id === campaignId) ?? published.find((s) => s.is_featured) ?? published[0] ?? data.supports[0]

  if (!support) {
    return (
      <PageContainer title="Acil Destek | PatiYuva">
        <Navbar variant="solid" current="supports" />
        <main className="flex-1" />
        <Footer />
      </PageContainer>
    )
  }

  const others = published.filter((s) => s.id !== support.id)

  const handleDonation = (v: DonationValues) => {
    update('requests', (prev) => [
      createRequest({
        type: 'contribution',
        applicant: v.anonymous ? 'İsimsiz Destekçi' : v.donor_name,
        phone: v.donor_email,
        campaign_id: support.id,
        quantity: v.quantity,
        target: `${support.title} — ${quantityLabel(support, v.quantity)}`,
      }),
      ...prev,
    ])
  }

  return (
    <PageContainer title={`${support.title} — Acil Destek | PatiYuva`}>
      <Navbar variant="solid" current="supports" />
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-md lg:px-xl py-xl lg:py-2xl flex flex-col gap-xl">
          <div className="flex flex-wrap items-center justify-between gap-md pb-md border-b border-border-crisp">
            <Link
              to="/#acil-destek"
              className="group inline-flex items-center gap-sm text-charcoal hover:text-light-primary transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal rounded-sm"
            >
              <Icon name="arrow_back" className="text-[18px] transition-transform duration-state-change group-hover:-translate-x-xs" />{' '}
              <span className="font-label text-label-lg">Ana Sayfaya Dön</span>
            </Link>
            <div className="flex items-center gap-sm text-light-on-surface-muted">
              <span className="font-label text-label-sm">Acil Destek</span> <span aria-hidden="true">/</span>{' '}
              <span id="bc-title" className="font-label text-label-sm text-charcoal">{support.title}</span> <span aria-hidden="true">•</span>{' '}
              <span className="font-label text-label-sm tabular-nums" id="bc-code">Kampanya #{support.code}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2xl lg:gap-xl items-start">
            <div className="lg:col-span-7 flex flex-col gap-xl">
              <UrgentBanner support={support} />
              <section aria-labelledby="need-heading" className="flex flex-col gap-md">
                <h2 id="need-heading" className="font-headline text-headline-md text-charcoal">Bu Destek Neden Kritik?</h2>
                <div className="flex flex-col gap-md max-w-prose">
                  <p id="camp-story-1" className="font-body text-body-md text-charcoal text-pretty">{support.description}</p>
                  <p id="camp-story-2" className="font-body text-body-md text-light-on-surface-muted text-pretty">{support.details}</p>
                </div>
              </section>
              <section aria-labelledby="transparency-heading" className="bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md">
                <h2 id="transparency-heading" className="font-title text-title-lg text-charcoal">Şeffaf Kullanım & Teslimat Planı</h2>
                <div className="flex flex-col divide-y divide-border-crisp">
                  <div className="py-sm flex items-center justify-between gap-md">
                    <div className="flex items-center gap-sm">
                      <Icon name="inventory_2" className="text-[18px] text-olive" />{' '}
                      <span className="font-body text-body-md text-charcoal" id="camp-item">{support.item}</span>
                    </div>
                    <span className="font-label text-label-md text-charcoal tabular-nums" id="camp-item-price">{money(support.unit_price)}</span>
                  </div>
                  <div className="py-sm flex items-center justify-between gap-md">
                    <div className="flex items-center gap-sm">
                      <Icon name="local_shipping" className="text-[18px] text-olive" />{' '}
                      <span className="font-body text-body-md text-charcoal" id="camp-delivery">{support.delivery}</span>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface-muted" id="camp-delivery-time">{support.delivery_time}</span>
                  </div>
                  <div className="py-sm flex items-center justify-between gap-md">
                    <div className="flex items-center gap-sm">
                      <Icon name="receipt_long" className="text-[18px] text-olive" />{' '}
                      <span className="font-body text-body-md text-charcoal">Resmi Teslimat Tutanağı & E-posta Bildirimi</span>
                    </div>
                    <span className="font-label text-label-md text-olive">Otomatik</span>
                  </div>
                </div>
              </section>
              <section aria-labelledby="other-campaigns-heading" className="flex flex-col gap-md">
                <h2 id="other-campaigns-heading" className="font-title text-title-lg text-charcoal">Diğer Acil Kampanyalar</h2>
                <div id="other-campaigns" className="grid grid-cols-1 sm:grid-cols-2 gap-md items-stretch">
                  {others.map((o) => (
                    <SupportCard key={o.id} support={o} />
                  ))}
                </div>
              </section>
            </div>
            <aside className="lg:col-span-5 flex flex-col gap-md lg:sticky lg:top-[100px]">
              <DonationForm key={support.id} support={support} onSubmit={handleDonation} />
              <div className="bg-charcoal text-ivory rounded-lg p-lg flex flex-col gap-xs">
                <div className="flex items-center gap-sm">
                  <Icon name="verified_user" className="text-[18px] text-ochre" />{' '}
                  <span className="font-label text-label-lg text-ivory">%100 Şeffaf Belediye Denetimi</span>
                </div>
                <p className="font-body text-body-sm text-dark-on-surface-muted text-pretty">
                  Tüm mama ve klinik destekleri resmi barınak tutanağı ile kayıt altına alınır ve e-posta ile belgelendirilir.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </PageContainer>
  )
}

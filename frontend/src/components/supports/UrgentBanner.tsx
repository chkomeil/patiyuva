import { campaignPercent, collectedLabel, longDate, urgencyMeta } from '../../lib/format'
import type { SupportNotification } from '../../types'
import { ProgressBar } from '../common/ProgressBar'
import { StatusBadge } from '../common/StatusBadge'

/** Campaign hero image + title + progress summary on the support detail page */
export function UrgentBanner({ support }: { support: SupportNotification }) {
  const meta = urgencyMeta[support.urgency]
  const pct = campaignPercent(support)
  return (
    <>
      <div className="relative aspect-[16/9] bg-light-surface-container-low border border-border-crisp rounded-lg overflow-hidden">
        <img id="camp-img" src={support.image} alt={support.image_alt} className="w-full h-full object-cover" />
        <StatusBadge tone={meta.tone} icon={meta.icon} label={meta.tag} labelId="camp-tag" />
      </div>
      <section aria-labelledby="campaign-heading" className="flex flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <h1 id="campaign-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal text-balance">
            {support.title}
          </h1>
          <p id="camp-subtitle" className="font-body text-body-lg text-light-on-surface-muted">{support.subtitle}</p>
        </div>
        <div className="bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md">
          <div className="flex items-baseline justify-between gap-md">
            <div className="flex items-baseline gap-sm">
              <span id="camp-count" className="font-headline text-headline-md text-charcoal tabular-nums">
                {support.collected_amount} / {support.target_amount} {support.unit}
              </span>{' '}
              <span className="font-body text-body-sm text-light-on-surface-muted">tamamlandı</span>
            </div>
            <span id="camp-pct" className="font-body text-title-md text-charcoal tabular-nums">%{pct}</span>
          </div>
          <ProgressBar key={support.id} percent={pct} fillId="camp-bar" fillClassName={`h-full ${meta.bar} rounded-full`} />
          <div className="grid grid-cols-3 pt-sm border-t border-border-crisp gap-md">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-light-on-surface-muted">Toplanan</span>{' '}
              <span className="font-label text-label-lg text-charcoal tabular-nums" id="camp-collected">{collectedLabel(support)}</span>
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-light-on-surface-muted">Kalan İhtiyaç</span>{' '}
              <span className="font-label text-label-lg text-terracotta-hover tabular-nums" id="camp-remaining">
                {Math.max(0, support.target_amount - support.collected_amount)} {support.unit}
              </span>
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-light-on-surface-muted">Hedef Tarih</span>{' '}
              <span className="font-label text-label-lg text-charcoal tabular-nums" id="camp-deadline">{longDate(support.deadline)}</span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

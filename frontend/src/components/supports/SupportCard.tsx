import { Link } from 'react-router-dom'
import { campaignPercent, urgencyMeta } from '../../lib/format'
import type { SupportNotification } from '../../types'
import { ProgressBar } from '../common/ProgressBar'

export const supportPath = (id: string) => `/acil-destek/${encodeURIComponent(id)}`

/** Clickable urgent-need card (whole card is a link via .card-link) */
export function SupportCard({ support }: { support: SupportNotification }) {
  const meta = urgencyMeta[support.urgency]
  const pct = campaignPercent(support)
  return (
    <article className="card-hover relative bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md justify-between">
      <header className="flex items-center justify-between gap-sm">
        <span className={`inline-flex items-center rounded-full ${meta.badge} px-sm py-xs`}>
          <span className="font-label text-label-sm">{meta.label}</span>
        </span>{' '}
        <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
          {support.collected_amount} / {support.target_amount} {support.unit}
        </span>
      </header>
      <h3 className="font-body text-title-md text-charcoal">
        <Link to={supportPath(support.id)} className="card-link">
          {support.title}
        </Link>
      </h3>
      <footer className="flex flex-col gap-xs">
        <ProgressBar percent={pct} fillClassName={`h-full ${meta.bar} rounded-full`} />
        <span className="font-body text-body-sm text-light-on-surface-muted tabular-nums">%{pct} tamamlandı</span>
      </footer>
    </article>
  )
}

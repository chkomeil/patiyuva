import { recordDate } from '../../lib/format'
import type { MedicalRecord } from '../../types'
import { Icon } from '../common/Icon'

/** "Veteriner Sağlık & Bakım Kaydı" list */
export function VaccinationTimeline({ records }: { records: MedicalRecord[] }) {
  return (
    <section aria-labelledby="medical-heading" className="bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md">
      <h2 id="medical-heading" className="font-title text-title-lg text-charcoal">Veteriner Sağlık & Bakım Kaydı</h2>
      <div className="flex flex-col divide-y divide-border-crisp">
        {records.map((r) => (
          <div key={r.id} className="py-sm flex items-center justify-between gap-md">
            <div className="flex items-center gap-sm">
              <Icon name={r.record_type === 'microchip' ? 'verified' : 'check_circle'} className="text-[18px] text-olive" />
              <span className="font-body text-body-md text-charcoal">{r.title}</span>
            </div>
            <span className="font-label text-label-md text-light-on-surface-muted tabular-nums">
              {r.record_type === 'microchip' ? r.notes : recordDate(r.date_administered)}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

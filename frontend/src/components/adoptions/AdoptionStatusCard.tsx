import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ageLabel, cx } from '../../lib/format'
import type { Animal, StaffResponse, TrackingRecord } from '../../types'
import { AnimalNameLink, animalPath } from '../animals/AnimalNameLink'
import { Icon } from '../common/Icon'

const CATEGORY_TAG = {
  adoption: { label: 'Sahiplenme Talebi', className: 'bg-olive-tint', iconClassName: '' },
  volunteer: { label: 'Gönüllü Başvurusu', className: 'bg-light-surface-container-low', iconClassName: 'text-olive' },
  visit: { label: 'Ziyaret Randevusu', className: 'bg-light-surface-container-low', iconClassName: 'text-olive' },
  donation: { label: 'Katkı Geçmişi', className: 'bg-terracotta-tint', iconClassName: 'text-light-primary' },
} as const

const STATUS_TONE = {
  success: 'bg-green-50 border-green-200 text-green-900',
  pending: 'bg-amber-50 border-amber-200 text-amber-900',
  rejected: 'bg-red-50 border-red-200 text-red-900',
} as const

function trackingResult(record: TrackingRecord) {
  const subject = record.category === 'visit' ? 'Ziyaret talebin'
    : record.category === 'donation' ? 'Katkın' : 'Başvurun'
  // The API also uses the pending tone for rejected and cancelled requests.
  switch (record.status_label.normalize('NFC').trim().toLocaleLowerCase('tr-TR')) {
    case 'reddedildi':
      return { title: `${subject} reddedildi`, tone: 'rejected', icon: 'cancel' } as const
    case 'iptal edildi':
      return { title: `${subject} iptal edildi`, tone: 'rejected', icon: 'cancel' } as const
    case 'onaylandı':
      return { title: `${subject} onaylandı`, tone: 'success', icon: 'check_circle' } as const
    case 'beklemede':
      return { title: `${subject} beklemede`, tone: 'pending', icon: 'schedule' } as const
    default:
      return { title: record.status_label, tone: record.status_tone, icon: record.status_icon }
  }
}

function ResponseBox({ response }: { response: StaffResponse }) {
  // Some older replies contain a literal question mark in the admin title.
  const author = response.author?.replace('Sistem Y?neticisi', 'Sistem Yöneticisi')
  return (
    <div className="bg-alabaster border border-border-crisp rounded-lg p-md flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <span className="inline-flex items-center gap-xs text-olive">
          <Icon name="mark_chat_read" className="text-[16px]" />{' '}
          <span className="font-label text-label-sm">{author}</span>
        </span>{' '}
        <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">{response.time}</span>
      </div>
      <p className="font-body text-body-sm text-charcoal text-pretty">“{response.message}”</p>
    </div>
  )
}

interface AdoptionStatusCardProps {
  record: TrackingRecord
  hidden?: boolean
  /** Resolves animal ids used by the record */
  getAnimal: (id: string) => Animal | undefined
}

/** One application / contribution on the "Başvuru Takip" page */
export function AdoptionStatusCard({ record, hidden, getAnimal }: AdoptionStatusCardProps) {
  const tag = CATEGORY_TAG[record.category]
  const result = trackingResult(record)
  const tagIcon = record.category === 'adoption' ? 'pets' : record.category === 'volunteer' ? 'volunteer_activism' : record.category === 'visit' ? 'event_available' : record.icon

  const header = (
    <header className="flex flex-col gap-md">
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <span className={cx('inline-flex items-center gap-xs rounded-full text-charcoal px-md py-xs', tag.className)}>
          <Icon name={tagIcon} className={cx('text-[15px]', tag.iconClassName)} />{' '}
          <span className="font-label text-label-sm">{tag.label}</span>
        </span>{' '}
        <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
          #{record.id} • {record.date_label}
        </span>
      </div>
      <h3 className={cx('flex items-center gap-sm rounded-lg border px-md py-sm font-title text-title-lg', STATUS_TONE[result.tone])}>
        <Icon name={result.icon} filled className="text-[24px] shrink-0" />
        {result.title}
      </h3>
    </header>
  )

  if (record.category === 'adoption') {
    const animal = getAnimal(record.animal_id)
    return (
      <article hidden={hidden} className="record-card bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col gap-lg">
        {header}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div className="flex items-center gap-md">
            <img src={animal?.photos[0]?.url} alt={animal?.name ?? ''} className="w-3xl h-3xl rounded-lg object-cover border border-border-crisp shrink-0" />
            <div className="flex flex-col gap-xs">
              <h3 className="font-title text-title-lg text-charcoal">
                {animal && (
                  <>
                    <AnimalNameLink id={animal.id} name={animal.name} /> ({animal.breed} • {ageLabel(animal.age_months)})
                  </>
                )}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-muted">{record.details}</p>
            </div>
          </div>
          <Link to={animalPath(record.animal_id)} className="inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change shrink-0">
            <span className="font-label text-label-lg">Dost Profilini Gör</span>{' '}
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
        {record.response && <ResponseBox response={record.response} />}
      </article>
    )
  }

  if (record.category === 'volunteer' || record.category === 'visit') {
    return (
      <article hidden={hidden} className="record-card bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col gap-lg">
        {header}
        <div className="flex flex-col gap-xs">
          <h3 className="font-title text-title-lg text-charcoal">{record.title}</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">{record.details}</p>
        </div>
        {record.response && <ResponseBox response={record.response} />}
      </article>
    )
  }

  const named = record.note_animal_ids.map((id) => getAnimal(id)).filter((a): a is Animal => !!a)
  return (
    <article hidden={hidden} className="record-card bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col gap-md">
      {header}
      <div className="flex flex-col gap-xs">
        <h3 className="font-body text-title-md text-charcoal">{record.title}</h3>
        <p className="font-body text-body-sm text-light-on-surface-muted">
          {named.map((a, i) => (
            <Fragment key={a.id}>
              {i > 0 && (i === named.length - 1 ? ' ve ' : ', ')}
              <AnimalNameLink id={a.id} name={a.name} />
            </Fragment>
          ))}
          {named.length > 0 && ' '}
          {record.note}
        </p>
      </div>
    </article>
  )
}

import { animalStatusMeta, cx, type StatusMeta } from '../../lib/format'
import type { AnimalStatus } from '../../types'

interface StatusBadgeProps {
  tone: StatusMeta['tone']
  icon: string
  label: string
  /** Position / layout classes, e.g. "absolute top-md left-md inline-flex items-center gap-xs z-10" */
  className?: string
  labelClassName?: string
  labelId?: string
}

/** Frosted "glass" tag floating on photos */
export function StatusBadge({
  tone,
  icon,
  label,
  className = 'absolute top-md left-md inline-flex items-center gap-xs z-10',
  labelClassName = 'font-label text-label-sm',
  labelId,
}: StatusBadgeProps) {
  return (
    <span className={cx('glass-tag', `glass-tag--${tone}`, className)}>
      <span className="glass-tag__icon" aria-hidden="true">
        <span className="material-symbols-outlined">{icon}</span>
      </span>
      <span id={labelId} className={labelClassName}>
        {label}
      </span>
    </span>
  )
}

/** Glass tag for an animal's adoption status */
export function AnimalStatusBadge({ status, className, labelId }: { status: AnimalStatus; className?: string; labelId?: string }) {
  const meta = animalStatusMeta[status]
  return <StatusBadge tone={meta.tone} icon={meta.icon} label={meta.label} className={className} labelId={labelId} />
}

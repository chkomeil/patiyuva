import { Link } from 'react-router-dom'
import { ageLabel, cx } from '../../lib/format'
import type { Animal } from '../../types'
import { Icon } from '../common/Icon'
import { AnimalStatusBadge, StatusBadge } from '../common/StatusBadge'
import { AnimalNameLink, animalPath } from './AnimalNameLink'

const CHIP = 'inline-flex items-center gap-xs rounded-full bg-alabaster border border-border-crisp px-sm py-xs text-charcoal'

function ProfileLink({ id }: { id: string }) {
  return (
    <Link to={animalPath(id)} className="group inline-flex items-center gap-xs text-charcoal hover:text-light-primary transition-colors duration-state-change">
      <span className="font-label text-label-lg">Profili İncele</span>
      <Icon name="arrow_forward" className="text-[16px] transition-transform duration-state-change group-hover:translate-x-xs" />
    </Link>
  )
}

interface AnimalCardProps {
  animal: Animal
  hidden?: boolean
}

/** Home page card: health chips + age */
export function AnimalCard({ animal, hidden }: AnimalCardProps) {
  const photo = animal.photos[0]
  return (
    <article
      hidden={hidden}
      className="animal-card bg-ivory border border-border-crisp rounded-lg overflow-hidden flex flex-col justify-between transition-colors duration-state-change ease-state-change hover:border-light-outline-strong"
    >
      <div className="relative aspect-[4/3] bg-light-surface-container-low overflow-hidden">
        <img src={photo?.url} alt={photo?.alt ?? animal.name} className="w-full h-full object-cover" />
        <AnimalStatusBadge status={animal.status} />
      </div>
      <div className="p-lg flex flex-col gap-md flex-1 justify-between">
        <div className="flex flex-col gap-md">
          <header className="flex items-baseline justify-between gap-sm">
            <h3 className="font-title text-title-lg text-charcoal">
              <AnimalNameLink id={animal.id} name={animal.name} />
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              {animal.breed_short ?? animal.breed} • {ageLabel(animal.age_months)}
            </p>
          </header>
          <div className="flex flex-wrap gap-sm">
            {animal.health_badges.map((b) => (
              <span key={b.label} className={CHIP}>
                <Icon name={b.icon} className={cx('text-[14px]', b.tone === 'ochre' ? 'text-ochre' : 'text-olive')} />
                <span className="font-label text-label-sm">{b.label}</span>
              </span>
            ))}
            <span className={CHIP}>
              <Icon name="schedule" className="text-[14px] text-light-on-surface-muted" />
              <span className="font-label text-label-sm tabular-nums">{ageLabel(animal.age_months)}</span>
            </span>
          </div>
        </div>
        <div className="pt-md border-t border-border-crisp flex items-center justify-between">
          <ProfileLink id={animal.id} />
        </div>
      </div>
    </article>
  )
}

interface ShowcaseAnimalCardProps {
  animal: Animal
  hidden?: boolean
  favorite: boolean
  /** "Senin İçin Uygun" badge (selected lifestyle matches) */
  matched: boolean
  onToggleFavorite: (id: string) => void
  onQuickView: (animal: Animal) => void
}

/** "Dostlarımız" showcase card: favourite toggle, lifestyle match, quick view */
export function ShowcaseAnimalCard({ animal, hidden, favorite, matched, onToggleFavorite, onQuickView }: ShowcaseAnimalCardProps) {
  const photo = animal.photos[0]
  return (
    <article
      hidden={hidden}
      className="animal-card bg-ivory border border-border-crisp rounded-lg overflow-hidden flex flex-col justify-between transition-colors duration-state-change hover:border-light-outline-strong"
    >
      <div className="relative aspect-[4/3] bg-light-surface-container-low overflow-hidden">
        <img src={photo?.url} alt={animal.name} className="w-full h-full object-cover" />
        <AnimalStatusBadge status={animal.status} />
        <button
          type="button"
          aria-label={`${animal.name}'ı tanışma listene ekle`}
          aria-pressed={favorite}
          onClick={() => onToggleFavorite(animal.id)}
          className={cx(
            'fav-btn absolute top-md right-md w-xl h-xl rounded-full border border-border-crisp text-charcoal inline-flex items-center justify-center transition-colors duration-state-change hover:border-terracotta',
            favorite ? 'bg-terracotta' : 'bg-ivory/90',
          )}
        >
          <Icon name="favorite" className="text-[18px]" style={{ fontVariationSettings: favorite ? "'FILL' 1" : "'FILL' 0" }} />
        </button>
        <StatusBadge
          tone="match"
          icon="auto_awesome"
          label="Senin İçin Uygun"
          className={cx('match-badge absolute bottom-md left-md inline-flex items-center gap-xs z-10', !matched && 'hidden')}
        />
      </div>
      <div className="p-lg flex flex-col gap-md flex-1 justify-between">
        <div className="flex flex-col gap-sm">
          <header className="flex items-baseline justify-between gap-sm">
            <h3 className="font-title text-title-lg text-charcoal">
              <AnimalNameLink id={animal.id} name={animal.name} />
            </h3>
            <span className="font-body text-body-sm text-light-on-surface-muted">
              {animal.breed_short ?? animal.breed} • {ageLabel(animal.age_months)}
            </span>
          </header>
          <p className="font-body text-body-sm text-light-on-surface-muted text-pretty">“{animal.quote}”</p>
          <div className="flex flex-wrap gap-xs">
            {animal.card_tags.map((t) => (
              <span
                key={t}
                className={cx(
                  'inline-flex items-center rounded-full px-sm py-xs text-charcoal',
                  t === animal.alert_tag ? 'bg-ochre-tint border border-ochre' : 'bg-alabaster border border-border-crisp',
                )}
              >
                <span className="font-label text-label-sm">{t}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="pt-md border-t border-border-crisp flex items-center justify-between gap-sm">
          <button
            type="button"
            onClick={() => onQuickView(animal)}
            className="quick-view-btn inline-flex items-center gap-xs text-light-on-surface-muted hover:text-charcoal transition-colors duration-state-change"
          >
            <Icon name="visibility" className="text-[16px]" />
            <span className="font-label text-label-md">Hızlı Bakış</span>
          </button>
          <ProfileLink id={animal.id} />
        </div>
      </div>
    </article>
  )
}

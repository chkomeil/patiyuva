import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ageLabel } from '../../lib/format'
import type { Animal } from '../../types'
import { Icon } from '../common/Icon'
import { AnimalNameLink, animalPath } from './AnimalNameLink'

/** "Biriyle Tanış" card; "Başka Dost" cycles through animals with a spotlight text */
export function SpotlightCard({ animals }: { animals: Animal[] }) {
  const profiles = animals.filter((a) => a.spotlight)
  const [index, setIndex] = useState(0)
  const p = profiles[index % Math.max(1, profiles.length)]
  if (!p || !p.spotlight) return null

  return (
    <aside aria-label="Günün Tanışma Kartı" className="bg-charcoal text-ivory rounded-xl p-xl flex flex-col justify-between gap-lg">
      <div className="flex items-center justify-between gap-sm">
        <span className="inline-flex items-center gap-xs rounded-full bg-olive-tint text-charcoal px-md py-xs">
          <Icon name="waving_hand" className="text-[15px]" />
          <span className="font-label text-label-sm">Biriyle Tanış</span>
        </span>
        <button
          id="shuffle-spotlight-btn"
          type="button"
          onClick={() => setIndex((i) => (i + 1) % profiles.length)}
          className="inline-flex items-center gap-xs rounded-full border border-dark-outline-strong hover:bg-dark-surface-container-low text-ivory px-md py-xs transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-ivory"
        >
          <Icon name="shuffle" className="text-[16px]" />
          <span className="font-label text-label-sm">Başka Dost</span>
        </button>
      </div>
      <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-lg">
        <div className="w-full sm:w-[160px] lg:w-full xl:w-[172px] aspect-[4/3] rounded-lg overflow-hidden shrink-0 border border-dark-outline-strong">
          <img id="spotlight-img" src={p.photos[0]?.url} alt={p.name} className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col gap-sm">
          <div className="flex items-baseline gap-sm">
            <h2 className="font-headline text-headline-md text-ivory">
              <AnimalNameLink id={p.id} name={p.name} onDark linkId="spotlight-name" />
            </h2>
            <span id="spotlight-meta" className="font-body text-body-sm text-dark-on-surface-muted">
              {ageLabel(p.age_months)} • {p.breed}
            </span>
          </div>
          <p id="spotlight-quote" className="font-body text-body-md text-dark-on-surface text-pretty">
            “{p.spotlight.quote}”
          </p>
        </div>
      </div>
      <div className="pt-md border-t border-dark-outline flex items-center justify-between gap-md">
        <span id="spotlight-trait" className="font-label text-label-md text-olive-tint">
          {p.spotlight.trait}
        </span>
        <Link
          id="spotlight-detail-link"
          to={animalPath(p.id)}
          className="group inline-flex items-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change"
        >
          <span className="font-label text-label-lg">Tanışalım</span>
          <Icon name="arrow_forward" className="text-[16px] transition-transform duration-state-change group-hover:translate-x-xs" />
        </Link>
      </div>
    </aside>
  )
}

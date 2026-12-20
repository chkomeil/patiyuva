import { useState } from 'react'
import { cx } from '../../lib/format'
import type { Animal } from '../../types'
import { AnimalStatusBadge } from '../common/StatusBadge'

/** Main photo with status tag and three selectable thumbnails */
export function PhotoGallery({ animal }: { animal: Animal }) {
  const [active, setActive] = useState(0)
  const photos = animal.photos.length ? animal.photos : [{ url: '', alt: animal.name }]
  const main = photos[active] ?? photos[0]

  return (
    <section aria-label="Fotoğraf galerisi" className="flex flex-col gap-md">
      <div className="relative aspect-[4/3] bg-light-surface-container-low border border-border-crisp rounded-lg overflow-hidden">
        <img id="main-gallery-photo" src={main.url} alt={main.alt} className="w-full h-full object-cover" />
        <AnimalStatusBadge status={animal.status} labelId="detail-status" />
      </div>
      <div className="grid grid-cols-3 gap-md">
        {photos.slice(0, 3).map((p, i) => (
          <button
            key={p.url + i}
            type="button"
            aria-pressed={i === active}
            onClick={() => setActive(i)}
            className={cx(
              'gallery-thumb aspect-[4/3] rounded-md overflow-hidden bg-light-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal',
              i === active ? 'border-2 border-charcoal' : 'border border-border-crisp hover:border-light-outline-strong',
            )}
          >
            <img src={p.url} alt={p.thumb_alt ?? p.alt} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </section>
  )
}

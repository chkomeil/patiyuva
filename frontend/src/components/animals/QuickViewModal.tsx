import { Link } from 'react-router-dom'
import type { Animal } from '../../types'
import { ageLabel } from '../../lib/format'
import { Icon } from '../common/Icon'
import { Modal } from '../common/Modal'
import { AnimalNameLink, animalPath } from './AnimalNameLink'

interface QuickViewModalProps {
  animal: Animal | null
  onClose: () => void
}

/** "Hızlı Bakış" dialog on the Dostlarımız page */
export function QuickViewModal({ animal, onClose }: QuickViewModalProps) {
  return (
    <Modal
      id="quick-view-modal"
      open={!!animal}
      onClose={onClose}
      labelledBy="modal-title"
      dialogClassName="bg-ivory border border-border-crisp rounded-xl max-w-2xl w-full overflow-hidden flex flex-col"
    >
      <div className="relative aspect-[16/9] bg-light-surface-container-low">
        {animal && <img id="modal-img" src={animal.photos[0]?.url} alt={animal.name} className="w-full h-full object-cover" />}
        <button
          type="button"
          aria-label="Kapat"
          onClick={onClose}
          className="absolute top-md right-md w-xl h-xl rounded-full bg-ivory border border-border-crisp text-charcoal inline-flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change"
        >
          <Icon name="close" className="text-[18px]" />
        </button>
      </div>
      <div className="p-xl flex flex-col gap-md">
        <div className="flex items-baseline justify-between gap-md">
          <h3 id="modal-title" className="font-headline text-headline-md text-charcoal">
            {animal && <AnimalNameLink id={animal.id} name={animal.name} />}
          </h3>
          <span className="font-body text-body-sm text-light-on-surface-muted">{animal && `${animal.breed} • ${ageLabel(animal.age_months)}`}</span>
        </div>
        <p className="font-body text-body-md text-charcoal text-pretty">{animal?.description}</p>
        <div className="flex flex-wrap gap-sm">
          {animal?.traits.map((t) => (
            <span key={t} className="inline-flex items-center rounded-full bg-alabaster border border-border-crisp px-md py-xs font-label text-label-sm text-charcoal">
              {t}
            </span>
          ))}
        </div>
        <div className="pt-md border-t border-border-crisp flex items-center justify-end gap-md">
          <Link
            to={animal ? animalPath(animal.id) : '/dostlarimiz'}
            className="inline-flex items-center gap-sm rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change"
          >
            <span className="font-label text-label-lg">Sahiplenme Başvurusu Yap</span>
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
      </div>
    </Modal>
  )
}

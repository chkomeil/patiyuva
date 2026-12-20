import { Link } from 'react-router-dom'
import { cx } from '../../lib/format'

interface AnimalNameLinkProps {
  id: string
  name: string
  onDark?: boolean
  /** Open in a new tab (used inside the staff panel) */
  newTab?: boolean
  linkId?: string
}

export const animalPath = (id: string) => `/hayvan/${encodeURIComponent(id)}`

/** Animal name linking to its detail page */
export function AnimalNameLink({ id, name, onDark, newTab, linkId }: AnimalNameLinkProps) {
  return (
    <Link
      id={linkId}
      to={animalPath(id)}
      className={cx('animal-name-link', onDark && 'animal-name-link--on-dark')}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener' : undefined}
    >
      {name}
    </Link>
  )
}

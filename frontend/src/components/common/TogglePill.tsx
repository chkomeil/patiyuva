import type { ReactNode } from 'react'
import { cx } from '../../lib/format'

interface TogglePillProps {
  active: boolean
  onClick: () => void
  children: ReactNode
  /** Classes shared by both states (spacing, shape, transition) */
  className: string
  activeClassName?: string
  inactiveClassName?: string
  /** aria-pressed (toggle buttons) or aria-selected (tabs) */
  aria?: 'pressed' | 'selected'
  role?: string
}

/** Filter / tab pill that swaps its colours when active */
export function TogglePill({
  active,
  onClick,
  children,
  className,
  activeClassName = 'bg-charcoal text-ivory',
  inactiveClassName = 'bg-alabaster border border-border-crisp text-charcoal hover:border-light-outline-strong',
  aria = 'pressed',
  role,
}: TogglePillProps) {
  return (
    <button
      type="button"
      role={role}
      aria-pressed={aria === 'pressed' ? active : undefined}
      aria-selected={aria === 'selected' ? active : undefined}
      className={cx(className, active ? activeClassName : inactiveClassName)}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

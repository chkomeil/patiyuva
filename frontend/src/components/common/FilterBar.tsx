import { TogglePill } from './TogglePill'
import type { ReactNode } from 'react'

export interface FilterOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
}

interface FilterBarProps<T extends string> {
  options: FilterOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  /** Shared pill classes */
  pillClassName: string
  labelClassName: string
  className?: string
}

/** Group of single-choice filter pills ("Tümü", "Köpek", "Kedi" …) */
export function FilterBar<T extends string>({ options, value, onChange, ariaLabel, pillClassName, labelClassName, className = 'flex flex-wrap items-center gap-sm' }: FilterBarProps<T>) {
  return (
    <div className={className} role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <TogglePill key={o.value} active={o.value === value} onClick={() => onChange(o.value)} className={pillClassName}>
          {o.icon}
          <span className={labelClassName}>{o.label}</span>
        </TogglePill>
      ))}
    </div>
  )
}

import type { CSSProperties } from 'react'
import { cx } from '../../lib/format'

interface IconProps {
  name: string
  className?: string
  /** Use the filled variant of the Material Symbol */
  filled?: boolean
  style?: CSSProperties
}

/** Material Symbols icon (decorative) */
export function Icon({ name, className, filled, style }: IconProps) {
  return (
    <span
      className={cx('material-symbols-outlined', className)}
      style={filled ? { fontVariationSettings: "'FILL' 1", ...style } : style}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}

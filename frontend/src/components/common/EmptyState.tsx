import type { ReactNode } from 'react'
import { Icon } from './Icon'

interface EmptyStateProps {
  icon: string
  className: string
  iconClassName: string
  children: ReactNode
}

/** Placeholder shown when a list has nothing to display */
export function EmptyState({ icon, className, iconClassName, children }: EmptyStateProps) {
  return (
    <div className={className}>
      <Icon name={icon} className={iconClassName} />
      {children}
    </div>
  )
}

/** Dashed variant used inside the staff panel lists */
export function PanelEmptyState({ text }: { text: string }) {
  return (
    <EmptyState
      icon="inventory_2"
      className="bg-ivory border border-border-crisp rounded-xl border-dashed p-xl flex flex-col items-center text-center gap-sm col-span-full"
      iconClassName="text-[28px]"
    >
      <p className="font-body text-body-md text-light-on-surface-muted">{text}</p>
    </EmptyState>
  )
}

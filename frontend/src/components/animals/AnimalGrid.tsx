import type { ReactNode } from 'react'

/** Responsive 1/2/3 column card grid */
export function AnimalGrid({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div id={id} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg items-stretch">
      {children}
    </div>
  )
}

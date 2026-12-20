import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import * as mock from '../data/mock'
import type {
  Animal,
  HappyTail,
  Shelter,
  SiteSettings,
  StaffRequest,
  SupportNotification,
  VolunteerRole,
  VolunteerShift,
  WeeklyStory,
} from '../types'

/**
 * Site-wide data store, seeded from `src/data/mock.ts`.
 * Public pages read from it; the staff panel updates it, so panel edits are
 * visible on the site during the session. In the backend phase each collection
 * is loaded from / saved to the API here.
 */
export interface PatiData {
  animals: Animal[]
  supports: SupportNotification[]
  shelters: Shelter[]
  roles: VolunteerRole[]
  shifts: VolunteerShift[]
  tails: HappyTail[]
  story: WeeklyStory
  settings: SiteSettings
  requests: StaffRequest[]
}

interface DataContextValue {
  data: PatiData
  update: <K extends keyof PatiData>(key: K, fn: (prev: PatiData[K]) => PatiData[K]) => void
}

const DataContext = createContext<DataContextValue | null>(null)

const initialData = (): PatiData => ({
  animals: mock.animals,
  supports: mock.supportNotifications,
  shelters: mock.shelters,
  roles: mock.volunteerRoles,
  shifts: mock.volunteerShifts,
  tails: mock.happyTails,
  story: mock.weeklyStory,
  settings: mock.siteSettings,
  requests: mock.staffRequests,
})

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PatiData>(initialData)

  const update = useCallback<DataContextValue['update']>((key, fn) => {
    setData((prev) => ({ ...prev, [key]: fn(prev[key]) }))
  }, [])

  const value = useMemo(() => ({ data, update }), [data, update])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function usePatiData(): DataContextValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('usePatiData must be used inside <DataProvider>')
  return ctx
}

const REQUEST_PREFIX: Record<StaffRequest['type'], string> = { adoption: 'TAL', volunteer: 'GNL', visit: 'ZYR', contribution: 'KTK' }

export type NewRequest = Pick<StaffRequest, 'type' | 'applicant' | 'phone' | 'target'> &
  Partial<Pick<StaffRequest, 'animal_id' | 'campaign_id' | 'quantity'>>

/** Builds a pending staff request from a public form submission */
export function createRequest(input: NewRequest): StaffRequest {
  const date = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' })
  return {
    id: `${REQUEST_PREFIX[input.type]}-${String(Date.now()).slice(-4)}`,
    type: input.type,
    applicant: input.applicant,
    phone: input.phone,
    animal_id: input.animal_id ?? null,
    target: input.target,
    campaign_id: input.campaign_id ?? null,
    quantity: input.quantity ?? 0,
    date_label: date,
    status: 'Beklemede',
    reply: '',
    counted: false,
  }
}

/* ---------------- selectors ---------------- */

/** "Bu Ayın Hayvanı" (featured on the home page) */
export function featuredAnimal(animals: Animal[]): Animal | undefined {
  return animals.find((a) => a.is_featured)
}

/** Animals listed in the public grids: not adopted and not the featured one */
export function listedAnimals(animals: Animal[]): Animal[] {
  return animals.filter((a) => a.status !== 'adopted' && !a.is_featured)
}

export function publishedSupports(list: SupportNotification[]): SupportNotification[] {
  return list.filter((s) => s.status === 'published')
}

export function findAnimal(animals: Animal[], id: string | null | undefined): Animal | undefined {
  return id ? animals.find((a) => a.id === id) : undefined
}

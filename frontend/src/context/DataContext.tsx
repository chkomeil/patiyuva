import { resolveGallery } from '../data/gallery'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, useMatch } from 'react-router-dom'
import { api, assetUrl, hasToken, saveContact, showError } from '../api/client'
import type { User } from '../types'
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
  currentUser: User | null
  rememberContact: (name: string, email: string) => void
  updateContact: (name: string, phone: string, email: string) => Promise<void>
  mutate: (path: string, method: string, body?: unknown) => Promise<void>
}

const DataContext = createContext<DataContextValue | null>(null)

async function loadData(panel: boolean): Promise<PatiData> {
  const [animals, supports, shelters, roles, shifts, tails, story, settings, requests] = await Promise.all([
    api<Animal[]>('/animals?include_adopted=true'),
    api<SupportNotification[]>(panel ? '/supports?status=all' : '/supports'),
    api<Shelter[]>('/shelters'),
    api<VolunteerRole[]>('/volunteer/roles'),
    api<VolunteerShift[]>('/volunteer/shifts'),
    api<HappyTail[]>('/happy-tails'),
    api<WeeklyStory>('/site/weekly-story'),
    api<SiteSettings>('/site/settings'),
    panel ? api<StaffRequest[]>('/requests') : [],
  ])
  for (const animal of animals) {
    animal.photos = resolveGallery(animal)
    for (const photo of animal.photos) photo.url = assetUrl(photo.url)
  }
  for (const campaign of supports) campaign.image = assetUrl(campaign.image)
  for (const tail of tails) tail.photo = assetUrl(tail.photo)
  return { animals, supports, shelters, roles, shifts, tails, story, settings, requests }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const panel = Boolean(useMatch('/barinak-paneli'))
  const [snapshot, setSnapshot] = useState<{ panel: boolean; data: PatiData; currentUser: User | null }>()
  const [denied, setDenied] = useState(false)
  const [error, setError] = useState('')
  const generation = useRef(0)

  useEffect(() => {
    let active = true
    const clear = () => {
      setSnapshot(undefined)
      if (panel) setDenied(true)
      else void load()
    }
    async function load() {
      const version = ++generation.current
      setError('')
      setDenied(false)
      try {
        const user = hasToken() ? await api<User>('/auth/me') : null
        if (!active || version !== generation.current) return
        if (panel && (!user || user.role === 'citizen')) {
          setDenied(true)
          return
        }
        const data = await loadData(panel)
        if (active && version === generation.current) setSnapshot({ panel, data, currentUser: user })
      } catch (err) {
        if (active && version === generation.current) setError(err instanceof Error ? err.message : 'Veriler alınamadı.')
      }
    }
    window.addEventListener('patiyuva:login', load)
    window.addEventListener('patiyuva:logout', clear)
    void load()
    return () => {
      active = false
      window.removeEventListener('patiyuva:login', load)
      window.removeEventListener('patiyuva:logout', clear)
    }
  }, [panel])

  if (panel && (denied || !hasToken())) return <Navigate to="/personel-giris" replace />
  if (error) return error
  if (!snapshot || snapshot.panel !== panel) return null

  async function mutate(path: string, method: string, body?: unknown) {
    await api(path, method, body)
    if (!panel || !hasToken()) return
    const version = ++generation.current
    try {
      const data = await loadData(true)
      if (version === generation.current) setSnapshot(prev => prev?.panel ? { ...prev, data } : prev)
    } catch (err) {
      showError(err)
    }
  }

  function rememberContact(value: string, email: string) {
    const name = value.trim()
    if (!name || snapshot?.currentUser?.role !== 'citizen') return
    setSnapshot(prev => {
      const user = prev?.currentUser
      if (!prev || !user || user.id !== snapshot?.currentUser?.id) return prev
      return { ...prev, currentUser: { ...user, full_name: name, title: name, contact_email: user.contact_email || email.trim() } }
    })
  }

  async function updateContact(name: string, phone: string, email: string) {
    const user = await saveContact(name, phone, email)
    setSnapshot(prev => prev?.currentUser?.id === user.id ? { ...prev, currentUser: user } : prev)
  }

  return <DataContext.Provider value={{ ...snapshot, mutate, rememberContact, updateContact }}>{children}</DataContext.Provider>
}

export function usePatiData(): DataContextValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('usePatiData must be used inside <DataProvider>')
  return ctx
}

export function useCitizenFields() {
  const { currentUser, rememberContact, updateContact } = usePatiData()
  const citizen = currentUser?.role === 'citizen' ? currentUser : null
  const saved = {
    name: citizen?.full_name === 'Vatandaş' ? '' : citizen?.full_name ?? '',
    phone: citizen?.phone ?? '',
    email: citizen?.contact_email ?? '',
  }
  const [draft, setDraft] = useState<Partial<typeof saved>>({})
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const values = { ...saved, ...draft }
  const cancel = () => {
    setDraft({})
    setEditing(false)
  }
  async function save() {
    if (!editing) return
    setSaving(true)
    try {
      await updateContact(values.name.trim(), values.phone.trim(), values.email.trim())
      cancel()
    } finally {
      setSaving(false)
    }
  }

  return {
    ...values, saved, editing, saving, save, cancel,
    edit: () => setEditing(true),
    change: (field: keyof typeof saved, value: string) => setDraft(prev => ({ ...prev, [field]: value })),
    disabled: currentUser?.role === 'admin',
    rememberContact,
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
  return id ? animals.find((a) => a.id.toLowerCase() === id.toLowerCase()) : undefined
}

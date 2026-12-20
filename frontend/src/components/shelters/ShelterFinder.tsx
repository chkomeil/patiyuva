import { useState, type FormEvent, type ReactNode } from 'react'
import { geocode, nearestShelter } from '../../lib/geo'
import type { LatLng, Shelter } from '../../types'
import { Icon } from '../common/Icon'

export interface ShelterSelection {
  shelter: Shelter
  distanceKm: number | null
}

interface ShelterFinderProps {
  shelters: Shelter[]
  onSelect: (selection: ShelterSelection) => void
  /** Called by the "Dostları gör ↓" link */
  onShowResults: () => void
}

interface Status {
  icon: string
  content: ReactNode
}

const INITIAL: Status = {
  icon: 'info',
  content: 'Mahalleni veya sokağını yaz ya da konumunu paylaş; sana en yakın barınaktaki dostları gösterelim.',
}

/** Address / geolocation → nearest shelter (no map, no network geocoding in this phase) */
export function ShelterFinder({ shelters, onSelect, onShowResults }: ShelterFinderProps) {
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(INITIAL)
  const canLocate = typeof navigator !== 'undefined' && 'geolocation' in navigator

  const choose = (point: LatLng, label: string | null) => {
    const near = nearestShelter(point, shelters)
    if (!near) {
      setStatus({ icon: 'info', content: 'Şu an aktif barınak bulunmuyor.' })
      return
    }
    const km = near.distanceKm.toFixed(1).replace('.', ',')
    setStatus({
      icon: 'check_circle',
      content: (
        <>
          {label && (
            <>
              <em>{label}</em> için{' '}
            </>
          )}
          en yakın barınak: <strong>{near.shelter.name}</strong> · yaklaşık <strong>{km} km</strong> ·{' '}
          <a
            className="shelter-status__link"
            href="#barinak-dostlari"
            onClick={(e) => {
              e.preventDefault()
              onShowResults()
            }}
          >
            Dostları gör ↓
          </a>
        </>
      ),
    })
    onSelect({ shelter: near.shelter, distanceKm: near.distanceKm })
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q.length < 3) {
      setStatus({ icon: 'info', content: 'Lütfen mahalle, sokak ya da adres yaz (en az 3 karakter).' })
      return
    }
    const hit = geocode(q)
    if (!hit) {
      setStatus({
        icon: 'search_off',
        content: `“${q}” İzmir içinde bulunamadı. Mahalle adını ilçeyle birlikte yazmayı dene (ör. “Bostanlı, Karşıyaka”) ya da “Konumumu Kullan”a bas.`,
      })
      return
    }
    choose(hit, hit.label)
  }

  const locate = () => {
    setBusy(true)
    setStatus({ icon: 'my_location', content: 'Konumun alınıyor…' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false)
        choose({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 'Konumun')
      },
      () => {
        setBusy(false)
        setStatus({ icon: 'info', content: 'Konumuna erişilemedi. Mahalle veya sokak adını yazarak arayabilirsin.' })
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  return (
    <div className="flex flex-col gap-sm pt-md border-t border-border-crisp">
      <label htmlFor="shelter-address" className="font-label text-label-md text-light-on-surface-muted">Sana En Yakın Barınak:</label>
      <div className="flex flex-col sm:flex-row items-stretch gap-sm">
        <form onSubmit={handleSubmit} className="flex flex-1 items-center bg-alabaster border border-border-crisp rounded-full pl-md pr-xs py-xs gap-sm focus-within:border-charcoal">
          <Icon name="location_on" className="text-[18px] text-light-on-surface-muted" />{' '}
          <input
            id="shelter-address"
            name="q"
            type="search"
            autoComplete="street-address"
            placeholder="Mahalle, sokak veya adres (ör. Bostanlı, Karşıyaka)"
            className="w-full min-w-0 bg-transparent border-none p-0 font-body text-body-md text-charcoal placeholder:text-light-on-surface-muted focus:ring-0 focus:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />{' '}
          <button
            type="submit"
            disabled={busy}
            className="shrink-0 inline-flex items-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover hover:text-ivory text-charcoal px-md py-xs transition-colors duration-state-change disabled:opacity-60"
          >
            <span className="font-label text-label-md">Bul</span>
          </button>
        </form>
        <button
          type="button"
          disabled={busy || !canLocate}
          onClick={locate}
          className="inline-flex items-center justify-center gap-xs rounded-full bg-charcoal hover:bg-olive text-ivory px-md py-sm transition-colors duration-state-change disabled:opacity-60"
        >
          <Icon name="my_location" className="text-[16px]" />{' '}
          <span className="font-label text-label-md">Konumumu Kullan</span>
        </button>
      </div>
      <p className="shelter-status" aria-live="polite">
        <Icon name={status.icon} />{' '}
        <span>{status.content}</span>
      </p>
    </div>
  )
}

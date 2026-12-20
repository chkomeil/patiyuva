import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { IZMIR_CENTER } from '../../lib/geo'
import type { Shelter } from '../../types'
import { Icon } from '../common/Icon'

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}

function popupHtml(s: Shelter): string {
  return '<div class="shelter-popup"><strong>' + escapeHtml(s.name) + '</strong>' + (s.address ? '<span>' + escapeHtml(s.address) + '</span>' : '') + '</div>'
}

function pinIcon(active: boolean): L.DivIcon {
  return L.divIcon({
    className: 'shelter-pin' + (active ? ' is-active' : ''),
    html: '<span class="shelter-pin__body"><span class="material-symbols-outlined" aria-hidden="true">pets</span></span>',
    iconSize: [38, 40],
    iconAnchor: [19, 39],
    popupAnchor: [0, -36],
  })
}

/** Keyless Leaflet + OpenStreetMap map of all shelters with a clickable list */
export function ShelterMap({ shelters }: { shelters: Shelter[] }) {
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markers = useRef<Record<string, L.Marker>>({})
  const [activeId, setActiveId] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = mapEl.current
    if (!el) return
    let map: L.Map
    try {
      map = L.map(el, { scrollWheelZoom: false }).setView(IZMIR_CENTER, 11)
    } catch {
      setFailed(true)
      return
    }
    mapRef.current = map

    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları',
    }).addTo(map)
    // OSM tiles unreachable → Esri street map
    let tileErrors = 0
    let switched = false
    osm.on('tileerror', () => {
      if (switched || ++tileErrors < 3) return
      switched = true
      map.removeLayer(osm)
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Karolar &copy; Esri',
      }).addTo(map)
    })
    map.on('focus click', () => map.scrollWheelZoom.enable())
    map.on('blur mouseout', () => map.scrollWheelZoom.disable())

    let ro: ResizeObserver | null = null
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(() => map.invalidateSize())
      ro.observe(el)
    }
    return () => {
      ro?.disconnect()
      map.remove()
      mapRef.current = null
      markers.current = {}
    }
  }, [])

  // (Re)draw markers when the shelter list changes (panel edits)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    Object.values(markers.current).forEach((m) => m.remove())
    markers.current = {}
    shelters.forEach((s) => {
      const m = L.marker([s.lat, s.lng], { icon: pinIcon(false), title: s.name, riseOnHover: true }).addTo(map).bindPopup(popupHtml(s))
      m.on('click', () => setActiveId(s.id))
      markers.current[s.id] = m
    })
    if (shelters.length) map.fitBounds(L.latLngBounds(shelters.map((s) => [s.lat, s.lng] as [number, number])).pad(0.15), { maxZoom: 14 })
  }, [shelters])

  // Highlight the active pin
  useEffect(() => {
    Object.entries(markers.current).forEach(([id, m]) => {
      m.setIcon(pinIcon(id === activeId))
      m.setZIndexOffset(id === activeId ? 1000 : 0)
    })
    if (activeId) markers.current[activeId]?.openPopup()
  }, [activeId, shelters])

  const pick = (s: Shelter) => {
    mapRef.current?.flyTo([s.lat, s.lng], 14, { duration: 0.6 })
    setActiveId(s.id)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-lg items-stretch">
      <div ref={mapEl} data-motion="off" className="shelter-map h-[360px] lg:h-[420px]" role="region" aria-label="İzmir barınak haritası">
        {failed && (
          <p className="shelter-status" style={{ padding: 16 }}>
            Harita şu an yüklenemedi.
          </p>
        )}
      </div>
      <ul className="flex flex-col gap-sm" aria-label="Barınak listesi">
        {!shelters.length && (
          <li className="shelter-status">
            <Icon name="info" />
            <span>Şu an listelenecek barınak yok.</span>
          </li>
        )}
        {shelters.map((s) => (
          <li key={s.id}>
            <button type="button" className="shelter-list-item" aria-pressed={s.id === activeId} onClick={() => pick(s)}>
              <Icon name="pets" />
              <span className="shelter-list-item__text">
                <strong>{s.name}</strong>
                {s.district && <small>{s.district}</small>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

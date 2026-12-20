import type { LatLng, Shelter } from '../types'

export const IZMIR_CENTER: [number, number] = [38.43, 27.15]

/**
 * Approximate centres of İzmir districts & neighbourhoods.
 * Address search is local in this phase (no network calls); the backend phase can
 * plug a geocoding service into `geocode()`.
 */
const LOCAL_PLACES: [string, number, number][] = [
  ['Alsancak', 38.437, 27.143], ['Konak', 38.4189, 27.1287], ['Göztepe', 38.3985, 27.082],
  ['Güzelyalı', 38.394, 27.069], ['Hatay', 38.401, 27.107], ['Üçyol', 38.406, 27.118],
  ['Kemeraltı', 38.419, 27.133], ['Basmane', 38.423, 27.145], ['Karabağlar', 38.374, 27.117],
  ['Üçkuyular', 38.396, 27.058], ['Balçova', 38.389, 27.05], ['Narlıdere', 38.393, 26.998],
  ['Güzelbahçe', 38.37, 26.89], ['Urla', 38.322, 26.765], ['Seferihisar', 38.197, 26.838],
  ['Karşıyaka', 38.46, 27.11], ['Bostanlı', 38.4565, 27.0985], ['Mavişehir', 38.472, 27.075],
  ['Bayraklı', 38.462, 27.165], ['Manavkuyu', 38.456, 27.172], ['Bornova', 38.4697, 27.2211],
  ['Erzene', 38.4622, 27.2196], ['Evka 3', 38.479, 27.228], ['Buca', 38.388, 27.175],
  ['Kozağaç', 38.3755, 27.183], ['Şirinyer', 38.388, 27.152], ['Gaziemir', 38.324, 27.131],
  ['Çiğli', 38.496, 27.07], ['Ataşehir', 38.499, 27.058], ['Menemen', 38.607, 27.07],
  ['Kemalpaşa', 38.427, 27.417], ['Torbalı', 38.156, 27.361], ['Menderes', 38.253, 27.134],
  ['Çeşme', 38.323, 26.306],
]

export function normTr(str: string): string {
  return String(str)
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface GeocodeResult extends LatLng {
  label: string
}

/** The first place name in the query wins (neighbourhoods are usually written first). */
export function geocode(query: string): GeocodeResult | null {
  const nq = normTr(query)
  let best: [string, number, number] | null = null
  let bestIdx = Infinity
  for (const p of LOCAL_PLACES) {
    const i = nq.indexOf(normTr(p[0]))
    if (i !== -1 && (i < bestIdx || (i === bestIdx && best !== null && p[0].length > best[0].length))) {
      best = p
      bestIdx = i
    }
  }
  return best ? { lat: best[1], lng: best[2], label: best[0] + ', İzmir' } : null
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const toRad = Math.PI / 180
  const dLat = (b.lat - a.lat) * toRad
  const dLng = (b.lng - a.lng) * toRad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function nearestShelter(point: LatLng, list: Shelter[]): { shelter: Shelter; distanceKm: number } | null {
  let best: Shelter | null = null
  let bestD = Infinity
  for (const s of list) {
    const d = haversineKm(point, s)
    if (d < bestD) {
      bestD = d
      best = s
    }
  }
  return best ? { shelter: best, distanceKm: bestD } : null
}

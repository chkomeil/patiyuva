/**
 * Panel labels (Turkish, as shown in the editor selects) ↔ backend-style values.
 */
import type { AnimalStatus, RequestType, SupportStatus, Urgency, VaccineStatus } from '../../types'

function invert<K extends string>(map: Record<K, string>): Record<string, K> {
  const out: Record<string, K> = {}
  ;(Object.keys(map) as K[]).forEach((k) => {
    out[map[k]] = k
  })
  return out
}

export const ANIMAL_STATUS_LABEL: Record<AnimalStatus, string> = {
  available: 'Sahiplenilebilir',
  under_treatment: 'Tedavide',
  pending_adoption: 'Rezerve',
  adopted: 'Sahiplenildi',
}
export const ANIMAL_STATUS_BY_LABEL = invert(ANIMAL_STATUS_LABEL)

export const VACCINE_LABEL: Record<VaccineStatus, string> = { complete: 'Tam', in_progress: 'Devam Ediyor', none: 'Yapılmadı' }
export const VACCINE_BY_LABEL = invert(VACCINE_LABEL)

export const URGENCY_LABEL: Record<Exclude<Urgency, 'low'>, string> = { critical: 'Kritik', high: 'Acil', medium: 'Devam Ediyor' }
export const URGENCY_BY_LABEL = invert(URGENCY_LABEL)
export const urgencyLabel = (u: Urgency): string => (u === 'low' ? 'Devam Ediyor' : URGENCY_LABEL[u])

export const SUPPORT_STATUS_LABEL: Record<SupportStatus, string> = { published: 'Yayında', draft: 'Taslak', completed: 'Tamamlandı' }
export const SUPPORT_STATUS_BY_LABEL = invert(SUPPORT_STATUS_LABEL)

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  adoption: 'Sahiplenme',
  volunteer: 'Gönüllülük',
  visit: 'Ziyaret',
  contribution: 'Katkı',
}

export const REQUEST_STATUS_BY_TYPE: Record<RequestType, string[]> = {
  adoption: ['Beklemede', 'Onaylandı', 'Randevu Verildi', 'Reddedildi'],
  volunteer: ['Beklemede', 'Onaylandı', 'Reddedildi'],
  visit: ['Beklemede', 'Randevu Verildi', 'Reddedildi'],
  contribution: ['Beklemede', 'Teslim Alındı', 'İptal Edildi'],
}

export const GENDER_OPTIONS = [
  { value: 'female', label: 'Dişi' },
  { value: 'male', label: 'Erkek' },
]

import type { AgeGroup, Animal, AnimalStatus, Gender, Species, SupportNotification, Urgency, VaccineStatus } from '../types'

/** "8 Aylık", "2 Yaş" */
export function ageLabel(months: number): string {
  if (months < 12) return `${months} Aylık`
  const years = months / 12
  return `${Number.isInteger(years) ? years : years.toFixed(1).replace('.', ',')} Yaş`
}

/** Parses "8 Aylık" / "2 Yaş" / "1,5 Yaş" back to months (panel editor) */
export function parseAgeMonths(text: string): number {
  const m = text.trim().match(/(\d+(?:[.,]\d+)?)\s*(ay|yaş|yas)?/i)
  if (!m) return 0
  const n = parseFloat(m[1].replace(',', '.'))
  return /^ay/i.test(m[2] ?? '') ? Math.round(n) : Math.round(n * 12)
}

export function ageGroup(months: number): AgeGroup {
  if (months <= 12) return 'young'
  if (months < 48) return 'adult'
  return 'senior'
}

export function weightLabel(kg: number): string {
  return `${kg} kg`
}

export function parseWeight(text: string): number {
  const n = parseFloat(text.replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export const speciesLabel: Record<Species, string> = { dog: 'Köpek', cat: 'Kedi' }
export const genderLabel: Record<Gender, string> = { female: 'Dişi', male: 'Erkek' }
export const vaccineLabel: Record<VaccineStatus, string> = { complete: 'Tam', in_progress: 'Devam Ediyor', none: 'Yapılmadı' }

export interface StatusMeta {
  label: string
  /** glass-tag modifier */
  tone: 'ok' | 'care' | 'star' | 'match' | 'alert'
  icon: string
}

export const animalStatusMeta: Record<AnimalStatus, StatusMeta> = {
  available: { label: 'Sahiplenilebilir', tone: 'ok', icon: 'home' },
  under_treatment: { label: 'Tedavide', tone: 'care', icon: 'healing' },
  pending_adoption: { label: 'Rezerve', tone: 'star', icon: 'event_available' },
  adopted: { label: 'Sahiplenildi', tone: 'match', icon: 'favorite' },
}

/** Badge tones shared by the urgent support cards */
export const urgencyMeta: Record<Urgency, { label: string; badge: string; bar: string; tag: string; tone: StatusMeta['tone']; icon: string }> = {
  critical: { label: 'Kritik', badge: 'bg-ochre text-charcoal', bar: 'bg-ochre', tag: 'Kritik İhtiyaç', tone: 'alert', icon: 'priority_high' },
  high: { label: 'Acil', badge: 'bg-ochre-tint border border-ochre text-charcoal', bar: 'bg-terracotta', tag: 'Acil İhtiyaç', tone: 'care', icon: 'emergency' },
  medium: { label: 'Devam Ediyor', badge: 'bg-olive-tint border border-olive text-olive', bar: 'bg-olive', tag: 'Devam Ediyor', tone: 'ok', icon: 'autorenew' },
  low: { label: 'Planlı', badge: 'bg-olive-tint border border-olive text-olive', bar: 'bg-olive', tag: 'Planlı İhtiyaç', tone: 'ok', icon: 'event' },
}

export function campaignPercent(c: SupportNotification): number {
  return c.target_amount > 0 ? Math.min(100, Math.round((c.collected_amount / c.target_amount) * 100)) : 0
}

/** "540 kg Mama" / "18 Doz Aşı" */
export function collectedLabel(c: SupportNotification): string {
  return c.unit_size_kg
    ? `${c.collected_amount * c.unit_size_kg} kg ${c.collected_noun}`
    : `${c.collected_amount} ${c.unit} ${c.collected_noun}`
}

/** "2 Paket (30 kg)" */
export function quantityLabel(c: SupportNotification, qty: number): string {
  return `${qty} ${c.unit}${c.unit_size_kg ? ` (${qty * c.unit_size_kg} kg)` : ''}`
}

/** ₺1.700 */
export function money(n: number): string {
  return '₺' + Number(n || 0).toLocaleString('tr-TR')
}

/** "24 Aralık 2026" */
export function longDate(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso + 'T00:00:00')
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** "14 Kasım 2026" with a two-digit day like the original medical log ("03 Ekim 2026") */
export function recordDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
}

/** Lowercase search text with Turkish casing */
export function searchText(a: Animal): string {
  return [a.name, a.breed, speciesLabel[a.species], ...a.card_tags, ...a.traits].join(' ').toLocaleLowerCase('tr')
}

/** Creates an id from a title, e.g. "Fındık" → "findik-x3k9" */
export function slugify(str: string): string {
  const map: Record<string, string> = { ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c' }
  const base =
    String(str)
      .toLocaleLowerCase('tr')
      .replace(/[ığüşöç]/g, (c) => map[c] ?? c)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'kayit'
  return base + '-' + Date.now().toString(36).slice(-4)
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

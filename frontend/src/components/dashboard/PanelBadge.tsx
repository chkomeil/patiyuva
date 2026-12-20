import { cx } from '../../lib/format'

const TONES: Record<string, string> = {
  Onaylandı: 'bg-olive-tint text-charcoal',
  'Randevu Verildi': 'bg-olive-tint text-charcoal',
  'Teslim Alındı': 'bg-olive-tint text-charcoal',
  Sahiplenilebilir: 'bg-olive-tint text-charcoal',
  Yayında: 'bg-olive-tint text-charcoal',
  Sahiplenildi: 'bg-olive-tint text-charcoal',
  Reddedildi: 'bg-terracotta-tint text-light-primary',
  'İptal Edildi': 'bg-terracotta-tint text-light-primary',
  Kritik: 'bg-ochre text-charcoal',
  Acil: 'bg-ochre-tint text-charcoal border border-ochre',
  Tedavide: 'bg-ochre-tint text-charcoal',
  Rezerve: 'bg-terracotta-tint text-light-primary',
  Taslak: 'bg-alabaster text-light-on-surface-muted border border-border-crisp',
  Tamamlandı: 'bg-charcoal text-ivory',
  'Devam Ediyor': 'bg-olive-tint text-olive border border-olive',
}

export const BADGE = 'inline-flex items-center rounded-full px-sm py-xs font-label text-label-sm'

/** Status / priority pill used in the panel lists */
export function PanelBadge({ label, className }: { label: string; className?: string }) {
  return <span className={cx(BADGE, className ?? TONES[label] ?? 'bg-ochre-tint text-charcoal')}>{label}</span>
}

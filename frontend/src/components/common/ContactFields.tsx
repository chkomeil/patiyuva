import { useRef } from 'react'
import { showError } from '../../api/client'
import type { useCitizenFields } from '../../context/DataContext'
import { Icon } from './Icon'

const fields = [
  { key: 'name', label: 'Ad soyad', icon: 'person', type: 'text', placeholder: 'Örn. Zeynep Kaya', max: 120 },
  { key: 'phone', label: 'Telefon', icon: 'call', type: 'tel', placeholder: '0532 000 00 00', max: 40 },
  { key: 'email', label: 'E-posta', icon: 'mail', type: 'email', placeholder: 'ad@ornek.com', max: 254 },
] as const

interface Props {
  profile: ReturnType<typeof useCitizenFields>
  prefix: 'applicant' | 'donor' | 'vol'
}

export function ContactFields({ profile, prefix }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const saved = fields.filter(field => profile.saved[field.key])
  const visible = fields.filter(field => profile.editing || !profile.saved[field.key])

  function save() {
    for (const input of container.current?.querySelectorAll('input') ?? []) {
      if (!input.reportValidity()) return
    }
    void profile.save().catch(showError)
  }

  return (
    <div ref={container} className="flex flex-col gap-md min-w-0">
      {saved.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <h3 className="font-title text-title-md text-charcoal">İletişim bilgileriniz</h3>
          {!profile.editing && (
            <button type="button" className="inline-flex items-center gap-xs text-olive hover:text-charcoal font-label text-label-md" onClick={profile.edit}>
              <Icon name="edit" className="text-[16px]" /> Yeniden düzenle
            </button>
          )}
        </div>
      )}
      {!profile.editing && saved.length > 0 && (
        <dl className="flex flex-col gap-sm border-b border-border-crisp pb-md">
          {saved.map(({ key, label, icon }) => (
            <div key={key} className="flex items-start gap-sm">
              <dt className="inline-flex items-center gap-xs w-24 shrink-0 font-label text-label-md text-light-on-surface-muted">
                <Icon name={icon} className="text-[17px] text-olive" />{label}
              </dt>
              <dd className="min-w-0 font-body font-semibold text-body-md text-charcoal [overflow-wrap:anywhere]">{profile.saved[key]}</dd>
            </div>
          ))}
        </dl>
      )}
      {visible.length > 0 && (
        <div className={prefix === 'donor' ? 'flex flex-col gap-md' : 'grid grid-cols-1 sm:grid-cols-2 gap-md'}>
          {visible.map(({ key, label, type, placeholder, max }) => (
            <div key={key} className={key === 'name' ? 'flex flex-col gap-xs sm:col-span-2' : 'flex flex-col gap-xs'}>
              <label htmlFor={prefix + '-' + key} className="font-label text-label-md text-charcoal">{label}</label>
              <input id={prefix + '-' + key} name={prefix === 'donor' ? 'donor_' + key : key}
                type={type} autoComplete={key === 'phone' ? 'tel' : key} required maxLength={max}
                pattern={key === 'name' ? '.*\\S.*' : key === 'phone' ? '.*[0-9].*' : undefined}
                placeholder={placeholder} readOnly={profile.saving} value={profile[key]}
                onChange={event => profile.change(key, event.target.value)}
                className="w-full rounded-md bg-alabaster border border-border-crisp text-charcoal placeholder:text-light-on-surface-muted font-body text-body-md px-md py-sm focus:border-charcoal focus:ring-0" />
            </div>
          ))}
        </div>
      )}
      {profile.editing && (
        <div className="flex items-center justify-end gap-md border-b border-border-crisp pb-md">
          <button type="button" disabled={profile.saving} className="font-label text-label-md text-charcoal" onClick={profile.cancel}>Vazgeç</button>
          <button type="button" disabled={profile.saving} className="rounded-full bg-olive text-ivory px-lg py-sm font-label text-label-md hover:bg-charcoal" onClick={save}>
            {profile.saving ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </div>
      )}
    </div>
  )
}


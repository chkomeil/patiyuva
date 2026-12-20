import { login, showError } from '../../api/client'
import { type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../common/Icon'
import { Modal } from '../common/Modal'

const INPUT = 'rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-md text-charcoal focus:border-charcoal focus:ring-0'


export function StaffLoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    try {
      await login(String(form.get('username')), String(form.get('password')))
      navigate('/barinak-paneli')
    } catch (error) { showError(error) }
  }
  return (
    <Modal id="staff-modal" open={open} onClose={onClose} labelledBy="staff-modal-title" dialogClassName="bg-ivory border border-border-crisp rounded-xl max-w-md w-full p-xl flex flex-col gap-lg">
      <div className="flex items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <span className="inline-flex items-center justify-center w-xl h-xl rounded-full bg-olive-tint text-charcoal">
            <Icon name="admin_panel_settings" className="text-[18px]" />
          </span>
          <h2 id="staff-modal-title" className="font-title text-title-lg text-charcoal">Personel Girişi</h2>
        </div>
        <button id="staff-close-btn" type="button" aria-label="Kapat" onClick={onClose} className="w-xl h-xl rounded-full bg-alabaster border border-border-crisp text-charcoal inline-flex items-center justify-center">
          <Icon name="close" className="text-[18px]" />
        </button>
      </div>
      <p className="font-body text-body-sm text-light-on-surface-muted">
        Bu alan yalnızca belediye barınak görevlileri ve veteriner hekimler içindir. Vatandaşlar başvuru takibini telefon numarasıyla yapabilir.
      </p>
      <form id="staff-form" className="flex flex-col gap-md" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-xs">
          <label htmlFor="staff-id" className="font-label text-label-md text-charcoal">Kurum Sicil / E-posta</label>{' '}
          <input id="staff-id" name="username" type="text" required placeholder="personel@patiyuva.bel.tr" className={INPUT} />
        </div>
        <div className="flex flex-col gap-xs">
          <label htmlFor="staff-pass" className="font-label text-label-md text-charcoal">Şifre</label>{' '}
          <input id="staff-pass" name="password" type="password" required placeholder="••••••••" className={INPUT} />
        </div>
        <button type="submit" className="rounded-full bg-charcoal text-ivory px-lg py-sm font-label text-label-lg hover:bg-olive transition-colors duration-state-change">
          Yönetim Paneline Gir
        </button>{' '}
        <Link to="/personel-giris" className="text-center font-label text-label-sm text-light-on-surface-muted hover:text-charcoal transition-colors duration-state-change">
          Tam Personel Giriş Sayfasına Git
        </Link>
      </form>
    </Modal>
  )
}

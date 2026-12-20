import { usePatiData } from '../../context/DataContext'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, showError } from '../../api/client'
import { Icon } from './Icon'

type Pending = {
  phone: string
  preview: string
  submit: (code: string) => Promise<void>
}

export function useSmsConfirmation() {
  const { currentUser } = usePatiData()
  const [pending, setPending] = useState<Pending | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const locked = useRef(false)

  useEffect(() => {
    const node = dialog.current
    if (!node || !pending) return
    node.showModal()
    input.current?.focus()
    return () => node.close()
  }, [pending])

  async function start(phone: string, submit: Pending['submit']) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    try {
      if (currentUser) {
        await submit('')
        return
      }
      const result = await api<{demo_code: string}>('/auth/sms/request', 'POST', { phone })
      setError('')
      setCode('')
      setPending({phone, preview: result.demo_code, submit})
    } catch (err) {
      showError(err)
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  async function confirm(event: FormEvent) {
    event.preventDefault()
    if (!pending || locked.current) return
    locked.current = true
    setBusy(true)
    try {
      await pending.submit(code)
      setPending(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Doğrulama başarısız.')
      setCode('')
      input.current?.focus()
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  const modal = pending && (
    <dialog ref={dialog} aria-labelledby="sms-title" onCancel={e => {
      e.preventDefault()
      if (!busy) setPending(null)
    }} className="m-auto w-full max-w-md rounded-xl bg-ivory text-charcoal border border-border-crisp p-xl backdrop:bg-charcoal/50">
      <form onSubmit={confirm} className="flex flex-col gap-md">
        <h2 id="sms-title" className="font-headline text-headline-md">SMS doğrulaması</h2>
        <div role="status" className="rounded-lg bg-alabaster border border-border-crisp p-md flex flex-col gap-xs">
          <span className="inline-flex items-center gap-xs font-label text-label-md text-olive">
            <Icon name="sms" className="text-[18px]" /> PatiYuva • SMS önizlemesi
          </span>
          <p className="font-body text-body-md break-words">{pending.phone} için doğrulama kodun <strong className="tabular-nums">{pending.preview}</strong>. Kod 5 dakika geçerli.</p>
        </div>
        <label htmlFor="sms-code" className="font-label text-label-md">Doğrulama kodunu gir</label>
        <input ref={input} id="sms-code" type="text" inputMode="numeric" autoComplete="off"
          maxLength={64} required readOnly={busy}
          className="rounded-lg border border-border-crisp bg-alabaster p-md font-title text-title-lg tracking-widest"
          value={code} onChange={e => setCode(e.target.value)} />
        {error && <p role="alert" className="font-body text-body-sm text-light-primary">{error}</p>}
        <button type="submit" disabled={busy || !code.trim()} className="rounded-full bg-terracotta text-charcoal px-lg py-sm font-label text-label-lg disabled:opacity-50">
          {busy ? 'Bekleyin…' : 'Doğrula ve devam et'}
        </button>
        <div className="flex justify-between font-label text-label-md">
          <button type="button" disabled={busy} onClick={() => setPending(null)}>Vazgeç</button>
          <button type="button" disabled={busy} onClick={() => start(pending.phone, pending.submit)}>Yeni kod al</button>
        </div>
      </form>
    </dialog>
  )
  return { start, modal, busy }
}

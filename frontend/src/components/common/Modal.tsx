import { useEffect, type ReactNode } from 'react'
import { cx } from '../../lib/format'

interface ModalProps {
  open: boolean
  onClose: () => void
  labelledBy: string
  children: ReactNode
  /** Classes of the dialog box */
  dialogClassName: string
  overlayClassName?: string
  id?: string
}

/** Overlay + dialog; closes on backdrop click and Escape */
export function Modal({
  open,
  onClose,
  labelledBy,
  children,
  dialogClassName,
  overlayClassName = 'fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-sm flex items-center justify-center p-md',
  id,
}: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div
      id={id}
      hidden={!open}
      className={overlayClassName}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={labelledBy} className={cx(dialogClassName)}>
        {children}
      </div>
    </div>
  )
}

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { prefersReducedMotion } from '../../lib/format'

interface MobileMenuProps {
  headerRef: RefObject<HTMLElement | null>
  /** Links of the main navigation (rendered as a simple list) */
  links: ReactNode
  /** Non-interactive items (e.g. the signed-in user chip) */
  extras?: ReactNode
  /** Buttons / links from the right side of the header */
  actions?: ReactNode
  /** Render prop for the burger trigger placed at the end of the header bar */
  children: (trigger: ReactNode) => ReactNode
}

/**
 * Hamburger menu below 1100px (port of site.js §1): aria-expanded, Escape closes,
 * focus is trapped between the trigger and the panel, outside clicks close it.
 */
export function MobileMenu({ headerRef, links, extras, actions, children }: MobileMenuProps) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false) // panel present in the DOM (not [hidden])
  const [entered, setEntered] = useState(false) // .is-open (drives the CSS transition)
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const hideTimer = useRef(0)

  const focusables = useCallback(
    () =>
      Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter(
        (el) => el.offsetParent !== null,
      ),
    [],
  )

  const openRef = useRef(false)

  const close = useCallback((returnFocus: boolean) => {
    if (!openRef.current) return
    openRef.current = false
    setOpen(false)
    setEntered(false)
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : 320)
    if (returnFocus) btnRef.current?.focus()
  }, [])

  const openMenu = () => {
    openRef.current = true
    window.clearTimeout(hideTimer.current)
    setMounted(true)
    setOpen(true)
    // Next frame → add .is-open so the opacity/transform transition runs
    requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)))
    window.setTimeout(() => focusables()[0]?.focus({ preventScroll: true }), 50)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close(true)
        return
      }
      if (e.key === 'Tab') {
        const f = [btnRef.current, ...focusables()].filter((x): x is HTMLElement => !!x)
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) close(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onDocClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onDocClick)
    }
  }, [open, close, focusables, headerRef])

  // Switching to the desktop breakpoint closes the panel
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onMq = () => {
      if (mq.matches) close(false)
    }
    mq.addEventListener('change', onMq)
    return () => mq.removeEventListener('change', onMq)
  }, [close])

  useEffect(() => () => window.clearTimeout(hideTimer.current), [])

  const trigger = (
    <button
      ref={btnRef}
      type="button"
      className="nav-burger"
      aria-expanded={open}
      aria-controls="mobile-menu"
      aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'}
      onClick={() => (open ? close(false) : openMenu())}
    >
      <span className="nav-burger__icon" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </button>
  )

  return (
    <>
      {children(trigger)}
      <div
        ref={panelRef}
        id="mobile-menu"
        className={entered ? 'mobile-menu is-open' : 'mobile-menu'}
        hidden={!mounted}
        role="region"
        aria-label="Mobil menü"
        onClick={(e) => {
          if ((e.target as Element).closest('a[href], button')) close(false)
        }}
      >
        <div className="mobile-menu__inner">
          {links}
          {extras && <div className="mobile-menu__extra">{extras}</div>}
          {actions && <div className="mobile-menu__actions">{actions}</div>}
        </div>
      </div>
    </>
  )
}

import { usePatiData } from '../../context/DataContext'
import { logout } from '../../api/client'
import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../../lib/format'
import { Icon } from '../common/Icon'
import { MobileMenu } from './MobileMenu'

const BAR = 'max-w-[1280px] mx-auto px-md lg:px-xl h-[76px] flex items-center justify-between gap-lg'

export function BrandLink() {
  return (
    <Link to="/" className="inline-flex items-center gap-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal rounded-sm">
      <span className="inline-flex items-center justify-center w-xl h-xl rounded-full bg-ivory border border-border-crisp text-terracotta">
        <Icon name="pets" className="text-[18px]" />
      </span>
      <span className="font-title text-title-lg text-charcoal tracking-tight">PatiYuva</span>
    </Link>
  )
}

export interface HeaderNavLink {
  to: string
  label: string
  /** aria-current="page" + active colour */
  current?: boolean
  /** Active colour only (e.g. animal detail under "Dostlarımız") */
  highlighted?: boolean
}

interface HeaderShellProps {
  className: string
  left: ReactNode
  nav?: HeaderNavLink[]
  /** Right-hand items; rendered twice (desktop bar and mobile menu) */
  renderActions: (placement: 'desktop' | 'mobile') => ReactNode
  /** Informational items that move into the mobile menu as plain content */
  renderExtras?: (placement: 'desktop' | 'mobile') => ReactNode
}

/** Shared header frame with the responsive hamburger menu */
export function HeaderShell({ className, left, nav, renderActions, renderExtras }: HeaderShellProps) {
  const headerRef = useRef<HTMLElement>(null)
  return (
    <header ref={headerRef} className={className}>
      <MobileMenu
        headerRef={headerRef}
        links={
          nav && (
            <nav className="mobile-menu__links" aria-label="Ana menü (mobil)">
              {nav.map((l) => (
                <Link key={l.to} to={l.to} aria-current={l.current ? 'page' : undefined}>
                  <span className="font-label text-label-lg">{l.label}</span>
                </Link>
              ))}
            </nav>
          )
        }
        extras={renderExtras?.('mobile')}
        actions={renderActions('mobile')}
      >
        {(trigger) => (
          <div className={BAR}>
            {left}
            {nav && (
              <nav aria-label="Ana menü" className="hidden md:flex items-center gap-xl site-header-nav">
                {nav.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    aria-current={l.current ? 'page' : undefined}
                    className={
                      l.current || l.highlighted
                        ? 'text-light-primary transition-colors duration-state-change'
                        : 'text-charcoal hover:text-light-primary transition-colors duration-state-change'
                    }
                  >
                    <span className="font-label text-label-lg">{l.label}</span>
                  </Link>
                ))}
              </nav>
            )}
            <div className="flex items-center gap-sm site-header-actions">
              {renderExtras?.('desktop')}
              {renderActions('desktop')}
            </div>
            {trigger}
          </div>
        )}
      </MobileMenu>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Public site navigation                                              */
/* ------------------------------------------------------------------ */
export type NavKey = 'animals' | 'supports'

interface NavbarProps {
  /** blur: translucent with backdrop blur; solid: opaque alabaster */
  variant?: 'blur' | 'solid'
  current?: NavKey
  highlighted?: NavKey
  /** "Başvuru Takip" is the current page */
  trackingCurrent?: boolean
  /** When given, "Personel Girişi" opens a modal instead of navigating */
  onStaffLogin?: () => void
}

const SECONDARY_BTN =
  'inline-flex items-center justify-center gap-xs rounded-full bg-ivory hover:bg-light-surface-container-low text-charcoal border border-border-crisp hover:border-light-outline-strong px-lg py-sm transition-colors duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal'
const PRIMARY_BTN =
  'inline-flex items-center justify-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal'

function AdminLogout() {
  return (
    <button type="button" onClick={logout} className={PRIMARY_BTN}>
      <Icon name="logout" className="text-[18px]" />
      <span className="font-label text-label-lg">Çıkış</span>
    </button>
  )
}

export function Navbar({ variant = 'blur', current, highlighted, trackingCurrent, onStaffLogin }: NavbarProps) {
  const { currentUser } = usePatiData()
  const name = currentUser?.full_name.trim()
  const citizenLabel = name && name !== 'Vatandaş' ? name : currentUser?.phone
  const nav: HeaderNavLink[] = [
    { to: '/dostlarimiz', label: 'Dostlarımız', current: current === 'animals', highlighted: highlighted === 'animals' },
    { to: '/acil-destek', label: 'Acil Destek', current: current === 'supports', highlighted: highlighted === 'supports' },
    { to: '/#surec', label: 'Süreç Nasıl İşler?' },
  ]

  const staffBadge = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="20" height="15" rx="3" />
      <circle cx="8.5" cy="11" r="2" />
      <path d="M5 16.5a4 4 0 0 1 7 0M15 10h4m-4 4h3" />
    </svg>
  )

  const staffContent = (
    <>
      {staffBadge}
      <span className="font-label text-label-lg">Personel Girişi</span>
    </>
  )

  return (
    <HeaderShell
      className={cx(
        'border-b border-border-crisp sticky top-0 z-30',
        variant === 'blur' ? 'bg-alabaster/80 backdrop-blur-md' : 'bg-alabaster',
      )}
      left={<BrandLink />}
      nav={nav}
      renderActions={() => (
        <>
          {currentUser?.role === 'citizen' ? (
            <button type="button" className={SECONDARY_BTN} onClick={logout}>
              {citizenLabel && (
                <span className="max-w-[9rem] truncate font-label text-label-lg" title={citizenLabel}>{citizenLabel}</span>
              )}
              <Icon name="logout" className="text-[18px]" />
              <span className="font-label text-label-lg">Çıkış</span>
            </button>
          ) : currentUser ? (
            <Link to="/barinak-paneli" className={currentUser.role === 'admin'
              ? 'inline-flex items-center justify-center gap-xs rounded-full bg-olive text-ivory hover:bg-charcoal px-lg py-sm transition-colors duration-state-change'
              : SECONDARY_BTN}>
              {staffBadge}
              <span className="font-label text-label-lg">Personel Paneli</span>
            </Link>
          ) : onStaffLogin ? (
            <button type="button" className={SECONDARY_BTN} onClick={onStaffLogin}>
              {staffContent}
            </button>
          ) : (
            <Link to="/personel-giris" className={SECONDARY_BTN}>
              {staffContent}
            </Link>
          )}
          {currentUser?.role === 'admin' ? <AdminLogout /> : (
            <Link to="/basvuru-takip" aria-current={trackingCurrent ? 'page' : undefined} className={PRIMARY_BTN}>
              <Icon name="fact_check" className="text-[18px]" />
              <span className="font-label text-label-lg">Başvuru Takip</span>
            </Link>
          )}
        </>
      )}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Minimal header of the staff login page                              */
/* ------------------------------------------------------------------ */
export function AuthHeader() {
  const { currentUser } = usePatiData()
  return (
    <HeaderShell
      className="relative border-b border-border-crisp bg-alabaster/80 backdrop-blur-md"
      left={<BrandLink />}
      renderActions={() => (
        <>
          {currentUser?.role === 'admin' ? <AdminLogout /> : (
            <Link
              to="/basvuru-takip"
              className="inline-flex items-center justify-center gap-xs rounded-full bg-ivory hover:bg-light-surface-container-low text-charcoal border border-border-crisp hover:border-light-outline-strong px-lg py-sm transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
            >
              <Icon name="fact_check" className="text-[18px]" />
              <span className="font-label text-label-lg">Başvuru Takip</span>
            </Link>
          )}
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-xs rounded-full bg-alabaster hover:bg-light-surface-container-low text-charcoal px-md py-sm transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
          >
            <Icon name="arrow_back" className="text-[18px]" />
            <span className="font-label text-label-lg">Siteye Dön</span>
          </Link>
        </>
      )}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Staff panel top bar                                                 */
/* ------------------------------------------------------------------ */
export function DashboardHeader({ userTitle }: { userTitle: string }) {
  return (
    <HeaderShell
      className="border-b border-border-crisp bg-alabaster/80 backdrop-blur-md sticky top-0 z-30"
      left={
        <div className="flex items-center gap-md">
          <BrandLink />
          <span className="hidden sm:inline-flex items-center gap-xs rounded-full bg-olive-tint border border-border-crisp px-md py-xs text-charcoal">
            <Icon name="admin_panel_settings" className="text-[15px] text-olive" />
            <span className="font-label text-label-sm">Yönetim Paneli</span>
          </span>
        </div>
      }
      renderExtras={(placement) => (
        <div
          className={cx(
            placement === 'desktop' && 'hidden',
            'md:inline-flex items-center gap-xs rounded-full bg-ivory border border-border-crisp px-md py-sm',
          )}
        >
          <Icon name="account_circle" className="text-[17px] text-olive" />
          <span className="font-label text-label-md text-charcoal">{userTitle}</span>
        </div>
      )}
      renderActions={() => (
        <>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-xs rounded-full bg-ivory hover:bg-light-surface-container-low text-charcoal border border-border-crisp hover:border-light-outline-strong px-md py-sm transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
          >
            <Icon name="open_in_new" className="text-[17px]" />
            <span className="font-label text-label-md">Siteyi Gör</span>
          </Link>
          <Link
            to="/personel-giris"
            onClick={logout}
            className="inline-flex items-center justify-center gap-xs rounded-full bg-alabaster hover:bg-light-surface-container-low text-charcoal border border-border-crisp px-md py-sm transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
          >
            <Icon name="logout" className="text-[17px]" />
            <span className="font-label text-label-md">Çıkış</span>
          </Link>
        </>
      )}
    />
  )
}

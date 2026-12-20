import { Link } from 'react-router-dom'

interface FooterProps {
  /** Marks the "Gönüllülük" link as the current page */
  volunteerCurrent?: boolean
}

export function Footer({ volunteerCurrent }: FooterProps) {
  return (
    <footer className="border-t border-border-crisp bg-alabaster">
      <div className="max-w-[1280px] mx-auto px-md lg:px-xl py-xl flex flex-col sm:flex-row items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <span className="font-title text-title-md text-charcoal">PatiYuva</span>
          <span className="font-body text-body-sm text-light-on-surface-muted">• Belediye Hayvan Barınağı ve Sahiplendirme Platformu</span>
        </div>
        <div className="flex items-center gap-lg text-light-on-surface-muted">
          <Link to="/dostlarimiz" className="hover:text-charcoal transition-colors duration-state-change">
            <span className="font-body text-body-sm">Sahiplendirme Rehberi</span>
          </Link>
          <Link to="/gonullu-basvuru" aria-current={volunteerCurrent ? 'page' : undefined} className="hover:text-charcoal transition-colors duration-state-change">
            <span className="font-body text-body-sm">Gönüllülük</span>
          </Link>
          <Link to="/#surec" className="hover:text-charcoal transition-colors duration-state-change">
            <span className="font-body text-body-sm">İletişim</span>
          </Link>
        </div>
      </div>
    </footer>
  )
}

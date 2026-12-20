import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { usePageReady } from '../../context/PageReadyContext'
import { prefersReducedMotion } from '../../lib/format'
import { initMotion } from '../../lib/motion'

interface PageContainerProps {
  /** Browser tab title */
  title: string
  children: ReactNode
  /** Minimum height of the frame; short pages (e.g. staff login) use the viewport height */
  minHeightClassName?: string
}

/**
 * Page frame (`min-h-[1024px] flex flex-col` like every original page).
 * Sets the document title, resets the scroll position, scrolls to #hash targets
 * and runs the GSAP entrance/scroll animations on the page's <main>.
 */
export function PageContainer({ title, children, minHeightClassName = 'min-h-[1024px]' }: PageContainerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const ready = usePageReady()
  const { pathname, hash, key } = useLocation()

  useEffect(() => {
    document.title = title
  }, [title])

  // New page → start at the top (hash targets are handled below)
  useLayoutEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  useLayoutEffect(() => {
    const root = document.documentElement
    if (!prefersReducedMotion()) root.classList.add('motion-pending')
    const main = ref.current?.querySelector('main')
    if (!ready || !main) return () => root.classList.remove('motion-pending')

    const cleanup = initMotion(main)
    // Safety: content never stays hidden even if the animation layer fails
    const safety = window.setTimeout(() => root.classList.remove('motion-pending'), 1800)
    return () => {
      window.clearTimeout(safety)
      cleanup()
    }
  }, [ready, pathname])

  // Anchor links such as "/#surec" (also when clicked on the same page)
  useEffect(() => {
    if (!hash || !ready) return
    const target = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (target) target.scrollIntoView()
  }, [hash, key, ready])

  return (
    <div ref={ref} className={`${minHeightClassName} flex flex-col`}>
      {children}
    </div>
  )
}

import { useLayoutEffect, useRef } from 'react'
import { usePageReady } from '../../context/PageReadyContext'
import { cx, prefersReducedMotion } from '../../lib/format'

interface ProgressBarProps {
  /** 0–100 */
  percent: number
  /** Classes of the fill, e.g. "h-full bg-ochre rounded-full" */
  fillClassName: string
  trackClassName?: string
  fillId?: string
}

const canAnimate = () => typeof window !== 'undefined' && 'IntersectionObserver' in window && !prefersReducedMotion()

// Same switch as the original site.js: unfilled bars start at scaleX(0) via CSS
if (canAnimate()) document.documentElement.classList.add('progress-ready')

/**
 * Progress bar that fills with an animation the first time it becomes visible
 * (and waits for the loading screen on the home page). When the value changes
 * later it slides from the previous value instead of starting from 0.
 */
export function ProgressBar({
  percent,
  fillClassName,
  trackClassName = 'w-full h-sm bg-light-surface-container-low rounded-full overflow-hidden',
  fillId,
}: ProgressBarProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLDivElement>(null)
  const lastPct = useRef<number | null>(null)
  const ready = usePageReady()

  useLayoutEffect(() => {
    const track = trackRef.current
    const el = fillRef.current
    if (!track || !el || !canAnimate()) return

    const fill = (from: number) => {
      el.style.transition = 'none'
      el.style.transform = `scaleX(${from})`
      void el.offsetWidth // apply the start state
      el.style.transition = ''
      el.style.transform = ''
      el.classList.add('is-filled')
    }

    // Value changed after the first fill → slide from the previous value
    if (lastPct.current !== null) {
      if (lastPct.current !== percent && percent > 0) fill(lastPct.current / percent)
      lastPct.current = percent
      return
    }
    if (!ready) return

    // The fill itself starts at zero width, so the track is observed
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting && track.offsetWidth > 0) {
            io.disconnect()
            lastPct.current = percent
            fill(0)
          }
        })
      },
      { threshold: 0 },
    )
    io.observe(track)
    return () => io.disconnect()
  }, [percent, ready])

  return (
    <div ref={trackRef} className={trackClassName}>
      <div ref={fillRef} id={fillId} data-progress="" className={cx(fillClassName)} style={{ width: `${percent}%` }} />
    </div>
  )
}

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'

interface PageLoaderProps {
  /** Hero section: only the assets inside it are waited for */
  heroRef: RefObject<HTMLElement | null>
  /** Hero video whose download progress drives 70% of the bar */
  videoRef: RefObject<HTMLVideoElement | null>
  onDone: () => void
}

const SAFETY_MS = 30000 // open the page at the latest after this time
const VIDEO_WEIGHT = 0.7

/**
 * Home page loading screen (port of page-loader.js).
 * While it is mounted `html.is-loading` hides everything except #page-loader.
 * It closes as soon as the hero section's own assets are ready:
 * progress = hero video buffer (70%) + hero images and web fonts (30%).
 * The rest of the page keeps loading in the background.
 */
export function PageLoader({ heroRef, videoRef, onDone }: PageLoaderProps) {
  const barRef = useRef<HTMLSpanElement>(null)
  const pctRef = useRef<HTMLSpanElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  const [removed, setRemoved] = useState(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useLayoutEffect(() => {
    document.documentElement.classList.add('is-loading')
    return () => document.documentElement.classList.remove('is-loading')
  }, [])

  useEffect(() => {
    let videoProgress = 0
    let assetsDone = 0
    let assetsTotal = 0
    let videoReady = false
    let assetsReady = false
    let finished = false
    let shown = 0
    let cancelled = false
    const timers: number[] = []
    const cleanups: (() => void)[] = []

    const listen = (target: EventTarget, type: string, fn: () => void, once = false) => {
      target.addEventListener(type, fn, { once })
      cleanups.push(() => target.removeEventListener(type, fn))
    }

    const finish = () => {
      if (finished || cancelled) return
      finished = true
      setLeaving(true)
      document.documentElement.classList.remove('is-loading')
      onDoneRef.current()
      timers.push(window.setTimeout(() => setRemoved(true), 700))
    }

    const target = () => {
      const a = assetsTotal ? assetsDone / assetsTotal : 1
      return VIDEO_WEIGHT * videoProgress + (1 - VIDEO_WEIGHT) * a
    }

    // The bar eases towards the target; when everything is ready and the bar is full the screen closes
    const tick = () => {
      if (cancelled) return
      const t = videoReady && assetsReady ? 1 : Math.min(target(), 0.99)
      shown += (t - shown) * 0.12
      if (t === 1 && shown > 0.995) shown = 1
      const p = Math.round(shown * 100)
      if (barRef.current) barRef.current.style.transform = `scaleX(${shown})`
      if (pctRef.current) pctRef.current.textContent = `%${p}`
      trackRef.current?.setAttribute('aria-valuenow', String(p))
      if (shown === 1) {
        timers.push(window.setTimeout(finish, 250))
        return
      }
      schedule()
    }

    // rAF may pause in background tabs; a timer keeps the loop running
    const schedule = () => {
      let ran = false
      const go = () => {
        if (!ran) {
          ran = true
          tick()
        }
      }
      requestAnimationFrame(go)
      timers.push(window.setTimeout(go, 100))
    }

    /* ---- video: follow the browser's buffer progress ---- */
    const video = videoRef.current
    const videoDone = () => {
      videoProgress = 1
      videoReady = true
    }
    const hasPlayableSource =
      !!video && Array.from(video.querySelectorAll('source')).some((s) => !s.type || video.canPlayType(s.type) !== '')
    if (!video || !hasPlayableSource) {
      videoDone()
    } else {
      video.preload = 'auto'
      const check = () => {
        if (videoReady) return
        const d = video.duration
        if (d && Number.isFinite(d) && video.buffered.length) {
          const end = video.buffered.end(video.buffered.length - 1)
          videoProgress = Math.min(0.98, end / d)
          if (end >= d - 0.05 && video.readyState >= 3) videoDone()
        }
      }
      ;['progress', 'loadedmetadata', 'canplaythrough', 'suspend'].forEach((ev) => listen(video, ev, check))
      // The browser stopped downloading and can play through → ready
      listen(video, 'suspend', () => {
        if (video.readyState >= 4) videoDone()
      })
      listen(video, 'error', videoDone, true)
      video.load()
      check()
    }

    /* ---- hero images + fonts (the hero heading needs them) ---- */
    const one = () => {
      assetsDone += 1
      if (assetsDone >= assetsTotal) assetsReady = true
    }
    const imgs = Array.from(heroRef.current?.querySelectorAll('img') ?? [])
    assetsTotal = imgs.length + 1 // + fonts
    imgs.forEach((img) => {
      if (img.complete) one()
      else {
        listen(img, 'load', one, true)
        listen(img, 'error', one, true)
      }
    })
    ;(document.fonts ? document.fonts.ready : Promise.resolve()).then(one, one)

    schedule()
    timers.push(
      window.setTimeout(() => {
        videoReady = true
        assetsReady = true
      }, SAFETY_MS),
    )

    return () => {
      cancelled = true
      timers.forEach((t) => window.clearTimeout(t))
      cleanups.forEach((fn) => fn())
    }
  }, [heroRef, videoRef])

  if (removed) return null

  return createPortal(
    <div id="page-loader" aria-live="polite" className={leaving ? 'is-leaving' : undefined}>
      <div className="page-loader__inner">
        <span className="page-loader__paw" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
            <ellipse cx="12" cy="15.6" rx="5" ry="4.2" />
            <ellipse cx="5.6" cy="9.6" rx="2" ry="2.6" />
            <ellipse cx="9.6" cy="5.8" rx="2" ry="2.7" />
            <ellipse cx="14.4" cy="5.8" rx="2" ry="2.7" />
            <ellipse cx="18.4" cy="9.6" rx="2" ry="2.6" />
          </svg>
        </span>
        <span className="page-loader__brand">PatiYuva</span>
        <span className="page-loader__text">Dostlarımız hazırlanıyor…</span>
        <div ref={trackRef} className="page-loader__track" role="progressbar" aria-label="Sayfa yükleniyor" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
          <span ref={barRef} className="page-loader__bar" />
        </div>
        <span ref={pctRef} className="page-loader__pct">
          %0
        </span>
      </div>
    </div>,
    document.body,
  )
}

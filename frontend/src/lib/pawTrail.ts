/**
 * Hero paw-trail animation (port of assets/js/paw-trail.js).
 * Places small paws along the <path> of every [data-paw-trail] SVG inside `root`
 * in a left/right stepping pattern and lets them appear and fade in turn.
 * data-paw-dir="down" → from path start to end, "up" → from end to start.
 */
import { prefersReducedMotion } from './format'

const NS = 'http://www.w3.org/2000/svg'
const STEPS_MAX = 16 // paws on a wide screen
const STEP_MS = 420 // time between two steps
const VISIBLE = 10 // steps a paw stays visible
const FADE_MS = 1600 // fade-out time
const SIDE = 9 // left/right offset from the path (viewBox units)
const PAW_SCALE = 1.35

function pawShape(): SVGGElement {
  const g = document.createElementNS(NS, 'g')
  g.setAttribute('fill', 'currentColor')
  ;[
    [0, 3.2, 4.6, 3.8],
    [-5.2, -2.6, 1.7, 2.3],
    [-1.9, -5.6, 1.7, 2.4],
    [1.9, -5.6, 1.7, 2.4],
    [5.2, -2.6, 1.7, 2.3],
  ].forEach(([cx, cy, rx, ry]) => {
    const el = document.createElementNS(NS, 'ellipse')
    el.setAttribute('cx', String(cx))
    el.setAttribute('cy', String(cy))
    el.setAttribute('rx', String(rx))
    el.setAttribute('ry', String(ry))
    g.appendChild(el)
  })
  return g
}

function build(svg: SVGSVGElement, reduce: boolean) {
  const path = svg.querySelector('path')
  if (!path || !path.getTotalLength) return
  svg.querySelectorAll('.paw-holder').forEach((h) => h.remove())
  const w = svg.getBoundingClientRect().width
  if (!w) return
  // Smaller SVG → smaller paws; compensate so they stay readable on narrow screens
  const scale = PAW_SCALE * Math.min(1.8, Math.max(1, 130 / w))
  const STEPS = Math.max(8, Math.min(STEPS_MAX, Math.round((STEPS_MAX * w) / 150)))
  const up = svg.getAttribute('data-paw-dir') === 'up'
  const len = path.getTotalLength()
  const cycle = STEPS * STEP_MS
  const show = 0.03
  const hold = Math.min(VISIBLE, Math.round(STEPS * 0.6)) / STEPS
  const fadeEnd = Math.min(0.97, hold + FADE_MS / cycle)

  for (let i = 0; i < STEPS; i++) {
    const t = (i + 0.5) / STEPS
    const d = (up ? 1 - t : t) * len
    const p = path.getPointAtLength(d)
    const q = path.getPointAtLength(Math.min(len, Math.max(0, d + (up ? -1 : 1))))
    const ang = Math.atan2(q.y - p.y, q.x - p.x)
    const side = i % 2 ? SIDE : -SIDE
    const x = p.x + Math.cos(ang + Math.PI / 2) * side
    const y = p.y + Math.sin(ang + Math.PI / 2) * side

    const holder = document.createElementNS(NS, 'g')
    holder.setAttribute('class', 'paw-holder')
    holder.setAttribute(
      'transform',
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((ang * 180) / Math.PI + 90).toFixed(1)}) scale(${scale.toFixed(2)})`,
    )
    const paw = pawShape()
    paw.setAttribute('class', 'paw')
    holder.appendChild(paw)
    svg.appendChild(holder)

    if (reduce || !paw.animate) continue
    try {
      paw.animate(
        [
          { opacity: 0, transform: 'scale(.6)', offset: 0 },
          { opacity: 1, transform: 'scale(1)', offset: show },
          { opacity: 1, transform: 'scale(1)', offset: hold },
          { opacity: 0, transform: 'scale(1)', offset: fadeEnd },
          { opacity: 0, transform: 'scale(1)', offset: 1 },
        ],
        { duration: cycle, delay: i * STEP_MS, iterations: Infinity, easing: 'ease-out', fill: 'backwards' },
      )
    } catch {
      /* one failing paw must not stop the others */
    }
  }
}

export function initPawTrails(root: HTMLElement): () => void {
  const reduce = prefersReducedMotion()
  const trails = Array.from(root.querySelectorAll<SVGSVGElement>('[data-paw-trail]'))
  const buildAll = () => trails.forEach((svg) => build(svg, reduce))
  buildAll()

  // Rebuild when the breakpoint changes (trail length changes)
  let lastW = window.innerWidth
  let timer = 0
  const onResize = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (window.innerWidth === lastW) return
      lastW = window.innerWidth
      buildAll()
    }, 200)
  }
  window.addEventListener('resize', onResize)

  return () => {
    window.removeEventListener('resize', onResize)
    window.clearTimeout(timer)
    trails.forEach((svg) => svg.querySelectorAll('.paw-holder').forEach((h) => h.remove()))
  }
}

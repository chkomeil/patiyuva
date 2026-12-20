/**
 * Entrance & scroll animations (GSAP + ScrollTrigger) — a 1:1 port of the
 * original assets/js/motion.js, scoped to one <main> element and fully reversible
 * so it can run on every route change.
 *
 * Opt-in hooks (same as the original markup):
 *  - data-motion-hero        → explicit hero root
 *  - data-motion="off"       → element and subtree are left alone
 *  - data-motion="type"      → typewriter text with caret, each letter un-blurs
 *  - data-motion="blur-in"   → starts blurred, sharpens after a delay (data-motion-delay)
 *  - data-count-up           → number counts up from 0 (data-count-delay)
 */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './format'

gsap.registerPlugin(ScrollTrigger)

const EASE = 'power3.out'
const CLEAR = 'transform,opacity,visibility,transition'
const TYPE_SEL = '[data-motion="type"]'
const LEAF_TAGS = /^(H[1-6]|P|A|BUTTON|FORM|IMG|VIDEO|PICTURE|SVG|TABLE|UL|OL|LI|ARTICLE|BLOCKQUOTE|FIGURE|LABEL|INPUT|SELECT|TEXTAREA|SPAN)$/
const BLOCK_TAGS = /^(DIV|SECTION|ARTICLE|ASIDE|HEADER|FOOTER|FORM|UL|OL|FIGURE|NAV|P|H[1-6]|TABLE|BLOCKQUOTE|PICTURE|IMG|VIDEO)$/
// Surfaces with a background / frame are animated as one piece (card, panel, strip)
const SURFACE = /(^|\s)(bg-(?!transparent)[\w\-[\]#/.]+|border(?![-](?:t|b|l|r|x|y)\b)(?:\s|$)|rounded-(?:lg|xl|2xl|md))/

type Cleanup = () => void

function isHidden(el: Element): boolean {
  return !!el.closest('[hidden], [aria-hidden="true"], [data-motion="off"], dialog, [role="dialog"]') || el.getClientRects().length === 0
}

function isSurface(el: Element): boolean {
  const cls = typeof el.className === 'string' ? el.className : ''
  return SURFACE.test(cls)
}

function elementChildren(el: Element): HTMLElement[] {
  return Array.from(el.children).filter(
    (c): c is HTMLElement => !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(c.tagName) && !isHidden(c),
  )
}

/** Is the element a "leaf" (animated in one piece) or only a layout wrapper? */
function collectLeaves(node: Element, out: HTMLElement[]): HTMLElement[] {
  elementChildren(node).forEach((child) => {
    const kids = elementChildren(child)
    const hasBlockKids = kids.some((k) => BLOCK_TAGS.test(k.tagName))
    if (getComputedStyle(child).position === 'absolute') return // decorative layers
    if (child.matches(TYPE_SEL)) return // typewriter runs separately
    if (child.querySelector(TYPE_SEL)) {
      collectLeaves(child, out)
      return
    }
    if (LEAF_TAGS.test(child.tagName) || isSurface(child) || !hasBlockKids || kids.length < 2) out.push(child)
    else collectLeaves(child, out)
  })
  return out
}

/** CSS transitions on transform/opacity would fight GSAP: switch them off temporarily */
function neutraliseTransitions(els: HTMLElement[]) {
  els.forEach((el) => {
    const tp = getComputedStyle(el).transitionProperty || ''
    if (/all|transform|opacity/.test(tp)) el.style.transition = 'none'
  })
}

export function initMotion(main: HTMLElement): Cleanup {
  const root = document.documentElement
  const release = () => root.classList.remove('motion-pending')

  if (prefersReducedMotion()) {
    release()
    return () => {}
  }

  const cleanups: Cleanup[] = []
  const timers: number[] = []
  const later = (fn: () => void, ms: number) => {
    timers.push(window.setTimeout(fn, ms))
  }

  const ctx = gsap.context(() => {
    /* ---------------------------------------------------------------- */
    /* 1) Hero entrance timeline                                         */
    /* ---------------------------------------------------------------- */
    const findHero = (): HTMLElement | null => {
      const explicit = main.querySelector<HTMLElement>('[data-motion-hero]')
      if (explicit) return explicit
      const h1 = main.querySelector('h1')
      if (!h1) return null
      const section = h1.closest('section')
      if (section && main.contains(section)) return section
      let contentRoot: Element = main
      while (elementChildren(contentRoot).length === 1) contentRoot = elementChildren(contentRoot)[0]
      let node: HTMLElement = h1
      while (node.parentElement && node.parentElement !== contentRoot && node.parentElement !== main) node = node.parentElement
      return node
    }

    const hero = findHero()
    let heroTargets: HTMLElement[] = []

    if (hero && !isHidden(hero)) {
      const leaves = collectLeaves(hero, [])
      const buckets: Record<'heading' | 'text' | 'cta' | 'media', HTMLElement[]> = { heading: [], text: [], cta: [], media: [] }

      leaves.forEach((el) => {
        const tag = el.tagName
        const textLen = (el.textContent || '').trim().length
        if (tag === 'H1' || el.querySelector('h1')) buckets.heading.push(el)
        else if (/^(IMG|VIDEO|PICTURE|SVG)$/.test(tag) || (el.querySelector('img, video') && textLen < 24)) buckets.media.push(el)
        else if (/^(A|BUTTON|FORM)$/.test(tag) || (!isSurface(el) && el.querySelector('a[href], button') && !el.querySelector('p, h2, h3')))
          buckets.cta.push(el)
        else buckets.text.push(el)
      })

      // Large decorative media pinned inside cards (e.g. the home page animal figures)
      const decoMedia = Array.from(hero.querySelectorAll<HTMLElement>('img, video')).filter((m) => {
        if (isHidden(m)) return false
        const r = m.getBoundingClientRect()
        const inLeafMedia = buckets.media.some((b) => b === m || b.contains(m))
        return !inLeafMedia && r.width >= 120 && r.height >= 80
      })

      heroTargets = [...buckets.heading, ...buckets.text, ...buckets.cta, ...buckets.media, ...decoMedia]
      neutraliseTransitions(heroTargets)

      const targets = heroTargets
      const tl = gsap.timeline({
        defaults: { ease: EASE, duration: 1 },
        delay: 0.1,
        onComplete: () => {
          if (targets.length) gsap.set(targets, { clearProps: CLEAR })
        },
      })

      const setIf = (els: HTMLElement[], vars: gsap.TweenVars) => {
        if (els.length) gsap.set(els, vars)
      }
      setIf(buckets.heading, { autoAlpha: 0, y: 28 })
      setIf(buckets.text, { autoAlpha: 0, y: 20 })
      setIf(buckets.cta, { autoAlpha: 0, y: 16 })
      setIf([...buckets.media, ...decoMedia], { autoAlpha: 0, y: 24, scale: 0.985, transformOrigin: '50% 100%' })

      if (buckets.heading.length) tl.to(buckets.heading, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 })
      if (buckets.text.length) tl.to(buckets.text, { autoAlpha: 1, y: 0, stagger: 0.09 }, buckets.heading.length ? '-=0.75' : 0)
      if (buckets.cta.length) tl.to(buckets.cta, { autoAlpha: 1, y: 0, stagger: 0.08 }, '-=0.75')
      if (buckets.media.length + decoMedia.length) {
        tl.to([...buckets.media, ...decoMedia], { autoAlpha: 1, y: 0, scale: 1, duration: 1.2, stagger: 0.1 }, '-=0.8')
      }
    }

    /* ---------------------------------------------------------------- */
    /* 1b) Typewriter: [data-motion="type"] (opacity only → no layout shift) */
    /* ---------------------------------------------------------------- */
    const typewriter = (el: HTMLElement, delay: number) => {
      const originalHTML = el.innerHTML
      const originalPosition = el.style.position
      el.setAttribute('aria-label', (el.textContent || '').replace(/\s+/g, ' ').trim())

      type CharSpan = HTMLSpanElement & { _pause?: number }
      const chars: CharSpan[] = []
      let pause = 0
      const split = (node: Node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === 3) {
            const frag = document.createDocumentFragment()
            ;(child.textContent || '').split(/(\s+)/).forEach((part) => {
              if (!part) return
              if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(part))
                if (chars.length) pause = Math.max(pause, 1.5)
                return
              }
              const word = document.createElement('span')
              word.style.whiteSpace = 'nowrap'
              word.setAttribute('aria-hidden', 'true')
              Array.from(part).forEach((ch) => {
                const s = document.createElement('span') as CharSpan
                s.textContent = ch
                s._pause = pause
                pause = 0
                word.appendChild(s)
                chars.push(s)
              })
              frag.appendChild(word)
            })
            node.replaceChild(frag, child)
          } else if (child.nodeType === 1) {
            if ((child as Element).tagName === 'BR') {
              if (chars.length) pause = 5
            } else split(child)
          }
        })
      }
      split(el)
      if (!chars.length) return

      let restored = false
      const restore = () => {
        if (restored) return
        restored = true
        el.innerHTML = originalHTML
        el.style.position = originalPosition
        el.removeAttribute('aria-label')
      }
      cleanups.push(restore)

      gsap.set(chars, { opacity: 0, filter: 'blur(10px)' })
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative'

      const caret = document.createElement('span')
      caret.setAttribute('aria-hidden', 'true')
      caret.style.cssText =
        'position:absolute;left:0;top:0;width:0.055em;border-radius:2px;background:currentColor;pointer-events:none;will-change:transform,opacity;'
      el.appendChild(caret)

      const placeCaret = (charEl: HTMLElement, after: boolean) => {
        const base = el.getBoundingClientRect()
        const r = charEl.getBoundingClientRect()
        const gap = parseFloat(getComputedStyle(el).fontSize) * 0.04
        gsap.set(caret, {
          x: (after ? r.right + gap : r.left - gap) - base.left,
          y: r.top - base.top + r.height * 0.14,
          height: r.height * 0.72,
        })
      }
      placeCaret(chars[0], false)

      const blink = gsap.to(caret, { opacity: 0, duration: 0.45, ease: 'steps(1)', repeat: -1, yoyo: true, paused: true })
      const STEP = 0.085
      const tl = gsap.timeline({ delay })
      let t = 0
      chars.forEach((c) => {
        t += STEP * (1 + (c._pause || 0)) * gsap.utils.random(0.85, 1.15)
        tl.call(
          () => {
            gsap.to(c, { opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out' })
            placeCaret(c, true)
          },
          undefined,
          t,
        )
      })

      tl.call(() => { blink.play() }, undefined, t + 0.1)
        .to(caret, { opacity: 0, duration: 0.4, ease: 'power2.out', onStart: () => { blink.kill() } }, t + 2.6)
        .call(() => {
          caret.remove()
          restore()
        })

      // Safety: the text must never stay hidden
      later(() => {
        if (el.contains(caret)) {
          tl.kill()
          blink.kill()
          caret.remove()
          restore()
        }
      }, (delay + t + 6) * 1000)
    }

    main.querySelectorAll<HTMLElement>(TYPE_SEL).forEach((el) => {
      if (isHidden(el)) return
      if (hero && hero.contains(el)) {
        typewriter(el, 0.25)
        return
      }
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => typewriter(el, 0) })
    })

    /* ---------------------------------------------------------------- */
    /* 1b+) Blur-in: [data-motion="blur-in"]                              */
    /* ---------------------------------------------------------------- */
    main.querySelectorAll<HTMLElement>('[data-motion="blur-in"]').forEach((el) => {
      if (el.closest('[hidden]') || !el.getClientRects().length) return
      let delay = parseFloat(el.getAttribute('data-motion-delay') || '')
      if (Number.isNaN(delay)) delay = 0.9
      gsap.set(el, { opacity: 0.35, filter: 'blur(12px)', y: 10, willChange: 'transform, opacity, filter' })
      ScrollTrigger.create({
        trigger: el,
        start: 'top 95%',
        once: true,
        onEnter: () => {
          gsap.to(el, {
            opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.3, delay, ease: EASE,
            onComplete: () => { gsap.set(el, { clearProps: 'opacity,filter,transform,willChange' }) },
          })
        },
      })
      later(() => {
        if (parseFloat(getComputedStyle(el).opacity) < 0.99) gsap.to(el, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.6, overwrite: true })
      }, (delay + 6) * 1000)
    })

    /* ---------------------------------------------------------------- */
    /* 1c) Count-up: [data-count-up]                                     */
    /* ---------------------------------------------------------------- */
    const countUp = (el: HTMLElement, delay: number) => {
      const raw = (el.textContent || '').trim()
      const m = raw.match(/^([^\d]*)(\d[\d.,]*)(.*)$/)
      if (!m) return
      const target = parseInt(m[2].replace(/[.,]/g, ''), 10)
      const format = (n: number) => m[1] + Math.round(n).toLocaleString('tr-TR') + m[3]

      // Lock the final width so neighbours do not shift while counting
      el.style.minWidth = el.getBoundingClientRect().width + 'px'
      el.style.textAlign = 'right'
      el.setAttribute('aria-label', raw)
      el.textContent = format(0)

      const finish = () => {
        el.textContent = raw
        el.style.minWidth = ''
        el.style.textAlign = ''
        el.removeAttribute('aria-label')
      }
      cleanups.push(finish)

      const counter = { v: 0 }
      gsap.to(counter, {
        v: target,
        duration: 3.2,
        delay,
        ease: 'power2.inOut',
        onUpdate: () => { el.textContent = format(counter.v) },
        onComplete: finish,
      })
    }

    main.querySelectorAll<HTMLElement>('[data-count-up]').forEach((el) => {
      if (el.closest('[hidden]') || !el.getClientRects().length) return
      ScrollTrigger.create({
        trigger: el,
        start: 'top 95%',
        once: true,
        onEnter: () => countUp(el, parseFloat(el.getAttribute('data-count-delay') || '') || 1.4),
      })
    })

    /* ---------------------------------------------------------------- */
    /* 2) Scroll reveal: sections, cards, lists                          */
    /* ---------------------------------------------------------------- */
    const revealTargets = collectLeaves(main, []).filter((el) => !(hero && (hero === el || hero.contains(el) || el.contains(hero))))
    neutraliseTransitions(revealTargets)
    if (revealTargets.length) gsap.set(revealTargets, { autoAlpha: 0, y: 24 })

    const revealed = new WeakSet<HTMLElement>()
    const reveal = (batch: Element[]) => {
      const fresh = (batch as HTMLElement[]).filter((el) => !revealed.has(el))
      if (!fresh.length) return
      fresh.forEach((el) => revealed.add(el))
      gsap.to(fresh, {
        autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.09, overwrite: true,
        onComplete: () => { gsap.set(fresh, { clearProps: CLEAR }) },
      })
    }

    if (revealTargets.length) {
      ScrollTrigger.batch(revealTargets, { start: 'top 90%', once: true, interval: 0.12, batchMax: 6, onEnter: reveal })
    }

    // Start states are applied: <main> may become visible now
    release()

    /* ---------------------------------------------------------------- */
    /* 3) Safety nets                                                    */
    /* ---------------------------------------------------------------- */
    const revealAllPending = () => reveal(revealTargets)

    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    cleanups.push(() => window.removeEventListener('load', onLoad))
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh())

    // Filters, tabs, modals change the layout → recompute triggers
    let refreshTimer = 0
    const mo = new MutationObserver(() => {
      window.clearTimeout(refreshTimer)
      refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh()
        const vh = window.innerHeight
        reveal(
          revealTargets.filter((el) => {
            const r = el.getBoundingClientRect()
            return r.top < vh && r.bottom > 0
          }),
        )
      }, 120)
    })
    mo.observe(main, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'], childList: true })
    cleanups.push(() => {
      mo.disconnect()
      window.clearTimeout(refreshTimer)
    })

    // Bottom of the page reached (short pages / last sections): show everything
    ScrollTrigger.create({ trigger: document.body, start: 'bottom bottom+=2', once: true, onEnter: revealAllPending })

    const onPrint = () => {
      revealAllPending()
      if (heroTargets.length) gsap.set(heroTargets, { clearProps: CLEAR })
    }
    window.addEventListener('beforeprint', onPrint)
    cleanups.push(() => window.removeEventListener('beforeprint', onPrint))

    const onVisibility = () => {
      if (document.visibilityState === 'visible') ScrollTrigger.refresh()
    }
    document.addEventListener('visibilitychange', onVisibility)
    cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility))
  }, main)

  return () => {
    timers.forEach((t) => window.clearTimeout(t))
    ctx.revert()
    cleanups.forEach((fn) => fn())
    release()
  }
}

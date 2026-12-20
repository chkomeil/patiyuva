/*!
 * PatiYuva — giriş & scroll animasyonları (GSAP + ScrollTrigger)
 *
 * Tasarım ilkeleri
 *  - Yalnızca transform (y, scale) ve opacity animasyonu: layout shift yok.
 *  - Sade, oturaklı ritim: power3.out, kısa mesafe (16–28px), zıplama yok.
 *  - Her öğe yalnızca ilk görünümde animasyonlanır (once: true).
 *  - Hiçbir öğe opacity:0'da kalamaz: GSAP yoksa / reduced-motion açıksa hiçbir şey
 *    gizlenmez; animasyon bitince inline stiller temizlenir; sayfa sonunda ve
 *    güvenlik zamanlayıcısıyla bekleyen her öğe görünür hale getirilir.
 *
 * Seçimi elle yönlendirmek için (opsiyonel):
 *  - data-motion-hero  → hero kökü olarak kullanılır
 *  - data-motion="off" → öğe ve alt ağacı giriş/scroll animasyonuna dahil edilmez
 *  - data-motion="type"→ metin daktilo efektiyle harf harf yazılır (imleçli); her harf
 *                        bulanık belirip netleşir
 *  - data-motion="blur-in" → kısa gecikmeyle bulanık + yarı saydam başlayıp netleşir
 *                        (data-motion-delay="saniye" ile gecikme ayarlanabilir)
 *  - data-count-up     → içindeki sayı 0'dan hedef değere yükselir ("48+", "124" gibi);
 *                        data-count-delay="saniye" ile başlangıç gecikmesi ayarlanabilir;
 *                        data-motion="off" alanının içinde de çalışır
 */
(function () {
  // Ana sayfada yükleme ekranı bitene kadar bekler (patiyuvaReady); diğer sayfalarda hemen çalışır.
  function run() {
  'use strict';

  var root = document.documentElement;
  var release = function () { root.classList.remove('motion-pending'); };

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;

  // GSAP yüklenemediyse ya da kullanıcı hareketi azaltmak istiyorsa: içerik olduğu gibi görünsün.
  if (reduceMotion || !gsap || !ScrollTrigger) { release(); return; }

  gsap.registerPlugin(ScrollTrigger);

  var main = document.querySelector('main');
  if (!main) { release(); return; }

  var EASE = 'power3.out';
  var CLEAR = 'transform,opacity,visibility,transition';
  var TYPE_SEL = '[data-motion="type"]';

  /* ------------------------------------------------------------------ */
  /* Yardımcılar                                                         */
  /* ------------------------------------------------------------------ */

  var LEAF_TAGS = /^(H[1-6]|P|A|BUTTON|FORM|IMG|VIDEO|PICTURE|SVG|TABLE|UL|OL|LI|ARTICLE|BLOCKQUOTE|FIGURE|LABEL|INPUT|SELECT|TEXTAREA|SPAN)$/;
  var BLOCK_TAGS = /^(DIV|SECTION|ARTICLE|ASIDE|HEADER|FOOTER|FORM|UL|OL|FIGURE|NAV|P|H[1-6]|TABLE|BLOCKQUOTE|PICTURE|IMG|VIDEO)$/;
  // Arka planı / çerçevesi olan "yüzey" öğeler bütün halinde animasyonlanır (kart, panel, şerit).
  var SURFACE = /(^|\s)(bg-(?!transparent)[\w\-\[\]#/.]+|border(?![-](?:t|b|l|r|x|y)\b)(?:\s|$)|rounded-(?:lg|xl|2xl|md))/;

  function isHidden(el) {
    return !!el.closest('[hidden], [aria-hidden="true"], [data-motion="off"], dialog, [role="dialog"]') ||
      el.getClientRects().length === 0;
  }

  function isSurface(el) {
    var cls = typeof el.className === 'string' ? el.className : '';
    return SURFACE.test(cls);
  }

  function elementChildren(el) {
    return Array.prototype.filter.call(el.children, function (c) {
      return c.nodeType === 1 && !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(c.tagName) && !isHidden(c);
    });
  }

  // Bir öğeyi "yaprak" (tek parça animasyonlanacak blok) mı yoksa sadece yerleşim sarmalayıcısı mı sayıyoruz?
  function collectLeaves(node, out) {
    elementChildren(node).forEach(function (child) {
      var kids = elementChildren(child);
      var hasBlockKids = kids.some(function (k) { return BLOCK_TAGS.test(k.tagName); });
      var isAbsoluteDeco = getComputedStyle(child).position === 'absolute';

      if (isAbsoluteDeco) return; // dekoratif katmanlar ayrı ele alınır
      if (child.matches(TYPE_SEL)) return; // daktilo efekti ayrı çalışır
      if (child.querySelector(TYPE_SEL)) { collectLeaves(child, out); return; }
      if (LEAF_TAGS.test(child.tagName) || isSurface(child) || !hasBlockKids || kids.length < 2) {
        out.push(child);
      } else {
        collectLeaves(child, out);
      }
    });
    return out;
  }

  // CSS transition'ı transform/opacity'yi kapsıyorsa GSAP ile çakışmasın diye geçici olarak kapat.
  function neutraliseTransitions(els) {
    els.forEach(function (el) {
      var tp = getComputedStyle(el).transitionProperty || '';
      if (/all|transform|opacity/.test(tp)) el.style.transition = 'none';
    });
  }

  /* ------------------------------------------------------------------ */
  /* 1) Hero giriş timeline'ı                                            */
  /* ------------------------------------------------------------------ */

  function findHero() {
    var explicit = main.querySelector('[data-motion-hero]');
    if (explicit) return explicit;
    var h1 = main.querySelector('h1');
    if (!h1) return null;
    // h1'i içeren en yakın section; yoksa içerik kökünün h1'i içeren doğrudan çocuğu.
    var section = h1.closest('section');
    if (section && main.contains(section)) return section;
    var contentRoot = main;
    while (elementChildren(contentRoot).length === 1) contentRoot = elementChildren(contentRoot)[0];
    var node = h1;
    while (node.parentElement && node.parentElement !== contentRoot && node.parentElement !== main) {
      node = node.parentElement;
    }
    return node;
  }

  var hero = findHero();
  var heroTargets = [];

  if (hero && !isHidden(hero)) {
    var leaves = collectLeaves(hero, []);
    var buckets = { heading: [], text: [], cta: [], media: [] };

    leaves.forEach(function (el) {
      var tag = el.tagName;
      var textLen = (el.textContent || '').trim().length;
      if (tag === 'H1' || el.querySelector('h1')) buckets.heading.push(el);
      else if (/^(IMG|VIDEO|PICTURE|SVG)$/.test(tag) || (el.querySelector('img, video') && textLen < 24)) buckets.media.push(el);
      else if (/^(A|BUTTON|FORM)$/.test(tag) || (!isSurface(el) && el.querySelector('a[href], button') && !el.querySelector('p, h2, h3'))) buckets.cta.push(el);
      else buckets.text.push(el);
    });

    // Kart içine sabitlenmiş büyük dekoratif görseller/videolar (ör. ana sayfadaki hayvan figürleri).
    var decoMedia = Array.prototype.filter.call(hero.querySelectorAll('img, video'), function (m) {
      if (isHidden(m)) return false;
      var r = m.getBoundingClientRect();
      var inLeafMedia = buckets.media.some(function (b) { return b === m || b.contains(m); });
      return !inLeafMedia && r.width >= 120 && r.height >= 80;
    });

    heroTargets = [].concat(buckets.heading, buckets.text, buckets.cta, buckets.media, decoMedia);
    neutraliseTransitions(heroTargets);

    var tl = gsap.timeline({
      defaults: { ease: EASE, duration: 1 },
      delay: 0.1,
      onComplete: function () { if (heroTargets.length) gsap.set(heroTargets, { clearProps: CLEAR }); }
    });

    // Başlangıç durumlarını tek seferde uygula (ilk boyamadan önce: main hâlâ visibility:hidden).
    var setIf = function (els, vars) { if (els.length) gsap.set(els, vars); };
    setIf(buckets.heading, { autoAlpha: 0, y: 28 });
    setIf(buckets.text, { autoAlpha: 0, y: 20 });
    setIf(buckets.cta, { autoAlpha: 0, y: 16 });
    setIf(buckets.media.concat(decoMedia), { autoAlpha: 0, y: 24, scale: 0.985, transformOrigin: '50% 100%' });

    if (buckets.heading.length) tl.to(buckets.heading, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 });
    if (buckets.text.length) tl.to(buckets.text, { autoAlpha: 1, y: 0, stagger: 0.09 }, buckets.heading.length ? '-=0.75' : 0);
    if (buckets.cta.length) tl.to(buckets.cta, { autoAlpha: 1, y: 0, stagger: 0.08 }, '-=0.75');
    if (buckets.media.length + decoMedia.length) {
      tl.to(buckets.media.concat(decoMedia), { autoAlpha: 1, y: 0, scale: 1, duration: 1.2, stagger: 0.1 }, '-=0.8');
    }
  }

  /* ------------------------------------------------------------------ */
  /* 1b) Daktilo efekti: [data-motion="type"]                            */
  /*     Harfler yer kaplamaya devam eder (yalnızca opacity) → kayma yok. */
  /* ------------------------------------------------------------------ */

  function typewriter(el, delay) {
    var originalHTML = el.innerHTML;
    var originalPosition = el.style.position;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());

    // Metni kelime (nowrap) > harf span'lerine böl; <br> ve iç içe öğeler korunur.
    var chars = [];
    var pause = 0; // bir sonraki harften önce eklenecek ekstra bekleme (adım cinsinden)
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
              if (chars.length) pause = Math.max(pause, 1.5);
              return;
            }
            var word = document.createElement('span');
            word.style.whiteSpace = 'nowrap';
            word.setAttribute('aria-hidden', 'true');
            Array.from(part).forEach(function (ch) {
              var s = document.createElement('span');
              s.textContent = ch;
              s._pause = pause; pause = 0;
              word.appendChild(s);
              chars.push(s);
            });
            frag.appendChild(word);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          if (child.tagName === 'BR') { if (chars.length) pause = 5; }
          else split(child);
        }
      });
    })(el);
    if (!chars.length) return;

    gsap.set(chars, { opacity: 0, filter: 'blur(10px)' });
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';

    // İmleç: mutlak konumlu, yalnızca transform ile taşınır.
    var caret = document.createElement('span');
    caret.setAttribute('aria-hidden', 'true');
    caret.style.cssText = 'position:absolute;left:0;top:0;width:0.055em;border-radius:2px;' +
      'background:currentColor;pointer-events:none;will-change:transform,opacity;';
    el.appendChild(caret);

    function placeCaret(charEl, after) {
      var base = el.getBoundingClientRect();
      var r = charEl.getBoundingClientRect();
      var gap = parseFloat(getComputedStyle(el).fontSize) * 0.04;
      gsap.set(caret, {
        x: (after ? r.right + gap : r.left - gap) - base.left,
        y: r.top - base.top + r.height * 0.14,
        height: r.height * 0.72
      });
    }
    placeCaret(chars[0], false);

    var blink = gsap.to(caret, { opacity: 0, duration: 0.45, ease: 'steps(1)', repeat: -1, yoyo: true, paused: true });
    var STEP = 0.085; // harf başına süre (ilk sürüm 0.055, yavaş sürüm 0.11)
    var tl = gsap.timeline({ delay: delay });
    var t = 0;

    chars.forEach(function (c) {
      t += STEP * (1 + (c._pause || 0)) * gsap.utils.random(0.85, 1.15); // hafif insani ritim
      tl.call(function () {
        // Harf bulanık belirir, ardından yumuşakça netleşir (opacity + filter).
        gsap.to(c, { opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out' });
        placeCaret(c, true);
      }, null, t);
    });

    tl.call(function () { blink.play(); }, null, t + 0.1)
      .to(caret, { opacity: 0, duration: 0.4, ease: 'power2.out', onStart: function () { blink.kill(); } }, t + 2.6)
      .call(function () {
        // Temizlik: orijinal işaretlemeye dön (aynı metin → aynı yerleşim).
        caret.remove();
        el.innerHTML = originalHTML;
        el.style.position = originalPosition;
        el.removeAttribute('aria-label');
      });

    // Güvenlik: zaman çizelgesi bir şekilde kesilirse metin görünür kalsın.
    setTimeout(function () {
      if (el.contains(caret)) {
        tl.kill(); blink.kill(); caret.remove();
        el.innerHTML = originalHTML; el.style.position = originalPosition; el.removeAttribute('aria-label');
      }
    }, (delay + t + 6) * 1000);

    return t;
  }

  Array.prototype.forEach.call(main.querySelectorAll(TYPE_SEL), function (el) {
    if (isHidden(el)) return;
    var isHeroTitle = hero && hero.contains(el);
    if (isHeroTitle) { typewriter(el, 0.25); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { typewriter(el, 0); } });
  });

  /* ------------------------------------------------------------------ */
  /* 1b+) Blur giriş: [data-motion="blur-in"]                            */
  /*      Bulanık ve hafif saydam başlar, kısa gecikmeyle netleşip oturur. */
  /* ------------------------------------------------------------------ */

  Array.prototype.forEach.call(main.querySelectorAll('[data-motion="blur-in"]'), function (el) {
    if (el.closest('[hidden]') || !el.getClientRects().length) return;
    var delay = parseFloat(el.getAttribute('data-motion-delay'));
    if (isNaN(delay)) delay = 0.9;
    gsap.set(el, { opacity: 0.35, filter: 'blur(12px)', y: 10, willChange: 'transform, opacity, filter' });
    ScrollTrigger.create({
      trigger: el, start: 'top 95%', once: true,
      onEnter: function () {
        gsap.to(el, {
          opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.3, delay: delay, ease: EASE,
          onComplete: function () { gsap.set(el, { clearProps: 'opacity,filter,transform,willChange' }); }
        });
      }
    });
    // Güvenlik: tetiklenmese bile en geç birkaç saniyede net ve görünür olsun.
    setTimeout(function () {
      if (parseFloat(getComputedStyle(el).opacity) < 0.99) gsap.to(el, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.6, overwrite: true });
    }, (delay + 6) * 1000);
  });

  /* ------------------------------------------------------------------ */
  /* 1c) Yükselen sayaç: [data-count-up]                                 */
  /* ------------------------------------------------------------------ */

  function countUp(el, delay) {
    var raw = el.textContent.trim();
    var m = raw.match(/^([^\d]*)(\d[\d.,]*)(.*)$/);
    if (!m) return;
    var target = parseInt(m[2].replace(/[.,]/g, ''), 10);
    var format = function (n) { return m[1] + Math.round(n).toLocaleString('tr-TR') + m[3]; };

    // Son genişliği sabitle: sayı büyürken yanındaki öğeler kaymasın.
    el.style.minWidth = el.getBoundingClientRect().width + 'px';
    el.style.textAlign = 'right';
    el.setAttribute('aria-label', raw);
    el.textContent = format(0);

    var counter = { v: 0 };
    gsap.to(counter, {
      v: target,
      duration: 3.2,
      delay: delay,
      ease: 'power2.inOut',
      onUpdate: function () { el.textContent = format(counter.v); },
      onComplete: function () {
        el.textContent = raw;
        el.style.minWidth = ''; el.style.textAlign = '';
        el.removeAttribute('aria-label');
      }
    });
  }

  Array.prototype.forEach.call(main.querySelectorAll('[data-count-up]'), function (el) {
    if (el.closest('[hidden]') || !el.getClientRects().length) return;
    ScrollTrigger.create({ trigger: el, start: 'top 95%', once: true, onEnter: function () { countUp(el, parseFloat(el.getAttribute('data-count-delay')) || 1.4); } });
  });

  /* ------------------------------------------------------------------ */
  /* 2) Scroll reveal: bölümler, kartlar, listeler                       */
  /* ------------------------------------------------------------------ */

  var revealTargets = collectLeaves(main, []).filter(function (el) {
    if (hero && (hero === el || hero.contains(el) || el.contains(hero))) return false;
    return true;
  });

  neutraliseTransitions(revealTargets);
  gsap.set(revealTargets, { autoAlpha: 0, y: 24 });

  var revealed = new WeakSet();
  function reveal(batch) {
    var fresh = batch.filter(function (el) { return !revealed.has(el); });
    if (!fresh.length) return;
    fresh.forEach(function (el) { revealed.add(el); });
    gsap.to(fresh, {
      autoAlpha: 1,
      y: 0,
      duration: 0.9,
      ease: EASE,
      stagger: 0.09,
      overwrite: true,
      onComplete: function () { gsap.set(fresh, { clearProps: CLEAR }); }
    });
  }

  ScrollTrigger.batch(revealTargets, {
    start: 'top 90%',
    once: true,
    interval: 0.12,
    batchMax: 6,
    onEnter: reveal
  });

  // İlk durumlar uygulandı: artık main'i görünür yap.
  release();

  /* ------------------------------------------------------------------ */
  /* 3) Güvenlik ağları                                                  */
  /* ------------------------------------------------------------------ */

  function revealAllPending() {
    reveal(revealTargets);
  }

  // Görseller/fontlar yüklendikçe tetik noktalarını güncelle.
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  // Filtre, sekme, modal vb. 'hidden' değişimlerinde yerleşim değişir → tetikleri yeniden hesapla.
  var refreshTimer;
  new MutationObserver(function () {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () {
      ScrollTrigger.refresh();
      // Görünür alanda olup hâlâ gizli kalan bir öğe varsa hemen göster.
      var vh = window.innerHeight;
      reveal(revealTargets.filter(function (el) {
        var r = el.getBoundingClientRect();
        return r.top < vh && r.bottom > 0;
      }));
    }, 120);
  }).observe(main, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'], childList: true });

  // Sayfanın dibine ulaşıldıysa (kısa sayfalar / son bölümler) kalan her şeyi göster.
  ScrollTrigger.create({
    trigger: document.body,
    start: 'bottom bottom+=2',
    once: true,
    onEnter: revealAllPending
  });

  // Yazdırma ya da sekme geçişlerinde içerik asla gizli kalmasın.
  window.addEventListener('beforeprint', function () {
    revealAllPending();
    if (heroTargets.length) gsap.set(heroTargets, { clearProps: CLEAR });
  });

  // Son çare: anchor/hash ile doğrudan sayfa ortasına gelinirse vb.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') ScrollTrigger.refresh();
  });
  }
  (window.patiyuvaReady || function (f) { f(); })(run);
})();

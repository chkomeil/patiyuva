/*!
 * PatiYuva — ortak arayüz davranışları
 *  1) Mobil hamburger menü: header'daki ana navigasyon linklerini ve sağdaki aksiyon
 *     öğelerini 1024px altında açılır bir panelde toplar (erişilebilir: aria-expanded,
 *     Esc ile kapanır, odak yönetimi, dışarı tıklayınca kapanır).
 *  2) Durum etiketleri: içeriği JS ile değişen cam etiketlerin ikon/rengini günceller.
 * JS çalışmazsa header'ın orijinal hali (CSS sınıfları eklenmediği için) aynen kalır.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* 1) Hamburger menü                                                   */
  /* ------------------------------------------------------------------ */
  var header = document.querySelector('body header');
  var bar = header && header.firstElementChild;
  if (bar && bar.children.length >= 2) {
    var nav = bar.querySelector('nav');
    var actions = bar.lastElementChild !== nav ? bar.lastElementChild : null;
    if (actions && actions.contains(bar.querySelector('a[href="index.html"] .font-title'))) actions = null;

    if (nav || actions) {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (nav) nav.classList.add('site-header-nav');
      if (actions) actions.classList.add('site-header-actions');
      if (getComputedStyle(header).position === 'static') header.style.position = 'relative';

      // Tetik butonu
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-burger';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'mobile-menu');
      btn.setAttribute('aria-label', 'Menüyü aç');
      btn.innerHTML = '<span class="nav-burger__icon" aria-hidden="true"><span></span><span></span><span></span></span>';
      bar.appendChild(btn);

      // Panel
      var panel = document.createElement('div');
      panel.id = 'mobile-menu';
      panel.className = 'mobile-menu';
      panel.hidden = true;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', 'Mobil menü');
      var inner = document.createElement('div');
      inner.className = 'mobile-menu__inner';
      panel.appendChild(inner);

      var cloneClean = function (el) {
        var c = el.cloneNode(true);
        c.removeAttribute('id');
        c.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
        return c;
      };

      if (nav) {
        var links = document.createElement('nav');
        links.className = 'mobile-menu__links';
        links.setAttribute('aria-label', 'Ana menü (mobil)');
        nav.querySelectorAll('a').forEach(function (a) {
          var c = document.createElement('a');
          c.href = a.getAttribute('href');
          if (a.hasAttribute('aria-current')) c.setAttribute('aria-current', a.getAttribute('aria-current'));
          c.innerHTML = a.innerHTML;
          links.appendChild(c);
        });
        inner.appendChild(links);
      }

      if (actions) {
        var actWrap = document.createElement('div');
        actWrap.className = 'mobile-menu__actions';
        var extra = document.createElement('div');
        extra.className = 'mobile-menu__extra';
        Array.prototype.forEach.call(actions.children, function (item) {
          var isAction = /^(A|BUTTON)$/.test(item.tagName);
          var c = cloneClean(item);
          // Sadece belirli kırılımlarda görünen (ör. "hidden md:inline-flex") bilgi rozetleri menüde hep görünsün.
          c.classList.remove('hidden');
          if (isAction) {
            if (item.tagName === 'BUTTON') {
              // Orijinal butonun dinleyicilerini kullan (ör. modal açan "Personel Girişi").
              c.addEventListener('click', function () { close(false); item.click(); });
            }
            actWrap.appendChild(c);
          } else {
            extra.appendChild(c);
          }
        });
        if (extra.children.length) inner.appendChild(extra);
        if (actWrap.children.length) inner.appendChild(actWrap);
      }

      header.appendChild(panel);

      var isOpen = false;
      var hideTimer;
      var focusables = function () {
        return Array.prototype.filter.call(panel.querySelectorAll('a[href], button:not([disabled])'), function (el) { return el.offsetParent !== null; });
      };

      var open = function () {
        if (isOpen) return;
        isOpen = true;
        clearTimeout(hideTimer);
        panel.hidden = false;
        // Bir sonraki karede sınıfı ekle → CSS geçişi (opacity + transform) çalışsın.
        requestAnimationFrame(function () { requestAnimationFrame(function () { panel.classList.add('is-open'); }); });
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('aria-label', 'Menüyü kapat');
        var f = focusables();
        if (f[0]) setTimeout(function () { f[0].focus({ preventScroll: true }); }, 50);
      };

      var close = function (returnFocus) {
        if (!isOpen) return;
        isOpen = false;
        panel.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Menüyü aç');
        hideTimer = setTimeout(function () { panel.hidden = true; }, reduce ? 0 : 320);
        if (returnFocus) btn.focus();
      };

      btn.addEventListener('click', function () { isOpen ? close(false) : open(); });

      panel.addEventListener('click', function (e) {
        if (e.target.closest('a[href]')) close(false);
      });

      document.addEventListener('keydown', function (e) {
        if (!isOpen) return;
        if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
        if (e.key === 'Tab') {
          // Odak tuzağı: buton + panel içinde dolaşsın.
          var f = [btn].concat(focusables());
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });

      document.addEventListener('click', function (e) {
        if (isOpen && !header.contains(e.target)) close(false);
      });

      // Masaüstü kırılımına geçilirse paneli kapat.
      var mq = window.matchMedia('(min-width: 1024px)');
      var onMq = function () { if (mq.matches) close(false); };
      if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 2) İçeriği dinamik değişen cam durum etiketleri                     */
  /* ------------------------------------------------------------------ */
  document.querySelectorAll('.glass-tag[data-auto-status]').forEach(function (tag) {
    var label = tag.querySelector('[data-tag-label]') || tag;
    var icon = tag.querySelector('.glass-tag__icon .material-symbols-outlined');
    var sync = function () {
      var care = /tedavi/i.test(label.textContent || '');
      tag.classList.toggle('glass-tag--care', care);
      tag.classList.toggle('glass-tag--ok', !care);
      if (icon) icon.textContent = care ? 'healing' : 'home';
    };
    sync();
    new MutationObserver(sync).observe(label, { childList: true, characterData: true, subtree: true });
  });

  /* ------------------------------------------------------------------ */
  /* 3) İlerleme çubukları: ekranda ilk göründüklerinde 0'dan dolar      */
  /*    [data-progress]            → dolum çubuğu (genişliği hedef değer) */
  /*    data-progress-key="id"     → aynı anahtarla yeniden çizilirse    */
  /*                                 0'dan değil önceki değerden kayar   */
  /*    Ana sayfada yükleme ekranı kapanana kadar bekler.                */
  /* ------------------------------------------------------------------ */
  (function () {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var root = document.documentElement;
    root.classList.add('progress-ready');   // CSS: dolmamış çubuklar scaleX(0) başlar

    var lastPct = {};                       // anahtar → son yüzde
    var io;

    function pctOf(el) {
      var w = el.style.width;
      if (w && w.slice(-1) === '%') return parseFloat(w);
      // offsetWidth dönüşümden (scaleX) etkilenmez
      var pw = el.parentElement ? el.parentElement.offsetWidth : 0;
      return pw ? (el.offsetWidth / pw) * 100 : 0;
    }

    function fill(el) {
      var key = el.getAttribute('data-progress-key');
      var pct = pctOf(el);
      var from = 0;
      // Azalırken de kayarak küçülsün (iz overflow-hidden olduğu için 1'den büyük ölçek taşmaz)
      if (key && lastPct[key] != null && pct > 0) from = lastPct[key] / pct;
      if (key) lastPct[key] = pct;
      el.style.transition = 'none';
      el.style.transform = 'scaleX(' + from + ')';
      void el.offsetWidth;                  // başlangıç durumunu uygula
      el.style.transition = '';
      el.style.transform = '';
      el.classList.add('is-filled');
    }

    // Çubuğun kendisi scaleX(0) ile sıfır genişlikte başladığı için dış iz (track) izlenir
    function watch(el) {
      if (el.__pyProgress) return;
      el.__pyProgress = true;
      var track = el.parentElement || el;
      track.__pyFill = el;
      io.observe(track);
    }

    function scan(node) {
      if (node.nodeType !== 1) return;
      if (node.hasAttribute('data-progress')) watch(node);
      Array.prototype.forEach.call(node.querySelectorAll('[data-progress]'), watch);
    }

    function start() {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          // Gizli sekmedeki çubuklar görünür olunca (boyut kazanınca) dolar
          if (en.isIntersecting && en.target.offsetWidth > 0) { io.unobserve(en.target); fill(en.target.__pyFill || en.target); }
        });
      }, { threshold: 0 });
      scan(document.body);
      // Sonradan eklenen çubuklar (panel, kampanya sayfası gibi JS ile çizilenler)
      new MutationObserver(function (muts) {
        muts.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, scan); });
      }).observe(document.body, { childList: true, subtree: true });
    }

    (window.patiyuvaReady || function (f) { f(); })(start);
  })();
})();

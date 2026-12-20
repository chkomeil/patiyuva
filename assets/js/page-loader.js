/*!
 * PatiYuva — Ana sayfa yükleme ekranı
 *
 *  - Sayfa açılınca yalnızca #page-loader görünür (html.is-loading).
 *  - İlerleme: köpek videosunun gerçekten indirilen baytları (%70) +
 *    sayfadaki görseller, yazı tipleri ve window "load" (%30).
 *  - Video tamamen inmeden yükleme bitmez. Video indirilemezse (hata) beklemeden devam edilir;
 *    her ihtimale karşı SAFETY_MS sonra ekran yine de kapanır.
 *  - Bitince: ekran solar, html.is-loading kalkar, "patiyuva:loaded" olayı yayılır →
 *    motion.js / paw-trail.js animasyonları başlar ve video oynar; her bitişte son karede
 *    9,9 sn durur, sonra başa dönüp yeniden oynar (sürekli).
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var loader = document.getElementById('page-loader');
  if (!loader || !root.classList.contains('is-loading')) return;

  var SAFETY_MS = 30000;          // ağ çok yavaş/takılırsa en geç bu sürede aç
  var VIDEO_WEIGHT = 0.7;

  var bar = loader.querySelector('[data-loader-bar]');
  var pctEl = loader.querySelector('[data-loader-pct]');
  var track = loader.querySelector('[role="progressbar"]');

  var videoProgress = 0;          // 0..1
  var assetsDone = 0, assetsTotal = 0;
  var videoReady = false, assetsReady = false, finished = false;
  var shown = 0;                  // ekrandaki (yumuşatılmış) değer

  function target() {
    var a = assetsTotal ? assetsDone / assetsTotal : 1;
    return VIDEO_WEIGHT * videoProgress + (1 - VIDEO_WEIGHT) * a;
  }

  // Çubuk hedefe yumuşakça yaklaşır; her şey hazır ve çubuk dolunca kapanır
  function tick() {
    var t = (videoReady && assetsReady) ? 1 : Math.min(target(), 0.99);
    shown += (t - shown) * 0.12;
    if (t === 1 && shown > 0.995) shown = 1;
    var p = Math.round(shown * 100);
    bar.style.transform = 'scaleX(' + shown + ')';
    pctEl.textContent = '%' + p;
    track.setAttribute('aria-valuenow', String(p));
    if (shown === 1) { setTimeout(finish, 250); return; }
    schedule();
  }

  // rAF tarayıcı çizim yapmadığında (arka plan sekmesi vb.) durabilir; zamanlayıcı yedeği döngüyü sürdürür
  function schedule() {
    var ran = false;
    function go() { if (!ran) { ran = true; tick(); } }
    requestAnimationFrame(go);
    setTimeout(go, 100);
  }

  function finish() {
    if (finished) return;
    finished = true;
    loader.classList.add('is-leaving');
    root.classList.remove('is-loading');
    document.dispatchEvent(new CustomEvent('patiyuva:loaded'));
    // motion.js hiç yüklenemezse içerik gizli kalmasın
    setTimeout(function () { root.classList.remove('motion-pending'); }, 1800);
    setTimeout(function () { loader.remove(); }, 700);
  }

  /* ------------------------------------------------------------------ */
  /* Köpek videosu                                                       */
  /* ------------------------------------------------------------------ */
  function setupVideo() {
    var video = document.querySelector('video[data-kopek-video]');
    if (!video) { videoProgress = 1; videoReady = true; return; }

    video.loop = false;
    video.removeAttribute('loop');
    video.removeAttribute('autoplay');
    video.autoplay = false;

    // Tarayıcının oynatabildiği ilk kaynağı seç (Safari: .mov HEVC alfa, diğerleri: .webm)
    var src = null;
    Array.prototype.some.call(video.querySelectorAll('source'), function (s) {
      if (!s.type || video.canPlayType(s.type)) { src = s.getAttribute('src'); return true; }
      return false;
    });
    if (!src) { videoProgress = 1; videoReady = true; return; }

    function done() { videoProgress = 1; videoReady = true; }

    // Oynatma: yükleme ekranı kapanınca başlar; her bitişte son karede END_HOLD_MS bekler, sonra başa döner
    var END_HOLD_MS = 9900;
    function playFromStart() {
      try { video.currentTime = 0; } catch (e) {}
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    video.addEventListener('ended', function () { setTimeout(playFromStart, END_HOLD_MS); });
    document.addEventListener('patiyuva:loaded', playFromStart, { once: true });

    // 1) Tercih edilen yol: dosyayı fetch ile indir (gerçek bayt ilerlemesi), blob olarak ver
    if (window.fetch && window.ReadableStream && location.protocol !== 'file:') {
      fetch(src).then(function (res) {
        if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
        var total = Number(res.headers.get('Content-Length')) || 0;
        var type = res.headers.get('Content-Type') || '';
        var reader = res.body.getReader();
        var chunks = [], received = 0;
        function pump() {
          return reader.read().then(function (r) {
            if (r.done) return;
            chunks.push(r.value);
            received += r.value.length;
            // Boyut bilinmiyorsa yaklaşık ilerleme (asla %100'e kendiliğinden ulaşmaz)
            videoProgress = total ? Math.min(0.98, received / total) : Math.min(0.9, received / (received + 1500000));
            return pump();
          });
        }
        return pump().then(function () {
          var blob = new Blob(chunks, type ? { type: type } : undefined);
          video.src = URL.createObjectURL(blob);   // <source> yerine geçer
          video.addEventListener('loadeddata', done, { once: true });
          video.addEventListener('error', done, { once: true });
          video.load();
        });
      }).catch(function () { bufferFallback(video); });
    } else {
      bufferFallback(video);
    }

    // 2) Yedek yol (file:// veya fetch hatası): tarayıcının tampon ilerlemesini izle
    function bufferFallback(v) {
      v.preload = 'auto';
      function check() {
        if (videoReady) return;
        var d = v.duration;
        if (d && isFinite(d) && v.buffered.length) {
          var end = v.buffered.end(v.buffered.length - 1);
          videoProgress = Math.min(0.98, end / d);
          if (end >= d - 0.05 && v.readyState >= 3) done();
        }
      }
      ['progress', 'loadedmetadata', 'canplaythrough', 'suspend'].forEach(function (ev) { v.addEventListener(ev, check); });
      // Tarayıcı indirmeyi bitirip durdurduysa ve oynatılabiliyorsa hazır say
      v.addEventListener('suspend', function () { if (v.readyState >= 4) done(); });
      v.addEventListener('error', done, { once: true });
      v.load();
      check();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Görseller, yazı tipleri, sayfa                                      */
  /* ------------------------------------------------------------------ */
  function setupAssets() {
    function one() { assetsDone += 1; }
    var imgs = Array.prototype.filter.call(document.images, function (img) { return img.getAttribute('loading') !== 'lazy'; });
    assetsTotal = imgs.length + 2; // + yazı tipleri + window load
    imgs.forEach(function (img) {
      if (img.complete) one();
      else { img.addEventListener('load', one, { once: true }); img.addEventListener('error', one, { once: true }); }
    });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(one, one);
    function onLoad() { one(); assetsDone = assetsTotal; assetsReady = true; }
    if (document.readyState === 'complete') onLoad(); else window.addEventListener('load', onLoad, { once: true });
  }

  function start() {
    setupVideo();
    setupAssets();
    schedule();
    setTimeout(function () { videoReady = true; assetsReady = true; }, SAFETY_MS);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

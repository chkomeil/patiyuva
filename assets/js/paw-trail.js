/* PatiYuva — hero pati izi animasyonu
 * [data-paw-trail] SVG'sindeki <path> boyunca küçük patileri sağ/sol adım
 * düzeninde dizer ve sırayla belirip kaybolarak "yürür".
 * data-paw-dir="down" → yolun başından sonuna, "up" → sonundan başına.
 */
(function () {
  // Ana sayfada yükleme ekranı bitene kadar bekler (patiyuvaReady); diğer sayfalarda hemen çalışır.
  function run() {
  var NS = 'http://www.w3.org/2000/svg';
  var STEPS_MAX = 16;    // iz sayısı (geniş ekranda)
  var STEP_MS = 420;     // iki adım arası süre
  var VISIBLE = 10;      // bir iz kaç adım boyunca görünür kalır
  var FADE_MS = 1600;    // kaybolma süresi
  var SIDE = 9;          // yoldan sağa/sola kayma (px, viewBox birimi)
  var PAW_SCALE = 1.35;  // pati boyutu çarpanı
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Yukarı bakan küçük pati (merkez 0,0; ~14x16)
  function pawShape() {
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('fill', 'currentColor');
    [[0, 3.2, 4.6, 3.8], [-5.2, -2.6, 1.7, 2.3], [-1.9, -5.6, 1.7, 2.4], [1.9, -5.6, 1.7, 2.4], [5.2, -2.6, 1.7, 2.3]]
      .forEach(function (e) {
        var el = document.createElementNS(NS, 'ellipse');
        el.setAttribute('cx', e[0]); el.setAttribute('cy', e[1]);
        el.setAttribute('rx', e[2]); el.setAttribute('ry', e[3]);
        g.appendChild(el);
      });
    return g;
  }

  function build(svg) {
    var path = svg.querySelector('path');
    if (!path || !path.getTotalLength) return;
    Array.prototype.forEach.call(svg.querySelectorAll('.paw-holder'), function (h) { h.remove(); });
    var w = svg.getBoundingClientRect().width;
    if (!w) return;
    // SVG küçüldükçe patiler de küçülür; dar ekranda okunur kalsınlar diye telafi et
    var scale = PAW_SCALE * Math.min(1.8, Math.max(1, 130 / w));
    // Kısa izde patiler üst üste binmesin: iz boyuna göre adım sayısı
    var STEPS = Math.max(8, Math.min(STEPS_MAX, Math.round(STEPS_MAX * w / 150)));
    var up = svg.getAttribute('data-paw-dir') === 'up';
    var len = path.getTotalLength();
    // Son patiden hemen sonra ilk pati yeniden basar: boşluksuz döngü
    var cycle = STEPS * STEP_MS;
    // Görünür kalma süresi döngüden uzun olamaz (az patili mobil izde taşıyordu)
    var show = 0.03;
    var hold = Math.min(VISIBLE, Math.round(STEPS * 0.6)) / STEPS;
    var fadeEnd = Math.min(0.97, hold + FADE_MS / cycle);

    for (var i = 0; i < STEPS; i++) {
      var t = (i + 0.5) / STEPS;
      var d = (up ? 1 - t : t) * len;
      var p = path.getPointAtLength(d);
      var q = path.getPointAtLength(Math.min(len, Math.max(0, d + (up ? -1 : 1))));
      var ang = Math.atan2(q.y - p.y, q.x - p.x);          // yürüme yönü
      var side = i % 2 ? SIDE : -SIDE;                       // sol/sağ ayak
      var x = p.x + Math.cos(ang + Math.PI / 2) * side;
      var y = p.y + Math.sin(ang + Math.PI / 2) * side;

      var holder = document.createElementNS(NS, 'g');
      holder.setAttribute('class', 'paw-holder');
      holder.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + (ang * 180 / Math.PI + 90).toFixed(1) + ') scale(' + scale.toFixed(2) + ')');
      var paw = pawShape();
      paw.setAttribute('class', 'paw');
      holder.appendChild(paw);
      svg.appendChild(holder);

      if (reduce || !paw.animate) continue;
      try {
      paw.animate([
        { opacity: 0, transform: 'scale(.6)', offset: 0 },
        { opacity: 1, transform: 'scale(1)', offset: show },
        { opacity: 1, transform: 'scale(1)', offset: hold },
        { opacity: 0, transform: 'scale(1)', offset: fadeEnd },
        { opacity: 0, transform: 'scale(1)', offset: 1 }
      ], { duration: cycle, delay: i * STEP_MS, iterations: Infinity, easing: 'ease-out', fill: 'backwards' });
      } catch (e) { /* tek bir patinin hatası diğerlerini durdurmasın */ }
    }
  }

  var trails = document.querySelectorAll('[data-paw-trail]');
  function buildAll() { Array.prototype.forEach.call(trails, build); }
  buildAll();
  // Kırılım noktası değişince (izin boyu değişir) yeniden diz
  var lastW = window.innerWidth, timer;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      buildAll();
    }, 200);
  });
  }
  (window.patiyuvaReady || function (f) { f(); })(run);
})();

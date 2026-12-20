/*!
 * PatiYuva — Acil Destek kampanya sayfası
 * Adresteki ?kampanya=<id> değerine göre kampanyayı gösterir (yoksa ilk kampanya).
 * "Diğer Acil Kampanyalar" kartlarını çizer; her kart kendi kampanyasına bağlanır.
 * Veriler yönetim panelindeki kampanyalarla aynıdır; backend gelince CAMPAIGNS API'den doldurulabilir.
 * Bu dosya paket seçimi kodundan ÖNCE yüklenmelidir (paket butonlarının fiyatlarını günceller).
 */
(function () {
  'use strict';

  var CAMPAIGNS = [
    {
      id: 'mama', code: 'KD-01', title: 'Yavru Köpek Kuru Mama İhtiyacı',
      subtitle: 'Merkez Belediye Barınağı Yavru Bakım Ünitesi • 18 Yavru Köpek',
      priority: 'Kritik', unit: 'Paket', unitSizeKg: 15, unitPrice: 850, target: 50, collected: 36,
      collectedText: '540 kg Mama', deadline: '24 Aralık 2026',
      image: 'assets/acil-mama.png', imageAlt: 'Belediye barınağı yavru bakım ünitesinde mama kaplarının yanında oturan iki yavru köpek',
      story1: 'Son iki haftada barınağımıza kabul edilen 18 yavru köpeğimizin sağlıklı gelişimi için yüksek proteinli ve sindirimi kolay yavru maması stoğumuz kritik seviyenin altına düştü.',
      story2: 'Kış aylarında vücut dirençlerini korumak ve aşı takvimlerini güvenle tamamlamak için veteriner hekimlerimizin onayladığı 15 kg’lık 50 paket mamaya ihtiyacımız var. Her paket doğrudan barınak deposuna kabul edilir.',
      item: '1 Paket (15 kg) Yüksek Proteinli Yavru Mama', delivery: 'Doğrudan Barınak Depo Teslimatı', deliveryTime: 'Her Cuma 14:00',
      contribute: 'Seçtiğiniz mama paketi bedeli belediye tedarik havuzuna aktarılır ve haftalık teslimatla barınağa ulaştırılır.',
      packages: ['2 yavrunun 15 günlük beslenmesi', '4 yavrunun 15 günlük beslenmesi', 'Tüm ünitenin 1 haftalık ihtiyacı']
    },
    {
      id: 'asi', code: 'KD-02', title: 'Kış Dönemi Karma Aşı & Parazit Stoğu',
      subtitle: 'Tüm Barınaklar • Kış Aşı Takvimi',
      priority: 'Acil', unit: 'Doz', unitPrice: 420, target: 40, collected: 18,
      collectedText: '18 Doz Aşı', deadline: '15 Ocak 2027',
      image: 'assets/poyraz-dinlenme.png', imageAlt: 'Barınakta battaniyesinin üzerinde dinlenen köpek',
      story1: 'Kış aylarında bulaşıcı hastalıklar barınaklarda hızla yayılabiliyor. Tüm dostlarımızın karma aşı ve parazit takvimini zamanında tamamlamamız gerekiyor.',
      story2: 'Her doz; karma aşı ile iç ve dış parazit uygulamasını kapsar ve veteriner hekimlerimiz tarafından kayıt altına alınarak uygulanır.',
      item: '1 Doz Karma Aşı + İç/Dış Parazit Uygulaması', delivery: 'Anlaşmalı Veteriner Kliniği Teslimatı', deliveryTime: 'Hafta İçi',
      contribute: 'Seçtiğiniz doz bedeli anlaşmalı veteriner kliniğine aktarılır ve aşı takvimine işlenir.',
      packages: ['1 dostumuzun kış koruması', '2 dostumuzun kış koruması', 'Bir koğuşun tüm aşı ihtiyacı']
    },
    {
      id: 'ortopedi', code: 'KD-03', title: 'Ortopedik Muayene & Bakım Desteği',
      subtitle: 'Konak Can Dostlar Yuvası • Fizik Tedavi Programı',
      priority: 'Devam Ediyor', unit: 'Seans', unitPrice: 600, target: 25, collected: 22,
      collectedText: '22 Seans Tedavi', deadline: '31 Ocak 2027',
      image: 'assets/zeytin.png', imageAlt: 'Tedavisi süren uysal köpeğimiz Zeytin',
      story1: 'Kaza geçirerek barınağımıza gelen dostlarımızın tam iyileşebilmesi için düzenli ortopedik muayene ve fizik tedavi seanslarına ihtiyaç var.',
      story2: 'Hedefe çok yaklaştık: kalan seanslar tamamlandığında dostlarımız yeniden koşup oynayabilecek ve yuvalarına hazır olacak.',
      item: '1 Fizik Tedavi Seansı', delivery: 'Anlaşmalı Ortopedi Kliniği', deliveryTime: 'Randevu ile',
      contribute: 'Seçtiğiniz seans bedeli anlaşmalı ortopedi kliniğine aktarılır ve tedavi kaydına işlenir.',
      packages: ['Bir dostumuzun haftalık seansı', 'İki haftalık tedavi', 'Bir tedavi programının tamamı']
    }
  ];

  var PRIORITY = {
    'Kritik':       { tag: 'Kritik İhtiyaç', tone: 'glass-tag--alert', icon: 'priority_high', bar: 'bg-ochre',
                      badge: 'bg-ochre text-charcoal' },
    'Acil':         { tag: 'Acil İhtiyaç',   tone: 'glass-tag--care',  icon: 'emergency',     bar: 'bg-terracotta',
                      badge: 'bg-ochre-tint border border-ochre text-charcoal' },
    'Devam Ediyor': { tag: 'Devam Ediyor',   tone: 'glass-tag--ok',    icon: 'autorenew',     bar: 'bg-olive',
                      badge: 'bg-olive-tint border border-olive text-olive' }
  };
  var PACKAGE_QTY = [1, 2, 5];

  var $ = function (id) { return document.getElementById(id); };
  function setText(id, v) { var el = $(id); if (el) el.textContent = v; }
  function tl(n) { return '₺' + Number(n).toLocaleString('tr-TR'); }
  function pct(c) { return Math.min(100, Math.round((c.collected / c.target) * 100)); }
  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; });
  }
  function qtyLabel(c, q) { return q + ' ' + c.unit + (c.unitSizeKg ? ' (' + (q * c.unitSizeKg) + ' kg)' : ''); }

  var wanted = new URLSearchParams(location.search).get('kampanya');
  var c = CAMPAIGNS.filter(function (x) { return x.id === wanted; })[0] || CAMPAIGNS[0];
  var pr = PRIORITY[c.priority] || PRIORITY['Acil'];

  /* --- Kampanya ayrıntısı --- */
  document.title = c.title + ' — Acil Destek | PatiYuva';
  setText('bc-title', c.title);
  setText('bc-code', 'Kampanya #' + c.code);
  setText('campaign-heading', c.title);
  setText('camp-subtitle', c.subtitle);

  var img = $('camp-img');
  if (img) { img.src = c.image; img.alt = c.imageAlt; }
  var tag = $('camp-tag');
  if (tag) {
    tag.textContent = pr.tag;
    var wrap = tag.closest('.glass-tag');
    if (wrap) {
      wrap.classList.remove('glass-tag--alert', 'glass-tag--care', 'glass-tag--ok');
      wrap.classList.add(pr.tone);
      var ic = wrap.querySelector('.glass-tag__icon .material-symbols-outlined');
      if (ic) ic.textContent = pr.icon;
    }
  }

  setText('camp-count', c.collected + ' / ' + c.target + ' ' + c.unit);
  setText('camp-pct', '%' + pct(c));
  var bar = $('camp-bar');
  if (bar) {
    bar.classList.remove('bg-ochre', 'bg-terracotta', 'bg-olive');
    bar.classList.add(pr.bar);
    bar.style.width = pct(c) + '%';
  }
  setText('camp-collected', c.collectedText);
  setText('camp-remaining', Math.max(0, c.target - c.collected) + ' ' + c.unit);
  setText('camp-deadline', c.deadline);
  setText('camp-story-1', c.story1);
  setText('camp-story-2', c.story2);
  setText('camp-item', c.item);
  setText('camp-item-price', tl(c.unitPrice));
  setText('camp-delivery', c.delivery);
  setText('camp-delivery-time', c.deliveryTime);
  setText('camp-contribute-text', c.contribute);

  /* --- Paket seçenekleri (butonlar korunur, yalnızca içerikleri güncellenir) --- */
  var group = $('package-group');
  if (group) group.setAttribute('aria-label', c.unit + ' seçenekleri');
  Array.prototype.forEach.call(document.querySelectorAll('.package-option'), function (btn, i) {
    var q = PACKAGE_QTY[i] || 1;
    var amount = q * c.unitPrice;
    var spans = btn.querySelectorAll('span');
    btn.dataset.amount = String(amount);
    btn.dataset.label = qtyLabel(c, q) + ' — ' + tl(amount);
    if (spans[0]) spans[0].textContent = qtyLabel(c, q);
    if (spans[1]) spans[1].textContent = c.packages[i] || '';
    if (spans[2]) spans[2].textContent = tl(amount);
    if (btn.getAttribute('aria-pressed') === 'true') setText('submit-donation-label', 'Destek Ol — ' + tl(amount));
  });

  /* --- Diğer kampanyalar (tıklanabilir kartlar) --- */
  var others = $('other-campaigns');
  if (others) {
    others.innerHTML = CAMPAIGNS.filter(function (x) { return x.id !== c.id; }).map(function (o) {
      var op = PRIORITY[o.priority] || PRIORITY['Acil'];
      return '<article class="card-hover relative bg-ivory border border-border-crisp rounded-lg p-lg flex flex-col gap-md justify-between">' +
        '<header class="flex items-center justify-between gap-sm">' +
          '<span class="inline-flex items-center rounded-full ' + op.badge + ' px-sm py-xs"><span class="font-label text-label-sm">' + esc(o.priority) + '</span></span>' +
          '<span class="font-label text-label-sm text-light-on-surface-muted tabular-nums">' + o.collected + ' / ' + o.target + ' ' + esc(o.unit) + '</span>' +
        '</header>' +
        '<h3 class="font-body text-title-md text-charcoal"><a href="acil-destek.html?kampanya=' + encodeURIComponent(o.id) + '" class="card-link">' + esc(o.title) + '</a></h3>' +
        '<div class="flex flex-col gap-xs">' +
          '<div class="w-full h-sm bg-light-surface-container-low rounded-full overflow-hidden">' +
            '<div data-progress class="h-full ' + op.bar + ' rounded-full" style="width:' + pct(o) + '%"></div>' +
          '</div>' +
          '<span class="font-body text-body-sm text-light-on-surface-muted tabular-nums">%' + pct(o) + ' tamamlandı</span>' +
        '</div>' +
      '</article>';
    }).join('');
  }
})();

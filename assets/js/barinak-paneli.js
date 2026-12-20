/*!
 * PatiYuva — Barınak Yönetim Paneli (yalnızca ön yüz)
 *
 * Sitede gösterilen tüm yönetilebilir içerik buradan eklenir / düzenlenir / silinir:
 *   Talepler & Katkılar · Hayvanlar & Ayın Hayvanı · Acil Destek Kampanyaları ·
 *   Barınaklar (harita) · Gönüllü Rolleri & Vardiyaları · Mutlu Sonlar · Site Ayarları
 *
 * Veriler şimdilik bellekte tutulur (sayfa yenilenince başa döner).
 * Backend bağlarken yalnızca persist() fonksiyonunu doldurmak yeterli: her ekleme,
 * güncelleme ve silmede (koleksiyon, işlem, kayıt) bilgisiyle çağrılır.
 */
(function () {
  'use strict';

  /* ================================================================== */
  /* Backend bağlantı noktası                                            */
  /* ================================================================== */
  // collection: 'animals' | 'campaigns' | 'shelters' | 'roles' | 'shifts' | 'tails' | 'requests' | 'settings' | 'story'
  // action:     'create' | 'update' | 'delete'
  function persist(collection, action, item) {
    // TODO: örn. fetch('/api/' + collection + (item.id ? '/' + item.id : ''), {
    //   method: { create: 'POST', update: 'PUT', delete: 'DELETE' }[action],
    //   headers: { 'Content-Type': 'application/json' },
    //   body: action === 'delete' ? undefined : JSON.stringify(item)
    // });
  }

  /* ================================================================== */
  /* Örnek veriler (sitedeki içerikle aynı)                              */
  /* ================================================================== */
  var PHOTOS = ['assets/poyraz.png', 'assets/poyraz-yuruyus.png', 'assets/poyraz-dinlenme.png', 'assets/tarcin.png',
    'assets/mavis.png', 'assets/lokum.png', 'assets/zeytin.png', 'assets/boncuk.png', 'assets/pamuk.png',
    'assets/hero-lokum.png', 'assets/hero-tarcin.png', 'assets/acil-mama.png'];

  var LIFESTYLES = [
    { value: 'apartman', label: 'Apartman Dairesi' },
    { value: 'bahce', label: 'Bahçeli Ev' },
    { value: 'cocuklu', label: 'Çocuklu Aile' },
    { value: 'sakin', label: 'Sakin & Evcil' },
    { value: 'aktif', label: 'Doğa Yürüyüşü' }
  ];
  var ANIMAL_STATUSES = ['Sahiplenilebilir', 'Tedavide', 'Rezerve', 'Sahiplenildi'];
  var CAMPAIGN_PRIORITIES = ['Kritik', 'Acil', 'Devam Ediyor'];
  var CAMPAIGN_STATUSES = ['Yayında', 'Taslak', 'Tamamlandı'];
  var REQUEST_TYPES = ['Sahiplenme', 'Gönüllülük', 'Ziyaret', 'Katkı'];
  var REQUEST_STATUS_BY_TYPE = {
    'Sahiplenme': ['Beklemede', 'Onaylandı', 'Randevu Verildi', 'Reddedildi'],
    'Gönüllülük': ['Beklemede', 'Onaylandı', 'Reddedildi'],
    'Ziyaret': ['Beklemede', 'Randevu Verildi', 'Reddedildi'],
    'Katkı': ['Beklemede', 'Teslim Alındı', 'İptal Edildi']
  };
  var ROLE_ICONS = ['directions_walk', 'pets', 'brush', 'photo_camera', 'volunteer_activism', 'local_shipping', 'cleaning_services', 'school'];

  var state = {
    shelters: [
      { id: 'bornova',   name: 'Bornova Pati Evi',          district: 'Bornova · Erzene',     lat: 38.4622, lng: 27.2196, address: 'Erzene Mah., Bornova / İzmir',      phone: '' },
      { id: 'karsiyaka', name: 'Karşıyaka Sahil Barınağı',  district: 'Karşıyaka · Bostanlı', lat: 38.4565, lng: 27.0985, address: 'Bostanlı Mah., Karşıyaka / İzmir',  phone: '' },
      { id: 'konak',     name: 'Konak Can Dostlar Yuvası',  district: 'Konak · Göztepe',      lat: 38.3985, lng: 27.0820, address: 'Göztepe Mah., Konak / İzmir',       phone: '' },
      { id: 'buca',      name: 'Buca Kozağaç Barınağı',     district: 'Buca · Kozağaç',       lat: 38.3755, lng: 27.1830, address: 'Kozağaç Mah., Buca / İzmir',        phone: '' },
      { id: 'cigli',     name: 'Çiğli Ataşehir Pati Köyü',  district: 'Çiğli · Ataşehir',     lat: 38.4990, lng: 27.0580, address: 'Ataşehir Mah., Çiğli / İzmir',      phone: '' }
    ],

    animals: [
      { id: 'pamuk', code: 'PY-201', name: 'Pamuk', species: 'dog', breed: 'Beyaz Teriyer Kırması', gender: 'Dişi', age: '2 Yaş', ageGroup: 'adult', weight: '8.5 kg', status: 'Sahiplenilebilir', shelterId: 'konak', photo: 'assets/pamuk.png', lifestyles: ['apartman', 'sakin'], traits: ['Orta Enerji', 'Apartman Dostu'], quote: 'Sakin akşamları ve kısa yürüyüşleri çok severim.', story: 'Çocuklarla ve diğer köpeklerle çok iyi anlaşan, temel itaat eğitimi tamamlanmış sevgi dolu dostumuz.', vaccine: 'Tam', neutered: 'Yapıldı', chip: 'TR-35-009401', isAotm: true },
      { id: 'poyraz', code: 'PY-204', name: 'Poyraz', species: 'dog', breed: 'Golden Kırması', gender: 'Erkek', age: '2 Yaş', ageGroup: 'adult', weight: '24 kg', status: 'Sahiplenilebilir', shelterId: 'bornova', photo: 'assets/poyraz.png', lifestyles: ['bahce', 'cocuklu', 'aktif'], traits: ['Aşıları Tam', 'Kısırlaştırılmış', 'Çocuklarla Uyumlu'], quote: 'Sabah yürüyüşlerinde kuyruğum hiç durmaz! Top getirme oyununda iddialıyım.', story: 'Sabah yürüyüşlerinde kuyruğu hiç durmayan, top getirme oyunlarına bayılan sosyal bir delikanlı.', vaccine: 'Tam', neutered: 'Yapıldı', chip: 'TR-35-009482', isAotm: false },
      { id: 'tarcin', code: 'PY-209', name: 'Tarçın', species: 'cat', breed: 'Tekir Kedi', gender: 'Dişi', age: '1 Yaş', ageGroup: 'young', weight: '3.8 kg', status: 'Sahiplenilebilir', shelterId: 'karsiyaka', photo: 'assets/tarcin.png', lifestyles: ['apartman', 'sakin', 'cocuklu'], traits: ['Kum Eğitimli', 'Kısırlaştırılmış', 'Apartman Dostu'], quote: 'Pencere kenarında güneşi takip etmeyi, akşamları da kucağında mırlamayı severim.', story: 'Pencere kenarında güneşlenmeyi ve akşamları diz üstünde mırlamayı seven uysal bir tekir.', vaccine: 'Tam', neutered: 'Yapıldı', chip: '', isAotm: false },
      { id: 'mavis', code: 'PY-214', name: 'Maviş', species: 'cat', breed: 'Van Kırması', gender: 'Dişi', age: '8 Aylık', ageGroup: 'young', weight: '4.1 kg', status: 'Sahiplenilebilir', shelterId: 'konak', photo: 'assets/mavis.png', lifestyles: ['apartman', 'sakin'], traits: ['Aşıları Tam', 'Sessiz Karakter', 'Apartman Dostu'], quote: 'Sessiz ve huzurlu bir ev arkadaşı arıyorsan, kitap okurken yanında kıvrılmaya hazırım.', story: 'Badem gözlü, zarif ve sakin bir kedi.', vaccine: 'Tam', neutered: 'Yapılmadı', chip: '', isAotm: false },
      { id: 'lokum', code: 'PY-218', name: 'Lokum', species: 'dog', breed: 'Anadolu Çoban Kırması', gender: 'Erkek', age: '4 Aylık', ageGroup: 'young', weight: '14 kg', status: 'Sahiplenilebilir', shelterId: 'buca', photo: 'assets/lokum.png', lifestyles: ['bahce', 'aktif', 'cocuklu'], traits: ['İlk Aşıları Tam', 'Eğitime Açık', 'Enerjik'], quote: 'Yeni komutlar öğrenmeye çok hevesliyim!', story: 'Meraklı bakışlarıyla herkesin kalbini kazanan enerjik bir yavru.', vaccine: 'Devam Ediyor', neutered: 'Yapılmadı', chip: '', isAotm: false },
      { id: 'zeytin', code: 'PY-223', name: 'Zeytin', species: 'dog', breed: 'Labrador Kırması', gender: 'Dişi', age: '3 Yaş', ageGroup: 'adult', weight: '9 kg', status: 'Tedavide', shelterId: 'cigli', photo: 'assets/zeytin.png', lifestyles: ['apartman', 'sakin', 'bahce'], traits: ['Tedavi Son Aşamada', 'Tasma Eğitimli', 'Çok Uysal'], quote: 'Tedavim bitmek üzere, yakında yuvama hazırım.', story: 'Uysal ve tasma eğitimli; tedavisinin son aşamasında.', vaccine: 'Tam', neutered: 'Yapıldı', chip: '', isAotm: false },
      { id: 'boncuk', code: 'PY-227', name: 'Boncuk', species: 'cat', breed: 'Sarman', gender: 'Erkek', age: '2 Yaş', ageGroup: 'adult', weight: '4.3 kg', status: 'Rezerve', shelterId: 'karsiyaka', photo: 'assets/boncuk.png', lifestyles: ['apartman', 'cocuklu', 'aktif'], traits: ['Aşıları Tam', 'Kısırlaştırılmış', 'Oyuncu'], quote: 'Oyuncak fareler benden sorulur!', story: 'Oyuncu ve meraklı; sahiplenme ön onayı verildi.', vaccine: 'Tam', neutered: 'Yapıldı', chip: '', isAotm: false }
    ],

    // Haftanın hikayesi (Dostlarımız sayfasındaki öne çıkan hikaye) — Ayın Hayvanı ile eşleşir
    story: {
      title: 'Pamuk’un İkinci Baharı',
      note: 'Pamuk barınağa geldiğinde çok çekingendi; bugün gönüllülerimizi kapıda karşılayan ilk dost o.',
      author: 'Veteriner Teknikeri Selin K.'
    },

    campaigns: [
      { id: 'mama', title: 'Yavru Köpek Kuru Mama İhtiyacı', subtitle: 'Merkez Belediye Barınağı Yavru Bakım Ünitesi • 18 Yavru Köpek', priority: 'Kritik', status: 'Yayında', featured: true, unit: 'Paket', unitDetail: '15 kg Yüksek Proteinli Yavru Mama', unitPrice: 850, target: 50, collected: 36, deadline: '2026-12-24', image: 'assets/acil-mama.png', story: 'Son iki haftada barınağımıza kabul edilen 18 yavru köpeğimizin sağlıklı gelişimi için yavru maması stoğumuz kritik seviyenin altına düştü.', delivery: 'Her Cuma 14:00 — doğrudan barınak deposu' },
      { id: 'asi', title: 'Kış Dönemi Karma Aşı & Parazit Stoğu', subtitle: 'Tüm barınaklar • Kış aşı takvimi', priority: 'Acil', status: 'Yayında', featured: false, unit: 'Doz', unitDetail: 'Karma aşı + iç/dış parazit', unitPrice: 420, target: 40, collected: 18, deadline: '2027-01-15', image: 'assets/poyraz-dinlenme.png', story: 'Kış aylarında bulaşıcı hastalıklara karşı tüm dostlarımızın aşı takvimini tamamlamamız gerekiyor.', delivery: 'Klinik teslimatı — hafta içi' },
      { id: 'ortopedi', title: 'Ortopedik Muayene & Bakım Desteği', subtitle: 'Konak Can Dostlar Yuvası', priority: 'Devam Ediyor', status: 'Yayında', featured: false, unit: 'Seans', unitDetail: 'Fizik tedavi seansı', unitPrice: 600, target: 25, collected: 22, deadline: '2027-01-31', image: 'assets/zeytin.png', story: 'Kaza geçirmiş dostlarımızın iyileşme süreci için fizik tedavi seanslarına ihtiyaç var.', delivery: 'Anlaşmalı klinik' }
    ],

    roles: [
      { id: 'yuruyus', title: 'Köpek Yürüyüşü', desc: 'Park gezisi & oyun', icon: 'directions_walk' },
      { id: 'kedi', title: 'Kedi Sosyalleşme', desc: 'İlgi, oyun & mama', icon: 'pets' },
      { id: 'tuy', title: 'Tüy & Yuva Bakımı', desc: 'Tarama & düzen', icon: 'brush' },
      { id: 'foto', title: 'Fotoğraf & Tanıtım', desc: 'Yuva bulma içerikleri', icon: 'photo_camera' }
    ],

    shifts: [
      { id: 'cmt-sabah', label: 'Cumartesi Sabah', time: '10:00 – 13:00', quota: 10, filled: 7 },
      { id: 'cmt-oglen', label: 'Cumartesi Öğleden Sonra', time: '14:00 – 17:00', quota: 8, filled: 3 },
      { id: 'pzr-sabah', label: 'Pazar Sabah', time: '10:00 – 13:00', quota: 8, filled: 3 },
      { id: 'pzr-oglen', label: 'Pazar Öğleden Sonra', time: '14:00 – 17:00', quota: 6, filled: 4 }
    ],

    tails: [
      { id: 'karamel', animal: 'Karamel', family: 'Demir Ailesi', photo: 'assets/poyraz-yuruyus.png', when: '2 hafta önce', quote: 'PatiYuva’dan sahiplendiğimiz Karamel evimizin neşesi oldu.' },
      { id: 'badem', animal: 'Badem', family: 'Elif K.', photo: 'assets/tarcin.png', when: '1 ay önce', quote: '' },
      { id: 'duman', animal: 'Duman', family: 'Mert Y.', photo: 'assets/poyraz-dinlenme.png', when: '3 hafta önce', quote: '' }
    ],

    settings: {
      weekdayHours: '10:00 – 17:00',
      weekendHours: '10:00 – 16:00',
      visitNote: 'Ziyaretler randevu ile yapılır; lütfen kimliğinizi yanınızda getirin.',
      monthlyAdoptions: 14
    },

    requests: [
      { id: 'TAL-9041', type: 'Sahiplenme', applicant: 'Ayşe Yılmaz', phone: '0532 418 22 90', animalId: 'poyraz', target: 'Poyraz (Golden Kırması)', date: '18 Ara 2026', status: 'Beklemede', reply: '' },
      { id: 'GNL-4812', type: 'Gönüllülük', applicant: 'Zeynep Kaya', phone: '0544 309 14 72', target: 'Köpek Yürüyüşü • Cumartesi Sabah', date: '17 Ara 2026', status: 'Beklemede', reply: '' },
      { id: 'ZYR-2218', type: 'Ziyaret', applicant: 'Murat Demir', phone: '0505 812 63 05', animalId: 'pamuk', target: 'Pamuk ile Tanışma Ziyareti', date: '17 Ara 2026', status: 'Beklemede', reply: '' },
      { id: 'KTK-3307', type: 'Katkı', applicant: 'Can Öztürk', phone: '0542 118 90 33', target: 'Yavru Köpek Kuru Mama İhtiyacı — 2 Paket', campaignId: 'mama', qty: 2, date: '16 Ara 2026', status: 'Beklemede', reply: '', counted: false },
      { id: 'KTK-3291', type: 'Katkı', applicant: 'Deniz Şahin', phone: '0530 662 17 48', target: 'Kış Dönemi Karma Aşı & Parazit Stoğu — 2 Doz', campaignId: 'asi', qty: 2, date: '14 Ara 2026', status: 'Teslim Alındı', reply: 'Katkınız depomuza ulaştı, teşekkür ederiz!', counted: true },
      { id: 'TAL-9024', type: 'Sahiplenme', applicant: 'Selin Arslan', phone: '0533 771 45 11', animalId: 'mavis', target: 'Maviş (Van Kırması)', date: '15 Ara 2026', status: 'Onaylandı', reply: 'Ön görüşme onaylandı. Kimliğinizle Cumartesi 11:00’de teslim alabilirsiniz.' }
    ]
  };

  /* ================================================================== */
  /* Yardımcılar                                                         */
  /* ================================================================== */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function slugify(str) {
    var map = { 'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ş': 's', 'ö': 'o', 'ç': 'c' };
    var base = String(str).toLocaleLowerCase('tr').replace(/[ığüşöç]/g, function (c) { return map[c]; })
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'kayit';
    return base + '-' + Date.now().toString(36).slice(-4);
  }

  function money(n) { return '₺' + Number(n || 0).toLocaleString('tr-TR'); }

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function findById(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function removeById(list, id) { var i = list.findIndex(function (x) { return x.id === id; }); if (i > -1) list.splice(i, 1); }
  function shelterName(id) { var s = findById(state.shelters, id); return s ? s.name : 'Barınak atanmadı'; }
  function pct(c) { return c.target > 0 ? Math.min(100, Math.round((c.collected / c.target) * 100)) : 0; }

  var CLS = {
    input: 'w-full rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-md text-charcoal focus:border-charcoal focus:ring-0',
    btnPrimary: 'inline-flex items-center justify-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm font-label text-label-md transition-colors duration-state-change',
    btnGhost: 'inline-flex items-center justify-center gap-xs rounded-full bg-alabaster border border-border-crisp hover:border-charcoal text-charcoal px-md py-sm font-label text-label-md transition-colors duration-state-change',
    btnDanger: 'inline-flex items-center justify-center gap-xs rounded-full bg-ivory border border-border-crisp hover:border-light-primary hover:text-light-primary text-light-on-surface-muted px-md py-sm font-label text-label-md transition-colors duration-state-change',
    badge: 'inline-flex items-center rounded-full px-sm py-xs font-label text-label-sm',
    card: 'bg-ivory border border-border-crisp rounded-xl'
  };

  // Hayvan adını detay sayfasına bağlar (panelden çıkmamak için yeni sekmede açılır)
  function animalLink(id, name) {
    return '<a href="hayvan-detay.html?id=' + encodeURIComponent(id) + '" target="_blank" rel="noopener" class="animal-name-link">' + esc(name) + '</a>';
  }

  function icon(name, size) {
    return '<span class="material-symbols-outlined text-[' + (size || 16) + 'px]" aria-hidden="true">' + name + '</span>';
  }

  function statusBadge(status) {
    var tone = {
      'Onaylandı': 'bg-olive-tint text-charcoal', 'Randevu Verildi': 'bg-olive-tint text-charcoal', 'Teslim Alındı': 'bg-olive-tint text-charcoal',
      'Sahiplenilebilir': 'bg-olive-tint text-charcoal', 'Yayında': 'bg-olive-tint text-charcoal', 'Sahiplenildi': 'bg-olive-tint text-charcoal',
      'Reddedildi': 'bg-terracotta-tint text-light-primary', 'İptal Edildi': 'bg-terracotta-tint text-light-primary',
      'Kritik': 'bg-ochre text-charcoal', 'Acil': 'bg-ochre-tint text-charcoal border border-ochre',
      'Tedavide': 'bg-ochre-tint text-charcoal', 'Rezerve': 'bg-terracotta-tint text-light-primary',
      'Taslak': 'bg-alabaster text-light-on-surface-muted border border-border-crisp',
      'Tamamlandı': 'bg-charcoal text-ivory', 'Devam Ediyor': 'bg-olive-tint text-olive border border-olive'
    }[status] || 'bg-ochre-tint text-charcoal';
    return '<span class="' + CLS.badge + ' ' + tone + '">' + esc(status) + '</span>';
  }

  function emptyState(text) {
    return '<div class="' + CLS.card + ' border-dashed p-xl flex flex-col items-center text-center gap-sm col-span-full">' +
      icon('inventory_2', 28) + '<p class="font-body text-body-md text-light-on-surface-muted">' + esc(text) + '</p></div>';
  }

  /* --- Bildirim (toast) --- */
  var toastTimer;
  function toast(msg) {
    var el = $('#panel-toast');
    if (!el) return;
    el.innerHTML = icon('check_circle', 18) + '<span>' + esc(msg) + '</span>';
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function confirmDelete(what) {
    return window.confirm('“' + what + '” silinsin mi? Bu işlem geri alınamaz.');
  }

  /* ================================================================== */
  /* Ortak düzenleme penceresi (tüm formlar buradan üretilir)            */
  /* ================================================================== */
  // field: { name, label, type, options, required, placeholder, full, help, min, step, rows }
  // type: text | number | date | textarea | select | checkboxes | checkbox | tags | photo | geocode
  var editor = { modal: null, form: null, onSubmit: null };

  function fieldHtml(f, value) {
    var id = 'ed-' + f.name;
    var req = f.required ? ' required' : '';
    var ph = f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '';
    var wrap = '<div class="flex flex-col gap-xs' + (f.full ? ' sm:col-span-2' : '') + '">';
    var label = '<label for="' + id + '" class="font-label text-label-md text-charcoal">' + esc(f.label) + (f.required ? ' <span class="text-light-primary">*</span>' : '') + '</label>';
    var help = f.help ? '<span class="font-body text-body-sm text-light-on-surface-muted">' + esc(f.help) + '</span>' : '';
    var control = '';

    switch (f.type) {
      case 'textarea':
        control = '<textarea id="' + id + '" name="' + f.name + '" rows="' + (f.rows || 3) + '"' + req + ph + ' class="' + CLS.input + '">' + esc(value) + '</textarea>';
        break;
      case 'select':
        control = '<select id="' + id + '" name="' + f.name + '"' + req + ' class="' + CLS.input + '">' +
          (f.options || []).map(function (o) {
            var v = typeof o === 'object' ? o.value : o, l = typeof o === 'object' ? o.label : o;
            return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(l) + '</option>';
          }).join('') + '</select>';
        break;
      case 'checkboxes':
        var vals = Array.isArray(value) ? value : [];
        label = '<span class="font-label text-label-md text-charcoal">' + esc(f.label) + '</span>';
        control = '<div class="flex flex-wrap gap-sm">' + f.options.map(function (o) {
          return '<label class="inline-flex items-center gap-xs rounded-full bg-alabaster border border-border-crisp px-md py-xs cursor-pointer has-[:checked]:bg-olive-tint has-[:checked]:border-olive">' +
            '<input type="checkbox" name="' + f.name + '" value="' + esc(o.value) + '"' + (vals.indexOf(o.value) > -1 ? ' checked' : '') + ' class="rounded border-border-crisp text-olive focus:ring-0">' +
            '<span class="font-label text-label-md text-charcoal">' + esc(o.label) + '</span></label>';
        }).join('') + '</div>';
        break;
      case 'checkbox':
        label = '';
        control = '<label class="inline-flex items-center gap-sm cursor-pointer pt-sm"><input id="' + id + '" type="checkbox" name="' + f.name + '"' + (value ? ' checked' : '') + ' class="rounded border-border-crisp text-terracotta focus:ring-0">' +
          '<span class="font-label text-label-md text-charcoal">' + esc(f.label) + '</span></label>';
        break;
      case 'tags':
        control = '<input id="' + id + '" type="text" name="' + f.name + '" value="' + esc((value || []).join(', ')) + '"' + ph + ' class="' + CLS.input + '">';
        help = help || '<span class="font-body text-body-sm text-light-on-surface-muted">Virgülle ayırın.</span>';
        break;
      case 'photo':
        control = '<div class="flex items-center gap-sm">' +
          '<img data-photo-preview src="' + esc(value || '') + '" alt="" class="w-[52px] h-[52px] rounded-lg object-cover border border-border-crisp bg-alabaster shrink-0"' + (value ? '' : ' hidden') + '>' +
          '<input id="' + id + '" type="text" name="' + f.name + '" value="' + esc(value) + '" list="ed-photo-list"' + req + ' placeholder="assets/... veya https://..." class="' + CLS.input + '"></div>';
        help = help || '<span class="font-body text-body-sm text-light-on-surface-muted">Listeden seçin ya da görsel adresi yapıştırın.</span>';
        break;
      case 'geocode':
        label = '';
        control = '<div class="flex flex-wrap items-center gap-sm"><button type="button" data-geocode class="' + CLS.btnGhost + '">' + icon('travel_explore') + '<span>Adresten konumu bul</span></button>' +
          '<span data-geocode-msg class="font-body text-body-sm text-light-on-surface-muted"></span></div>';
        break;
      default:
        control = '<input id="' + id + '" type="' + (f.type || 'text') + '" name="' + f.name + '" value="' + esc(value) + '"' + req + ph +
          (f.min != null ? ' min="' + f.min + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + ' class="' + CLS.input + '">';
    }
    return wrap + label + control + help + '</div>';
  }

  function readForm(fields) {
    var out = {};
    var fd = editor.form;
    fields.forEach(function (f) {
      if (f.type === 'geocode') return;
      if (f.type === 'checkboxes') {
        out[f.name] = $$('input[name="' + f.name + '"]:checked', fd).map(function (i) { return i.value; });
      } else if (f.type === 'checkbox') {
        out[f.name] = !!$('input[name="' + f.name + '"]', fd).checked;
      } else if (f.type === 'tags') {
        out[f.name] = $('[name="' + f.name + '"]', fd).value.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      } else if (f.type === 'number') {
        var v = $('[name="' + f.name + '"]', fd).value;
        out[f.name] = v === '' ? 0 : Number(v);
      } else {
        out[f.name] = $('[name="' + f.name + '"]', fd).value.trim();
      }
    });
    return out;
  }

  // opts: { eyebrow, title, fields, values, submitLabel, onSubmit(values) → false ise pencere açık kalır, onDelete }
  function openEditor(opts) {
    editor.modal = $('#editor-modal');
    editor.form = $('#editor-form');
    $('#editor-eyebrow').textContent = opts.eyebrow || '';
    $('#editor-title').textContent = opts.title || '';
    $('#editor-fields').innerHTML = opts.fields.map(function (f) {
      return fieldHtml(f, opts.values ? opts.values[f.name] : (f.default != null ? f.default : ''));
    }).join('');
    $('#editor-submit-label').textContent = opts.submitLabel || 'Kaydet';
    var del = $('#editor-delete');
    del.hidden = !opts.onDelete;
    del.onclick = opts.onDelete ? function () { if (opts.onDelete() !== false) closeEditor(); } : null;

    // Fotoğraf önizleme
    $$('input[list="ed-photo-list"]', editor.form).forEach(function (inp) {
      var prev = inp.parentNode.querySelector('[data-photo-preview]');
      inp.addEventListener('input', function () { prev.src = inp.value; prev.hidden = !inp.value; });
    });

    // Adresten konum bul (barınaklar) — anahtarsız Photon, olmazsa Nominatim
    var geoBtn = $('[data-geocode]', editor.form);
    if (geoBtn) {
      geoBtn.addEventListener('click', function () {
        var msg = $('[data-geocode-msg]', editor.form);
        var q = [$('[name="address"]', editor.form).value, $('[name="district"]', editor.form).value].filter(Boolean).join(', ');
        if (q.length < 3) { msg.textContent = 'Önce adres yazın.'; return; }
        msg.textContent = 'Aranıyor…';
        geoBtn.disabled = true;
        geocode(q).then(function (r) {
          geoBtn.disabled = false;
          if (!r) { msg.textContent = 'Bulunamadı; enlem/boylamı elle girebilirsiniz.'; return; }
          $('[name="lat"]', editor.form).value = r.lat.toFixed(5);
          $('[name="lng"]', editor.form).value = r.lng.toFixed(5);
          msg.textContent = 'Konum bulundu: ' + r.label;
        });
      });
    }

    editor.onSubmit = function () {
      var values = readForm(opts.fields);
      if (opts.onSubmit(values) !== false) closeEditor();
    };
    editor.modal.hidden = false;
    var first = $('input:not([type=checkbox]), select, textarea', editor.form);
    if (first) first.focus();
  }

  function closeEditor() { if (editor.modal) editor.modal.hidden = true; }

  function geocode(q) {
    function inIzmir(r) { return r && r.lat > 38.0 && r.lat < 38.9 && r.lng > 26.2 && r.lng < 27.7 ? r : null; }
    var photon = 'https://photon.komoot.io/api/?limit=1&lat=38.43&lon=27.15&bbox=26.70,38.15,27.55,38.75&q=' + encodeURIComponent(q + ', İzmir');
    var nomi = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr&accept-language=tr&viewbox=26.70,38.75,27.55,38.15&bounded=1&q=' + encodeURIComponent(q);
    return fetch(photon).then(function (r) { return r.json(); }).then(function (d) {
      var f = d && d.features && d.features[0];
      return f ? inIzmir({ lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], label: [f.properties.name, f.properties.district || f.properties.city].filter(Boolean).join(', ') }) : null;
    }).catch(function () { return null; }).then(function (r) {
      return r || fetch(nomi).then(function (x) { return x.json(); }).then(function (a) {
        return a && a[0] ? inIzmir({ lat: parseFloat(a[0].lat), lng: parseFloat(a[0].lon), label: a[0].display_name.split(',').slice(0, 2).join(',') }) : null;
      }).catch(function () { return null; });
    });
  }

  /* ================================================================== */
  /* 1) Talepler & Katkılar                                              */
  /* ================================================================== */
  var reqFilter = 'all';

  function renderRequests() {
    var list = state.requests.filter(function (r) { return reqFilter === 'all' || r.type === reqFilter; });
    $('#requests-list').innerHTML = list.length ? list.map(function (r) {
      return '<article class="' + CLS.card + ' p-lg flex flex-col lg:flex-row lg:items-center justify-between gap-md">' +
        '<div class="flex flex-col gap-xs">' +
          '<div class="flex flex-wrap items-center gap-sm">' +
            '<span class="' + CLS.badge + ' bg-alabaster border border-border-crisp text-charcoal">' + esc(r.type) + '</span>' + statusBadge(r.status) +
            '<span class="font-label text-label-sm text-light-on-surface-muted tabular-nums">#' + esc(r.id) + ' • ' + esc(r.date) + '</span>' +
          '</div>' +
          '<h3 class="font-title text-title-lg text-charcoal">' + esc(r.applicant) + ' — <span class="text-olive">' + requestTarget(r) + '</span></h3>' +
          '<span class="font-body text-body-sm text-light-on-surface-muted tabular-nums">Telefon: ' + esc(r.phone) + '</span>' +
          (r.reply ? '<p class="mt-xs rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-sm text-charcoal"><strong>Personel Yanıtı:</strong> ' + esc(r.reply) + '</p>' : '') +
        '</div>' +
        '<div class="flex flex-wrap items-center gap-sm shrink-0">' +
          '<button type="button" data-resolve="' + esc(r.id) + '" class="' + CLS.btnPrimary + '">' + icon('rate_review', 17) + '<span>Yanıtla &amp; Sonuçlandır</span></button>' +
        '</div></article>';
    }).join('') : emptyState('Bu kategoride talep yok.');
    updateMetrics();
  }

  // Talep hedefindeki hayvan adını bağlantıya çevirir (ör. "Poyraz (Golden Kırması)")
  function requestTarget(r) {
    var a = r.animalId && findById(state.animals, r.animalId);
    if (!a || r.target.indexOf(a.name) === -1) return esc(r.target);
    var i = r.target.indexOf(a.name);
    return esc(r.target.slice(0, i)) + animalLink(a.id, a.name) + esc(r.target.slice(i + a.name.length));
  }

  function resolveRequest(id) {
    var r = findById(state.requests, id);
    if (!r) return;
    openEditor({
      eyebrow: r.type + ' • ' + r.applicant + ' (' + r.phone + ')',
      title: 'Talebi Sonuçlandır',
      submitLabel: 'Kaydet ve Sonuçlandır',
      values: { status: r.status === 'Beklemede' ? REQUEST_STATUS_BY_TYPE[r.type][1] : r.status, reply: r.reply },
      fields: [
        { name: 'status', label: 'Karar Durumu', type: 'select', options: REQUEST_STATUS_BY_TYPE[r.type], full: true,
          help: r.type === 'Katkı' ? '“Teslim Alındı” seçilince miktar ilgili kampanyanın toplanan değerine eklenir.' : '' },
        { name: 'reply', label: 'Vatandaşa İletilecek Personel Yanıtı', type: 'textarea', required: true, full: true,
          placeholder: 'Örn. Başvurunuz onaylanmıştır. Cumartesi 11:00’de barınağımıza kimliğinizle gelebilirsiniz.' }
      ],
      onSubmit: function (v) {
        // Katkı teslim alındıysa kampanya ilerlemesine yansıt (iki kez sayılmasın)
        if (r.type === 'Katkı' && r.campaignId) {
          var c = findById(state.campaigns, r.campaignId);
          var nowCounted = v.status === 'Teslim Alındı';
          if (c && nowCounted !== !!r.counted) {
            c.collected = Math.max(0, c.collected + (nowCounted ? r.qty : -r.qty));
            r.counted = nowCounted;
            persist('campaigns', 'update', c);
            renderCampaigns();
          }
        }
        r.status = v.status;
        r.reply = v.reply;
        persist('requests', 'update', r);
        renderRequests();
        toast('Talep güncellendi; yanıt Başvuru Takip ekranında görünecek.');
      }
    });
  }

  /* ================================================================== */
  /* 2) Hayvanlar & Ayın Hayvanı                                         */
  /* ================================================================== */
  function animalFields() {
    return [
      { name: 'name', label: 'İsim', required: true, placeholder: 'Örn. Fındık' },
      { name: 'code', label: 'Kayıt No', placeholder: 'Örn. PY-230' },
      { name: 'species', label: 'Tür', type: 'select', options: [{ value: 'dog', label: 'Köpek' }, { value: 'cat', label: 'Kedi' }] },
      { name: 'breed', label: 'Irk / Görünüm', required: true, placeholder: 'Örn. Tekir Kedi' },
      { name: 'gender', label: 'Cinsiyet', type: 'select', options: ['Dişi', 'Erkek'] },
      { name: 'age', label: 'Yaş', required: true, placeholder: 'Örn. 1 Yaş, 8 Aylık' },
      { name: 'ageGroup', label: 'Yaş Grubu (filtre)', type: 'select', options: [{ value: 'young', label: 'Yavru / Genç' }, { value: 'adult', label: 'Yetişkin' }] },
      { name: 'weight', label: 'Kilo', placeholder: 'Örn. 4.2 kg' },
      { name: 'status', label: 'Durum', type: 'select', options: ANIMAL_STATUSES },
      { name: 'shelterId', label: 'Barınak', type: 'select', options: state.shelters.map(function (s) { return { value: s.id, label: s.name }; }) },
      { name: 'photo', label: 'Fotoğraf', type: 'photo', required: true, full: true },
      { name: 'lifestyles', label: 'Uygun Yaşam Tarzları (Dostlarımız eşleştirme)', type: 'checkboxes', options: LIFESTYLES, full: true },
      { name: 'traits', label: 'Öne Çıkan Özellikler', type: 'tags', placeholder: 'Aşıları Tam, Kısırlaştırılmış, Çocuklarla Uyumlu', full: true },
      { name: 'quote', label: '“Biriyle Tanış” cümlesi (hayvanın ağzından)', placeholder: 'Örn. Pencere kenarında güneşlenmeyi severim.', full: true },
      { name: 'story', label: 'Hikayesi', type: 'textarea', required: true, full: true },
      { name: 'vaccine', label: 'Aşı Durumu', type: 'select', options: ['Tam', 'Devam Ediyor', 'Yapılmadı'] },
      { name: 'neutered', label: 'Kısırlaştırma', type: 'select', options: ['Yapıldı', 'Yapılmadı'] },
      { name: 'chip', label: 'Mikroçip / Kimlik No', placeholder: 'Örn. TR-35-009482', full: true }
    ];
  }

  function editAnimal(id) {
    var a = id ? findById(state.animals, id) : null;
    openEditor({
      eyebrow: 'Barınak Envanteri',
      title: a ? a.name + ' — Düzenle' : 'Yeni Hayvan Ekle',
      submitLabel: a ? 'Değişiklikleri Kaydet' : 'Barınağa Ekle',
      fields: animalFields(),
      values: a || { species: 'dog', gender: 'Dişi', ageGroup: 'young', status: 'Sahiplenilebilir', shelterId: state.shelters[0] && state.shelters[0].id, vaccine: 'Tam', neutered: 'Yapılmadı', lifestyles: [], traits: [] },
      onSubmit: function (v) {
        if (a) { Object.assign(a, v); persist('animals', 'update', a); toast(a.name + ' güncellendi.'); }
        else {
          var n = Object.assign({ id: slugify(v.name), isAotm: false }, v);
          state.animals.unshift(n); persist('animals', 'create', n); toast(n.name + ' barınağa eklendi.');
          showTab('animals');
        }
        renderAnimals(); renderShelters();
      },
      onDelete: a ? function () {
        if (!confirmDelete(a.name)) return false;
        removeById(state.animals, a.id);
        if (a.isAotm && state.animals[0]) state.animals[0].isAotm = true;
        persist('animals', 'delete', a);
        renderAnimals(); renderShelters(); toast(a.name + ' silindi.');
      } : null
    });
  }

  function editStory() {
    openEditor({
      eyebrow: 'Dostlarımız sayfası • Haftanın Hikayesi',
      title: 'Öne Çıkan Hikayeyi Düzenle',
      values: state.story,
      fields: [
        { name: 'title', label: 'Hikaye Başlığı', required: true, full: true },
        { name: 'note', label: 'Bakıcı Notu', type: 'textarea', required: true, full: true },
        { name: 'author', label: 'Notu Yazan', placeholder: 'Örn. Veteriner Teknikeri Selin K.', full: true }
      ],
      onSubmit: function (v) { Object.assign(state.story, v); persist('story', 'update', state.story); renderAnimals(); toast('Haftanın hikayesi güncellendi.'); }
    });
  }

  function renderAnimals() {
    var q = ($('#animal-search') && $('#animal-search').value.trim().toLocaleLowerCase('tr')) || '';
    var st = ($('#animal-status-filter') && $('#animal-status-filter').value) || 'all';
    var sh = ($('#animal-shelter-filter') && $('#animal-shelter-filter').value) || 'all';
    var list = state.animals.filter(function (a) {
      return (st === 'all' || a.status === st) && (sh === 'all' || a.shelterId === sh) &&
        (!q || (a.name + ' ' + a.breed + ' ' + (a.code || '')).toLocaleLowerCase('tr').indexOf(q) > -1);
    });

    $('#animals-grid').innerHTML = list.length ? list.map(function (a) {
      return '<article class="bg-ivory border ' + (a.isAotm ? 'border-charcoal' : 'border-border-crisp') + ' rounded-xl overflow-hidden flex flex-col">' +
        '<div class="relative h-[180px] bg-alabaster"><img src="' + esc(a.photo) + '" alt="' + esc(a.name) + '" class="w-full h-full object-cover">' +
          (a.isAotm ? '<span class="glass-tag glass-tag--star absolute top-sm left-sm inline-flex items-center gap-xs font-label text-label-sm z-10"><span class="glass-tag__icon" aria-hidden="true"><span class="material-symbols-outlined">star</span></span><span>Ayın Hayvanı</span></span>' : '') +
        '</div>' +
        '<div class="p-lg flex-1 flex flex-col justify-between gap-md">' +
          '<div class="flex flex-col gap-xs">' +
            '<div class="flex items-center justify-between gap-sm"><h3 class="font-title text-title-lg text-charcoal">' + animalLink(a.id, a.name) + '</h3>' + statusBadge(a.status) + '</div>' +
            '<span class="font-body text-body-sm text-light-on-surface-muted">' + esc([a.species === 'cat' ? 'Kedi' : 'Köpek', a.breed, a.gender, a.age].filter(Boolean).join(' • ')) + '</span>' +
            '<span class="inline-flex items-center gap-xs font-label text-label-sm text-olive">' + icon('location_on', 14) + esc(shelterName(a.shelterId)) + '</span>' +
            (a.traits && a.traits.length ? '<div class="flex flex-wrap gap-xs pt-xs">' + a.traits.map(function (t) { return '<span class="' + CLS.badge + ' bg-alabaster border border-border-crisp text-charcoal">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
          '</div>' +
          '<div class="pt-sm border-t border-border-crisp flex flex-wrap items-center gap-sm">' +
            '<button type="button" data-aotm="' + esc(a.id) + '" class="flex-1 inline-flex items-center justify-center gap-xs rounded-full ' + (a.isAotm ? 'bg-charcoal text-ivory' : 'bg-alabaster border border-border-crisp hover:border-charcoal text-charcoal') + ' px-md py-sm font-label text-label-md transition-colors duration-state-change">' + icon('star') + '<span>' + (a.isAotm ? 'Ayın Hayvanı' : 'Ayın Hayvanı Seç') + '</span></button>' +
            '<button type="button" data-edit-animal="' + esc(a.id) + '" class="' + CLS.btnGhost + '" aria-label="' + esc(a.name) + ' düzenle">' + icon('edit') + '<span>Düzenle</span></button>' +
          '</div>' +
        '</div></article>';
    }).join('') : emptyState('Filtreye uyan hayvan yok.');

    var aotm = state.animals.find(function (a) { return a.isAotm; });
    if (aotm) {
      $('#aotm-photo').src = aotm.photo;
      $('#aotm-name').innerHTML = animalLink(aotm.id, aotm.name).replace('animal-name-link', 'animal-name-link animal-name-link--on-dark') + ' (' + esc(aotm.breed) + ' • ' + esc(aotm.age) + ')';
      $('#aotm-desc').textContent = aotm.story;
    }
    $('#story-title').textContent = state.story.title;
    $('#story-note').textContent = '“' + state.story.note + '” — ' + state.story.author;
    updateMetrics();
  }

  /* ================================================================== */
  /* 3) Acil Destek Kampanyaları                                         */
  /* ================================================================== */
  function campaignFields() {
    return [
      { name: 'title', label: 'Kampanya Başlığı', required: true, full: true, placeholder: 'Örn. Yavru Köpek Kuru Mama İhtiyacı' },
      { name: 'subtitle', label: 'Alt Başlık / Birim', full: true, placeholder: 'Örn. Merkez Barınak Yavru Bakım Ünitesi • 18 Yavru' },
      { name: 'priority', label: 'Öncelik', type: 'select', options: CAMPAIGN_PRIORITIES },
      { name: 'status', label: 'Yayın Durumu', type: 'select', options: CAMPAIGN_STATUSES },
      { name: 'unit', label: 'İhtiyaç Birimi', required: true, placeholder: 'Paket, Doz, Seans…' },
      { name: 'unitDetail', label: 'Birim Açıklaması', placeholder: 'Örn. 15 kg Yavru Mama' },
      { name: 'target', label: 'Hedef Miktar', type: 'number', min: 1, required: true },
      { name: 'collected', label: 'Toplanan Miktar', type: 'number', min: 0 },
      { name: 'unitPrice', label: 'Birim Fiyatı (₺)', type: 'number', min: 0, step: '1' },
      { name: 'deadline', label: 'Hedef Tarih', type: 'date' },
      { name: 'image', label: 'Kampanya Görseli', type: 'photo', full: true },
      { name: 'story', label: 'Bu Destek Neden Kritik?', type: 'textarea', required: true, full: true },
      { name: 'delivery', label: 'Teslimat Bilgisi', full: true, placeholder: 'Örn. Her Cuma 14:00 — barınak deposu' },
      { name: 'featured', label: 'Ana kampanya olarak öne çıkar (Acil Destek sayfası & özet kartı)', type: 'checkbox', full: true }
    ];
  }

  function setFeatured(id) {
    state.campaigns.forEach(function (c) { c.featured = c.id === id; });
  }

  function editCampaign(id) {
    var c = id ? findById(state.campaigns, id) : null;
    openEditor({
      eyebrow: 'Acil Destek',
      title: c ? 'Kampanyayı Düzenle' : 'Yeni Acil Destek Kampanyası',
      submitLabel: c ? 'Değişiklikleri Kaydet' : 'Kampanyayı Oluştur',
      fields: campaignFields(),
      values: c || { priority: 'Acil', status: 'Yayında', unit: 'Paket', target: 50, collected: 0, unitPrice: 0, image: 'assets/acil-mama.png', featured: false },
      onSubmit: function (v) {
        if (v.collected > v.target) v.collected = v.target;
        if (c) {
          Object.assign(c, v); if (v.featured) setFeatured(c.id);
          persist('campaigns', 'update', c); toast('Kampanya güncellendi.');
        } else {
          var n = Object.assign({ id: slugify(v.title) }, v);
          state.campaigns.unshift(n); if (v.featured) setFeatured(n.id);
          persist('campaigns', 'create', n); toast('Kampanya oluşturuldu.');
        }
        renderCampaigns();
      },
      onDelete: c ? function () {
        if (!confirmDelete(c.title)) return false;
        removeById(state.campaigns, c.id);
        persist('campaigns', 'delete', c);
        renderCampaigns(); toast('Kampanya silindi.');
      } : null
    });
  }

  function renderCampaigns() {
    var f = ($('#campaign-status-filter') && $('#campaign-status-filter').value) || 'all';
    var list = state.campaigns.filter(function (c) { return f === 'all' || c.status === f; });
    $('#campaigns-list').innerHTML = list.length ? list.map(function (c) {
      var p = pct(c);
      var bar = c.priority === 'Kritik' ? 'bg-ochre' : c.priority === 'Acil' ? 'bg-terracotta' : 'bg-olive';
      return '<article class="' + CLS.card + ' overflow-hidden grid grid-cols-1 sm:grid-cols-[180px_1fr]' + (c.featured ? ' ring-2 ring-charcoal' : '') + '">' +
        '<img src="' + esc(c.image) + '" alt="" class="w-full h-[160px] sm:h-full object-cover bg-alabaster">' +
        '<div class="p-lg flex flex-col gap-sm">' +
          '<div class="flex flex-wrap items-center gap-xs">' + statusBadge(c.priority) + statusBadge(c.status) +
            (c.featured ? '<span class="' + CLS.badge + ' bg-charcoal text-ivory">' + icon('star', 14) + ' Ana Kampanya</span>' : '') + '</div>' +
          '<h3 class="font-title text-title-lg text-charcoal">' + esc(c.title) + '</h3>' +
          (c.subtitle ? '<span class="font-body text-body-sm text-light-on-surface-muted">' + esc(c.subtitle) + '</span>' : '') +
          '<div class="flex items-center justify-between gap-sm font-label text-label-md text-charcoal tabular-nums"><span>' + c.collected + ' / ' + c.target + ' ' + esc(c.unit) + '</span><span>%' + p + '</span></div>' +
          '<div class="w-full h-sm bg-light-surface-container-low rounded-full overflow-hidden"><div data-progress data-progress-key="campaign-' + esc(c.id) + '" class="h-full ' + bar + ' rounded-full" style="width:' + p + '%"></div></div>' +
          '<div class="flex flex-wrap gap-md font-body text-body-sm text-light-on-surface-muted tabular-nums">' +
            '<span>' + icon('payments', 14) + ' Birim: ' + money(c.unitPrice) + '</span>' +
            '<span>' + icon('event', 14) + ' Hedef: ' + esc(fmtDate(c.deadline)) + '</span>' +
            '<span>' + icon('account_balance_wallet', 14) + ' Kalan: ' + money(Math.max(0, c.target - c.collected) * c.unitPrice) + '</span>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-sm pt-sm border-t border-border-crisp mt-auto">' +
            '<button type="button" data-qty="' + esc(c.id) + '" data-delta="-1" class="' + CLS.btnGhost + '" aria-label="Toplananı 1 azalt">' + icon('remove') + '</button>' +
            '<button type="button" data-qty="' + esc(c.id) + '" data-delta="1" class="' + CLS.btnGhost + '" aria-label="Toplananı 1 artır">' + icon('add') + '</button>' +
            (c.featured ? '' : '<button type="button" data-feature="' + esc(c.id) + '" class="' + CLS.btnGhost + '">' + icon('star') + '<span>Öne Çıkar</span></button>') +
            '<button type="button" data-edit-campaign="' + esc(c.id) + '" class="' + CLS.btnPrimary + ' ml-auto">' + icon('edit') + '<span>Düzenle</span></button>' +
          '</div>' +
        '</div></article>';
    }).join('') : emptyState('Bu durumda kampanya yok.');
    updateMetrics();
  }

  /* ================================================================== */
  /* 4) Barınaklar (haritadaki noktalar)                                 */
  /* ================================================================== */
  function editShelter(id) {
    var s = id ? findById(state.shelters, id) : null;
    openEditor({
      eyebrow: 'Barınak Haritası',
      title: s ? s.name + ' — Düzenle' : 'Yeni Barınak Ekle',
      submitLabel: s ? 'Değişiklikleri Kaydet' : 'Barınağı Ekle',
      values: s,
      fields: [
        { name: 'name', label: 'Barınak Adı', required: true, full: true },
        { name: 'district', label: 'İlçe · Mahalle', required: true, placeholder: 'Örn. Bornova · Erzene' },
        { name: 'phone', label: 'Telefon', placeholder: 'Örn. 0232 000 00 00' },
        { name: 'address', label: 'Açık Adres', required: true, full: true, placeholder: 'Mahalle, sokak, no — ilçe / İzmir' },
        { name: 'geo', type: 'geocode', full: true },
        { name: 'lat', label: 'Enlem', type: 'number', step: 'any', required: true, help: 'Örn. 38.4622' },
        { name: 'lng', label: 'Boylam', type: 'number', step: 'any', required: true, help: 'Örn. 27.2196' }
      ],
      onSubmit: function (v) {
        if (!(v.lat > 35 && v.lat < 43 && v.lng > 25 && v.lng < 45)) {
          window.alert('Konum Türkiye sınırları içinde değil. “Adresten konumu bul” ile ya da elle doğru enlem/boylam girin.');
          return false;
        }
        if (s) { Object.assign(s, v); persist('shelters', 'update', s); toast('Barınak güncellendi.'); }
        else { var n = Object.assign({ id: slugify(v.name) }, v); state.shelters.push(n); persist('shelters', 'create', n); toast('Barınak eklendi; haritada görünecek.'); }
        renderShelters(); renderAnimals();
      },
      onDelete: s ? function () {
        var count = state.animals.filter(function (a) { return a.shelterId === s.id; }).length;
        if (count && !window.confirm(s.name + ' barınağında ' + count + ' hayvan kayıtlı. Silerseniz bu hayvanlar “Barınak atanmadı” olarak kalır. Devam edilsin mi?')) return false;
        if (!count && !confirmDelete(s.name)) return false;
        removeById(state.shelters, s.id);
        state.animals.forEach(function (a) { if (a.shelterId === s.id) a.shelterId = ''; });
        persist('shelters', 'delete', s);
        renderShelters(); renderAnimals(); toast('Barınak silindi; haritadan kaldırılacak.');
      } : null
    });
  }

  function renderShelters() {
    $('#shelters-list').innerHTML = state.shelters.length ? state.shelters.map(function (s) {
      var count = state.animals.filter(function (a) { return a.shelterId === s.id; }).length;
      return '<article class="' + CLS.card + ' p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md">' +
        '<div class="flex items-start gap-md">' +
          '<span class="inline-flex items-center justify-center w-2xl h-2xl rounded-full bg-olive-tint text-olive shrink-0">' + icon('pets', 22) + '</span>' +
          '<div class="flex flex-col gap-xs">' +
            '<h3 class="font-title text-title-lg text-charcoal">' + esc(s.name) + '</h3>' +
            '<span class="font-body text-body-sm text-light-on-surface-muted">' + esc(s.district) + ' — ' + esc(s.address) + '</span>' +
            '<span class="font-label text-label-sm text-light-on-surface-muted tabular-nums">' + icon('my_location', 14) + ' ' + Number(s.lat).toFixed(4) + ', ' + Number(s.lng).toFixed(4) +
              (s.phone ? ' • ' + icon('call', 14) + ' ' + esc(s.phone) : '') + ' • ' + count + ' hayvan</span>' +
          '</div>' +
        '</div>' +
        '<div class="flex items-center gap-sm shrink-0">' +
          '<a href="https://www.openstreetmap.org/?mlat=' + s.lat + '&mlon=' + s.lng + '#map=16/' + s.lat + '/' + s.lng + '" target="_blank" rel="noopener" class="' + CLS.btnGhost + '">' + icon('map') + '<span>Haritada Gör</span></a>' +
          '<button type="button" data-edit-shelter="' + esc(s.id) + '" class="' + CLS.btnPrimary + '">' + icon('edit') + '<span>Düzenle</span></button>' +
        '</div></article>';
    }).join('') : emptyState('Kayıtlı barınak yok. Haritada hiçbir nokta görünmeyecek.');

    // Hayvan filtresindeki barınak seçenekleri
    var sel = $('#animal-shelter-filter');
    if (sel) {
      var cur = sel.value;
      sel.innerHTML = '<option value="all">Barınak: Tümü</option>' + state.shelters.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
      }).join('');
      sel.value = findById(state.shelters, cur) ? cur : 'all';
    }
  }

  // Haritanın okuduğu barinaklar.json biçiminde indir (backend yokken dosyayı güncellemek için)
  function downloadSheltersJson() {
    var data = state.shelters.map(function (s) {
      return { id: s.id, name: s.name, district: s.district, lat: Number(s.lat), lng: Number(s.lng), address: s.address };
    });
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'barinaklar.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('barinaklar.json indirildi — assets/data/ klasörüne koyun.');
  }

  /* ================================================================== */
  /* 5) Gönüllülük: roller & vardiyalar                                  */
  /* ================================================================== */
  function editRole(id) {
    var r = id ? findById(state.roles, id) : null;
    openEditor({
      eyebrow: 'Gönüllü Başvuru Sayfası',
      title: r ? 'Gönüllü Rolünü Düzenle' : 'Yeni Gönüllü Rolü',
      values: r || { icon: 'volunteer_activism' },
      fields: [
        { name: 'title', label: 'Rol Adı', required: true, placeholder: 'Örn. Köpek Yürüyüşü' },
        { name: 'icon', label: 'Simge', type: 'select', options: ROLE_ICONS },
        { name: 'desc', label: 'Kısa Açıklama', required: true, full: true, placeholder: 'Örn. Park gezisi & oyun' }
      ],
      onSubmit: function (v) {
        if (r) { Object.assign(r, v); persist('roles', 'update', r); }
        else { var n = Object.assign({ id: slugify(v.title) }, v); state.roles.push(n); persist('roles', 'create', n); }
        renderVolunteer(); toast('Gönüllü rolü kaydedildi.');
      },
      onDelete: r ? function () {
        if (!confirmDelete(r.title)) return false;
        removeById(state.roles, r.id); persist('roles', 'delete', r); renderVolunteer(); toast('Rol silindi.');
      } : null
    });
  }

  function editShift(id) {
    var s = id ? findById(state.shifts, id) : null;
    openEditor({
      eyebrow: 'Hafta Sonu Kontenjanları',
      title: s ? 'Vardiyayı Düzenle' : 'Yeni Vardiya',
      values: s || { quota: 8, filled: 0 },
      fields: [
        { name: 'label', label: 'Gün & Bölüm', required: true, placeholder: 'Örn. Cumartesi Sabah' },
        { name: 'time', label: 'Saat Aralığı', required: true, placeholder: 'Örn. 10:00 – 13:00' },
        { name: 'quota', label: 'Toplam Kontenjan', type: 'number', min: 1, required: true },
        { name: 'filled', label: 'Dolu Kontenjan', type: 'number', min: 0 }
      ],
      onSubmit: function (v) {
        if (v.filled > v.quota) v.filled = v.quota;
        if (s) { Object.assign(s, v); persist('shifts', 'update', s); }
        else { var n = Object.assign({ id: slugify(v.label) }, v); state.shifts.push(n); persist('shifts', 'create', n); }
        renderVolunteer(); toast('Vardiya kaydedildi.');
      },
      onDelete: s ? function () {
        if (!confirmDelete(s.label + ' (' + s.time + ')')) return false;
        removeById(state.shifts, s.id); persist('shifts', 'delete', s); renderVolunteer(); toast('Vardiya silindi.');
      } : null
    });
  }

  function renderVolunteer() {
    $('#roles-list').innerHTML = state.roles.length ? state.roles.map(function (r) {
      return '<div class="flex items-center justify-between gap-md rounded-lg bg-alabaster border border-border-crisp px-md py-sm">' +
        '<div class="flex items-center gap-sm">' + icon(r.icon, 20) +
          '<div class="flex flex-col"><span class="font-label text-label-lg text-charcoal">' + esc(r.title) + '</span><span class="font-body text-body-sm text-light-on-surface-muted">' + esc(r.desc) + '</span></div></div>' +
        '<button type="button" data-edit-role="' + esc(r.id) + '" class="' + CLS.btnGhost + '">' + icon('edit') + '<span>Düzenle</span></button></div>';
    }).join('') : emptyState('Gönüllü rolü yok.');

    $('#shifts-list').innerHTML = state.shifts.length ? state.shifts.map(function (s) {
      var left = Math.max(0, s.quota - s.filled);
      return '<div class="flex flex-wrap items-center justify-between gap-md rounded-lg bg-alabaster border border-border-crisp px-md py-sm">' +
        '<div class="flex flex-col"><span class="font-label text-label-lg text-charcoal">' + esc(s.label) + ' <span class="text-light-on-surface-muted">(' + esc(s.time) + ')</span></span>' +
          '<span class="font-label text-label-sm tabular-nums ' + (left ? 'text-light-primary' : 'text-light-on-surface-muted') + '">' + (left ? left + ' kişi kaldı' : 'Kontenjan doldu') + ' • ' + s.filled + '/' + s.quota + '</span></div>' +
        '<div class="flex items-center gap-xs">' +
          '<button type="button" data-fill="' + esc(s.id) + '" data-delta="-1" class="' + CLS.btnGhost + '" aria-label="Dolu kontenjanı azalt">' + icon('remove') + '</button>' +
          '<button type="button" data-fill="' + esc(s.id) + '" data-delta="1" class="' + CLS.btnGhost + '" aria-label="Dolu kontenjanı artır">' + icon('add') + '</button>' +
          '<button type="button" data-edit-shift="' + esc(s.id) + '" class="' + CLS.btnGhost + '">' + icon('edit') + '<span>Düzenle</span></button>' +
        '</div></div>';
    }).join('') : emptyState('Vardiya yok.');
  }

  /* ================================================================== */
  /* 6) Mutlu Sonlar                                                     */
  /* ================================================================== */
  function editTail(id) {
    var t = id ? findById(state.tails, id) : null;
    openEditor({
      eyebrow: 'Yuvasına Kavuşan Dostlarımız',
      title: t ? 'Mutlu Son Kaydını Düzenle' : 'Yeni Mutlu Son',
      values: t || { when: 'Bu hafta' },
      fields: [
        { name: 'animal', label: 'Dostumuzun Adı', required: true, placeholder: 'Örn. Karamel' },
        { name: 'family', label: 'Yeni Ailesi', required: true, placeholder: 'Örn. Demir Ailesi' },
        { name: 'when', label: 'Ne Zaman', placeholder: 'Örn. 2 hafta önce' },
        { name: 'photo', label: 'Fotoğraf', type: 'photo', required: true },
        { name: 'quote', label: 'Aileden Söz (ana sayfada gösterilir)', type: 'textarea', rows: 2, full: true }
      ],
      onSubmit: function (v) {
        if (t) { Object.assign(t, v); persist('tails', 'update', t); }
        else { var n = Object.assign({ id: slugify(v.animal) }, v); state.tails.unshift(n); persist('tails', 'create', n); }
        renderTails(); toast('Mutlu son kaydedildi.');
      },
      onDelete: t ? function () {
        if (!confirmDelete(t.animal + ' & ' + t.family)) return false;
        removeById(state.tails, t.id); persist('tails', 'delete', t); renderTails(); toast('Kayıt silindi.');
      } : null
    });
  }

  function renderTails() {
    $('#tails-list').innerHTML = state.tails.length ? state.tails.map(function (t) {
      return '<article class="' + CLS.card + ' overflow-hidden flex flex-col">' +
        '<img src="' + esc(t.photo) + '" alt="' + esc(t.animal) + '" class="w-full h-[160px] object-cover bg-alabaster">' +
        '<div class="p-lg flex flex-col gap-xs flex-1">' +
          '<h3 class="font-title text-title-md text-charcoal">' + esc(t.animal) + ' &amp; ' + esc(t.family) + '</h3>' +
          '<span class="font-body text-body-sm text-light-on-surface-muted">' + esc(t.when) + ' sahiplenildi</span>' +
          (t.quote ? '<p class="font-body text-body-sm text-charcoal">“' + esc(t.quote) + '”</p>' : '') +
          '<div class="pt-sm mt-auto"><button type="button" data-edit-tail="' + esc(t.id) + '" class="' + CLS.btnGhost + ' w-full">' + icon('edit') + '<span>Düzenle</span></button></div>' +
        '</div></article>';
    }).join('') : emptyState('Henüz mutlu son kaydı yok.');
  }

  /* ================================================================== */
  /* 7) Site Ayarları                                                    */
  /* ================================================================== */
  function renderSettings() {
    var f = $('#settings-form');
    Object.keys(state.settings).forEach(function (k) {
      var inp = f.elements[k];
      if (inp) inp.value = state.settings[k];
    });
  }

  /* ================================================================== */
  /* Özet göstergeler                                                    */
  /* ================================================================== */
  function updateMetrics() {
    $('#metric-pending').textContent = state.requests.filter(function (r) { return r.status === 'Beklemede'; }).length;
    $('#metric-animals').textContent = state.animals.filter(function (a) { return a.status !== 'Sahiplenildi'; }).length;
    var aotm = state.animals.find(function (a) { return a.isAotm; });
    $('#metric-aotm').textContent = aotm ? aotm.name : '—';
    var feat = state.campaigns.find(function (c) { return c.featured; });
    $('#metric-campaign').textContent = feat ? '%' + pct(feat) : '—';
    $('#metric-campaign-label').textContent = feat ? feat.title : 'Öne çıkan kampanya yok';
  }

  /* ================================================================== */
  /* Sekmeler & olaylar                                                  */
  /* ================================================================== */
  function showTab(target) {
    $$('.panel-tab').forEach(function (t) {
      var active = t.getAttribute('data-panel-tab') === target;
      t.setAttribute('aria-selected', String(active));
      t.classList.toggle('bg-charcoal', active);
      t.classList.toggle('text-ivory', active);
      t.classList.toggle('bg-ivory', !active);
      t.classList.toggle('border', !active);
      t.classList.toggle('border-border-crisp', !active);
      t.classList.toggle('text-charcoal', !active);
    });
    $$('[data-tab-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-tab-panel') !== target; });
  }

  function bind() {
    $$('.panel-tab').forEach(function (t) { t.addEventListener('click', function () { showTab(t.getAttribute('data-panel-tab')); }); });

    // Talep filtreleri
    $$('.req-filter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        reqFilter = btn.getAttribute('data-req-filter');
        $$('.req-filter').forEach(function (o) {
          var on = o === btn;
          o.classList.toggle('bg-charcoal', on); o.classList.toggle('text-ivory', on);
          o.classList.toggle('bg-ivory', !on); o.classList.toggle('border', !on); o.classList.toggle('border-border-crisp', !on); o.classList.toggle('text-charcoal', !on);
        });
        renderRequests();
      });
    });

    // Hayvan filtreleri
    ['#animal-search', '#animal-status-filter', '#animal-shelter-filter'].forEach(function (s) {
      var el = $(s); if (el) el.addEventListener('input', renderAnimals);
    });
    var cf = $('#campaign-status-filter'); if (cf) cf.addEventListener('input', renderCampaigns);

    // Ekle butonları
    $$('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () {
        ({ animal: editAnimal, campaign: editCampaign, shelter: editShelter, role: editRole, shift: editShift, tail: editTail })[b.getAttribute('data-add')]();
      });
    });
    $('#edit-story-btn').addEventListener('click', editStory);
    $('#download-shelters-json').addEventListener('click', downloadSheltersJson);

    // Liste içi butonlar (tek dinleyici)
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var d = b.dataset;
      if (d.resolve) resolveRequest(d.resolve);
      else if (d.editAnimal) editAnimal(d.editAnimal);
      else if (d.aotm) {
        state.animals.forEach(function (a) { a.isAotm = a.id === d.aotm; });
        persist('animals', 'update', findById(state.animals, d.aotm));
        renderAnimals(); toast('Ayın hayvanı güncellendi.');
      }
      else if (d.editCampaign) editCampaign(d.editCampaign);
      else if (d.feature) { setFeatured(d.feature); persist('campaigns', 'update', findById(state.campaigns, d.feature)); renderCampaigns(); toast('Ana kampanya değiştirildi.'); }
      else if (d.qty) {
        var c = findById(state.campaigns, d.qty);
        c.collected = Math.min(c.target, Math.max(0, c.collected + Number(d.delta)));
        persist('campaigns', 'update', c); renderCampaigns();
      }
      else if (d.editShelter) editShelter(d.editShelter);
      else if (d.editRole) editRole(d.editRole);
      else if (d.editShift) editShift(d.editShift);
      else if (d.fill) {
        var s = findById(state.shifts, d.fill);
        s.filled = Math.min(s.quota, Math.max(0, s.filled + Number(d.delta)));
        persist('shifts', 'update', s); renderVolunteer();
      }
      else if (d.editTail) editTail(d.editTail);
    });

    // Düzenleme penceresi
    $('#editor-form').addEventListener('submit', function (e) { e.preventDefault(); if (editor.onSubmit) editor.onSubmit(); });
    $('#editor-close').addEventListener('click', closeEditor);
    $('#editor-cancel').addEventListener('click', closeEditor);
    $('#editor-modal').addEventListener('click', function (e) { if (e.target.id === 'editor-modal') closeEditor(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeEditor(); });

    // Site ayarları
    $('#settings-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.currentTarget;
      Object.keys(state.settings).forEach(function (k) {
        if (f.elements[k]) state.settings[k] = f.elements[k].type === 'number' ? Number(f.elements[k].value) : f.elements[k].value.trim();
      });
      persist('settings', 'update', state.settings);
      toast('Site ayarları kaydedildi.');
    });

    // Fotoğraf öneri listesi
    $('#ed-photo-list').innerHTML = PHOTOS.map(function (p) { return '<option value="' + p + '"></option>'; }).join('');
  }

  bind();
  renderShelters();
  renderRequests();
  renderAnimals();
  renderCampaigns();
  renderVolunteer();
  renderTails();
  renderSettings();
})();

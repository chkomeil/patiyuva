/*!
 * PatiYuva — İzmir barınakları: harita + en yakın barınak bulucu
 *
 * AYARLAR (sayfada bu dosyadan ÖNCE tanımlanabilir, yoksa varsayılanlar kullanılır):
 *   <script>
 *     window.PATIYUVA_CONFIG = {
 *       googleMapsApiKey: '',                          // boşsa anahtarsız OpenStreetMap haritası
 *       sheltersUrl: 'assets/data/barinaklar.json'     // admin panelinin yönettiği liste / API endpoint'i
 *     };
 *   </script>
 *
 * BARINAK VERİSİ — sheltersUrl şu biçimde JSON döndürmeli (dizi ya da { "shelters": [...] }):
 *   [{ "id": "bornova", "name": "Bornova Pati Evi", "district": "Bornova · Erzene",
 *      "lat": 38.4622, "lng": 27.2196, "address": "Erzene Mah., Bornova / İzmir" }, ...]
 *   Admin panelinden eklenen/silinen barınaklar sayfa yenilenince haritaya ve bulucuya yansır.
 *   Liste alınamazsa (ör. dosya file:// ile açıldığında) aşağıdaki DEFAULT_SHELTERS kullanılır.
 *
 * 1) Harita (ana sayfa)
 *    <div data-shelter-map></div>        → tüm barınaklar baştan işaretli gösterilir
 *    [data-shelter-list]                 → (isteğe bağlı) barınak listesi buraya üretilir
 *    Anahtar varsa Google Maps JavaScript API, yoksa Leaflet + OpenStreetMap kullanılır.
 *    Liste haritayla aynı [data-shelter-scope] kapsayıcısında olmalıdır.
 *
 * 2) Barınak bulucu (dostlarımız) — harita yok
 *    <form data-shelter-finder>          → mahalle/sokak/adres alanı (input[name="q"])
 *    [data-shelter-locate]               → "Konumumu kullan" butonu
 *    [data-shelter-status]               → durum/sonuç metni
 *    data-shelter-results="#id"          → (isteğe bağlı) sonuçlara giden bağlantı
 *    Bunlar aynı [data-shelter-scope] kapsayıcısında olmalıdır.
 *    Adres → koordinat (hepsi anahtarsız): önce Photon (photon.komoot.io), olmazsa
 *    OpenStreetMap Nominatim; ikisi de olmazsa aşağıdaki yerel ilçe/mahalle listesi.
 *
 * Seçim yapıldığında document üzerinde olay yayılır:
 *   document.addEventListener('patiyuva:shelter-select', function (e) {
 *     e.detail.shelter     → { id, name, district, lat, lng, address }
 *     e.detail.userLatLng  → { lat, lng } | null
 *     e.detail.distanceKm  → number | null
 *     e.detail.query       → kullanıcının yazdığı adres | null
 *     e.detail.source      → 'address' | 'geolocation' | 'marker' | 'list'
 *   });
 */
(function () {
  'use strict';

  var CONFIG = Object.assign({
    googleMapsApiKey: '',
    sheltersUrl: 'assets/data/barinaklar.json'
  }, window.PATIYUVA_CONFIG || {});

  /* Liste sunucudan alınamazsa kullanılan yedek veri */
  var DEFAULT_SHELTERS = [
    { id: 'bornova',   name: 'Bornova Pati Evi',          district: 'Bornova · Erzene',      lat: 38.4622, lng: 27.2196, address: 'Erzene Mah., Bornova / İzmir' },
    { id: 'karsiyaka', name: 'Karşıyaka Sahil Barınağı',  district: 'Karşıyaka · Bostanlı',  lat: 38.4565, lng: 27.0985, address: 'Bostanlı Mah., Karşıyaka / İzmir' },
    { id: 'konak',     name: 'Konak Can Dostlar Yuvası',  district: 'Konak · Göztepe',       lat: 38.3985, lng: 27.0820, address: 'Göztepe Mah., Konak / İzmir' },
    { id: 'buca',      name: 'Buca Kozağaç Barınağı',     district: 'Buca · Kozağaç',        lat: 38.3755, lng: 27.1830, address: 'Kozağaç Mah., Buca / İzmir' },
    { id: 'cigli',     name: 'Çiğli Ataşehir Pati Köyü',  district: 'Çiğli · Ataşehir',      lat: 38.4990, lng: 27.0580, address: 'Ataşehir Mah., Çiğli / İzmir' }
  ];

  var SHELTERS = [];

  // Gelen veriyi doğrula: adı ve geçerli koordinatı olmayan kayıtlar atlanır
  function normalizeShelters(raw) {
    var arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.shelters) ? raw.shelters : null);
    if (!arr) throw new Error('Geçersiz barınak verisi');
    return arr.map(function (s, i) {
      var lat = parseFloat(s.lat), lng = parseFloat(s.lng);
      if (!s || !s.name || !isFinite(lat) || !isFinite(lng)) return null;
      return {
        id: String(s.id != null ? s.id : 'barinak-' + i),
        name: String(s.name),
        district: s.district ? String(s.district) : '',
        address: s.address ? String(s.address) : '',
        lat: lat,
        lng: lng
      };
    }).filter(Boolean);
  }

  var sheltersReady = fetch(CONFIG.sheltersUrl, { headers: { 'Accept': 'application/json' }, cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(normalizeShelters)
    .catch(function () { return DEFAULT_SHELTERS.slice(); })
    .then(function (list) {
      SHELTERS = list;
      window.PATIYUVA_SHELTERS = list;
      return list;
    });

  var IZMIR_CENTER = [38.4300, 27.1500];
  // Nominatim aramasını İzmir çevresiyle sınırlar: sol, üst, sağ, alt
  var IZMIR_VIEWBOX = '26.70,38.75,27.55,38.15';

  /* Ağ yoksa/servis yanıt vermezse kullanılan yerel ilçe & mahalle listesi (yaklaşık merkezler) */
  var LOCAL_PLACES = [
    ['Alsancak', 38.4370, 27.1430], ['Konak', 38.4189, 27.1287], ['Göztepe', 38.3985, 27.0820],
    ['Güzelyalı', 38.3940, 27.0690], ['Hatay', 38.4010, 27.1070], ['Üçyol', 38.4060, 27.1180],
    ['Kemeraltı', 38.4190, 27.1330], ['Basmane', 38.4230, 27.1450], ['Karabağlar', 38.3740, 27.1170],
    ['Üçkuyular', 38.3960, 27.0580], ['Balçova', 38.3890, 27.0500], ['Narlıdere', 38.3930, 26.9980],
    ['Güzelbahçe', 38.3700, 26.8900], ['Urla', 38.3220, 26.7650], ['Seferihisar', 38.1970, 26.8380],
    ['Karşıyaka', 38.4600, 27.1100], ['Bostanlı', 38.4565, 27.0985], ['Mavişehir', 38.4720, 27.0750],
    ['Bayraklı', 38.4620, 27.1650], ['Manavkuyu', 38.4560, 27.1720], ['Bornova', 38.4697, 27.2211],
    ['Erzene', 38.4622, 27.2196], ['Evka 3', 38.4790, 27.2280], ['Buca', 38.3880, 27.1750],
    ['Kozağaç', 38.3755, 27.1830], ['Şirinyer', 38.3880, 27.1520], ['Gaziemir', 38.3240, 27.1310],
    ['Çiğli', 38.4960, 27.0700], ['Ataşehir', 38.4990, 27.0580], ['Menemen', 38.6070, 27.0700],
    ['Kemalpaşa', 38.4270, 27.4170], ['Torbalı', 38.1560, 27.3610], ['Menderes', 38.2530, 27.1340],
    ['Çeşme', 38.3230, 26.3060]
  ];

  function normTr(str) {
    return String(str).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
      .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/\s+/g, ' ').trim();
  }

  // Sorguda ilk geçen yer adı kazanır; genelde önce mahalle yazılır (ör. "Bostanlı, Karşıyaka" → Bostanlı)
  function localLookup(q) {
    var nq = normTr(q), best = null, bestIdx = Infinity;
    LOCAL_PLACES.forEach(function (p) {
      var i = nq.indexOf(normTr(p[0]));
      if (i !== -1 && (i < bestIdx || (i === bestIdx && p[0].length > best[0].length))) { best = p; bestIdx = i; }
    });
    return best ? { lat: best[1], lng: best[2], label: best[0] + ', İzmir' } : null;
  }

  function fetchJson(url, ms) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 8000) : null;
    return fetch(url, { headers: { 'Accept': 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (t) clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function viaPhoton(q) {
    var url = 'https://photon.komoot.io/api/?limit=1&lat=38.43&lon=27.15&bbox=26.70,38.15,27.55,38.75&q=' +
      encodeURIComponent(q + ', İzmir');
    return fetchJson(url).then(function (data) {
      var f = data && data.features && data.features[0];
      if (!f) return null;
      var pr = f.properties || {};
      var label = [pr.name || pr.street, pr.district || pr.county || pr.city].filter(Boolean).join(', ');
      return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], label: label || q };
    });
  }

  function viaNominatim(q) {
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr' +
      '&accept-language=tr&viewbox=' + IZMIR_VIEWBOX + '&bounded=1&q=' + encodeURIComponent(q);
    return fetchJson(url).then(function (results) {
      var r0 = results && results[0];
      if (!r0) return null;
      return { lat: parseFloat(r0.lat), lng: parseFloat(r0.lon), label: (r0.display_name || q).split(',').slice(0, 2).join(',') };
    });
  }

  // Photon → Nominatim → yerel liste. Sonuç İzmir dışındaysa kabul edilmez.
  function geocode(q) {
    function inIzmir(r) { return r && r.lat > 38.0 && r.lat < 38.9 && r.lng > 26.2 && r.lng < 27.7 ? r : null; }
    return viaPhoton(q).then(inIzmir).catch(function () { return null; })
      .then(function (r) { return r || viaNominatim(q).then(inIzmir).catch(function () { return null; }); })
      .then(function (r) { return r || localLookup(q); });
  }

  function haversineKm(a, b) {
    var R = 6371, toRad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toRad, dLng = (b.lng - a.lng) * toRad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function nearestShelter(point) {
    var best = null, bestD = Infinity;
    SHELTERS.forEach(function (s) {
      var d = haversineKm(point, s);
      if (d < bestD) { bestD = d; best = s; }
    });
    return best ? { shelter: best, distanceKm: bestD } : null;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function emit(detail) {
    document.dispatchEvent(new CustomEvent('patiyuva:shelter-select', { detail: detail }));
  }

  /* ================================================================== */
  /* 1) Harita — Google Maps JS API (anahtar varsa) / Leaflet + OSM       */
  /* ================================================================== */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = src; sc.async = true;
      sc.onload = resolve; sc.onerror = reject;
      document.head.appendChild(sc);
    });
  }

  function loadCss(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    document.head.appendChild(l);
  }

  function popupHtml(s) {
    return '<div class="shelter-popup"><strong>' + escapeHtml(s.name) + '</strong>' +
      (s.address ? '<span>' + escapeHtml(s.address) + '</span>' : '') + '</div>';
  }

  // Liste düğmelerini üretir; seçili olanı işaretleyen fonksiyonu döndürür
  function renderList(listEl, list, onPick) {
    if (!listEl) return function () {};
    listEl.innerHTML = '';
    if (!list.length) {
      listEl.innerHTML = '<li class="shelter-status"><span class="material-symbols-outlined" aria-hidden="true">info</span><span>Şu an listelenecek barınak yok.</span></li>';
    }
    list.forEach(function (s) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shelter-list-item';
      btn.setAttribute('data-shelter-id', s.id);
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">pets</span>' +
        '<span class="shelter-list-item__text"><strong>' + escapeHtml(s.name) + '</strong>' +
        (s.district ? '<small>' + escapeHtml(s.district) + '</small>' : '') + '</span>';
      btn.addEventListener('click', function () { onPick(s); });
      li.appendChild(btn);
      listEl.appendChild(li);
    });
    return function (id) {
      listEl.querySelectorAll('[data-shelter-id]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-shelter-id') === id));
      });
    };
  }

  /* --- 1a) Google Maps JavaScript API ------------------------------- */
  var gmapsPromise = null;
  function loadGoogleMaps(key) {
    if (gmapsPromise) return gmapsPromise;
    gmapsPromise = new Promise(function (resolve, reject) {
      window.__patiyuvaGmapsReady = function () { resolve(window.google.maps); };
      loadScript('https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) +
        '&language=tr&region=TR&loading=async&callback=__patiyuvaGmapsReady').catch(reject);
    });
    return gmapsPromise;
  }

  function gPinIcon(gm, active) {
    var fill = active ? '#FF7A1A' : '#145927';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46">' +
      '<path d="M18 1C8.6 1 1 8.6 1 18c0 12.4 17 27 17 27s17-14.6 17-27C35 8.6 27.4 1 18 1z" fill="' + fill + '" stroke="#fff" stroke-width="2.5"/>' +
      '<g fill="#fff"><circle cx="13" cy="13" r="2.6"/><circle cx="23" cy="13" r="2.6"/><circle cx="9.5" cy="19" r="2.4"/><circle cx="26.5" cy="19" r="2.4"/>' +
      '<path d="M18 17.5c-3.6 0-6.5 4.6-6.5 6.8 0 1.8 1.6 2.4 3.2 2.1 1.2-.2 2.2-.6 3.3-.6s2.1.4 3.3.6c1.6.3 3.2-.3 3.2-2.1 0-2.2-2.9-6.8-6.5-6.8z"/></g></svg>';
    return {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
      scaledSize: new gm.Size(active ? 42 : 36, active ? 54 : 46),
      anchor: new gm.Point(active ? 21 : 18, active ? 54 : 46)
    };
  }

  function renderGoogle(el, listEl, list, onAuthFail) {
    return loadGoogleMaps(CONFIG.googleMapsApiKey).then(function (gm) {
      var map = new gm.Map(el, {
        center: { lat: IZMIR_CENTER[0], lng: IZMIR_CENTER[1] },
        zoom: 11,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        gestureHandling: 'cooperative'
      });
      var info = new gm.InfoWindow();
      var markers = {};
      var setActive;

      function select(s, source) {
        Object.keys(markers).forEach(function (k) {
          markers[k].setIcon(gPinIcon(gm, k === s.id));
          markers[k].setZIndex(k === s.id ? 10 : 1);
        });
        setActive(s.id);
        info.setContent(popupHtml(s));
        info.open({ map: map, anchor: markers[s.id] });
        emit({ shelter: s, userLatLng: null, distanceKm: null, query: null, source: source });
      }

      setActive = renderList(listEl, list, function (s) {
        map.panTo({ lat: s.lat, lng: s.lng });
        map.setZoom(14);
        select(s, 'list');
      });

      var bounds = new gm.LatLngBounds();
      list.forEach(function (s) {
        var m = new gm.Marker({ position: { lat: s.lat, lng: s.lng }, map: map, title: s.name, icon: gPinIcon(gm, false) });
        m.addListener('click', function () { select(s, 'marker'); });
        markers[s.id] = m;
        bounds.extend(m.getPosition());
      });
      if (list.length > 1) map.fitBounds(bounds, 40);
      else if (list.length === 1) { map.setCenter(bounds.getCenter()); map.setZoom(14); }
    });
  }

  /* --- 1b) Leaflet + OpenStreetMap (anahtarsız yedek) ---------------- */
  function renderLeaflet(el, listEl, list) {
    loadCss('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
    var ready = window.L ? Promise.resolve() : loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
    return ready.then(function () {
      var L = window.L;
      el.innerHTML = '';
      var map = L.map(el, { scrollWheelZoom: false }).setView(IZMIR_CENTER, 11);
      var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
      }).addTo(map);
      var failed = 0, switched = false;
      osm.on('tileerror', function () {
        if (switched || ++failed < 3) return;
        switched = true;
        map.removeLayer(osm);
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19, attribution: 'Karolar &copy; Esri'
        }).addTo(map);
      });
      map.on('focus click', function () { map.scrollWheelZoom.enable(); });
      map.on('blur mouseout', function () { map.scrollWheelZoom.disable(); });

      function pinIcon(active) {
        return L.divIcon({
          className: 'shelter-pin' + (active ? ' is-active' : ''),
          html: '<span class="shelter-pin__body"><span class="material-symbols-outlined" aria-hidden="true">pets</span></span>',
          iconSize: [38, 40], iconAnchor: [19, 39], popupAnchor: [0, -36]
        });
      }

      var markers = {};
      var setActive;
      function select(s, source) {
        Object.keys(markers).forEach(function (k) {
          markers[k].setIcon(pinIcon(k === s.id));
          markers[k].setZIndexOffset(k === s.id ? 1000 : 0);
        });
        setActive(s.id);
        markers[s.id].openPopup();
        emit({ shelter: s, userLatLng: null, distanceKm: null, query: null, source: source });
      }

      setActive = renderList(listEl, list, function (s) {
        map.flyTo([s.lat, s.lng], 14, { duration: 0.6 });
        select(s, 'list');
      });

      list.forEach(function (s) {
        var m = L.marker([s.lat, s.lng], { icon: pinIcon(false), title: s.name, riseOnHover: true })
          .addTo(map).bindPopup(popupHtml(s));
        m.on('click', function () { select(s, 'marker'); });
        markers[s.id] = m;
      });
      if (list.length) map.fitBounds(L.latLngBounds(list.map(function (s) { return [s.lat, s.lng]; })).pad(0.15), { maxZoom: 14 });

      if ('ResizeObserver' in window) new ResizeObserver(function () { map.invalidateSize(); }).observe(el);
    });
  }

  function initMap(el) {
    var scope = el.closest('[data-shelter-scope]') || document;
    var listEl = scope.querySelector('[data-shelter-list]');

    sheltersReady.then(function (list) {
      if (CONFIG.googleMapsApiKey) {
        // Anahtar geçersiz/kısıtlıysa Google bu fonksiyonu çağırır → OSM'e geç
        window.gm_authFailure = function () { renderLeaflet(el, listEl, list); };
        return renderGoogle(el, listEl, list).catch(function () { return renderLeaflet(el, listEl, list); });
      }
      return renderLeaflet(el, listEl, list);
    }).catch(function () {
      el.innerHTML = '<p class="shelter-status" style="padding:16px">Harita şu an yüklenemedi.</p>';
    });
  }

  /* ================================================================== */
  /* 2) Barınak bulucu (adres / konum)                                   */
  /* ================================================================== */
  function initFinder(form) {
    var scope = form.closest('[data-shelter-scope]') || document;
    var input = form.querySelector('input[name="q"]');
    var submitBtn = form.querySelector('[type="submit"]');
    var locateBtn = scope.querySelector('[data-shelter-locate]');
    var statusEl = scope.querySelector('[data-shelter-status]');
    var resultsHref = scope.getAttribute && scope.getAttribute('data-shelter-results');

    function setStatus(icon, html) {
      if (statusEl) statusEl.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">' + icon + '</span><span>' + html + '</span>';
    }

    function setBusy(busy) {
      if (submitBtn) submitBtn.disabled = busy;
      if (locateBtn) locateBtn.disabled = busy;
    }

    function choose(point, source, label, query) {
      sheltersReady.then(function () { chooseNow(point, source, label, query); });
    }

    function chooseNow(point, source, label, query) {
      var near = nearestShelter(point);
      if (!near) { setStatus('info', 'Şu an aktif barınak bulunmuyor.'); return; }
      var km = near.distanceKm.toFixed(1).replace('.', ',');
      setStatus('check_circle',
        (label ? '<em>' + escapeHtml(label) + '</em> için ' : '') +
        'en yakın barınak: <strong>' + near.shelter.name + '</strong> · yaklaşık <strong>' + km + ' km</strong>' +
        (resultsHref ? ' · <a class="shelter-status__link" href="' + resultsHref + '">Dostları gör ↓</a>' : ''));
      emit({ shelter: near.shelter, userLatLng: point, distanceKm: near.distanceKm, query: query || null, source: source });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input ? input.value.trim() : '';
      if (q.length < 3) {
        setStatus('info', 'Lütfen mahalle, sokak ya da adres yaz (en az 3 karakter).');
        if (input) input.focus();
        return;
      }
      setBusy(true);
      setStatus('travel_explore', 'Adres aranıyor…');

      geocode(q).then(function (hit) {
        setBusy(false);
        if (!hit) {
          setStatus('search_off', '“' + escapeHtml(q) + '” İzmir içinde bulunamadı. Mahalle adını ilçeyle birlikte yazmayı dene (ör. “Bostanlı, Karşıyaka”) ya da “Konumumu Kullan”a bas.');
          return;
        }
        choose({ lat: hit.lat, lng: hit.lng }, 'address', hit.label, q);
      });
    });

    if (locateBtn) {
      if (!('geolocation' in navigator)) {
        locateBtn.disabled = true;
      } else {
        locateBtn.addEventListener('click', function () {
          setBusy(true);
          setStatus('my_location', 'Konumun alınıyor…');
          navigator.geolocation.getCurrentPosition(function (pos) {
            setBusy(false);
            choose({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 'geolocation', 'Konumun');
          }, function () {
            setBusy(false);
            setStatus('info', 'Konumuna erişilemedi. Mahalle veya sokak adını yazarak arayabilirsin.');
          }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
        });
      }
    }
  }

  document.querySelectorAll('[data-shelter-map]').forEach(initMap);
  document.querySelectorAll('[data-shelter-finder]').forEach(initFinder);
})();

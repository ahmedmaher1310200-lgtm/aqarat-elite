/* ============================================================
   Al-Taqwa — خريطة الوحدات (Leaflet + OpenStreetMap)
   - الأحداثيات مش موجودة في بيانات الوحدات، فكل وحدة بتتحط في
     مركز منطقتها التقريبي + إزاحة صغيرة ثابتة حسب الكود.
   - لو التايلز أو Leaflet مش راضيين يتحمّلوا: بنرجع لقائمة عادية
     مع ملاحظة واضحة، مفيش شاشة فاضية.
   ============================================================ */
(function () {
  'use strict';

  var LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  var LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  var TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  function t(k, ar, vars) {
    var i = window.I18N;
    return (i && i.t) ? i.t(k, ar, vars) : ar;
  }
  function money(n) { return window.AQ ? AQ.money(n) : String(Math.round(n)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function hash(s) {
    var h = 2166136261;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h;
  }
  function norm(s) {
    return String(s || '').replace(/[\u0640\u064B-\u065F]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  var GOV_CENTERS = {
    'القاهرة': [30.044, 31.236],
    'الجيزة': [30.013, 31.208],
    'الإسكندرية': [31.200, 29.918],
    'الشرقية': [30.587, 31.502],
    'الدقهلية': [31.040, 31.380],
    'الفيوم': [29.308, 30.842],
    'أسيوط': [27.181, 31.184]
  };

  function areaCenter(l) {
    var list = (window.AQ_CONTENT && window.AQ_CONTENT.areas) || [];
    var key = norm(l.area);
    for (var i = 0; i < list.length; i++) {
      if (norm(list[i].name.ar) === key || norm(list[i].name.en) === key) return list[i].coords;
    }
    var g = null;
    for (var name in GOV_CENTERS) if (norm(name) === norm(l.governorate)) g = GOV_CENTERS[name];
    return g || [30.044, 31.236];
  }

  /* إزاحة ثابتة حسب الكود: نفس الوحدة في نفس المكان كل مرة */
  function pointFor(l) {
    var c = areaCenter(l);
    var h = hash(l.code || l.title);
    var dx = (((h % 1000) / 1000) - 0.5) * 0.14;
    var dy = (((Math.floor(h / 1000) % 1000) / 1000) - 0.5) * 0.1;
    return [c[0] + dy, c[1] + dx];
  }

  var loading = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = LEAFLET_CSS;
      document.head.appendChild(css);
      var s = document.createElement('script');
      s.src = LEAFLET_JS;
      s.async = true;
      s.onload = function () { resolve(window.L); };
      s.onerror = function () { reject(new Error('leaflet')); };
      document.head.appendChild(s);
      setTimeout(function () { if (!window.L) reject(new Error('leaflet-timeout')); }, 9000);
    });
    return loading;
  }

  function fail(panel, note, units) {
    var map = panel.querySelector('[data-map-canvas]');
    if (map) map.hidden = true;
    var box = panel.querySelector('[data-map-fallback]');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '<p class="map-note">' + esc(note) + '</p>' + units.map(function (l) {
      return '<a class="map-fallback-row" href="' + esc(window.RE ? RE.listingUrl(l) : ('listing.html?code=' + encodeURIComponent(l.code))) + '">' +
        '<b>' + esc(l.title) + '</b>' +
        '<span>' + esc(l.area || l.governorate) + '</span>' +
        '<span class="num">' + esc(money(l.price)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</span>' +
        '</a>';
    }).join('');
  }

  function init(panel, allUnits) {
    if (!panel || panel.getAttribute('data-map-ready') === '1') return;
    panel.setAttribute('data-map-ready', '1');

    var areaSel = panel.querySelector('[data-map-area]');
    var priceSel = panel.querySelector('[data-map-price]');
    var canvas = panel.querySelector('[data-map-canvas]');
    var countEl = panel.querySelector('[data-map-count]');
    var map = null;

    var areas = [];
    allUnits.forEach(function (l) { if (l.area && areas.indexOf(l.area) === -1) areas.push(l.area); });
    if (areaSel) {
      areaSel.innerHTML = '<option value="">' + esc(t('map_all_areas', 'كل المناطق')) + '</option>' +
        areas.map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('');
    }
    if (priceSel) {
      var caps = [1000000, 2000000, 3000000, 5000000, 10000000];
      priceSel.innerHTML = '<option value="">' + esc(t('map_any_price', 'أي سعر')) + '</option>' +
        caps.map(function (c) {
          return '<option value="' + c + '">' + esc(t('map_under', 'لحد {v}', { v: money(c) })) + '</option>';
        }).join('');
    }

    function current() {
      var a = areaSel ? areaSel.value : '';
      var p = priceSel ? Number(priceSel.value) || 0 : 0;
      return allUnits.filter(function (l) {
        if (a && l.area !== a) return false;
        if (p && !(l.price > 0 && l.price <= p)) return false;
        return true;
      });
    }

    function draw() {
      var units = current();
      if (countEl) {
        countEl.textContent = units.length === 1
          ? t('map_count_one', 'وحدة واحدة على الخريطة')
          : t('map_count', '{n} وحدات على الخريطة', { n: units.length });
      }
      if (!map) return;
      map.eachLayer(function (layer) { if (layer._aqPin) map.removeLayer(layer); });
      if (!units.length) return;
      var bounds = [];
      units.forEach(function (l) {
        var p = pointFor(l);
        bounds.push(p);
        var icon = window.L.divIcon({
          className: 'aq-pin',
          html: '<span class="aq-pin__b">' + esc(window.RE ? RE.shortPrice(l) : money(l.price)) + '</span>',
          iconSize: [64, 30], iconAnchor: [32, 30], popupAnchor: [0, -28]
        });
        var m = window.L.marker(p, { icon: icon, title: l.title, keyboard: true, alt: l.title });
        m._aqPin = true;
        m.bindPopup(
          '<div class="aq-pop"><b>' + esc(l.title) + '</b>' +
          '<span>' + esc(l.area || l.governorate) + '</span>' +
          '<span class="num">' + esc(money(l.price)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</span>' +
          '<a href="' + esc(window.RE ? RE.listingUrl(l) : ('listing.html?code=' + encodeURIComponent(l.code))) + '">' + esc(t('btn_details', 'التفاصيل')) + '</a>' +
          '<small>' + esc(t('map_approx', 'الموقع تقريبي — مركز المنطقة، مش موقع الوحدة بالظبط.')) + '</small></div>'
        );
        m.addTo(map);
      });
      if (bounds.length) {
        try { map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 }); } catch (e) {}
      }
    }

    loadLeaflet().then(function (L) {
      if (!canvas) return;
      canvas.hidden = false;
      map = L.map(canvas, { scrollWheelZoom: false, attributionControl: true }).setView([30.044, 31.236], 10);
      var tiles = L.tileLayer(TILES, {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      });
      var tileErrors = 0;
      tiles.on('tileerror', function () {
        tileErrors++;
        if (tileErrors >= 4) {
          try { map.remove(); } catch (e) {}
          map = null;
          fail(panel, t('map_tiles_fail', 'الخريطة مش راضية تتحمّل دلوقتي (التايلز مش متاحة). دي نفس الوحدات في قائمة عادية.'), current());
        }
      });
      tiles.addTo(map);
      draw();
    }).catch(function () {
      fail(panel, t('map_load_fail', 'الخريطة مش متاحة دلوقتي (مكتبة الخريطة مش راضية تتحمّل). دي نفس الوحدات في قائمة عادية.'), current());
    });

    if (areaSel) areaSel.addEventListener('change', draw);
    if (priceSel) priceSel.addEventListener('change', draw);

    document.addEventListener('aq:lang', function () { if (map) draw(); });
    panel._aqDraw = draw;
  }

  window.AQMap = { init: init, pointFor: pointFor };
})();

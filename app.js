/* ============================================================
   منطق الموقع: قراءة الوحدات من جوجل شيت، العرض، الفلاتر، وإرسال الطلبات
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- الإعدادات ---------------- */
  var CFG = Object.assign({
    BRAND: 'Al-Taqwa Real Estate',
    WHATSAPP: '',
    PHONE_DISPLAY: '',
    EMAIL: '',
    WEBHOOK_URL: '',
    SHEET_ID: '',
    SHEET_NAME: 'الوحدات',
    API_URL: '',
    CACHE_MS: 180000,
    HOME_LIMIT: 6
  }, window.SITE_CONFIG || {});

  var I18N = window.I18N || { lang: 'ar', t: function (k, d) { return d == null ? '' : d; }, onChange: function () {} };
  function T(key, fallback, vars) { return I18N.t(key, fallback, vars); }

  var CACHE_KEY = 're_listings_cache_v1';
  var STATE = { listings: [], source: 'sample', error: '' };

  /* ---------------- أدوات مساعدة ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
  function toLatinDigits(s) {
    return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return AR_DIGITS[d]; });
  }
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(toLatinDigits(v).replace(/[^\d.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function fmt(n) { return new Intl.NumberFormat('en-US').format(Math.round(num(n))); }
  /* تطبيع النص العربي للمقارنة والبحث */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N} ]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function priceLabel(l) {
    var base = fmt(l.price) + T('currency', ' ج.م');
    if (l.purpose === 'إيجار') {
      if (l.period === 'سنوي') return base + T('per_year', ' / سنويًا');
      if (l.period === 'يومي') return base + T('per_day', ' / يوميًا');
      return base + T('per_month', ' / شهريًا');
    }
    return base;
  }
  function purposeText(p) { return p === 'إيجار' ? T('purpose_rent', 'إيجار') : T('purpose_sale', 'بيع'); }
  function statusText(v) {
    var s = String(v == null ? '' : v).trim();
    if (s === 'متاح') return T('status_available', 'متاح');
    if (s === 'محجوز') return T('status_reserved', 'محجوز');
    if (s === 'مباع' || s === 'تم البيع') return T('status_sold', 'مباع');
    return s;
  }
  function shortPrice(l) {
    var p = num(l.price);
    if (p >= 1000000) {
      var m = p / 1000000;
      return (Math.round(m * 100) / 100) + T('million', ' مليون');
    }
    return fmt(p);
  }
  function listingUrl(l) { return 'listing.html?code=' + encodeURIComponent(l.code); }
  function waLink(text) {
    var p = String(CFG.WHATSAPP || '').replace(/\D/g, '');
    return 'https://wa.me/' + p + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function telLink() { return 'tel:+' + String(CFG.WHATSAPP || '').replace(/\D/g, ''); }

  /* ---------------- أيقونات SVG ---------------- */
  var ICON = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 18v-6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6"/><path d="M2 18h20M6 10V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/></svg>',
    bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Z"/><path d="M6 12V6a2 2 0 0 1 3.5-1.3"/><path d="M6 20l-1 2M18 20l1 2"/></svg>',
    area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V3h5M21 16v5h-5M16 3h5v5M8 21H3v-5"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m20 6-11 11-5-5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.1 14.2c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1a11 11 0 0 1-4.3-2.7 9 9 0 0 1-1.9-3.2c-.2-.6 0-1.3.3-1.7l.6-.6c.2-.2.5-.2.7.1l.9 1.6c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1.6 1.9 2.4 2.3.3.1.4.1.6-.1l.5-.6c.2-.2.4-.2.6-.1l1.6.8c.3.1.3.4.2.6Z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>'
  };

  /* ---------------- صور بديلة مرسومة (بدون أي صور مدفوعة) ---------------- */
  var THEMES = [
    { c1: '#e3f1ec', c2: '#a9cfc1', c3: '#3f7f6d' },
    { c1: '#f7edda', c2: '#e4c99b', c3: '#a5763a' },
    { c1: '#e4eef7', c2: '#b7cfe2', c3: '#4a6d8a' },
    { c1: '#f8e8e4', c2: '#e3c0b7', c3: '#8f5a4a' },
    { c1: '#eef1e3', c2: '#ced7b5', c3: '#6b7a4a' }
  ];
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function phSvg(l) {
    var seed = hash(l.code + l.type);
    var r = rng(seed);
    var t = THEMES[seed % THEMES.length];
    var id = 'g' + (seed % 99999);
    var s = '<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(T('img_alt', 'صورة توضيحية للوحدة')) + '">';
    s += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0.3" y2="1">';
    s += '<stop offset="0" stop-color="' + t.c1 + '"/><stop offset="1" stop-color="' + t.c2 + '"/></linearGradient></defs>';
    s += '<rect width="400" height="250" fill="url(#' + id + ')"/>';
    s += '<circle cx="' + Math.round(300 + r() * 60) + '" cy="52" r="30" fill="#ffffff" opacity="0.4"/>';
    /* أفق بعيد */
    var x = -20;
    while (x < 420) {
      var w = 26 + Math.round(r() * 34);
      var h = 30 + Math.round(r() * 70);
      s += '<rect x="' + x + '" y="' + (250 - 60 - h) + '" width="' + w + '" height="' + (h + 60) + '" fill="' + t.c3 + '" opacity="0.16"/>';
      x += w + 6 + Math.round(r() * 8);
    }
    /* الأرض */
    s += '<rect x="0" y="196" width="400" height="54" fill="' + t.c3 + '" opacity="0.28"/>';
    var type = l.type || '';
    if (type.indexOf('فيلا') > -1) {
      s += '<polygon points="120,150 200,96 280,150" fill="' + t.c3 + '" opacity="0.9"/>';
      s += '<rect x="132" y="150" width="136" height="52" fill="' + t.c3 + '" opacity="0.78"/>';
      s += '<rect x="186" y="170" width="28" height="32" fill="#ffffff" opacity="0.55"/>';
      s += '<rect x="146" y="160" width="24" height="20" fill="#ffffff" opacity="0.4"/>';
      s += '<rect x="230" y="160" width="24" height="20" fill="#ffffff" opacity="0.4"/>';
      s += '<circle cx="100" cy="176" r="20" fill="' + t.c3 + '" opacity="0.45"/><rect x="97" y="176" width="6" height="22" fill="' + t.c3 + '" opacity="0.6"/>';
      s += '<circle cx="306" cy="182" r="15" fill="' + t.c3 + '" opacity="0.4"/><rect x="303" y="182" width="5" height="16" fill="' + t.c3 + '" opacity="0.6"/>';
    } else if (type.indexOf('محل') > -1) {
      s += '<rect x="88" y="104" width="224" height="98" fill="' + t.c3 + '" opacity="0.82"/>';
      s += '<rect x="88" y="104" width="224" height="18" fill="#ffffff" opacity="0.55"/>';
      s += '<rect x="104" y="140" width="192" height="62" fill="#ffffff" opacity="0.45"/>';
      for (var i = 0; i < 4; i++) {
        s += '<rect x="' + (104 + i * 48) + '" y="140" width="4" height="62" fill="' + t.c3 + '" opacity="0.5"/>';
      }
      /* مظلة */
      for (var k = 0; k < 8; k++) {
        s += '<rect x="' + (88 + k * 28) + '" y="124" width="28" height="14" fill="' + (k % 2 ? '#ffffff' : t.c3) + '" opacity="' + (k % 2 ? 0.75 : 0.9) + '"/>';
      }
    } else if (type.indexOf('مكتب') > -1) {
      s += '<rect x="110" y="52" width="180" height="150" fill="' + t.c3 + '" opacity="0.85"/>';
      for (var f = 0; f < 5; f++) {
        for (var c2 = 0; c2 < 4; c2++) {
          s += '<rect x="' + (124 + c2 * 40) + '" y="' + (68 + f * 26) + '" width="28" height="16" fill="#ffffff" opacity="' + (0.3 + ((f + c2) % 3) * 0.12) + '"/>';
        }
      }
    } else if (type.indexOf('أرض') > -1) {
      s += '<polygon points="60,196 200,150 340,196" fill="' + t.c3 + '" opacity="0.35"/>';
      s += '<polygon points="60,196 200,150 340,196" fill="none" stroke="' + t.c3 + '" stroke-width="3" opacity="0.8"/>';
      for (var p = 0; p < 7; p++) {
        s += '<rect x="' + (70 + p * 40) + '" y="182" width="4" height="20" fill="' + t.c3 + '" opacity="0.65"/>';
      }
      s += '<circle cx="270" cy="150" r="14" fill="' + t.c3 + '" opacity="0.5"/><rect x="267" y="150" width="5" height="26" fill="' + t.c3 + '" opacity="0.65"/>';
    } else {
      /* شقة / برج سكني */
      s += '<rect x="128" y="66" width="144" height="136" fill="' + t.c3 + '" opacity="0.85"/>';
      s += '<rect x="112" y="52" width="176" height="16" fill="' + t.c3 + '" opacity="0.95"/>';
      for (var fl = 0; fl < 5; fl++) {
        for (var cl = 0; cl < 3; cl++) {
          s += '<rect x="' + (144 + cl * 42) + '" y="' + (86 + fl * 22) + '" width="26" height="14" fill="#ffffff" opacity="' + (0.28 + ((fl * 3 + cl) % 4) * 0.12) + '"/>';
        }
      }
      s += '<rect x="186" y="176" width="28" height="26" fill="#ffffff" opacity="0.5"/>';
    }
    s += '</svg>';
    return s;
  }
  function placeholderFor(l) {
    var th = THEMES[hash(l.code) % THEMES.length];
    return '<div class="ph" style="--c1:' + th.c1 + ';--c2:' + th.c2 + '">' + phSvg(l) +
      '<span class="ph__tag">' + esc(T('img_tag', 'صورة توضيحية')) + '</span></div>';
  }
  function mediaMarkup(l, withTag) {
    if (l.image) {
      return '<img src="' + esc(l.image) + '" alt="' + esc(l.title) + '" loading="lazy" data-img-code="' + esc(l.code) + '" style="width:100%;height:100%;object-fit:cover">';
    }
    return '<div class="ph" style="--c1:' + THEMES[hash(l.code) % THEMES.length].c1 + ';--c2:' + THEMES[hash(l.code) % THEMES.length].c2 + '">' +
      phSvg(l) + (withTag === false ? '' : '<span class="ph__tag">' + esc(T('img_tag', 'صورة توضيحية')) + '</span>') + '</div>';
  }

  /* ---------------- قراءة البيانات ---------------- */
  var HEADER_ALIASES = {
    code: ['الكود', 'كود', 'code', 'id', 'رقم الوحدة', 'كود الوحدة'],
    title: ['العنوان', 'عنوان', 'title', 'name', 'الاسم'],
    type: ['النوع', 'نوع', 'type'],
    purpose: ['الغرض', 'غرض', 'purpose'],
    governorate: ['المحافظة', 'محافظة', 'governorate', 'gov'],
    area: ['المنطقة', 'منطقة', 'area', 'الحي', 'المنطقه'],
    price: ['السعر', 'سعر', 'price'],
    period: ['دورية السعر', 'الدورية', 'period', 'طريقة الدفع', 'دوريه السعر'],
    size: ['المساحة', 'مساحة', 'size', 'm2', 'المساحه'],
    rooms: ['الغرف', 'عدد الغرف', 'rooms'],
    baths: ['الحمامات', 'عدد الحمامات', 'baths'],
    floor: ['الدور', 'الطابق', 'floor'],
    description: ['الوصف', 'تفاصيل', 'description'],
    features: ['المميزات', 'مميزات', 'features'],
    image: ['الصورة', 'صورة', 'image', 'رابط الصورة', 'صوره'],
    status: ['الحالة', 'حالة', 'status', 'الحاله'],
    featured: ['مميز', 'مميزة', 'featured'],
    installment: ['القسط الشهري', 'قسط شهري', 'القسط', 'installment', 'monthly installment', 'monthly'],
    downpayment: ['المقدم', 'مقدم', 'الدفعة المقدمة', 'downpayment', 'down payment', 'down'],
    phone: ['الهاتف', 'تليفون', 'phone', 'رقم التواصل']
  };
  function headerKey(label) {
    var n = norm(label);
    for (var key in HEADER_ALIASES) {
      var list = HEADER_ALIASES[key];
      for (var i = 0; i < list.length; i++) {
        if (norm(list[i]) === n) return key;
      }
    }
    return null;
  }

  /* ---------- المصدر 1: شيت الوحدات مباشرة من جوجل (gviz) ---------- */
  function sheetUrl() {
    var base = 'https://docs.google.com/spreadsheets/d/' + CFG.SHEET_ID + '/gviz/tq?tqx=out:json&headers=1';
    if (CFG.SHEET_NAME) base += '&sheet=' + encodeURIComponent(CFG.SHEET_NAME);
    return base;
  }

  function parseGviz(text) {
    var start = text.indexOf('{');
    var end = text.lastIndexOf('}');
    if (start < 0 || end < 0) throw new Error('صيغة رد جوجل شيت غير متوقعة');
    var json = JSON.parse(text.slice(start, end + 1));
    if (json.status && json.status !== 'ok') throw new Error('جوجل شيت رجّع خطأ: ' + json.status);
    var table = json.table || {};
    var cols = table.cols || [];
    var rows = table.rows || [];
    var keys = cols.map(function (c) { return headerKey(c.label || ''); });
    var out = [];
    rows.forEach(function (row) {
      if (!row || !row.c) return;
      var obj = {};
      var filled = 0;
      row.c.forEach(function (cell, i) {
        var key = keys[i];
        if (!key) return;
        var v = cell ? (cell.v !== null && cell.v !== undefined ? cell.v : (cell.f || '')) : '';
        if (v !== '' && v !== null) filled++;
        obj[key] = v;
      });
      if (!filled) return;
      var l = normalizeListing(obj, out.length);
      if (l) out.push(l);
    });
    return out;
  }

  /* ---------- المصدر 2: سكربت جوجل (بديل احتياطي) ---------- */
  function listingsUrl(force) {
    var sep = CFG.API_URL.indexOf('?') > -1 ? '&' : '?';
    return CFG.API_URL + sep + 'action=listings' + (force ? '&t=' + Date.now() : '');
  }

  /* رد سكربت جوجل: { ok: true, listings: [ {...}, ... ] } */
  function parseApi(data) {
    var rows = (data && data.listings) || [];
    var out = [];
    rows.forEach(function (row, i) {
      var l = normalizeListing(row, i);
      if (l) out.push(l);
    });
    return out;
  }

  function normalizeListing(o, index) {
    var title = String(o.title || '').trim();
    var code = String(o.code || '').trim();
    if (!title && !code) return null;
    var l = {
      code: code || ('RE-' + (100 + index)),
      title: title || (T('unit_default_title', 'وحدة كود ') + code),
      type: String(o.type || 'شقة').trim(),
      purpose: String(o.purpose || 'بيع').trim(),
      governorate: String(o.governorate || 'مصر').trim(),
      area: String(o.area || '').trim(),
      price: num(o.price),
      period: String(o.period || '').trim() || (String(o.purpose || '').indexOf('إيجار') > -1 ? 'شهري' : 'إجمالي'),
      size: num(o.size),
      rooms: num(o.rooms),
      baths: num(o.baths),
      floor: String(o.floor || '').trim(),
      description: String(o.description || '').trim(),
      features: String(o.features || '').split(/[,،\n;]/).map(function (f) { return f.trim(); }).filter(Boolean),
      image: String(o.image || '').trim(),
      status: String(o.status || 'متاح').trim(),
      featured: /^(نعم|yes|true|1|مميز)$/i.test(String(o.featured || '').trim()) ? 'نعم' : 'لا',
      installment: num(o.installment),
      downpayment: num(o.downpayment),
      phone: String(o.phone || '').trim()
    };
    if (l.purpose.indexOf('ايجار') > -1) l.purpose = 'إيجار';
    if (l.purpose.indexOf('بيع') > -1) l.purpose = 'بيع';
    return l;
  }

  function readCache() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.at || (Date.now() - obj.at) > CFG.CACHE_MS) return null;
      if (!obj.listings || !obj.listings.length) return null;
      return obj.listings;
    } catch (e) { return null; }
  }
  function writeCache(listings) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), listings: listings }));
    } catch (e) { /* تجاهل */ }
  }

  function loadListings(force) {
    var cached = !force && readCache();
    if (cached) { STATE.listings = cached; STATE.source = 'sheet'; return Promise.resolve(STATE); }
    var url = CFG.API_URL ? listingsUrl(force) : (CFG.SHEET_ID ? sheetUrl() : '');
    if (!url) {
      useSample('مفيش مصدر بيانات متظبط');
      return Promise.resolve(STATE);
    }
    var read = CFG.API_URL
      ? fetch(url, { cache: 'no-store' }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
      : fetch(url, { cache: 'no-store' }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        });
    return read
      .then(function (data) {
        var list = CFG.API_URL ? parseApi(data) : parseGviz(data);
        if (!list.length) throw new Error('مفيش وحدات في الشيت');
        writeCache(list);
        STATE.listings = list;
        STATE.source = 'sheet';
        STATE.error = '';
        return STATE;
      })
      .catch(function (err) {
        useSample(err && err.message ? err.message : 'تعذّر قراءة الوحدات');
        return STATE;
      });
  }

  function useSample(msg) {
    STATE.listings = (window.SAMPLE_LISTINGS || []).map(function (x) { return normalizeListing(x, 0); });
    STATE.source = 'sample';
    STATE.error = msg || '';
  }

  /* ---------------- كارت الوحدة ---------------- */
  function card(l, opts) {
    opts = opts || {};
    var badges = '<span class="badge ' + (l.purpose === 'إيجار' ? 'badge--rent' : 'badge--sale') + '">' + esc(purposeText(l.purpose)) + '</span>';
    if (STATE.source === 'sample') badges += '<span class="badge badge--sample">' + esc(T('badge_sample', 'بيانات تجريبية')) + '</span>';
    if (l.status && l.status !== 'متاح') badges += '<span class="badge">' + esc(statusText(l.status)) + '</span>';
    var meta = '';
    if (l.rooms) meta += '<li>' + ICON.bed + '<span class="num">' + l.rooms + '</span> ' + esc(T('unit_rooms', 'غرف')) + '</li>';
    if (l.baths) meta += '<li>' + ICON.bath + '<span class="num">' + l.baths + '</span> ' + esc(T('unit_baths', 'حمام')) + '</li>';
    if (l.size) meta += '<li>' + ICON.area + '<span class="num">' + l.size + '</span> ' + esc(T('unit_sqm', 'م²')) + '</li>';
    return '' +
      '<article class="card">' +
        '<div class="card__media">' +
          '<div class="card__badges">' + badges + '</div>' +
          mediaMarkup(l) +
        '</div>' +
        '<div class="card__body">' +
          '<div class="card__price"><b>' + esc(priceLabel(l)) + '</b></div>' +
          '<h3 class="card__title"><a href="' + listingUrl(l) + '">' + esc(l.title) + '</a></h3>' +
          '<p class="card__loc">' + ICON.pin + '<span>' + esc(l.governorate) + (l.area ? ' • ' + esc(l.area) : '') + '</span></p>' +
          (meta ? '<ul class="meta">' + meta + '</ul>' : '') +
          '<div class="card__foot">' +
            '<a class="btn btn--ghost btn--sm" href="' + listingUrl(l) + '">' + esc(T('btn_details', 'التفاصيل')) + '</a>' +
            '<span class="hint">' + esc(T('label_code', 'كود')) + ' <span class="num">' + esc(l.code) + '</span></span>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* ---------------- إشعار مصدر البيانات ---------------- */
  function dataNote() {
    var el = $('#data-note');
    if (!el) return;
    if (STATE.source === 'sheet') {
      el.className = 'sample-note';
      el.style.background = 'rgba(23,121,95,.1)';
      el.style.borderColor = 'rgba(23,121,95,.3)';
      el.style.color = '#0d5a45';
      el.innerHTML = T('note_sheet', '<strong>البيانات محدّثة من جوجل شيت</strong> — أي تعديل في الشيت بيظهر هنا تلقائيًا.');
      el.hidden = false;
    } else {
      el.className = 'sample-note';
      el.innerHTML = T('note_sample', '<strong>بيانات تجريبية</strong> — الوحدات اللي تحت وهمية للعرض فقط. ' +
        'عشان تظهر وحداتك الحقيقية، اربط جوجل شيت من ملف <span class="num">assets/js/config.js</span>.');
      el.hidden = false;
    }
  }

  /* ---------------- الصفحة الرئيسية ---------------- */
  function initHome() {
    var featured = $('#featured-grid');
    var stats = $('#stats');
    var govSelect = $('#home-gov');
    var typeSelect = $('#home-type');

    if (govSelect) {
      var govs = uniq(STATE.listings.map(function (l) { return l.governorate; }));
      govSelect.innerHTML = '<option value="">' + esc(T('opt_all_gov', 'كل المحافظات')) + '</option>' + govs.map(function (g) {
        return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
      }).join('');
    }
    if (typeSelect) {
      var types = uniq(STATE.listings.map(function (l) { return l.type; }));
      typeSelect.innerHTML = '<option value="">' + esc(T('opt_all_types', 'كل الأنواع')) + '</option>' + types.map(function (t) {
        return '<option value="' + esc(t) + '">' + esc(t) + '</option>';
      }).join('');
    }
    if (featured) {
      var list = STATE.listings.slice().sort(function (a, b) {
        if (a.featured !== b.featured) return a.featured === 'نعم' ? -1 : 1;
        return 0;
      }).slice(0, CFG.HOME_LIMIT);
      featured.innerHTML = list.map(function (l) { return card(l); }).join('');
    }
    if (stats) {
      var count = STATE.listings.length;
      var govCount = uniq(STATE.listings.map(function (l) { return l.governorate; })).length;
      var rent = STATE.listings.filter(function (l) { return l.purpose === 'إيجار'; }).length;
      var commercial = STATE.listings.filter(function (l) {
        return l.type.indexOf('محل') > -1 || l.type.indexOf('مكتب') > -1;
      }).length;
      stats.innerHTML = [
        ['<span class="num">' + count + '</span>', T('stat_units', 'وحدة معروضة')],
        ['<span class="num">' + govCount + '</span>', T('stat_govs', 'محافظة')],
        ['<span class="num">' + rent + '</span>', T('stat_rent', 'وحدة للإيجار')],
        ['<span class="num">' + commercial + '</span>', T('stat_commercial', 'محل / مكتب')]
      ].map(function (s) { return '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('');
    }
    var form = $('#home-search');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var p = new URLSearchParams();
        var q = $('#home-q') ? $('#home-q').value.trim() : '';
        if (q) p.set('q', q);
        if (govSelect && govSelect.value) p.set('gov', govSelect.value);
        if (typeSelect && typeSelect.value) p.set('type', typeSelect.value);
        location.href = 'listings.html' + (p.toString() ? '?' + p.toString() : '');
      });
    }
  }
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out.sort(function (a, b) { return a.localeCompare(b, 'ar'); });
  }

  /* ---------------- صفحة الوحدات + الفلاتر ---------------- */
  var F = {};
  function initListings() {
    var params = new URLSearchParams(location.search);
    F = {
      q: params.get('q') || '',
      gov: params.get('gov') || '',
      area: params.get('area') || '',
      type: params.get('type') || '',
      purpose: params.get('purpose') || '',
      min: params.get('min') || '',
      max: params.get('max') || '',
      instMin: params.get('instMin') || '',
      instMax: params.get('instMax') || '',
      downMax: params.get('downMax') || '',
      rooms: params.get('rooms') || '',
      sort: params.get('sort') || 'featured',
      shown: 9
    };
    var govSel = $('#f-gov');
    var areaSel = $('#f-area');
    var qInput = $('#f-q');
    var minInput = $('#f-min');
    var maxInput = $('#f-max');
    var roomsSel = $('#f-rooms');
    var sortSel = $('#f-sort');
    var instMinEl = $('#f-inst-min');
    var instMaxEl = $('#f-inst-max');
    var downEl = $('#f-down-max');
    var instField = $('#f-inst-field');
    var downField = $('#f-down-field');
    var hasInst = STATE.listings.some(function (l) { return l.installment > 0; });
    var hasDown = STATE.listings.some(function (l) { return l.downpayment > 0; });
    if (instField) instField.hidden = !hasInst;
    if (downField) downField.hidden = !hasDown;

    var govs = uniq(STATE.listings.map(function (l) { return l.governorate; }));
    if (govSel) govSel.innerHTML = '<option value="">' + esc(T('opt_all_gov', 'كل المحافظات')) + '</option>' + govs.map(function (g) {
      return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
    }).join('');
    if (roomsSel) {
      roomsSel.innerHTML = '<option value="">' + esc(T('opt_any_rooms', 'أي عدد')) + '</option>' + [1, 2, 3, 4, 5].map(function (n) {
        return '<option value="' + n + '">' + n + '+</option>';
      }).join('');
    }
    function fillAreas() {
      if (!areaSel) return;
      var pool = F.gov ? STATE.listings.filter(function (l) { return l.governorate === F.gov; }) : STATE.listings;
      var areas = uniq(pool.map(function (l) { return l.area; }));
      areaSel.innerHTML = '<option value="">' + esc(T('opt_all_areas', 'كل المناطق')) + '</option>' + areas.map(function (a) {
        return '<option value="' + esc(a) + '">' + esc(a) + '</option>';
      }).join('');
      if (F.area && areas.indexOf(F.area) > -1) areaSel.value = F.area;
    }
    if (qInput) qInput.value = F.q;
    if (minInput) minInput.value = F.min;
    if (maxInput) maxInput.value = F.max;
    if (roomsSel) roomsSel.value = F.rooms;
    if (sortSel) sortSel.value = F.sort;
    if (govSel) govSel.value = F.gov;
    if (instMinEl) instMinEl.value = F.instMin;
    if (instMaxEl) instMaxEl.value = F.instMax;
    if (downEl) downEl.value = F.downMax;
    fillAreas();

    /* شرائح النوع والغرض */
    $$('[data-chips]').forEach(function (box) {
      var field = box.getAttribute('data-chips');
      var current = F[field] || '';
      $$('.chip', box).forEach(function (chip) {
        chip.setAttribute('aria-pressed', String(chip.getAttribute('data-value') === current));
        chip.addEventListener('click', function () {
          var val = chip.getAttribute('data-value');
          var next = (F[field] === val) ? '' : val;
          F[field] = next;
          $$('.chip', box).forEach(function (c) {
            c.setAttribute('aria-pressed', String(c.getAttribute('data-value') === next));
          });
          F.shown = 9;
          render();
        });
      });
    });

    function readForm() {
      if (qInput) F.q = qInput.value.trim();
      if (govSel) {
        var before = F.gov;
        F.gov = govSel.value;
        if (before !== F.gov) { F.area = ''; fillAreas(); }
      }
      if (areaSel) F.area = areaSel.value;
      if (minInput) F.min = minInput.value;
      if (maxInput) F.max = maxInput.value;
      if (instMinEl) F.instMin = instMinEl.value;
      if (instMaxEl) F.instMax = instMaxEl.value;
      if (downEl) F.downMax = downEl.value;
      if (roomsSel) F.rooms = roomsSel.value;
      if (sortSel) F.sort = sortSel.value;
      F.shown = 9;
      render();
    }
    ['#f-gov', '#f-area', '#f-rooms', '#f-sort'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('change', readForm);
    });
    var searchBtn = $('#f-apply');
    if (searchBtn) searchBtn.addEventListener('click', function (e) { e.preventDefault(); readForm(); });
    var filterForm = $('#filters-form');
    if (filterForm) filterForm.addEventListener('submit', function (e) { e.preventDefault(); readForm(); });
    if (qInput) {
      qInput.addEventListener('input', debounce(function () { readForm(); }, 300));
    }
    if (minInput) minInput.addEventListener('change', readForm);
    if (maxInput) maxInput.addEventListener('change', readForm);
    if (instMinEl) instMinEl.addEventListener('change', readForm);
    if (instMaxEl) instMaxEl.addEventListener('change', readForm);
    if (downEl) downEl.addEventListener('change', readForm);
    var reset = $('#f-reset');
    if (reset) reset.addEventListener('click', function (e) {
      e.preventDefault();
      F = { q: '', gov: '', area: '', type: '', purpose: '', min: '', max: '', instMin: '', instMax: '', downMax: '', rooms: '', sort: 'featured', shown: 9 };
      if (qInput) qInput.value = '';
      if (govSel) govSel.value = '';
      if (minInput) minInput.value = '';
      if (maxInput) maxInput.value = '';
      if (instMinEl) instMinEl.value = '';
      if (instMaxEl) instMaxEl.value = '';
      if (downEl) downEl.value = '';
      if (roomsSel) roomsSel.value = '';
      if (sortSel) sortSel.value = 'featured';
      $$('[data-chips] .chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      fillAreas();
      render();
    });
    var more = $('#more');
    if (more) more.addEventListener('click', function () { F.shown += 9; render(); });

    /* فتح/قفل الفلاتر على الموبايل */
    var toggle = $('#filters-toggle');
    var fbody = $('#filters-body');
    if (toggle && fbody) {
      fbody.classList.add('is-collapsed');
      toggle.addEventListener('click', function () {
        var open = fbody.classList.toggle('is-collapsed') === false;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.textContent = open ? T('filters_hide', 'إخفاء الفلاتر') : T('filters_show', 'إظهار الفلاتر');
      });
    }
    render();
  }

  function debounce(fn, ms) {
    var t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  function blank(v) { return v === '' || v == null; }
  function filtered(Fx) {
    var f = Fx || F;
    var q = norm(f.q);
    var min = blank(f.min) ? null : num(f.min);
    var max = blank(f.max) ? null : num(f.max);
    var rooms = blank(f.rooms) ? null : num(f.rooms);
    var instMin = blank(f.instMin) ? null : num(f.instMin);
    var instMax = blank(f.instMax) ? null : num(f.instMax);
    var downMax = blank(f.downMax) ? null : num(f.downMax);
    var out = STATE.listings.filter(function (l) {
      if (f.gov && l.governorate !== f.gov) return false;
      if (f.area && l.area !== f.area) return false;
      if (f.type && l.type !== f.type) return false;
      if (f.purpose && l.purpose !== f.purpose) return false;
      if (rooms !== null && l.rooms < rooms) return false;
      if (min !== null && l.price < min) return false;
      if (max !== null && l.price > max) return false;
      if (instMin !== null && !(l.installment >= instMin)) return false;
      if (instMax !== null && !(l.installment > 0 && l.installment <= instMax)) return false;
      if (downMax !== null && !(l.downpayment > 0 && l.downpayment <= downMax)) return false;
      if (q) {
        var hay = norm([l.title, l.code, l.governorate, l.area, l.type, l.description, (l.features || []).join(' ')].join(' '));
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    return sortList(out, f.sort);
  }

  function sortList(out, sort) {
    if (sort === 'price-asc') out.sort(function (a, b) { return a.price - b.price; });
    else if (sort === 'price-desc') out.sort(function (a, b) { return b.price - a.price; });
    else if (sort === 'size-desc') out.sort(function (a, b) { return b.size - a.size; });
    else out.sort(function (a, b) {
      if (a.featured !== b.featured) return a.featured === 'نعم' ? -1 : 1;
      return 0;
    });
    return out;
  }

  /* لو الفلاتر مرجّعتش حاجة، بنعرض أقرب الوحدات المتاحة بهدوء
     (بنوسّع: المنطقة، ثم السعر، ثم القسط، ثم النوع، وبعدها الباقي) */
  var RELAX_STEPS = [
    ['area'],
    ['min', 'max'],
    ['instMin', 'instMax', 'downMax'],
    ['type'],
    ['gov', 'area'],
    ['rooms'],
    ['purpose'],
    ['q']
  ];
  var FILTER_KEYS = ['q', 'gov', 'area', 'type', 'purpose', 'min', 'max', 'instMin', 'instMax', 'downMax', 'rooms'];
  function hasAnyFilter() {
    for (var i = 0; i < FILTER_KEYS.length; i++) { if (F[FILTER_KEYS[i]]) return true; }
    return false;
  }
  function nearestList() {
    var trial = {};
    for (var k in F) trial[k] = F[k];
    for (var i = 0; i < RELAX_STEPS.length; i++) {
      for (var j = 0; j < RELAX_STEPS[i].length; j++) trial[RELAX_STEPS[i][j]] = '';
      var r = filtered(trial);
      if (r.length) return r;
    }
    return [];
  }

  function render() {
    var grid = $('#results');
    var countEl = $('#result-count');
    var empty = $('#empty');
    var more = $('#more');
    if (!grid) return;
    var list = filtered();
    if (!list.length && hasAnyFilter()) list = nearestList();
    var slice = list.slice(0, F.shown);
    grid.innerHTML = slice.map(function (l) { return card(l); }).join('');
    if (countEl) {
      countEl.innerHTML = list.length
        ? (list.length === 1
            ? T('results_count_one', 'عدد النتائج: <span class="num">1</span> وحدة', { n: 1 })
            : T('results_count', 'عدد النتائج: <span class="num">{n}</span> وحدة', { n: list.length })) +
          (list.length > slice.length ? T('results_partial', ' — بيظهر <span class="num">{shown}</span>', { shown: slice.length }) : '')
        : T('no_results', 'مفيش نتائج مطابقة');
    }
    if (empty) empty.hidden = list.length > 0;
    if (more) more.hidden = list.length <= slice.length;
    syncUrl();
  }

  function syncUrl() {
    var p = new URLSearchParams();
    ['q', 'gov', 'area', 'type', 'purpose', 'min', 'max', 'instMin', 'instMax', 'downMax', 'rooms'].forEach(function (k) {
      if (F[k]) p.set(k, F[k]);
    });
    if (F.sort && F.sort !== 'featured') p.set('sort', F.sort);
    var qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  /* ---------------- صفحة الوحدة ---------------- */
  function initListingPage() {
    var params = new URLSearchParams(location.search);
    var code = params.get('code') || params.get('id') || '';
    var wrap = $('#detail');
    var notFound = $('#not-found');
    var l = STATE.listings.filter(function (x) { return String(x.code) === code; })[0];
    if (!l) {
      if (wrap) wrap.hidden = true;
      if (notFound) notFound.hidden = false;
      var link = $('#back-to-listings');
      if (link) link.href = 'listings.html';
      return;
    }
    if (wrap) wrap.hidden = false;
    if (notFound) notFound.hidden = true;
    window.__CURRENT_LISTING = l;
    document.title = l.title + ' | ' + CFG.BRAND;
    var crumbs = $('#crumb-title');
    if (crumbs) crumbs.textContent = l.title;

    var gallery = $('#gallery');
    if (gallery) gallery.innerHTML = mediaMarkup(l);
    var title = $('#l-title');
    if (title) title.textContent = l.title;
    var loc = $('#l-loc');
    if (loc) loc.innerHTML = ICON.pin + '<span>' + esc(l.governorate) + (l.area ? ' • ' + esc(l.area) : '') + '</span>';
    var badges = $('#l-badges');
    if (badges) {
      var b = '<span class="badge ' + (l.purpose === 'إيجار' ? 'badge--rent' : 'badge--sale') + '">' + esc(purposeText(l.purpose)) + '</span>';
      b += '<span class="badge">' + esc(T('label_code', 'كود')) + ' <span class="num">' + esc(l.code) + '</span></span>';
      if (l.status) b += '<span class="badge">' + esc(statusText(l.status)) + '</span>';
      badges.innerHTML = b;
    }
    var priceEl = $('#l-price');
    if (priceEl) priceEl.textContent = priceLabel(l);
    var priceSub = $('#l-price-sub');
    if (priceSub) priceSub.textContent = l.purpose === 'إيجار'
      ? T('price_sub_rent', 'سعر الإيجار')
      : T('price_sub_sale', 'سعر البيع') + (l.size ? ' — ' + fmt(Math.round(l.price / l.size)) + T('per_sqm', ' ج.م للمتر') : '');
    var specs = $('#l-specs');
    if (specs) {
      var rows = [
        [T('label_unit_type', 'النوع'), l.type],
        [T('label_area_spec', 'المساحة'), l.size ? fmt(l.size) + ' ' + T('unit_sqm', 'م²') : '—'],
        [T('label_rooms_spec', 'الغرف'), l.rooms ? l.rooms : '—'],
        [T('label_baths_spec', 'الحمامات'), l.baths ? l.baths : '—'],
        [T('label_floor_spec', 'الدور'), l.floor || '—'],
        [T('label_gov_spec', 'المحافظة'), l.governorate]
      ];
      specs.innerHTML = rows.map(function (r) {
        return '<div class="spec"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
      }).join('');
    }
    var desc = $('#l-desc');
    if (desc) desc.textContent = l.description || T('desc_empty', 'مفيش وصف مضاف للوحدة دي. كلمنا ونبعتلك كل التفاصيل.');
    var feats = $('#l-features');
    if (feats) {
      feats.innerHTML = (l.features && l.features.length)
        ? l.features.map(function (f) { return '<li>' + ICON.check + '<span>' + esc(f) + '</span></li>'; }).join('')
        : '<li>' + ICON.check + '<span>' + esc(T('feat_empty', 'التفاصيل الكاملة عند التواصل')) + '</span></li>';
    }
    var waBtn = $('#l-wa');
    if (waBtn) {
      waBtn.href = waLink(T('wa_unit', 'مرحبًا، أنا مهتم بالوحدة: {title} (كود {code})', { title: l.title, code: l.code }));
    }
    var callBtn = $('#l-call');
    if (callBtn) callBtn.href = telLink();
    var shareBtn = $('#l-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var url = location.href;
        if (navigator.share) {
          navigator.share({ title: l.title, url: url }).catch(function () {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () {
            var lbl = shareBtn.querySelector('span') || shareBtn;
            lbl.textContent = T('copied', 'تم نسخ الرابط ✓');
          }).catch(function () {});
        }
      });
    }
    /* وحدات مشابهة */
    var similar = $('#similar');
    if (similar) {
      var same = STATE.listings.filter(function (x) {
        return x.code !== l.code && (x.governorate === l.governorate || x.type === l.type);
      }).slice(0, 3);
      var sec = $('#similar-section');
      if (same.length) {
        similar.innerHTML = same.map(function (x) { return card(x); }).join('');
        if (sec) sec.hidden = false;
      } else if (sec) {
        sec.hidden = true;
      }
    }
    /* فورم الوحدة */
    var form = $('form[data-lead-form]');
    if (form) {
      form.setAttribute('data-listing-code', l.code);
      form.setAttribute('data-listing-title', l.title);
      form.setAttribute('data-listing-area', l.governorate + (l.area ? ' - ' + l.area : ''));
      form.setAttribute('data-listing-price', priceLabel(l));
      form.setAttribute('data-listing-url', location.href);
      var ctx = $('#form-context');
      if (ctx) ctx.textContent = l.title + T('ctx_code', ' — كود ') + l.code;
    }
  }

  /* ---------------- صفحة التواصل ---------------- */
  function initContactPage() {
    var sel = $('#c-listing');
    if (sel) {
      var opts = ['<option value="">' + esc(T('opt_general', 'استفسار عام (مش عن وحدة معينة)')) + '</option>'].concat(
        STATE.listings.map(function (l) {
          return '<option value="' + esc(l.code) + '">' + esc(l.title) + ' — ' + esc(l.governorate) + '</option>';
        })
      );
      sel.innerHTML = opts.join('');
      var pre = new URLSearchParams(location.search).get('code');
      if (pre) sel.value = pre;
      sel.addEventListener('change', function () {
        var l = STATE.listings.filter(function (x) { return x.code === sel.value; })[0];
        var ctx = $('#form-context');
        if (ctx) ctx.textContent = l ? (l.title + T('ctx_code', ' — كود ') + l.code) : '';
      });
      var l0 = STATE.listings.filter(function (x) { return x.code === sel.value; })[0];
      var ctx0 = $('#form-context');
      if (ctx0 && l0) ctx0.textContent = l0.title + T('ctx_code', ' — كود ') + l0.code;
    }
  }

  /* ---------------- إرسال الطلبات ---------------- */
  function initLeadForms() {
    $$('form[data-lead-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        submitLead(form);
      });
    });
  }

  function submitLead(form) {
    var alertBox = form.querySelector('.alert');
    var btn = form.querySelector('button[type="submit"]');
    var nameEl = form.querySelector('[name="name"]');
    var phoneEl = form.querySelector('[name="phone"]');
    var msgEl = form.querySelector('[name="message"]');
    var selEl = form.querySelector('[name="listing"]');

    function show(type, html) {
      if (!alertBox) return;
      alertBox.className = 'alert is-visible alert--' + type;
      alertBox.innerHTML = html;
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    var name = (nameEl && nameEl.value || '').trim();
    var phoneRaw = (phoneEl && phoneEl.value || '').trim();
    var phone = phoneRaw.replace(/[\s\-()]/g, '');
    if (name.length < 3) { show('err', esc(T('err_name', 'اكتب اسمك بالكامل (3 حروف على الأقل).'))); nameEl && nameEl.focus(); return; }
    if (!/^(?:\+?20|0020|0)?1[0125]\d{8}$/.test(phone)) {
      show('err', esc(T('err_phone', 'رقم الموبايل مش صحيح. اكتبه بالشكل ده: 01xxxxxxxxx')));
      phoneEl && phoneEl.focus();
      return;
    }

    var listingCode = form.getAttribute('data-listing-code') || (selEl && selEl.value) || '';
    var listingTitle = form.getAttribute('data-listing-title') || '';
    var listingArea = form.getAttribute('data-listing-area') || '';
    var listingPrice = form.getAttribute('data-listing-price') || '';
    if (selEl && selEl.value) {
      var l = STATE.listings.filter(function (x) { return x.code === selEl.value; })[0];
      if (l) {
        listingCode = l.code;
        listingTitle = l.title;
        listingArea = l.governorate + (l.area ? ' - ' + l.area : '');
        listingPrice = priceLabel(l);
      }
    }
    var now = new Date();
    var payload = {
      type: 'lead',
      name: name,
      phone: phone,
      message: (msgEl && msgEl.value || '').trim(),
      listing_code: listingCode,
      listing_title: listingTitle,
      listing_area: listingArea,
      listing_price: listingPrice,
      listing_url: listingCode ? (location.origin + location.pathname.replace(/[^/]*$/, '') + listingUrl({ code: listingCode })) : '',
      request_type: listingCode ? 'استفسار عن وحدة' : 'طلب عام',
      page_url: location.href,
      source: 'website',
      submitted_at: now.toISOString(),
      submitted_at_cairo: new Intl.DateTimeFormat('ar-EG', {
        timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short'
      }).format(now)
    };

    var waText = (listingTitle
      ? T('wa_lead_unit', 'مرحبًا، أنا {name} ({phone}). مهتم بالوحدة: {title} — كود {code}.', { name: name, phone: phone, title: listingTitle, code: listingCode })
      : T('wa_lead_general', 'مرحبًا، أنا {name} ({phone}). عايز أستفسر عن وحدات متاحة عندكم.', { name: name, phone: phone })) +
      (payload.message ? ' ' + payload.message : '');

    var target = CFG.WEBHOOK_URL || CFG.API_URL;
    var viaScript = !CFG.WEBHOOK_URL && !!CFG.API_URL;
    if (!target) {
      show('err', T('err_no_target', 'الإرسال التلقائي مش متظبط لسه. <a href="{wa}" target="_blank" rel="noopener">اضغط هنا وابعتلنا على واتساب</a> أو اتصل على <a href="{tel}">{phone}</a>.',
        { wa: esc(waLink(waText)), tel: esc(telLink()), phone: esc(CFG.PHONE_DISPLAY || CFG.WHATSAPP) }));
      return;
    }

    var original = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = T('sending', 'جاري الإرسال…'); }
    if (alertBox) alertBox.className = 'alert';

    fetch(target, {
      method: 'POST',
      // سكربت جوجل مش بيرد على preflight، فبنبعته text/plain؛ n8n بيستقبل JSON عادي
      headers: { 'Content-Type': viaScript ? 'text/plain;charset=utf-8' : 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      show('ok', T('ok_lead', 'تم استلام طلبك بنجاح ✓ هنكلمك على <span class="num">{phone}</span> في أقرب وقت.', { phone: esc(phone) }) +
        (listingCode ? T('ok_lead_code', ' (كود الوحدة: <span class="num">{code}</span>)', { code: esc(listingCode) }) : ''));
      if (btn) { btn.disabled = false; btn.textContent = original; }
    }).catch(function () {
      show('err', T('err_send', 'حصلت مشكلة في الإرسال. <a href="{wa}" target="_blank" rel="noopener">ابعتلنا على واتساب بضغطة</a> أو اتصل على <a href="{tel}">{phone}</a>.',
        { wa: esc(waLink(waText)), tel: esc(telLink()), phone: esc(CFG.PHONE_DISPLAY || CFG.WHATSAPP) }));
      if (btn) { btn.disabled = false; btn.textContent = original; }
    });
  }

  /* ---------------- العناصر المشتركة ---------------- */
  function initChrome() {
    /* لو صورة الوحدة مش موجودة أو الرابط واقع، بنرسم الصورة البديلة بدالها */
    document.addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG' || !img.getAttribute('data-img-code')) return;
      var code = img.getAttribute('data-img-code');
      var found = STATE.listings.filter(function (x) { return String(x.code) === code; })[0];
      if (!found || !img.parentNode) return;
      img.parentNode.innerHTML = placeholderFor(found);
    }, true);
    $$('[data-brand]').forEach(function (el) { el.textContent = CFG.BRAND; });
    $$('[data-phone-display]').forEach(function (el) { el.textContent = CFG.PHONE_DISPLAY || CFG.WHATSAPP; });
    $$('[data-phone-link]').forEach(function (el) { el.href = telLink(); });
    $$('[data-wa-link]').forEach(function (el) {
      el.href = waLink(T('wa_general', 'مرحبًا، عايز أستفسر عن وحدات متاحة عندكم.'));
      el.target = '_blank';
      el.rel = 'noopener';
    });
    $$('[data-email]').forEach(function (el) {
      if (CFG.EMAIL) { el.textContent = CFG.EMAIL; el.href = 'mailto:' + CFG.EMAIL; }
      else { var box = el.closest('li') || el; box.hidden = true; }
    });
    var year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    var toggle = $('#nav-toggle');
    var mobile = $('#mobile-nav');
    if (toggle && mobile) {
      toggle.addEventListener('click', function () {
        var open = mobile.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }
    var path = location.pathname.split('/').pop() || 'index.html';
    $$('.nav a, .mobile-nav a').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href === path || (path === '' && href === 'index.html')) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------------- واجهة للاستخدام من سكربتات تانية ---------------- */
  // الشات ولوحة المتابعة بيستخدموا الدوال دي بدل ما يكرروا نفس الكود
  window.RE = {
    cfg: CFG,
    listings: function () { return STATE.listings; },
    source: function () { return STATE.source; },
    priceLabel: priceLabel,
    shortPrice: shortPrice,
    listingUrl: listingUrl,
    waLink: waLink,
    esc: esc,
    card: card
  };

  /* ---------------- التشغيل ---------------- */
  function boot() {
    initChrome();
    var page = document.body.getAttribute('data-page');
    var force = new URLSearchParams(location.search).get('fresh') === '1';
    loadListings(force).then(function () {
      dataNote();
      if (page === 'home') initHome();
      if (page === 'listings') initListings();
      if (page === 'listing') initListingPage();
      if (page === 'contact') initContactPage();
      initLeadForms();
      document.documentElement.setAttribute('data-ready', '1');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

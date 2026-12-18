/* ============================================================
   ترجمة الموقع: عربي (افتراضي) + إنجليزي
   ------------------------------------------------------------
   - اللغة بتتحدد قبل الرسم من localStorage (site_lang)
   - كل نص في الواجهة معلّم بـ data-i18n / data-i18n-html /
     data-i18n-ph / data-i18n-aria / data-i18n-title / data-i18n-content
   - النصوص اللي بتتولد من الجافاسكريبت بتاخد ترجمتها من I18N.t()
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'site_lang';
  var EN = {
    /* ---------- عام ---------- */
    brand_tagline: 'Real estate broker',
    nav_aria: 'Main navigation',
    nav_home: 'Home',
    nav_listings: 'All units',
    nav_shops: 'Shops & malls',
    nav_rent: 'For rent',
    nav_contact: 'Contact us',
    cta_request: 'Request a unit',
    menu_open: 'Open menu',
    lang_aria: 'Language',
    skip: 'Skip to content',
    topbar_note: 'Apartments, shops and offices — across every governorate in Egypt',
    call_label: 'Call:',
    footer_about: 'A real estate broker working across every governorate in Egypt: apartments, villas, shops inside malls, and office space.',
    footer_links: 'Links',
    footer_rent: 'Units for rent',
    footer_contact: 'Contact',
    footer_whatsapp: 'WhatsApp',
    footer_email: 'Email',
    footer_rights: 'All rights reserved',
    footer_fast: 'Fast pages, no ads',
    wa: 'WhatsApp',

    /* ---------- الرئيسية ---------- */
    home_title: 'Al-Taqwa Real Estate | Apartments, shops and commercial units across Egypt',
    home_meta: 'A real estate broker in every governorate of Egypt: apartments for sale and rent, villas, shops inside malls, and offices. Send your request and our team will get back to you.',
    home_og_title: 'Al-Taqwa Real Estate | Residential and commercial units across Egypt',
    home_og_desc: 'Apartments, villas, shops and offices in Cairo, Giza, Alexandria, Sharqia and every governorate.',
    hero_eyebrow: 'Real estate broker across Egypt',
    hero_h1: 'Find your <span>home</span> or your <span>shop</span> without the runaround',
    hero_lead: 'Apartments and villas for sale and rent, plus shops and offices inside malls. We work in Cairo, Giza, Alexandria, Sharqia and every governorate, and we pick what fits your budget.',
    pill_view: 'A viewing before any decision',
    pill_wa: 'Fast reply on WhatsApp',
    pill_fees: 'No fees for the client',
    search_title: 'Find a unit',
    label_q: 'Keyword',
    ph_q: 'e.g. Fifth Settlement, shop in a mall',
    label_gov: 'Governorate',
    opt_all_gov: 'All governorates',
    label_type: 'Unit type',
    opt_all_types: 'All types',
    btn_show_units: 'Show available units',
    feat_title: 'Selected units',
    feat_sub: 'The units clients ask about most right now.',
    btn_all_units: 'See all units',
    how_title: 'How it works',
    how_sub: 'Three steps, no complications.',
    how1_t: 'Choose the unit',
    how1_b: 'Browse the available units and filter by governorate, price and number of rooms.',
    how2_t: 'Send your request',
    how2_b: 'Write your name and number, and pick the unit you like. The request reaches us right away.',
    how3_t: 'We call you',
    how3_b: 'We get in touch, arrange a viewing, and help you choose what fits your budget.',
    cta_title: 'Have a unit to sell or rent?',
    cta_body: 'Send us the details and we will show it to our clients and reply quickly.',
    btn_list_unit: 'List your unit with us',

    /* ---------- صفحة الوحدات ---------- */
    listings_title: 'All units | Al-Taqwa Real Estate',
    listings_meta: 'Browse every available unit: apartments and villas for sale and rent, shops inside malls, and offices in every governorate of Egypt.',
    crumb_home: 'Home',
    crumb_all: 'All units',
    listings_h1: 'All available units',
    listings_sub: 'Filter by governorate, area, price and number of rooms, and see what suits you.',
    filters_aria: 'Unit filters',
    filters_title: 'Filter results',
    filters_show: 'Show filters',
    filters_hide: 'Hide filters',
    label_search: 'Keyword search',
    ph_search: 'e.g. mall, villa, Zagazig',
    label_area: 'Area',
    opt_all_areas: 'All areas',
    label_purpose: 'Purpose',
    chip_sale: 'Sale',
    chip_rent: 'Rent',
    label_unit_type: 'Unit type',
    chip_apartment: 'Apartment',
    chip_villa: 'Villa',
    chip_shop: 'Shop',
    chip_office: 'Office',
    chip_land: 'Land',
    label_price: 'Total price (EGP)',
    ph_min: 'From',
    ph_max: 'To',
    hint_price: 'e.g. from 500,000 to 5,000,000',
    label_installment: 'Monthly installment (EGP)',
    ph_inst_min: 'From',
    ph_inst_max: 'Up to',
    hint_inst: 'Only units with an installment amount are listed here.',
    label_downpayment: 'Down payment (EGP)',
    hint_down: 'Only units with a down payment are listed here.',
    label_rooms: 'Minimum bedrooms',
    opt_any_rooms: 'Any',
    btn_apply: 'Apply filters',
    btn_reset: 'Clear filters',
    loading: 'Loading units…',
    sort_aria: 'Sort results',
    sort_featured: 'Newest and featured',
    sort_price_asc: 'Price: low to high',
    sort_price_desc: 'Price: high to low',
    sort_size_desc: 'Size: largest first',
    empty_title: 'No units match these filters',
    empty_body: 'Try widening the price range or removing the governorate filter.',
    btn_more: 'Show more units',
    cta2_title: "Can't find what you're looking for?",
    cta2_body: "Tell us exactly what you want and we'll search for you and get in touch.",
    btn_custom: 'Send a custom request',

    /* ---------- صفحة الوحدة ---------- */
    listing_title: 'Unit details | Al-Taqwa Real Estate',
    listing_meta: 'Unit details, price, size and features. Request a viewing or message us on WhatsApp.',
    crumb_detail: 'Unit details',
    nf_title: "This unit doesn't exist or was removed",
    nf_body: 'The code in the link may be wrong, or the unit has been sold. Have a look at the other available units.',
    panel_desc: 'Description',
    panel_features: 'Features',
    panel_lead: 'Request a viewing for this unit',
    label_name: 'Full name',
    ph_name: 'e.g. Ahmed Mahmoud',
    label_phone: 'Mobile number',
    label_msg_opt: 'Anything you want to ask? (optional)',
    ph_msg: 'e.g. Can we view it on Friday afternoon?',
    btn_lead: 'Send viewing request',
    hint_privacy: 'Your details go straight to the office and are not shown to anyone else.',
    btn_request_view: 'Request a viewing',
    btn_call_office: 'Call the office',
    btn_share: 'Share this unit',
    hours_short: 'We reply 10 am – 10 pm',
    similar_title: 'Similar units',
    similar_sub: 'In the same governorate or of the same type.',

    /* ---------- صفحة التواصل ---------- */
    contact_title: 'Contact us | Al-Taqwa Real Estate',
    contact_meta: 'Send your request: your name, your number and the unit you want, and we will call you as soon as we can. Or message us on WhatsApp.',
    contact_h1: 'Send your request',
    contact_sub: "Write your name and number, and choose the unit if there's a specific one you like. We reply as soon as we can.",
    label_listing: "Unit you're interested in",
    opt_general: 'General enquiry (not about a specific unit)',
    label_msg2: 'Extra details (optional)',
    ph_msg2: 'e.g. I want a 3-bedroom apartment in Zagazig with a budget of 2 million, or a shop in a mall in October.',
    btn_send: 'Send request',
    hint_phone: "We'll only call you on this number.",
    aside_title: 'Direct contact',
    aside_hours_b: 'Reply hours',
    aside_hours: 'Daily from 10 am to 10 pm',
    aside_note: "If the form doesn't work for any reason, message us on WhatsApp on the same number and we'll reply right away.",

    /* ---------- نصوص من الجافاسكريبت ---------- */
    currency: ' EGP',
    per_month: ' / month',
    per_year: ' / year',
    per_day: ' / day',
    million: 'M',
    unit_rooms: 'bedrooms',
    unit_baths: 'bathrooms',
    unit_sqm: 'm²',
    badge_sample: 'Sample data',
    purpose_sale: 'For sale',
    purpose_rent: 'For rent',
    status_available: 'Available',
    status_reserved: 'Reserved',
    status_sold: 'Sold',
    btn_details: 'Details',
    label_code: 'Code',
    img_tag: 'Illustrative image',
    img_alt: 'Illustrative image of the unit',
    note_sheet: '<strong>Data updated from Google Sheet</strong> — any change in the sheet shows here automatically.',
    note_sample: '<strong>Sample data</strong> — the units below are placeholders for display only. To show your real units, connect a Google Sheet in <span class="num">assets/js/config.js</span>.',
    stat_units: 'units listed',
    stat_govs: 'governorates',
    stat_rent: 'for rent',
    stat_commercial: 'shop / office',
    results_count: 'Results: <span class="num">{n}</span> units',
    results_count_one: 'Result: <span class="num">1</span> unit',
    results_partial: ' — showing <span class="num">{shown}</span>',
    no_results: 'No matching results',
    price_sub_rent: 'Rent price',
    price_sub_sale: 'Sale price',
    per_sqm: ' EGP per m²',
    desc_empty: "No description has been added for this unit. Contact us and we'll send you every detail.",
    feat_empty: 'Full details available on request',
    copied: 'Link copied ✓',
    wa_unit: "Hello, I'm interested in the unit: {title} (code {code})",
    wa_general: "Hello, I'd like to ask about the units you have available.",
    err_name: 'Write your full name (at least 3 letters).',
    err_phone: "That mobile number isn't valid. Write it like this: 01xxxxxxxxx",
    sending: 'Sending…',
    ok_lead: 'Your request was received ✓ We will call you on <span class="num">{phone}</span> as soon as possible.',
    ok_lead_code: ' (unit code: <span class="num">{code}</span>)',
    err_no_target: 'Automatic sending is not set up yet. <a href="{wa}" target="_blank" rel="noopener">Tap here and message us on WhatsApp</a> or call <a href="{tel}">{phone}</a>.',
    err_send: 'Something went wrong while sending. <a href="{wa}" target="_blank" rel="noopener">Message us on WhatsApp in one tap</a> or call <a href="{tel}">{phone}</a>.',
    unit_default_title: 'Unit code ',
    ctx_code: ' — code ',
    avatar_initial: 'T',
    label_area_spec: 'Size',
    label_rooms_spec: 'Bedrooms',
    label_baths_spec: 'Bathrooms',
    label_floor_spec: 'Floor',
    label_gov_spec: 'Governorate',
    wa_lead_unit: "Hello, I'm {name} ({phone}). I'm interested in the unit: {title} (code {code}).",
    wa_lead_general: "Hello, I'm {name} ({phone}). I'd like to ask about the units you have available."
  };

  var lang = 'ar';
  try { var saved = localStorage.getItem(KEY); if (saved === 'en' || saved === 'ar') lang = saved; } catch (e) {}

  var subs = [];

  function t(key, fallback, vars) {
    var v;
    if (lang === 'en' && EN[key] != null) v = EN[key];
    else v = (fallback != null ? fallback : (EN[key] != null ? '' : ''));
    if (typeof v !== 'string') v = String(v == null ? '' : v);
    if (vars) {
      v = v.replace(/\{(\w+)\}/g, function (m, k) {
        return vars[k] != null ? String(vars[k]) : m;
      });
    }
    return v;
  }

  function store(el, prop, read) {
    if (!el.__i18n) el.__i18n = {};
    if (!(prop in el.__i18n)) el.__i18n[prop] = read();
    return el.__i18n[prop];
  }

  function apply(root) {
    var scope = root || document;
    var i, el, list, key, orig;

    list = scope.querySelectorAll('[data-i18n]');
    for (i = 0; i < list.length; i++) {
      el = list[i]; key = el.getAttribute('data-i18n');
      orig = store(el, 'text', function () { return this.textContent; }.bind(el));
      el.textContent = t(key, orig);
    }
    list = scope.querySelectorAll('[data-i18n-html]');
    for (i = 0; i < list.length; i++) {
      el = list[i]; key = el.getAttribute('data-i18n-html');
      orig = store(el, 'html', function () { return this.innerHTML; }.bind(el));
      el.innerHTML = t(key, orig);
    }
    list = scope.querySelectorAll('[data-i18n-ph]');
    for (i = 0; i < list.length; i++) {
      el = list[i]; key = el.getAttribute('data-i18n-ph');
      orig = store(el, 'ph', function () { return this.getAttribute('placeholder') || ''; }.bind(el));
      el.setAttribute('placeholder', t(key, orig));
    }
    list = scope.querySelectorAll('[data-i18n-aria]');
    for (i = 0; i < list.length; i++) {
      el = list[i]; key = el.getAttribute('data-i18n-aria');
      orig = store(el, 'aria', function () { return this.getAttribute('aria-label') || ''; }.bind(el));
      el.setAttribute('aria-label', t(key, orig));
    }
    list = scope.querySelectorAll('[data-i18n-title]');
    for (i = 0; i < list.length; i++) {
      el = list[i]; key = el.getAttribute('data-i18n-title');
      orig = store(el, 'title', function () { return this.getAttribute('title') || ''; }.bind(el));
      el.setAttribute('title', t(key, orig));
    }
    list = scope.querySelectorAll('[data-i18n-content]');
    for (i = 0; i < list.length; i++) {
      el = list[i]; key = el.getAttribute('data-i18n-content');
      orig = store(el, 'content', function () { return this.getAttribute('content') || ''; }.bind(el));
      el.setAttribute('content', t(key, orig));
    }
  }

  function paintChrome() {
    var d = document.documentElement;
    d.setAttribute('lang', lang);
    d.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    d.setAttribute('data-lang', lang);
    var btns = document.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-lang-btn') === lang));
    }
  }

  function set(next, opts) {
    lang = next === 'en' ? 'en' : 'ar';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    paintChrome();
    apply(document);
    for (var i = 0; i < subs.length; i++) { try { subs[i](lang); } catch (e) {} }
    if (!(opts && opts.silent)) {
      document.documentElement.setAttribute('data-i18n-ready', '1');
    }
  }

  function ready() {
    paintChrome();
    apply(document);
    document.documentElement.setAttribute('data-i18n-ready', '1');
  }

  /* مفتاح اللغة في الهيدر */
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-lang-btn]') : null;
    if (!btn) return;
    var next = btn.getAttribute('data-lang-btn');
    if (next === lang) return;
    e.preventDefault();
    set(next);
    /* إعادة تحميل عشان الصفحة تتكلم بالكامل بالغة الجديدة */
    try { location.reload(); } catch (err) {}
  });

  window.I18N = {
    get lang() { return lang; },
    t: t,
    apply: apply,
    set: set,
    onChange: function (fn) { if (typeof fn === 'function') subs.push(fn); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }
})();

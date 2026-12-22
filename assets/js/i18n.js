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
    nav_contact: 'Contact us',
    cta_request: 'Request a unit',
    menu_open: 'Open menu',
    lang_aria: 'Language',
    skip: 'Skip to content',
    topbar_note: 'Apartments, shops and offices — across every governorate in Egypt',
    call_label: 'Call:',
    footer_about: 'A real estate broker working across every governorate in Egypt: apartments, shops inside malls, and office space.',
    footer_links: 'Links',
    footer_contact: 'Contact',
    footer_whatsapp: 'WhatsApp',
    footer_email: 'Email',
    footer_rights: 'All rights reserved',
    footer_fast: 'Fast pages, no ads',
    footer_assistant: 'Assistant',
    wa: 'WhatsApp',

    /* ---------- الرئيسية ---------- */
    home_title: 'Al-Taqwa Real Estate | Your property in Egypt, easier and faster',
    home_meta: 'A real estate broker in every governorate of Egypt: apartments, shops inside malls, and offices. Send your request and our team will get back to you.',
    home_og_title: 'Al-Taqwa Real Estate | Apartments, shops and offices across Egypt',
    home_og_desc: 'Apartments, shops and offices in Cairo, Giza, Alexandria and every governorate.',
    hero_h1: 'Your property in Egypt. <span>Easier and faster</span>',
    hero_lead: 'Apartments, shops and offices in Cairo, Giza, Alexandria and every governorate. We pick what fits your budget, and we arrange the viewing before any decision.',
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
    cta_title: 'Have a unit to sell?',
    cta_body: 'Send us the details and we will show it to our clients and reply quickly.',
    btn_list_unit: 'List your unit with us',

    /* ---------- صفحة الوحدات ---------- */
    listings_title: 'All units | Al-Taqwa Real Estate',
    listings_meta: 'Browse every available unit: apartments, shops inside malls, and offices in every governorate of Egypt.',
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
    chip_sale: 'Sale',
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
    stat_units: 'units on offer',
    stat_govs: 'governorates',
    stat_commercial: 'shops / offices',
    stat_clinics: 'clinics',
    results_count: 'Results: <span class="num">{n}</span> units',
    results_count_one: 'Result: <span class="num">1</span> unit',
    results_partial: ' — showing <span class="num">{shown}</span>',
    no_results: 'No matching results',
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
    label_area_spec: 'Size',
    label_rooms_spec: 'Bedrooms',
    label_baths_spec: 'Bathrooms',
    label_floor_spec: 'Floor',
    label_gov_spec: 'Governorate',
    wa_lead_unit: "Hello, I'm {name} ({phone}). I'm interested in the unit: {title} (code {code}).",
    wa_lead_general: "Hello, I'm {name} ({phone}). I'd like to ask about the units you have available.",
    chip_clinic: 'Clinic',
    fav_add: 'Add to favourites',
    fav_remove: 'Remove from favourites',
    footer_hours: 'Daily, 10 am to 10 pm',
    footer_privacy: 'Privacy policy',
    gallery_photos: 'photos',
    note_sample: '<strong>Sample data</strong> — the units below are placeholders for the preview.',
    price_sub: 'Price',
    purpose_sale_badge: 'For sale',
    privacy_title: 'Privacy policy | Al-Taqwa Real Estate',
    privacy_meta: 'What we collect, who sees it, and how to ask us to delete it.',
    privacy_h1: 'Privacy policy',
    privacy_sub: 'In short: your details reach the office only. We never sell or publish them.',
    privacy_c1_t: 'What do we collect?',
    privacy_c1_p: 'When you send a request from the site, or talk to the assistant, we take the details you type yourself:',
    privacy_c1_l1: 'Your name',
    privacy_c1_l2: 'Your mobile number',
    privacy_c1_l3: 'The unit you are interested in (if you picked one)',
    privacy_c1_l4: 'The message or details you write',
    privacy_c1_p2: 'There is no advertising tracking on the site, and we do not sell your data to anyone.',
    privacy_c2_t: 'Where does it go?',
    privacy_c2_p: 'Your details are recorded at the Al-Taqwa Real Estate office only, so the sales team can call you about your request. We do not share them with any other company, do not sell them, and do not publish them.',
    privacy_c3_t: 'What is public?',
    privacy_c3_p: 'Unit data (photos, size, price, area) is public and shown to every visitor. Customer data (name, number, requests) is never shown to anyone outside the office, and is never placed on any page of the site.',
    privacy_c4_t: 'The assistant',
    privacy_c4_p: 'If you use the assistant, the conversation is recorded at the office so we can help you, and we keep your name and number if you type them. You can ask about a unit at any time without giving your number.',
    privacy_c5_t: 'How long we keep it',
    privacy_c5_p: 'We keep your request details until we finish talking with you, or until you ask us to delete them.',
    privacy_c6_t: 'How to ask for deletion',
    privacy_c6_p: 'Call or message the office on the same number and ask us to delete your details. We will remove your name, number and request as soon as we can.',
    /* ---------- الموديولات الجديدة ---------- */
    nav_projects: 'Projects',
    nav_areas: 'Areas',
    nav_favs: 'Saved',
    nav_cmp: 'Compare',
    acc_open: 'My account',
    cur_egp: 'EGP',

    fav_title: 'Saved units | Al-Taqwa Real Estate',
    fav_meta: 'Every unit you saved, in one place.',
    fav_h1: 'Saved units',
    fav_sub: 'The units you saved on this device. They stay here when you close the site and come back.',
    fav_clear: 'Clear saved',
    fav_empty_t: 'No saved units yet',
    fav_empty_b: 'Tap the heart on any unit to save it here and find it easily later.',
    fav_cta_t: 'Want to compare before you decide?',
    fav_cta_b: 'Add up to 4 units to the comparison and see the difference in price, size and price per meter in one table.',
    fav_count: '{n} saved units',
    fav_count_one: '1 saved unit',
    fav_missing: '{n} saved units are not available right now, so they are not shown here.',
    fav_missing_one: '1 saved unit is not available right now, so it is not shown here.',
    fav_cleared: 'Saved list cleared',
    fav_toast_add: 'Saved to your list',
    fav_toast_remove: 'Removed from your list',
    fav_link_aria: 'Saved units ({n})',

    cmp_title: 'Compare units | Al-Taqwa Real Estate',
    cmp_meta: 'Compare up to 4 units side by side: price, size, price per meter, rooms and delivery.',
    cmp_h1: 'Compare units',
    cmp_sub: 'Up to 4 units side by side. The gold chip shows which unit wins on each metric.',
    cmp_clear_all: 'Clear comparison',
    cmp_empty_t: 'Nothing to compare yet',
    cmp_empty_b: 'On any unit card press "Compare" to add it, up to 4 units.',
    cmp_cta_t: 'Want a second opinion?',
    cmp_cta_b: 'Send us the units you are comparing and we will help you pick what fits your budget.',
    cmp_open: 'Open comparison',
    cmp_add: 'Compare',
    cmp_added: 'In comparison',
    cmp_add_aria: 'Add to comparison',
    cmp_remove_aria: 'Remove from comparison',
    cmp_remove: 'Remove from comparison',
    cmp_best: 'Best',
    cmp_bar: '{n} units to compare',
    cmp_bar_one: '1 unit to compare',
    cmp_full: 'The comparison holds 4 units at most. Remove one first.',
    cmp_toast_add: 'Added to the comparison',
    cmp_toast_remove: 'Removed from the comparison',
    cmp_cleared: 'Comparison cleared',
    cmp_link_aria: 'Comparison ({n})',
    cmp_table_aria: 'Comparison table',
    cmp_table_caption: 'Comparison of the selected units: price, size, price per meter, rooms and bathrooms',
    note_snapshot: 'Prices and units are from the last update; we refresh them from the sheet every minute.',
    err_data_t: 'The units cannot be loaded right now',
    err_data_b: 'We will not show old or made-up numbers. Refresh the page, or message us on WhatsApp and we will send what is available now.',
    price_on_request: 'Price on request',
    cmp_metric: 'Metric',
    cmp_area_loc: 'Area',
    cmp_price: 'Price',
    cmp_per_meter: 'Price per meter',
    cmp_size: 'Size',
    cmp_rooms: 'Bedrooms',
    cmp_baths: 'Bathrooms',
    cmp_finishing: 'Finishing',
    cmp_delivery: 'Delivery',
    cmp_type: 'Type',
    cmp_status: 'Status',
    cmp_note: 'Units with no data for a row show a dash instead of an invented number.',

    calc_title: 'Payment calculator',
    calc_sub: 'Try a down payment, term and interest rate to see the monthly installment. Estimates only, calculated on your device.',
    calc_price: 'Unit price (EGP)',
    calc_down: 'Down payment (%)',
    calc_years: 'Term (years)',
    calc_rate: 'Annual interest (%)',
    calc_monthly: 'Monthly installment',
    calc_down_amt: 'Down payment',
    calc_financed: 'Financed amount',
    calc_interest: 'Total interest',
    calc_total: 'Total paid',
    calc_bar_aria: 'Principal versus interest',
    calc_principal: 'Principal',
    calc_interest_s: 'Interest',
    calc_note: 'These are estimates, not an official offer. Numbers change with the bank or developer and the contract terms.',

    proj_title: 'Projects | Al-Taqwa Real Estate',
    proj_meta: 'New residential projects with starting prices, delivery dates and unit types.',
    proj_h1: 'New projects',
    proj_sub: 'Residential projects in the areas we work in, with starting price, delivery date and unit types.',
    proj_sample_note: 'The projects below are sample content (demo data) until the office adds its real projects.',
    proj_cta_t: 'Looking for a specific project?',
    proj_cta_b: 'Tell us the area and the budget and we will suggest the projects that fit.',
    proj_open: 'Project details',
    proj_area: 'Area',
    proj_from: 'Starting from',
    proj_delivery: 'Delivery',
    proj_types: 'Unit types',
    proj_unit_types: 'Unit types',
    proj_unit_type: 'Unit type',
    proj_amenities: 'Amenities and services',
    proj_interest: 'Register your interest',
    proj_send: 'Send my interest',
    proj_quick: 'Quick look',
    proj_cta_btn: 'Register your interest',
    proj_nf_t: 'This project does not exist',
    proj_nf_b: 'The link may be old or the project was removed. See the other projects.',
    proj_units_hint: 'Prices and sizes are indicative for this sample project; final details are confirmed with the office.',
    proj_all: 'All projects',
    proj_home_t: 'New projects',
    proj_home_b: 'Residential projects with delivery dates and payment plans.',
    project_title: 'Project details | Al-Taqwa Real Estate',
    project_meta: 'Project photos, amenities, unit types, and register your interest.',
    crumb_project: 'Project details',
    ph_msg_proj: 'For example: I want to know the payment plans',
    ok_project_lead: 'We got your request. We will call you on {phone} about {project}.',

    areas_title: 'Area guide | Al-Taqwa Real Estate',
    areas_meta: 'Every area we work in: description, average price per meter and what is nearby.',
    areas_h1: 'Area guide',
    areas_sub: 'Every area we work in: its description, the average price per meter from the units we list, and what is nearby.',
    areas_note: 'The average price per meter is calculated from the units we list in that area right now, not from the whole market.',
    areas_cta_t: 'An area that is not on the list?',
    areas_cta_b: 'Send us the area name and we will check what is available and get back to you.',
    areas_all: 'All areas',
    areas_home_t: 'Area guide',
    areas_home_b: 'Know the area before you decide: average price per meter and what is nearby.',
    area_title: 'Area guide | Al-Taqwa Real Estate',
    area_meta: 'Area description, average price per meter and the units available there.',
    crumb_area: 'Area guide',
    area_nf_t: 'This area does not exist',
    area_nf_b: 'The link may be old. See the full area guide.',
    area_nearby: 'Nearby',
    area_units_t: 'Units available in this area',
    area_units_b: 'The units we list in this area right now.',
    area_all_units: 'All units',
    area_no_units_t: 'No units listed in this area right now',
    area_no_units_b: 'Send your request and we will tell you as soon as a suitable unit comes in.',
    area_quick: 'Area numbers',
    area_avg_meter: 'Average price per meter',
    area_units: 'Units available',
    area_gov: 'Governorate',
    area_no_avg: 'No units listed',
    area_none_now: 'No units available right now',
    stat_areas: 'Areas',
    area_open: 'Area guide',

    acc_title: 'My account',
    acc_title_page: 'My account | Al-Taqwa Real Estate',
    acc_meta: 'Sign in, your saved units, and your inquiries in one place.',
    acc_sub: 'Sign in to keep your saved units and inquiries in one place. Without an account, saved units stay on this device.',
    acc_tab_login: 'Sign in',
    acc_tab_register: 'New account',
    acc_password: 'Password',
    acc_login_btn: 'Sign in',
    acc_login_hint: 'Sign in with the phone number and password you registered with.',
    acc_pass_hint: 'At least 6 letters or numbers.',
    acc_register_btn: 'Create account',
    acc_logout: 'Sign out',
    acc_favs: 'My saved units',
    acc_inquiries: 'My inquiries',
    acc_why: 'Why an account?',
    acc_why1: 'Your saved units follow your account on any device.',
    acc_why2: 'See every inquiry you sent and its status.',
    acc_why3: 'No account? Saved units stay on this device.',
    acc_no_favs: 'Nothing saved yet. Tap the heart on any unit and it appears here.',
    acc_no_inq: 'No inquiries recorded on this account yet.',
    acc_inq_unavailable: 'The inquiry history is not available until the server supports the clientInquiries action.',
    acc_welcome: 'Welcome',
    acc_fill_all: 'Enter your phone and password.',
    acc_api_missing: 'Client sign-in is not available on the server yet (the clientLogin action does not exist). Saved units still work on this device.',
    acc_api_missing_reg: 'Client registration is not available on the server yet (the clientRegister action does not exist). Saved units still work on this device.',
    acc_bad_login: 'Wrong phone or password.',
    acc_reg_fail: 'Registration failed. The number may already be registered.',
    acc_logged_out: 'Signed out',
    acc_short_pass: 'The password needs at least 6 characters.',

    view_aria: 'View mode',
    view_list: 'List',
    view_map: 'Map',
    label_price_cap: 'Maximum price',
    map_all_areas: 'All areas',
    map_any_price: 'Any price',
    map_under: 'Up to {v}',
    map_count: '{n} units on the map',
    map_count_one: '1 unit on the map',
    map_approx: 'Approximate location: the area center, not the exact unit.',
    map_approx_note: 'Locations are approximate: each unit sits at its area center, not at its exact address.',
    map_tiles_fail: 'The map cannot load right now (tiles unavailable). Here are the same units as a plain list.',
    map_load_fail: 'The map is unavailable right now (the map library did not load). Here are the same units as a plain list.',
    err_send_short: 'Sending failed. Try again or message us on WhatsApp.',
    err_no_target_short: 'Automatic sending is not configured yet. Message us on WhatsApp.',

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

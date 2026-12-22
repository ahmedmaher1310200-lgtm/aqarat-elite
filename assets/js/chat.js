/* ============================================================
  المساعد الذكي — شات الموقع
  ------------------------------------------------------------
  بيشتغل أوتوماتيك في كل الصفحات، وبس لو AI_CHAT_URL متظبط
  في ملف config.js. لو الرابط فاضي، الشات مش بيظهر خالص.

  المسؤوليات:
  - يسأل العميل ويجمع طلبه (الغرض، النوع، المكان، الميزانية، الغرف، الاسم، الرقم)
  - يعرض له أفضل 3 وحدات من بيانات الموقع مع الصور
  - يجهّز له رسالة واتساب جاهزة
  الذكاء نفسه شغال على السيرفر (n8n) — الملف ده واجهة بس.
  ============================================================ */
(function () {
 'use strict';

 var CFG = window.SITE_CONFIG || {};
 if (!CFG.AI_CHAT_URL) return;

 /* لغة الواجهة: عربي افتراضي، وإنجليزي لو الموقع نفسه إنجليزي */
 var LANG = (function () {
  try { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
 })();
 function L(ar, en) { return LANG === 'en' ? en : ar; }

 /* تبديل لغة الشات بعد ما الزائر يختار (من غير ما نلمس اتجاه الصفحة) */
 function applyLang(lang) {
  if (lang !== 'ar' && lang !== 'en') return;
  LANG = lang;
  try {
   if (el.panel) el.panel.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
   if (el.fab) { var fs = el.fab.querySelector('span'); if (fs) fs.textContent = L('مساعد ذكي', 'Assistant'); }
   if (el.panel) {
    var hb = el.panel.querySelector('.chat-head__txt b');
    if (hb) hb.textContent = L('مساعد المكتب', 'Office assistant');
    var foot = el.panel.querySelector('.chat-foot');
    if (foot) foot.textContent = L('ردود آلية — لو محتاج حد من الفريق كلّمنا على واتساب', 'Automated replies — need a human? Message us on WhatsApp');
   }
   if (el.input) el.input.placeholder = L('اكتب سؤالك هنا…', 'Type your question…');
   if (el.reset) { el.reset.title = L('محادثة جديدة', 'New chat'); el.reset.setAttribute('aria-label', el.reset.title); }
   if (el.close) { el.close.title = L('إغلاق', 'Close'); el.close.setAttribute('aria-label', el.close.title); }
  } catch (e) {}
 }

 var STORE = 're_ai_chat_v2';
 var SIDKEY = 're_ai_sid';
 var state = { msgs: [], slots: {}, done: false, busy: false, waText: '', await: '', limited: false };
 var el = {};
 var ctx = { code: '', title: '' };

 /* ---------- أدوات ---------- */
 function esc(s) {
  return String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
 }
 function linkify(safe) {
  return safe.replace(/(https?:\/\/[^\s<"]+)/g, function (u) {
   return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>';
  });
 }
 function digits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
 function waLink(text) {
  var n = String(CFG.WHATSAPP || '').replace(/\D/g, '');
  return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
 }
 function money(n) {
  n = Number(digits(n)) || 0;
  return new Intl.NumberFormat('en-US').format(Math.round(n));
 }
 function priceLabel(l) {
  if (window.RE && typeof window.RE.priceLabel === 'function') { try { return window.RE.priceLabel(l); } catch (e) {} }
  return money(l.price) + ' ج.م';
 }
 function listingUrl(code) { return 'listing.html?code=' + encodeURIComponent(code); }

 function listings() {
  if (window.RE && typeof window.RE.listings === 'function') {
   var a = window.RE.listings();
   if (a && a.length) return a;
  }
  return window.SAMPLE_LISTINGS || [];
 }
 function digest() {
  /* بنبعت للمساعد الوحدات المتاحة بس (مش المحجوز ولا المباع)،
     ومفيش أي وحدات إيجار عشان الإيجار اتشال من الموقع بالكامل */
  return listings().filter(function (l) {
   var st = String(l.status || '').trim();
   var rent = String(l.purpose || '').indexOf('إيجار') > -1;
   return st === 'متاح' && !rent;
  }).slice(0, 60).map(function (l) {
   return {
    code: l.code, title: l.title, type: l.type,
    gov: l.governorate, area: l.area, price: l.price,
    size: l.size, rooms: l.rooms, image: l.image || '',
    installment: l.installment || 0, downpayment: l.downpayment || 0
   };
  });
 }
 /* الجلسة: uuid واحد لكل زيارة، محفوظ في sessionStorage */
 var SIDKEY_SS = 're_chat_sid';
 function uuid() {
  try {
   if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  } catch (e) {}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
   var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
   return v.toString(16);
  });
 }
 function sid() {
  try {
   var v = sessionStorage.getItem(SIDKEY_SS);
   if (v) return v;
   v = uuid();
   sessionStorage.setItem(SIDKEY_SS, v);
   return v;
  } catch (e) { return uuid(); }
 }
function save() {
  try {
   localStorage.setItem(STORE, JSON.stringify({
    msgs: state.msgs.slice(-40), slots: state.slots, done: state.done, waText: state.waText,
    limited: !!state.limited
   }));
  } catch (e) {}
 }
 function load() {
  try {
   var raw = localStorage.getItem(STORE);
   if (!raw) return false;
   var d = JSON.parse(raw);
   if (!d || !d.msgs || !d.msgs.length) return false;
   state.msgs = d.msgs; state.slots = d.slots || {}; state.done = !!d.done; state.waText = d.waText || '';
   return true;
  } catch (e) { return false; }
 }

 /* ---------- بناء الواجهة ---------- */
 function build() {
  var wrap = document.createElement('div');
  wrap.className = 'chat-widget';
  wrap.innerHTML = '' +
   '<div class="chat-teaser" id="chat-teaser" hidden>' +
    '<button class="chat-teaser__x" type="button" id="chat-teaser-x" aria-label="' + L('إغلاق', 'Dismiss') + '">' +
     '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.6 3.5 8 6.9l3.4-3.4 1.1 1.1L9.1 8l3.4 3.4-1.1 1.1L8 9.1l-3.4 3.4-1.1-1.1L6.9 8 3.5 4.6z"/></svg>' +
    '</button>' +
    '<button class="chat-teaser__body" type="button" id="chat-teaser-open">' +
     '<b>' + L('اسألني عن أي وحدة', 'Ask me about any unit') + '</b>' +
     '<span>' + L('أنا مساعد المكتب — بدور لك على الوحدة المناسبة.', 'I am the office assistant — I will find the right unit for you.') + '</span>' +
    '</button>' +
   '</div>' +
   '<button class="chat-fab" id="chat-fab" type="button" aria-expanded="false" aria-controls="chat-panel" aria-label="' + L('مساعد المكتب', 'Office assistant') + '">' +
    '<svg class="chat-fab__ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
     '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.6 9.6 0 0 1-2.6-.4L4 21l1.5-4.3A8.3 8.3 0 0 1 3.6 11.5 8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/>' +
    '</svg>' +
    '<span class="chat-fab__lbl">' + L('مساعد ذكي', 'Assistant') + '</span>' +
   '</button>' +
   '<section class="chat-panel" id="chat-panel" aria-hidden="true" aria-label="المساعد الذكي" hidden>' +
    '<header class="chat-head">' +
     '<span class="chat-head__ava" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3"/><rect x="4" y="6" width="16" height="12" rx="4"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/></svg>' +
     '</span>' +
     '<span class="chat-head__txt"><b>' + L('مساعد المكتب', 'Office assistant') + '</b><small data-brand></small></span>' +
     '<button class="chat-head__btn" type="button" id="chat-reset" title="' + L('محادثة جديدة', 'New chat') + '" aria-label="' + L('محادثة جديدة', 'New chat') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>' +
     '</button>' +
     '<button class="chat-head__btn" type="button" id="chat-close" title="' + L('إغلاق', 'Close') + '" aria-label="' + L('إغلاق', 'Close') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
     '</button>' +
    '</header>' +
    '<div class="chat-body" id="chat-body" role="log" aria-live="polite"></div>' +
    '<div class="chat-chips" id="chat-chips"></div>' +
    '<form class="chat-form" id="chat-form">' +
     '<textarea class="chat-input" id="chat-input" rows="1" maxlength="600" placeholder="' + L('اكتب سؤالك هنا…', 'Type your question…') + '" aria-label="' + L('رسالتك', 'Your message') + '"></textarea>' +
     '<button class="chat-send" type="submit" aria-label="' + L('إرسال', 'Send') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
     '</button>' +
    '</form>' +
    '<div class="chat-foot">' + L('ردود آلية — لو محتاج حد من الفريق كلّمنا على واتساب', 'Automated replies — need a human? Message us on WhatsApp') + '</div>' +
   '</section>';
  document.body.appendChild(wrap);

  /* المكان: تحت شمال في العربي، وتحت يمين في الإنجليزي */
  if (!document.getElementById('chat-side-fix')) {
   var fix = document.createElement('style');
   fix.id = 'chat-side-fix';
   fix.textContent =
    '.chat-widget{inset-inline-start:auto;inset-inline-end:auto;left:16px;right:auto}' +
    '[dir=ltr] .chat-widget{left:auto;right:16px}' +
    '@media (min-width:761px){.chat-panel{inset-inline-start:auto;inset-inline-end:auto;left:16px}' +
     '[dir=ltr] .chat-panel{left:auto;right:16px}}' +
    '[dir=ltr] .chat-teaser{left:auto;right:0}' +
    '[dir=ltr] .chat-teaser__x{right:auto;left:6px}' +
    '.chat-fab{width:58px;height:58px;min-width:58px;border-radius:50%;padding:0;display:grid;place-items:center;background:#142943;color:#E6A52E;border:1px solid rgba(230,165,46,.35);box-shadow:0 12px 26px rgba(20,41,67,.32)}' +
    '.chat-fab:hover{background:#1D3859;color:#E6A52E}' +
    '.chat-fab .chat-fab__ico{width:26px;height:26px}' +
    '.chat-fab .chat-fab__lbl{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.chat-fab.is-pulse::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid rgba(230,165,46,.55);animation:chatPulse 2.2s ease-out infinite;pointer-events:none}' +
    '@keyframes chatPulse{0%{transform:scale(.86);opacity:.85}70%{transform:scale(1.18);opacity:0}100%{opacity:0}}' +
    '.chat-teaser{position:absolute;bottom:70px;left:0;right:auto;width:250px;max-width:calc(100vw - 40px);background:#fff;border:1px solid #E5EAF2;border-radius:16px;box-shadow:0 16px 34px rgba(20,41,67,.16);padding:12px 14px;text-align:start}' +
    '.chat-teaser[hidden]{display:none}' +
    '.chat-teaser__body{display:block;width:100%;background:none;border:0;padding:0;font-family:inherit;text-align:start;cursor:pointer}' +
    '.chat-teaser__body b{display:block;font-size:.92rem;color:#142943;margin-bottom:3px;padding-inline-start:20px}' +
    '.chat-teaser__body span{display:block;font-size:.8rem;color:#738096;line-height:1.6}' +
    '.chat-teaser__x{position:absolute;top:6px;right:6px;width:22px;height:22px;border:0;border-radius:50%;background:#F5F7FB;color:#738096;display:grid;place-items:center;cursor:pointer;padding:0}' +
    '.chat-teaser__x svg{width:12px;height:12px}' +
    '.chat-head__txt b,.chat-head__txt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.chat-quick{margin-top:8px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px 12px}' +
    '.chat-quick__t{font-size:.8rem;font-weight:700;color:var(--muted);margin-bottom:8px}' +
    '.chat-quick__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px}' +
    '.chat-quick__grid button{font-family:inherit;font-size:.84rem;font-weight:700;cursor:pointer;color:#142943;background:#FDF4E1;border:1px solid #F3E4C4;border-radius:10px;padding:10px 8px;text-align:center;line-height:1.4}' +
    '.chat-quick__grid button:hover{background:#F9E7C4;border-color:#E6A52E}' +
    '.chat-quick__grid button.is-custom{grid-column:1/-1;background:#fff;border-style:dashed;color:var(--muted);font-weight:600}' +
    '.chat-quick__grid button.is-extra{grid-column:1/-1;background:#F5F7FB;border-color:#E5EAF2;color:var(--muted);font-weight:600;font-size:.79rem;padding:8px}' +
        '.chat-panel[dir=ltr] .chat-send svg{transform:none}';
   document.head.appendChild(fix);
  }

  el.wrap = wrap;
  el.fab = wrap.querySelector('#chat-fab');
  el.teaser = wrap.querySelector('#chat-teaser');
  if (el.fab) el.fab.classList.add('is-pulse');
  setTimeout(function () { if (el.fab) el.fab.classList.remove('is-pulse'); }, 9000);
  var hideTeaser = function () {
   if (!el.teaser) return;
   el.teaser.hidden = true;
   try { sessionStorage.setItem('re_chat_teaser', '1'); } catch (e) {}
  };
  el._hideTeaser = hideTeaser;
  try {
   var skipPage = document.getElementById('map-panel') || document.body.getAttribute('data-page') === 'listings';
   if (el.teaser && !skipPage && !sessionStorage.getItem('re_chat_teaser')) {
    setTimeout(function () {
     if (el.panel && !el.panel.hidden) return;
     el.teaser.hidden = false;
     /* بتظهر مرة واحدة وبعد 6 ثواني بترجع زرار دائري */
     var t = setTimeout(hideTeaser, 6000);
     var early = function () { clearTimeout(t); hideTeaser(); };
     window.addEventListener('scroll', early, { once: true, passive: true });
     document.addEventListener('pointerdown', early, { once: true });
     document.addEventListener('keydown', early, { once: true });
    }, 2200);
   }
  } catch (e) {}
  el.panel = wrap.querySelector('#chat-panel');
  el.body = wrap.querySelector('#chat-body');

  /* لو صورة الوحدة في الكارت مش موجودة أو رابطها واقع، بنحط الصورة البديلة بدالها */
  el.body.addEventListener('error', function (e) {
   var im = e.target;
   if (!im || im.tagName !== 'IMG' || !im.classList || !im.classList.contains('chat-rec__img')) return;
   var holder = document.createElement('span');
   holder.className = 'chat-rec__img chat-rec__img--ph';
   holder.setAttribute('aria-hidden', 'true');
   holder.innerHTML = PH_ICON.replace(/^<span[^>]*>|<\/span>$/g, '');
   if (im.parentNode) im.parentNode.replaceChild(holder, im);
  }, true);
  el.chips = wrap.querySelector('#chat-chips');
  el.form = wrap.querySelector('#chat-form');
  el.input = wrap.querySelector('#chat-input');
  el.close = wrap.querySelector('#chat-close');
  el.reset = wrap.querySelector('#chat-reset');

  wrap.querySelectorAll('[data-brand]').forEach(function (n) { n.textContent = CFG.BRAND || ''; });

  el.fab.addEventListener('click', function () { toggle(true); });
  el.close.addEventListener('click', function () { toggle(false); });
  el.reset.addEventListener('click', function () {
   state = { msgs: [], slots: {}, done: false, busy: false, waText: '', await: '', limited: false };
   try { localStorage.removeItem(STORE); localStorage.removeItem(SIDKEY); } catch (e) {}
   greet(); render();
  });
  el.form.addEventListener('submit', function (e) {
   e.preventDefault();
   var t = el.input.value;
   el.input.value = '';
   autosize();
   send(t);
  });
  el.input.addEventListener('keydown', function (e) {
   if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    el.form.dispatchEvent(new Event('submit', { cancelable: true }));
   }
  });
  el.input.addEventListener('input', autosize);
  el.body.addEventListener('click', function (e) {
   var b = e.target.closest('[data-quick]');
   if (b) {
    if (b.getAttribute('data-q-field') === 'lang') applyLang(b.getAttribute('data-quick'));
    send(b.getAttribute('data-q-label'), {
     field: b.getAttribute('data-q-field'),
     value: b.getAttribute('data-quick'),
     label: b.getAttribute('data-q-label')
    });
    return;
   }
   var c = e.target.closest('[data-q-custom]');
   if (c) {
    state.await = c.getAttribute('data-q-custom');
    el.input.placeholder = L('اكتب إجابتك هنا…', 'Type your answer…');
    el.input.focus();
   }
  });
  el.chips.addEventListener('click', function (e) {
   var b = e.target.closest('button[data-chip]');
   if (b) send(b.getAttribute('data-chip'));
  });
  if (el.teaser) {
   var tx = wrap.querySelector('#chat-teaser-x');
   var to = wrap.querySelector('#chat-teaser-open');
   if (tx) tx.addEventListener('click', function (e) { e.stopPropagation(); hideTeaser(); });
   if (to) to.addEventListener('click', function () { hideTeaser(); toggle(true); });
   el.teaser._hide = hideTeaser;
  }
  document.addEventListener('keydown', function (e) {
   if (e.key === 'Escape' && !el.panel.hidden) toggle(false);
  });
  /* أي عنصر في الصفحة عليه data-chat-open بيفتح المساعد */
  document.addEventListener('click', function (e) {
   var b = e.target.closest ? e.target.closest('[data-chat-open]') : null;
   if (!b) return;
   e.preventDefault();
   toggle(true);
  });
 }

 function autosize() {
  el.input.style.height = 'auto';
  el.input.style.height = Math.min(el.input.scrollHeight, 120) + 'px';
 }

 function toggle(open) {
  el.panel.hidden = !open;
  el.panel.setAttribute('aria-hidden', String(!open));
  el.fab.setAttribute('aria-expanded', String(open));
  el.wrap.classList.toggle('is-open', open);
  if (open && el.teaser) {
   el.teaser.hidden = true;
   try { sessionStorage.setItem('re_chat_teaser', '1'); } catch (e) {}
  }
  if (open) {
   if (!state.msgs.length) greet();
   if (ctx.intro) { state.msgs.push(ctx.intro); ctx.intro = null; save(); }
   render();
   setTimeout(function () { el.input.focus(); }, 60);
  }
 }

 /* ---------- الرسايل ---------- */
 function greet() {
  state.msgs.push({
   role: 'bot',
   text: 'أهلًا بيك. اختار اللغة اللي تحب نكمل بيها.\nWelcome. Choose your language.',
   quick: {
    field: 'lang',
    title: '',
    options: [{ label: 'عربي', value: 'ar' }, { label: 'English', value: 'en' }],
    custom: false
   }
  });
  save();
 }

 function addMsg(m) { state.msgs.push(m); save(); render(); }

 function setTyping(on) {
  var t = el.body.querySelector('.chat-typing');
  if (on && !t) {
   t = document.createElement('div');
   t.className = 'chat-typing';
   t.innerHTML = '<span></span><span></span><span></span>';
   el.body.appendChild(t);
   scroll();
  } else if (!on && t) { t.remove(); }
 }

 function scroll() {
  var toBottom = function () { el.body.scrollTop = el.body.scrollHeight; };
  toBottom();
  requestAnimationFrame(toBottom);
  setTimeout(toBottom, 80);
 }

 /* صورة بديلة جاهزة: بتتحط لو الوحدة ملهاش صورة أو رابط الصورة واقع */
 var PH_ICON = '<span class="chat-rec__img chat-rec__img--ph" aria-hidden="true">' +
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>' +
  '</span>';

 function recCard(r) {
  var l = listings().filter(function (x) { return x.code === r.code; })[0] || r;
  var img = (l.images && l.images.length) ? l.images[0] : (l.image || '');
  var media = img
   ? '<img class="chat-rec__img" src="' + esc(img) + '" alt="" onload="this.closest(\'.chat-body\') && (this.closest(\'.chat-body\').scrollTop = this.closest(\'.chat-body\').scrollHeight)">'
   : PH_ICON;
  var meta = [];
  if (l.size) meta.push(money(l.size) + ' م²');
  if (l.rooms) meta.push(money(l.rooms) + ' غرف');
  if (l.area) meta.push(l.area);
  return '' +
   '<a class="chat-rec" href="' + esc(listingUrl(r.code)) + '">' +
    media +
    '<span class="chat-rec__body">' +
     '<b class="chat-rec__title">' + esc(l.title || r.title || r.code) + '</b>' +
     '<span class="chat-rec__price">' + esc(priceLabel(l)) + '</span>' +
     (meta.length ? '<span class="chat-rec__meta">' + esc(meta.join(' • ')) + '</span>' : '') +
     (r.why ? '<em class="chat-rec__why">' + esc(r.why) + '</em>' : '') +
    '</span>' +
   '</a>';
 }

 /* كارت وحدة جاي من السيرفر: {code,title,area,price,size,rooms,img} */
 function aiCard(c) {
  if (!c) return '';
  if (RENT_RE.test(String(c.title || '') + ' ' + String(c.area || ''))) return '';
  var img = c.img || '';
  var media = img
   ? '<img class="chat-rec__img" src="' + esc(img) + '" alt="" loading="lazy" decoding="async">'
   : PH_ICON;
  var meta = [];
  if (c.area) meta.push(c.area);
  if (c.size) meta.push(money(c.size) + ' م²');
  if (c.rooms) meta.push(money(c.rooms) + ' ' + L('غرف', 'rooms'));
  return '<a class="chat-rec" href="' + esc(listingUrl(c.code)) + '">' + media +
   '<span class="chat-rec__body">' +
    '<b class="chat-rec__title">' + esc(c.title || c.code) + '</b>' +
    (c.price != null ? '<span class="chat-rec__price">' + esc(money(c.price)) + ' ' + L('ج.م', 'EGP') + '</span>' : '') +
    (meta.length ? '<span class="chat-rec__meta">' + esc(meta.join(' • ')) + '</span>' : '') +
   '</span></a>';
 }

 function bubble(m) {
  var out = document.createElement('div');
  out.className = 'chat-msg ' + (m.role === 'user' ? 'is-user' : 'is-bot') + (m.kind === 'err' ? ' is-err' : '');
  var html = '<div class="chat-msg__text">' + linkify(esc(m.text)).replace(/\n/g, '<br>') + '</div>';
  if (m.recs && m.recs.length) {
   html += '<div class="chat-recs">' + m.recs.map(recCard).join('') + '</div>';
  }
  if (m.cards && m.cards.length) {
   var cardsHtml = m.cards.map(aiCard).join('');
   if (cardsHtml) html += '<div class="chat-recs">' + cardsHtml + '</div>';
  }
  if (m.quick && m.quick.options) {
   var q = m.quick;
   html += '<div class="chat-quick">' +
    (q.title ? '<div class="chat-quick__t">' + esc(q.title) + '</div>' : '') +
    '<div class="chat-quick__grid">' +
    q.options.map(function (o) {
     return '<button type="button" data-quick="' + esc(o.value) + '" data-q-field="' + esc(o.field || q.field) + '" data-q-label="' + esc(o.label) + '">' + esc(o.label) + '</button>';
    }).join('') +
    (q.custom ? '<button type="button" class="is-custom" data-q-custom="' + esc(q.field) + '">' + L('اكتب بنفسي', 'Type my own') + '</button>' : '') +
    (q.extra && q.extra.length ? q.extra.map(function (o) {
     return '<button type="button" class="is-extra" data-quick="' + esc(o.value) + '" data-q-field="' + esc(o.field || q.field) + '" data-q-label="' + esc(o.label) + '">' + esc(o.label) + '</button>';
    }).join('') : '') +
    '</div></div>';
  }
  if (m.waText) {
   html += '<a class="chat-wa" href="' + esc(waLink(m.waText)) + '" target="_blank" rel="noopener">' +
    '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.1-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/></svg>' +
    L('ابعت الطلب على واتساب', 'Send request on WhatsApp') + '</a>';
  }
  out.innerHTML = html;
  el.body.appendChild(out);
  scroll();
  return out;
 }

 function render() {
  el.body.innerHTML = '';
  state.msgs.forEach(bubble);
  var last = state.msgs[state.msgs.length - 1];
  var chips = (last && last.role === 'bot' && last.chips && !state.busy) ? last.chips : [];
  el.chips.innerHTML = chips.map(function (c) {
   return '<button type="button" data-chip="' + esc(c) + '">' + esc(c) + '</button>';
  }).join('');
  el.chips.hidden = !chips.length;
  el.input.disabled = state.busy || state.limited;
  if (state.limited) el.input.placeholder = L('وصلت لحد الرسايل في الجلسة دي — كلمنا على واتساب.', 'You reached this session\'s message limit — message us on WhatsApp.');
  scroll();
  setTimeout(scroll, 220);
 }

 /* طلب واحد للمساعد: بيرجع Promise بالرد، وبيفشل لو اتأخر أو حصل خطأ */
 function requestOnce(body) {
  return new Promise(function (resolve, reject) {
   /* مهلة قصوى 25 ثانية للمحاولة الواحدة: لو السيرفر اتأخر، بنقطع الطلب */
   var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
   var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 25000) : null;
   fetch(CFG.AI_CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    signal: ctrl ? ctrl.signal : undefined
   }).then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
   }).then(function (d) {
    if (timer) clearTimeout(timer);
    resolve(d);
   }, function (err) {
    if (timer) clearTimeout(timer);
    reject(err);
   });
  });
 }

 /* ---------- الإرسال ---------- */
 function send(text, pick) {
  text = String(text || '').trim();
  if (!text || state.busy) return;
  if (!pick && state.await) {
   pick = { field: state.await, value: text, label: text };
  }
  state.await = '';
  el.input.placeholder = L('اكتب سؤالك هنا…', 'Type your question…');
  state.busy = true;
  addMsg({ role: 'user', text: text });
  setTyping(true);
  render();

  var hist = state.msgs
  .filter(function (m) { return m.role === 'user' || (m.role === 'bot' && !m.kind); })
  .map(function (m) { return { role: m.role === 'user' ? 'user' : 'assistant', text: m.text }; });
  var lim = Math.min(Number(CFG.AI_HISTORY_LIMIT) || 12, 12);
  var body = {
   action: 'aiChat',
   mode: 'public',
   sessionId: sid(),
   message: text,
   history: hist.slice(0, -1).slice(-lim)
  };

  /* محاولة أولى، ولو فشلت أو اتأخرت: محاولة تانية صامتة (مرة واحدة بس) قبل زرار واتساب */
  var trySend = function (n) {
   return requestOnce(body).catch(function (err) {
    if (n >= 2) throw err;
    return new Promise(function (r) { setTimeout(r, 700); }).then(function () { return trySend(n + 1); });
   });
  };

  trySend(1).then(function (d) {
   if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = {}; } }
   d = d || {};

   /* فشل من السيرفر: رسالة عربية واضحة، وحد الرسايل بيقفل الإدخال */
   if (d.ok === false) {
    var emsg = String(d.error || '').trim();
    var limited = /حد|الحد|كثير|limit|rate/i.test(emsg);
    if (!emsg) emsg = L('معلش، حصلت مشكلة في المساعد. جرّب تاني أو كلّمنا على واتساب.',
                       'Something went wrong with the assistant. Try again or message us on WhatsApp.');
    addMsg({ role: 'bot', kind: 'err', text: emsg, waText: 'مرحبًا، عايز أستفسر عن وحدات متاحة عندكم.' });
    if (limited) { state.limited = true; save(); }
    return;
   }

   var lead = !!(d.action && d.action.type === 'lead_created');
   var cards = Array.isArray(d.cards) ? d.cards : [];
   var reply = String(d.reply || '').trim();
   if (!reply && !cards.length) reply = L('معلش، مفهمتش. ممكن تعيد السؤال بطريقة تانية؟',
                                          'Sorry, I did not get that. Could you ask again another way?');
   if (lead) state.done = true;
   state.await = '';
   addMsg({
    role: 'bot',
    text: reply,
    cards: cards,
    waText: lead ? 'مرحبًا، سجلت اهتمامي على الموقع وعايز أكمل مع المكتب.' : ''
   });
   if (lead || d.done) { state.done = true; el.chips.hidden = true; }
  }).catch(function () {
   addMsg({
    role: 'bot',
    kind: 'err',
    text: L('مش قادر أوصل للمساعد دلوقتي. جرّب تاني بعد شوية، أو كلّمنا على واتساب على طول.',
        'I cannot reach the assistant right now. Try again in a moment, or message us on WhatsApp.'),
    waText: 'مرحبًا، عايز أستفسر عن وحدات متاحة عندكم.'
   });
  }).then(function () {
   state.busy = false;
   setTyping(false);
   render();
  });
 }

 /* ---------- حاجز الإيجار ---------- */
 /* الإيجار اتشال من الموقع، فلو رد السيرفر فيه اختيار أو سؤال عن الإيجار بنشيله */
 var RENT_RE = /إيجار|للإيجار|ايجار|rent/i;
 function stripRent(m) {
  if (!m) return m;
  if (m.quick && m.quick.options && m.quick.options.length) {
   m.quick.options = m.quick.options.filter(function (o) {
    return !RENT_RE.test(String(o.label || '') + ' ' + String(o.value || ''));
   });
   if (!m.quick.options.length) m.quick = null;
  }
  if (Array.isArray(m.chips)) {
   m.chips = m.chips.filter(function (c) { return !RENT_RE.test(String(c)); });
  }
  if (typeof m.text === 'string' && RENT_RE.test(m.text)) {
   m.text = m.text
    .replace(/[^\n]*للبيع ولا للإيجار[؟?]?/g, 'تحب أدور لك على وحدة مناسبة؟')
    .replace(/[^\n]*البيع أو الإيجار[؟?]?/g, 'تحب أدور لك على وحدة مناسبة؟')
    .replace(/\s{2,}/g, ' ')
    .trim();
  }
  return m;
 }

 /* ---------- التشغيل ---------- */
 /* رسالة "بصيت على الوحدة دي": بتظهر بعد سؤال اللغة عشان اللغة تفضل أول سؤال */
 function addIntro() {
  if (!ctx.title) return;
  var already = state.msgs.some(function (m) { return m.text && m.text.indexOf(ctx.title) >= 0; });
  if (already) return;
  var intro = {
   role: 'bot',
   text: L('شفت إن حضرتك بصيت على: ' + ctx.title + '. تحب أقولك على بدائل قريبة منها، ولا ندردش عن اللي بتدور عليه؟',
          'I see you were looking at: ' + ctx.title + '. Would you like similar options, or shall we talk about what you need?'),
   chips: LANG === 'en'
    ? ['Similar units', 'I am looking for something else']
    : ['بدائل قريبة', 'أنا بدور على حاجة تانية']
  };
  if (state.msgs.length) { state.msgs.push(intro); save(); render(); }
  else { ctx.intro = intro; }
 }

 function boot() {
  var p = new URLSearchParams(location.search);
  ctx.code = p.get('code') || '';
  if (ctx.code) {
   var l = listings().filter(function (x) { return String(x.code) === ctx.code; })[0];
   if (l) ctx.title = l.title;
  }
  build();
  if (load()) {
   if (state.slots && state.slots.lang) applyLang(state.slots.lang);
   render();
  }
  if (!ctx.title && ctx.code) {
   /* الوحدات بتوصل بعد الشات بشوية، فبنستنى لحد ما تتحمّل */
   var tries = 0;
   var iv = setInterval(function () {
    var f = listings().filter(function (x) { return String(x.code) === ctx.code; })[0];
    if (f) { ctx.title = f.title; clearInterval(iv); addIntro(); }
    else if (++tries > 40) { clearInterval(iv); }
   }, 250);
  } else {
   addIntro();
  }
 }

 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
 else boot();
})();

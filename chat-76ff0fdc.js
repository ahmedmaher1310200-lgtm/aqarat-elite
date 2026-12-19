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
 var state = { msgs: [], slots: {}, done: false, busy: false, waText: '', await: '' };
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
  return money(l.price) + ' ج.م' + (l.period === 'شهري' ? ' / شهر' : '');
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
  return listings().slice(0, 60).map(function (l) {
   return {
    code: l.code, title: l.title, type: l.type, purpose: l.purpose,
    gov: l.governorate, area: l.area, price: l.price, period: l.period,
    size: l.size, rooms: l.rooms, image: l.image || '',
    installment: l.installment || 0, down: l.down_payment || 0
   };
  });
 }
 function sid() {
  try {
   var v = sessionStorage.getItem(SIDKEY);
   if (v) return v;
   v = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
   sessionStorage.setItem(SIDKEY, v);
   return v;
  } catch (e) { return 's' + Date.now().toString(36); }
 }
 function save() {
  try {
   sessionStorage.setItem(STORE, JSON.stringify({
    msgs: state.msgs.slice(-40), slots: state.slots, done: state.done, waText: state.waText
   }));
  } catch (e) {}
 }
 function load() {
  try {
   var raw = sessionStorage.getItem(STORE);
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
   '<button class="chat-fab" id="chat-fab" type="button" aria-expanded="false" aria-controls="chat-panel">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
     '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.6 9.6 0 0 1-2.6-.4L4 21l1.5-4.3A8.3 8.3 0 0 1 3.6 11.5 8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/>' +
    '</svg>' +
    '<span>' + L('مساعد ذكي', 'Assistant') + '</span>' +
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
    '.chat-widget{inset-inline-start:auto;inset-inline-end:auto;left:18px}' +
    '@media (min-width:761px){.chat-panel{inset-inline-start:auto;inset-inline-end:auto;left:18px}}' +
    '.chat-head__txt b,.chat-head__txt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.chat-quick{margin-top:8px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px 12px}' +
    '.chat-quick__t{font-size:.8rem;font-weight:700;color:var(--ink-soft);margin-bottom:8px}' +
    '.chat-quick__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px}' +
    '.chat-quick__grid button{font-family:inherit;font-size:.84rem;font-weight:700;cursor:pointer;color:var(--brand-dark);background:#f4faf7;border:1px solid #cfe0da;border-radius:10px;padding:10px 8px;text-align:center;line-height:1.4}' +
    '.chat-quick__grid button:hover{background:#e6f3ee;border-color:var(--brand-2)}' +
    '.chat-quick__grid button.is-custom{grid-column:1/-1;background:#fff;border-style:dashed;color:var(--ink-soft);font-weight:600}' +
    '.chat-quick__grid button.is-extra{grid-column:1/-1;background:#f7f9fb;border-color:#e1e7ec;color:var(--ink-soft);font-weight:600;font-size:.79rem;padding:8px}' +
        '.chat-panel[dir=ltr] .chat-send svg{transform:none}';
   document.head.appendChild(fix);
  }

  el.wrap = wrap;
  el.fab = wrap.querySelector('#chat-fab');
  el.panel = wrap.querySelector('#chat-panel');
  el.body = wrap.querySelector('#chat-body');
  el.chips = wrap.querySelector('#chat-chips');
  el.form = wrap.querySelector('#chat-form');
  el.input = wrap.querySelector('#chat-input');
  el.close = wrap.querySelector('#chat-close');
  el.reset = wrap.querySelector('#chat-reset');

  wrap.querySelectorAll('[data-brand]').forEach(function (n) { n.textContent = CFG.BRAND || ''; });

  el.fab.addEventListener('click', function () { toggle(true); });
  el.close.addEventListener('click', function () { toggle(false); });
  el.reset.addEventListener('click', function () {
   state = { msgs: [], slots: {}, done: false, busy: false, waText: '', await: '' };
   try { sessionStorage.removeItem(STORE); sessionStorage.removeItem(SIDKEY); } catch (e) {}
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
  document.addEventListener('keydown', function (e) {
   if (e.key === 'Escape' && !el.panel.hidden) toggle(false);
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
  if (open) {
   if (!state.msgs.length) greet();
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

 function recCard(r) {
  var l = listings().filter(function (x) { return x.code === r.code; })[0] || r;
  var img = l.image || '';
  var media = img
   ? '<img class="chat-rec__img" src="' + esc(img) + '" alt="" onload="this.closest(\'.chat-body\') && (this.closest(\'.chat-body\').scrollTop = this.closest(\'.chat-body\').scrollHeight)">'
   : '<span class="chat-rec__img chat-rec__img--ph" aria-hidden="true">' +
     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>' +
    '</span>';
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

 function bubble(m) {
  var out = document.createElement('div');
  out.className = 'chat-msg ' + (m.role === 'user' ? 'is-user' : 'is-bot') + (m.kind === 'err' ? ' is-err' : '');
  var html = '<div class="chat-msg__text">' + linkify(esc(m.text)).replace(/\n/g, '<br>') + '</div>';
  if (m.recs && m.recs.length) {
   html += '<div class="chat-recs">' + m.recs.map(recCard).join('') + '</div>';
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
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1.6-.1-3.2-1a11 11 0 0 1-4-3.9c-.6-1-.6-1.8-.5-2.2.1-.4.6-1 1-1.1h.7c.2 0.4 0.6.5l.7 1.6c.1.2 0.4-.1.5l-.4.5c-.1.1-.2.3-.1.5.2.4.9 1.4 1.9 2.9.5 1.3.6 1.5.5l.6-.6c.1-.2.3-.2.5-.1l1.6.8c.3.1.4.3.4.5s0.7-.2 1Z"/></svg>' +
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
  el.input.disabled = state.busy;
  scroll();
  setTimeout(scroll, 220);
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
  .map(function (m) { return { role: m.role === 'user' ? 'user' : 'assistant', content: m.text }; });
  var lim = Number(CFG.AI_HISTORY_LIMIT) || 12;
  var body = {
   session_id: sid(),
   message: text,
   history: hist.slice(0, -1).slice(-lim),
   slots: state.slots,
   listings: digest(),
   page: location.pathname,
   listing_code: ctx.code,
   listing_title: ctx.title,
   pick: pick || null,
   lang: LANG
  };

  /* مهلة قصوى 25 ثانية: لو السيرفر اتأخر، بنقطع الطلب ونعرض زرار واتساب */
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
   if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = {}; } }
   d = d || {};
   if (d.setup) {
    addMsg({ role: 'bot', kind: 'err', text: d.reply || 'المساعد مش متظبط لسه. كلمنا على واتساب.' });
    return;
   }
   state.slots = d.slots || state.slots;
   state.done = !!d.done;
   if (d.done && d.wa_text) state.waText = d.wa_text;
   addMsg({
    role: 'bot',
    text: d.reply || 'معلش، مفهمتش. ممكن تعيد تاني؟',
    recs: Array.isArray(d.recommendations) ? d.recommendations : [],
    chips: Array.isArray(d.chips) ? d.chips : [],
    quick: d.quick || null,
    waText: (d.done && d.wa_text) ? d.wa_text : ''
   });
   if (d.done) el.chips.hidden = true;
  }).catch(function () {
   addMsg({
    role: 'bot',
    kind: 'err',
    text: L('مش قادر أوصل للمساعد دلوقتي. جرّب تاني بعد شوية، أو كلّمنا على واتساب على طول.',
        'I cannot reach the assistant right now. Try again in a moment, or message us on WhatsApp.'),
    waText: 'مرحبًا، عايز أستفسر عن وحدات متاحة عندكم.'
   });
  }).then(function () {
   if (timer) clearTimeout(timer);
   state.busy = false;
   setTyping(false);
   render();
  });
 }

 /* ---------- التشغيل ---------- */
 function boot() {
  var p = new URLSearchParams(location.search);
  ctx.code = p.get('code') || '';
  if (ctx.code) {
   var l = listings().filter(function (x) { return x.code === ctx.code; })[0];
   if (l) ctx.title = l.title;
  }
  build();
  if (load()) {
   if (state.slots && state.slots.lang) applyLang(state.slots.lang);
   render();
  }
  if (ctx.title) {
   var already = state.msgs.some(function (m) { return m.text && m.text.indexOf(ctx.title) >= 0; });
   if (!already) {
    state.msgs.push({ role: 'bot', text: 'شفت إن حضرتك بصيت على: ' + ctx.title + '. تحب أقولك على بدائل قريبة منها، ولا ندردش عن اللي بتدور عليه؟', chips: ['بدائل قريبة', 'أنا بدور على حاجة تانية'] });
    save();
    render();
   }
  }
 }

 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
 else boot();
})();

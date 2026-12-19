/* ============================================================
   لوحة المتابعة — outreach.html
   ------------------------------------------------------------
   - بترفع أرقام (لصق أو ملف CSV)
   - بتوريك كل عميل: اتبعتله ولا لسه، رد ولا لأ
   - بتجهّزلك رسالة واتساب جاهزة لكل واحد
   البيانات بتتخزن في جوجل شيت عن طريق n8n (OUTREACH_URL).
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var KEYSTORE = 're_outreach_key';
  var state = { rows: [], counts: {}, q: '', filter: 'all', busy: false, key: '', undo: null, sendMode: 'manual', autoSend: false };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function getKey() {
    if (state.key) return state.key;
    try { state.key = sessionStorage.getItem(KEYSTORE) || ''; } catch (e) { state.key = ''; }
    return state.key;
  }
  function setKey(k) {
    state.key = k || '';
    try { sessionStorage.setItem(KEYSTORE, state.key); } catch (e) {}
  }

  var STATUS = {
    'جديد': { label: 'لسه مبعتلوش', cls: 'is-new' },
    'اتبعت': { label: 'اتبعتله', cls: 'is-sent' },
    'رد': { label: 'رد', cls: 'is-replied' },
    'مش مهتم': { label: 'مش مهتم', cls: 'is-no' },
    'رقم غلط': { label: 'رقم غلط', cls: 'is-bad' }
  };
  function statusInfo(s) { return STATUS[s] || { label: s || 'لسه مبعتلوش', cls: 'is-new' }; }

  /* ---------- الاتصال بالسيرفر ---------- */
  function api(action, payload) {
    if (!CFG.OUTREACH_URL) return Promise.reject(new Error('no-url'));
    var body = Object.assign({ action: action, key: getKey() }, payload || {});
    return fetch(CFG.OUTREACH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      // بعض إصدارات n8n بترجّع الرد كنص JSON، فبنفكّه لو لزم
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = {}; } }
      return d || {};
    });
  }

  /* ---------- واجهة ---------- */
  function renderStats() {
    var c = state.counts || {};
    var box = $('#stats-row');
    if (!box) return;
    var items = [
      ['الكل', c.total || 0, ''],
      ['لسه مبعتلهمش', c.new || 0, 'is-new'],
      ['اتبعتلهم', c.sent || 0, 'is-sent'],
      ['ردّوا', c.replied || 0, 'is-replied'],
      ['مش مهتم', c.no || 0, 'is-no']
    ];
    box.innerHTML = items.map(function (it) {
      return '<div class="stat-card ' + it[2] + '"><b>' + esc(it[1]) + '</b><span>' + esc(it[0]) + '</span></div>';
    }).join('');
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return state.rows.filter(function (r) {
      if (state.filter !== 'all') {
        if (state.filter === 'due') { if (!r.due) return false; }
        else if ((r.status || 'جديد') !== state.filter) return false;
      }
      if (!q) return true;
      return (String(r.name || '') + ' ' + String(r.phone || '') + ' ' + String(r.unit_title || '')).toLowerCase().indexOf(q) >= 0;
    });
  }

  function renderTable() {
    var rows = filtered();
    var body = $('#rows-body');
    var empty = $('#rows-empty');
    if (!body) return;
    if (!rows.length) {
      body.innerHTML = '';
      if (empty) { empty.hidden = false; empty.textContent = state.rows.length ? 'مفيش نتايج مطابقة للفلتر.' : 'لسه مفيش أرقام. ارفع أرقام من الفوق وابدأ.'; }
      return;
    }
    if (empty) empty.hidden = true;
    body.innerHTML = rows.map(function (r) {
      var st = statusInfo(r.status);
      var fups = Number(r.followups) || 0;
      return '' +
        '<tr class="' + (r.due ? 'is-due' : '') + '">' +
          '<td data-label="الاسم"><b>' + esc(r.name || '—') + '</b>' +
            (r.source ? '<small class="src">' + esc(r.source) + '</small>' : '') + '</td>' +
          '<td data-label="التليفون"><span class="num" dir="ltr">' + esc(r.phone) + '</span></td>' +
          '<td data-label="الوحدة">' + (r.unit_title ? esc(r.unit_title) : '<span class="muted">—</span>') + '</td>' +
          '<td data-label="الحالة"><span class="status ' + st.cls + '">' + esc(st.label) + '</span>' +
            (r.due ? '<span class="due-tag">محتاج متابعة</span>' : '') + '</td>' +
          '<td data-label="متابعات"><span class="num">' + fups + '</span>' +
            (r.last_followup ? '<small class="src">' + esc(r.last_followup) + '</small>' : '') + '</td>' +
          '<td data-label="إجراءات" class="cell-actions">' +
            '<button class="mini mini--wa" type="button" data-act="wa" data-phone="' + esc(r.phone) + '">واتساب</button>' +
            '<button class="mini" type="button" data-act="sent" data-phone="' + esc(r.phone) + '">اتبعت</button>' +
            '<button class="mini" type="button" data-act="replied" data-phone="' + esc(r.phone) + '">رد</button>' +
            '<button class="mini" type="button" data-act="no" data-phone="' + esc(r.phone) + '">مش مهتم</button>' +
            '<button class="mini mini--ghost" type="button" data-act="followup" data-phone="' + esc(r.phone) + '">متابعة</button>' +
          '</td>' +
        '</tr>';
    }).join('');
  }

  function row(phone) {
    return state.rows.filter(function (r) { return String(r.phone) === String(phone); })[0];
  }

  function toast(msg, undo) {
    var t = $('#toast');
    if (!t) return;
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" id="toast-undo">تراجع</button>' : '');
    t.classList.add('is-visible');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-visible'); }, undo ? 8000 : 3500);
    var u = $('#toast-undo');
    if (u && undo) u.addEventListener('click', function () { t.classList.remove('is-visible'); undo(); });
  }

  function setStatus(phone, status, bump) {
    var r = row(phone);
    if (!r) return;
    var prev = { status: r.status, followups: r.followups, last_followup: r.last_followup };
    var now = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date());
    var fups = (Number(r.followups) || 0) + (bump ? 1 : 0);
    r.status = status;
    if (bump) { r.followups = fups; r.last_followup = now; r.due = false; }
    renderStats(); renderTable();
    api('update', { phone: phone, status: status, followups: bump ? fups : (Number(r.followups) || 0), last_followup: bump ? now : r.last_followup })
      .then(function (d) {
        if (!d || d.ok === false) throw new Error((d && d.error) || 'fail');
        toast('اتحدّث: ' + statusInfo(status).label, function () {
          api('update', { phone: phone, status: prev.status || 'جديد', followups: Number(prev.followups) || 0, last_followup: prev.last_followup || '' })
            .then(function () { load(); });
        });
        load(true);
      })
      .catch(function () {
        toast('مش قادر أحدّث السيرفر. جرّب تحديث الصفحة.');
        load();
      });
  }

  /* ---------- مودال الرسالة ---------- */
  function openMsg(phone) {
    var r = row(phone);
    if (!r) return;
    var m = $('#msg-modal');
    $('#msg-title').textContent = (r.name || 'عميل') + ' — ' + r.phone;
    var ta = $('#msg-text');
    ta.value = r.wa_text || defaultText(r);
    m.hidden = false;
    m.classList.add('is-open');
    ta.focus();
    $('#msg-send').onclick = function () {
      var text = ta.value.trim();
      var close = function () { m.hidden = true; m.classList.remove('is-open'); };
      var mark = function () {
        if ((r.status || 'جديد') === 'جديد' || r.status === '' || r.due) setStatus(r.phone, 'اتبعت', true);
      };
      // الإرسال التلقائي شغال بس لو فعّلته من المفتاح فوق
      if (state.autoSend && state.sendMode !== 'manual') {
        var btn = $('#msg-send');
        btn.disabled = true; btn.textContent = 'بيبعت…';
        api('send', { phone: r.phone, text: text }).then(function (d) {
          btn.disabled = false; btn.textContent = 'افتح واتساب وابعت';
          if (d && d.ok) { close(); mark(); toast('اتبعتت تلقائي'); }
          else {
            var link = 'https://wa.me/' + String(r.phone).replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '');
            window.open(link, '_blank', 'noopener');
            close(); mark();
          }
        }).catch(function () {
          btn.disabled = false; btn.textContent = 'افتح واتساب وابعت';
          var link = 'https://wa.me/' + String(r.phone).replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '');
          window.open(link, '_blank', 'noopener');
          close(); mark();
        });
        return;
      }
      var link = 'https://wa.me/' + String(r.phone).replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '');
      window.open(link, '_blank', 'noopener');
      close(); mark();
    };
    $('#msg-copy').onclick = function () {
      ta.select();
      try { document.execCommand('copy'); toast('اتنقلت للكليب بورد'); } catch (e) { toast('اضغط Ctrl+C عشان تنسخ'); }
    };
  }

  function defaultText(r) {
    var brand = CFG.BRAND || '';
    var head = 'مساء الخير ' + (r.name || '') + ' 👋\nأنا ' + brand + '.';
    if (r.unit_title) return head + '\nعندي الوحدة دي اللي تناسب اللي حضرتك بتدوّر عليه:\n' + r.unit_title + '\nتحب أبعتلك صورها ونظبط معاينة؟';
    return head + '\nكنت حابب أعرف لو لسه بتدوّر على وحدة، وعندي أكتر من اختيار ممكن يناسب حضرتك.';
  }

  /* ---------- رفع الأرقام ---------- */
  function parseLines(text) {
    var out = [];
    String(text || '').split(/[\n\r;]+/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var parts = line.split(/[,،\t|]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      var phone = '', name = '';
      parts.forEach(function (p) {
        if (/^[+\d\s\-()٠-٩]{8,}$/.test(p) && !phone) phone = p; else if (!name) name = p;
      });
      if (!phone) {
        var m = line.match(/(\+?\d[\d\s\-()٠-٩]{7,})/);
        if (m) { phone = m[1]; name = line.replace(m[1], '').replace(/[,،|]+/g, ' ').trim(); }
      }
      if (phone) out.push({ name: name, phone: phone });
    });
    return out;
  }

  function addNumbers() {
    var items = parseLines($('#add-text').value);
    if (!items.length) { toast('مفيش أرقام واضحة في اللي لصقته.'); return; }
    var sel = $('#add-unit');
    var unit = sel && sel.value ? sel.options[sel.selectedIndex].text : '';
    var code = sel ? sel.value : '';
    var btn = $('#add-btn');
    btn.disabled = true; btn.textContent = 'جاري الإضافة…';
    api('add', { rows: items, unit_code: code, unit_title: unit })
      .then(function (d) {
        if (!d || d.ok === false) throw new Error((d && d.error) || 'fail');
        toast('اتضاف ' + (d.added || 0) + ' رقم' + ((d.skipped ? ' — و' + d.skipped + ' كانوا موجودين' : '')));
        $('#add-text').value = '';
        load();
      })
      .catch(function () { toast('مش قادر أضيف. اتأكد إن السيرفر شغال.'); })
      .then(function () { btn.disabled = false; btn.textContent = 'أضف الأرقام'; });
  }

  /* ---------- تحميل ---------- */
  function load(quiet) {
    if (!quiet) { var l = $('#loading'); if (l) l.hidden = false; }
    return api('list')
      .then(function (d) {
        if (!d || d.ok === false) throw new Error((d && d.error) || 'fail');
        state.rows = d.rows || [];
        state.counts = d.counts || {};
        state.sendMode = d.send_mode || 'manual';
        var wrap = $('#auto-send-wrap');
        if (wrap) wrap.hidden = (state.sendMode === 'manual');
        renderStats(); renderTable();
        $('#dash').hidden = false;
        $('#gate').hidden = true;
        var st = $('#sync-note');
        if (st) st.textContent = 'آخر تحديث: ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      })
      .catch(function (e) {
        if (String(e.message) === 'bad-key') {
          setKey('');
          showGate('المفتاح مش صح. جرّب تاني.');
        } else {
          var st = $('#sync-note');
          if (st) st.textContent = 'تعذّر الاتصال بالسيرفر — اتأكد إن n8n شغال وإن OUTREACH_URL صح.';
        }
      })
      .then(function () { var l = $('#loading'); if (l) l.hidden = true; });
  }

  function showGate(msg) {
    var g = $('#gate'), d = $('#dash');
    if (g) { g.hidden = false; }
    if (d) { d.hidden = true; }
    var e = $('#gate-msg');
    if (e) { e.textContent = msg || ''; e.hidden = !msg; }
  }

  function fillUnits() {
    var sel = $('#add-unit');
    if (!sel || sel.options.length > 1) return;
    var list = (window.RE && typeof window.RE.listings === 'function') ? window.RE.listings() : [];
    if (!list || !list.length) list = window.SAMPLE_LISTINGS || [];
    if (!list.length) return;
    sel.innerHTML = '<option value="">بدون وحدة محددة</option>' + list.map(function (l) {
      return '<option value="' + esc(l.code) + '">' + esc(l.title) + (l.area ? ' — ' + esc(l.area) : '') + '</option>';
    }).join('');
  }

  /* ---------- التشغيل ---------- */
  function boot() {
    if (!CFG.OUTREACH_URL) {
      showGate('لسه مش متظبط: حط رابط الويب هوك بتاع n8n في OUTREACH_URL جوه ملف config.js.');
      var form = $('#gate-form');
      if (form) form.hidden = true;
      return;
    }
    var form = $('#gate-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var k = $('#gate-key').value.trim();
        if (!k) return;
        setKey(k);
        load();
      });
    }
    $('#add-btn').addEventListener('click', addNumbers);
    $('#refresh-btn').addEventListener('click', function () { load(); });
    var auto = $('#auto-send');
    if (auto) auto.addEventListener('change', function () { state.autoSend = !!auto.checked; });
    $('#search').addEventListener('input', function (e) { state.q = e.target.value; renderTable(); });
    $('#filter').addEventListener('change', function (e) { state.filter = e.target.value; renderTable(); });
    $('#file-input').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { $('#add-text').value = String(rd.result || '').slice(0, 200000); toast('اتقرأ الملف — راجع الأرقام واضغط أضف'); };
      rd.readAsText(f, 'utf-8');
    });
    $('#rows-body').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var phone = b.getAttribute('data-phone');
      var act = b.getAttribute('data-act');
      if (act === 'wa') openMsg(phone);
      else if (act === 'sent') setStatus(phone, 'اتبعت', true);
      else if (act === 'replied') setStatus(phone, 'رد', false);
      else if (act === 'no') setStatus(phone, 'مش مهتم', false);
      else if (act === 'followup') setStatus(phone, 'اتبعت', true);
    });
    var closeBtns = $$('[data-close-modal]');
    closeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var m = $('#msg-modal');
        m.hidden = true; m.classList.remove('is-open');
      });
    });
    fillUnits();
    setTimeout(fillUnits, 900);
    setTimeout(fillUnits, 2600);
    if (getKey()) load(); else showGate('');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

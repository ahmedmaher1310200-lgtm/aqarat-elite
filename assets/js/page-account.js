/* صفحة حساب العميل
   ------------------------------------------------------------
   السيرفر الحالي (v6) مفيهوش أي أكشن للعملاء، فالصفحة بتكلّم
   الأكشنات المتوقعة دي ولو مش موجودة بتقولها بوضوح:
     clientRegister  {name, phone, password}
     clientLogin     {phone, password}          -> {token, client}
     clientSession   {token}                    -> {client}
     clientLogout    {token}
     clientFavorites {token}                    -> {codes:[...]}
     clientFavoriteSet {token, codes:[...]}
     clientInquiries {token}                    -> {inquiries:[...]}
     clientProfile   {token, name}
   المفضلة بتفضل شغالة من localStorage في كل الأحوال.
   ============================================================ */
(function () {
  'use strict';
  var UNAVAILABLE = 'client_api_missing';

  function t(k, ar, vars) {
    var i = window.I18N;
    return (i && i.t) ? i.t(k, ar, vars) : ar;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function api() {
    var cfg = (window.RE && RE.cfg) || window.SITE_CONFIG || {};
    return cfg.API_URL || '';
  }
  function call(action, body) {
    var url = api();
    if (!url) return Promise.resolve({ ok: false, code: 'NO_API' });
    var payload = Object.assign({ action: action }, body || {});
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || typeof j !== 'object') return { ok: false, code: UNAVAILABLE };
      if (j.ok === false && (j.code === 'BAD_INPUT' || j.code === 'ERROR')) {
        return { ok: false, code: UNAVAILABLE, raw: j };
      }
      return j;
    }).catch(function () { return { ok: false, code: 'NETWORK' }; });
  }

  function el(id) { return document.getElementById(id); }
  function show(id, on) { var x = el(id); if (x) x.hidden = !on; }

  function paint() {
    var tok = AQ.token();
    var prof = AQ.profile();
    show('acc-guest', !tok);
    show('acc-user', !!tok);
    if (tok && prof) {
      var nameEl = el('acc-name');
      if (nameEl) nameEl.textContent = prof.name || '';
      var phoneEl = el('acc-phone');
      if (phoneEl) phoneEl.textContent = prof.phone || '';
      var ini = el('acc-initial');
      if (ini) ini.textContent = (prof.name || '?').trim().charAt(0);
    }
    paintFavs();
    paintInquiries();
  }

  function paintFavs() {
    var box = el('acc-favs');
    if (!box) return;
    var all = (window.RE && RE.listings()) || [];
    var units = AQ.favList().map(function (c) {
      return all.filter(function (l) { return String(l.code) === String(c); })[0];
    }).filter(Boolean);
    var cnt = el('acc-fav-count');
    if (cnt) cnt.textContent = String(units.length);
    if (!units.length) {
      box.innerHTML = '<p class="acc-empty">' + esc(t('acc_no_favs', 'مفيش وحدات محفوظة لسه. اضغط القلب على أي وحدة وهتلاقيها هنا.')) + '</p>';
      return;
    }
    box.innerHTML = units.map(function (l) {
      return '<a class="acc-fav" href="' + esc(RE.listingUrl(l)) + '">' +
        '<b>' + esc(l.title) + '</b>' +
        '<span>' + esc(l.area || l.governorate) + '</span>' +
        '<span class="num">' + esc(AQ.money(l.price)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</span>' +
        '</a>';
    }).join('');
  }

  function paintInquiries(list, note) {
    var box = el('acc-inquiries');
    if (!box) return;
    if (note) { box.innerHTML = '<p class="acc-empty">' + esc(note) + '</p>'; return; }
    if (!list || !list.length) {
      box.innerHTML = '<p class="acc-empty">' + esc(t('acc_no_inq', 'مفيش استفسارات مسجلة على الحساب ده لسه.')) + '</p>';
      return;
    }
    box.innerHTML = list.map(function (i) {
      return '<div class="acc-inq">' +
        '<b>' + esc(i.title || i.code || '') + '</b>' +
        '<span>' + esc(i.date || '') + '</span>' +
        '<span class="badge">' + esc(i.status || '') + '</span>' +
        '</div>';
    }).join('');
  }

  function loadInquiries() {
    if (!AQ.token()) return;
    call('clientInquiries', { token: AQ.token() }).then(function (r) {
      if (r.ok) paintInquiries(r.inquiries || []);
      else paintInquiries(null, t('acc_inq_unavailable', 'سجل الاستفسارات مش متاح غير لما السيرفر يدعم أكشن clientInquiries.'));
    });
  }

  function syncFavsUp() {
    if (!AQ.token()) return;
    call('clientFavoriteSet', { token: AQ.token(), codes: AQ.favList() }).then(function (r) {
      if (r.ok && Array.isArray(r.codes)) {
        r.codes.forEach(function (c) { if (!AQ.isFav(c)) AQ.setFav(c, true); });
      }
    });
  }

  function afterAuth(r) {
    AQ.saveSession(r.token, r.client || r.user || {});
    AQ.toast(t('acc_welcome', 'أهلاً بيك ✓'));
    paint();
    call('clientFavorites', { token: r.token }).then(function (f) {
      if (f.ok && Array.isArray(f.codes)) {
        f.codes.forEach(function (c) { if (!AQ.isFav(c)) AQ.setFav(c, true); });
      }
      syncFavsUp();
      paintFavs();
    });
    loadInquiries();
  }

  function notice(box, msg, kind) {
    if (!box) return;
    box.className = 'alert is-visible alert--' + (kind || 'err');
    box.innerHTML = msg;
  }

  function wire() {
    var loginForm = el('acc-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var box = loginForm.querySelector('.alert');
        var phone = (loginForm.querySelector('[name="phone"]').value || '').trim();
        var pass = loginForm.querySelector('[name="password"]').value || '';
        if (!phone || !pass) { notice(box, esc(t('acc_fill_all', 'اكتب رقمك وكلمة السر.'))); return; }
        var btn = loginForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        call('clientLogin', { phone: phone, password: pass }).then(function (r) {
          if (btn) btn.disabled = false;
          if (r.ok && r.token) { afterAuth(r); return; }
          if (r.code === UNAVAILABLE || r.code === 'NO_API' || r.code === 'NETWORK') {
            notice(box, esc(t('acc_api_missing', 'تسجيل دخول العملاء لسه مش متاح على السيرفر (أكشن clientLogin مش موجود). المفضلة شغالة على الجهاز ده وبتتحفظ عادي.')));
            return;
          }
          notice(box, esc(t('acc_bad_login', 'الرقم أو كلمة السر مش صح.')));
        });
      });
    }

    var regForm = el('acc-register-form');
    if (regForm) {
      regForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var box = regForm.querySelector('.alert');
        var name = (regForm.querySelector('[name="name"]').value || '').trim();
        var phone = (regForm.querySelector('[name="phone"]').value || '').trim();
        var pass = regForm.querySelector('[name="password"]').value || '';
        if (name.length < 3) { notice(box, esc(t('err_name', 'اكتب اسمك بالكامل (3 حروف على الأقل).'))); return; }
        if (!/^(?:\+?20|0020|0)?1[0125]\d{8}$/.test(phone.replace(/[\s\-()]/g, ''))) {
          notice(box, esc(t('err_phone', 'رقم الموبايل مش صحيح. اكتبه بالشكل ده: 01xxxxxxxxx'))); return;
        }
        if (pass.length < 6) { notice(box, esc(t('acc_short_pass', 'كلمة السر لازم 6 حروف أو أرقام على الأقل.'))); return; }
        var btn = regForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        call('clientRegister', { name: name, phone: phone, password: pass }).then(function (r) {
          if (btn) btn.disabled = false;
          if (r.ok && r.token) { afterAuth(r); return; }
          if (r.code === UNAVAILABLE || r.code === 'NO_API' || r.code === 'NETWORK') {
            notice(box, esc(t('acc_api_missing_reg', 'تسجيل حساب العملاء لسه مش متاح على السيرفر (أكشن clientRegister مش موجود). المفضلة شغالة على الجهاز ده وبتتحفظ عادي.')));
            return;
          }
          notice(box, esc(t('acc_reg_fail', 'التسجيل مش ناجح. الرقم ممكن يكون مسجل قبل كده.')));
        });
      });
    }

    var out = el('acc-logout');
    if (out) {
      out.addEventListener('click', function () {
        call('clientLogout', { token: AQ.token() }).then(function () {
          AQ.clearSession();
          AQ.toast(t('acc_logged_out', 'خرجت من الحساب'));
          paint();
        });
      });
    }

    var tabs = document.querySelectorAll('[data-acc-tab]');
    Array.prototype.forEach.call(tabs, function (b) {
      b.addEventListener('click', function () {
        var which = b.getAttribute('data-acc-tab');
        Array.prototype.forEach.call(tabs, function (x) { x.setAttribute('aria-selected', String(x === b)); });
        show('acc-login-form', which === 'login');
        show('acc-register-form', which === 'register');
      });
    });

    document.addEventListener('aq:fav', paintFavs);
    document.addEventListener('aq:listings', paintFavs);
    document.addEventListener('aq:auth', paint);
  }

  document.addEventListener('DOMContentLoaded', function () {
    wire();
    paint();
    setTimeout(paint, 1500);
    setTimeout(function () { paint(); loadInquiries(); }, 3000);
  });
})();

/* ============================================================
   Al-Taqwa — متجر الواجهة (بدون أي مكتبات)
   المفضلة + المقارنة + حساب العميل + عدّادات الهيدر + شريط المقارنة
   كله localStorage، فبيشتغل من غير تسجيل دخول، وبيتبعت للسيرفر
   لو العميل مسجل دخول (لو السيرفر بيدعم ده).
   ============================================================ */
(function () {
  'use strict';

  var FAV = 're_favs_v1';
  var CMP = 're_cmp_v1';
  var TOK = 're_client_token';
  var PROF = 're_client_profile';
  var CMP_MAX = 4;

  function t(key, ar, vars) {
    var i = window.I18N;
    return (i && i.t) ? i.t(key, ar, vars) : ar;
  }
  function lang() {
    var i = window.I18N;
    return (i && i.lang) ? i.lang : 'ar';
  }
  function read(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? def : v; }
    catch (e) { return def; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function emit(kind) {
    try { document.dispatchEvent(new CustomEvent('aq:' + kind)); } catch (e) {}
  }

  /* ---------------- المفضلة ---------------- */
  function favs() {
    var v = read(FAV, {});
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  }
  function favList() { return Object.keys(favs()); }
  function isFav(code) { return !!favs()[String(code)]; }
  function favCount() { return favList().length; }
  function setFav(code, on) {
    var m = favs();
    code = String(code);
    if (on) m[code] = 1; else delete m[code];
    write(FAV, m);
    emit('fav');
    return !!on;
  }
  function toggleFav(code) { return setFav(code, !isFav(code)); }
  function clearFavs() { write(FAV, {}); emit('fav'); }

  /* ---------------- المقارنة ---------------- */
  function cmp() {
    var v = read(CMP, []);
    return Array.isArray(v) ? v.map(String).slice(0, CMP_MAX) : [];
  }
  function inCmp(code) { return cmp().indexOf(String(code)) > -1; }
  function cmpCount() { return cmp().length; }
  function toggleCmp(code) {
    code = String(code);
    var list = cmp();
    var i = list.indexOf(code);
    if (i > -1) {
      list.splice(i, 1);
      write(CMP, list);
      emit('cmp');
      return 'removed';
    }
    if (list.length >= CMP_MAX) return 'full';
    list.push(code);
    write(CMP, list);
    emit('cmp');
    return 'added';
  }
  function removeCmp(code) {
    var list = cmp();
    var i = list.indexOf(String(code));
    if (i > -1) { list.splice(i, 1); write(CMP, list); emit('cmp'); }
  }
  function clearCmp() { write(CMP, []); emit('cmp'); }

  /* ---------------- حساب العميل ---------------- */
  function token() { try { return localStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
  function profile() { return read(PROF, null); }
  function saveSession(tok, prof) {
    try { if (tok) localStorage.setItem(TOK, tok); } catch (e) {}
    write(PROF, prof || null);
    emit('auth');
  }
  function clearSession() {
    try { localStorage.removeItem(TOK); localStorage.removeItem(PROF); } catch (e) {}
    emit('auth');
  }

  /* ---------------- أدوات ---------------- */
  function num(n) {
    var v = Number(n);
    return isFinite(v) ? v : 0;
  }
  function money(n) {
    var loc = lang() === 'en' ? 'en-US' : 'ar-EG-u-nu-latn';
    try {
      return new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(Math.round(num(n)));
    } catch (e) { return String(Math.round(num(n))); }
  }
  function moneyEGP(n) { return money(n) + ' ' + t('cur_egp', 'ج.م'); }
  function pct(n) {
    var loc = lang() === 'en' ? 'en-US' : 'ar-EG-u-nu-latn';
    try { return new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(num(n)); }
    catch (e) { return String(num(n)); }
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('aq-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'aq-toast';
      el.className = 'aq-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2800);
  }

  /* ---------------- عدّادات الهيدر وشريط المقارنة ---------------- */
  function syncChrome() {
    var f = favCount(), c = cmpCount();
    Array.prototype.forEach.call(document.querySelectorAll('[data-fav-count]'), function (el) {
      el.textContent = String(f);
      var host = el.closest('[data-fav-wrap]');
      if (host) host.setAttribute('data-empty', f ? 'false' : 'true');
      var link = el.closest('a');
      if (link) link.setAttribute('aria-label', t('fav_link_aria', 'المفضلة ({n} وحدة)', { n: f }));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cmp-count]'), function (el) {
      el.textContent = String(c);
      var host = el.closest('[data-cmp-wrap]');
      if (host) host.setAttribute('data-empty', c ? 'false' : 'true');
      var link = el.closest('a');
      if (link) link.setAttribute('aria-label', t('cmp_link_aria', 'المقارنة ({n} وحدات)', { n: c }));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cmp]'), function (btn) {
      var on = inCmp(btn.getAttribute('data-cmp'));
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on
        ? t('cmp_remove_aria', 'شيل من المقارنة')
        : t('cmp_add_aria', 'أضف للمقارنة'));
      var label = btn.querySelector('[data-cmp-label]');
      if (label) label.textContent = on ? t('cmp_added', 'في المقارنة') : t('cmp_add', 'قارن');
    });
    var bar = document.getElementById('cmp-bar');
    if (bar) {
      bar.hidden = c === 0;
      var txt = bar.querySelector('[data-cmp-bar-txt]');
      if (txt) {
        txt.textContent = c === 1
          ? t('cmp_bar_one', 'وحدة واحدة للمقارنة')
          : t('cmp_bar', '{n} وحدات للمقارنة', { n: c });
      }
    }
  }

  /* ---------------- حوارات (فتح/قفل + حبس التركيز) ---------------- */
  var lastFocus = null;
  var openStack = [];
  function focusables(root) {
    return Array.prototype.filter.call(
      root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null || el === document.activeElement; }
    );
  }
  function openModal(el) {
    if (!el) return;
    lastFocus = document.activeElement;
    el.hidden = false;
    document.documentElement.classList.add('aq-modal-open');
    openStack.push(el);
    var f = focusables(el);
    (f[0] || el).focus();
  }
  function closeModal(el) {
    el = el || openStack[openStack.length - 1];
    if (!el) return;
    el.hidden = true;
    openStack = openStack.filter(function (x) { return x !== el; });
    if (!openStack.length) document.documentElement.classList.remove('aq-modal-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  document.addEventListener('keydown', function (e) {
    if (!openStack.length) return;
    var el = openStack[openStack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); closeModal(el); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(el);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------------- الأزرار العامة ---------------- */
  document.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target : null;
    if (!target) return;

    var cmpBtn = target.closest('[data-cmp]');
    if (cmpBtn) {
      e.preventDefault();
      var code = cmpBtn.getAttribute('data-cmp');
      var res = toggleCmp(code);
      if (res === 'full') {
        toast(t('cmp_full', 'المقارنة بتاخد 4 وحدات كحد أقصى. شيل واحدة الأول.'));
      } else {
        toast(res === 'added'
          ? t('cmp_toast_add', 'اتضافت للمقارنة')
          : t('cmp_toast_remove', 'اتشالت من المقارنة'));
      }
      syncChrome();
      return;
    }

    var clearBar = target.closest('#cmp-bar-clear');
    if (clearBar) {
      e.preventDefault();
      clearCmp();
      toast(t('cmp_cleared', 'اتمسحت المقارنة'));
      return;
    }

    var closeBtn = target.closest('[data-modal-close]');
    if (closeBtn) {
      e.preventDefault();
      closeModal(closeBtn.closest('.aq-modal'));
    }
  });

  document.addEventListener('aq:fav', syncChrome);
  document.addEventListener('aq:cmp', syncChrome);


  /* صورة متجاوبة للملفات المحلية (u1..u4) — بترجع <picture> أو <img> عادي */
  var RESP_NAMES = ['u1', 'u2', 'u3', 'u4'];
  function picture(src, opts) {
    opts = opts || {};
    var name = String(src || '').split('/').pop().replace(/\.(jpg|jpeg|png|webp)$/i, '');
    var alt = opts.alt || '';
    var cls = opts.cls ? ' class="' + opts.cls + '"' : '';
    var lazy = opts.eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"';
    if (RESP_NAMES.indexOf(name) === -1) {
      return '<img src="' + src + '" alt="' + alt + '"' + cls + lazy + '>';
    }
    var sizes = opts.sizes || '(max-width: 640px) 92vw, (max-width: 1100px) 45vw, 380px';
    var widths = [480, 900];
    var jpg = widths.map(function (w) { return 'assets/img/r/' + name + '-' + w + '.jpg ' + w + 'w'; }).join(', ');
    var webp = widths.map(function (w) { return 'assets/img/r/' + name + '-' + w + '.webp ' + w + 'w'; }).join(', ');
    return '<picture><source type="image/webp" srcset="' + webp + '" sizes="' + sizes + '">' +
      '<img src="' + src + '" srcset="' + jpg + '" sizes="' + sizes + '" alt="' + alt + '"' + cls + lazy + '></picture>';
  }

  window.AQ = {
    CMP_MAX: CMP_MAX,
    t: t, lang: lang, num: num, money: money, moneyEGP: moneyEGP, pct: pct,
    favs: favs, favList: favList, isFav: isFav, favCount: favCount,
    setFav: setFav, toggleFav: toggleFav, clearFavs: clearFavs,
    cmp: cmp, inCmp: inCmp, cmpCount: cmpCount, toggleCmp: toggleCmp,
    removeCmp: removeCmp, clearCmp: clearCmp,
    token: token, profile: profile, saveSession: saveSession, clearSession: clearSession,
    toast: toast, syncChrome: syncChrome,
    openModal: openModal, closeModal: closeModal, picture: picture
  };

  function boot() { syncChrome(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('DOMContentLoaded', function () {
    if (window.I18N && I18N.onChange) I18N.onChange(syncChrome);
  });
})();

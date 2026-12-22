/* صفحة الوحدات: تبديل قائمة/خريطة + حاسبة التقسيط | صفحة الوحدة: حاسبة بسعر الوحدة */
(function () {
  'use strict';
  function t(k, ar, vars) {
    var i = window.I18N;
    return (i && i.t) ? i.t(k, ar, vars) : ar;
  }

  function initToggle() {
    var btns = document.querySelectorAll('[data-view]');
    if (!btns.length) return;
    var panel = document.getElementById('map-panel');
    var results = document.getElementById('results');
    var bar = document.querySelector('.results-bar');
    var more = document.getElementById('more');
    var mapped = false;

    function set(view) {
      Array.prototype.forEach.call(btns, function (b) {
        var on = b.getAttribute('data-view') === view;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('is-on', on);
      });
      var isMap = view === 'map';
      if (panel) panel.hidden = !isMap;
      if (results) results.hidden = isMap;
      if (bar) bar.hidden = isMap;
      if (more) more.hidden = isMap || more.hidden;
      if (isMap && !mapped) {
        mapped = true;
        if (window.AQMap && window.RE) AQMap.init(panel, RE.listings() || []);
      } else if (isMap && panel && panel._aqDraw) {
        panel._aqDraw();
      }
    }
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () { set(b.getAttribute('data-view')); });
    });
  }

  function mountCalc() {
    if (!window.AQCalc) return;
    var unitEl = document.getElementById('unit-calc');
    if (unitEl) {
      var l = window.__CURRENT_LISTING;
      if (!l) return;
      AQCalc.mount(unitEl, { price: Math.round(l.price || 0), locked: true });
      return;
    }
    var listEl = document.getElementById('list-calc');
    if (listEl) {
      var input = listEl.querySelector('[name="price"]');
      var cur = input ? (Number(input.value) || 0) : 0;
      if (!input || cur === 0) {
        var first = (window.RE && RE.listings() || []).filter(function (x) { return x.price > 0; })[0];
        AQCalc.mount(listEl, { price: first ? Math.round(first.price) : 3000000, locked: false });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initToggle();
    mountCalc();
    document.addEventListener('aq:listings', mountCalc);
  });
  document.addEventListener('aq:listings', function () {
    if (document.getElementById('unit-calc')) mountCalc();
  });
})();

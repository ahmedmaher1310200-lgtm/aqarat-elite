/* صفحة المفضلة: بتقرأ من localStorage وبتعرض الكروت بنفس شكل الموقع */
(function () {
  'use strict';
  function t(k, ar, vars) {
    var i = window.I18N;
    return (i && i.t) ? i.t(k, ar, vars) : ar;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function render() {
    var grid = document.getElementById('fav-grid');
    var empty = document.getElementById('fav-empty');
    var bar = document.getElementById('fav-bar');
    var count = document.getElementById('fav-count');
    if (!grid || !window.AQ || !window.RE) return;
    var codes = AQ.favList();
    var all = RE.listings() || [];
    var units = codes.map(function (c) {
      return all.filter(function (l) { return String(l.code) === String(c); })[0];
    }).filter(Boolean);
    var missing = codes.length - units.length;

    if (count) {
      count.textContent = units.length === 1
        ? t('fav_count_one', 'وحدة واحدة محفوظة')
        : t('fav_count', '{n} وحدات محفوظة', { n: units.length });
    }
    if (empty) empty.hidden = units.length > 0;
    if (bar) bar.hidden = units.length === 0;
    grid.innerHTML = units.map(function (l) { return RE.card(l); }).join('');
    var note = document.getElementById('fav-missing');
    if (note) {
      note.hidden = missing <= 0;
      if (missing > 0) {
        note.textContent = missing === 1
          ? t('fav_missing_one', 'وحدة واحدة محفوظة مش متاحة دلوقتي، فمش ظاهرة هنا.')
          : t('fav_missing', '{n} وحدات محفوظة مش متاحة دلوقتي، فمش ظاهرة هنا.', { n: missing });
      }
    }
    AQ.syncChrome();
  }

  document.addEventListener('aq:fav', render);

  document.addEventListener('DOMContentLoaded', function () {
    var clear = document.getElementById('fav-clear');
    if (clear) {
      clear.addEventListener('click', function () {
        if (!AQ.favCount()) return;
        AQ.clearFavs();
        AQ.toast(t('fav_cleared', 'اتمسحت المفضلة'));
        render();
      });
    }
    /* الكروت بتترسم بعد ما الوحدات تتحمّل */
    if (window.RE && RE.listings && RE.listings().length) render();
    else document.addEventListener('aq:listings', render);
    setTimeout(render, 1200);
    setTimeout(render, 2600);
  });
})();

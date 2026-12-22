/* صفحة المقارنة: لحد 4 وحدات جنب بعض + شيبس "الأفضل" لكل مقياس */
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
  function money(n) { return AQ.money(n); }
  function perMeter(l) { return (l.price > 0 && l.size > 0) ? l.price / l.size : 0; }
  function dash() { return '<span class="cmp-dash">—</span>'; }

  function bestOf(units, get, mode) {
    var vals = units.map(get).filter(function (v) { return v > 0; });
    if (!vals.length) return null;
    return mode === 'min' ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
  }

  function render() {
    var wrap = document.getElementById('cmp-wrap');
    var empty = document.getElementById('cmp-empty');
    if (!wrap || !window.AQ || !window.RE) return;
    var codes = AQ.cmp();
    var all = RE.listings() || [];
    var units = codes.map(function (c) {
      return all.filter(function (l) { return String(l.code) === String(c); })[0];
    }).filter(Boolean);

    if (empty) empty.hidden = units.length > 0;
    if (!units.length) { wrap.innerHTML = ''; AQ.syncChrome(); return; }

    var bSize = bestOf(units, function (l) { return l.size || 0; }, 'max');
    var bPrice = bestOf(units, function (l) { return l.price || 0; }, 'min');
    var bMeter = bestOf(units, perMeter, 'min');
    var bRooms = bestOf(units, function (l) { return l.rooms || 0; }, 'max');
    var bBaths = bestOf(units, function (l) { return l.baths || 0; }, 'max');

    function chip(ok) {
      return ok ? '<span class="best-chip">' + esc(t('cmp_best', 'الأفضل')) + '</span>' : '';
    }
    function row(label, cells) {
      return '<tr><th scope="row">' + esc(label) + '</th>' + cells.join('') + '</tr>';
    }

    var head = units.map(function (l) {
      var img = (l.images && l.images[0]) || l.image || (RE.fallbackPhoto ? RE.fallbackPhoto(l) : '');
      return '<th scope="col" class="cmp-head">' +
        '<button class="cmp-x" type="button" data-cmp-remove="' + esc(l.code) + '" aria-label="' + esc(t('cmp_remove', 'شيل من المقارنة')) + '">×</button>' +
        (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '<span class="cmp-noimg" aria-hidden="true"></span>') +
        '<a href="' + esc(RE.listingUrl(l)) + '">' + esc(l.title) + '</a>' +
        '<small>' + esc(l.governorate) + (l.area ? ' • ' + esc(l.area) : '') + '</small>' +
        '</th>';
    });

    var rows = [];
    rows.push(row(t('cmp_area_loc', 'المنطقة'), units.map(function (l) {
      return '<td>' + esc(l.area || l.governorate || '—') + '</td>';
    })));
    rows.push(row(t('cmp_price', 'السعر'), units.map(function (l) {
      return '<td class="num">' + (l.price > 0 ? money(l.price) + ' ' + esc(t('cur_egp', 'ج.م')) : '—') + chip(l.price > 0 && l.price === bPrice) + '</td>';
    })));
    rows.push(row(t('cmp_per_meter', 'سعر المتر'), units.map(function (l) {
      var m = perMeter(l);
      return '<td class="num">' + (m > 0 ? money(m) + ' ' + esc(t('cur_egp', 'ج.م')) : '—') + chip(m > 0 && Math.round(m) === Math.round(bMeter)) + '</td>';
    })));
    rows.push(row(t('cmp_size', 'المساحة'), units.map(function (l) {
      return '<td class="num">' + (l.size > 0 ? money(l.size) + ' ' + esc(t('unit_sqm', 'م²')) : '—') + chip(l.size > 0 && l.size === bSize) + '</td>';
    })));
    rows.push(row(t('cmp_rooms', 'الغرف'), units.map(function (l) {
      return '<td class="num">' + (l.rooms > 0 ? l.rooms : '—') + chip(l.rooms > 0 && l.rooms === bRooms) + '</td>';
    })));
    rows.push(row(t('cmp_baths', 'الحمامات'), units.map(function (l) {
      return '<td class="num">' + (l.baths > 0 ? l.baths : '—') + chip(l.baths > 0 && l.baths === bBaths) + '</td>';
    })));
    rows.push(row(t('cmp_finishing', 'التشطيب'), units.map(function (l) {
      return '<td>' + (l.finishing ? esc(l.finishing) : dash()) + '</td>';
    })));
    rows.push(row(t('cmp_delivery', 'التسليم'), units.map(function (l) {
      return '<td>' + (l.delivery ? esc(l.delivery) : dash()) + '</td>';
    })));
    rows.push(row(t('cmp_type', 'النوع'), units.map(function (l) {
      return '<td>' + esc(l.type || '—') + '</td>';
    })));
    rows.push(row(t('cmp_status', 'الحالة'), units.map(function (l) {
      return '<td>' + esc(l.status || '—') + '</td>';
    })));

    /* أي صف كله فاضي في كل الوحدات بيتشال، مش بيتعرض شرطات */
    rows = rows.filter(function (tr) { return tr.indexOf('cmp-dash') === -1; });

    wrap.innerHTML =
      '<div class="cmp-scroll" tabindex="0" role="region" aria-label="' + esc(t('cmp_table_aria', 'جدول المقارنة')) + '">' +
        '<table class="cmp-table"><caption class="sr-only">' + esc(t('cmp_table_caption', 'مقارنة بين الوحدات المختارة: السعر والمساحة وسعر المتر والغرف والحمامات')) + '</caption><thead><tr><th scope="col" class="cmp-corner">' + esc(t('cmp_metric', 'المقياس')) + '</th>' + head.join('') + '</tr></thead>' +
        '<tbody>' + rows.join('') + '</tbody></table>' +
      '</div>' +
      '<p class="cmp-note">' + esc(t('cmp_note', 'الوحدات اللي مش ليها بيانات في خانة معينة بتظهر بـ — بدل ما نخترع رقم.')) + '</p>';

    var clear = document.getElementById('cmp-clear');
    if (clear) clear.hidden = false;
    AQ.syncChrome();
  }

  document.addEventListener('aq:cmp', render);
  document.addEventListener('aq:listings', render);
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-cmp-remove]') : null;
    if (!b) return;
    e.preventDefault();
    AQ.removeCmp(b.getAttribute('data-cmp-remove'));
    AQ.toast(t('cmp_toast_remove', 'اتشالت من المقارنة'));
    render();
  });

  document.addEventListener('DOMContentLoaded', function () {
    var clear = document.getElementById('cmp-clear');
    if (clear) clear.addEventListener('click', function () { AQ.clearCmp(); render(); });
    if (window.RE && RE.listings && RE.listings().length) render();
    setTimeout(render, 1500);
    setTimeout(render, 3000);
  });
})();

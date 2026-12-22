/* ============================================================
   Al-Taqwa — حاسبة التقسيط
   مدخلات: سعر الوحدة، المقدم %، عدد السنين، الفايدة السنوية %
   مخرجات: القسط الشهري، إجمالي الفايدة، إجمالي المدفوع، والمقدم
   كل حاجة بتتحسب في المتصفح — مفيش أي تخزين ولا إرسال.
   ============================================================ */
(function () {
  'use strict';

  function t(k, ar, vars) {
    var i = window.I18N;
    return (i && i.t) ? i.t(k, ar, vars) : ar;
  }
  function AQ() { return window.AQ; }
  function money(n) { return AQ() ? AQ().money(n) : String(Math.round(n)); }
  function pct(n) { return AQ() ? AQ().pct(n) : String(n); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* القسط الثابت (أنويتي): P*i / (1 - (1+i)^-n) */
  function compute(price, downPct, years, ratePct) {
    price = Math.max(0, Number(price) || 0);
    downPct = Math.min(100, Math.max(0, Number(downPct) || 0));
    years = Math.max(0, Number(years) || 0);
    ratePct = Math.max(0, Number(ratePct) || 0);
    var down = price * downPct / 100;
    var financed = price - down;
    var n = Math.round(years * 12);
    var i = ratePct / 12 / 100;
    var monthly = 0;
    if (n > 0 && financed > 0) {
      monthly = i > 0 ? (financed * i) / (1 - Math.pow(1 + i, -n)) : financed / n;
    }
    var totalPaid = down + monthly * n;
    var totalInterest = Math.max(0, totalPaid - price);
    var principalShare = totalPaid > 0 ? (price / totalPaid) * 100 : 100;
    return {
      price: price, down: down, financed: financed, months: n,
      monthly: monthly, totalPaid: totalPaid, totalInterest: totalInterest,
      principalShare: principalShare, interestShare: 100 - principalShare
    };
  }

  function markup(opts) {
    var price = opts.price || 0;
    var locked = !!opts.locked;
    return '' +
      '<form class="calc" data-calc-form novalidate>' +
        '<div class="calc__grid">' +
          '<div class="field">' +
            '<label for="' + opts.id + '-price">' + esc(t('calc_price', 'سعر الوحدة (ج.م)')) + '</label>' +
            '<input class="input num" id="' + opts.id + '-price" name="price" type="number" min="0" step="10000" inputmode="numeric" value="' + (price || '') + '"' + (locked ? ' readonly aria-readonly="true"' : '') + '>' +
          '</div>' +
          '<div class="field">' +
            '<label for="' + opts.id + '-down">' + esc(t('calc_down', 'المقدم (%)')) + '</label>' +
            '<input class="input num" id="' + opts.id + '-down" name="down" type="number" min="0" max="100" step="5" inputmode="numeric" value="10">' +
            '<input class="calc__range" type="range" min="0" max="100" step="5" value="10" data-calc-sync="down" aria-label="' + esc(t('calc_down', 'المقدم (%)')) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="' + opts.id + '-years">' + esc(t('calc_years', 'عدد السنين')) + '</label>' +
            '<input class="input num" id="' + opts.id + '-years" name="years" type="number" min="1" max="30" step="1" inputmode="numeric" value="7">' +
            '<input class="calc__range" type="range" min="1" max="30" step="1" value="7" data-calc-sync="years" aria-label="' + esc(t('calc_years', 'عدد السنين')) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="' + opts.id + '-rate">' + esc(t('calc_rate', 'الفايدة السنوية (%)')) + '</label>' +
            '<input class="input num" id="' + opts.id + '-rate" name="rate" type="number" min="0" max="40" step="0.5" inputmode="decimal" value="12">' +
          '</div>' +
        '</div>' +
        '<div class="calc__out" aria-live="polite">' +
          '<div class="calc__big"><span>' + esc(t('calc_monthly', 'القسط الشهري')) + '</span><b data-out="monthly">—</b></div>' +
          '<div class="calc__rows">' +
            '<div><span>' + esc(t('calc_down_amt', 'المقدم')) + '</span><b data-out="down">—</b></div>' +
            '<div><span>' + esc(t('calc_financed', 'المبلغ الممول')) + '</span><b data-out="financed">—</b></div>' +
            '<div><span>' + esc(t('calc_interest', 'إجمالي الفايدة')) + '</span><b data-out="interest">—</b></div>' +
            '<div><span>' + esc(t('calc_total', 'إجمالي المدفوع')) + '</span><b data-out="total">—</b></div>' +
          '</div>' +
          '<div class="calc__bar" role="img" aria-label="' + esc(t('calc_bar_aria', 'نسبة الأصل مقابل الفايدة')) + '">' +
            '<span class="calc__bar-a" data-bar="principal"></span>' +
            '<span class="calc__bar-b" data-bar="interest"></span>' +
          '</div>' +
          '<div class="calc__legend">' +
            '<span><i class="dot dot--navy"></i>' + esc(t('calc_principal', 'أصل المبلغ')) + ' <b data-out="pshare">—</b></span>' +
            '<span><i class="dot dot--gold"></i>' + esc(t('calc_interest_s', 'الفايدة')) + ' <b data-out="ishare">—</b></span>' +
          '</div>' +
          '<p class="calc__note">' + esc(t('calc_note', 'دي تقديرات مش عرض رسمي. الأرقام بتتغير حسب البنك أو المطور وشروط التعاقد.')) + '</p>' +
        '</div>' +
      '</form>';
  }

  function paint(form) {
    var q = function (n) { return form.querySelector('[name="' + n + '"]'); };
    var r = compute(q('price').value, q('down').value, q('years').value, q('rate').value);
    var set = function (k, v) {
      var el = form.querySelector('[data-out="' + k + '"]');
      if (el) el.textContent = v;
    };
    set('monthly', money(r.monthly) + ' ' + t('cur_egp', 'ج.م'));
    set('down', money(r.down) + ' ' + t('cur_egp', 'ج.م'));
    set('financed', money(r.financed) + ' ' + t('cur_egp', 'ج.م'));
    set('interest', money(r.totalInterest) + ' ' + t('cur_egp', 'ج.م'));
    set('total', money(r.totalPaid) + ' ' + t('cur_egp', 'ج.م'));
    set('pshare', pct(r.principalShare) + '%');
    set('ishare', pct(r.interestShare) + '%');
    var a = form.querySelector('[data-bar="principal"]');
    var b = form.querySelector('[data-bar="interest"]');
    if (a) a.style.width = Math.max(0, Math.min(100, r.principalShare)) + '%';
    if (b) b.style.width = Math.max(0, Math.min(100, r.interestShare)) + '%';
    form.setAttribute('data-months', String(r.months));
  }

  function mount(el, opts) {
    if (!el) return;
    opts = opts || {};
    var id = el.getAttribute('data-calc-id') || ('c' + Math.random().toString(36).slice(2, 7));
    el.setAttribute('data-calc-id', id);
    el.innerHTML = markup({ id: id, price: opts.price || Number(el.getAttribute('data-price')) || 0, locked: opts.locked || el.hasAttribute('data-locked') });
    var form = el.querySelector('form');
    form.addEventListener('input', function (e) {
      var sync = e.target.getAttribute && e.target.getAttribute('data-calc-sync');
      if (sync) {
        var twin = form.querySelector('[name="' + sync + '"]');
        if (twin) twin.value = e.target.value;
      } else if (e.target.name) {
        var r = form.querySelector('[data-calc-sync="' + e.target.name + '"]');
        if (r) r.value = e.target.value;
      }
      paint(form);
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); paint(form); });
    paint(form);
  }

  window.AQCalc = { mount: mount, compute: compute, paint: paint };

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-calc]'), function (el) {
      mount(el, { price: Number(el.getAttribute('data-price')) || 0, locked: el.hasAttribute('data-locked') });
    });
  });
})();

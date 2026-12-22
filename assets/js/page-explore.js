/* المشروعات + دليل المناطق: صفحات بتتبني من AQ_CONTENT ومن وحدات الموقع */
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
  function lang() { return (window.I18N && I18N.lang) || 'ar'; }
  function L(o) { return o ? (o[lang()] || o.ar || '') : ''; }
  function money(n) { return window.AQ ? AQ.money(n) : String(Math.round(n)); }
  function units() { return (window.RE && RE.listings()) || []; }
  function data() { return window.AQ_CONTENT || { areas: [], projects: [] }; }
  function areaById(id) { return data().areas.filter(function (a) { return a.id === id; })[0]; }
  function projectById(id) { return data().projects.filter(function (p) { return p.id === id; })[0]; }
  function norm(s) {
    return String(s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /* متوسط سعر المتر من الوحدات المعروضة عندنا في المنطقة */
  function avgMeter(areaName) {
    var list = units().filter(function (l) {
      return l.size > 0 && l.price > 0 && norm(l.area) === norm(areaName);
    });
    if (!list.length) return 0;
    var sum = list.reduce(function (a, l) { return a + (l.price / l.size); }, 0);
    return sum / list.length;
  }

  /* ---------------- المشروعات ---------------- */
  function projectCard(p) {
      var a = areaById(p.areaId);
      var types = (p.unitTypes || []).map(function (u) { return L(u.name); }).join(' · ');
      return '<article class="proj-card">' +
        '<a class="proj-card__media" href="project.html?id=' + esc(p.id) + '">' +
          window.AQ.picture(p.photos[0], { alt: L(p.name) }) +
          '<span class="badge badge--sample">' + esc(t('badge_sample', 'بيانات تجريبية')) + '</span>' +
        '</a>' +
        '<div class="proj-card__body">' +
          '<h3><a href="project.html?id=' + esc(p.id) + '">' + esc(L(p.name)) + '</a></h3>' +
          '<p class="proj-card__dev">' + esc(L(p.dev)) + '</p>' +
          '<ul class="proj-card__meta">' +
            '<li>' + esc(t('proj_area', 'المنطقة')) + ': <b>' + esc(a ? L(a.name) : '') + '</b></li>' +
            '<li>' + esc(t('proj_from', 'يبدأ من')) + ': <b class="num">' + esc(money(p.from)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</b></li>' +
            '<li>' + esc(L(p.delivery)) + '</li>' +
          '</ul>' +
          (types ? '<p class="proj-card__types">' + esc(types) + '</p>' : '') +
          '<a class="btn btn--navy btn--sm" href="project.html?id=' + esc(p.id) + '">' + esc(t('proj_open', 'تفاصيل المشروع')) +
            '<svg class="ico ico--dir" viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"/></svg></a>' +
        '</div>' +
      '</article>';
  }

  function renderProjects() {
    var grid = document.getElementById('projects-grid');
    if (grid) grid.innerHTML = data().projects.map(projectCard).join('');
    var home = document.getElementById('home-projects');
    if (home) home.innerHTML = data().projects.slice(0, 3).map(projectCard).join('');
  }

  function renderProject() {
    var host = document.getElementById('project-detail');
    if (!host) return;
    var id = new URLSearchParams(location.search).get('id') || '';
    var p = projectById(id);
    var nf = document.getElementById('project-notfound');
    if (!p) { if (nf) nf.hidden = false; host.hidden = true; return; }
    host.hidden = false;
    var a = areaById(p.areaId);
    document.title = L(p.name) + ' | ' + ((window.RE && RE.cfg && RE.cfg.BRAND) || 'Al-Taqwa Real Estate');
    var crumb = document.getElementById('crumb-project');
    if (crumb) crumb.textContent = L(p.name);

    var main = document.getElementById('proj-gallery');
    var thumbs = document.getElementById('proj-thumbs');
    if (main) {
      main.innerHTML = AQ.picture(p.photos[0], { alt: L(p.name) }).replace('<img', '<img id="proj-main-img"');
    }
    if (thumbs && p.photos.length > 1) {
      thumbs.hidden = false;
      thumbs.innerHTML = p.photos.map(function (src, i) {
        return '<button type="button" data-shot="' + esc(src) + '" aria-current="' + (i === 0 ? 'true' : 'false') + '">' +
          '<img src="' + esc(src) + '" alt="" loading="lazy"></button>';
      }).join('');
      thumbs.addEventListener('click', function (e) {
        var b = e.target.closest('[data-shot]');
        if (!b) return;
        var img = document.getElementById('proj-main-img');
        if (img) img.src = b.getAttribute('data-shot');
        Array.prototype.forEach.call(thumbs.children, function (x) { x.setAttribute('aria-current', String(x === b)); });
      });
    }

    var head = document.getElementById('proj-head');
    if (head) {
      head.innerHTML =
        '<span class="badge badge--sample">' + esc(t('badge_sample', 'بيانات تجريبية')) + '</span>' +
        '<h1>' + esc(L(p.name)) + '</h1>' +
        '<p class="proj-sub">' + esc(L(p.dev)) + (a ? ' — ' + esc(L(a.name)) + '، ' + esc(L(a.gov)) : '') + '</p>' +
        '<p>' + esc(L(p.blurb)) + '</p>' +
        '<ul class="proj-facts">' +
          '<li><span>' + esc(t('proj_from', 'يبدأ من')) + '</span><b class="num">' + esc(money(p.from)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</b></li>' +
          '<li><span>' + esc(t('proj_delivery', 'التسليم')) + '</span><b>' + esc(L(p.delivery)) + '</b></li>' +
          '<li><span>' + esc(t('proj_types', 'أنواع الوحدات')) + '</span><b>' + esc((p.unitTypes || []).length + '') + '</b></li>' +
        '</ul>';
    }

    var am = document.getElementById('proj-amenities');
    if (am) {
      am.innerHTML = (p.amenities[lang()] || p.amenities.ar).map(function (x) {
        return '<li><svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0"/></svg><span>' + esc(x) + '</span></li>';
      }).join('');
    }

    var ut = document.getElementById('proj-units');
    if (ut) {
      ut.innerHTML = '<table class="mini-table"><thead><tr>' +
        '<th>' + esc(t('proj_unit_type', 'نوع الوحدة')) + '</th>' +
        '<th>' + esc(t('cmp_size', 'المساحة')) + '</th>' +
        '<th>' + esc(t('cmp_price', 'السعر')) + '</th>' +
        '<th>' + esc(t('cmp_per_meter', 'سعر المتر')) + '</th></tr></thead><tbody>' +
        p.unitTypes.map(function (u) {
          return '<tr><td>' + esc(L(u.name)) + '</td>' +
            '<td class="num">' + esc(money(u.size)) + ' ' + esc(t('unit_sqm', 'م²')) + '</td>' +
            '<td class="num">' + esc(money(u.price)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</td>' +
            '<td class="num">' + esc(money(u.price / u.size)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }

    /* فورم الاهتمام */
    var form = document.getElementById('proj-form');
    if (form) {
      form.setAttribute('data-project-id', p.id);
      form.setAttribute('data-project-name', L(p.name));
      var ctx = document.getElementById('proj-form-ctx');
      if (ctx) ctx.textContent = L(p.name) + (a ? ' — ' + L(a.name) : '');
    }
  }

  /* ---------------- المناطق ---------------- */
  function areaCard(a) {
      var avg = avgMeter(a.name.ar);
      var count = units().filter(function (l) { return norm(l.area) === norm(a.name.ar); }).length;
      return '<article class="area-card">' +
        '<a class="area-card__media" href="area.html?a=' + esc(a.id) + '">' +
          window.AQ.picture(a.photo, { alt: L(a.name) }) +
          '<span class="area-card__gov">' + esc(L(a.gov)) + '</span>' +
        '</a>' +
        '<div class="area-card__body">' +
          '<h3><a href="area.html?a=' + esc(a.id) + '">' + esc(L(a.name)) + '</a></h3>' +
          '<p>' + esc((L(a.desc) || '').slice(0, 120)) + '…</p>' +
          '<ul class="area-card__meta">' +
            (avg ? '<li><span>' + esc(t('area_avg_meter', 'متوسط سعر المتر')) + '</span><b class="num">' +
              esc(money(avg)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</b></li>' : '') +
            '<li><span>' + esc(t('area_units', 'وحدات متاحة')) + '</span><b class="num">' +
              (count > 0 ? String(count) : esc(t('area_none_now', 'مفيش وحدات متاحة دلوقتي'))) + '</b></li>' +
          '</ul>' +
          '<a class="btn btn--ghost btn--sm" href="area.html?a=' + esc(a.id) + '">' + esc(t('area_open', 'دليل المنطقة')) + '</a>' +
        '</div>' +
      '</article>';
  }

  function renderAreas() {
    var grid = document.getElementById('areas-grid');
    if (grid) grid.innerHTML = data().areas.map(areaCard).join('');
    var home = document.getElementById('home-areas');
    if (home) home.innerHTML = data().areas.slice(0, 4).map(areaCard).join('');
  }

  function renderArea() {
    var host = document.getElementById('area-detail');
    if (!host) return;
    var id = new URLSearchParams(location.search).get('a') || new URLSearchParams(location.search).get('id') || '';
    var a = areaById(id);
    var nf = document.getElementById('area-notfound');
    if (!a) { if (nf) nf.hidden = false; host.hidden = true; return; }
    host.hidden = false;
    document.title = L(a.name) + ' | ' + ((window.RE && RE.cfg && RE.cfg.BRAND) || 'Al-Taqwa Real Estate');
    var crumb = document.getElementById('crumb-area');
    if (crumb) crumb.textContent = L(a.name);

    var hero = document.getElementById('area-hero');
    if (hero) hero.innerHTML = '<img src="' + esc(a.photo) + '" alt="" width="1400" height="600">';

    var head = document.getElementById('area-head');
    var avg = avgMeter(a.name.ar);
    if (head) {
      head.innerHTML =
        '<h1>' + esc(L(a.name)) + '</h1>' +
        '<p class="area-sub">' + esc(L(a.gov)) + '</p>' +
        '<p>' + esc(L(a.desc)) + '</p>';
    }
    var facts = document.getElementById('area-facts');
    if (facts) {
      var hereCount = units().filter(function (l) { return norm(l.area) === norm(a.name.ar); }).length;
      facts.innerHTML =
        (avg ? '<li><span>' + esc(t('area_avg_meter', 'متوسط سعر المتر')) + '</span><b class="num">' +
          esc(money(avg)) + ' ' + esc(t('cur_egp', 'ج.م')) + '</b></li>' : '') +
        '<li><span>' + esc(t('area_units', 'وحدات متاحة')) + '</span><b>' +
          (hereCount > 0 ? '<span class="num">' + hereCount + '</span>' : esc(t('area_none_now', 'مفيش وحدات متاحة دلوقتي'))) + '</b></li>' +
        '<li><span>' + esc(t('area_gov', 'المحافظة')) + '</span><b>' + esc(L(a.gov)) + '</b></li>';
    }
    var near = document.getElementById('area-nearby');
    if (near) {
      near.innerHTML = (a.nearby[lang()] || a.nearby.ar).map(function (x) {
        return '<li><svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6"/></svg><span>' + esc(x) + '</span></li>';
      }).join('');
    }
    var list = document.getElementById('area-units');
    if (list) {
      var here = units().filter(function (l) { return norm(l.area) === norm(a.name.ar); });
      var emptyBox = document.getElementById('area-units-empty');
      if (here.length) {
        list.innerHTML = here.map(function (l) { return RE.card(l); }).join('');
        if (emptyBox) emptyBox.hidden = true;
      } else {
        list.innerHTML = '';
        if (emptyBox) emptyBox.hidden = false;
      }
      var all = document.getElementById('area-all-units');
      if (all) all.href = 'listings.html?area=' + encodeURIComponent(a.name.ar);
    }
    var calc = document.getElementById('area-calc');
    if (calc && window.AQCalc) {
      var here0 = units().filter(function (l) { return norm(l.area) === norm(a.name.ar) && l.price > 0; })[0];
      var seed = here0 ? here0.price : (avg ? Math.round((avg * 120) / 1000) * 1000 : 3000000);
      AQCalc.mount(calc, { price: Math.round(seed) });
    }
  }

  /* ---------------- إرسال فورم المشروع ---------------- */
  function postProjectLead(form) {
    var box = form.querySelector('.alert');
    var btn = form.querySelector('button[type="submit"]');
    var nameEl = form.querySelector('[name="name"]');
    var phoneEl = form.querySelector('[name="phone"]');
    var msgEl = form.querySelector('[name="message"]');
    function show(type, html) {
      if (!box) return;
      box.className = 'alert is-visible alert--' + type;
      box.innerHTML = html;
    }
    var name = (nameEl && nameEl.value || '').trim();
    var phone = (phoneEl && phoneEl.value || '').replace(/[٠-٩]/g, function (d) {
      return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    }).replace(/[\s\-()]/g, '');
    if (name.length < 3) { show('err', esc(t('err_name', 'اكتب اسمك بالكامل (3 حروف على الأقل).'))); nameEl && nameEl.focus(); return; }
    if (!/^(?:\+?20|0020|0)?1[0125]\d{8}$/.test(phone)) {
      show('err', esc(t('err_phone', 'رقم الموبايل مش صحيح. اكتبه بالشكل ده: 01xxxxxxxxx')));
      phoneEl && phoneEl.focus(); return;
    }
    var pid = form.getAttribute('data-project-id');
    var pname = form.getAttribute('data-project-name');
    var payload = {
      type: 'lead',
      name: name,
      phone: phone,
      message: (msgEl && msgEl.value || '').trim(),
      listing_code: 'PROJECT-' + pid,
      listing_title: pname,
      listing_area: '',
      listing_price: '',
      listing_url: location.href,
      request_type: 'اهتمام بمشروع',
      source: 'website',
      page_url: location.href
    };
    var cfg = (window.RE && RE.cfg) || window.SITE_CONFIG || {};
    var target = cfg.WEBHOOK_URL || cfg.API_URL;
    if (!target) { show('err', esc(t('err_no_target_short', 'الإرسال التلقائي مش متظبط لسه. كلمنا على واتساب.'))); return; }
    var original = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = t('sending', 'جاري الإرسال…'); }
    fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': (!cfg.WEBHOOK_URL && cfg.API_URL) ? 'text/plain;charset=utf-8' : 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      form.reset();
      show('ok', t('ok_project_lead', 'وصلنا طلبك ✓ هنكلمك على <span class="num">{phone}</span> بخصوص {project}.', { phone: esc(phone), project: esc(pname) }));
      if (btn) { btn.disabled = false; btn.textContent = original; }
    }).catch(function () {
      show('err', esc(t('err_send_short', 'حصلت مشكلة في الإرسال. جرّب تاني أو كلمنا على واتساب.')));
      if (btn) { btn.disabled = false; btn.textContent = original; }
    });
  }

  function initForms() {
    Array.prototype.forEach.call(document.querySelectorAll('form[data-project-form]'), function (form) {
      form.addEventListener('submit', function (e) { e.preventDefault(); postProjectLead(form); });
    });
  }

  function boot() {
    renderProjects();
    renderProject();
    renderAreas();
    renderArea();
    initForms();
  }
  document.addEventListener('DOMContentLoaded', boot);
  document.addEventListener('aq:listings', boot);
})();

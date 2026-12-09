/* Titon site – shared behaviour */
(function () {
  /* ===== Lead destination: put the Make webhook URL here when wiring ===== */
  var LEAD_WEBHOOK = "";
  var THANKS_URL = "thanks.html";

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var track = function (ev, extra) { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, extra || {})); };

  /* header + mobile bar */
  var top = document.getElementById('top'), mbar = document.getElementById('mbar');
  var onScroll = function () { var y = scrollY; if (top) top.classList.toggle('solid', y > 30); if (mbar) mbar.classList.toggle('show', y > 420); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* dropdown (click/keyboard) */
  document.querySelectorAll('.dd>button').forEach(function (b) {
    b.addEventListener('click', function () { var d = b.parentElement; var o = !d.classList.contains('open'); d.classList.toggle('open', o); b.setAttribute('aria-expanded', o); });
  });
  document.addEventListener('click', function (e) { document.querySelectorAll('.dd.open').forEach(function (d) { if (!d.contains(e.target)) { d.classList.remove('open'); d.querySelector('button').setAttribute('aria-expanded', 'false'); } }); });

  /* drawer */
  var drawer = document.getElementById('drawer');
  document.querySelectorAll('[data-drawer]').forEach(function (b) {
    b.addEventListener('click', function () { var o = b.dataset.drawer === 'open'; drawer.classList.toggle('open', o); document.body.style.overflow = o ? 'hidden' : ''; });
  });
  if (drawer) drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { drawer.classList.remove('open'); document.body.style.overflow = ''; }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) { drawer.classList.remove('open'); document.body.style.overflow = ''; } });

  /* reveal (elements are visible at rest; this only adds a lift) */
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });

  /* marquee */
  var mq = document.getElementById('marquee');
  if (mq) { var c = mq.firstElementChild.cloneNode(true); c.setAttribute('aria-hidden', 'true'); mq.appendChild(c); }

  /* rail */
  var rail = document.getElementById('rail');
  document.querySelectorAll('[data-rail]').forEach(function (b) { b.addEventListener('click', function () { rail.scrollBy({ left: -Number(b.dataset.rail) * rail.clientWidth * .7, behavior: 'smooth' }); }); });

  /* count up */
  var cio = new IntersectionObserver(function (es) { es.forEach(function (e) {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    var el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduce) return;
    var t0 = performance.now(); var step = function (t) { var p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }); }, { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { cio.observe(el); });

  /* 316 vs 304 */
  var cmp = document.getElementById('compare');
  if (cmp) {
    var CMP = {
      "304": { salt: 35, acid: 50, out: 40, life: 55, note: "304 היא נירוסטה טובה לשימוש פנימי רגיל. במגע עם מלח, חומרי ניקוי חזקים ולחות היא מתחילה להכתים ולהחליד." },
      "316": { salt: 92, acid: 88, out: 95, life: 92, note: "316 מכילה מוליבדן שמגן על המשטח. יקרה יותר בחומר הגלם, וזולה יותר לאורך השנים." }
    };
    var LBL = function (v) { return v >= 85 ? 'גבוהה מאוד' : v >= 50 ? 'בינונית' : 'נמוכה'; };
    var setG = function (g) {
      cmp.classList.toggle('is316', g === '316');
      cmp.querySelectorAll('[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.g === g); });
      Object.keys(CMP[g]).forEach(function (k) { if (k === 'note') return; var v = CMP[g][k]; cmp.querySelector('[data-b="' + k + '"]').style.width = v + '%'; cmp.querySelector('[data-v="' + k + '"]').textContent = LBL(v); });
      cmp.querySelector('.note').textContent = CMP[g].note;
    };
    cmp.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { setG(b.dataset.g); }); });
    setG('304');
    new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { setTimeout(function () { setG('316'); }, 700); o.disconnect(); } }); }, { threshold: .5 }).observe(cmp);
  }

  /* lightbox – any [data-lb] item; group = closest [data-lb-group] */
  var lb = document.getElementById('lb');
  if (lb) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('p'), list = [], i = 0;
    var show = function () { lbImg.src = list[i].src; lbImg.alt = list[i].cap; lbCap.textContent = list[i].cap; };
    document.addEventListener('click', function (e) {
      var it = e.target.closest('[data-lb]'); if (!it) return;
      var grp = it.closest('[data-lb-group]') || document.body;
      var items = Array.prototype.filter.call(grp.querySelectorAll('[data-lb]'), function (x) { return !x.closest('.hide') && !x.classList.contains('hide'); });
      list = items.map(function (x) { return { src: x.dataset.lb, cap: x.dataset.cap || '' }; });
      i = Math.max(0, items.indexOf(it)); show(); lb.showModal();
    });
    lb.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lbn]');
      if (a) { if (a.dataset.lbn === 'close') lb.close(); else { i = (i + Number(a.dataset.lbn) + list.length) % list.length; show(); } }
      else if (e.target === lb || e.target.classList.contains('lb-in')) lb.close();
    });
    addEventListener('keydown', function (e) { if (!lb.open) return; if (e.key === 'ArrowLeft') { i = (i + 1) % list.length; show(); } if (e.key === 'ArrowRight') { i = (i - 1 + list.length) % list.length; show(); } });
  }

  /* gallery filters + load more */
  document.querySelectorAll('[data-gallery]').forEach(function (sec) {
    var items = sec.querySelectorAll('.g'), more = sec.querySelector('.more'), filter = 'all', step = +(sec.dataset.step || 15), limit = step;
    var render = function () {
      var n = 0;
      items.forEach(function (el) { var m = filter === 'all' || el.dataset.cat === filter; var s = m && n < limit; if (m) n++; el.classList.toggle('hide', !s); });
      if (more) more.style.display = n > limit ? '' : 'none';
    };
    sec.querySelectorAll('[data-f]').forEach(function (b) {
      var c = sec.querySelector('.n', b); var cnt = b.dataset.f === 'all' ? items.length : sec.querySelectorAll('.g[data-cat="' + b.dataset.f + '"]').length;
      var nEl = b.querySelector('.n'); if (nEl) nEl.textContent = cnt;
      b.addEventListener('click', function () { filter = b.dataset.f; limit = step; sec.querySelectorAll('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); render(); });
    });
    if (more) more.querySelector('button').addEventListener('click', function () { limit += step; render(); });
    render();
  });

  /* rail product cards open lightbox via data-lb already */

  /* preselect */
  document.querySelectorAll('[data-pick]').forEach(function (a) { a.addEventListener('click', function () {
    var f = document.getElementById('leadForm'); if (!f) return;
    var r = f.querySelector('input[name="type"][value="' + a.dataset.pick + '"]'); if (r) r.checked = true;
    if (a.dataset.product && f.product) f.product.value = a.dataset.product;
  }); });

  /* click tracking */
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-track]'); if (a) track(a.dataset.track); });

  /* forms */
  var phoneOk = function (v) { return /^0(5\d|7\d|[2-489])\d{7}$/.test(v.replace(/[\s\-()+]/g, '').replace(/^972/, '0')); };
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var get = function (n) { var el = form.elements[n]; return el ? (el.value || '').trim() : ''; };
      var name = get('name'), phone = get('phone'), ok = true, first = null;
      var mark = function (n, bad) { var el = form.elements[n]; if (!el) return; var f = el.closest('.field'); if (f) f.classList.toggle('bad', bad); el.setAttribute('aria-invalid', bad); if (bad && !first) first = el; if (bad) ok = false; };
      mark('name', !name); mark('phone', !phoneOk(phone));
      var em = get('email'); if (form.elements.email && em) mark('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em));
      if (!ok) { first.focus(); return; }
      var btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'שולח…';
      var qs = new URLSearchParams(location.search);
      var data = { name: name, phone: phone, email: em, type: get('type'), product: get('product') || form.dataset.product || '', message: get('msg'), form: form.dataset.lead, page: location.pathname,
        utm_source: qs.get('utm_source') || '', utm_medium: qs.get('utm_medium') || '', utm_campaign: qs.get('utm_campaign') || '', utm_content: qs.get('utm_content') || '', utm_term: qs.get('utm_term') || '' };
      track('generate_lead', { lead_form: data.form, lead_type: data.type || data.product });
      try { sessionStorage.setItem('titon_lead', JSON.stringify({ name: name, phone: phone, type: data.type, product: data.product, message: data.message })); } catch (_) {}
      var go = function () { location.href = THANKS_URL; };
      if (LEAD_WEBHOOK) { fetch(LEAD_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true }).catch(function () {}).then(go); setTimeout(go, 2500); }
      else go();
    });
    form.addEventListener('input', function (e) { var f = e.target.closest('.field'); if (f && f.classList.contains('bad')) { f.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); } });
  });

  /* thanks page: prefilled WhatsApp */
  var wa = document.getElementById('waThanks');
  if (wa) {
    var d = null; try { d = JSON.parse(sessionStorage.getItem('titon_lead') || 'null'); } catch (_) {}
    if (d) {
      var txt = 'היי טל, השארתי פרטים באתר של תיתון.\nשם: ' + d.name + '\nטלפון: ' + d.phone + (d.type ? '\nסוג: ' + d.type : '') + (d.product ? '\nמוצר: ' + d.product : '') + (d.message ? '\nפרטים: ' + d.message : '');
      wa.href = 'https://wa.me/972509995901?text=' + encodeURIComponent(txt);
      var nm = document.getElementById('thName'); if (nm && d.name) nm.textContent = ', ' + d.name.split(' ')[0];
    }
  }
})();

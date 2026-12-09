(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ROOT = document.body.dataset.root || '';
  const NE = window.NE || { items: [], wa: '' };
  const BY = Object.fromEntries(NE.items.map(i => [i.sku, i]));
  const HEART = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const waLink = t => `https://wa.me/${NE.wa}?text=${encodeURIComponent(t)}`;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const cardHTML = (it, cls = '') => `<article class="card ${cls}"><a class="card-a" href="${ROOT}${it.url}"><div class="card-img${it.img2 ? ' has2' : ''}"><img class="i1" src="${ROOT}${it.img}" alt="${esc(it.alt)}" loading="lazy">${it.img2 ? `<img class="i2" src="${ROOT}${it.img2}" alt="" loading="lazy">` : ''}${it.out ? '<span class="tag tag-out">כרגע חסר</span>' : ''}</div><div class="card-t"><h3>${esc(it.name)}</h3><p class="sub">${esc(it.sub)}</p><p class="pr${it.price ? '' : ' ask'}">${it.price ? esc(it.price) : 'מחיר בבירור'}</p></div></a><button type="button" class="fav" data-fav="${it.sku}" aria-pressed="false" aria-label="שמירת ${esc(it.name)}">${HEART}</button></article>`;

  // ---------------------------------------------------------------- dialogs
  const openDlg = id => { const d = document.getElementById(id); if (!d || d.open) return; d.showModal(); document.documentElement.style.overflow = 'hidden'; d.dispatchEvent(new Event('opened')); };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); $$('dialog[open]').forEach(d => d.close()); openDlg(o.dataset.open); return; }
    const c = e.target.closest('[data-close]'); if (c) { c.closest('dialog')?.close(); return; }
    if (e.target.tagName === 'DIALOG') e.target.close();          // click on the backdrop
  });
  $$('dialog').forEach(d => d.addEventListener('close', () => { if (!$('dialog[open]')) document.documentElement.style.overflow = ''; }));

  // header hairline once the page scrolls
  const hdr = $('#hdr');
  const onScroll = () => hdr?.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------------------------------------------------------------- saved shoes ("שמורים")
  const FK = 'ne-fav-v1';
  let favs = store.get(FK, []).filter(f => BY[f.sku]);
  const isFav = sku => favs.some(f => f.sku === sku);
  const saveFavs = () => { store.set(FK, favs); paintFavs(); };
  function paintFavs() {
    $$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', isFav(b.dataset.fav)));
    $$('[data-fav-count]').forEach(b => { b.textContent = favs.length; b.hidden = favs.length === 0; });
    const list = $('#favsList'); if (!list) return;
    if (!favs.length) {
      list.innerHTML = '<div class="favs-empty"><b>עוד לא שמרתם נעליים</b>לוחצים על הלב ליד נעל, והיא נשמרת כאן. אחר כך שולחים לנו את הרשימה, ובודקים בשבילכם מידות ומלאי.</div>';
      $('#favsFoot').hidden = true; return;
    }
    $('#favsFoot').hidden = false;
    list.innerHTML = favs.map(f => {
      const it = BY[f.sku];
      const opts = ['<option value="">בחירת מידה</option>', ...it.sizes.map(z => `<option${z === f.size ? ' selected' : ''}>${z}</option>`)].join('');
      return `<div class="fav-item"><a class="fi-img" href="${ROOT}${it.url}"><img src="${ROOT}${it.img}" alt=""></a><div><a href="${ROOT}${it.url}"><b>${esc(it.name)}</b></a><span class="fi-sub">${esc(it.sub)}</span><br><select data-fsize="${it.sku}" aria-label="מידה עבור ${esc(it.name)}">${opts}</select></div><button class="icon-btn" data-unfav="${it.sku}" aria-label="הסרה מהרשימה">${X.replace('<svg', '<svg class="ico sm"')}</button></div>`;
    }).join('');
    const lines = favs.map((f, i) => { const it = BY[f.sku]; return `${i + 1}. ${it.brand ? it.brand + ' ' : ''}${it.name} (${it.sku})${f.size ? `, מידה ${f.size}` : ''}`; });
    $('#favsSend').href = waLink(`היי, אשמח לבדוק מלאי לנעליים ששמרתי באתר:\n${lines.join('\n')}`);
  }
  const toggleFav = (sku, size) => {
    if (isFav(sku)) favs = favs.filter(f => f.sku !== sku);
    else favs.unshift({ sku, size: size || '' });
    saveFavs();
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fav]'); if (b) { e.preventDefault(); toggleFav(b.dataset.fav, b.dataset.fav === PDP_SKU ? chosenSize : ''); return; }
    const u = e.target.closest('[data-unfav]'); if (u) { favs = favs.filter(f => f.sku !== u.dataset.unfav); saveFavs(); }
  });
  document.addEventListener('change', e => {
    const s = e.target.closest('[data-fsize]'); if (!s) return;
    const f = favs.find(x => x.sku === s.dataset.fsize); if (f) { f.size = s.value; saveFavs(); }
  });
  window.addEventListener('storage', e => { if (e.key === FK) { favs = store.get(FK, []).filter(f => BY[f.sku]); paintFavs(); } });

  // ---------------------------------------------------------------- search
  const q = $('#q');
  if (q) {
    const norm = s => String(s).toLowerCase().replace(/[׳'"״־-]/g, ' ').replace(/\s+/g, ' ').trim();
    const idx = NE.items.map(it => ({ it, hay: norm([it.name, it.brand, it.style, it.color, it.colors, it.gender, it.model, it.cat, it.sku].join(' ')) }));
    const run = () => {
      const v = norm(q.value);
      $('#qHint').hidden = !!v;
      if (!v) { $('#qRes').innerHTML = ''; $('#qCount').textContent = ''; return; }
      const words = v.split(' ');
      const hits = idx.filter(x => words.every(w => x.hay.includes(w))).map(x => x.it);
      $('#qCount').textContent = hits.length ? `${hits.length} תוצאות` : 'לא מצאנו נעליים שמתאימות לחיפוש. נסו מילה אחרת, למשל "מוקסין" או "ריצה".';
      $('#qRes').innerHTML = hits.slice(0, 20).map(it => `<a class="sr" href="${ROOT}${it.url}"><span class="card-img"><img class="i1" src="${ROOT}${it.img}" alt=""></span><b>${esc(it.name)}</b><span>${esc(it.sub)}</span></a>`).join('');
    };
    q.addEventListener('input', run);
    $$('#qHint [data-q]').forEach(b => b.addEventListener('click', () => { q.value = b.dataset.q; run(); q.focus(); }));
    $('#search').addEventListener('opened', () => { q.focus(); q.select(); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('#qRes a'); if (a) location.href = a.href; } });
  }
  addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openDlg('search'); } });

  // ---------------------------------------------------------------- carousels
  function initCarousel(sec) {
    const track = $('.track', sec), prev = $('[data-dir="prev"]', sec), next = $('[data-dir="next"]', sec);
    if (!track || !prev) return;
    const sign = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    const step = () => track.clientWidth * 0.9;
    const update = () => {
      const x = Math.abs(track.scrollLeft), max = track.scrollWidth - track.clientWidth;
      prev.disabled = x < 4; next.disabled = x >= max - 4;
      $('.arrows', sec).hidden = max <= 4;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -sign * step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: sign * step(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update();
    sec._update = update;
  }
  $$('.sec').forEach(initCarousel);

  // ---------------------------------------------------------------- collection pages
  const grid = $('#grid');
  if (grid) {
    const plp = $('#plp'), side = $('#side'), sort = $('#sort');
    const cards = $$('.card', grid);
    const boxes = $$('#side input[type=checkbox]');
    const mobile = matchMedia('(max-width:1080px)');
    const wanted = () => { const w = {}; boxes.filter(b => b.checked).forEach(b => (w[b.name] ||= new Set()).add(b.value)); return w; };
    const vals = (c, k) => (c.dataset[k] || '').split('|');   // a card can carry several values (colours)
    const passes = (c, w, skip) => Object.entries(w).every(([k, set]) => k === skip || vals(c, k).some(v => set.has(v)));
    const render = (url = true) => {
      const w = wanted();
      const shown = cards.filter(c => passes(c, w));
      cards.forEach(c => { c.hidden = !shown.includes(c); });
      $('#count').textContent = `(${shown.length})`;
      $('#applyCount').textContent = shown.length;
      $('#empty').hidden = shown.length > 0;
      boxes.forEach(b => {
        const n = cards.filter(c => passes(c, w, b.name) && vals(c, b.name).includes(b.value)).length;
        const lab = b.closest('label'); const cEl = $('.c', lab); if (cEl) cEl.textContent = n;
        const off = n === 0 && !b.checked; b.disabled = off; lab.classList.toggle('off', off);
      });
      const act = boxes.filter(b => b.checked);
      $('#chips').innerHTML = act.map(b => `<button type="button" class="chip" data-i="${boxes.indexOf(b)}" aria-label="הסרת הסינון ${esc(b.value)}">${esc(b.value)}${X}</button>`).join('') + (act.length > 1 ? '<button type="button" class="clear-all" data-all>ניקוי הכול</button>' : '');
      $('#chips').hidden = !act.length;
      if (url) {
        const p = new URLSearchParams();
        Object.entries(w).forEach(([k, set]) => set.forEach(v => p.append(k, v)));
        if (sort.value !== 'n') p.set('sort', sort.value);
        history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
      }
    };
    const doSort = () => {
      const by = sort.value;
      const key = c => by === 'name' ? c.dataset.name : by === 'brand' ? (c.dataset.brand || 'ת') + ' ' + c.dataset.name : +c.dataset.n;
      [...cards].sort((a, b) => { const A = key(a), B = key(b); return typeof A === 'number' ? A - B : A.localeCompare(B, 'he'); }).forEach(c => grid.appendChild(c));
    };
    const params = new URLSearchParams(location.search);
    ['style', 'gender', 'brand', 'color'].forEach(k => params.getAll(k).forEach(v => { const b = boxes.find(x => x.name === k && x.value === v); if (b) b.checked = true; }));
    if (params.get('sort')) sort.value = params.get('sort');
    const glide = fn => { const done = window.NE_FLIP?.(cards); fn(); done?.(); };   // motion.js: cards glide to their new place
    boxes.forEach(b => b.addEventListener('change', () => glide(render)));
    sort.addEventListener('change', () => glide(() => { doSort(); render(); }));
    $('#chips').addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-all')) boxes.forEach(b => b.checked = false); else boxes[+t.dataset.i].checked = false;
      glide(render);
    });
    const clearAll = () => glide(() => { boxes.forEach(b => b.checked = false); render(); });
    $('#clear').addEventListener('click', clearAll); $('#emptyClear').addEventListener('click', clearAll);
    const tgl = $('#toggleSide');
    const openPanel = o => { side.classList.toggle('open', o); document.documentElement.style.overflow = o ? 'hidden' : ''; };
    tgl.addEventListener('click', () => {
      if (mobile.matches) { openPanel(true); return; }
      const hidden = plp.classList.toggle('no-side'); tgl.setAttribute('aria-expanded', !hidden);
    });
    $('#sideClose').addEventListener('click', () => openPanel(false));
    $('#sideApply').addEventListener('click', () => { openPanel(false); scrollTo({ top: grid.getBoundingClientRect().top + scrollY - 120 }); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('open')) openPanel(false); });
    mobile.addEventListener('change', () => openPanel(false));
    doSort(); render(false);
  }

  // ---------------------------------------------------------------- product page
  const PDP = $('.pdp-page');
  const PDP_SKU = PDP?.dataset.sku;
  let chosenSize = '', chosenColor = '';
  if (PDP) {
    const imgs = window.NE_IMGS || [];
    const slides = $('#slides'), thumbs = $$('.th'), count = $('#gCount');
    const sign = getComputedStyle(slides).direction === 'rtl' ? -1 : 1;
    let cur = 0;
    const cws = $$('.cws button.cw');
    // slide -> colour. A colour may have several angles (data-views): the thumbs then show that colour's angles.
    const C = window.NE_C || imgs.map((_, i) => i), START = window.NE_START || imgs.map((_, i) => i);
    const views = $('#gal')?.hasAttribute('data-views');
    const go = i => { cur = (i + imgs.length) % imgs.length; slides.scrollTo({ left: sign * cur * slides.clientWidth, behavior: 'smooth' }); mark(); };
    const mark = () => {
      const c = C[cur] ?? 0;
      thumbs.forEach((t, i) => { t.setAttribute('aria-current', i === cur); if (views) t.hidden = +t.dataset.c !== c; });
      if (count) count.textContent = views ? `${cur - START[c] + 1} / ${C.filter(x => x === c).length}` : `${cur + 1} / ${imgs.length}`;
      if (cws.length) {   // the photo shown = the colour chosen
        cws.forEach((b, i) => b.setAttribute('aria-pressed', i === c));
        $('#cwName').textContent = cws[c].dataset.label; chosenColor = cws[c].dataset.name; paintMsg();
        const st = cws[c].dataset.stock, line = $('#stockLine');   // stock follows the colour shown
        if (st && line) { line.className = `stock st-${st}`; $('#stockTxt').textContent = cws[c].dataset.msg; }
      }
    };
    cws.forEach(b => b.addEventListener('click', () => go(START[+b.dataset.cw])));
    slides.addEventListener('scroll', () => { const i = Math.round(Math.abs(slides.scrollLeft) / slides.clientWidth); if (i !== cur) { cur = i; mark(); } }, { passive: true });
    thumbs.forEach(t => { t.addEventListener('click', () => go(+t.dataset.i)); t.addEventListener('mouseenter', () => go(+t.dataset.i)); });
    $$('[data-g]').forEach(b => b.addEventListener('click', () => go(cur + +b.dataset.g)));
    // hover zoom that follows the cursor (mouse only), click opens the full view
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      $$('.slide-i').forEach(s => {
        s.addEventListener('mousemove', e => { const r = s.getBoundingClientRect(); s.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`); s.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`); });
        s.addEventListener('mouseenter', () => s.classList.add('zoom'));
        s.addEventListener('mouseleave', () => s.classList.remove('zoom'));
      });
    }
    const viewer = $('#viewer'), vImg = $('#vImg'); let vi = 0;
    const show = i => { vi = (i + imgs.length) % imgs.length; vImg.src = imgs[vi]; };
    $$('.slide-i').forEach(s => {
      const open = () => { show(+s.dataset.i); openDlg('viewer'); };
      s.addEventListener('click', open);
      s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    $$('[data-v]').forEach(b => b.addEventListener('click', () => show(vi + +b.dataset.v)));
    viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(vi + 1); if (e.key === 'ArrowRight') show(vi - 1); });

    // size → WhatsApp message, sticky bar, saved list
    const base = $('#buyWa').dataset.msg;
    chosenColor = $('#buyWa').dataset.color || '';
    function paintMsg() {   // WhatsApp text = shoe + colour + size
      const parts = [chosenColor && `צבע ${chosenColor}`, chosenSize && `מידה ${chosenSize}`].filter(Boolean);
      const href = waLink(parts.length ? `${base} ${parts.join(', ')}.` : base);
      $('#buyWa').href = href; $('#barWa').href = href; $$('[data-wa-size]').forEach(x => { x.href = href; });
    }
    const setSize = z => {
      chosenSize = z;
      $$('.sz').forEach(b => b.setAttribute('aria-pressed', b.dataset.size === z));
      $('#sizeLabel').textContent = z ? `מידה ${z}` : 'בחירת מידה';
      paintMsg();
      $('#barSize').textContent = z ? `מידה ${z}` : 'בחרו מידה';
      const f = favs.find(x => x.sku === PDP_SKU); if (f) { f.size = z; saveFavs(); }
      try { sessionStorage.setItem('ne-size-' + PDP_SKU, z); } catch {}
    };
    $$('.sz').forEach(b => b.addEventListener('click', () => setSize(b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.size)));
    let saved = ''; try { saved = sessionStorage.getItem('ne-size-' + PDP_SKU) || ''; } catch {}
    const favSize = favs.find(x => x.sku === PDP_SKU)?.size;
    if (favSize || saved) setSize(favSize || saved);

    // recently viewed
    const RK = 'ne-recent-v1';
    const recent = [PDP_SKU, ...store.get(RK, []).filter(s => s !== PDP_SKU && BY[s])].slice(0, 12);
    store.set(RK, recent);
    const others = recent.slice(1).map(s => BY[s]);
    const rs = $('#recentSec');
    if (rs && others.length) { $('.track', rs).innerHTML = others.map(it => cardHTML(it, 'slide')).join(''); rs.hidden = false; rs._update?.(); }
  }

  paintFavs();
})();

// Conversion helpers: floating WhatsApp button, the moving announcement bar, and Meta Pixel events (only if a pixel is installed).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const NE = window.NE || { wa: '' };
  const waLink = t => `https://wa.me/${NE.wa}?text=${encodeURIComponent(t)}`;

  // ---- floating WhatsApp: the message says which page the person is on
  const fab = $('#waFloat');
  if (fab) {
    const pageMsg = () => {
      const buy = $('#buyWa');                       // product page: same message as the main button, with the chosen size
      if (buy) return buy.href;
      const h1 = $('h1')?.innerText.replace(/\s*\(\d+\)$/, '').replace(/\s+/g, ' ').trim();
      const home = !!$('.hero');
      return waLink(home || !h1 ? 'היי, הגעתי מהאתר ואשמח לשאול על נעליים' : `היי, הגעתי מהאתר (${h1}) ואשמח לשאול על נעליים`);
    };
    const sync = () => { fab.href = pageMsg(); };
    sync();
    ['pointerdown', 'focus'].forEach(ev => fab.addEventListener(ev, sync));
    // a one-time hint, once per visit, a few seconds in
    const tip = $('.wa-tip', fab);
    let shown = false; try { shown = sessionStorage.getItem('ne-wa-tip') === '1'; } catch {}
    if (tip && !shown) {
      setTimeout(() => {
        fab.classList.add('tip-on');
        try { sessionStorage.setItem('ne-wa-tip', '1'); } catch {}
        setTimeout(() => fab.classList.remove('tip-on'), 6000);
      }, 7000);
    }
  }

  // ---- announcement bar: pause/play (moving content must be stoppable)
  const ann = $('.announce');
  const pause = $('.ann-pause');
  if (ann && pause) {
    pause.addEventListener('click', () => {
      const p = ann.classList.toggle('paused');
      pause.setAttribute('aria-pressed', p);
      pause.setAttribute('aria-label', p ? 'הפעלת ההודעות' : 'עצירת ההודעות');
    });
  }

  // ---- Meta Pixel (fires only when fbq exists: set PIXEL_ID in build.py)
  const track = (ev, data) => { try { window.fbq?.('track', ev, data); } catch {} };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    track('Contact', { content_name: document.title.split(' | ')[0] });
  });
  const pdp = $('.pdp-page');
  if (pdp) track('ViewContent', { content_ids: [pdp.dataset.sku], content_type: 'product', content_name: $('h1')?.innerText });
})();

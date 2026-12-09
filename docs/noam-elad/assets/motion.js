// Motion with GSAP. Quiet on purpose: a shop, not a show.
// 1. Home hero settles in once on load.  2. Product grid glides when filtering/sorting (Flip).  3. The save heart pops.
// No scroll animations (the site's direction). Everything is off under prefers-reduced-motion, and the page is fully visible without JS.
(() => {
  if (!window.gsap) return;
  const { gsap } = window;
  if (window.Flip) gsap.registerPlugin(window.Flip);
  gsap.defaults({ ease: 'power2.out', duration: 0.6 });
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // 1. hero: logo → rule → line → buttons, while the row of shoes rises into place one by one
    const hero = document.querySelector('.hero2');
    if (hero) {
      const q = s => hero.querySelector(s);
      const shoes = [...hero.querySelectorAll('.h2-shoe')].filter(el => el.offsetParent);
      const tl = gsap.timeline({ delay: 0.1 });
      tl.from([q('.hl-en'), q('.hl-he')], { autoAlpha: 0, y: 14, stagger: 0.12 }, 0)
        .fromTo(q('.hl-rule'), { clipPath: 'inset(-12px 50% -12px 50%)' }, { clipPath: 'inset(-12px -12px -12px -12px)', duration: 0.7, ease: 'power3.inOut' }, 0.15)
        .from([q('.h2-lede'), q('.h2-cta'), q('.hero-note')], { autoAlpha: 0, y: 12, stagger: 0.1 }, 0.35)
        .from(shoes, { autoAlpha: 0, y: 40, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }, 0.3);
    }

    // 2. grid: app.js asks for a "before" snapshot, changes the grid, then calls the returned function
    let cleanup = null;
    window.NE_FLIP = cards => {
      if (!window.Flip) return null;
      cleanup?.kill();
      const state = Flip.getState(cards);
      gsap.killTweensOf(cards);   // a new click mid-animation starts clean
      return () => Flip.from(state, {
        duration: 0.45, ease: 'power2.inOut', scale: false, nested: true,
        onEnter: els => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.35, delay: 0.1 }),
        onLeave: els => gsap.to(els, { opacity: 0, duration: 0.2 }),
        // leave no inline styles behind: the cards go back to pure CSS
        onComplete: () => { cleanup = gsap.delayedCall(0.5, () => gsap.set(cards, { clearProps: 'all' })); },
      });
    };

    // 3. heart: a small pop only when something gets saved
    const pop = e => {
      const b = e.target.closest('.fav, .fav-wide'); if (!b) return;
      requestAnimationFrame(() => {
        if (b.getAttribute('aria-pressed') !== 'true') return;
        gsap.fromTo(b.querySelector('svg'), { scale: 0.7 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', overwrite: true });
      });
    };
    document.addEventListener('click', pop);

    return () => { window.NE_FLIP = null; document.removeEventListener('click', pop); };
  });
})();

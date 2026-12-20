/* AutopilotSEO site: menu, features dropdown, click-to-load YouTube. No dependencies. */
(function () {
  var hdr = document.getElementById('hdr');
  var burger = hdr && hdr.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () {
    var open = hdr.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  });
  var dd = hdr && hdr.querySelector('.dd');
  if (dd) {
    var btn = dd.querySelector('button');
    var set = function (o) { dd.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!dd.classList.contains('open')); });
    if (window.matchMedia('(hover:hover) and (min-width:1061px)').matches) {
      var t; dd.addEventListener('mouseenter', function () { clearTimeout(t); set(true); });
      dd.addEventListener('mouseleave', function () { t = setTimeout(function () { set(false); }, 180); });
    }
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); if (hdr.classList.contains('open')) burger.click(); } });
  }
  document.querySelectorAll('.video[data-yt]').forEach(function (v) {
    v.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + v.dataset.yt + '?autoplay=1&rel=0&modestbranding=1';
      f.title = v.getAttribute('aria-label').replace('Play video: ', '');
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      v.replaceChildren(f); v.removeAttribute('aria-label'); v.style.cursor = 'default';
    }, { once: true });
  });
})();

// blog: highlight the section being read in the sidebar contents
(function () {
  var links = document.querySelectorAll('.side-toc a');
  if (!links.length || !('IntersectionObserver' in window)) return;
  var map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('on'); });
      var a = map[e.target.id]; if (a) { a.classList.add('on'); var box = a.closest('.side-toc'); if (box && box.scrollHeight > box.clientHeight) box.scrollTop = a.offsetTop - box.clientHeight / 2; }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  document.querySelectorAll('.prose h2[id]').forEach(function (h) { io.observe(h); });
})();

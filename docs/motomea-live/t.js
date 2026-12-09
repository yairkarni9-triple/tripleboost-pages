/* TripleBoost site tracker for motomea.com. Loaded by one Custom HTML tag in GTM.
   Sends anonymous visit events (page views, time, scroll, clicks, form starts and sent forms). No personal data. */
(function () {
  if (window.__tbmt) return;
  window.__tbmt = 1;

  var EP = "https://motomea-live.netlify.app/api/collect";
  var params = {};
  try { new URLSearchParams(location.search).forEach(function (v, k) { params[k] = v; }); } catch (e) {}

  var test = false;
  try {
    if (params.tbmt_debug === "1") sessionStorage.setItem("tbmt_test", "1");
    test = sessionStorage.getItem("tbmt_test") === "1";
  } catch (e) {}
  // Skip site editors (logged-in WordPress users), unless testing.
  if (!test && (document.getElementById("wpadminbar") || (document.body && /\blogged-in\b/.test(document.body.className)))) return;

  function uid() { return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
  var sid, st, vid;
  try {
    sid = sessionStorage.getItem("tbmt_sid");
    st = +sessionStorage.getItem("tbmt_st") || 0;
    if (!sid || !st) { sid = uid(); st = Date.now(); sessionStorage.setItem("tbmt_sid", sid); sessionStorage.setItem("tbmt_st", String(st)); }
  } catch (e) { sid = uid(); st = Date.now(); }
  try {
    vid = localStorage.getItem("tbmt_vid");
    if (!vid) { vid = uid(); localStorage.setItem("tbmt_vid", vid); }
  } catch (e) { vid = null; }

  var pv = uid();
  var path = location.pathname;
  var q = [];

  function ev(t, n, v, d) {
    var o = { t: t };
    if (n != null) o.n = String(n).slice(0, 200);
    if (v != null) o.v = v;
    if (d) o.d = d;
    q.push(o);
    if (q.length >= 30) flush();
  }
  function flush() {
    if (!q.length) return;
    var body = JSON.stringify({ sid: sid, vid: vid, st: st, pv: pv, p: path, test: test, events: q.splice(0, 40) });
    try { if (navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([body], { type: "text/plain" }))) return; } catch (e) {}
    try { fetch(EP, { method: "POST", body: body, keepalive: true, headers: { "content-type": "text/plain" } }); } catch (e) {}
  }

  // Page view
  var ref = "";
  try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
  var mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
  var lang = (path.toLowerCase().match(/^\/(de|es|fr|hi|it|ja|ko|pl|pt|vi|zh)(\/|$)/) || [])[1] || "en";
  ev("page_view", (document.title || "").replace(/\s*[-|–]\s*Motomea.*$/i, "").slice(0, 120), null, {
    device: mobile ? "mobile" : "desktop", ref: ref, lang: lang,
    utm_source: params.utm_source || "", utm_medium: params.utm_medium || "", utm_campaign: params.utm_campaign || "",
    utm_content: params.utm_content || "", gclid: params.gclid ? "1" : "", fbclid: params.fbclid ? "1" : "", li: params.li_fat_id ? "1" : ""
  });

  // Active time on the page
  var active = 0, last = Date.now(), sent = 0;
  function tick() { var n = Date.now(); if (document.visibilityState === "visible") active += Math.min(n - last, 15000) / 1000; last = n; }
  setInterval(function () { tick(); var a = Math.round(active); if (a - sent >= 10) { sent = a; ev("ping", null, a); } }, 5000);
  setInterval(flush, 5000);
  function bye() { tick(); var a = Math.round(active); if (a > sent) { sent = a; ev("ping", null, a); } flush(); }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") bye(); else last = Date.now(); });
  window.addEventListener("pagehide", bye);

  // Scroll depth
  var marks = [25, 50, 75, 90, 100];
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h <= 0) return;
    var pct = Math.min(100, Math.round(window.scrollY / h * 100));
    while (marks.length && pct >= marks[0]) ev("scroll", null, marks.shift());
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  // Clicks
  function label(el) { return (el.getAttribute("aria-label") || el.innerText || el.title || "").replace(/\s+/g, " ").replace(/-+>$/, "").trim().slice(0, 60); }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a,button,[role=button]") : null;
    if (!a) return;
    var href = (a.getAttribute("href") || "").trim();
    var l = label(a);
    if (/^mailto:/i.test(href)) return ev("click", "מייל");
    if (/^tel:/i.test(href)) return ev("click", "טלפון");
    if (/\.pdf(\?|#|$)/i.test(href)) return ev("click", "PDF: " + (l || href.split("/").pop()));
    if (/contact-us/i.test(href)) return ev("click", "Contact us");
    if (a.className && /popmake-\d+/.test(a.className)) return ev("click", "ברושור: " + (l || "פתיחה"));
    if (a.closest("nav, .elementor-nav-menu, .menu")) return ev("click", "תפריט: " + l);
    if (a.hostname && /^https?:/i.test(href) && a.hostname.indexOf("motomea.com") < 0) return ev("click", "קישור החוצה: " + a.hostname.replace(/^www\./, ""));
    if (l) ev("click", l);
  }, true);

  // Forms: which form, started, sent
  function formName(el) {
    var pop = el.closest && el.closest(".pum");
    if (pop) {
      try { var slug = JSON.parse(pop.getAttribute("data-popmake") || "{}").slug || ""; if (/brochure/.test(slug)) return "brochure"; if (slug) return "popup: " + slug; } catch (e) {}
      return "brochure";
    }
    if (el.closest && el.closest(".wpcf7")) return "contact";
    var f = el.closest && el.closest("form");
    if (f && f.classList.contains("elementor-form")) return "elementor: " + (f.getAttribute("name") || "form");
    return "form";
  }
  var started = {};
  document.addEventListener("focusin", function (e) {
    var t = e.target;
    var f = t && t.closest ? t.closest("form") : null;
    if (!f || t.type === "hidden" || t.type === "submit") return;
    if (f.getAttribute("role") === "search" || /search/i.test(f.className) || t.type === "search") return;
    var k = formName(t);
    if (!started[k]) { started[k] = 1; ev("form", "start", null, { form: k }); }
  }, true);
  document.addEventListener("wpcf7mailsent", function (e) { ev("lead", formName(e.target)); flush(); }, false);

  function withJQ(fn) { if (window.jQuery) fn(window.jQuery); else window.addEventListener("load", function () { if (window.jQuery) fn(window.jQuery); }); }
  withJQ(function ($) {
    $(document).on("submit_success", function (e) { ev("lead", formName(e.target)); flush(); });
  });

  setTimeout(flush, 1500);
})();

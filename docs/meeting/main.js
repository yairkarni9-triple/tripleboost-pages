/* Meeting booking page (pages.tripleboost.net/meeting). Server: supabase/functions/booking. #m=<token> opens an existing meeting. */
(function () {
  'use strict';
  var API = 'https://bbupowzicprgtfltyepd.supabase.co/functions/v1/booking';
  var OTHER = 'https://calendly.com/yair-karni-tripleboost/intro-meeting'; // shown only when our calendar can't be reached
  var TZ = 'Asia/Jerusalem', KEEP = 'tb-meeting-v1';
  var card = document.querySelector('[data-card]');
  var token = (location.hash.match(/^#m=([a-z]{24})$/) || [])[1] || '';
  var days = {}, month = '', day = '', slot = '', current = null, busy = false;
  var form = {};
  try { form = JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch (e) { form = {}; }

  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var WEEK = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function il(iso) { var p = {}; fmt.formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; }); return { day: p.year + '-' + p.month + '-' + p.day, hm: p.hour + ':' + p.minute }; }
  function dayName(d) { var p = d.split('-').map(Number); return 'יום ' + WEEK[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] + ', ' + p[2] + ' ב' + MONTHS[p[1] - 1]; }
  function whenText(iso) { var t = il(iso); return dayName(t.day) + ', בשעה ' + t.hm; }

  function call(action, data) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action: action, host: 'yair' }, data)) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { throw new Error(j.error || 'failed'); } return j; }); });
  }
  var SAY = {
    taken: 'השעה הזאת נתפסה עכשיו. בחרו שעה אחרת.',
    invalid: 'משהו בפרטים לא תקין. בדקו את הטלפון והמייל.',
    too_many: 'היו יותר מדי ניסיונות מהמספר הזה. נסו שוב מאוחר יותר.',
    closed: 'אי אפשר לשנות את הפגישה הזאת יותר.'
  };
  function errHtml(code) { return '<p class="err" role="alert">' + (SAY[code] || 'לא הצלחנו להשלים את הפעולה. נסו שוב, או <a href="' + OTHER + '">קבעו כאן</a>.') + '</p>'; }

  function draw(html, mid) {
    card.classList.toggle('is-mid', !!mid);
    card.innerHTML = html;
    var h = card.querySelector('h2');
    if (h && drawn) { h.tabIndex = -1; h.focus({ preventScroll: true }); if (card.getBoundingClientRect().top < 0) { card.scrollIntoView({ block: 'start' }); } }
    drawn = true;
  }
  var drawn = false;
  function on(sel, fn) { [].forEach.call(card.querySelectorAll(sel), function (el) { el.addEventListener('click', function () { fn(el); }); }); }
  function wait(title) { draw('<h2>' + title + '</h2><div class="wait" aria-hidden="true"><b></b><b></b><b></b><b></b></div>'); }

  function load(code) {
    wait('בודקים מתי פנוי');
    return call('slots', token ? { token: token } : {}).then(function (r) {
      days = {};
      r.slots.forEach(function (s) { var t = il(s); (days[t.day] = days[t.day] || []).push({ iso: s, hm: t.hm }); });
      var list = Object.keys(days);
      if (!days[day]) { day = ''; }
      if (!month || !list.some(function (d) { return d.slice(0, 7) === month; })) { month = (list[0] || il(new Date()).day).slice(0, 7); }
      pick(code);
    }).catch(function () { draw('<h2>היומן לא זמין כרגע</h2>' + errHtml(''), true); });
  }

  function pick(code) {
    var list = Object.keys(days), y = +month.slice(0, 4), m = +month.slice(5);
    if (!list.length) { draw('<h2>אין כרגע שעות פנויות</h2><p class="sub">נסו שוב מחר, או כתבו לנו.</p>', true); return; }
    var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), html = '';
    WEEK.forEach(function (w) { html += '<i><span aria-hidden="true">' + (w === 'שבת' ? 'ש׳' : { 'ראשון': 'א׳', 'שני': 'ב׳', 'שלישי': 'ג׳', 'רביעי': 'ד׳', 'חמישי': 'ה׳', 'שישי': 'ו׳' }[w]) + '</span></i>'; });
    // weeks before the first free day are left out, so the hours fit on a phone screen
    var open1 = list.filter(function (k) { return k.slice(0, 7) === month; })[0];
    var from = open1 ? Math.max(1, +open1.slice(8) - new Date(open1 + 'T00:00:00Z').getUTCDay()) : 1;
    if (from === 1) { for (var i = 0; i < first; i++) { html += '<span></span>'; } }
    for (var d = from; d <= n; d++) {
      var key = month + '-' + pad(d), open = !!days[key];
      html += '<button type="button" class="day' + (open ? ' is-open' : '') + '" ' + (open ? 'data-d="' + key + '" aria-pressed="' + (key === day) + '" aria-label="' + dayName(key) + '"' : 'disabled') + '>' + d + '</button>';
    }
    var hours = day ? '<p class="hours-title" data-hours>' + dayName(day) + '</p><div class="hours">' + days[day].map(function (s) { return '<button type="button" class="hour" data-s="' + s.iso + '">' + s.hm + '</button>'; }).join('') + '</div>' : '';
    draw('<h2>' + (current ? 'לאיזה מועד להעביר?' : 'באיזה יום נוח לכם?') + '</h2>' + (current ? '<p class="sub">עכשיו: ' + whenText(current.start) + '</p>' : '') + (code ? errHtml(code) : '') +
      '<div class="month"><button type="button" data-m="-1" aria-label="החודש הקודם"' + (month <= list[0].slice(0, 7) ? ' disabled' : '') + '>' + RIGHT + '</button><span>' + MONTHS[m - 1] + ' ' + y + '</span><button type="button" data-m="1" aria-label="החודש הבא"' + (month >= list[list.length - 1].slice(0, 7) ? ' disabled' : '') + '>' + LEFT + '</button></div>' +
      '<div class="cal">' + html + '</div>' + (hours || '<p class="zone">בחרו יום, והשעות הפנויות ייפתחו כאן.</p>') +
      (current ? '<div class="nav"><button type="button" class="back" data-home>' + BACK + ' חזרה לפגישה</button></div>' : ''));
    on('[data-m]', function (b) { var t = new Date(Date.UTC(y, m - 1 + +b.dataset.m, 1)); month = t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1); day = ''; pick(); });
    on('[data-d]', function (b) { day = b.dataset.d; pick(); var h = card.querySelector('.hours'); if (h && h.getBoundingClientRect().bottom > innerHeight) { h.scrollIntoView({ block: 'end', behavior: 'smooth' }); } });
    on('[data-s]', function (b) { slot = b.dataset.s; if (current) { confirmMove(); } else { details(); } });
    on('[data-home]', function () { show(current); });
  }

  function details(code) {
    function line(id, label, type, auto, ph) { return '<label class="line"><span>' + label + '</span><input class="field" name="' + id + '" type="' + type + '" autocomplete="' + auto + '" value="' + esc(form[id]) + '" placeholder="' + ph + '"' + (type === 'text' ? '' : ' dir="ltr"') + ' required></label>'; }
    draw('<h2>למי לשלוח את הקישור?</h2><p class="picked">' + whenText(slot) + '</p><form novalidate><div class="body">' +
      line('name', 'שם מלא', 'text', 'name', '') + line('phone', 'טלפון (לאישור ולתזכורת בוואטסאפ)', 'tel', 'tel', '050-0000000') + line('email', 'מייל', 'email', 'email', 'name@example.com') +
      '<label class="trap" aria-hidden="true">אתר<input name="hp" tabindex="-1" autocomplete="off"></label></div>' + (code ? errHtml(code) : '') +
      '<div class="nav"><button type="button" class="back" data-back>' + BACK + ' מועד אחר</button><button class="btn" type="submit">קובעים</button></div></form>');
    on('[data-back]', function () { pick(); });
    var f = card.querySelector('form');
    f.addEventListener('input', function (e) { form[e.target.name] = e.target.value; e.target.removeAttribute('aria-invalid'); try { sessionStorage.setItem(KEEP, JSON.stringify(form)); } catch (x) { /* private mode */ } });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) { return; }
      var v = { name: f.elements.name.value.trim(), phone: f.elements.phone.value.trim(), email: f.elements.email.value.trim() };
      var digits = v.phone.replace(/\D/g, '').length;
      var bad = [['name', v.name.length > 1, 'חסר שם.'], ['phone', digits > 8 && digits < 15, 'מספר הטלפון לא נראה תקין.'], ['email', /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(v.email), 'כתובת המייל לא נראית תקינה.']].filter(function (x) { return !x[1]; })[0];
      var old = f.querySelector('.err'); if (old) { old.remove(); }
      if (bad) { f.querySelector('.nav').insertAdjacentHTML('beforebegin', '<p class="err" role="alert">' + bad[2] + '</p>'); f.elements[bad[0]].setAttribute('aria-invalid', 'true'); f.elements[bad[0]].focus(); return; }
      var btn = f.querySelector('.btn'); busy = true; btn.disabled = true; btn.textContent = 'קובעים…';
      call('book', Object.assign(v, { start: slot, hp: f.elements.hp.value })).then(function (r) { busy = false; opened(r.booking); show(r.booking, 'קבענו. נתראה בפגישה.'); })
        .catch(function (x) { busy = false; if (x.message === 'taken') { load('taken'); } else { details(x.message); } });
    });
  }

  function opened(b) { token = b.token; history.replaceState(null, '', '#m=' + token); }

  function gcal(b) {
    function z(iso) { return new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, ''); }
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: b.title + ' · TripleBoost', dates: z(b.start) + '/' + z(b.end), details: b.meet || '', location: b.meet || '' });
  }

  function show(b, title) {
    current = b;
    document.querySelector('[data-h1]').innerHTML = 'הפגישה שלכם <span>עם יאיר.</span>';
    document.querySelector('[data-lead]').textContent = 'שעה בווידאו, ב-Google Meet.';
    if (b.status === 'cancelled' || b.past) {
      draw('<div class="end"><h2>' + (b.status === 'cancelled' ? 'הפגישה בוטלה' : 'הפגישה כבר עברה') + '</h2><p>' + whenText(b.start) + '</p><div class="actions"><button type="button" class="btn" data-new>קובעים מועד חדש</button></div></div>', true);
      on('[data-new]', function () { current = null; token = ''; day = ''; month = ''; history.replaceState(null, '', location.pathname); load(); });
      return;
    }
    draw('<div class="end"><span class="badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><h2>' + (title || 'הפגישה קבועה') + '</h2><p class="picked">' + whenText(b.start) + '</p><p>הקישור נשלח אליכם בוואטסאפ ובמייל. נזכיר לכם לפני הפגישה.</p>' +
      '<div class="actions">' + (b.meet ? '<a class="btn" href="' + esc(b.meet) + '" target="_blank" rel="noopener">כניסה לפגישה</a>' : '') + '<div class="quiet"><a class="link" href="' + esc(gcal(b)) + '" target="_blank" rel="noopener">הוספה ליומן</a><button type="button" class="link" data-move>שינוי מועד</button><button type="button" class="link" data-cancel>ביטול</button></div></div></div>', true);
    on('[data-move]', function () { day = ''; month = ''; load(); });
    on('[data-cancel]', function () { confirmCancel(); });
  }

  function ask(title, line, yes, no, action, data, after, code) {
    draw('<div class="end"><h2>' + title + '</h2><p class="picked">' + line + '</p>' + (code ? errHtml(code) : '') + '<div class="actions"><button type="button" class="btn" data-yes>' + yes + '</button><button type="button" class="link" data-no>' + no + '</button></div></div>', true);
    on('[data-no]', function () { if (action === 'move') { pick(); } else { show(current); } });
    on('[data-yes]', function (b) {
      if (busy) { return; } busy = true; b.disabled = true; b.textContent = 'רגע…';
      call(action, Object.assign({ token: token }, data)).then(function (r) { busy = false; after(r.booking); })
        .catch(function (x) { busy = false; if (x.message === 'taken') { load('taken'); } else { ask(title, line, yes, no, action, data, after, x.message); } });
    });
  }
  function confirmMove() { ask('להעביר את הפגישה?', whenText(slot), 'כן, להעביר', 'מועד אחר', 'move', { start: slot }, function (b) { show(b, 'הפגישה עברה למועד החדש'); }); }
  function confirmCancel() { ask('לבטל את הפגישה?', whenText(current.start), 'כן, לבטל', 'לא, להשאיר', 'cancel', {}, function (b) { show(b); }); }

  if (token) {
    wait('פותחים את הפגישה');
    call('get', { token: token }).then(function (r) { show(r.booking); }).catch(function (x) {
      if (x.message !== 'not_found') { draw('<h2>לא הצלחנו לפתוח את הפגישה</h2>' + errHtml(''), true); return; }
      token = ''; load();
    });
  } else { load(); }
}());

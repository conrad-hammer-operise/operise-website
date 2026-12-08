/* Operise, forsiden. Bygget fra Thomas' prototype v8 (2/12-2026).
   Ligger i en fil for sig, fordi sidens CSP ikke tillader scripts i HTML'en.
   GSAP og ScrollTrigger hentes fra vendor/ (vores egen server), ikke fra et CDN. */

/* --------------------------------------------------------------------------
   Cal.com. Tom streng = Cal.com er ikke sat op endnu: så vises reserveteksten
   (skriv til conrad@operise.dk), og deploy.sh nægter at udgive.
   Skriv begivenhedens link her, fx 'operise/gratis-gennemgang'.
   Husk en testbooking på computer, iPhone og i Instagrams indbyggede browser.
   -------------------------------------------------------------------------- */
var CAL_LINK = 'operise/gratis-gennemgang';

(function () {
  var plads = document.getElementById('calKalender');
  var reserve = document.getElementById('kalPlads');
  if (!plads || !CAL_LINK) return;

  // Kalenderen hentes først, når booking-sektionen nærmer sig (eller man klikker på et
  // booking-link). Før blev Cal.com's app indlæst med det samme og arbejdede i baggrunden,
  // mens man rullede gennem toppen, hvilket fik siden til at hakke på iPhone.
  var startet = false;
  function start() {
    if (startet) return; startet = true;

  // Cal.com's egen indlæser, flyttet hertil fordi CSP'en forbyder inline-scripts.
  (function (C, A, L) {
    var p = function (a, ar) { a.q.push(ar); };
    var d = C.document;
    C.Cal = C.Cal || function () {
      var cal = C.Cal, ar = arguments;
      if (!cal.loaded) {
        cal.ns = {}; cal.q = cal.q || [];
        d.head.appendChild(d.createElement('script')).src = A;
        cal.loaded = true;
      }
      if (ar[0] === L) {
        var api = function () { p(api, arguments); };
        var ns = ar[1];
        api.q = api.q || [];
        if (typeof ns === 'string') {
          cal.ns[ns] = cal.ns[ns] || api;
          p(cal.ns[ns], ar);
          p(cal, ['initNamespace', ns]);
        } else { p(cal, ar); }
        return;
      }
      p(cal, ar);
    };
  })(window, 'https://app.cal.com/embed/embed.js', 'init');

  // Reserveteksten skjules med det samme. Er kalenderen ikke klar efter
  // 10 sekunder (fx blokeret i en app-browser), kommer den tilbage.
  if (reserve) reserve.hidden = true;
  plads.classList.add('indlaest');
  var klar = false;
  function visReserve() { if (!klar && reserve) { reserve.hidden = false; plads.classList.remove('indlaest'); } }
  var vagt = setTimeout(visReserve, 10000);

  window.Cal('init', 'operise', { origin: 'https://app.cal.com' });
  window.Cal.ns.operise('inline', {
    elementOrSelector: '#calKalender',
    calLink: CAL_LINK,
    layout: 'month_view',
    config: { theme: 'dark' }
  });
  window.Cal.ns.operise('ui', {
    theme: 'dark',
    hideEventTypeDetails: true,
    // Havglas med mørk tekst (#0B171D på #86D3BD = 10,9:1).
    cssVarsPerTheme: { dark: { 'cal-brand': '#86D3BD', 'cal-brand-text': '#0B171D', 'cal-bg': '#15252E', 'cal-bg-muted': '#1A2D37' } }
  });
  window.Cal.ns.operise('on', {
    action: 'linkReady',
    callback: function () { klar = true; clearTimeout(vagt); if (reserve) reserve.hidden = true; plads.classList.add('indlaest'); }
  });
  window.Cal.ns.operise('on', {
    action: 'linkFailed',
    callback: function () { clearTimeout(vagt); visReserve(); }
  });
  window.Cal.ns.operise('on', {
    action: 'bookingSuccessful',
    callback: function () {
      if (typeof window.gtag === 'function') window.gtag('event', 'booking_gennemfoert');
    }
  });
  // Nødudgang: Instagrams indbyggede browser blokerer ofte cookies i iframes.
  var ud = document.getElementById('kalNoedudgang');
  if (ud) { ud.href = 'https://cal.com/' + CAL_LINK; ud.hidden = false; }
  }

  var bookSek = document.getElementById('book');
  if (location.hash === '#book' || !bookSek || !('IntersectionObserver' in window)) { start(); return; }
  var io = new IntersectionObserver(function (e) {
    if (e[0].isIntersecting) { io.disconnect(); start(); }
  }, { rootMargin: '0px 0px 150% 0px' });
  io.observe(bookSek);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#book"]');
    if (a) start();
  });
})();

/* --------------------------------------------------------------------------
   Blød rulning til #-links. Ligger her i stedet for som scroll-behavior i CSS'en
   (se kommentaren i forside.css).
   -------------------------------------------------------------------------- */
(function () {
  var roligt = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.target === '_blank') return;
    var id = a.getAttribute('href').slice(1);
    var maal = id === 'top' ? document.body : document.getElementById(id);
    if (!maal) return;
    e.preventDefault();
    if (id === 'top') window.scrollTo({ top: 0, behavior: roligt ? 'auto' : 'smooth' });
    else maal.scrollIntoView({ behavior: roligt ? 'auto' : 'smooth', block: 'start' });
    if (history.pushState) history.pushState(null, '', '#' + id);
  });
})();

/* --------------------------------------------------------------------------
   Forsidens grafik og bevægelse
   -------------------------------------------------------------------------- */
(function () {
  var heroEl = document.querySelector('.hero');
  var week = document.querySelector('[data-week]');
  if (!heroEl || !week) return;

  // ---------- Topbar: vises, når heroen er scrollet forbi ----------
  var topbar = document.querySelector('.topbar');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      var show = !e[0].isIntersecting; topbar.classList.toggle('show', show); topbar.setAttribute('aria-hidden', show ? 'false' : 'true');
      topbar.querySelectorAll('a').forEach(function (a) { a.tabIndex = show ? 0 : -1; });
    }, { rootMargin: '-70% 0px 0px 0px' }).observe(heroEl);
  }

  // ---------- Arbejdsugen: blokke i px, summen svarer til ca. 12 timer rutine ----------
  // Ikonerne viser, hvad blokkene er (mødet 7/12: grafikken lignede bare en kalender).
  var IKON = {
    'Mails': '<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',
    'Tilbud': '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 13h5M10 17h5"/>',
    'Rykkere': '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    'Opfølgning': '<path d="M20 11a8 8 0 0 0-14.5-4.5"/><path d="M5 3v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5"/><path d="M19 21v-4h-4"/>'
  };
  var days = ['Man', 'Tir', 'Ons', 'Tor', 'Fre'];
  var plan = [
    [['Tilbud', 64], ['Mails', 42], ['Rykkere', 34]],
    [['Mails', 50], ['Opfølgning', 44], ['Tilbud', 52]],
    [['Tilbud', 72], ['Mails', 38]],
    [['Rykkere', 46], ['Mails', 44], ['Opfølgning', 38]],
    [['Mails', 54], ['Tilbud', 46], ['Opfølgning', 30]]
  ];
  days.forEach(function (d, i) {
    var col = document.createElement('div'); col.className = 'day';
    var h = document.createElement('div'); h.className = 'dn'; h.textContent = d; col.appendChild(h);
    plan[i].forEach(function (b) {
      var el = document.createElement('div'); el.className = 'blk';
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IKON[b[0]] + '</svg>';
      el.appendChild(document.createTextNode(b[0]));
      el.style.height = b[1] + 'px'; col.appendChild(el);
    });
    var g = document.createElement('div'); g.className = 'grow'; g.textContent = 'Tid til vækst'; col.appendChild(g);
    week.appendChild(col);
  });

  // ---------- Udtalelsen: ord for ord ----------
  var qp = document.querySelector('[data-words]');
  qp.innerHTML = qp.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');

  // ---------- Bevægelse ----------
  var blocks = week.querySelectorAll('.blk'), grows = week.querySelectorAll('.grow');
  var steps = document.querySelectorAll('.steps li'), ctr = document.querySelector('[data-ctr]');
  var FROM = 12, TO = 3;
  function setStep(n) { steps.forEach(function (s, i) { s.classList.toggle('on', i <= n); }); }
  var timeEl = document.querySelector('[data-time]'), nowBar = document.querySelector('[data-nowbar]');
  function fmt(m) { m = Math.round(m); if (m >= 60) { var h = Math.floor(m / 60), r = m % 60; return h + ' t ' + (r < 10 ? '0' : '') + r + ' min'; } return m + ' min'; }
  var tlSteps = document.querySelectorAll('.tl-step');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    // Uden bevægelse: vis slutbillederne
    blocks.forEach(function (b) { b.style.height = '5px'; b.style.color = 'transparent'; b.style.background = '#B9C7CC'; });
    ctr.textContent = TO; timeEl.textContent = fmt(10); nowBar.style.transform = 'scaleX(' + (10 / 120) + ')';
    tlSteps.forEach(function (s) { s.classList.add('on'); });
    setStep(2);
    return;
  }
  setStep(0);
  gsap.registerPlugin(ScrollTrigger);
  // Mobilens adresselinje ændrer vinduets højde, når man ruller. Det må ikke udløse en
  // genberegning af alle animationer midt i en rulning.
  ScrollTrigger.config({ ignoreMobileResize: true });

  // 1 · Hero
  var st = { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: true };
  gsap.fromTo('.hero-img', { yPercent: -4, scale: 1.07 }, { yPercent: 10, scale: 1, ease: 'none', scrollTrigger: st });
  gsap.to('.hero-body', { y: -90, opacity: .1, ease: 'none', scrollTrigger: st });
  gsap.to('.hero-lgb', { rotation: -14, y: -10, ease: 'none', scrollTrigger: st });
  var lines = heroEl.querySelectorAll('.hero-lines line');
  lines.forEach(function (l) {
    var len = Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value);
    l.style.strokeDasharray = len; l.style.strokeDashoffset = len * .62;
  });
  gsap.from('.hero-lines', { xPercent: -35, opacity: 0, duration: 1.5, ease: 'power3.out', delay: .25 });
  gsap.to(lines, { strokeDashoffset: 0, ease: 'none', stagger: .06, scrollTrigger: { trigger: heroEl, start: 'top top', end: '+=55%', scrub: .4 } });
  gsap.from(['.hero-body .label', '.hero h1', '.lede', '.ctas', '.micro'], { y: 18, opacity: 0, duration: .9, ease: 'power2.out', stagger: .08, delay: .1 });

  // 2 · Arbejdsugen: blokkene skrumper til en smal godkendelses-streg, tælleren falder, trinnene lyser op.
  // Rettet efter mødet 7/12: animationen starter først, når hele grafikken er inde
  // (så man når at læse blokkene), og den er færdig, mens bunden stadig er synlig,
  // så det sidste trin når at lyse helt op, før grafikken forlader skærmen.
  function buildWeek(trigger, mobil) {
    // På mobil starter den tidligere, så den får mere scroll at løbe på (et swipe var nok før).
    var tl = gsap.timeline({ scrollTrigger: { trigger: trigger, start: mobil ? 'top 80%' : 'top 70%', end: mobil ? 'bottom 82%' : 'bottom 88%', scrub: .5,
      onUpdate: function (self) {
        var p = self.progress;
        ctr.textContent = Math.round(FROM - (FROM - TO) * Math.min(1, Math.max(0, (p - .25) / .5)));
        setStep(p < .25 ? 0 : (p < .65 ? 1 : 2));
      } } });
    tl.to({}, { duration: .25 })
      .to(blocks, { height: 5, color: 'rgba(0,0,0,0)', backgroundColor: '#B9C7CC', ease: 'power1.inOut', duration: .5, stagger: { each: .01, from: 'random' } })
      .fromTo(grows, { color: 'rgba(155,224,203,0)' }, { color: 'rgba(155,224,203,1)', duration: .15 }, '-=.15')
      .to({}, { duration: .2 });
  }

  // 4 · Casen: "nu"-bjælken skrumper fra 2 t til 10 min, tallet tæller ned
  var caseState = { m: 120 };
  function buildCase(trigger) {
    var tl = gsap.timeline({ scrollTrigger: { trigger: trigger, start: 'top 80%', end: 'bottom 75%', scrub: .5 } });
    tl.to({}, { duration: .15 })
      .fromTo(caseState, { m: 120 }, { m: 10, duration: .7, ease: 'power2.inOut', onUpdate: function () {
        timeEl.textContent = fmt(caseState.m); nowBar.style.transform = 'scaleX(' + (caseState.m / 120) + ')';
      } })
      .to({}, { duration: .15 });
  }

  // 3 · Tidslinjen tegnes, og trinnene tændes, når stregen når dem
  function buildTimeline(vertical) {
    var prog = document.querySelector('.tl-prog');
    gsap.fromTo(prog, vertical ? { scaleY: 0, scaleX: 1 } : { scaleX: 0, scaleY: 1 }, { scaleX: 1, scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '[data-tl]', start: 'top 88%', end: vertical ? 'bottom 70%' : 'top 50%', scrub: .4,
        onUpdate: function (self) { var p = self.progress; tlSteps.forEach(function (s, i) { s.classList.toggle('on', p >= (vertical ? i / 3 + .02 : i / 2 - .02)); }); } } });
  }

  var mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    document.documentElement.classList.add('js-motion');
    buildWeek(document.querySelector('.viz'));
    buildCase(document.querySelector('[data-bars]'));
    buildTimeline(false);
  });
  mm.add('(max-width: 900px)', function () {
    document.documentElement.classList.remove('js-motion');
    buildWeek(document.querySelector('.viz'), true);
    buildCase(document.querySelector('[data-bars]'));
    buildTimeline(true);
  });

  // Tidslinje-kortene glider i fokus
  gsap.utils.toArray('.tl-step').forEach(function (el, i) {
    gsap.from(el, { opacity: 0, y: 28, duration: .9, ease: 'power2.out', delay: i * .08, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
  // Øvrige elementer glider i fokus
  gsap.utils.toArray('.reveal').forEach(function (el) {
    gsap.from(el, { opacity: 0, y: 30, duration: .9, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  // 5 · Udtalelsen lyser op ord for ord. På mobil er teksten høj, så den skal være helt tændt,
  // mens den sidste linje stadig er i den nederste del af skærmen.
  mm.add({ desk: '(min-width: 901px)', mob: '(max-width: 900px)' }, function (ctx) {
    var mob = ctx.conditions.mob;
    gsap.fromTo('.quote .w', { opacity: .18 }, { opacity: 1, ease: 'none', stagger: .05,
      scrollTrigger: { trigger: mob ? '.quote p' : '.quote blockquote', start: mob ? 'top 88%' : 'top 75%', end: mob ? 'bottom 72%' : 'bottom 45%', scrub: true } });
  });
})();

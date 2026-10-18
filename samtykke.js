/* ==========================================================================
   Cookieboks — Operises egen, uden tredjepart.

   Regler den følger (cookiebekendtgørelsen § 3):
   - Google Analytics hentes FØRST efter et ja. Før det: ingen cookies.
   - «Nej tak» og «Ja» er lige store og ser ens ud.
   - Valget kan ændres når som helst: alt med data-cookievalg åbner boksen.
   - Valget gemmes i localStorage ('operise-samtykke') og spørges igen efter
     12 måneder. Det er ikke en cookie og sendes ikke nogen steder hen.
   ========================================================================== */
(function () {
  var GA_ID = 'G-7KXXD96JQN';
  var NOEGLE = 'operise-samtykke';
  var GYLDIG_MS = 365 * 24 * 3600 * 1000;
  // GA's cookies lever 13 måneder i stedet for standardens 2 år.
  // Står i persondatapolitikken; ret begge steder.
  var GA_COOKIE_SEK = 395 * 24 * 3600;

  function laes() {
    try {
      var v = JSON.parse(localStorage.getItem(NOEGLE));
      if (v && typeof v.statistik === 'boolean' && Date.now() - v.tid < GYLDIG_MS) return v;
    } catch (e) {}
    return null;
  }

  function gem(ja) {
    try { localStorage.setItem(NOEGLE, JSON.stringify({ statistik: ja, tid: Date.now() })); }
    catch (e) {}
  }

  var startet = false;
  function startStatistik() {
    if (startet) return;
    startet = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { cookie_expires: GA_COOKIE_SEK });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function sletStatistikCookies() {
    var host = location.hostname;
    var domaener = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var navn = c.split('=')[0].trim();
      if (navn !== '_ga' && navn !== '_gid' && navn.indexOf('_ga_') !== 0) return;
      domaener.forEach(function (d) {
        document.cookie = navn + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' +
          (d ? '; domain=' + d : '');
      });
    });
  }

  var boks = null;
  function lukBoks() { if (boks) { boks.remove(); boks = null; } }

  function visBoks() {
    if (boks) return;
    boks = document.createElement('section');
    boks.className = 'samtykke';
    boks.setAttribute('aria-labelledby', 'samtykke-titel');
    // Fast tekst — intet fra URL eller brugerinput skrives her.
    boks.innerHTML =
      '<h2 id="samtykke-titel">Må vi tælle jeres besøg?</h2>' +
      '<p>Vi bruger Google Analytics til at se om nogen finder siden. Det lægger to ' +
      'cookies på jeres enhed i op til 13 måneder. Siger I nej, bliver der ikke talt, ' +
      'og siden virker præcis som før. <a href="/persondatapolitik.html#cookies">Læs mere</a></p>' +
      '<div class="samtykke-knapper">' +
      '<button type="button" class="knap samtykke-valg" data-valg="nej">Nej tak</button>' +
      '<button type="button" class="knap samtykke-valg" data-valg="ja">Ja, tæl besøget</button>' +
      '</div>';
    boks.addEventListener('click', function (e) {
      var k = e.target.closest('[data-valg]');
      if (!k) return;
      var ja = k.getAttribute('data-valg') === 'ja';
      gem(ja);
      lukBoks();
      if (ja) { startStatistik(); return; }
      sletStatistikCookies();
      // Kørte statistikken allerede på denne side, stoppes den kun af en genindlæsning.
      if (startet) location.reload();
    });
    document.body.appendChild(boks);
  }

  function init() {
    var valg = laes();
    if (valg && valg.statistik) startStatistik();
    // Ryd op ved hver indlæsning efter et nej. Når samtykket trækkes tilbage,
    // når GA at skrive sin cookie igen i sekundet før siden genindlæses.
    if (valg && !valg.statistik) sletStatistikCookies();
    if (!valg) visBoks();
    document.addEventListener('click', function (e) {
      var k = e.target.closest('[data-cookievalg]');
      if (!k) return;
      e.preventDefault();
      visBoks();
      var forste = boks && boks.querySelector('button');
      if (forste) forste.focus();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

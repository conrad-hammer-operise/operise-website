/* ==========================================================================
   Cookieboks og statistik. Operises egen, uden tredjepart.

   Google Consent Mode v2, «avanceret» (besluttet af Conrad og Thomas 8/12-2026):
   - Google Analytics indlæses ved hvert besøg, men med alt sat til «afvist».
     Uden et ja sætter Google ingen cookies; det sender kun anonyme signaler
     (sidevisning uden id), som Google bruger til at modellere tallene.
   - Siger den besøgende ja, åbnes der for statistik-cookies (_ga, _ga_*).
   - Annonce-sporing er altid slået fra. Vi annoncerer ikke.
   - «Nej tak» og «Ja» er lige store og ser ens ud.
   - Valget kan ændres når som helst: alt med data-cookievalg åbner boksen.
   - Valget gemmes i localStorage ('operise-samtykke') og spørges igen efter
     12 måneder. Det er ikke en cookie og sendes ikke nogen steder hen.
   Vil I tilbage til «ingen måling før samtykke»: sæt AVANCERET = false.
   ========================================================================== */
(function () {
  var GA_ID = 'G-7KXXD96JQN';
  var NOEGLE = 'operise-samtykke';
  var GYLDIG_MS = 365 * 24 * 3600 * 1000;
  // GA's cookies lever 13 måneder i stedet for standardens 2 år.
  // Står i persondatapolitikken; ret begge steder.
  var GA_COOKIE_SEK = 395 * 24 * 3600;
  var AVANCERET = true;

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
  function gtagKlar() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') window.gtag = function () { window.dataLayer.push(arguments); };
  }
  function startStatistik(ja) {
    if (startet) return;
    startet = true;
    gtagKlar();
    window.gtag('consent', 'default', {
      analytics_storage: ja ? 'granted' : 'denied',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { cookie_expires: GA_COOKIE_SEK });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function opdater(ja) {
    if (!startet) { if (ja || AVANCERET) startStatistik(ja); return; }
    window.gtag('consent', 'update', { analytics_storage: ja ? 'granted' : 'denied' });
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
      '<p>Siger I ja, lægger Google Analytics to cookies på jeres enhed i op til 13 måneder, ' +
      'så vi kan se, hvor mange der kommer igen. Siger I nej, sætter vi ingen cookies, men ' +
      'Google får stadig besked om sidevisningen uden noget, der kan genkende jer. ' +
      '<a href="/persondatapolitik.html#cookies">Læs mere</a></p>' +
      '<div class="samtykke-knapper">' +
      '<button type="button" class="samtykke-valg samtykke-ja" data-valg="ja">Ja, tæl besøget</button>' +
      '<button type="button" class="samtykke-valg samtykke-nej" data-valg="nej">Nej tak</button>' +
      '</div>';
    boks.addEventListener('click', function (e) {
      var k = e.target.closest('[data-valg]');
      if (!k) return;
      var ja = k.getAttribute('data-valg') === 'ja';
      gem(ja);
      lukBoks();
      opdater(ja);
      if (!ja) sletStatistikCookies();
    });
    document.body.appendChild(boks);
  }

  function init() {
    var valg = laes();
    if (valg && valg.statistik) startStatistik(true);
    else if (AVANCERET) startStatistik(false);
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

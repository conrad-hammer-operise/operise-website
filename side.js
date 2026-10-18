/* ==========================================================================
   Sidens egen opførsel. Ligger i en fil i stedet for inline <script>, så
   sikkerhedspolitikken (vercel.json) kan forbyde inline-kode helt.
   Hver del tjekker selv om dens elementer findes på siden.
   ========================================================================== */

/* --------------------------------------------------------------------------
   Udtalelser (forsiden).
   Tom liste = sektionen skjuler sig selv, og den viser sig først ved to.
   Altid med navn, firma og skriftlig tilladelse fra personen.
   -------------------------------------------------------------------------- */
var UDTALELSER = [
  // { tekst: "…", navn: "Fornavn Efternavn", rolle: "Titel, Firma" },
];

(function () {
  var sek = document.getElementById('anmeldelser');
  if (!sek) return;
  if (UDTALELSER.length < 2) { sek.hidden = true; return; }
  sek.hidden = false;
  var i = 0;
  var t = document.getElementById('citTekst'), n = document.getElementById('citNavn'),
      r = document.getElementById('citRolle'), nu = document.getElementById('citNu');
  document.getElementById('citIalt').textContent = UDTALELSER.length;
  function vis() {
    var u = UDTALELSER[i];
    t.textContent = u.tekst; n.textContent = u.navn; r.textContent = u.rolle;
    nu.textContent = i + 1;
  }
  document.getElementById('citForrige').addEventListener('click', function () {
    i = (i - 1 + UDTALELSER.length) % UDTALELSER.length; vis();
  });
  document.getElementById('citNaeste').addEventListener('click', function () {
    i = (i + 1) % UDTALELSER.length; vis();
  });
  vis();
})();

/* --------------------------------------------------------------------------
   Kalenderen (bookingsiden) hentes først på klik: ingen Calendly-cookies før
   den besøgende selv har bedt om den.
   -------------------------------------------------------------------------- */
(function () {
  var knap = document.getElementById('visKal');
  if (!knap) return;
  knap.addEventListener('click', function () {
    // Farveparametrene virker kun på Calendlys betalte planer; på gratisplanen
    // ignoreres de, og widgetten kommer i Calendlys egen blå. Beholdt så de
    // træder i kraft af sig selv hvis planen opgraderes.
    var p = new URLSearchParams({
      background_color: 'F0F2F5',
      text_color: '060D18',
      primary_color: '1F5FD0'
    });
    var if_ = document.createElement('iframe');
    if_.src = 'https://calendly.com/conrad-operise/afdaekningssamtale?' + p.toString();
    if_.title = 'Book en afdækningssamtale hos Operise';
    if_.loading = 'lazy';
    var v = document.querySelector('.kalender');
    v.innerHTML = '';
    v.classList.add('indlaest');
    v.appendChild(if_);
    // gtag findes kun hvis den besøgende har sagt ja til statistik.
    if (typeof window.gtag === 'function') window.gtag('event', 'kalender_aabnet');
  });
})();

// Bandeau cookies + Google Analytics 4 + suivi des prises de contact.
// Chargé sur toutes les pages (accueil et pages statiques).
//
// - Rien n'est chargé chez Google tant que le visiteur n'a pas cliqué « Accepter »
//   (Google Consent Mode v2, mode basique).
// - Le choix est gardé 6 mois (recommandation CNIL), puis le bandeau réapparaît.
// - « Gérer les cookies » : tout élément [data-cookie-settings] rouvre le bandeau.
// - Prises de contact suivies (événement GA4 « generate_lead », à marquer comme événement clé) :
//   clic Calendly, clic WhatsApp, clic email, formulaire envoyé (via window.a2Track depuis le formulaire).
(function () {
  var GA4_ID = 'G-JXZPCZN5HF'; // GA4 « A² Agency – Site »
  var KEY = 'a2-consent';
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182; // 6 mois
  var configured = false;

  function readChoice() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || typeof c.analytics !== 'boolean' || Date.now() - c.at > MAX_AGE) return null;
      return c;
    } catch (e) { return null; }
  }

  function writeChoice(analytics) {
    try { localStorage.setItem(KEY, JSON.stringify({ analytics: analytics, at: Date.now() })); } catch (e) { /* stockage indisponible */ }
  }

  function loadGa() {
    if (configured) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
    document.head.appendChild(s);
    configured = true;
  }

  function revokeGa() {
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: 'denied' });
    window['ga-disable-' + GA4_ID] = true;
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  // Événement GA4 (ne part que si le visiteur a accepté)
  window.a2Track = function (name, params) {
    if (!configured || typeof window.gtag !== 'function') return;
    window.gtag('event', name, params || {});
  };

  function placementOf(el) {
    var zone = el.closest('[data-track-placement]');
    if (zone) return zone.getAttribute('data-track-placement');
    var section = el.closest('section[id]');
    if (section) return section.id;
    var box = el.closest('header, footer, .action-bar, .booking-fab');
    if (box) return box.className && typeof box.className === 'string' && box.className.indexOf('action-bar') > -1 ? 'barre-mobile'
      : box.className && typeof box.className === 'string' && box.className.indexOf('booking-fab') > -1 ? 'bouton-flottant'
      : box.tagName.toLowerCase();
    return 'page';
  }

  document.addEventListener('click', function (e) {
    var settings = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (settings) { e.preventDefault(); openBanner(); return; }

    var link = e.target.closest && e.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href') || '';
    var method = /calendly\.com\//i.test(href) ? 'calendly'
      : /(wa\.me|api\.whatsapp\.com)\//i.test(href) ? 'whatsapp'
      : href.indexOf('mailto:') === 0 ? 'email'
      : href.indexOf('tel:') === 0 ? 'telephone'
      : null;
    if (!method) return;
    window.a2Track('generate_lead', { method: method, placement: placementOf(link), page_path: location.pathname });
  }, true);

  // ─── Bandeau ─────────────────────────────────────────────────────────
  var banner = null;

  function injectStyles() {
    if (document.getElementById('a2-consent-css')) return;
    var css = document.createElement('style');
    css.id = 'a2-consent-css';
    css.textContent =
      '.a2c{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;padding:16px;pointer-events:none;font-family:"Inter Variable","Inter Var",Inter,-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif}' +
      '.a2c-box{pointer-events:auto;max-width:640px;margin:0 auto;background:#0a1120;color:#f2f7fb;border:1px solid rgba(194,231,255,.18);border-radius:20px;padding:20px 22px;box-shadow:0 -8px 40px rgba(0,0,0,.55);font-size:14.5px;line-height:1.55}' +
      '.a2c-title{margin:0 0 6px;font-weight:600;font-size:15.5px}' +
      '.a2c-text{margin:0 0 16px;color:#98a6b5}' +
      '.a2c-text a{color:#c2e7ff}' +
      '.a2c-actions{display:flex;gap:10px;flex-wrap:wrap}' +
      '.a2c-btn{flex:1 1 140px;min-height:44px;border-radius:999px;font:inherit;font-weight:500;cursor:pointer;border:1px solid rgba(194,231,255,.5);background:transparent;color:#c2e7ff;padding:10px 18px}' +
      '.a2c-btn:hover{border-color:#c2e7ff;background:rgba(194,231,255,.08)}' +
      '.a2c-btn:focus-visible{outline:2px solid #c2e7ff;outline-offset:3px}' +
      '@media (max-width:520px){.a2c{padding:10px}.a2c-box{padding:16px 16px 14px;font-size:14px}}';
    document.head.appendChild(css);
  }

  function closeBanner() {
    if (banner) { banner.remove(); banner = null; }
  }

  function choose(analytics) {
    writeChoice(analytics);
    if (analytics) loadGa(); else revokeGa();
    closeBanner();
  }

  function openBanner() {
    if (banner) return;
    injectStyles();
    banner = document.createElement('div');
    banner.className = 'a2c';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'a2c-title');
    banner.innerHTML =
      '<div class="a2c-box">' +
        '<p class="a2c-title" id="a2c-title">Vos choix concernant les cookies</p>' +
        '<p class="a2c-text">Avec votre accord, nous utilisons Google Analytics pour mesurer la fréquentation du site et savoir quelles pages vous aident à nous contacter. ' +
        'Vous pouvez changer d’avis à tout moment avec le lien « Cookies » en bas de page. ' +
        '<a href="/#confidentialite">En savoir plus</a></p>' +
        '<div class="a2c-actions">' +
          '<button type="button" class="a2c-btn" data-a2c="refuse">Refuser</button>' +
          '<button type="button" class="a2c-btn" data-a2c="accept">Accepter</button>' +
        '</div>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a2c]');
      if (b) choose(b.getAttribute('data-a2c') === 'accept');
    });
    document.body.appendChild(banner);
  }

  function init() {
    var c = readChoice();
    if (c && c.analytics) loadGa();
    else if (!c) openBanner();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

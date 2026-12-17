/* Healing Drops — Implicit IP-based online consultation pricing resolver
 * Silently resolves visitor country via IP geolocation (with sessionStorage caching
 * and timezone fallback only if IP lookup fails/times out) so visitors never see a
 * flash between currencies.
 */
(function () {
  var FEES = window.HD_ONLINE_FEES || {
    IN:   { amount: '\u20B91,000', plain: 'Rs 1,000', duration: '60 min video consultation' },
    INTL: { amount: '$150',        plain: '$150',     duration: '60 min video consultation' }
  };

  var STORAGE_KEY = 'hd_geo_cc_v1';

  function tzIsIndia() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return /Kolkata|Calcutta/i.test(tz);
    } catch (e) {
      return false;
    }
  }

  function isLocalHost() {
    try {
      var h = window.location.hostname || '';
      return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
    } catch (e) {
      return false;
    }
  }

  function queryOverride() {
    if (!isLocalHost()) return '';
    try {
      var params = new URLSearchParams(window.location.search || '');
      var r = (params.get('region') || '').trim().toUpperCase();
      if (r === 'IN') return 'IN';
      if (r === 'UK') return 'GB';
      if (r === 'INTL' || r === 'US' || r === 'GB' || r === 'AE') return r === 'INTL' ? 'US' : r;
    } catch (e) {}
    return '';
  }

  function applyGeo(cc) {
    var code = (cc || '').toUpperCase();
    if (code === 'UK') code = 'GB';
    var isIndia = code === 'IN';
    var fee = isIndia ? FEES.IN : FEES.INTL;

    window.HD_GEO = { country: code || (isIndia ? 'IN' : 'INTL'), isIndia: isIndia, fee: fee };

    var priceEls = document.querySelectorAll('[data-online-price]');
    if (!priceEls.length && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { applyGeo(code); }, { once: true });
      return;
    }
    for (var i = 0; i < priceEls.length; i++) {
      priceEls[i].textContent = fee.amount;
      priceEls[i].classList.add('is-ready');
    }
    var durEls = document.querySelectorAll('[data-online-duration]');
    for (var j = 0; j < durEls.length; j++) {
      durEls[j].textContent = fee.duration;
    }

    try {
      window.dispatchEvent(new CustomEvent('hd:geo-ready', { detail: window.HD_GEO }));
    } catch (e) {}
  }

  function fetchWithTimeout(url, ms) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    return fetch(url, {
      signal: ctrl ? ctrl.signal : undefined,
      referrerPolicy: 'no-referrer',
      credentials: 'omit'
    })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function resolveIpCountry() {
    return fetchWithTimeout('https://api.country.is/', 1600)
      .then(function (d) {
        if (d && d.country) return String(d.country).toUpperCase();
        throw new Error('empty');
      })
      .catch(function () {
        return fetchWithTimeout('https://ipwho.is/?fields=country_code', 1600)
          .then(function (d) {
            if (d && d.country_code) return String(d.country_code).toUpperCase();
            throw new Error('empty');
          });
      })
      .catch(function () {
        return fetchWithTimeout('https://get.geojs.io/v1/ip/country.json', 1600)
          .then(function (d) {
            if (d && d.country) return String(d.country).toUpperCase();
            throw new Error('empty');
          });
      });
  }

  function init() {
    var forced = queryOverride();
    if (forced) {
      applyGeo(forced);
      return;
    }

    var cached = '';
    try { cached = sessionStorage.getItem(STORAGE_KEY) || ''; } catch (e) {}
    if (cached && /^[A-Z]{2}$/.test(cached)) {
      applyGeo(cached);
      return;
    }

    // Resolve via IP first (avoiding any visible currency swap); fall back to timezone only if IP lookup fails
    var settled = false;
    var fallbackTimer = setTimeout(function () {
      if (!settled) {
        settled = true;
        applyGeo(tzIsIndia() ? 'IN' : 'US');
      }
    }, 1500);

    resolveIpCountry()
      .then(function (cc) {
        if (cc && /^[A-Z]{2}$/.test(cc)) {
          try { sessionStorage.setItem(STORAGE_KEY, cc); } catch (e) {}
          if (!settled) {
            settled = true;
            clearTimeout(fallbackTimer);
            applyGeo(cc);
          }
        }
      })
      .catch(function () {
        if (!settled) {
          settled = true;
          clearTimeout(fallbackTimer);
          applyGeo(tzIsIndia() ? 'IN' : 'US');
        }
      });
  }

  // Script sits at bottom of <body> after [data-online-price] — run immediately without waiting for DOMContentLoaded
  init();
})();

/* Healing Drops — Implicit IP-based online consultation pricing resolver
 * Silently resolves visitor country via IP geolocation (with timezone fallback
 * and sessionStorage caching) and populates [data-online-price] / [data-online-duration]
 * without ever exposing dual tiers in the UI.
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
      return true;
    }
  }

  function queryOverride() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var r = (params.get('region') || '').trim().toUpperCase();
      if (r === 'IN') return 'IN';
      if (r === 'INTL' || r === 'US' || r === 'UK' || r === 'GB' || r === 'AE') return r === 'INTL' ? 'US' : r;
    } catch (e) {}
    return '';
  }

  function applyGeo(cc) {
    var code = (cc || '').toUpperCase();
    var isIndia = code === 'IN';
    var fee = isIndia ? FEES.IN : FEES.INTL;

    window.HD_GEO = { country: code || (isIndia ? 'IN' : 'INTL'), isIndia: isIndia, fee: fee };

    var priceEls = document.querySelectorAll('[data-online-price]');
    for (var i = 0; i < priceEls.length; i++) {
      priceEls[i].textContent = fee.amount;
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
    return fetch(url, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function resolveIpCountry() {
    return fetchWithTimeout('https://api.country.is/', 2600)
      .then(function (d) {
        if (d && d.country) return String(d.country).toUpperCase();
        throw new Error('empty');
      })
      .catch(function () {
        return fetchWithTimeout('https://ipwho.is/?fields=country_code', 2600)
          .then(function (d) {
            if (d && d.country_code) return String(d.country_code).toUpperCase();
            throw new Error('empty');
          });
      })
      .catch(function () {
        return fetchWithTimeout('https://get.geojs.io/v1/ip/country.json', 2600)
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
    if (cached) {
      applyGeo(cached);
      return;
    }

    // Immediate zero-flash default from timezone before IP responds
    applyGeo(tzIsIndia() ? 'IN' : 'US');

    resolveIpCountry()
      .then(function (cc) {
        if (cc && /^[A-Z]{2}$/.test(cc)) {
          try { sessionStorage.setItem(STORAGE_KEY, cc); } catch (e) {}
          applyGeo(cc);
        }
      })
      .catch(function () {
        // Keep timezone fallback silently
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* Healing Drops — News Moodboard controller
 * Renders data/news.json as an ink-and-watercolor Pinterest pinboard with
 * topic/source chips, live search, balanced masonry columns, botanical doodles,
 * light/dark chalkboard toggle, and pinned HomeoHeals newsletter card.
 */
(function () {
  var board = document.getElementById('board');
  var chipsEl = document.getElementById('chips');
  var sourcesEl = document.getElementById('sources');
  var qEl = document.getElementById('q');
  var updEl = document.getElementById('updated');
  var emptyEl = document.getElementById('empty');

  var WASHES = ['var(--mint)', 'var(--coral)', 'var(--ochre)', 'var(--blue)', 'var(--plum)'];
  var OFFSETS = [
    '12px -12px -12px 12px',
    '-10px 12px 12px -10px',
    '12px 10px -12px -12px',
    '-10px -12px 12px 10px'
  ];

  var items = [];
  var state = { filter: 'all', source: null, showSources: false, q: '' };

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u) ? u : '#'; }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }
  function shortDate(d) {
    var dt = new Date(d);
    if (isNaN(dt)) return '';
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function isRecent(d) {
    var dt = new Date(d);
    return !isNaN(dt) && (Date.now() - dt.getTime()) <= 10 * 86400000;
  }
  function classify(it) {
    var src = (it.source || '').toLowerCase();
    var text = ((it.title || '') + ' ' + (it.blurb || '')).toLowerCase();
    if (src.indexOf('hpathy') > -1) return { key: 'hpathy', label: 'Hpathy Journal', stamp: 'leaf' };
    if (/research|trial|study|congress|conclave|clinical|adhd|schizophrenia|calculus|review/.test(text)) {
      return { key: 'clinical', label: 'Clinical & Research', stamp: 'dropper' };
    }
    if (/india|delhi|ayush|ndtv|dd news|ahmedabad|world hom/.test(text + ' ' + src)) {
      return { key: 'india', label: 'India & Policy', stamp: 'spark' };
    }
    return { key: 'press', label: 'In the Press', stamp: 'book' };
  }

  /* Hand-drawn mini botanical stamps (wobbled by #wob filter) */
  var STAMPS = {
    dropper: '<svg class="pin-stamp" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#wsh)" opacity=".55"><circle cx="32" cy="36" r="18" fill="var(--mint)"/></g><g filter="url(#wob)" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M26 14h12v7l6 8v21a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V29l6-8z"/><path d="M26 21h12"/><circle cx="32" cy="38" r="3" fill="var(--coral)" stroke="none"/><path d="M32 45v3"/></g></svg>',
    leaf: '<svg class="pin-stamp" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#wsh)" opacity=".55"><path d="M16 46C16 24 32 14 50 14c0 20-12 34-34 32z" fill="var(--mint)"/></g><g filter="url(#wob)" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M16 46C16 24 32 14 50 14c0 20-12 34-34 32z"/><path d="M14 48L42 22"/><path d="M26 36l8 1M32 30l7 1"/></g></svg>',
    spark: '<svg class="pin-stamp" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#wsh)" opacity=".6"><circle cx="32" cy="32" r="16" fill="var(--ochre)"/></g><g filter="url(#wob)" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M32 10v10M32 44v10M10 32h10M44 32h10M17 17l7 7M40 40l7 7M47 17l-7 7M24 40l-7 7"/><circle cx="32" cy="32" r="6"/></g></svg>',
    book: '<svg class="pin-stamp" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#wsh)" opacity=".55"><rect x="14" y="18" width="36" height="28" rx="4" fill="var(--blue)"/></g><g filter="url(#wob)" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18c8-2 16 0 20 4 4-4 12-6 20-4v28c-8-2-16 0-20 4-4-4-12-6-20-4z"/><path d="M32 22v28"/></g></svg>'
  };

  /* Original header doodles (Pins dual-layer wash + ink technique) */
  function makeDoodle(vb, colorVar, wash, ink) {
    return '<svg viewBox="' + vb + '" style="--c:' + colorVar + '"><g class="f" filter="url(#wsh)" transform="translate(-4 4)" opacity=".85">' + wash + '</g><g filter="url(#wob)" fill="none">' + ink + '</g></svg>';
  }
  function mountHeaderDoodles() {
    var row = document.querySelector('.title-row');
    if (!row) return;
    // Happy remedy bottle with leaf + droplets
    var bottle = makeDoodle('0 0 130 130', 'var(--mint)',
      '<rect fill="var(--mint)" x="34" y="42" width="54" height="66" rx="14"/><rect fill="var(--ochre)" x="46" y="20" width="30" height="16" rx="5"/><circle fill="var(--coral)" cx="104" cy="40" r="8"/><circle fill="var(--blue)" cx="110" cy="64" r="6"/>',
      '<rect x="34" y="42" width="54" height="66" rx="14"/><path d="M46 42V22h30v20"/><path d="M44 22h34"/><path d="M48 76c0-10 8-16 18-16 0 10-7 16-18 16z"/><circle class="f" fill="var(--fg)" cx="52" cy="58" r="3"/><circle class="f" fill="var(--fg)" cx="70" cy="58" r="3"/><path d="M56 64q5 4 10 0"/><circle cx="104" cy="40" r="7"/><circle cx="110" cy="64" r="5"/>'
    );
    // Warm herbal teacup with steam
    var tea = makeDoodle('0 0 120 120', 'var(--ochre)',
      '<path fill="var(--ochre)" d="M22 48 L27 100 Q54 108 81 100 L86 48 Q54 56 22 48 Z"/>',
      '<path d="M22 46 L27 100 Q54 108 81 100 L86 46"/><path d="M22 46 Q54 55 86 46 Q54 37 22 46"/><path d="M86 58 Q106 58 102 78 Q98 92 82 88"/><path d="M42 32 Q36 22 44 14 Q50 7 44 0 M64 32 Q58 22 66 14 Q72 7 66 0"/>'
    );
    row.insertAdjacentHTML('beforeend', '<span class="dd-inline"><span class="dd d-bottle">' + bottle + '</span><span class="dd d-tea">' + tea + '</span></span>');
  }

  function buildSignupPin() {
    var u = (window.HD_NEWSLETTER || '').trim();
    var enabled = /^[A-Za-z0-9_-]+$/.test(u);
    var div = document.createElement('div');
    div.className = 'pin pin-signup';
    div.style.setProperty('--w', 'var(--ochre)');
    div.style.setProperty('--r', '1.1deg');
    div.style.setProperty('--o', '12px -12px -12px 12px');
    var formHtml = enabled
      ? '<form method="post" target="_blank" rel="noopener noreferrer" action="https://buttondown.com/api/emails/embed-subscribe/' + esc(u) + '">' +
          '<input type="email" name="email" placeholder="you@example.com" required aria-label="Email address" />' +
          '<input type="hidden" name="tag" value="website-news-board" />' +
          '<button type="submit">Pin HomeoHeals to my inbox &rarr;</button>' +
        '</form>'
      : '<p><em>Daily digest coming soon.</em></p>';
    div.innerHTML =
      '<span class="tape" aria-hidden="true"></span>' +
      '<div class="pin-top"><span class="pin-tag">Daily Digest</span><span class="pin-date">6 AM IST</span></div>' +
      '<h2>Get HomeoHeals</h2>' +
      '<p>Fresh homoeopathy news &amp; PubMed research in your inbox every morning. Powered by Healing Drops &mdash; Dr. Sheetal Jain.</p>' +
      formHtml;
    return div;
  }

  function filteredItems() {
    var q = state.q.trim().toLowerCase();
    return items.filter(function (it) {
      var cat = classify(it);
      if (state.filter === 'recent' && !isRecent(it.date)) return false;
      if (state.filter === 'hpathy' && cat.key !== 'hpathy') return false;
      if (state.filter === 'clinical' && cat.key !== 'clinical') return false;
      if (state.filter === 'india' && cat.key !== 'india') return false;
      if (state.source && (it.source || '') !== state.source) return false;
      if (q && ((it.title || '') + ' ' + (it.source || '') + ' ' + (it.blurb || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function renderChips() {
    var counts = {
      all: items.length,
      recent: items.filter(function (i) { return isRecent(i.date); }).length,
      hpathy: items.filter(function (i) { return classify(i).key === 'hpathy'; }).length,
      clinical: items.filter(function (i) { return classify(i).key === 'clinical'; }).length,
      india: items.filter(function (i) { return classify(i).key === 'india'; }).length
    };
    var defs = [
      { id: 'all', label: 'All pins', n: counts.all, w: 'var(--mint)' },
      { id: 'recent', label: 'Fresh', n: counts.recent, w: 'var(--coral)' },
      { id: 'hpathy', label: 'Hpathy', n: counts.hpathy, w: 'var(--ochre)' },
      { id: 'clinical', label: 'Clinical', n: counts.clinical, w: 'var(--blue)' },
      { id: 'india', label: 'India', n: counts.india, w: 'var(--plum)' }
    ];
    var html = defs.map(function (d) {
      var on = !state.source && state.filter === d.id ? ' on' : '';
      return '<button type="button" class="chip' + on + '" data-f="' + d.id + '" style="--w:' + d.w + '">' +
        esc(d.label) + '<i>' + d.n + '</i></button>';
    }).join('');
    html += '<button type="button" class="chip' + (state.showSources ? ' on' : '') + '" data-f="sources" style="--w:var(--mint)">Sources</button>';
    chipsEl.innerHTML = html;

    if (state.showSources) {
      var srcMap = {};
      items.forEach(function (i) {
        var s = i.source || 'Web';
        srcMap[s] = (srcMap[s] || 0) + 1;
      });
      var srcs = Object.keys(srcMap).sort(function (a, b) { return srcMap[b] - srcMap[a]; });
      sourcesEl.innerHTML = srcs.map(function (s, idx) {
        var on = state.source === s ? ' on' : '';
        return '<button type="button" class="chip' + on + '" data-source="' + esc(s) + '" style="--w:' + WASHES[idx % WASHES.length] + '">' +
          esc(s) + '<i>' + srcMap[s] + '</i></button>';
      }).join('');
    } else {
      sourcesEl.innerHTML = '';
    }
  }

  var currentCards = [];
  var lastCols = 0;

  function layoutBoard(force) {
    if (!currentCards.length) return;
    var width = board.clientWidth || window.innerWidth;
    var cols = width < 540 ? 1 : (width < 980 ? 2 : 3);
    if (!force && cols === lastCols) return;
    lastCols = cols;
    var colEls = [];
    for (var c = 0; c < cols; c++) {
      var div = document.createElement('div');
      div.className = 'col';
      colEls.push(div);
    }
    currentCards.forEach(function (card, idx) {
      colEls[idx % cols].appendChild(card);
    });
    board.replaceChildren.apply(board, colEls);
  }

  function render() {
    renderChips();
    var shown = filteredItems();
    if (!shown.length) {
      currentCards = [];
      board.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    var cards = shown.map(function (it, idx) {
      var h = hash((it.url || '') + (it.title || ''));
      var srcHash = hash((it.source || 'web').toLowerCase());
      var cat = classify(it);
      var wash = WASHES[srcHash % WASHES.length];
      var offset = OFFSETS[h % OFFSETS.length];
      var rot = (((h % 21) - 10) / 10).toFixed(2) + 'deg';

      var a = document.createElement('a');
      a.className = 'pin' + (idx < 2 ? ' featured' : '');
      a.href = safeUrl(it.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.setProperty('--w', wash);
      a.style.setProperty('--o', offset);
      a.style.setProperty('--r', rot);

      var stampHtml = (idx % 3 === 0 || it.blurb) ? (STAMPS[cat.stamp] || '') : '';
      var noteHtml = it.blurb
        ? '<p class="pin-note"><strong>Note:</strong> ' + esc(it.blurb) + '</p>'
        : '';

      a.innerHTML =
        '<div class="pin-top">' +
          '<span class="pin-tag">' + esc(cat.label) + '</span>' +
          '<span class="pin-date">' + esc(shortDate(it.date)) + '</span>' +
        '</div>' +
        stampHtml +
        '<b class="pin-title">' + esc(it.title) + '</b>' +
        noteHtml +
        '<div class="pin-foot">' +
          '<span class="pin-src">' + esc(it.source || 'Source') + '</span>' +
          '<span class="pin-arrow" aria-hidden="true">&#8599;</span>' +
        '</div>';
      return a;
    });

    // Pin the HomeoHeals scrapbook signup card naturally into the board
    var insertAt = Math.min(3, cards.length);
    cards.splice(insertAt, 0, buildSignupPin());
    currentCards = cards;
    layoutBoard(true);
  }

  /* Interactions */
  chipsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-f]');
    if (!btn) return;
    var f = btn.dataset.f;
    if (f === 'sources') {
      state.showSources = !state.showSources;
      if (!state.showSources) state.source = null;
    } else {
      state.source = null;
      state.filter = state.filter === f ? 'all' : f;
    }
    render();
  });

  sourcesEl.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-source]');
    if (!btn) return;
    var src = btn.dataset.source;
    state.source = state.source === src ? null : src;
    if (state.source) state.filter = 'all';
    render();
  });

  qEl.addEventListener('input', function () {
    state.q = qEl.value;
    render();
  });

  window.addEventListener('resize', function () { layoutBoard(false); });

  /* Theme toggle (paper <-> chalkboard, single shared key with Research notebook) */
  var tog = document.getElementById('theme-tog');
  function applyDark(dark) {
    document.documentElement.classList.toggle('dark', dark);
    if (tog) tog.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }
  try {
    var stored = localStorage.getItem('hd-mood-dark');
    if (stored === null && localStorage.getItem('hd-news-theme') === 'dark') {
      stored = '1';
      localStorage.setItem('hd-mood-dark', '1');
    }
    applyDark(stored === '1');
  } catch (e) {}
  if (tog) {
    tog.addEventListener('click', function () {
      var isDark = !document.documentElement.classList.contains('dark');
      applyDark(isDark);
      try {
        localStorage.setItem('hd-mood-dark', isDark ? '1' : '0');
        localStorage.removeItem('hd-news-theme');
      } catch (e) {}
    });
  }

  /* Boot */
  mountHeaderDoodles();
  fetch(board.dataset.src, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      items = (d.items || []).slice(0, 150);
      if (updEl) {
        updEl.textContent = d.updated
          ? (items.length + ' pinned stories \u00b7 updated ' +
              new Date(d.updated).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))
          : (items.length + ' pinned stories');
      }
      render();
    })
    .catch(function () {
      if (updEl) updEl.textContent = '';
      emptyEl.textContent = 'Could not load the pinboard right now. Please try again shortly.';
      emptyEl.hidden = false;
    });
})();

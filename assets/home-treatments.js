/* Healing Drops — Homepage Category-Filtered Treatment Carousel & 3D Flip Modal
 * Renders highlighted category tags -> horizontal scrollable diagram cards (Top 7 default)
 * and opens the same 3D flip-over treatment guide popup as treatments.html, fetching
 * treatment details lazily from treatments.html (#cond-archive) as a single source of truth.
 */
(function () {
  var tagsWrap = document.getElementById('cond-tags');
  var rail = document.getElementById('cond-rail');
  if (!tagsWrap || !rail) return;

  var prevScrollBtn = document.getElementById('cond-scroll-prev');
  var nextScrollBtn = document.getElementById('cond-scroll-next');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Curated condition catalog using exact IDs & diagrams from treatments.html
  var CATALOG = {
    thyroidism:                { id: 'thyroidism',                label: 'Thyroidism',                  img: 'assets/treatments/thyroid-192x192.png' },
    dermatitis:                { id: 'dermatitis',                label: 'Eczema / Dermatitis',         img: 'assets/treatments/dermatitis-192x192.png' },
    asthma:                    { id: 'asthma',                    label: 'Asthma',                      img: 'assets/treatments/asthma-192x192.png' },
    pcos:                      { id: 'pcos',                      label: 'PCOS / PMOS',                 img: 'assets/treatments/ovarian-cancer-192x192.png' },
    anxiety:                   { id: 'anxiety',                   label: 'Anxiety',                     img: 'assets/treatments/fear-192x192.png' },
    rheumatoidarthritis:       { id: 'rheumatoidarthritis',       label: 'Rheumatoid Arthritis',        img: 'assets/treatments/symptoms-192x192.png' },
    crohnsdisease:             { id: 'crohnsdisease',             label: "Crohn's Disease",             img: 'assets/treatments/intestine-1-192x192.png' },
    diabetes:                  { id: 'diabetes',                  label: 'Diabetes',                    img: 'assets/treatments/diabetes-1-192x192.png' },
    hypertension:              { id: 'hypertension',              label: 'Hypertension',                img: 'assets/treatments/blood-pressure-192x192.png' },
    anaemia:                   { id: 'anaemia',                   label: 'Anaemia',                     img: 'assets/treatments/red-blood-cells-192x192.png' },
    hypotension:               { id: 'hypotension',               label: 'Hypotension',                 img: 'assets/treatments/mental-192x192.png' },
    varicoseveins:             { id: 'varicoseveins',             label: 'Varicose Veins',              img: 'assets/treatments/varicose-veins-192x192.png' },
    urticaria:                 { id: 'urticaria',                 label: 'Urticaria',                   img: 'assets/treatments/disease-192x192.png' },
    vitiligo:                  { id: 'vitiligo',                  label: 'Vitiligo',                    img: 'assets/treatments/herpes-1-192x192.png' },
    warts:                     { id: 'warts',                     label: 'Warts',                       img: 'assets/treatments/wart-1-192x192.png' },
    headache:                  { id: 'headache',                  label: 'Headache',                    img: 'assets/treatments/headache-192x192.png' },
    adhd:                      { id: 'adhd',                      label: 'ADHD',                        img: 'assets/treatments/adhd-192x192.png' },
    alzheimersdisease:         { id: 'alzheimersdisease',         label: "Alzheimer's Disease",         img: 'assets/treatments/confusion-192x192.png' },
    parkinsonsdisease:         { id: 'parkinsonsdisease',         label: "Parkinson's Disease",         img: 'assets/treatments/nerves-192x192.png' },
    // pneumonia:              { id: 'pneumonia',                 label: 'Pneumonia',                   img: 'assets/treatments/difficulty-breathing-192x192.png' },
    // tuberculosis:           { id: 'tuberculosis',              label: 'Tuberculosis',                img: 'assets/treatments/tuberculosis-192x192.png' },
    femalereproductivediseases:{ id: 'femalereproductivediseases',label: 'Women\u2019s Health',         img: 'assets/treatments/uterus-192x192.png' },
    pelvicinflammatorydisease: { id: 'pelvicinflammatorydisease', label: 'Pelvic Inflammatory Disease', img: 'assets/treatments/uterus-1-192x192.png' },
    urinarytractinfection:     { id: 'urinarytractinfection',     label: 'Urinary Tract Infection',     img: 'assets/treatments/urinary-tract-infection-192x192.png' },
    stone:                     { id: 'stone',                     label: 'Renal Stone',                 img: 'assets/treatments/stones-192x192.png' },
    ulcerativecolitis:         { id: 'ulcerativecolitis',         label: 'Ulcerative Colitis',          img: 'assets/treatments/intestine-2-192x192.png' },
    haemorrhoids:              { id: 'haemorrhoids',              label: 'Haemorrhoids (Piles)',        img: 'assets/treatments/digestive-system-192x192.png' },
    pepticulcer:               { id: 'pepticulcer',               label: 'Peptic Ulcer',                img: 'assets/treatments/gastric-1-192x192.png' },
    hernia:                    { id: 'hernia',                    label: 'Hernia',                      img: 'assets/treatments/intestine-1-192x192.png' },
    livercirrhosis:            { id: 'livercirrhosis',            label: 'Liver ailments',              img: 'assets/treatments/liver-192x192.png' }
    // hepatitis:              { id: 'hepatitis',                 label: 'Hepatitis',                   img: 'assets/treatments/hepatitis-192x192.png' },
    // jaundice:               { id: 'jaundice',                  label: 'Jaundice',                    img: 'assets/treatments/jaundice-192x192.png' }
  };

  var GROUPS = {
    top:         ['thyroidism', 'dermatitis', 'asthma', 'pcos', 'anxiety', 'rheumatoidarthritis', 'crohnsdisease'],
    chronic:     ['thyroidism', 'rheumatoidarthritis', 'diabetes', 'hypertension', 'anaemia', 'hypotension', 'varicoseveins'],
    skin:        ['dermatitis', 'urticaria', 'vitiligo', 'warts'],
    lifestyle:   ['anxiety', 'headache', 'adhd', 'alzheimersdisease', 'parkinsonsdisease'],
    respiratory: ['asthma' /*, 'pneumonia', 'tuberculosis' */],
    womens:      ['pcos', 'femalereproductivediseases', 'pelvicinflammatorydisease', 'urinarytractinfection', 'stone'],
    digestive:   ['crohnsdisease', 'ulcerativecolitis', 'haemorrhoids', 'pepticulcer', 'hernia', 'livercirrhosis' /*, 'hepatitis', 'jaundice' */]
  };

  // Lazily load & parse #cond-archive from same-origin treatments.html once
  var detailsById = Object.create(null);
  var archivePromise = null;

  function loadArchive() {
    if (archivePromise) return archivePromise;
    archivePromise = fetch('treatments.html')
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var archive = doc.getElementById('cond-archive');
        if (!archive) return detailsById;
        var children = Array.prototype.slice.call(archive.children);
        var pendingIds = [];
        var currentIds = [];
        var currentTitle = '';
        var currentNodes = [];

        function flushSection() {
          if (!currentIds.length) return;
          var wrap = document.createElement('div');
          currentNodes.forEach(function (n) { wrap.appendChild(n.cloneNode(true)); });
          var entry = { title: currentTitle, html: wrap.innerHTML };
          currentIds.forEach(function (id) { detailsById[id] = entry; });
          currentIds = [];
          currentTitle = '';
          currentNodes = [];
        }

        children.forEach(function (el) {
          if (el.tagName === 'A' && el.id && !el.textContent.trim()) {
            if (currentTitle) flushSection();
            pendingIds.push(el.id);
          } else if (el.tagName === 'H2' && el.classList.contains('cond-title')) {
            if (currentTitle) flushSection();
            currentIds = pendingIds.slice();
            pendingIds = [];
            currentTitle = el.textContent.trim();
          } else if (currentTitle) {
            currentNodes.push(el);
          }
        });
        flushSection();
        return detailsById;
      })
      .catch(function () {
        return detailsById;
      });
    return archivePromise;
  }

  // Prefetch archive on first interaction with the section
  rail.addEventListener('pointerenter', function () { loadArchive(); }, { once: true });
  tagsWrap.addEventListener('pointerenter', function () { loadArchive(); }, { once: true });

  // Active cards currently displayed in the carousel
  var currentCards = [];

  function renderGroup(groupKey) {
    var ids = GROUPS[groupKey] || GROUPS.top;
    rail.innerHTML = '';
    currentCards = [];

    ids.forEach(function (id) {
      var item = CATALOG[id];
      if (!item) return;
      var a = document.createElement('a');
      a.className = 'cond-card';
      a.href = 'treatments.html#' + item.id;
      a.setAttribute('data-cond-id', item.id);
      a.setAttribute('role', 'button');
      a.setAttribute('aria-haspopup', 'dialog');

      var imgBox = document.createElement('span');
      imgBox.className = 'cond-card-img';
      var img = document.createElement('img');
      img.src = item.img;
      img.alt = '';
      img.width = 60;
      img.height = 60;
      img.loading = 'lazy';
      imgBox.appendChild(img);

      var name = document.createElement('span');
      name.className = 'cond-card-name';
      name.textContent = item.label;

      a.appendChild(imgBox);
      a.appendChild(name);
      rail.appendChild(a);

      currentCards.push({
        id: item.id,
        label: item.label,
        imgSrc: item.img,
        el: a
      });
    });

    // Append end-cap "See all 31" card
    var allCard = document.createElement('a');
    allCard.className = 'cond-card-all';
    allCard.href = 'treatments.html';
    allCard.innerHTML =
      '<span class="cond-card-all-num">31</span>' +
      '<span class="cond-card-all-label">See all treatments</span>' +
      '<span class="cond-card-all-sub">Browse full guide &rarr;</span>';
    rail.appendChild(allCard);

    rail.scrollLeft = 0;
    requestAnimationFrame(updateScrollButtons);
  }

  function updateScrollButtons() {
    if (!prevScrollBtn || !nextScrollBtn) return;
    var maxScroll = rail.scrollWidth - rail.clientWidth;
    prevScrollBtn.disabled = rail.scrollLeft <= 2;
    nextScrollBtn.disabled = maxScroll <= 2 || rail.scrollLeft >= maxScroll - 2;
  }

  if (prevScrollBtn) {
    prevScrollBtn.addEventListener('click', function () {
      rail.scrollBy({ left: -Math.max(240, rail.clientWidth * 0.7), behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }
  if (nextScrollBtn) {
    nextScrollBtn.addEventListener('click', function () {
      rail.scrollBy({ left: Math.max(240, rail.clientWidth * 0.7), behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }
  rail.addEventListener('scroll', updateScrollButtons, { passive: true });
  window.addEventListener('resize', updateScrollButtons, { passive: true });

  // Tag switching
  tagsWrap.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-group]');
    if (!btn) return;
    var group = btn.getAttribute('data-group');
    var allBtns = tagsWrap.querySelectorAll('[data-group]');
    for (var i = 0; i < allBtns.length; i++) {
      var active = allBtns[i] === btn;
      allBtns[i].classList.toggle('is-active', active);
      allBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    renderGroup(group);
  });

  // Build 3D flip modal overlay (same structure & feel as treatments.html)
  var overlay = document.createElement('div');
  overlay.className = 'flip-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="flip-shell" role="dialog" aria-modal="true" aria-labelledby="home-modal-title">' +
      '<div class="flip-card">' +
        '<div class="flip-face flip-front" aria-hidden="true">' +
          '<img id="home-flip-front-img" src="" alt="" />' +
          '<h2 id="home-flip-front-title"></h2>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<header class="modal-head">' +
            '<div class="modal-icon"><img id="home-modal-icon-img" src="" alt="" /></div>' +
            '<div class="modal-title-wrap">' +
              '<div class="modal-eyebrow">Homoeopathic Care Guide</div>' +
              '<h2 class="modal-title" id="home-modal-title"></h2>' +
            '</div>' +
            '<button type="button" class="modal-close" id="home-modal-close" aria-label="Close treatment details">&times;</button>' +
          '</header>' +
          '<div class="modal-body" id="home-modal-body" tabindex="0"></div>' +
          '<footer class="modal-foot">' +
            '<div class="modal-nav">' +
              '<button type="button" class="modal-nav-btn" id="home-modal-prev">&larr; Previous</button>' +
              '<button type="button" class="modal-nav-btn" id="home-modal-next">Next &rarr;</button>' +
            '</div>' +
            '<a class="modal-cta" id="home-modal-consult" href="https://qr.drsheetaljain.com" data-consult>Schedule a consultation</a>' +
          '</footer>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(overlay);

  var shell = overlay.querySelector('.flip-shell');
  var frontImg = overlay.querySelector('#home-flip-front-img');
  var frontTitle = overlay.querySelector('#home-flip-front-title');
  var modalIconImg = overlay.querySelector('#home-modal-icon-img');
  var modalTitle = overlay.querySelector('#home-modal-title');
  var modalBody = overlay.querySelector('#home-modal-body');
  var closeBtn = overlay.querySelector('#home-modal-close');
  var prevBtn = overlay.querySelector('#home-modal-prev');
  var nextBtn = overlay.querySelector('#home-modal-next');
  var modalConsult = overlay.querySelector('#home-modal-consult');

  var activeCard = null;
  var isClosing = false;
  var animTimer = null;
  var stepTimer = null;

  function populate(card) {
    frontImg.src = card.imgSrc;
    frontTitle.textContent = card.label;
    modalIconImg.src = card.imgSrc;
    modalTitle.textContent = card.label;
    modalBody.scrollTop = 0;
    if (modalConsult) modalConsult.setAttribute('data-consult-topic', card.label);

    var detail = detailsById[card.id];
    if (detail) {
      modalTitle.textContent = detail.title || card.label;
      modalBody.innerHTML = detail.html;
    } else {
      modalBody.innerHTML = '<p class="modal-loading">Loading care guide&hellip;</p>';
      loadArchive().then(function (map) {
        if (!activeCard || activeCard.id !== card.id) return;
        var loaded = map[card.id];
        if (loaded) {
          modalTitle.textContent = loaded.title || card.label;
          modalBody.innerHTML = loaded.html;
        } else {
          modalBody.innerHTML =
            '<div class="te"><p>Read the full illustrated guide on our <a href="treatments.html#' +
            encodeURIComponent(card.id) + '">Treatments page</a>, or reach out to Dr. Sheetal Jain directly below.</p></div>';
        }
      });
    }
  }

  function computeFromCardTransform(cardEl) {
    var rect = cardEl.getBoundingClientRect();
    var targetRect = shell.getBoundingClientRect();
    if (!rect.width || !targetRect.width) return 'translate3d(0, 24px, 0) scale(0.92)';
    var dx = (rect.left + rect.width / 2) - (targetRect.left + targetRect.width / 2);
    var dy = (rect.top + rect.height / 2) - (targetRect.top + targetRect.height / 2);
    var sx = Math.max(0.18, Math.min(0.95, rect.width / targetRect.width));
    var sy = Math.max(0.18, Math.min(0.95, rect.height / targetRect.height));
    return 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0) scale(' + sx.toFixed(3) + ', ' + sy.toFixed(3) + ')';
  }

  function openCard(card) {
    if (!card) return;
    if (animTimer) { clearTimeout(animTimer); animTimer = null; }
    isClosing = false;

    if (activeCard && activeCard !== card) activeCard.el.classList.remove('is-lifted');
    activeCard = card;
    populate(card);

    overlay.hidden = false;
    document.body.classList.add('modal-open');

    if (reducedMotion) {
      shell.classList.remove('is-animating');
      shell.style.transform = 'translate3d(0, 0, 0) scale(1)';
      shell.classList.add('is-flipped');
      overlay.classList.add('is-open');
      closeBtn.focus();
      return;
    }

    shell.classList.remove('is-animating', 'is-flipped');
    shell.style.transform = 'translate3d(0, 0, 0) scale(1)';
    var startTransform = computeFromCardTransform(card.el);
    shell.style.transform = startTransform;
    card.el.classList.add('is-lifted');

    void shell.offsetWidth;

    requestAnimationFrame(function () {
      shell.classList.add('is-animating', 'is-flipped');
      shell.style.transform = 'translate3d(0, 0, 0) scale(1)';
      overlay.classList.add('is-open');
    });

    animTimer = setTimeout(function () {
      closeBtn.focus();
    }, 580);
  }

  function closeModal() {
    if (!activeCard || isClosing) return;
    if (animTimer) { clearTimeout(animTimer); animTimer = null; }
    if (stepTimer) { clearTimeout(stepTimer); stepTimer = null; }
    isClosing = true;

    var cardToRestore = activeCard;
    if (reducedMotion) {
      finishClose(cardToRestore);
      return;
    }

    shell.classList.add('is-animating');
    shell.classList.remove('is-flipped');
    shell.style.transform = computeFromCardTransform(cardToRestore.el);
    overlay.classList.remove('is-open');

    animTimer = setTimeout(function () {
      finishClose(cardToRestore);
    }, 540);
  }

  function finishClose(cardToRestore) {
    overlay.hidden = true;
    overlay.classList.remove('is-open');
    shell.classList.remove('is-animating', 'is-flipped');
    shell.style.transform = '';
    document.body.classList.remove('modal-open');
    if (cardToRestore && cardToRestore.el) {
      cardToRestore.el.classList.remove('is-lifted');
      cardToRestore.el.focus();
    }
    activeCard = null;
    isClosing = false;
  }

  function stepCard(delta) {
    if (!activeCard || isClosing || currentCards.length < 2) return;
    var pos = currentCards.indexOf(activeCard);
    if (pos < 0) pos = 0;
    var next = currentCards[(pos + delta + currentCards.length) % currentCards.length];
    activeCard.el.classList.remove('is-lifted');
    activeCard = next;
    activeCard.el.classList.add('is-lifted');
    modalBody.classList.add('is-swapping');
    if (stepTimer) clearTimeout(stepTimer);
    stepTimer = setTimeout(function () {
      stepTimer = null;
      if (isClosing || activeCard !== next) return;
      populate(next);
      modalBody.classList.remove('is-swapping');
    }, 140);
  }

  // Click / Space on any carousel card flips open the treatment popup
  function findCardByEl(el) {
    var id = el.getAttribute('data-cond-id');
    for (var i = 0; i < currentCards.length; i++) {
      if (currentCards[i].id === id) return currentCards[i];
    }
    return null;
  }

  rail.addEventListener('click', function (e) {
    var a = e.target.closest('a.cond-card[data-cond-id]');
    if (!a) return;
    var card = findCardByEl(a);
    if (!card) return;
    e.preventDefault();
    openCard(card);
  });
  rail.addEventListener('keydown', function (e) {
    if (e.key !== ' ') return;
    var a = e.target.closest('a.cond-card[data-cond-id]');
    if (!a) return;
    var card = findCardByEl(a);
    if (!card) return;
    e.preventDefault();
    openCard(card);
  });

  closeBtn.addEventListener('click', closeModal);
  prevBtn.addEventListener('click', function () { stepCard(-1); });
  nextBtn.addEventListener('click', function () { stepCard(1); });
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (!activeCard) return;
    var cw = document.getElementById('hd-cw-root');
    if (cw && cw.classList.contains('is-open')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepCard(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepCard(1); }
    else if (e.key === 'Tab') {
      var focusables = Array.prototype.slice.call(
        shell.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) { return !el.closest('[aria-hidden="true"]'); });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  // Initial render: Top 7 signature conditions
  renderGroup('top');
})();

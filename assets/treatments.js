/* Healing Drops — Treatments 3D Flip-into-Modal Controller
 * Progressively enhances treatments.html:
 * - Indexes all 37 condition cards & their full treatment markup from #cond-archive
 * - Adds instant search filtering across condition names & treatment text
 * - Smooth FLIP + 3D rotateY(180deg) card flip into an accessible modal/popup
 * - Supports deep-link hashes (#thyroidism, #crohnsdisease, etc.), ESC, Prev/Next, and reduced motion
 */
(function () {
  var toc = document.querySelector('.treat .toc');
  var archive = document.getElementById('cond-archive');
  if (!toc || !archive) return;

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Parse #cond-archive into a map of id -> { title, html, plainText }
  var detailsById = Object.create(null);
  var children = Array.prototype.slice.call(archive.children);
  var pendingIds = [];
  var currentIds = [];
  var currentTitle = '';
  var currentNodes = [];

  function flushSection() {
    if (!currentIds.length) return;
    var wrap = document.createElement('div');
    currentNodes.forEach(function (n) { wrap.appendChild(n.cloneNode(true)); });
    var entry = {
      title: currentTitle,
      html: wrap.innerHTML,
      plainText: (currentTitle + ' ' + wrap.textContent).toLowerCase()
    };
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

  // 2. Index all 37 cards from the TOC
  var cards = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]')).map(function (a, idx) {
    var id = a.getAttribute('href').slice(1);
    var img = a.querySelector('img');
    var labelEl = a.querySelector('span');
    var label = labelEl ? labelEl.textContent.trim() : a.textContent.trim();
    var detail = detailsById[id] || { title: label, html: '<p>Please consult Dr. Sheetal Jain for individualized guidance.</p>', plainText: label.toLowerCase() };
    a.setAttribute('role', 'button');
    a.setAttribute('aria-haspopup', 'dialog');
    return {
      idx: idx,
      id: id,
      el: a,
      li: a.parentElement,
      imgSrc: img ? img.getAttribute('src') : '',
      label: label,
      title: detail.title || label,
      html: detail.html,
      searchHaystack: (label + ' ' + detail.plainText).toLowerCase()
    };
  });

  var cardById = Object.create(null);
  cards.forEach(function (c) { cardById[c.id] = c; });

  // Enable progressive enhancement class once parsed cleanly
  document.documentElement.classList.add('js-cards');

  // 3. Build 3D flip modal overlay
  var overlay = document.createElement('div');
  overlay.className = 'flip-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="flip-shell" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="flip-card">' +
        '<div class="flip-face flip-front" aria-hidden="true">' +
          '<img id="flip-front-img" src="" alt="" />' +
          '<h2 id="flip-front-title"></h2>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<header class="modal-head">' +
            '<div class="modal-icon"><img id="modal-icon-img" src="" alt="" /></div>' +
            '<div class="modal-title-wrap">' +
              '<div class="modal-eyebrow">Homoeopathic Care Guide</div>' +
              '<h2 class="modal-title" id="modal-title"></h2>' +
            '</div>' +
            '<button type="button" class="modal-close" id="modal-close" aria-label="Close treatment details">&times;</button>' +
          '</header>' +
          '<div class="modal-body" id="modal-body" tabindex="0"></div>' +
          '<footer class="modal-foot">' +
            '<div class="modal-nav">' +
              '<button type="button" class="modal-nav-btn" id="modal-prev">&larr; Previous</button>' +
              '<button type="button" class="modal-nav-btn" id="modal-next">Next &rarr;</button>' +
            '</div>' +
            '<a class="modal-cta" id="modal-consult" href="https://qr.drsheetaljain.com" data-consult>Schedule a consultation</a>' +
          '</footer>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(overlay);

  var shell = overlay.querySelector('.flip-shell');
  var frontImg = overlay.querySelector('#flip-front-img');
  var frontTitle = overlay.querySelector('#flip-front-title');
  var modalIconImg = overlay.querySelector('#modal-icon-img');
  var modalTitle = overlay.querySelector('#modal-title');
  var modalBody = overlay.querySelector('#modal-body');
  var closeBtn = overlay.querySelector('#modal-close');
  var prevBtn = overlay.querySelector('#modal-prev');
  var nextBtn = overlay.querySelector('#modal-next');
  var modalConsult = overlay.querySelector('#modal-consult');

  var activeCard = null;
  var isClosing = false;
  var animTimer = null;

  function populate(card) {
    frontImg.src = card.imgSrc;
    frontTitle.textContent = card.label;
    modalIconImg.src = card.imgSrc;
    modalTitle.textContent = card.title;
    modalBody.innerHTML = card.html;
    modalBody.scrollTop = 0;
    if (modalConsult) modalConsult.setAttribute('data-consult-topic', card.label);
  }

  function computeFromCardTransform(cardEl) {
    var rect = cardEl.getBoundingClientRect();
    var targetRect = shell.getBoundingClientRect();
    if (!rect.width || !targetRect.width) return 'translate3d(0, 24px, 0) scale(0.92)';
    var cardCx = rect.left + rect.width / 2;
    var cardCy = rect.top + rect.height / 2;
    var targetCx = targetRect.left + targetRect.width / 2;
    var targetCy = targetRect.top + targetRect.height / 2;
    var dx = cardCx - targetCx;
    var dy = cardCy - targetCy;
    var sx = Math.max(0.18, Math.min(0.95, rect.width / targetRect.width));
    var sy = Math.max(0.18, Math.min(0.95, rect.height / targetRect.height));
    return 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0) scale(' + sx.toFixed(3) + ', ' + sy.toFixed(3) + ')';
  }

  function openCard(card, instant) {
    if (!card) return;
    if (animTimer) { clearTimeout(animTimer); animTimer = null; }
    isClosing = false;

    if (activeCard && activeCard !== card) {
      activeCard.el.classList.remove('is-lifted');
    }
    activeCard = card;
    populate(card);

    // Update URL hash cleanly
    try { history.replaceState(null, '', '#' + card.id); } catch (e) {}

    overlay.hidden = false;
    document.body.classList.add('modal-open');

    if (instant || reducedMotion) {
      shell.classList.remove('is-animating');
      shell.style.transform = 'translate3d(0, 0, 0) scale(1)';
      shell.classList.add('is-flipped');
      overlay.classList.add('is-open');
      closeBtn.focus();
      return;
    }

    // Step 1: reset to card's exact position & 0deg rotation (front face visible)
    shell.classList.remove('is-animating', 'is-flipped');
    shell.style.transform = 'translate3d(0, 0, 0) scale(1)';
    var startTransform = computeFromCardTransform(card.el);
    shell.style.transform = startTransform;
    card.el.classList.add('is-lifted');

    // Force layout flush so the transition plays from startTransform -> center + 180deg flip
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
    isClosing = true;

    var cardToRestore = activeCard;
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}

    if (reducedMotion) {
      finishClose(cardToRestore);
      return;
    }

    // Flip smoothly back 180deg -> 0deg while shrinking into the card's grid position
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

  function visibleCards() {
    return cards.filter(function (c) { return !c.li.hidden; });
  }

  var stepTimer = null;

  function stepCard(delta) {
    if (!activeCard || isClosing) return;
    var vis = visibleCards();
    if (vis.length < 2) return;
    var pos = vis.indexOf(activeCard);
    var next = vis[(pos + delta + vis.length) % vis.length];
    activeCard.el.classList.remove('is-lifted');
    activeCard = next;
    activeCard.el.classList.add('is-lifted');
    modalBody.classList.add('is-swapping');
    try { history.replaceState(null, '', '#' + next.id); } catch (e) {}
    if (stepTimer) clearTimeout(stepTimer);
    stepTimer = setTimeout(function () {
      stepTimer = null;
      if (isClosing || activeCard !== next) return;
      populate(next);
      modalBody.classList.remove('is-swapping');
    }, 140);
  }

  // Click or Space key on card to flip open
  toc.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!cardById[id]) return;
    e.preventDefault();
    openCard(cardById[id], false);
  });
  toc.addEventListener('keydown', function (e) {
    if (e.key !== ' ') return;
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!cardById[id]) return;
    e.preventDefault();
    openCard(cardById[id], false);
  });

  // Close & nav controls
  closeBtn.addEventListener('click', closeModal);
  prevBtn.addEventListener('click', function () { stepCard(-1); });
  nextBtn.addEventListener('click', function () { stepCard(1); });
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (!activeCard) return;
    // Do not hijack keys while Consult concierge is open above the modal or typing in inputs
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

  // 4. Instant condition filter bar
  var qInput = document.getElementById('tq');
  var countEl = document.getElementById('t-count');
  var emptyEl = document.getElementById('t-empty');

  function applyFilter() {
    if (!qInput) return;
    var q = qInput.value.trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var match = !q || c.searchHaystack.indexOf(q) > -1;
      c.li.hidden = !match;
      if (match) shown++;
    });
    if (countEl) {
      countEl.textContent = shown === cards.length
        ? cards.length + ' conditions'
        : shown + ' of ' + cards.length + ' conditions';
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  }
  if (qInput) qInput.addEventListener('input', applyFilter);

  // 5. Open deep-linked condition hash on arrival (e.g. treatments.html#thyroidism)
  function checkInitialHash() {
    var h = (window.location.hash || '').replace(/^#/, '');
    if (h && cardById[h]) {
      setTimeout(function () { openCard(cardById[h], false); }, 120);
    }
  }
  checkInitialHash();
  window.addEventListener('hashchange', function () {
    var h = (window.location.hash || '').replace(/^#/, '');
    if (h && cardById[h] && (!activeCard || activeCard.id !== h)) {
      openCard(cardById[h], false);
    } else if (!h && activeCard) {
      closeModal();
    }
  });
})();

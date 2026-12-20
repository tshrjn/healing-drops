/* Healing Drops — Floating Consultation Concierge (WhatsApp + Website/Email)
 * - Bottom-right WhatsApp logo button smoothly opens a calm floating chat window.
 * - Pre-filled default reach-out note is editable in place & synced across channels.
 * - Website / Email tab collects Name, Phone (with country code), and Message.
 * - Any [data-consult] link ("Consult Now") opens the widget cleanly, optionally
 *   pre-filling the condition from [data-consult-topic].
 */
(function () {
  if (document.getElementById('hd-cw-root')) return;

  var WA_NUMBER = (window.HD_WHATSAPP || '919205429871').replace(/[^\d]/g, '');
  var RAW_EMAIL = (window.HD_CONTACT_EMAIL || 'mail@drsheetaljain.com').trim();
  var CONTACT_EMAIL = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(RAW_EMAIL) ? RAW_EMAIL : 'mail@drsheetaljain.com';
  var FORM_ENDPOINT = (window.HD_FORM_ENDPOINT || '').trim();

  var WA_SVG = '<svg class="ico-wa" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.01 3C8.83 3 3 8.82 3 16c0 2.53.73 4.98 2.11 7.09L3.5 29l6.08-1.59A12.94 12.94 0 0 0 16.01 29C23.18 29 29 23.18 29 16S23.18 3 16.01 3zm0 23.62c-2.06 0-4.08-.56-5.84-1.61l-.42-.25-3.61.95.96-3.52-.27-.44A10.58 10.58 0 0 1 5.38 16c0-5.86 4.77-10.62 10.63-10.62 5.86 0 10.62 4.76 10.62 10.62 0 5.86-4.76 10.62-10.62 10.62zm5.82-7.95c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1.01 1.24-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.58-.95-.85-1.59-1.89-1.78-2.21-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.65 0 1.56 1.14 3.07 1.3 3.29.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.88-.77 2.15-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/></svg>';
  var WA_SM_SVG = '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.01 3C8.83 3 3 8.82 3 16c0 2.53.73 4.98 2.11 7.09L3.5 29l6.08-1.59A12.94 12.94 0 0 0 16.01 29C23.18 29 29 23.18 29 16S23.18 3 16.01 3zm0 23.62c-2.06 0-4.08-.56-5.84-1.61l-.42-.25-3.61.95.96-3.52-.27-.44A10.58 10.58 0 0 1 5.38 16c0-5.86 4.77-10.62 10.63-10.62 5.86 0 10.62 4.76 10.62 10.62 0 5.86-4.76 10.62-10.62 10.62zm5.82-7.95c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1.01 1.24-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.58-.95-.85-1.59-1.89-1.78-2.21-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.65 0 1.56 1.14 3.07 1.3 3.29.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.88-.77 2.15-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/></svg>';
  var MAIL_SM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>';
  var CLOSE_SVG = '<svg class="ico-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var COUNTRIES = [
    { code: '+91',  label: '\uD83C\uDDEE\uD83C\uDDF3 +91',  name: 'India' },
    { code: '+1',   label: '\uD83C\uDDFA\uD83C\uDDF8 +1',   name: 'United States' },
    { code: '+44',  label: '\uD83C\uDDEC\uD83C\uDDE7 +44',  name: 'United Kingdom' },
    { code: '+1',   label: '\uD83C\uDDE8\uD83C\uDDE6 +1',   name: 'Canada' },
    { code: '+61',  label: '\uD83C\uDDE6\uD83C\uDDFA +61',  name: 'Australia' },
    { code: '+971', label: '\uD83C\uDDE6\uD83C\uDDEA +971', name: 'UAE' },
    { code: '+65',  label: '\uD83C\uDDF8\uD83C\uDDEC +65',  name: 'Singapore' },
    { code: '+49',  label: '\uD83C\uDDE9\uD83C\uDDEA +49',  name: 'Germany' },
    { code: '+64',  label: '\uD83C\uDDF3\uD83C\uDDFF +64',  name: 'New Zealand' },
    { code: '+',    label: '\uD83C\uDF0D Other',             name: 'Other' }
  ];

  function defaultCountryIdx() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (/Kolkata|Calcutta/i.test(tz)) return 0;
      if (/London/i.test(tz)) return 2;
      if (/Toronto|Vancouver|Montreal/i.test(tz)) return 3;
      if (/Sydney|Melbourne|Brisbane|Perth/i.test(tz)) return 4;
      if (/Dubai/i.test(tz)) return 5;
      if (/Singapore/i.test(tz)) return 6;
      if (/Berlin/i.test(tz)) return 7;
      if (/Auckland/i.test(tz)) return 8;
      if (/America\//i.test(tz)) return 1;
    } catch (e) {}
    return 0;
  }

  function buildDefaultMessage(topic) {
    var concernLine = topic ? ('What I\'m reaching out about: ' + topic) : 'What I\'m reaching out about: ';
    return (
      'Hello Dr. Sheetal, I would love to book a consultation at Healing Drops.\n\n' +
      concernLine + '\n' +
      'Age / Date of Birth: \n' +
      'Preferred mode: In-person (North Delhi) / Online\n' +
      'Preferred day & time: '
    );
  }

  var root = document.createElement('div');
  root.id = 'hd-cw-root';
  root.className = 'hd-cw-root';

  var ccOptions = COUNTRIES.map(function (c, i) {
    return '<option value="' + c.code + '" data-name="' + c.name + '"' + (i === defaultCountryIdx() ? ' selected' : '') + '>' + c.label + '</option>';
  }).join('');

  root.innerHTML =
    '<section class="hd-chat" id="hd-chat" role="dialog" aria-label="Consult with Healing Drops" aria-hidden="true">' +
      '<header class="hd-chat-head">' +
        '<div class="hd-chat-avatar"><img src="assets/logo-mark.svg" alt="" /></div>' +
        '<div class="hd-chat-id">' +
          '<div class="hd-chat-name">Healing Drops</div>' +
          '<div class="hd-chat-sub"><span class="hd-chat-dot" aria-hidden="true"></span>Dr. Sheetal Jain &mdash; North Delhi &amp; Online</div>' +
        '</div>' +
        '<button type="button" class="hd-chat-close" id="hd-chat-close" aria-label="Close consultation window">&times;</button>' +
      '</header>' +

      '<div class="hd-chat-body">' +
        '<div class="hd-bubble">' +
          '<strong>Warm welcome, take your time.</strong>' +
          'Every consultation begins with patient, unhurried listening. Share a few words about what you or a loved one are navigating &mdash; we&rsquo;re here to help.' +
        '</div>' +

        '<div class="hd-composer">' +
          '<div class="hd-seg" role="tablist" aria-label="Choose how to reach out">' +
            '<button type="button" class="hd-seg-btn is-active" id="hd-tab-wa" role="tab" aria-selected="true" aria-controls="hd-panel-wa" data-tab="wa">' + WA_SM_SVG + 'WhatsApp</button>' +
            '<button type="button" class="hd-seg-btn" id="hd-tab-web" role="tab" aria-selected="false" aria-controls="hd-panel-web" data-tab="web">' + MAIL_SM_SVG + 'Contact</button>' +
          '</div>' +

          '<div class="hd-panel" id="hd-panel-wa" role="tabpanel" aria-labelledby="hd-tab-wa">' +
            '<div>' +
              '<div class="hd-field-head">' +
                '<label class="hd-label" for="hd-wa-msg">Your note</label>' +
                '<span class="hd-edit-hint" id="hd-edit-hint">Tap to edit in place</span>' +
              '</div>' +
              '<textarea class="hd-textarea" id="hd-wa-msg" rows="6" aria-label="Reach out message for WhatsApp"></textarea>' +
            '</div>' +
            '<button type="button" class="hd-send-btn hd-send-wa" id="hd-wa-send">' + WA_SM_SVG + 'Send on WhatsApp</button>' +
            '<div class="hd-alt-row">' +
              '<button type="button" class="hd-reset-btn" id="hd-wa-reset" hidden>Reset template</button>' +
              '<button type="button" class="hd-alt-link" id="hd-switch-web">Use Contact form &rarr;</button>' +
            '</div>' +
          '</div>' +

          '<form class="hd-panel" id="hd-panel-web" role="tabpanel" aria-labelledby="hd-tab-web" hidden novalidate>' +
            '<div>' +
              '<div class="hd-field-head"><label class="hd-label" for="hd-web-name">Your name</label></div>' +
              '<input class="hd-input" id="hd-web-name" type="text" autocomplete="name" placeholder="How may we address you?" required />' +
            '</div>' +
            '<div>' +
              '<div class="hd-field-head"><label class="hd-label" for="hd-web-phone">Phone number</label></div>' +
              '<div class="hd-phone-wrap">' +
                '<select class="hd-cc" id="hd-web-cc" aria-label="Country code">' + ccOptions + '</select>' +
                '<input class="hd-phone-input" id="hd-web-phone" type="tel" autocomplete="tel-national" placeholder="98765 43210" required />' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="hd-field-head"><label class="hd-label" for="hd-web-msg">Your message</label></div>' +
              '<textarea class="hd-textarea" id="hd-web-msg" rows="3" placeholder="Tell us gently what you are seeking care for..." required></textarea>' +
            '</div>' +
            '<div class="hd-err" id="hd-web-err" role="alert" hidden></div>' +
            '<button type="submit" class="hd-send-btn hd-send-mail" id="hd-web-send">' + MAIL_SM_SVG + 'Send Message</button>' +
            '<div class="hd-alt-row">' +
              '<span>Private &amp; confidential</span>' +
              '<button type="button" class="hd-alt-link" id="hd-switch-wa">Switch to WhatsApp &rarr;</button>' +
            '</div>' +
          '</form>' +

          '<div class="hd-sent" id="hd-sent" role="status" aria-live="polite" tabindex="-1" hidden>' +
            '<div class="hd-sent-arch" aria-hidden="true">' +
              '<span class="hd-sent-beam b1"></span>' +
              '<span class="hd-sent-beam b2"></span>' +
              '<img class="hd-sent-bottle" src="assets/logo-mark.svg" alt="" />' +
              '<svg class="hd-sent-svg" viewBox="0 0 180 194" fill="none">' +
                '<ellipse cx="118" cy="176" rx="60" ry="10" fill="#13803a" fill-opacity="0.09" />' +
                '<ellipse class="hd-ring r1" cx="118" cy="176" rx="40" ry="7" stroke="#13803a" stroke-width="1.1" stroke-opacity="0.72" />' +
                '<ellipse class="hd-ring r2" cx="118" cy="176" rx="26" ry="4.5" stroke="#13803a" stroke-width="1.1" stroke-opacity="0.54" />' +
                '<circle class="hd-drop d1" cx="118" cy="122" r="2.8" fill="#13803a" />' +
                '<circle class="hd-drop d2" cx="118" cy="134" r="2.4" fill="#13803a" fill-opacity="0.82" />' +
                '<circle class="hd-drop d3" cx="118" cy="148" r="2.0" fill="#13803a" fill-opacity="0.58" />' +
                '<circle class="hd-drop d4" cx="118" cy="162" r="1.7" fill="#13803a" fill-opacity="0.34" />' +
              '</svg>' +
            '</div>' +
            '<h3 id="hd-sent-title">Thank you for reaching out.</h3>' +
            '<p id="hd-sent-copy">Your consultation note is ready for Dr. Sheetal Jain&rsquo;s clinic. We&rsquo;ll reply gently during clinic hours (Mon&ndash;Sat, 10 AM &ndash; 1 PM &amp; 5 PM &ndash; 8 PM IST).</p>' +
            '<div class="hd-sent-actions">' +
              '<button type="button" class="hd-send-btn hd-send-wa" id="hd-sent-wa">' + WA_SM_SVG + 'Send this note on WhatsApp</button>' +
              '<button type="button" class="hd-ghost-btn" id="hd-sent-copy-btn">Copy message details</button>' +
              '<button type="button" class="hd-alt-link" id="hd-sent-back">Edit my message</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<footer class="hd-chat-foot">Clinic hours: 10 AM &ndash; 1 PM &amp; 5 PM &ndash; 8 PM IST &middot; Sunday Closed</footer>' +
    '</section>' +

    '<button type="button" class="hd-wa-fab" id="hd-wa-fab" aria-label="Consult Now via WhatsApp or Contact" aria-expanded="false" aria-controls="hd-chat">' +
      WA_SVG + CLOSE_SVG +
    '</button>' +
    '<span class="hd-wa-tip" aria-hidden="true">Consult with Healing Drops</span>';

  document.body.appendChild(root);

  var fab = root.querySelector('#hd-wa-fab');
  var chat = root.querySelector('#hd-chat');
  var closeBtn = root.querySelector('#hd-chat-close');
  var bubbleEl = root.querySelector('.hd-bubble');
  var segEl = root.querySelector('.hd-seg');
  var segBtns = Array.prototype.slice.call(root.querySelectorAll('.hd-seg-btn'));
  var panelWa = root.querySelector('#hd-panel-wa');
  var panelWeb = root.querySelector('#hd-panel-web');
  var sentBox = root.querySelector('#hd-sent');

  var waMsg = root.querySelector('#hd-wa-msg');
  var waSend = root.querySelector('#hd-wa-send');
  var waReset = root.querySelector('#hd-wa-reset');
  var editHint = root.querySelector('#hd-edit-hint');

  var webName = root.querySelector('#hd-web-name');
  var webCc = root.querySelector('#hd-web-cc');
  var webPhone = root.querySelector('#hd-web-phone');
  var webMsg = root.querySelector('#hd-web-msg');
  var webErr = root.querySelector('#hd-web-err');
  var webSend = root.querySelector('#hd-web-send');

  var sentTitle = root.querySelector('#hd-sent-title');
  var sentCopy = root.querySelector('#hd-sent-copy');
  var sentWaBtn = root.querySelector('#hd-sent-wa');
  var sentCopyBtn = root.querySelector('#hd-sent-copy-btn');
  var sentBackBtn = root.querySelector('#hd-sent-back');

  var currentTopic = '';
  var currentDefault = buildDefaultMessage('');
  var userEdited = false;
  var lastComposedFullText = '';
  var lastOpener = null;
  var isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var hashDismissed = false;
  var suppressNextHashOpen = false;

  function isTouchViewport() {
    return isCoarsePointer || (window.innerWidth && window.innerWidth <= 768);
  }

  function safeFocus(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); }
    catch (e) { try { el.focus(); } catch (e2) {} }
  }

  function parseContactHash(raw) {
    var h = (raw == null ? (window.location.hash || '') : String(raw))
      .replace(/^#/, '')
      .trim()
      .replace(/\/+$/, '')
      .toLowerCase();
    if (h === 'contact' || h === 'contact-wa') return 'wa';
    if (h === 'contact-form') return 'web';
    return '';
  }

  waMsg.value = currentDefault;
  webMsg.value = currentDefault;

  function isOpen() { return root.classList.contains('is-open'); }

  function setTab(tab) {
    sentBox.hidden = true;
    if (bubbleEl) bubbleEl.hidden = false;
    if (segEl) segEl.hidden = false;
    segBtns.forEach(function (b) {
      var active = b.dataset.tab === tab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    panelWa.hidden = tab !== 'wa';
    panelWeb.hidden = tab !== 'web';
    webErr.hidden = true;
    if (tab === 'web') {
      webMsg.value = waMsg.value;
      if (!isTouchViewport()) setTimeout(function () { safeFocus(webName); }, 60);
    } else {
      if (webMsg.value.trim()) {
        waMsg.value = webMsg.value;
      } else {
        userEdited = false;
        waMsg.value = currentDefault;
        webMsg.value = currentDefault;
        waReset.hidden = true;
        editHint.textContent = 'Tap to edit in place';
      }
    }
  }

  function openWidget(opts) {
    opts = opts || {};
    hashDismissed = false;
    lastOpener = opts.opener || document.activeElement || fab;
    if (opts.topic !== undefined && (!userEdited || opts.topic !== currentTopic)) {
      currentTopic = opts.topic || '';
      currentDefault = buildDefaultMessage(currentTopic);
      if (!userEdited) {
        waMsg.value = currentDefault;
        webMsg.value = currentDefault;
      }
    }
    if (opts.tab) {
      setTab(opts.tab);
    } else if (!sentBox.hidden) {
      setTab('wa');
    }
    root.classList.add('is-open');
    fab.setAttribute('aria-expanded', 'true');
    chat.setAttribute('aria-hidden', 'false');
    if ((!opts.tab || opts.tab === 'wa') && !isTouchViewport() && !opts.skipFocus) {
      setTimeout(function () { safeFocus(waMsg); }, 220);
    }
  }

  function closeWidget() {
    var target = (lastOpener && document.contains(lastOpener) && lastOpener !== document.body) ? lastOpener : fab;
    if (chat.contains(document.activeElement)) {
      safeFocus(target);
    }
    root.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    chat.setAttribute('aria-hidden', 'true');
    if (parseContactHash()) {
      hashDismissed = true;
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) {}
    }
  }

  // Keep message synced between WhatsApp & Contact tabs
  waMsg.addEventListener('input', function () {
    userEdited = waMsg.value.trim() !== currentDefault.trim();
    waReset.hidden = !userEdited;
    editHint.textContent = userEdited ? 'Personalized' : 'Tap to edit in place';
    webMsg.value = waMsg.value;
  });
  webMsg.addEventListener('input', function () {
    userEdited = webMsg.value.trim() !== currentDefault.trim();
    waReset.hidden = !userEdited;
    editHint.textContent = userEdited ? 'Personalized' : 'Tap to edit in place';
    waMsg.value = webMsg.value;
  });

  waReset.addEventListener('click', function () {
    userEdited = false;
    waMsg.value = currentDefault;
    webMsg.value = currentDefault;
    waReset.hidden = true;
    editHint.textContent = 'Tap to edit in place';
    waMsg.focus();
  });

  function launchWhatsApp(text) {
    var msg = (text || '').trim() || currentDefault;
    var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  waSend.addEventListener('click', function () {
    launchWhatsApp(waMsg.value);
  });

  // Website / Email form submission
  panelWeb.addEventListener('submit', function (e) {
    e.preventDefault();
    webErr.hidden = true;

    var name = webName.value.trim();
    var cc = webCc.value.trim();
    var phone = webPhone.value.trim();
    var msg = webMsg.value.trim();

    if (!name) {
      webErr.textContent = 'Please share your name so Dr. Sheetal knows who is writing.';
      webErr.hidden = false;
      webName.focus();
      return;
    }
    if (phone.replace(/[^\d]/g, '').length < 6) {
      webErr.textContent = 'Please enter a valid phone number so the clinic can reach you.';
      webErr.hidden = false;
      webPhone.focus();
      return;
    }
    if (!msg) {
      webErr.textContent = 'Please add a short note about what you would like to consult on.';
      webErr.hidden = false;
      webMsg.focus();
      return;
    }

    var cleanPhone = cc === '+' ? phone.replace(/^\++/, '') : phone;
    var fullPhone = (cc === '+' ? '+' : cc + ' ') + cleanPhone;
    var subject = 'Consultation Enquiry — ' + name + (currentTopic ? (' (' + currentTopic + ')') : '');
    lastComposedFullText =
      'Name: ' + name + '\n' +
      'Phone: ' + fullPhone + '\n\n' +
      msg;

    function buildMailtoHref() {
      var crlfBody = lastComposedFullText.replace(/\r?\n/g, '\r\n');
      return 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(crlfBody);
    }

    function showSent(deliveredViaApi) {
      panelWa.hidden = true;
      panelWeb.hidden = true;
      if (bubbleEl) bubbleEl.hidden = true;
      if (segEl) segEl.hidden = true;
      sentTitle.textContent = 'Thank you, ' + name + '.';
      sentCopy.textContent = deliveredViaApi
        ? 'Your message has been sent to Dr. Sheetal Jain\'s clinic. We will reply gently during clinic hours (Mon\u2013Sat, 10 AM \u2013 1 PM & 5 PM \u2013 8 PM IST).'
        : 'Your consultation note to ' + CONTACT_EMAIL + ' is ready. We reply during clinic hours (Mon\u2013Sat, 10\u20131 & 5\u20138 IST) \u2014 or send it straight on WhatsApp below.';
      sentBox.hidden = false;
      setTimeout(function () { sentBox.focus(); }, 40);
    }

    if (FORM_ENDPOINT) {
      webSend.disabled = true;
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ name: name, phone: fullPhone, message: msg, topic: currentTopic })
      }).then(function (r) {
        if (!r.ok) throw new Error('status ' + r.status);
        showSent(true);
      }).catch(function () {
        window.location.href = buildMailtoHref();
        showSent(false);
      }).finally(function () {
        webSend.disabled = false;
      });
    } else {
      window.location.href = buildMailtoHref();
      showSent(false);
    }
  });

  sentWaBtn.addEventListener('click', function () {
    launchWhatsApp(lastComposedFullText || waMsg.value);
  });

  sentCopyBtn.addEventListener('click', function () {
    var text = lastComposedFullText || waMsg.value;
    function markCopied() {
      sentCopyBtn.textContent = 'Copied to clipboard \u2713';
      setTimeout(function () { sentCopyBtn.textContent = 'Copy message details'; }, 2200);
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        markCopied();
      } catch (e) {
        sentCopyBtn.textContent = 'Select & copy from WhatsApp';
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });

  sentBackBtn.addEventListener('click', function () {
    setTab('web');
  });

  // Event bindings
  fab.addEventListener('click', function () {
    if (isOpen()) closeWidget();
    else openWidget();
  });
  closeBtn.addEventListener('click', closeWidget);
  segBtns.forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.dataset.tab); });
  });
  root.querySelector('#hd-switch-web').addEventListener('click', function () { setTab('web'); });
  root.querySelector('#hd-switch-wa').addEventListener('click', function () { setTab('wa'); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) {
      e.preventDefault();
      e.stopPropagation();
      closeWidget();
      fab.focus();
    }
  }, true);

  // Intercept any "Consult Now" CTA ([data-consult]) and in-page #contact links
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-consult]');
    if (trigger) {
      e.preventDefault();
      var topic = trigger.getAttribute('data-consult-topic') || '';
      openWidget({ topic: topic, tab: 'wa', opener: trigger });
      return;
    }

    var link = e.target.closest('a[href]');
    if (!link) return;
    var href = (link.getAttribute('href') || '').trim();
    if (link.hasAttribute('data-no-modal')) {
      if (parseContactHash(href.split('#')[1] || '')) {
        suppressNextHashOpen = true;
        setTimeout(function () { suppressNextHashOpen = false; }, 600);
      }
      return;
    }
    var hashIdx = href.indexOf('#');
    if (hashIdx === -1) return;
    var targetTab = parseContactHash(href.slice(hashIdx));
    if (!targetTab) return;

    // Only intercept if this link targets the current page; cross-page links (e.g. treatments.html -> index.html#contact)
    // navigate normally and trigger openFromHash() on the destination page.
    var pathPart = href.slice(0, hashIdx);
    var samePage = !pathPart || (function () {
      try {
        var resolved = new URL(href, window.location.href);
        var norm = function (p) { return p.replace(/\/index\.html$/i, '/'); };
        return resolved.origin === window.location.origin && norm(resolved.pathname) === norm(window.location.pathname);
      } catch (err) {
        return false;
      }
    })();
    if (samePage) {
      hashDismissed = false;
      openWidget({ tab: targetTab, opener: link, skipFocus: true });
    }
  });

  // Reliably open modal when arriving via #contact (handles initial paint, slow loads, background tabs, and BFCache)
  function openFromHash(force) {
    if (suppressNextHashOpen) return;
    var targetTab = parseContactHash();
    if (!targetTab) return;
    if (hashDismissed && !force) return;
    if (isOpen()) return;
    openWidget({ tab: targetTab, opener: fab, skipFocus: true });
  }

  function scheduleHashOpen() {
    if (!parseContactHash()) return;
    // Trigger after layout paints (rAF) AND via setTimeout fallback so background tabs never miss it
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { openFromHash(false); });
      });
    }
    setTimeout(function () { openFromHash(false); }, 60);
  }

  scheduleHashOpen();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleHashOpen, { once: true });
  }
  window.addEventListener('load', function () { openFromHash(false); });
  window.addEventListener('hashchange', function () {
    if (parseContactHash()) {
      hashDismissed = false;
      openFromHash(true);
    }
  });
  window.addEventListener('pageshow', function (ev) {
    if (parseContactHash() && (ev.persisted || !hashDismissed)) {
      hashDismissed = false;
      openFromHash(true);
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && parseContactHash() && !hashDismissed) {
      openFromHash(false);
    }
  });

  // Sync default country code subtly when implicit IP geo resolves
  var GEO_TO_IDX = { IN: 0, US: 1, GB: 2, UK: 2, CA: 3, AU: 4, AE: 5, SG: 6, DE: 7, NZ: 8 };
  var ccTouched = false;
  webCc.addEventListener('change', function () { ccTouched = true; });
  function syncCountryFromGeo(geo) {
    if (ccTouched || !geo || !geo.country) return;
    var idx = GEO_TO_IDX[geo.country];
    if (typeof idx !== 'number') idx = geo.isIndia ? 0 : 9;
    if (webCc.options[idx]) {
      webCc.selectedIndex = idx;
    }
  }
  if (window.HD_GEO) syncCountryFromGeo(window.HD_GEO);
  window.addEventListener('hd:geo-ready', function (ev) { syncCountryFromGeo(ev.detail); });

  // Public helper for other scripts (e.g. Treatments modal)
  window.HDConsult = {
    open: openWidget,
    close: closeWidget
  };
})();

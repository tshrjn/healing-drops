(function () {
  var list = document.getElementById('feed'), q = document.getElementById('q'), upd = document.getElementById('updated');
  var items = [];
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u) ? u : '#'; }
  function day(d) { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function render() {
    var f = q.value.trim().toLowerCase(), last = '', html = '';
    var shown = items.filter(function (i) { return !f || (i.title + ' ' + i.source + ' ' + i.blurb).toLowerCase().indexOf(f) > -1; });
    shown.forEach(function (i) {
      var dd = day(i.date);
      if (dd !== last) { html += '<li class="day">' + esc(dd) + '</li>'; last = dd; }
      html += '<li class="item"><a class="t" href="' + esc(safeUrl(i.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(i.title) + '</a>' +
        '<div class="src">' + esc(i.source) + '</div>' + (i.blurb ? '<div class="b">' + esc(i.blurb) + '</div>' : '') + '</li>';
    });
    list.innerHTML = html || '<li class="empty">Nothing matches.</li>';
  }
  fetch(list.dataset.src, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    items = (d.items || []).slice(0, 150);
    upd.textContent = 'Updated ' + new Date(d.updated).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    render();
  }).catch(function () { upd.textContent = ''; list.innerHTML = '<li class="empty">Could not load the feed. Please try again later.</li>'; });
  q.addEventListener('input', render);
})();
(function () {
  var u = (window.HD_NEWSLETTER || '').trim(), f = document.getElementById('su-form'), s = document.getElementById('su-soon');
  if (!f || !/^[A-Za-z0-9_-]+$/.test(u)) return;
  f.action = 'https://buttondown.com/api/emails/embed-subscribe/' + u;
  f.hidden = false; s.hidden = true;
})();

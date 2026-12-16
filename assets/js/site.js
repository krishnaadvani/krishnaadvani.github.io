/* Small progressive enhancements. Every page works without this file. */
document.documentElement.classList.add('js');

/* 1. Workflow figure: without JavaScript all four stages show one after another. With it, they become tabs. */
(function () {
  var fig = document.querySelector('.workflow');
  if (!fig) return;
  var tablist = fig.querySelector('[data-tabs]');
  var tabs = Array.prototype.slice.call(fig.querySelectorAll('[data-tabs] button'));
  var panels = Array.prototype.slice.call(fig.querySelectorAll('[data-stage-panel]'));
  if (!tablist || tabs.length !== panels.length) return;

  fig.classList.add('is-enhanced');
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Workflow stages');

  tabs.forEach(function (tab, i) {
    tab.id = 'wf-tab-' + (i + 1);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].setAttribute('tabindex', '0');
  });

  function select(i, focus) {
    tabs.forEach(function (tab, j) {
      var on = i === j;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
    });
    if (focus) tabs[i].focus();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(i, false); });
    tab.addEventListener('keydown', function (e) {
      var n = tabs.length, k = e.key, next = null;
      if (k === 'ArrowRight' || k === 'ArrowDown') next = (i + 1) % n;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') next = (i - 1 + n) % n;
      else if (k === 'Home') next = 0;
      else if (k === 'End') next = n - 1;
      if (next !== null) { e.preventDefault(); select(next, true); }
    });
  });

  select(0, false);
})();

/* 2. Photographs fade in once as they scroll into view. Skipped when the reader prefers reduced motion (see CSS). */
(function () {
  var items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(items, function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  Array.prototype.forEach.call(items, function (el) { io.observe(el); });
})();

/* 3. Before/after comparison (contrast enhancement page). The figure already shows all images without JavaScript. */
(function () {
  var box = document.querySelector('[data-compare]');
  if (!box) return;
  var data;
  try { data = JSON.parse(document.getElementById('compare-data').textContent); } catch (e) { return; }
  var stage = box.querySelector('.cmp-stage');
  var before = box.querySelector('.cmp-before');
  var after = box.querySelector('.cmp-after');
  var afterWrap = box.querySelector('.cmp-after-wrap');
  var range = box.querySelector('.cmp-range');
  var hist = box.querySelector('.cmp-hist');
  var readout = box.querySelector('.cmp-readout');
  var labelR = box.querySelector('.cmp-label-r');
  var state = { image: 'hand', method: 'clahe2' };

  box.classList.add('is-enhanced');

  function histPath(counts, w, h) {
    var max = 0, i;
    var sm = counts.map(function (c, k) {   // light smoothing so single empty bins don't dominate
      var a = counts[Math.max(0, k - 1)], b = counts[Math.min(255, k + 1)];
      return (a + 2 * c + b) / 4;
    });
    for (i = 0; i < 256; i++) if (sm[i] > max) max = sm[i];
    var d = 'M0 ' + h;
    for (i = 0; i < 256; i++) d += ' L' + (i / 255 * w).toFixed(1) + ' ' + (h - sm[i] / max * (h - 2)).toFixed(1);
    return d + ' L' + w + ' ' + h + ' Z';
  }

  function render() {
    var img = data.images[state.image];
    var m = img.methods[state.method];
    before.src = img.original.src; before.alt = img.original.alt;
    after.src = m.src; after.alt = m.alt;
    stage.style.aspectRatio = img.w + ' / ' + img.h;
    stage.style.setProperty('--ar', (img.w / img.h).toFixed(4));
    labelR.textContent = m.label;
    var W = 256, H = 70;
    hist.innerHTML =
      '<path d="' + histPath(img.original.hist, W, H) + '" class="h-orig"/>' +
      '<path d="' + histPath(m.hist, W, H) + '" class="h-proc"/>';
    readout.innerHTML =
      '<div><dt>Noise in flat regions</dt><dd>' + img.original.noise + ' &rarr; <strong>' + m.noise + '</strong></dd></div>' +
      '<div><dt>Fine detail (Laplacian variance)</dt><dd>' + img.original.detail + ' &rarr; <strong>' + m.detail + '</strong></dd></div>' +
      '<div><dt>RMS contrast</dt><dd>' + img.original.rms + ' &rarr; <strong>' + m.rms + '</strong></dd></div>';
    box.querySelectorAll('[data-image]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.image === state.image ? 'true' : 'false'); });
    box.querySelectorAll('[data-method]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.method === state.method ? 'true' : 'false'); });
  }

  function setSplit(v) {
    afterWrap.style.clipPath = 'inset(0 0 0 ' + v + '%)';
    box.style.setProperty('--split', v + '%');
  }

  range.addEventListener('input', function () { setSplit(range.value); });
  box.querySelectorAll('[data-image]').forEach(function (b) {
    b.addEventListener('click', function () { state.image = b.dataset.image; render(); });
  });
  box.querySelectorAll('[data-method]').forEach(function (b) {
    b.addEventListener('click', function () { state.method = b.dataset.method; render(); });
  });
  setSplit(range.value);
  render();
})();

/* 4. On phones, schematics are shown without labels. This button opens the full labelled drawing. */
(function () {
  var holders = document.querySelectorAll('.stage .art, .wide-fig .pad');
  if (!holders.length || typeof HTMLDialogElement !== 'function') return;
  var dialog = document.createElement('dialog');
  dialog.className = 'fig-dialog';
  dialog.innerHTML = '<div class="fd-head"><p>Scroll sideways to see the whole drawing.</p><button type="button">Close</button></div><div class="fd-body"></div>';
  document.body.appendChild(dialog);
  var body = dialog.querySelector('.fd-body');
  dialog.querySelector('button').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('close', function () { body.innerHTML = ''; });
  Array.prototype.forEach.call(holders, function (h) {
    var svg = h.querySelector('svg');
    if (!svg) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fig-zoom';
    btn.textContent = 'Enlarge figure with labels';
    btn.addEventListener('click', function () {
      var copy = svg.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
      copy.removeAttribute('aria-labelledby');
      copy.setAttribute('aria-hidden', 'true');
      var t = svg.querySelector('title');
      dialog.setAttribute('aria-label', t ? t.textContent : 'Enlarged figure');
      body.appendChild(copy);
      dialog.showModal();
    });
    h.appendChild(btn);
  });
})();

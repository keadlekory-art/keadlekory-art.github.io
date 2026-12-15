// Renders dashboards.json into the landing page.
(function () {
  'use strict';
  var state = { data: null, category: 'All', query: '' };
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function isExternal(url) {
    try { return new URL(url, location.href).origin !== location.origin; } catch (e) { return true; }
  }

  function matches(d) {
    if (state.category !== 'All' && d.category !== state.category) return false;
    if (!state.query) return true;
    var hay = [d.name, d.description, d.category, d.bot].join(' ').toLowerCase();
    return state.query.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function card(d) {
    var ext = isExternal(d.url);
    var linkAttrs = { 'class': 'card-link', href: d.url };
    if (ext) { linkAttrs.target = '_blank'; linkAttrs.rel = 'noopener noreferrer'; }
    var label = d.name + (ext ? ' (opens in a new tab)' : '');
    linkAttrs['aria-label'] = label + (d.access === 'private' ? ', private, sign-in required' : '');
    var top = el('div', { 'class': 'card-top' }, [
      el('span', { 'class': 'card-icon', 'aria-hidden': 'true', text: d.icon || '◆' }),
      d.access === 'private' ? el('span', { 'class': 'badge private', text: '🔒 Sign-in required' })
        : d.access === 'public' ? el('span', { 'class': 'badge public', text: 'Public' }) : null
    ]);
    var meta = el('div', { 'class': 'card-meta' }, [
      el('span', { text: [d.bot ? 'Managed by ' + d.bot : '', d.updated ? 'Updated ' + fmtDate(d.updated) : ''].filter(Boolean).join(' · ') }),
      el('span', { 'class': 'open', 'aria-hidden': 'true', text: ext ? 'Open ↗' : 'Open →' })
    ]);
    var a = el('a', linkAttrs, [top, el('h4', { text: d.name }), el('p', { 'class': 'desc', text: d.description || '' }), meta]);
    return el('li', { 'class': 'card' }, [a]);
  }

  function categoryList() {
    var declared = (state.data.categories || []).map(function (c) { return c.id; });
    state.data.dashboards.forEach(function (d) { if (declared.indexOf(d.category) === -1) declared.push(d.category); });
    return declared;
  }

  function render() {
    var data = state.data, root = $('content');
    root.textContent = '';
    var shown = 0;
    categoryList().forEach(function (cat) {
      var items = data.dashboards.filter(function (d) { return d.category === cat && matches(d); });
      if (!items.length) return;
      items.sort(function (a, b) { return (b.updated || '').localeCompare(a.updated || ''); });
      shown += items.length;
      var info = (data.categories || []).filter(function (c) { return c.id === cat; })[0];
      var gid = 'grp-' + cat.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      var g = el('section', { 'class': 'group', 'aria-labelledby': gid }, [
        el('h3', { id: gid, text: cat }),
        info && info.description ? el('p', { 'class': 'group-desc', text: info.description }) : null,
        el('ul', { 'class': 'grid' }, items.map(card))
      ]);
      root.appendChild(g);
    });
    if (!shown) root.appendChild(el('p', { 'class': 'empty', text: 'No dashboards match. Try a different word or choose All.' }));
    $('count').textContent = shown + ' of ' + data.dashboards.length + ' dashboards' + (state.query ? ' match "' + state.query + '"' : '');
  }

  function renderChips() {
    var box = $('chips');
    box.textContent = '';
    ['All'].concat(categoryList()).forEach(function (c) {
      var b = el('button', { 'class': 'chip', type: 'button', 'aria-pressed': String(c === state.category), text: c });
      b.addEventListener('click', function () { state.category = c; renderChips(); render(); });
      box.appendChild(b);
    });
  }

  function renderHero() {
    var s = state.data.site || {};
    if (s.tagline) $('tagline').textContent = s.tagline;
    var ds = state.data.dashboards;
    var bots = {};
    ds.forEach(function (d) { if (d.bot) bots[d.bot] = 1; });
    var box = $('stats');
    [[ds.length, 'dashboards & docs'], [categoryList().length, 'categories'], [Object.keys(bots).length, 'bots']].forEach(function (x) {
      box.appendChild(el('span', { 'class': 'stat' }, [el('strong', { text: String(x[0]) }), document.createTextNode(' ' + x[1])]));
    });
  }

  function init(data) {
    state.data = data;
    renderHero(); renderChips(); render();
    var input = $('search');
    input.addEventListener('input', function () { state.query = input.value.trim(); render(); });
    document.addEventListener('keydown', function (e) {
      var t = e.target.tagName;
      if (e.key === '/' && t !== 'INPUT' && t !== 'TEXTAREA') { e.preventDefault(); input.focus(); }
      if (e.key === 'Escape' && document.activeElement === input) { input.value = ''; state.query = ''; render(); }
    });
  }

  $('year').textContent = new Date().getFullYear();
  fetch('dashboards.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(function (err) {
      $('content').appendChild(el('p', { 'class': 'empty', text: 'Could not load dashboards.json (' + err.message + '). If you opened this file directly, serve it with: python3 -m http.server' }));
    });
})();

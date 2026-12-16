/* Renders Featured Work, the All Videos grid and Other Work from works.json.
   Video item fields:
     title        (required)  card heading
     url          (optional)  YouTube, Vimeo, Google Drive or direct .mp4/.webm/.mov link
     thumbnail    (optional)  poster image path or URL (YouTube thumbnails are found automatically)
     description  (optional)  short text under the title
     credit       (optional)  small credit line
     date         (optional)  YYYY-MM-DD, shown as "Mon YYYY"
     duration     (optional)  e.g. "1:12", shown as a badge on the thumbnail
   works.json keys: featured[], videos[], other[], placeholder{}, channel{url}. */
(function () {
  'use strict';

  var DASHBOARDS_URL = 'https://dashboards.korykeadle.com/';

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

  function external(a) { a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }

  function parseSource(url) {
    if (!url) return null;
    var u;
    try { u = new URL(url, location.href); } catch (e) { return { kind: 'link', href: url }; }
    var h = u.hostname.replace(/^www\.|^m\./, '');
    var id;
    if (h === 'youtu.be') { id = u.pathname.slice(1).split('/')[0]; }
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
      id = u.searchParams.get('v');
      var m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
      if (!id && m) id = m[1];
    }
    if (id && /^[\w-]{6,}$/.test(id)) return { kind: 'youtube', id: id, href: 'https://www.youtube.com/watch?v=' + id };

    if (h === 'vimeo.com' || h === 'player.vimeo.com') {
      var vm = u.pathname.match(/(\d{6,})(?:\/([0-9a-f]+))?/);
      if (vm) {
        var hash = vm[2] || u.searchParams.get('h');
        return { kind: 'vimeo', id: vm[1], hash: hash, href: url };
      }
    }
    if (h === 'drive.google.com') {
      var dm = u.pathname.match(/\/file\/d\/([\w-]+)/);
      var did = dm ? dm[1] : u.searchParams.get('id');
      if (did) return { kind: 'drive', id: did, href: url };
    }
    if (/\.(mp4|webm|mov|m4v)$/i.test(u.pathname)) return { kind: 'file', href: url };
    return { kind: 'link', href: url };
  }

  function embedUrl(src) {
    if (src.kind === 'youtube') return 'https://www.youtube-nocookie.com/embed/' + src.id + '?autoplay=1&rel=0';
    if (src.kind === 'vimeo') return 'https://player.vimeo.com/video/' + src.id + (src.hash ? '?h=' + src.hash + '&autoplay=1' : '?autoplay=1');
    if (src.kind === 'drive') return 'https://drive.google.com/file/d/' + src.id + '/preview';
    return null;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    var d = new Date(Number(p[0]), Number(p[1] || 1) - 1, Number(p[2] || 1));
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-US', p[2] ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', year: 'numeric' });
  }

  function media(item) {
    var src = parseSource(item.url);
    var box = el('div', { 'class': 'media' });
    if (!src) return box;

    if (src.kind === 'file') {
      var v = el('video', { controls: '', preload: 'metadata', playsinline: '', 'aria-label': item.title || 'Video' });
      if (item.thumbnail) v.poster = item.thumbnail;
      v.appendChild(el('source', { src: src.href }));
      box.appendChild(v);
      return box;
    }

    if (src.kind === 'link') {
      var a = external(el('a', { 'class': 'media-link', href: src.href }));
      if (item.thumbnail) a.appendChild(el('img', { src: item.thumbnail, alt: '', loading: 'lazy' }));
      a.appendChild(el('span', { text: 'Open ' + (item.title || 'work') + ' \u2197' }));
      box.appendChild(a);
      return box;
    }

    if (src.kind === 'drive') {
      box.appendChild(el('iframe', { src: embedUrl(src), title: item.title || 'Video', loading: 'lazy', allow: 'autoplay; fullscreen', allowfullscreen: '' }));
      return box;
    }

    // YouTube / Vimeo: poster with a play button; the player loads only on click
    // (fast page, and no YouTube requests until the visitor chooses to play).
    var thumb = item.thumbnail || (src.kind === 'youtube' ? 'https://i.ytimg.com/vi/' + src.id + '/hqdefault.jpg' : null);
    var btn = el('button', { type: 'button', 'class': 'poster', 'aria-label': 'Play video: ' + (item.title || 'video') });
    if (thumb) {
      var img = el('img', { src: thumb, alt: '', loading: 'lazy', decoding: 'async' });
      img.addEventListener('error', function () {
        if (src.kind === 'youtube' && img.dataset.fallback !== '1') { img.dataset.fallback = '1'; img.src = 'https://i.ytimg.com/vi/' + src.id + '/hqdefault.jpg'; return; }
        img.remove(); btn.insertBefore(el('span', { 'class': 'poster-fallback', text: item.title || '' }), btn.firstChild);
      });
      btn.appendChild(img);
    } else {
      btn.appendChild(el('span', { 'class': 'poster-fallback', text: item.title || '' }));
    }
    btn.appendChild(el('span', { 'class': 'play', 'aria-hidden': 'true' }));
    if (item.duration) btn.appendChild(el('span', { 'class': 'duration', text: item.duration, 'aria-hidden': 'true' }));
    btn.addEventListener('click', function () {
      var frame = el('iframe', {
        src: embedUrl(src), title: item.title || 'Video',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
        allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin'
      });
      box.replaceChildren(frame);
      frame.focus();
    });
    box.appendChild(btn);
    return box;
  }

  function metaLine(item) {
    var bits = [];
    var d = fmtDate(item.date);
    if (d) bits.push(d);
    if (item.duration) bits.push(item.duration);
    return bits.length ? el('p', { 'class': 'meta-line', text: bits.join('  \u00b7  ') }) : null;
  }

  function watchLink(item) {
    var src = parseSource(item.url);
    if (!src || src.kind === 'file') return null;
    return external(el('a', { 'class': 'watch', href: src.href, text: (src.kind === 'youtube' ? 'Watch on YouTube' : 'Open') + ' \u2197' }));
  }

  function videoCard(item, featured) {
    var card = el('article', { 'class': featured ? 'work-card' : 'work-card video-card' });
    card.appendChild(media(item));
    var meta = el('div', { 'class': 'work-meta' }, [el('h3', { text: (item.title || '').trim() })]);
    var ml = metaLine(item);
    if (ml) meta.appendChild(ml);
    if (item.description) meta.appendChild(el('p', { text: item.description }));
    if (item.credit) meta.appendChild(el('p', { 'class': 'credit', text: item.credit }));
    var w = watchLink(item);
    if (w) meta.appendChild(w);
    card.appendChild(meta);
    return card;
  }

  function placeholderCard(ph, i) {
    var card = el('article', { 'class': 'work-card placeholder' });
    card.appendChild(el('div', { 'class': 'media', 'aria-hidden': 'true' }, [
      el('div', { 'class': 'ph-inner' }, [
        el('span', { 'class': 'ph-mark' }),
        el('span', { 'class': 'ph-label', text: ph.label || 'Coming soon' })
      ])
    ]));
    card.appendChild(el('div', { 'class': 'work-meta' }, [
      el('h3', { text: 'Featured video ' + (i + 1) }),
      ph.text ? el('p', { text: ph.text }) : null
    ]));
    return card;
  }

  function otherCard(item) {
    var card = el('article', { 'class': 'other-card' });
    if (item.url) { card.classList.add('has-media'); card.appendChild(media(item)); }
    if (item.category) card.appendChild(el('p', { 'class': 'cat', text: item.category }));
    card.appendChild(el('h3', { text: item.title || '' }));
    if (item.description) card.appendChild(el('p', { text: item.description }));
    if (item.credit) card.appendChild(el('p', { 'class': 'credit', text: item.credit }));
    if (item.links && item.links.length) {
      var links = el('div', { 'class': 'links' });
      item.links.forEach(function (l) {
        if (!l || !l.url) return;
        links.appendChild(external(el('a', { href: l.url, text: (l.label || 'Open') + ' \u2197' })));
      });
      card.appendChild(links);
    }
    return card;
  }

  function render(data) {
    var grid = document.getElementById('featured-work');
    var featured = (data.featured || []).filter(function (x) { return x && x.title; });
    grid.replaceChildren();
    if (featured.length) {
      if (featured.length === 1) grid.classList.add('single');
      if (featured.length >= 3) grid.classList.add('lead');
      featured.forEach(function (item) { grid.appendChild(videoCard(item, true)); });
    } else {
      var ph = data.placeholder || {};
      var n = Math.max(1, Math.min(6, ph.count || 3));
      for (var i = 0; i < n; i++) grid.appendChild(placeholderCard(ph, i));
    }

    var all = document.getElementById('all-videos');
    if (all) {
      var vids = (data.videos || []).filter(function (x) { return x && x.title; });
      all.replaceChildren();
      vids.forEach(function (item) { all.appendChild(videoCard(item, false)); });
      var sec = document.getElementById('videos');
      if (sec && !vids.length) sec.hidden = true;
    }

    var other = document.getElementById('other-work-list');
    other.replaceChildren();
    (data.other || []).forEach(function (item) { if (item && item.title) other.appendChild(otherCard(item)); });
  }

  document.getElementById('year').textContent = String(new Date().getFullYear());
  document.querySelectorAll('[data-dashboards-link]').forEach(function (a) { a.href = DASHBOARDS_URL; });

  fetch('works.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('works.json ' + r.status); return r.json(); })
    .then(render)
    .catch(function () { render({ featured: [], videos: [], other: [] }); });
})();

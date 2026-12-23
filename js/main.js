/* AFEF Inc. — site behaviour. Everything here is progressive: the page reads fully without it. */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Review aid: add ?review to the URL to outline placeholder content */
  if (/[?&]review\b/.test(location.search)) document.documentElement.classList.add('show-placeholders');

  /* Footer year */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Header: shadow once scrolled */
  var header = document.querySelector('.site-header');
  var onScrollHeader = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  /* Header is transparent over the hero, translucent once the next section arrives */
  var hero = document.querySelector('.hero');
  if (hero && 'IntersectionObserver' in window) {
    header.classList.add('on-hero');
    new IntersectionObserver(function (entries) {
      header.classList.toggle('on-hero', entries[0].isIntersecting);
    }, { rootMargin: '-80px 0px 0px 0px', threshold: 0 }).observe(hero);
  }

  /* Header steps aside while reading down and returns on the way up */
  var lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    var menuOpen = document.querySelector('.nav.is-open');
    if (!reduceMotion && !menuOpen && y > 400 && y > lastY + 4) header.classList.add('is-hidden');
    else if (y < lastY - 4 || y <= 400) header.classList.remove('is-hidden');
    lastY = y;
  }, { passive: true });
  onScrollHeader();

  /* Mobile navigation */
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); toggle.focus(); } });
    nav.querySelectorAll('.nav__list a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
  }

  /* Headlines: wrap each word so it can rise from behind a mask */
  if (!reduceMotion) {
    document.querySelectorAll('[data-split]').forEach(function (el) {
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      var i = 0, out = [];
      // Plain words get a mask; a word with a hand-drawn mark (.hand) is kept whole and rises unmasked
      Array.prototype.forEach.call(el.childNodes, function (node) {
        if (node.nodeType === 3) {
          node.textContent.split(/\s+/).forEach(function (w) {
            if (w) out.push('<span class="split-word" aria-hidden="true"><span style="--w:' + (i++) + '">' + w + '</span></span>');
          });
        } else if (node.nodeName === 'BR') {
          out.push('<br>');
        } else if (node.nodeType === 1) {
          out.push('<span class="split-word split-word--hand" aria-hidden="true"><span style="--w:' + (i++) + '">' + node.outerHTML + '</span></span>');
        }
      });
      el.innerHTML = out.join(' ');
    });
  }

  /* Scroll reveal, staggered with --d per element */
  var revealEls = document.querySelectorAll('[data-reveal], [data-split], [data-unveil]');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    /* While the logo intro plays, hold the page's entrances so they run as the intro lifts */
    var booting = document.documentElement.classList.contains('is-booting');
    /* First-screen items always enter, even when they sit at the very bottom of a phone screen */
    setTimeout(function () { revealEls.forEach(function (el) { if (el.closest('.hero')) el.classList.add('is-in'); else io.observe(el); }); }, booting ? 1650 : 0);
  }

  /* Logo intro: the overlay hides itself with CSS; this only tidies up afterwards */
  if (document.documentElement.classList.contains('is-booting')) {
    setTimeout(function () {
      document.documentElement.classList.remove('is-booting');
      var boot = document.querySelector('.boot'); if (boot) boot.remove();
    }, 2600);
  }

  /* Focus areas: one open at a time; the arch picture follows the selection */
  var tabs = document.querySelectorAll('.focus__tab');
  var imgs = document.querySelectorAll('[data-focus-img]');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-focus');
      // Clicking the open item (the gold ×) closes it; clicking another opens that one
      var closing = tab.getAttribute('aria-expanded') === 'true';
      tabs.forEach(function (t) {
        var on = !closing && t === tab;
        t.setAttribute('aria-expanded', String(on));
        t.parentElement.classList.toggle('is-active', on);
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      imgs.forEach(function (fig) { fig.classList.toggle('is-active', fig.getAttribute('data-focus-img') === key); });
    });
  });

  /* Parallax on full-bleed photographs: the picture drifts slower than the page */
  var paras = document.querySelectorAll('[data-parallax]');
  if (paras.length && !reduceMotion) {
    var pticking = false;
    var pupdate = function () {
      var vh = window.innerHeight;
      paras.forEach(function (img) {
        var frame = img.closest('section');
        var r = frame.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          var progress = (vh - r.top) / (vh + r.height); // 0 -> 1 while in view
          img.style.transform = 'translate3d(0,' + ((0.5 - progress) * 0.22 * r.height).toFixed(1) + 'px,0)';
        }
      });
      pticking = false;
    };
    window.addEventListener('scroll', function () { if (!pticking) { pticking = true; requestAnimationFrame(pupdate); } }, { passive: true });
    window.addEventListener('resize', pupdate);
    pupdate();
  }

  /* Pinned sections only on wide, tall-enough screens with motion allowed */
  var pinQuery = window.matchMedia('(min-width: 881px) and (min-height: 620px)');

  /* Focus areas: the section pins; scrolling plays the four areas in turn; the tabs show all four */
  var areas = document.querySelector('.areas');
  if (areas && !reduceMotion) {
    var tabs = areas.querySelectorAll('.areas__tab');
    var panels = areas.querySelectorAll('[data-area-panel]');
    var current = -1;
    var setActive = function (i) {
      if (i === current) return;
      current = i;
      tabs.forEach(function (t, k) { t.classList.toggle('is-active', k === i); if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      panels.forEach(function (p, k) { p.classList.toggle('is-active', k === i); });
    };
    var range = function () { return areas.offsetHeight - window.innerHeight - parseFloat(getComputedStyle(areas).paddingBottom); };
    var aupdate = function () {
      if (!areas.classList.contains('areas--pinned')) return;
      var p = Math.min(1, Math.max(0, -areas.getBoundingClientRect().top / range()));
      var n = panels.length;
      setActive(Math.min(n - 1, Math.floor(p * n)));
      tabs.forEach(function (t, k) { t.querySelector('.areas__bar span').style.setProperty('--fill', Math.min(1, Math.max(0, p * n - k)).toFixed(3)); });
    };
    var amode = function () {
      areas.classList.toggle('areas--pinned', pinQuery.matches);
      areas.style.paddingBottom = ''; areas.style.height = '';
      if (!pinQuery.matches) panels.forEach(function (p) { p.classList.add('is-active'); });
      else {
        // The block is centred, so the room under the card varies; top it up to the standard section space
        var pin = areas.querySelector('.areas__pin'), stage = areas.querySelector('.areas__stage');
        var below = pin.getBoundingClientRect().bottom - stage.getBoundingClientRect().bottom;
        var probe = document.querySelector('.join') || document.querySelector('.statement');
        var space = probe ? parseFloat(getComputedStyle(probe).paddingTop) : 0;
        var padB = Math.max(0, space - below);
        areas.style.paddingBottom = padB + 'px';
        areas.style.height = (window.innerHeight * (1 + 3 * 0.75) + padB) + 'px';
        current = -1; aupdate();
      }
    };
    var aresize;
    window.addEventListener('resize', function () { clearTimeout(aresize); aresize = setTimeout(amode, 150); });
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () {
        var top = areas.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + range() * ((k + 0.5) / panels.length), behavior: 'smooth' });
      });
    });
    window.addEventListener('scroll', function () { requestAnimationFrame(aupdate); }, { passive: true });
    pinQuery.addEventListener('change', amode);
    amode();
  }

  /* Focus areas: four photo panels; hovering, focusing or pressing one opens it, the others stay in view */
  var fps = document.querySelectorAll('.fp');
  if (fps.length) {
    var openPanel = function (panel) {
      fps.forEach(function (p) {
        var on = p === panel;
        p.classList.toggle('is-open', on);
        p.querySelector('.fp__toggle').setAttribute('aria-expanded', String(on));
      });
    };
    var canHover = window.matchMedia('(hover: hover) and (min-width: 881px)');
    fps.forEach(function (p) {
      p.addEventListener('mouseenter', function () { if (canHover.matches) openPanel(p); });
      p.addEventListener('focusin', function () { openPanel(p); });
      p.querySelector('.fp__toggle').addEventListener('click', function () { openPanel(p); });
      // the whole panel is a target on wide screens
      p.addEventListener('click', function (e) { if (!e.target.closest('a')) openPanel(p); });
    });
  }

  /* Numbers count up once, the first time they come into view */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var run = function (el) {
      var end = parseFloat(el.getAttribute('data-count')), t0 = null, dur = end > 1000 ? 2000 : 1500;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(end * e);
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    };
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { cio.unobserve(en.target); run(en.target); } });
    }, { threshold: 0.6 });
    var cstart = document.documentElement.classList.contains('is-booting') ? 1650 : 0;
    setTimeout(function () { counters.forEach(function (c) { cio.observe(c); }); }, cstart);
  }
})();

/* Where we focus bento: the tile in use picks the large photo */
(function () {
  var bento = document.querySelector('.bento');
  if (!bento) return;
  var items = bento.querySelectorAll('[data-bento]');
  function show(i) {
    items.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-bento') === i); });
  }
  bento.querySelectorAll('.btile').forEach(function (t) {
    var i = t.getAttribute('data-bento');
    t.addEventListener('mouseenter', function () { show(i); });
    t.addEventListener('focusin', function () { show(i); });
    t.addEventListener('click', function () { show(i); });
  });
})();
(function () {
  var tiles = document.querySelectorAll('.btile');
  if (!tiles.length || !('IntersectionObserver' in window)) return;
  var mq = window.matchMedia('(max-width: 880px)');
  var io = new IntersectionObserver(function (es) {
    if (!mq.matches) return;
    es.forEach(function (e) { if (e.isIntersecting) e.target.dispatchEvent(new Event('mouseenter')); });
  }, { rootMargin: '-55% 0px -40% 0px' });
  tiles.forEach(function (t) { io.observe(t); });
})();

/* Where we focus: list of areas; hover, click or arrow keys pick the area shown */
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.fx__tab'));
  if (!tabs.length) return;
  function pick(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (panel) panel.classList.toggle('is-active', on);
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(i); });
    /* hover intent: only switch when the pointer rests on a tab, so sweeping across the row doesn't flicker */
    var hoverTimer;
    t.addEventListener('mouseenter', function () { if (!window.matchMedia('(hover: hover)').matches) return; clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { pick(i); }, 180); });
    t.addEventListener('mouseleave', function () { clearTimeout(hoverTimer); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = tabs.length, to = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') to = (i + 1) % n;
      else if (k === 'ArrowUp' || k === 'ArrowLeft') to = (i - 1 + n) % n;
      else if (k === 'Home') to = 0; else if (k === 'End') to = n - 1;
      if (to !== null) { e.preventDefault(); pick(to, true); }
    });
  });
})();

/* Where our partners work: a pin and its state card light up together */
(function () {
  var pins = document.querySelectorAll('.reach__pin'), states = document.querySelectorAll('.reach__state');
  if (!pins.length) return;
  function pick(key) {
    pins.forEach(function (p) { p.classList.toggle('is-active', p.dataset.state === key); });
    states.forEach(function (s) { s.classList.toggle('is-active', s.dataset.state === key); });
  }
  function bind(el) {
    var key = el.dataset.state;
    el.addEventListener('mouseenter', function () { pick(key); });
    el.addEventListener('focus', function () { pick(key); });
    el.addEventListener('click', function () { pick(key); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(key); } });
  }
  pins.forEach(bind); states.forEach(bind);
  pick(states[0].dataset.state);
})();

/* Work page: photo bands settle from a slight zoom as they come into view */
(function () {
  var bands = document.querySelectorAll('.theme__band, .theme__photo1');
  if (!bands.length || !('IntersectionObserver' in window)) { bands.forEach(function (b) { b.classList.add('is-in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.25 });
  bands.forEach(function (b) { io.observe(b); });
})();

/* Focus areas on phones: a tapped tab slides fully into view */
(function () {
  var list = document.querySelector('.fx__list');
  if (!list) return;
  list.addEventListener('click', function (e) {
    var tab = e.target.closest('.fx__tab');
    if (!tab || list.scrollWidth <= list.clientWidth) return;
    var l = list.getBoundingClientRect(), t = tab.getBoundingClientRect();
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollBy({ left: t.left - l.left - (l.width - t.width) / 2, behavior: calm ? 'auto' : 'smooth' });
  });
})();

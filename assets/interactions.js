// small interactions. each block works alone: delete one and the rest keep working.
(function () {
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function save(store, k, v) { try { store.setItem(k, v); } catch (e) {} }
  function load(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function copy(text) {
    if (navigator.clipboard) return navigator.clipboard.writeText(text);
    return Promise.reject();
  }

  // 1. toggle squash: dark mode switch
  (function () {
    var b = $('#theme');
    function show() { b.setAttribute('aria-checked', root.dataset.theme === 'dark'); }
    b.onclick = function () {
      var dark = root.dataset.theme !== 'dark';
      if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
      save(localStorage, 'theme', dark ? 'dark' : 'light');
      show();
      b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    };
    show();
  })();

  // 4. tab pill glide: follows the pointer, and carries over between pages
  (function () {
    var tabs = $('.tabs'), pill = $('.pill', tabs), now = $('[aria-current]', tabs);
    function to(a) {
      if (!a) { pill.style.opacity = 0; return; }
      pill.style.width = a.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      pill.style.opacity = 1;
    }
    var links = $$('a', tabs), last = links[load(sessionStorage, 'tab')];
    pill.style.transition = 'none'; to(last || now); void pill.offsetWidth; pill.style.transition = ''; to(now);
    if (now) save(sessionStorage, 'tab', links.indexOf(now));
    links.forEach(function (a) {
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') to(a); });
      a.addEventListener('focus', function () { to(a); });
    });
    tabs.addEventListener('pointerleave', function () { to(now); });
    tabs.addEventListener('focusout', function () { to(now); });
    addEventListener('resize', function () { to(now); });
  })();

  // 5. skeleton handoff: photos, and the real date of the last site update
  $$('main img').forEach(function (img) {
    if (img.complete || img.closest('.scene')) return;
    img.classList.add('waiting');
    img.onload = img.onerror = function () { img.classList.remove('waiting'); };
  });
  $$('.updated').forEach(function (p) {
    if (!p.dataset.repo || !window.fetch) return;
    p.hidden = false;
    fetch('https://api.github.com/repos/' + p.dataset.repo + '/commits?per_page=1')
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (c) {
        var d = new Date(c[0].commit.committer.date);
        $('.real', p).textContent = 'site last updated ' + d.toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' });
        p.classList.add('ready');
      }).catch(function () { p.hidden = true; });
  });

  // 7. origin-aware menu: grows out of the button that opened it
  $$('.more').forEach(function (box) {
    var b = $('button', box), menu = $('.menu', box), items = $$('[role=menuitem]', menu);
    function set(open, focus) {
      if (open) {
        var m = menu.getBoundingClientRect(), r = b.getBoundingClientRect();
        var up = r.bottom + menu.offsetHeight + 12 > innerHeight && r.top > menu.offsetHeight + 12;
        menu.style.top = up ? 'auto' : ''; menu.style.bottom = up ? 'calc(100% + 6px)' : '';
        menu.style.transformOrigin = 'calc(100% - ' + r.width / 2 + 'px) ' + (up ? 'calc(100% + 6px)' : '-6px');
      }
      menu.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
      if (focus) (open ? items[0] : b).focus();
    }
    var isOpen = function () { return menu.classList.contains('open'); };
    b.addEventListener('click', function (e) { set(!isOpen(), e.detail === 0); });
    document.addEventListener('pointerdown', function (e) { if (isOpen() && !box.contains(e.target)) set(false); });
    box.addEventListener('focusout', function (e) { if (isOpen() && e.relatedTarget && !box.contains(e.relatedTarget)) set(false); });
    box.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      var i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') set(false, true);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
    });
    var c = $('[data-share=copy]', menu);
    c.addEventListener('click', function () {
      copy(location.origin + location.pathname).then(function () { c.textContent = 'copied'; }, function () { c.textContent = 'copy failed'; });
      setTimeout(function () { set(false); setTimeout(function () { c.textContent = 'copy link'; }, 200); }, 800);
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
  });

  // 8. search expand: filters the projects list
  $$('.search').forEach(function (box) {
    var b = $('button', box), inp = $('input', box), rows = $$('.projects li'), none = $('.none');
    function filter() {
      var q = inp.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (li) { var ok = li.textContent.toLowerCase().indexOf(q) > -1; li.hidden = !ok; n += ok; });
      none.hidden = n > 0;
    }
    function set(open) {
      box.classList.toggle('open', open); b.setAttribute('aria-expanded', open); inp.tabIndex = open ? 0 : -1;
      if (open) inp.focus(); else { inp.value = ''; filter(); }
    }
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { set(!box.classList.contains('open')); });
    inp.addEventListener('input', filter);
    inp.addEventListener('blur', function () { if (!inp.value) set(false); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); b.focus(); } });
  });

  // 9. velocity tilt: the label leans with drag speed, and the dots light up game by game
  $$('.games').forEach(function (box) {
    var inp = $('input', box), out = $('output', box), track = $('.track', box), lit = $('.lit');
    var tilt = 0, vel = 0, push = 0, lastV = 0, lastT = 0, run = 0;
    function dots(n) {
      var cols = 32, rows = 12;
      var r = Math.floor(n / cols) / rows * 100, r2 = r + 100 / rows, x = n % cols / cols * 100;
      lit.style.clipPath = 'polygon(0 0,100% 0,100% ' + r + '%,' + x + '% ' + r + '%,' + x + '% ' + r2 + '%,0 ' + r2 + '%)';
    }
    function draw() {
      var n = +inp.value;
      track.style.setProperty('--v', n / 384);
      out.textContent = n === 384 ? '384, then the nba' : n;
      inp.setAttribute('aria-valuetext', n + ' games');
      dots(n);
    }
    function spring() {
      push *= .8; vel = (vel + (push - tilt) * .18) * .78; tilt += vel;
      track.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
      if (Math.abs(tilt) + Math.abs(vel) + Math.abs(push) > .05) requestAnimationFrame(spring); else { run = 0; track.style.setProperty('--tilt', '0deg'); }
    }
    inp.addEventListener('input', function () {
      var t = performance.now(), dt = Math.max(t - lastT, 8);
      if (!calm && dt < 200) push = Math.max(-28, Math.min(28, -(inp.value - lastV) / dt * 45));
      lastV = +inp.value; lastT = t; draw();
      if (!run && !calm) { run = 1; requestAnimationFrame(spring); }
    });
    draw();
  });

  // 10. liquid heart: remembered in this browser only
  $$('.heart').forEach(function (b) {
    var k = 'like:' + b.dataset.id, label = $('span', b);
    function show(on) { b.setAttribute('aria-pressed', on); label.textContent = on ? 'liked' : 'like'; }
    show(load(localStorage, k) === '1');
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      show(on); save(localStorage, k, on ? '1' : '0');
      b.classList.toggle('beat', on);
    });
  });

  // 11. mouse tracer: a blue line drawn in the background, behind the text
  if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) (function () {
    var life = 1100, pts = [], run = 0, color, c = document.createElement('canvas'), g = c.getContext('2d');
    c.className = 'tracer'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    function size() {
      var d = devicePixelRatio || 1;
      c.width = innerWidth * d; c.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0);
    }
    function draw(now) {
      while (pts.length && now - pts[0].t > life) pts.shift();
      g.clearRect(0, 0, innerWidth, innerHeight);
      g.strokeStyle = color;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], p = pts[i - 2] || a, k = Math.max(0, 1 - (now - b.t) / life);
        g.globalAlpha = k * .85; g.lineWidth = 1 + k * 5;
        g.beginPath(); g.moveTo((p.x + a.x) / 2, (p.y + a.y) / 2);
        g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); g.stroke();
      }
      if (pts.length) requestAnimationFrame(draw); else run = 0;
    }
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) {
        pts.push({ x: q.clientX, y: q.clientY, t: performance.now() });
      });
      if (!run) { run = 1; color = getComputedStyle(root).getPropertyValue('--trace').trim(); requestAnimationFrame(draw); }
    });
    addEventListener('resize', size);
    size();
  })();

  // 12. click pop: a ring and a burst of dots wherever you click or tap
  (function () {
    var down = null, key = 'pop';
    function pop(x, y) {
      if (!root.animate) return;
      var box = document.createElement('div');
      box.className = 'pop'; box.setAttribute('aria-hidden', 'true');
      box.style.left = x + 'px'; box.style.top = y + 'px';
      var ring = document.createElement('i'); ring.className = 'ring'; box.appendChild(ring);
      document.body.appendChild(box);
      var end = ring.animate(calm
        ? [{ opacity: .9 }, { opacity: 0 }]
        : [{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(.85)', opacity: 1, offset: .5 }, { transform: 'scale(1)', opacity: 0 }],
        { duration: 700, easing: 'ease-out', fill: 'forwards' });
      if (!calm) for (var i = 0; i < 12; i++) {
        var a = i / 12 * Math.PI * 2, far = i % 2 ? 58 : 38, dot = document.createElement('b');
        box.appendChild(dot);
        dot.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { opacity: 1, offset: .7 },
          { transform: 'translate(' + Math.cos(a) * far + 'px,' + Math.sin(a) * far + 'px) scale(.5)', opacity: 0 }
        ], { duration: 700, easing: 'ease-out', fill: 'forwards' });
      }
      end.onfinish = function () { box.remove(); };
    }
    addEventListener('pointerdown', function (e) { down = e.button ? null : { x: e.clientX, y: e.clientY }; }, true);
    addEventListener('pointercancel', function () { down = null; }, true);
    addEventListener('pointerup', function (e) {
      if (!down || Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 12) { down = null; return; }
      down = null; pop(e.clientX, e.clientY);
      // a link to another page here would cut the pop short, so it finishes on the next page
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && a.origin === location.origin && !a.target && !(e.metaKey || e.ctrlKey || e.shiftKey)) save(sessionStorage, key, [e.clientX, e.clientY, Date.now()].join());
    }, true);
    var last = (load(sessionStorage, key) || '').split(',');
    save(sessionStorage, key, '');
    if (last.length === 3 && Date.now() - last[2] < 3000) pop(+last[0], +last[1]);
  })();
})();

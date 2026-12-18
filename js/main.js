/* Florania × Katerina Knight — page orchestration */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const Sound = Loom.Sound;
  document.body.classList.add('is-loading');

  /* ---------------- data ---------------- */
  const LOOKS = [
    { key: 'indigo', title: 'Indigo shawl', sub: 'Shawl & laddered skirt', desc: 'A tie-dyed indigo silk shawl with embroidered dandelions, over a laddered fringe skirt edged in copper lace. Studded black mules.', kk: 'Embroidery proposal: dried cornflower heads stitched where the printed dandelions end, so the flowers keep growing off the print.' },
    { key: 'stripe', title: 'Laddered stripe', sub: 'Jacket, bandeau & trouser', desc: 'A cropped jacket, bandeau and wide trouser in a distressed vertical-stripe knit, cinched with a slim leather belt.', kk: 'Embroidery proposal: seed pods knotted into the ladders of the knit, gathering in weight towards the hem.' },
    { key: 'leather', title: 'Leather & smoke', sub: 'Zip jacket & handkerchief skirt', desc: 'A fitted black leather zip jacket over a handkerchief-hem skirt in smoke dye.', kk: 'Embroidery proposal: burgundy petals sewn into every hem point, so the skirt drips colour when it moves.' },
    { key: 'denim', title: 'Halter & torn denim', sub: 'Halter, frayed denim, headpiece', desc: 'A cream knotted halter, cropped denim frayed to threads, and a sculpted headpiece of crushed fabric.', kk: 'Embroidery proposal: lavender and dried grasses threaded through the frayed edge of the denim.' },
    { key: 'croco', title: 'Sand croco', sub: 'Jacket & peplum skirt', desc: 'An embossed sand-croco jacket over a peplum mini skirt with a cut, uneven hem. Black loafers.', kk: 'Embroidery proposal: ochre petals laid along the scale ridges, like lichen on stone.' },
    { key: 'shawl', title: 'Cream wrap', sub: 'Shredded wrap & skirt', desc: 'A shredded cream knit wrap over a long, distressed skirt. Silver ballet flats.', kk: 'Embroidery proposal: blush petals caught in the open weave, visible only up close.' },
    { key: 'fringe', title: 'Fringe', sub: 'Leather halter & fringed shorts', desc: 'A cream leather halter with an asymmetric hem, over shorts made entirely of loose cream fringe.', kk: 'Embroidery proposal: a single seed stitched to the tip of every fringe strand, so it moves like a hanging installation.' }
  ];
  const HOTSPOTS = [
    { x: 31, y: 21, t: 'Reversible leather jacket', d: 'A line of seeds stitched along the panel seams, raised off the leather.' },
    { x: 73, y: 25, t: 'Chain & bead trim', d: 'Kept as the structure. Dried botanicals hang between the beads.' },
    { x: 36, y: 49, t: 'Pleated silk skirt', d: 'Cornflowers and cream petals caught inside the pleats, so they only show when the skirt moves.' },
    { x: 72, y: 59, t: 'Asymmetric ruffle hem', d: 'Petals stitched to the hem and running past it, like the strands of the installation.' },
    { x: 29, y: 77, t: 'Leather buckle sandal', d: 'Left clean. This is the ground line.' }
  ];
  const TRAY = [
    ['petal', 'rust'], ['petal', 'rose'], ['petal', 'blush'], ['petal', 'ochre'], ['petal', 'cream'], ['petal', 'burgundy'], ['petal', 'cornflower'], 0,
    ['cornflower', 'cornflower'], ['cornflower', 'violet'], ['cornflower', 'rose'], 0,
    ['leaf', 'moss'], ['leaf', 'sage'], ['lavender', 'violet'], ['bud', 'ochre'], ['bud', 'rose'], ['seed', 'umber'], ['seed', 'ochre'], 0,
    ['swatch', 'indigo'], ['swatch', 'croco'], ['swatch', 'stripe'], ['swatch', 'dye'], ['swatch', 'fringe']
  ];

  /* ---------------- preload ---------------- */
  const imgs = {
    'fab:indigo': 'assets/fab-indigo.webp', 'fab:croco': 'assets/fab-croco.webp', 'fab:stripe': 'assets/fab-stripe.webp',
    'fab:dye': 'assets/fab-dye.webp', 'fab:fringe': 'assets/fab-fringe.webp', 'fab:illus': 'assets/fl-illustration.webp'
  };
  LOOKS.forEach((l) => (imgs['look:' + l.key] = 'assets/look-' + l.key + '.webp'));
  const pctEl = $('#loadPct');
  let shown = 0, target = 0;
  const total = Object.keys(imgs).length;
  const tickPct = () => { shown += (target - shown) * 0.15; pctEl.textContent = Math.round(shown); if (shown < 99.5) requestAnimationFrame(tickPct); };
  tickPct();
  const t0 = performance.now();
  Object.values(imgs).forEach((src) => { const i = new Image(); i.onload = i.onerror = () => { target = Math.min(100, target + 100 / total); }; i.src = src; });
  Loom.registerImages(imgs, () => {
    target = 100;
    const wait = Math.max(0, 1500 - (performance.now() - t0));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(start, wait));
  });

  function start() {
    const ld = $('#loader'); ld.classList.add('is-done'); setTimeout(() => ld.remove(), 1600);
    document.body.classList.remove('is-loading');
    setTimeout(() => document.body.classList.add('is-ready'), 200);
    initHero(); initAtelier(); initWardrobe(); initAnatomy();
  }

  /* ---------------- sound toggle ---------------- */
  const soundBtn = $('#soundBtn');
  soundBtn.addEventListener('click', () => {
    const on = soundBtn.getAttribute('aria-pressed') !== 'true';
    soundBtn.setAttribute('aria-pressed', on); $('.lbl', soundBtn).textContent = on ? 'Sound on' : 'Sound off';
    Sound.enable(on); if (on) Sound.pluck(300, 0.6);
  });

  /* ---------------- hero ---------------- */
  let hero;
  function initHero() {
    hero = new Loom($('#heroCanvas'), { mode: 'ambient', bg: 'none', rail: false, railTop: -6, railInset: -0.01, bottom: 30, wind: 0.55, segPx: 15 });
    const W = hero.W;
    hero.preset('meadow', { spacing: W < 700 ? 26 : 34, hem: 'wave', density: 0.2, threadColors: ['linen', 'linen', 'ochre', 'rust'] });
  }

  /* ---------------- atelier ---------------- */
  let loom;
  function initAtelier() {
    const stage = $('#stage'), section = $('#atelier');
    let hem = 'wave', preset = 'meadow';
    loom = new Loom($('#atelierCanvas'), {
      mode: 'edit', bg: 'night', railTop: 64, railInset: 0.1, bottom: 130, wind: 0.45, segPx: 13,
      onChange: updateStats, onTool: (t) => { stage.dataset.tool = t; $$('.tool[data-tool]').forEach((b) => b.classList.toggle('is-on', b.dataset.tool === t)); }
    });
    const dens = $('#density'), densOut = $('#densOut');
    const count = () => +dens.value;
    densOut.textContent = dens.value;
    loom.preset(preset, { count: count(), hem, threadColors: ['linen', 'linen', 'silk'] });
    loom.undoStack.length = 0;
    loom.setTool('hand');

    // tools
    $$('.tool[data-tool]').forEach((b) => b.addEventListener('click', () => loom.setTool(b.dataset.tool)));
    $('#undoBtn').addEventListener('click', () => loom.undo());
    $('#redoBtn').addEventListener('click', () => loom.redo());

    // presets / hem / density
    chipGroup('#presetChips', 'preset', (v) => { preset = v; loom.preset(v, { count: count(), hem, threadColors: v === 'ember' ? ['rust', 'linen'] : v === 'cornflower' ? ['silk', 'cornflower', 'linen'] : ['linen', 'linen', 'silk'] }); toast(labelFor(v)); });
    chipGroup('#hemChips', 'hem', (v) => { hem = v; loom.setHem(v); });
    dens.addEventListener('input', () => (densOut.textContent = dens.value));
    dens.addEventListener('change', () => loom.preset(preset, { count: count(), hem }));
    chipGroup('#fabricChips', 'fabric', (v) => { loom.setFabric(v || null); if (v) toast('Printed fabric hung behind the threads'); });
    chipGroup('#roomSeg', 'room', (v) => { loom.setBg(v); section.dataset.theme = v; });
    $('#wind').addEventListener('input', (e) => loom.setWind(e.target.value / 100));

    // dyes
    const dyes = $('#dyeChips');
    Object.entries(Loom.THREADS).forEach(([k, col], i) => {
      const b = document.createElement('button'); b.style.background = col; b.title = k; b.dataset.dye = k;
      if (k === 'linen') b.classList.add('is-on');
      b.addEventListener('click', () => { loom.threadColor = k; $$('button', dyes).forEach((x) => x.classList.toggle('is-on', x === b)); if (loom.tool !== 'thread') loom.setTool('dye'); });
      dyes.appendChild(b);
    });

    // tray
    const tray = $('#trayItems');
    TRAY.forEach((it) => {
      if (!it) { const s = document.createElement('span'); s.className = 'titem__sep'; tray.appendChild(s); return; }
      const [kind, color] = it;
      const b = document.createElement('button'); b.className = 'titem'; b.title = (kind === 'swatch' ? color + ' fabric scrap' : color + ' ' + kind);
      b.setAttribute('aria-label', b.title);
      const c = document.createElement('canvas'); const d = Math.min(devicePixelRatio || 1, 2);
      c.width = 40 * d; c.height = 46 * d; const x = c.getContext('2d'); x.scale(d, d);
      const s = Loom.sprite(kind, color, 1);
      const sc = Math.min(1.4, 34 / Math.max(s.bw, s.bh));
      x.translate(20, 23); x.scale(sc, sc); x.drawImage(s.c, -s.bw / 2, -s.bh / 2, s.w, s.h);
      b.appendChild(c);
      if (kind === 'petal' && color === 'rust') b.classList.add('is-on');
      let down = null;
      b.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; b.setPointerCapture(e.pointerId); });
      b.addEventListener('pointermove', (e) => {
        if (!down) return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
          b.releasePointerCapture(e.pointerId); down = null;
          select(); loom.beginHold({ kind, color }, e.clientX, e.clientY);
        }
      });
      b.addEventListener('pointerup', () => { if (down) { select(); loom.setTool('stitch'); toast('Stitch: click or paint along a thread'); } down = null; });
      function select() { loom.setBrush(kind, color); $$('.titem', tray).forEach((t) => t.classList.toggle('is-on', t === b)); }
      tray.appendChild(b);
    });

    // save / restore / export
    const KEY = 'fkk-terra-composition';
    const loadBtn = $('#loadBtn');
    try { if (localStorage.getItem(KEY)) loadBtn.disabled = false; } catch (e) {}
    $('#saveBtn').addEventListener('click', () => {
      try { localStorage.setItem(KEY, JSON.stringify(loom.serialize())); loadBtn.disabled = false; toast('Composition saved in this browser'); } catch (e) { toast('Could not save here'); }
    });
    loadBtn.addEventListener('click', () => {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { loom.snapshot(); loom.load(s); syncFabric(s.fabric); updateStats(); toast('Composition restored'); } } catch (e) {}
    });
    function syncFabric(f) { $$('#fabricChips button').forEach((b) => b.classList.toggle('is-on', (b.dataset.fabric || null) === (f || null))); }
    $('#exportBtn').addEventListener('click', () => {
      const url = loom.exportPNG();
      if (!url) { toast('Export needs the site served over http(s)'); return; }
      const a = document.createElement('a'); a.href = url; a.download = 'florania-katerina-knight-terra.png'; document.body.appendChild(a); a.click(); a.remove();
      toast('Image saved');
    });

    // panel toggle
    $('#panelToggle').addEventListener('click', (e) => {
      const p = $('#panel'), closed = p.classList.toggle('is-closed');
      e.currentTarget.setAttribute('aria-expanded', !closed); $('span', e.currentTarget).textContent = closed ? '+' : '−';
    });
    const fitRail = () => {
      const mobile = window.innerWidth < 900, closed = $('#panel').classList.contains('is-closed');
      loom.setRail(mobile ? 24 : 120, mobile ? 24 : (closed ? 70 : 350));
    };
    $('#panelToggle').addEventListener('click', fitRail);
    window.addEventListener('resize', fitRail);
    if (window.innerWidth < 900) $('#panelToggle').click(); else fitRail();

    // coach
    const coach = $('#coach');
    let seen = false; try { seen = localStorage.getItem('fkk-coach') === '1'; } catch (e) {}
    if (seen) coach.classList.add('hide');
    $('#coachGo').addEventListener('click', () => { coach.classList.add('hide'); try { localStorage.setItem('fkk-coach', '1'); } catch (e) {} });

    // keyboard
    let inView = false;
    new IntersectionObserver((es) => (inView = es[0].isIntersecting), { threshold: 0.4 }).observe(stage);
    window.addEventListener('keydown', (e) => {
      if (!inView || e.target.matches('input, textarea')) return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); e.shiftKey ? loom.redo() : loom.undo(); return; }
      const map = { h: 'hand', s: 'stitch', t: 'thread', d: 'dye', x: 'cut', u: 'unpick' };
      if (map[k] && !e.metaKey && !e.ctrlKey) loom.setTool(map[k]);
    });

    function updateStats() {
      const s = loom.stats();
      $('#statThreads').textContent = s.threads; $('#statOrns').textContent = s.ornaments;
      $('#undoBtn').disabled = !loom.undoStack.length; $('#redoBtn').disabled = !loom.redoStack.length;
    }
    updateStats();

    // tool label near cursor
    const labels = { hand: 'Pull', stitch: 'Stitch', thread: 'Hang thread', dye: 'Dye', cut: 'Cut', unpick: 'Unpick' };
    stage.addEventListener('pointermove', (e) => { cursorLabel(e.target.tagName === 'CANVAS' ? labels[loom.tool] : ''); });
    stage.addEventListener('pointerleave', () => cursorLabel(''));
  }
  function labelFor(v) { return { meadow: 'Meadow: a mixed field of petals', terra: 'Terra scraps: fabric offcuts and petals', cornflower: 'Cornflower rain', banded: 'Banded, after Katerina\u2019s petal stripes', ember: 'Ember: rust, burgundy and seed', bare: 'Bare threads, ready to stitch' }[v]; }
  function chipGroup(sel, attr, fn) {
    const g = $(sel);
    $$('button', g).forEach((b) => b.addEventListener('click', () => { $$('button', g).forEach((x) => x.classList.toggle('is-on', x === b)); fn(b.dataset[attr]); }));
  }
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

  /* ---------------- wardrobe ---------------- */
  let ward;
  function initWardrobe() {
    const canvas = $('#wardrobeCanvas');
    ward = new Loom(canvas, { mode: 'wardrobe', bg: 'none', railTop: 70, railInset: 0.05, bottom: 20, wind: 0.35, segPx: 16, iterations: 10, damping: 0.99, onSelect: (i) => openLB(i) });
    const build = () => {
      const W = ward.W, n = LOOKS.length;
      const imgW = clamp(W / (n + 1.4), 120, 250);
      const lens = [0.36, 0.2, 0.42, 0.26, 0.46, 0.22, 0.34];
      const threads = LOOKS.map((l, i) => {
        const len = lens[i % lens.length];
        const nn = Math.max(4, Math.round((len * ward.avail) / 16) + 1);
        const orns = [];
        for (let k = 2; k < nn - 1; k++) if (Math.random() < 0.35) orns.push(Loom.mkOrn(k, 'petal', ['rust', 'rose', 'ochre', 'cornflower'][(Math.random() * 4) | 0]));
        return { ax: (i + 0.5) / n, n: nn, len: ((nn - 1) * 16) / ward.avail, color: 'linen', width: 1, img: 'look:' + l.key, imgW, meta: i, orns };
      });
      ward.load({ threads }, true);
    };
    build();
    let lastW = ward.W;
    new ResizeObserver(() => { if (Math.abs(ward.W - lastW) > 60) { lastW = ward.W; build(); } }).observe(canvas);
  }

  /* ---------------- lightbox ---------------- */
  const lb = $('#lightbox'); let lbI = 0;
  function openLB(i) {
    lbI = (i + LOOKS.length) % LOOKS.length; const l = LOOKS[lbI];
    $('#lbImg').src = 'assets/look-' + l.key + '.webp'; $('#lbImg').alt = 'TERRA look: ' + l.title;
    $('#lbNum').textContent = 'Look ' + String(lbI + 1).padStart(2, '0') + ' / 0' + LOOKS.length + ' · ' + l.sub;
    $('#lbTitle').textContent = l.title; $('#lbDesc').textContent = l.desc; $('#lbKK').textContent = l.kk;
    if (lb.hidden) { lb.hidden = false; requestAnimationFrame(() => lb.classList.add('open')); $('#lbClose').focus(); }
    else { lb.classList.remove('open'); requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add('open'))); }
  }
  function closeLB() { lb.classList.remove('open'); setTimeout(() => (lb.hidden = true), 450); }
  $('#lbClose').addEventListener('click', closeLB);
  $('#lbPrev').addEventListener('click', () => openLB(lbI - 1));
  $('#lbNext').addEventListener('click', () => openLB(lbI + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLB(); });
  window.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowRight') openLB(lbI + 1); if (e.key === 'ArrowLeft') openLB(lbI - 1);
  });

  /* ---------------- anatomy ---------------- */
  function initAnatomy() {
    const hs = $('#hotspots'), list = $('#anatomyList');
    HOTSPOTS.forEach((h, i) => {
      const b = document.createElement('button'); b.className = 'hot'; b.style.left = h.x + '%'; b.style.top = h.y + '%'; b.textContent = i + 1;
      b.setAttribute('aria-label', h.t);
      const li = document.createElement('li'); li.innerHTML = `<span>0${i + 1}</span><span><b>${h.t}</b><span class="t">${h.d}</span></span>`;
      const on = (v) => { b.classList.toggle('on', v); li.classList.toggle('on', v); };
      [b, li].forEach((el) => { el.addEventListener('mouseenter', () => on(true)); el.addEventListener('mouseleave', () => on(false)); });
      b.addEventListener('focus', () => on(true)); b.addEventListener('blur', () => on(false));
      hs.appendChild(b); list.appendChild(li);
    });
  }

  /* ---------------- reveals ---------------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));

  // split statement words
  $$('.reveal-words').forEach((el) => {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w));
            else { const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------------- scroll-linked ---------------- */
  const terra = $('#terra'), track = $('#terraTrack'), bar = $('#terraBar');
  const xPath = $('#xThread'), hands = $('#hands');
  const words = $$('.reveal-words .wd');
  const navLinks = $$('.nav__links a');
  const sections = navLinks.map((a) => $(a.getAttribute('href')));
  let ticking = false;
  function onScroll() {
    ticking = false;
    const vh = window.innerHeight, y = window.scrollY;
    // terra horizontal
    const r = terra.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - vh), 0, 1);
    const max = track.scrollWidth - window.innerWidth;
    track.style.transform = `translate3d(${-p * max}px,0,0)`;
    bar.style.width = p * 100 + '%';
    // hands thread draw
    const hr = hands.getBoundingClientRect();
    const hp = clamp((vh - hr.top) / (hr.height + vh * 0.2), 0, 1);
    xPath.style.setProperty('--dash', 700 - hp * 700);
    // statement words
    if (words.length) {
      const sr = words[0].parentElement.closest('.statement').getBoundingClientRect();
      const wp = clamp((vh * 0.85 - sr.top) / (sr.height + vh * 0.25), 0, 1);
      const n = Math.round(wp * words.length * 1.15);
      words.forEach((w, i) => w.classList.toggle('in', i < n));
    }
    // active nav
    sections.forEach((s, i) => { if (!s) return; const b = s.getBoundingClientRect(); navLinks[i].classList.toggle('is-active', b.top < vh * 0.4 && b.bottom > vh * 0.4); });
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- cursor ---------------- */
  const cur = $('#cursor'), curLbl = $('#cursorLabel');
  let cx = -100, cy = -100, tx = -100, ty = -100;
  window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  (function follow() { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(follow); })();
  document.addEventListener('pointerover', (e) => { cur.classList.toggle('is-big', !!e.target.closest('a, button:not(.titem), .look')); });
  function cursorLabel(t) { curLbl.textContent = t || ''; cur.classList.toggle('has-label', !!t); }
})();

/* ==========================================================================
   LOOM — verlet thread engine for Florania × Katerina Knight
   Hanging threads, stitched botanicals, printed fabric, scissors & sound.
   ========================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- palette ---------------- */
  const BOTANIC = {
    rust: '#9a3b1f', rose: '#c98474', blush: '#e4bba9', ochre: '#c4923a',
    cream: '#efe4cc', burgundy: '#6a1e2a', cornflower: '#4f64a8', violet: '#7d5c9c',
    moss: '#6b6f3f', umber: '#5a3a22', sage: '#8f9a76'
  };
  const THREADS = {
    linen: '#cdbfa4', silk: '#f1e8d6', ochre: '#b88a3c', rust: '#8f3a20',
    ink: '#2a2420', cornflower: '#5468a8', rose: '#c98474'
  };
  const KINDS = {
    petal: ['rust', 'rose', 'blush', 'ochre', 'cream', 'burgundy', 'cornflower'],
    cornflower: ['cornflower', 'violet', 'rose'],
    leaf: ['moss', 'sage', 'ochre'],
    seed: ['umber', 'ochre'],
    bud: ['ochre', 'rose', 'cream'],
    lavender: ['violet'],
    swatch: ['indigo', 'croco', 'stripe', 'fringe', 'dye']
  };
  const FABRICS = {}; // key -> Image (filled by Loom.registerImages)

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return `rgb(${r},${g},${b})`;
  }

  /* ---------------- sprite factory ---------------- */
  const spriteCache = new Map();
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);

  function makeCanvas(w, h) {
    const d = DPR(), c = document.createElement('canvas');
    c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
    const x = c.getContext('2d'); x.scale(d, d);
    return [c, x];
  }

  function seeded(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

  function drawPetal(x, col, v, r) {
    const w = 9 + r() * 6, h = 19 + r() * 9;
    x.translate(w / 2 + 3, 2);
    x.beginPath();
    x.moveTo(0, 0);
    const a = 0.5 + r() * 0.25, bias = (r() - 0.5) * 3;
    x.bezierCurveTo(w * 0.62, h * 0.22, w * 0.6 + bias, h * 0.8, w * 0.08, h);
    if (v % 3 === 1) { x.lineTo(0, h * 0.9); x.lineTo(-w * 0.08, h); } // notched tip
    x.bezierCurveTo(-w * 0.6 + bias, h * 0.8, -w * a, h * 0.22, 0, 0);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, shade(col, -0.35)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, 0.18));
    x.globalAlpha = 0.93; x.fillStyle = g; x.fill();
    x.globalAlpha = 0.35; x.strokeStyle = shade(col, -0.45); x.lineWidth = 0.6; x.stroke();
    x.globalAlpha = 0.28; x.strokeStyle = shade(col, 0.5); x.lineWidth = 0.7;
    x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(bias * 0.3, h * 0.5, 0, h * 0.85); x.stroke();
    return { w: w + 6, h: h + 4, ax: w / 2 + 3, ay: 2 };
  }
  function drawCornflower(x, col, v, r) {
    const R = 8 + r() * 3, S = R * 2 + 6;
    x.translate(S / 2, S / 2);
    const rays = 11 + ((r() * 4) | 0);
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU + r() * 0.2, len = R * (0.75 + r() * 0.3);
      x.save(); x.rotate(a);
      x.beginPath(); x.moveTo(-1.2, 0); x.lineTo(-2.4, len * 0.8);
      x.lineTo(-1.4, len); x.lineTo(0, len * 0.86); x.lineTo(1.4, len); x.lineTo(2.4, len * 0.8); x.lineTo(1.2, 0);
      const g = x.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, shade(col, -0.5)); g.addColorStop(1, shade(col, 0.15));
      x.fillStyle = g; x.globalAlpha = 0.95; x.fill(); x.restore();
    }
    x.globalAlpha = 1; x.fillStyle = shade(col, -0.6);
    x.beginPath(); x.arc(0, 0, R * 0.28, 0, TAU); x.fill();
    return { w: S, h: S, ax: S / 2, ay: S / 2 };
  }
  function drawLeaf(x, col, v, r) {
    const w = 7 + r() * 4, h = 22 + r() * 8, bend = (r() - 0.5) * 6;
    x.translate(w + 2, 2);
    x.beginPath(); x.moveTo(0, 0);
    x.quadraticCurveTo(w + bend, h * 0.45, bend * 0.6, h);
    x.quadraticCurveTo(-w + bend, h * 0.45, 0, 0);
    const g = x.createLinearGradient(-w, 0, w, h);
    g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.35));
    x.fillStyle = g; x.globalAlpha = 0.92; x.fill();
    x.globalAlpha = 0.45; x.strokeStyle = shade(col, 0.45); x.lineWidth = 0.6;
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(bend * 0.5, h * 0.5, bend * 0.6, h * 0.95); x.stroke();
    return { w: w * 2 + 4, h: h + 4, ax: w + 2, ay: 2 };
  }
  function drawSeed(x, col, v, r) {
    const rx = 2.4 + r() * 1.2, ry = 4.2 + r() * 1.8;
    x.translate(rx + 2, 2);
    const g = x.createRadialGradient(-rx * 0.4, ry * 0.6, 0.5, 0, ry, ry * 1.2);
    g.addColorStop(0, shade(col, 0.35)); g.addColorStop(1, shade(col, -0.4));
    x.fillStyle = g; x.beginPath(); x.ellipse(0, ry, rx, ry, 0, 0, TAU); x.fill();
    return { w: rx * 2 + 4, h: ry * 2 + 4, ax: rx + 2, ay: 2 };
  }
  function drawBud(x, col, v, r) {
    const S = 18; x.translate(S / 2, 2);
    const n = 3 + ((r() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const bx = (r() - 0.5) * 7, by = 3 + r() * 9, br = 2.2 + r() * 1.8;
      const g = x.createRadialGradient(bx - 1, by - 1, 0.3, bx, by, br);
      g.addColorStop(0, shade(col, 0.4)); g.addColorStop(1, shade(col, -0.3));
      x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill();
    }
    return { w: S, h: S, ax: S / 2, ay: 2 };
  }
  function drawLavender(x, col, v, r) {
    const h = 24 + r() * 8; x.translate(7, 2);
    x.strokeStyle = BOTANIC.sage; x.lineWidth = 0.8; x.globalAlpha = 0.9;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(0, h); x.stroke();
    for (let i = 0; i < 9; i++) {
      const y = h * 0.35 + i * (h * 0.07), s = i % 2 ? 1 : -1;
      x.fillStyle = shade(col, (r() - 0.5) * 0.4);
      x.beginPath(); x.ellipse(s * 1.8, y, 1.6, 2.6, s * 0.5, 0, TAU); x.fill();
    }
    return { w: 14, h: h + 4, ax: 7, ay: 2 };
  }
  function drawSwatch(x, key, v, r) {
    const img = FABRICS[key];
    const w = 22 + r() * 8, h = 28 + r() * 10;
    x.translate(2, 2);
    x.beginPath();
    x.moveTo(0, 0);
    for (let i = 1; i <= 6; i++) x.lineTo((w * i) / 6, (r() - 0.5) * 2);
    for (let i = 1; i <= 7; i++) x.lineTo(w + (r() - 0.5) * 2.5, (h * i) / 7);
    for (let i = 5; i >= 0; i--) x.lineTo((w * i) / 6, h + (r() - 0.2) * 5);
    x.closePath(); x.save(); x.clip();
    if (img && img.complete && img.naturalWidth) {
      const sw = Math.min(img.naturalWidth, 60), sh = Math.min(img.naturalHeight, 80);
      const sx = r() * (img.naturalWidth - sw), sy = r() * (img.naturalHeight - sh);
      x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    } else { x.fillStyle = '#8b7d6b'; x.fillRect(0, 0, w, h); }
    x.restore();
    // frayed threads at hem
    x.strokeStyle = 'rgba(240,230,210,.55)'; x.lineWidth = 0.5;
    for (let i = 0; i < 7; i++) {
      const fx = r() * w; x.beginPath(); x.moveTo(fx, h - 2); x.lineTo(fx + (r() - 0.5) * 3, h + 2 + r() * 5); x.stroke();
    }
    // stitch at top
    x.fillStyle = 'rgba(30,20,15,.6)'; x.beginPath(); x.arc(w / 2, 2.5, 1.1, 0, TAU); x.fill();
    return { w: w + 4, h: h + 10, ax: w / 2 + 2, ay: 4 };
  }
  const DRAW = { petal: drawPetal, cornflower: drawCornflower, leaf: drawLeaf, seed: drawSeed, bud: drawBud, lavender: drawLavender, swatch: drawSwatch };

  function sprite(kind, color, variant) {
    const key = kind + '|' + color + '|' + variant;
    let s = spriteCache.get(key);
    if (s) return s;
    const r = seeded(variant * 31 + kind.length * 7 + color.length);
    // measure-by-drawing: draw into a generous canvas, use returned box
    const SW = 56, SH = 64;
    const [c, x] = makeCanvas(SW, SH);
    x.save();
    const col = kind === 'swatch' ? color : (BOTANIC[color] || color);
    const box = DRAW[kind](x, col, variant, r);
    x.restore();
    // shadow silhouette
    const [sc, sx] = makeCanvas(SW, SH);
    sx.globalAlpha = 0.22;
    const offs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1.5, 1.5], [-1.5, 1.5]];
    for (const [ox, oy] of offs) sx.drawImage(c, ox, oy, SW, SH);
    sx.globalCompositeOperation = 'source-in'; sx.globalAlpha = 1;
    sx.fillStyle = '#1b130c'; sx.fillRect(0, 0, SW, SH);
    s = { c, sh: sc, w: SW, h: SH, ax: box.ax, ay: box.ay, bw: box.w, bh: box.h, ready: kind !== 'swatch' || (FABRICS[color] && FABRICS[color].complete) };
    if (s.ready) spriteCache.set(key, s);
    return s;
  }

  /* ---------------- sound ---------------- */
  const Sound = {
    on: false, ctx: null, last: 0,
    enable(v) {
      this.on = v;
      if (v && !this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = 0.32;
        const verb = this.ctx.createConvolver(); verb.buffer = this._impulse(2.4);
        const wet = this.ctx.createGain(); wet.gain.value = 0.35;
        this.master.connect(this.ctx.destination); this.master.connect(verb); verb.connect(wet); wet.connect(this.ctx.destination);
      }
      if (v && this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    _impulse(sec) {
      const c = this.ctx, len = c.sampleRate * sec, b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      return b;
    },
    scale: [220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77],
    pluck(len, vel) {
      if (!this.on || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.last < 0.03) return; this.last = now;
      const idx = clamp(Math.round(11 - (len / 900) * 11), 0, 11);
      const f = this.scale[idx];
      const amp = clamp(vel, 0.08, 1) * 0.5;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.6;
      lp.frequency.exponentialRampToValueAtTime(500, now + 1.6);
      [[1, 'triangle', 1], [2.003, 'sine', 0.35], [3.01, 'sine', 0.12]].forEach(([m, type, a]) => {
        const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f * m;
        const og = this.ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(g);
        o.start(now); o.stop(now + 2.3);
      });
      g.connect(lp); lp.connect(this.master);
    },
    noise(dur, freq, amp) {
      if (!this.on || !this.ctx) return;
      const c = this.ctx, now = c.currentTime, len = c.sampleRate * dur, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const s = c.createBufferSource(); s.buffer = b;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
      const g = c.createGain(); g.gain.value = amp;
      s.connect(f); f.connect(g); g.connect(this.master); s.start(now);
    },
    snip() { this.noise(0.07, 5200, 0.9); },
    tick() { this.noise(0.03, 2600, 0.25); }
  };

  /* ---------------- presets ---------------- */
  const HEMS = {
    straight: (u) => 0.8,
    arc: (u) => 0.42 + 0.48 * Math.sin(Math.PI * u),
    cascade: (u) => 0.3 + 0.62 * u,
    wave: (u) => 0.62 + 0.2 * Math.sin(u * TAU * 1.5 + 0.6),
    vee: (u) => 0.35 + 0.6 * (1 - Math.abs(u - 0.5) * 2)
  };
  const MIXES = {
    meadow: [['petal', 'rust', 3], ['petal', 'rose', 3], ['petal', 'ochre', 2], ['petal', 'blush', 2], ['cornflower', 'cornflower', 2], ['leaf', 'moss', 1.4], ['seed', 'umber', 1.2], ['bud', 'ochre', 0.8], ['lavender', 'violet', 0.8]],
    cornflower: [['cornflower', 'cornflower', 5], ['cornflower', 'violet', 2], ['petal', 'cream', 3], ['petal', 'blush', 1.5], ['seed', 'ochre', 1], ['leaf', 'sage', 1]],
    ember: [['petal', 'rust', 5], ['petal', 'burgundy', 3], ['petal', 'ochre', 2], ['seed', 'umber', 2], ['bud', 'rose', 1], ['leaf', 'ochre', 1]],
    terra: [['swatch', 'indigo', 2], ['swatch', 'croco', 1.5], ['swatch', 'stripe', 1], ['swatch', 'dye', 1], ['petal', 'rust', 2.5], ['petal', 'cream', 1.5], ['cornflower', 'cornflower', 1.2], ['seed', 'umber', 1.5]],
    bare: []
  };
  function weighted(list) {
    let tot = 0; for (const l of list) tot += l[2];
    let r = Math.random() * tot;
    for (const l of list) { if ((r -= l[2]) <= 0) return l; }
    return list[list.length - 1];
  }

  function makeSpec(name, opts) {
    const count = opts.count || 32, hem = HEMS[opts.hem || 'wave'], density = opts.density == null ? 0.32 : opts.density;
    const segPx = opts.segPx || 13, avail = opts.avail || 600;
    const threads = [];
    const colors = opts.threadColors || ['linen'];
    for (let k = 0; k < count; k++) {
      const u = count === 1 ? 0.5 : k / (count - 1);
      const len = clamp(hem(u) + rand(-0.035, 0.035), 0.08, 0.98);
      const n = Math.max(4, Math.round((len * avail) / segPx) + 1);
      const orns = [];
      if (name === 'banded') {
        const bands = [['petal', 'rose'], ['petal', 'burgundy'], ['seed', 'umber'], ['petal', 'blush'], ['petal', 'rust']];
        for (let i = 3; i < n; i++) {
          const band = Math.floor(i / 6), inBand = i % 6 < 3;
          if (inBand && Math.random() < 0.85) {
            const [kd, c] = bands[band % bands.length];
            orns.push(mkOrn(i, kd, c, Math.random() < 0.5 ? -1 : 1));
          }
        }
      } else if (MIXES[name] && MIXES[name].length) {
        for (let i = 3; i < n; i++) {
          if (Math.random() < density) { const [kd, c] = weighted(MIXES[name]); orns.push(mkOrn(i, kd, c)); }
        }
      }
      if (name !== 'bare') orns.push(mkOrn(n - 1, name === 'cornflower' ? 'cornflower' : 'seed', name === 'cornflower' ? 'violet' : 'umber', 1, 0.1));
      threads.push({ ax: u, len: ((n - 1) * segPx) / avail, n, color: colors[k % colors.length], width: rand(0.7, 1.15), orns });
    }
    return { threads };
  }
  function mkOrn(node, kind, color, side, rot) {
    return { node, kind, color, side: side || (Math.random() < 0.5 ? -1 : 1), rot: rot == null ? rand(0.35, 1.1) : rot, scale: rand(0.8, 1.2), variant: (Math.random() * 6) | 0, phase: Math.random() * TAU };
  }

  /* ======================================================================
     LOOM
     ====================================================================== */
  class Loom {
    constructor(canvas, opt) {
      this.c = canvas; this.x = canvas.getContext('2d');
      this.o = Object.assign({
        mode: 'ambient', bg: 'none', railInset: 0.05, railTop: 46, bottom: 40, wind: 0.5,
        gravity: 0.34, damping: 0.985, iterations: 7, segPx: 13, rail: true, fabric: null,
        strum: true, onChange: null, onSelect: null, onTool: null
      }, opt);
      this.threads = []; this.free = []; this.loose = [];
      this.t = 0; this.running = true; this.visible = true;
      this.m = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, inside: false, down: false };
      this.tool = 'hand'; this.brush = { kind: 'petal', color: 'rust' }; this.threadColor = 'linen';
      this.undoStack = []; this.redoStack = [];
      this.fabricOff = null; this.fabricKey = null;
      this.trail = []; this.ghost = null; this.drag = null; this.held = null; this.hover = null;
      this.strumCool = new Map();
      this._bind();
      this.resize();
      const ro = new ResizeObserver(() => this.resize()); ro.observe(canvas);
      const io = new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; }, { rootMargin: '100px' });
      io.observe(canvas);
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }

    /* ---------- geometry ---------- */
    get rx0() { return this.o.railL != null ? this.o.railL : this.W * this.o.railInset; }
    get rx1() { return this.W - (this.o.railR != null ? this.o.railR : this.W * this.o.railInset); }
    setRail(l, r) {
      const spec = this.threads.length ? this.serialize() : null;
      this.o.railL = l; this.o.railR = r; this.fabricOff = null;
      if (spec) this.load(spec, false);
    }
    get railY() { return this.o.railTop; }
    get avail() { return Math.max(120, this.H - this.railY - this.o.bottom); }

    resize() {
      const r = this.c.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const spec = this.threads.length ? this.serialize() : null;
      this.W = r.width; this.H = r.height;
      const d = DPR();
      this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d);
      this.x.setTransform(d, 0, 0, d, 0, 0);
      this.fabricOff = null;
      if (spec) this.load(spec, false);
    }

    /* ---------- build ---------- */
    buildThread(ts) {
      const ax = this.rx0 + ts.ax * (this.rx1 - this.rx0);
      const n = Math.max(2, ts.n), seg = (ts.len * this.avail) / (n - 1);
      const pts = [];
      const sway = rand(-1, 1) * 2;
      for (let i = 0; i < n; i++) {
        const y = this.railY + i * seg;
        pts.push({ x: ax, y, ox: ax - sway * (i / n) * 1.5, oy: y });
      }
      const orns = (ts.orns || []).filter((o) => o.node < n).map((o) => Object.assign({ phase: Math.random() * TAU }, o));
      return { pts, seg, ax, color: ts.color || 'linen', width: ts.width || 1, orns, pinned: true, img: ts.img || null, imgW: ts.imgW || 0, meta: ts.meta };
    }
    load(spec, anim = true) {
      this.threads = spec.threads.map((t) => this.buildThread(t));
      if (spec.fabric !== undefined) this.setFabric(spec.fabric, true);
      if (anim) this.threads.forEach((th) => th.pts.forEach((p, i) => { p.ox -= rand(-1, 1) * i * 0.25; }));
    }
    serialize() {
      const span = this.rx1 - this.rx0;
      return {
        fabric: this.fabricKey,
        threads: this.threads.map((th) => ({
          ax: (th.ax - this.rx0) / span, n: th.pts.length, len: ((th.pts.length - 1) * th.seg) / this.avail,
          color: th.color, width: th.width, img: th.img, imgW: th.imgW, meta: th.meta,
          orns: th.orns.map((o) => ({ node: o.node, kind: o.kind, color: o.color, side: o.side, rot: o.rot, scale: o.scale, variant: o.variant }))
        }))
      };
    }
    preset(name, opts = {}) {
      this.snapshot();
      const count = opts.count || Math.round((this.rx1 - this.rx0) / (opts.spacing || 26));
      const spec = makeSpec(name, Object.assign({ count, avail: this.avail, segPx: this.o.segPx }, opts));
      spec.fabric = this.fabricKey;
      this.load(spec, true);
      this.lastPreset = { name, opts };
      this._changed();
    }
    setHem(hemName) {
      const hem = HEMS[hemName]; if (!hem) return;
      this.snapshot();
      const spec = this.serialize(), span = 1;
      spec.threads.forEach((t) => {
        const len = clamp(hem(t.ax / span) + rand(-0.03, 0.03), 0.08, 0.98);
        const seg = (t.len * this.avail) / (t.n - 1) || this.o.segPx;
        const n = Math.max(4, Math.round((len * this.avail) / seg) + 1);
        t.orns = t.orns.filter((o) => o.node < n);
        // keep the hem knot on the new last node
        t.orns.forEach((o) => { if (o.node === t.n - 1) o.node = n - 1; });
        t.n = n; t.len = ((n - 1) * seg) / this.avail;
      });
      this.load(spec, true); this._changed();
    }

    /* ---------- state ---------- */
    snapshot() {
      if (this.o.mode !== 'edit') return;
      this.undoStack.push(JSON.stringify(this.serialize()));
      if (this.undoStack.length > 50) this.undoStack.shift();
      this.redoStack.length = 0;
    }
    undo() {
      if (!this.undoStack.length) return false;
      this.redoStack.push(JSON.stringify(this.serialize()));
      this.load(JSON.parse(this.undoStack.pop()), false); this._changed(); return true;
    }
    redo() {
      if (!this.redoStack.length) return false;
      this.undoStack.push(JSON.stringify(this.serialize()));
      this.load(JSON.parse(this.redoStack.pop()), false); this._changed(); return true;
    }
    _changed() { this.o.onChange && this.o.onChange(this); }
    stats() {
      let o = 0; this.threads.forEach((t) => (o += t.orns.length));
      return { threads: this.threads.length, ornaments: o };
    }

    setTool(t) { this.tool = t; this.drag = null; this.ghost = null; this.trail = []; this.o.onTool && this.o.onTool(t); }
    setBrush(kind, color) { this.brush = { kind, color }; }
    setWind(v) { this.o.wind = v; }
    setBg(bg) { this.o.bg = bg; }
    setFabric(key, silent) {
      if (!silent) this.snapshot();
      this.fabricKey = key || null; this.fabricOff = null;
      if (!silent) this._changed();
    }

    /* ---------- fabric panel ---------- */
    _fabricRect() {
      const span = this.rx1 - this.rx0, w = Math.min(640, span * 0.48);
      return { x: (this.rx0 + this.rx1) / 2 - w / 2, y: this.railY + 4, w, h: this.avail * 0.8 };
    }
    _buildFabric() {
      const img = FABRICS[this.fabricKey];
      if (!img || !img.complete || !img.naturalWidth) return null;
      const R = this._fabricRect();
      const [c, x] = makeCanvas(R.w, R.h + 12);
      // mirrored tile so seams disappear
      const tw = Math.min(240, img.naturalWidth * 1.6), th = tw * (img.naturalHeight / img.naturalWidth);
      const [tc, tx] = makeCanvas(tw * 2, th * 2);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        tx.save(); tx.translate(tw * i + (i ? tw : 0), th * j + (j ? th : 0)); tx.scale(i ? -1 : 1, j ? -1 : 1);
        tx.drawImage(img, 0, 0, tw, th); tx.restore();
      }
      for (let yy = 0; yy < R.h + 12; yy += th * 2) for (let xx = 0; xx < R.w; xx += tw * 2) x.drawImage(tc, xx, yy, tw * 2, th * 2);
      // top casing
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, R.w, 10);
      x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 10, R.w, 1);
      return { c, R };
    }
    _drawFabric(ctx) {
      if (!this.fabricKey) return;
      if (!this.fabricOff) this.fabricOff = this._buildFabric();
      const F = this.fabricOff; if (!F) return;
      const R = F.R, strip = 6, t = this.t, wind = this.o.wind, m = this.m;
      const d = DPR();
      for (let sx = 0; sx < R.w; sx += strip) {
        const gx = R.x + sx;
        const md = m.inside ? Math.exp(-Math.pow((gx - m.x) / 120, 2)) * clamp(m.vx, -30, 30) * 0.25 : 0;
        const ph = t * 0.9 + sx * 0.013;
        const off = Math.sin(ph) * 2.2 * (0.4 + wind) + md;
        const hem = R.h + Math.sin(sx * 0.21) * 3 + Math.sin(sx * 0.047 + 1) * 5;
        ctx.drawImage(F.c, sx * d, 0, strip * d + 1, hem * d, gx + off * 0.4, R.y, strip + 0.5, hem);
        const s = Math.cos(ph) * (0.4 + wind);
        ctx.fillStyle = s > 0 ? `rgba(255,245,225,${s * 0.06})` : `rgba(10,5,0,${-s * 0.14})`;
        ctx.fillRect(gx + off * 0.4, R.y, strip + 0.5, hem);
      }
    }

    /* ---------- physics ---------- */
    _physics() {
      const g = this.o.gravity, damp = this.o.damping, t = this.t, wind = this.o.wind, m = this.m;
      const R = 95, R2 = R * R;
      const mvx = clamp(m.vx, -40, 40), mvy = clamp(m.vy, -40, 40), moving = m.inside && (Math.abs(mvx) + Math.abs(mvy) > 0.5);
      const all = this.threads.concat(this.loose);
      for (const th of all) {
        const n = th.pts.length;
        const breezeA = Math.sin(t * 0.7 + th.ax * 0.006) * 0.5 + Math.sin(t * 1.9 + th.ax * 0.021) * 0.22 + Math.sin(t * 0.31) * 0.3;
        for (let i = 0; i < n; i++) {
          const p = th.pts[i];
          if (i === 0 && th.pinned) continue;
          const vx = (p.x - p.ox) * damp, vy = (p.y - p.oy) * damp;
          p.ox = p.x; p.oy = p.y;
          const k = i / n;
          let fx = breezeA * wind * 0.05 * k;
          let fy = g;
          if (moving) {
            const dx = p.x - m.x, dy = p.y - m.y, d2 = dx * dx + dy * dy;
            if (d2 < R2) { const f = Math.pow(1 - Math.sqrt(d2) / R, 2); fx += mvx * f * 0.09; fy += mvy * f * 0.04; }
          }
          p.x += vx + fx; p.y += vy + fy;
        }
        if (th.img) { const p = th.pts[n - 1]; p.y += g * 0.6; }
      }
      const it = this.o.iterations;
      for (let k = 0; k < it; k++) {
        for (const th of all) {
          const pts = th.pts, seg = th.seg;
          if (th.pinned) { pts[0].x = th.ax; pts[0].y = this.railY; }
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
            const diff = (d - seg) / d;
            if (i === 0 && th.pinned) { b.x -= dx * diff; b.y -= dy * diff; }
            else { const h = diff * 0.5; a.x += dx * h; a.y += dy * h; b.x -= dx * h; b.y -= dy * h; }
          }
          if (this.drag && this.drag.th === th) {
            const p = pts[this.drag.i];
            if (this.drag.i === 0) { th.ax = clamp(this.drag.tx, this.rx0, this.rx1); }
            else { p.x = this.drag.tx; p.y = this.drag.ty; }
          }
        }
      }
      // falling things
      for (const f of this.free) { f.vy += g * 0.55; f.vx *= 0.985; f.x += f.vx + Math.sin(t * 3 + f.ph) * 0.4; f.y += f.vy; f.a += f.va; }
      this.free = this.free.filter((f) => f.y < this.H + 60);
      this.loose = this.loose.filter((th) => th.pts.some((p) => p.y < this.H + 80));
    }

    /* ---------- strum (harp-like when sound on) ---------- */
    _strum() {
      if (!Sound.on || !this.o.strum || !this.m.inside || this.drag) return;
      const { x: x2, y: y2, px: x1, py: y1 } = this.m;
      if (x1 < -999 || (Math.abs(x2 - x1) < 1.5 && Math.abs(y2 - y1) < 1.5)) return;
      const now = performance.now();
      for (const th of this.threads) {
        if ((this.strumCool.get(th) || 0) > now) continue;
        const pts = th.pts;
        for (let i = 0; i < pts.length - 1; i += 2) {
          const a = pts[i], b = pts[Math.min(i + 2, pts.length - 1)];
          if (segX(x1, y1, x2, y2, a.x, a.y, b.x, b.y)) {
            Sound.pluck((pts.length - 1) * th.seg, Math.hypot(x2 - x1, y2 - y1) / 30);
            this.strumCool.set(th, now + 180);
            break;
          }
        }
      }
    }

    /* ---------- render ---------- */
    _bgFill(ctx) {
      const W = this.W, H = this.H;
      if (this.o.bg === 'night') {
        ctx.fillStyle = '#13100d'; ctx.fillRect(0, 0, W, H);
        let g = ctx.createRadialGradient(W / 2, -H * 0.15, 10, W / 2, H * 0.2, H * 1.1);
        g.addColorStop(0, 'rgba(255,224,176,.20)'); g.addColorStop(0.5, 'rgba(255,214,160,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        g = ctx.createLinearGradient(0, H * 0.8, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,220,170,.05)');
        ctx.fillStyle = g; ctx.fillRect(0, H * 0.8, W, H * 0.2);
      } else if (this.o.bg === 'day') {
        ctx.fillStyle = '#ece4d6'; ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W * 0.5, H * 0.1, 10, W * 0.5, H * 0.4, H);
        g.addColorStop(0, 'rgba(255,252,244,.7)'); g.addColorStop(1, 'rgba(255,252,244,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      } else ctx.clearRect(0, 0, W, H);
    }

    _path(ctx, pts, ox, oy) {
      ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
      for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        ctx.quadraticCurveTo(a.x + ox, a.y + oy, (a.x + b.x) / 2 + ox, (a.y + b.y) / 2 + oy);
      }
      const l = pts[pts.length - 1]; ctx.lineTo(l.x + ox, l.y + oy);
    }

    _angle(th, i) {
      const p = th.pts, a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
      return Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    }

    _ornXform(th, o) {
      const p = th.pts[o.node]; if (!p) return null;
      const s = sprite(o.kind, o.color, o.variant);
      const sway = (p.x - p.ox) * 0.05 * o.side;
      const a = this._angle(th, o.node) + o.side * o.rot + Math.sin(this.t * 1.6 + o.phase) * 0.07 + sway;
      const sc = o.scale;
      const dy = (s.bh / 2 - s.ay) * sc;
      o._cx = p.x - Math.sin(a) * dy; o._cy = p.y + Math.cos(a) * dy; o._r = Math.max(s.bw, s.bh) * 0.5 * sc;
      return { p, s, a, sc };
    }

    _drawSprite(ctx, s, x, y, a, sc, shadow) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc);
      ctx.drawImage(shadow ? s.sh : s.c, -s.ax, -s.ay, s.w, s.h);
      ctx.restore();
    }

    _render() {
      const ctx = this.x, night = this.o.bg === 'night';
      this._bgFill(ctx);
      this._drawFabric(ctx);
      const shOX = night ? 10 : 7, shOY = night ? 14 : 9;
      const threadCol = (th) => THREADS[th.color] || th.color;
      const all = this.threads.concat(this.loose);

      // shadows
      if (this.o.mode !== 'wardrobe') {
        ctx.save(); ctx.globalAlpha = night ? 0.5 : 0.10; ctx.strokeStyle = night ? '#000' : '#3b2a1a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); for (const th of all) this._path(ctx, th.pts, shOX, shOY); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.globalAlpha = night ? 0.9 : 0.55;
        for (const th of all) for (const o of th.orns) { const X = this._ornXform(th, o); if (X) this._drawSprite(ctx, X.s, X.p.x + shOX, X.p.y + shOY, X.a, X.sc, true); }
        ctx.restore();
      }

      // rail
      if (this.o.rail) {
        const y = this.railY, x0 = this.rx0 - 18, x1 = this.rx1 + 18;
        const g = ctx.createLinearGradient(0, y - 4, 0, y + 4);
        if (night) { g.addColorStop(0, '#e9cf9a'); g.addColorStop(0.5, '#8d6b37'); g.addColorStop(1, '#3a2a14'); }
        else { g.addColorStop(0, '#d8bd85'); g.addColorStop(0.5, '#9a7642'); g.addColorStop(1, '#4d3819'); }
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x0 + 6, y + 8, x1 - x0, 3);
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y - 3, x1 - x0, 6, 3) : ctx.rect(x0, y - 3, x1 - x0, 6); ctx.fill();
        for (const ex of [x0 - 5, x1 + 5]) { ctx.beginPath(); ctx.arc(ex, y, 6, 0, TAU); ctx.fill(); }
        // suspension wires
        ctx.strokeStyle = night ? 'rgba(233,207,154,.25)' : 'rgba(60,40,20,.25)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(x0 + 30, y); ctx.lineTo(x0 + 30, -10); ctx.moveTo(x1 - 30, y); ctx.lineTo(x1 - 30, -10); ctx.stroke();
      }

      // threads
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const th of all) {
        const hl = this.hover && this.hover.th === th;
        ctx.strokeStyle = threadCol(th); ctx.globalAlpha = th.pinned ? 0.92 : 0.75;
        ctx.lineWidth = th.width * (hl ? 2 : 1) * (this.o.mode === 'wardrobe' ? 1.1 : 1);
        ctx.beginPath(); this._path(ctx, th.pts, 0, 0); ctx.stroke();
        if (hl) { ctx.globalAlpha = 0.18; ctx.lineWidth = 7; ctx.stroke(); }
        // knot on the rail
        if (th.pinned && this.o.rail) { ctx.globalAlpha = 1; ctx.fillStyle = threadCol(th); ctx.beginPath(); ctx.arc(th.pts[0].x, th.pts[0].y + 3.5, 1.8, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;

      // ornaments
      for (const th of all) for (const o of th.orns) {
        const X = this._ornXform(th, o); if (X) this._drawSprite(ctx, X.s, X.p.x, X.p.y, X.a, X.sc, false);
      }

      // hanging garments (wardrobe)
      for (const th of this.threads) if (th.img) this._drawGarment(ctx, th);

      // falling
      for (const f of this.free) {
        const s = sprite(f.o.kind, f.o.color, f.o.variant);
        ctx.globalAlpha = clamp(1 - (f.y - this.H * 0.7) / (this.H * 0.4), 0, 1);
        this._drawSprite(ctx, s, f.x, f.y, f.a, f.o.scale, false);
      }
      ctx.globalAlpha = 1;

      this._drawOverlay(ctx);
    }

    _drawGarment(ctx, th) {
      const img = th.img && Loom.images[th.img]; if (!img || !img.complete) return;
      const n = th.pts.length, p = th.pts[n - 1], q = th.pts[n - 3] || th.pts[0];
      const a = Math.atan2(p.y - q.y, p.x - q.x) - Math.PI / 2;
      const w = th.imgW, h = w * (img.naturalHeight / img.naturalWidth);
      th._g = { x: p.x, y: p.y, a, w, h };
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      // hanger
      ctx.strokeStyle = '#6f5a3e'; ctx.lineWidth = 1.6; ctx.beginPath();
      ctx.moveTo(0, -2); ctx.quadraticCurveTo(6, -10, 0, -14); ctx.stroke();
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#8a6d45';
      ctx.beginPath(); ctx.moveTo(-w * 0.38, 16); ctx.quadraticCurveTo(0, -2, w * 0.38, 16); ctx.stroke();
      ctx.drawImage(img, -w / 2, 10, w, h);
      ctx.restore();
    }

    _drawOverlay(ctx) {
      const night = this.o.bg === 'night', ink = night ? 'rgba(241,232,214,' : 'rgba(26,23,20,';
      // cut trail
      if (this.trail.length > 1) {
        ctx.strokeStyle = night ? 'rgba(255,190,150,.7)' : 'rgba(154,59,31,.75)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(this.trail[0].x, this.trail[0].y);
        for (const p of this.trail) ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]);
      }
      // thread ghost
      if (this.ghost) {
        ctx.strokeStyle = THREADS[this.threadColor]; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(this.ghost.x, this.railY); ctx.lineTo(this.ghost.x, this.ghost.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = ink + '.8)'; ctx.font = '10px "Geist Mono", ui-monospace, monospace';
        ctx.fillText(Math.round(((this.ghost.y - this.railY) / this.avail) * 100) + '%', this.ghost.x + 8, this.ghost.y);
      }
      // held ornament + snap target
      if (this.held) {
        const tgt = this._nearestNode(this.held.x, this.held.y, 52);
        if (tgt) {
          const p = tgt.th.pts[tgt.i];
          ctx.strokeStyle = ink + '.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, TAU); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(this.held.x, this.held.y); ctx.setLineDash([2, 3]); ctx.stroke(); ctx.setLineDash([]);
        }
        const s = sprite(this.held.o.kind, this.held.o.color, this.held.o.variant);
        this._drawSprite(ctx, s, this.held.x + 6, this.held.y + 10, 0, 1.6, true);
        this._drawSprite(ctx, s, this.held.x, this.held.y, Math.sin(this.t * 3) * 0.15, 1.6, false);
      }
      // stitch ghost
      if (this.o.mode === 'edit' && this.tool === 'stitch' && this.m.inside && !this.held) {
        const tgt = this._nearestNode(this.m.x, this.m.y, 34);
        if (tgt) {
          const p = tgt.th.pts[tgt.i];
          ctx.strokeStyle = ink + '.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, TAU); ctx.stroke();
          const s = sprite(this.brush.kind, this.brush.color, 0);
          ctx.globalAlpha = 0.55; this._drawSprite(ctx, s, p.x, p.y, (this.m.x > p.x ? -1 : 1) * 0.7, 1, false); ctx.globalAlpha = 1;
        }
      }
    }

    _loop(ts) {
      requestAnimationFrame(this._loop);
      if (!this.visible || !this.running || !this.W) return;
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.t += reduce ? 0.004 : 1 / 60;
      this._physics();
      this._strum();
      this.m.vx *= 0.8; this.m.vy *= 0.8;
      this.m.px = this.m.x; this.m.py = this.m.y;
      this._render();
    }

    /* ---------- hit tests ---------- */
    _nearestNode(x, y, max) {
      let best = null, bd = max * max;
      for (const th of this.threads) {
        if (th.img) continue;
        for (let i = 1; i < th.pts.length; i++) {
          const p = th.pts[i], dx = p.x - x, dy = p.y - y, d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = { th, i }; }
        }
      }
      return best;
    }
    _nearestPoint(x, y, max) {
      let best = null, bd = max * max;
      for (const th of this.threads) for (let i = 0; i < th.pts.length; i++) {
        const p = th.pts[i], dx = p.x - x, dy = p.y - y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { th, i }; }
      }
      return best;
    }
    _nearestOrn(x, y, max) {
      let best = null, bd = max * max;
      for (const th of this.threads) for (const o of th.orns) {
        if (o._cx == null) continue;
        const dx = o._cx - x, dy = o._cy - y, d = dx * dx + dy * dy;
        const lim = Math.max(max, o._r || 0); if (d < lim * lim && d < bd + 1) { bd = d; best = { th, o }; }
      }
      return best;
    }
    _garmentAt(x, y) {
      for (let k = this.threads.length - 1; k >= 0; k--) {
        const th = this.threads[k], g = th._g; if (!g) continue;
        const dx = x - g.x, dy = y - g.y, c = Math.cos(-g.a), s = Math.sin(-g.a);
        const lx = dx * c - dy * s, ly = dx * s + dy * c;
        if (lx > -g.w / 2 && lx < g.w / 2 && ly > 0 && ly < g.h + 10) return th;
      }
      return null;
    }

    /* ---------- edits ---------- */
    _attach(th, i, o, side) {
      const existing = th.orns.filter((q) => q.node === i);
      if (existing.length >= 2) {
        // try neighbours
        for (const j of [i + 1, i - 1, i + 2, i - 2]) if (j > 0 && j < th.pts.length && th.orns.filter((q) => q.node === j).length < 2) { i = j; break; }
      }
      th.orns.push(Object.assign({}, o, { node: i, side: side || o.side || 1, phase: Math.random() * TAU }));
      const p = th.pts[i]; p.ox -= side * 2; // little tug
      Sound.tick();
    }
    _dropFree(o, x, y, vx, vy) { this.free.push({ o, x, y, vx: vx || rand(-1, 1), vy: vy || 0, a: rand(-1, 1), va: rand(-0.08, 0.08), ph: Math.random() * TAU }); }

    _cut(x1, y1, x2, y2) {
      let cut = false;
      for (let k = this.threads.length - 1; k >= 0; k--) {
        const th = this.threads[k], pts = th.pts;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          if (segX(x1, y1, x2, y2, a.x, a.y, b.x, b.y)) {
            const upper = pts.slice(0, i + 1), lower = pts.slice(i + 1);
            const lowOrns = th.orns.filter((o) => o.node > i).map((o) => Object.assign({}, o, { node: o.node - (i + 1) }));
            th.orns = th.orns.filter((o) => o.node <= i);
            if (lower.length > 1) this.loose.push({ pts: lower, seg: th.seg, ax: th.ax, color: th.color, width: th.width, orns: lowOrns, pinned: false });
            else lowOrns.forEach((o) => this._dropFree(o, lower[0].x, lower[0].y));
            if (upper.length < 2) this.threads.splice(k, 1); else th.pts = upper;
            cut = true; break;
          }
        }
      }
      if (cut) { Sound.snip(); this._changed(); }
      return cut;
    }

    /* ---------- tray drag (from DOM) ---------- */
    beginHold(o, clientX, clientY) {
      const r = this.c.getBoundingClientRect();
      this.held = { o: Object.assign({ scale: 1, rot: rand(0.4, 1), variant: (Math.random() * 6) | 0 }, o), x: clientX - r.left, y: clientY - r.top, fromTray: true };
      this._holdWindow = true;
    }

    /* ---------- pointer ---------- */
    _local(e) { const r = this.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, r }; }
    _bind() {
      const c = this.c;
      const move = (e) => {
        const { x, y, r } = this._local(e);
        const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
        if (this.m.x > -999 && inside) { this.m.vx = this.m.vx * 0.5 + (x - this.m.x) * 0.5; this.m.vy = this.m.vy * 0.5 + (y - this.m.y) * 0.5; }
        if (!inside && this.m.inside) { this.m.px = -9999; }
        this.m.x = x; this.m.y = y; this.m.inside = inside;
        if (this.held) { this.held.x = x; this.held.y = y; }
        if (this.drag) { this.drag.tx = x; this.drag.ty = y; this.drag.moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); }
        if (!this.m.down || !inside) { this._hover(x, y); }
        if (this.m.down && this.o.mode === 'edit') this._toolMove(x, y);
      };
      window.addEventListener('pointermove', move, { passive: true });

      c.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        if (this.o.mode !== 'ambient') e.preventDefault();
        const { x, y } = this._local(e);
        this.m.down = true; this.m.x = x; this.m.y = y; this.m.inside = true;
        this._downAt = { x, y, t: performance.now() };
        if (this.o.mode === 'ambient') {
          const hit = this._nearestPoint(x, y, 40);
          if (hit && hit.i > 0) { this.drag = { th: hit.th, i: hit.i, tx: x, ty: y, moved: 0 }; c.setPointerCapture(e.pointerId); }
        } else if (this.o.mode === 'wardrobe') {
          const th = this._garmentAt(x, y);
          if (th) { this.drag = { th, i: th.pts.length - 1, tx: x, ty: y, moved: 0, garment: true }; c.setPointerCapture(e.pointerId); }
          else { const hit = this._nearestPoint(x, y, 24); if (hit && hit.i > 0) this.drag = { th: hit.th, i: hit.i, tx: x, ty: y, moved: 0 }; }
        } else {
          c.setPointerCapture(e.pointerId);
          this._toolDown(x, y, e);
        }
      });
      const up = (e) => {
        const wasDown = this.m.down; this.m.down = false;
        if (this.held) {
          const { x, y, r } = this._local(e);
          const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
          const tgt = inside ? this._nearestNode(x, y, 52) : null;
          if (tgt) { this.snapshot(); this._attach(tgt.th, tgt.i, this.held.o, x < tgt.th.pts[tgt.i].x ? -1 : 1); this._changed(); }
          else if (inside || !this.held.fromTray) { this._dropFree(this.held.o, x, y, this.m.vx * 0.5, this.m.vy * 0.5); this._changed(); }
          this.held = null;
        }
        if (this.drag) {
          const th = this.drag.th, dt = performance.now() - (this._downAt ? this._downAt.t : 0);
          if (this.drag.garment && this.drag.moved < 6 && dt < 350 && this.o.onSelect) this.o.onSelect(th.meta, th);
          if (this.drag.i > 0) Sound.pluck((th.pts.length - 1) * th.seg, 0.4 + Math.min(1, this.drag.moved / 300));
          else this._changed();
          this.drag = null;
        }
        if (wasDown && this.o.mode === 'edit') this._toolUp();
      };
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      c.addEventListener('pointerleave', () => { this.m.inside = false; this.hover = null; });
    }

    _hover(x, y) {
      if (this.o.mode === 'wardrobe') { this.c.style.cursor = this._garmentAt(x, y) ? 'grab' : 'default'; return; }
      if (this.o.mode !== 'edit') { this.hover = null; return; }
      const t = this.tool;
      if (t === 'hand') { const o = this._nearestOrn(x, y, 12); this.hover = o ? null : this._nearestPoint(x, y, 26); this.hoverOrn = o; }
      else if (t === 'dye') this.hover = this._nearestPoint(x, y, 18);
      else if (t === 'unpick') { this.hover = null; this.hoverOrn = this._nearestOrn(x, y, 16); }
      else this.hover = null;
    }

    _toolDown(x, y, e) {
      const t = this.tool;
      this._lastStitch = null;
      if (t === 'hand') {
        const ho = this._nearestOrn(x, y, 12);
        if (ho) {
          this.snapshot();
          ho.th.orns.splice(ho.th.orns.indexOf(ho.o), 1);
          this.held = { o: ho.o, x, y, fromTray: false };
          Sound.tick();
          return;
        }
        const hit = this._nearestPoint(x, y, 26);
        if (hit) { if (hit.i === 0) this.snapshot(); this.drag = { th: hit.th, i: hit.i, tx: x, ty: y, moved: 0 }; }
      } else if (t === 'stitch') {
        this._stitchStroke = false; this._toolMove(x, y, true);
      } else if (t === 'thread') {
        this.ghost = { x: clamp(x, this.rx0, this.rx1), y: Math.max(y, this.railY + 30) };
      } else if (t === 'cut') {
        this.trail = [{ x, y }]; this._cutStroke = false;
      } else if (t === 'unpick') {
        this._unpickStroke = false; this._toolMove(x, y, true);
      } else if (t === 'dye') {
        this._dyeStroke = false; this._toolMove(x, y, true);
      }
    }
    _toolMove(x, y, first) {
      const t = this.tool;
      if (t === 'stitch') {
        if (this._lastStitch && Math.hypot(x - this._lastStitch.x, y - this._lastStitch.y) < 15) return;
        const tgt = this._nearestNode(x, y, first ? 34 : 26);
        if (tgt) {
          if (!this._stitchStroke) { this.snapshot(); this._stitchStroke = true; }
          const o = mkOrn(tgt.i, this.brush.kind, this.brush.color);
          this._attach(tgt.th, tgt.i, o, x < tgt.th.pts[tgt.i].x ? -1 : 1);
          this._lastStitch = { x, y }; this._changed();
        }
      } else if (t === 'thread' && this.ghost) {
        this.ghost.y = clamp(y, this.railY + 30, this.railY + this.avail);
      } else if (t === 'cut') {
        const last = this.trail[this.trail.length - 1];
        this.trail.push({ x, y }); if (this.trail.length > 24) this.trail.shift();
        if (!this._cutStroke) { this.snapshot(); this._cutStroke = true; }
        this._cut(last.x, last.y, x, y);
      } else if (t === 'unpick') {
        const ho = this._nearestOrn(x, y, 16);
        if (ho) {
          if (!this._unpickStroke) { this.snapshot(); this._unpickStroke = true; }
          ho.th.orns.splice(ho.th.orns.indexOf(ho.o), 1);
          this._dropFree(ho.o, ho.o._cx, ho.o._cy, this.m.vx * 0.3, -1);
          Sound.tick(); this._changed();
        }
      } else if (t === 'dye') {
        const hit = this._nearestPoint(x, y, 18);
        if (hit && hit.th.color !== this.threadColor) {
          if (!this._dyeStroke) { this.snapshot(); this._dyeStroke = true; }
          hit.th.color = this.threadColor; Sound.tick(); this._changed();
        }
      }
    }
    _toolUp() {
      if (this.tool === 'thread' && this.ghost) {
        this.snapshot();
        const len = clamp((this.ghost.y - this.railY) / this.avail, 0.06, 1);
        const n = Math.max(3, Math.round((len * this.avail) / this.o.segPx) + 1);
        const th = this.buildThread({ ax: (this.ghost.x - this.rx0) / (this.rx1 - this.rx0), n, len: ((n - 1) * this.o.segPx) / this.avail, color: this.threadColor, width: rand(0.8, 1.1), orns: [mkOrn(n - 1, 'seed', 'umber', 1, 0.1)] });
        th.pts.forEach((p, i) => { p.y = this.railY + (i * th.seg) * 0.2; p.oy = p.y; }); // drop in
        this.threads.push(th);
        this.threads.sort((a, b) => a.ax - b.ax);
        this.ghost = null; Sound.pluck((n - 1) * this.o.segPx, 0.5); this._changed();
      }
      this.trail = [];
    }

    /* ---------- output ---------- */
    exportPNG(caption) {
      const prevBg = this.o.bg;
      if (this.o.bg === 'none') this.o.bg = 'day';
      this._render();
      const ctx = this.x, night = this.o.bg === 'night';
      ctx.save();
      ctx.fillStyle = night ? 'rgba(241,232,214,.75)' : 'rgba(26,23,20,.75)';
      ctx.font = 'italic 22px "Instrument Serif", Georgia, serif';
      ctx.textAlign = 'right'; ctx.fillText('Florania × Katerina Knight', this.W - 28, this.H - 40);
      ctx.font = '10px "Geist Mono", ui-monospace, monospace';
      ctx.fillText((caption || 'TERRA · A SUSPENDED GARDEN').toUpperCase(), this.W - 28, this.H - 22);
      ctx.restore();
      let url = null;
      try { url = this.c.toDataURL('image/png'); } catch (err) { url = null; }
      this.o.bg = prevBg;
      return url;
    }
  }

  function segX(ax, ay, bx, by, cx, cy, dx, dy) {
    const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
    if (d === 0) return false;
    const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d;
    const v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1;
  }

  Loom.images = {};
  Loom.registerImages = function (map, cb) {
    let left = Object.keys(map).length;
    Object.entries(map).forEach(([k, src]) => {
      const im = new Image(); im.decoding = 'async'; im.src = src;
      const done = () => { if (--left === 0 && cb) cb(); };
      im.onload = done; im.onerror = done;
      Loom.images[k] = im;
      if (k.startsWith('fab:')) FABRICS[k.slice(4)] = im;
    });
  };
  Loom.Sound = Sound; Loom.BOTANIC = BOTANIC; Loom.THREADS = THREADS; Loom.KINDS = KINDS; Loom.HEMS = HEMS;
  Loom.sprite = sprite; Loom.mkOrn = mkOrn;
  window.Loom = Loom;
})();

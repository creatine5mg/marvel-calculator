/* =========================================================
   AVENGERS ASSEMBLE CALCULATOR — script.js
   Engine · themes · canvas FX · Web Audio · easter eggs
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // localStorage can throw (privacy mode / file previews) — never let it break the app
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } }
  };

  /* =======================================================
     AUDIO — every sound is synthesised, no files needed
     ======================================================= */
  const Sound = {
    ctx: null,
    muted: store.get("avc-muted", false),
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    },
    _ok() { if (this.muted) return false; this.init(); if (!this.ctx) return false; if (this.ctx.state === "suspended") this.ctx.resume(); return true; },
    _noise(dur) {
      const c = this.ctx, buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf; return src;
    },
    _env(gainNode, t, a, peak, dur) {
      gainNode.gain.setValueAtTime(0.0001, t);
      gainNode.gain.exponentialRampToValueAtTime(peak, t + a);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    },
    click(pitch = 600) {
      if (!this._ok()) return;
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "square"; o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch * 1.8, t + 0.05);
      this._env(g, t, 0.005, 0.06, 0.09);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.1);
    },
    whoosh() {
      if (!this._ok()) return;
      const c = this.ctx, t = c.currentTime, n = this._noise(0.4), f = c.createBiquadFilter(), g = c.createGain();
      f.type = "bandpass"; f.Q.value = 3; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.3);
      this._env(g, t, 0.03, 0.25, 0.38);
      n.connect(f).connect(g).connect(c.destination); n.start(t);
    },
    zap() {
      if (!this._ok()) return;
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "sawtooth";
      for (let i = 0; i < 12; i++) o.frequency.setValueAtTime(200 + Math.random() * 1600, t + i * 0.025);
      this._env(g, t, 0.005, 0.12, 0.35);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.36);
      const n = this._noise(0.5), hp = c.createBiquadFilter(), g2 = c.createGain();
      hp.type = "highpass"; hp.frequency.value = 2000; this._env(g2, t, 0.005, 0.2, 0.5);
      n.connect(hp).connect(g2).connect(c.destination); n.start(t);
    },
    boom() {
      if (!this._ok()) return;
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.6);
      this._env(g, t, 0.01, 0.6, 0.8);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.85);
      const n = this._noise(0.6), lp = c.createBiquadFilter(), g2 = c.createGain();
      lp.type = "lowpass"; lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(100, t + 0.5);
      this._env(g2, t, 0.005, 0.35, 0.6);
      n.connect(lp).connect(g2).connect(c.destination); n.start(t);
    },
    chime() {
      if (!this._ok()) return;
      const c = this.ctx, t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "triangle"; o.frequency.value = f;
        this._env(g, t + i * 0.08, 0.01, 0.12, 0.6);
        o.connect(g).connect(c.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.65);
      });
    },
    snap() {
      if (!this._ok()) return;
      const c = this.ctx, t = c.currentTime, n = this._noise(0.08), f = c.createBiquadFilter(), g = c.createGain();
      f.type = "bandpass"; f.frequency.value = 2500; f.Q.value = 1.5;
      this._env(g, t, 0.001, 0.7, 0.08);
      n.connect(f).connect(g).connect(c.destination); n.start(t);
      const o = c.createOscillator(), g2 = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(90, t + 0.1); o.frequency.exponentialRampToValueAtTime(30, t + 2);
      this._env(g2, t + 0.1, 0.3, 0.3, 2.2);
      o.connect(g2).connect(c.destination); o.start(t + 0.1); o.stop(t + 2.3);
    }
  };

  /* =======================================================
     HERO THEMES
     ======================================================= */
  const HEROES = {
    ironman: { status: "J.A.R.V.I.S. ONLINE", sub: "MARK LXXXV · ARMOR READY", toast: "⚙  Suit up. Armor systems online." },
    cap:     { status: "SHIELD CALIBRATED", sub: "VIBRANIUM · STAR-SPANGLED", toast: "★  Captain on deck. Let's do the math." },
    thor:    { status: "STORMBREAKER BOUND", sub: "ASGARD · GOD OF THUNDER", toast: "⚡  Bring the thunder!" },
    hulk:    { status: "GAMMA LEVELS: SMASH", sub: "STRONGEST AVENGER", toast: "💥  HULK... CALCULATE!" },
    widow:   { status: "STEALTH PROTOCOL", sub: "RED ROOM · CLASSIFIED", toast: "🕷  Silent. Precise. Lethal arithmetic." },
    thanos:  { status: "GAUNTLET SYNCED", sub: "INEVITABLE · 6 / 6 STONES", toast: "💎  Perfectly balanced, as all things should be." }
  };

  function setHero(hero, announce = true) {
    if (!HEROES[hero]) hero = "ironman";
    document.body.dataset.hero = hero;
    $$(".hero-btn").forEach(b => b.classList.toggle("active", b.dataset.hero === hero));
    $("#statusLine").textContent = HEROES[hero].status;
    $("#heroName").textContent = HEROES[hero].sub;
    store.set("avc-hero", hero);
    if (announce) {
      document.body.classList.remove("theme-swap"); void document.body.offsetWidth;
      document.body.classList.add("theme-swap");
      setTimeout(() => document.body.classList.remove("theme-swap"), 750);
      toast(HEROES[hero].toast);
      Sound.whoosh();
      if (hero === "thor") lightning();
      FX.burstAt($("#calc"), 60);
    }
    refreshGlowColor();
  }

  let glowColor = "#4ff3ff", c1Color = "#d61f2c", c2Color = "#f5b301";
  function refreshGlowColor() {
    const cs = getComputedStyle(document.body);
    glowColor = cs.getPropertyValue("--glow").trim() || glowColor;
    c1Color = cs.getPropertyValue("--c1").trim() || c1Color;
    c2Color = cs.getPropertyValue("--c2").trim() || c2Color;
  }

  /* =======================================================
     BACKGROUND STARFIELD + MOUSE ENERGY TRAIL
     ======================================================= */
  const space = $("#space"), sctx = space.getContext("2d");
  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  const stars = [];
  let warp = 0; // extra speed after "assemble"
  const mouse = { x: -999, y: -999 };
  const trail = [];

  function resize() {
    W = innerWidth; H = innerHeight;
    [space, fxCanvas].forEach(cv => {
      cv.width = W * DPR; cv.height = H * DPR;
      cv.style.width = W + "px"; cv.style.height = H + "px";
      cv.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0);
    });
  }
  function makeStar(s = {}) {
    s.x = (Math.random() - 0.5) * W * 2;
    s.y = (Math.random() - 0.5) * H * 2;
    s.z = Math.random() * W;
    s.pz = s.z;
    return s;
  }
  function drawSpace() {
    sctx.fillStyle = "rgba(2,3,10,0.35)";
    sctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, speed = 0.6 + warp;
    for (const s of stars) {
      s.pz = s.z;
      s.z -= speed * 2;
      if (s.z < 1) { makeStar(s); s.z = W; s.pz = s.z; continue; }
      const sx = cx + (s.x / s.z) * 300, sy = cy + (s.y / s.z) * 300;
      const px = cx + (s.x / s.pz) * 300, py = cy + (s.y / s.pz) * 300;
      if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
      const r = Math.max(0.3, (1 - s.z / W) * 2.2);
      sctx.strokeStyle = `rgba(255,255,255,${Math.min(1, 1.2 - s.z / W)})`;
      sctx.lineWidth = r;
      sctx.beginPath(); sctx.moveTo(px, py); sctx.lineTo(sx, sy); sctx.stroke();
    }
    warp *= 0.96;

    // energy trail
    if (trail.length > 1) {
      sctx.save();
      sctx.globalCompositeOperation = "lighter";
      sctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i], k = i / trail.length;
        sctx.strokeStyle = glowColor;
        sctx.globalAlpha = k * 0.6;
        sctx.lineWidth = k * 6;
        sctx.shadowColor = glowColor; sctx.shadowBlur = 16;
        sctx.beginPath(); sctx.moveTo(a.x, a.y); sctx.lineTo(b.x, b.y); sctx.stroke();
      }
      sctx.restore();
    }
    for (const p of trail) p.life--;
    while (trail.length && trail[0].life <= 0) trail.shift();
  }
  addEventListener("pointermove", e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (e.pointerType === "mouse") trail.push({ x: e.clientX, y: e.clientY, life: 18 });
    if (trail.length > 30) trail.shift();
    tilt(e);
  });

  /* =======================================================
     FX CANVAS — particles, lightning, Thanos dust
     ======================================================= */
  const fxCanvas = $("#fx"), fctx = fxCanvas.getContext("2d");
  const FX = {
    parts: [],
    bolts: [],
    spawn(x, y, n, opts = {}) {
      if (reduceMotion) n = Math.min(n, 8);
      const colors = opts.colors || [glowColor, c1Color, c2Color, "#ffffff"];
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2, sp = (opts.speed || 6) * (0.3 + Math.random());
        this.parts.push({
          x, y,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (opts.lift || 0),
          life: 1, decay: 0.012 + Math.random() * 0.02,
          size: (opts.size || 3) * (0.5 + Math.random()),
          color: colors[(Math.random() * colors.length) | 0],
          grav: opts.grav ?? 0.08, drag: 0.97, kind: opts.kind || "spark"
        });
      }
    },
    burstAt(el, n = 40) {
      const r = el.getBoundingClientRect();
      this.spawn(r.left + r.width / 2, r.top + r.height / 2, n, { speed: 9 });
    },
    draw() {
      fctx.clearRect(0, 0, W, H);
      fctx.save();
      fctx.globalCompositeOperation = "lighter";
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        if (p.delay) { p.delay--; fctx.globalAlpha = 1; fctx.fillStyle = p.color; fctx.fillRect(p.x, p.y, p.size, p.size); continue; }
        p.vx *= p.drag; p.vy *= p.drag; p.vy += p.grav;
        if (p.kind === "dust") { p.vx += 0.06 + Math.random() * 0.05; p.vy -= 0.03; p.vx += (Math.random() - 0.5) * 0.3; }
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { this.parts.splice(i, 1); continue; }
        fctx.globalAlpha = p.life;
        fctx.fillStyle = p.color;
        if (p.kind === "dust") {
          fctx.fillRect(p.x, p.y, p.size, p.size);
        } else {
          fctx.shadowColor = p.color; fctx.shadowBlur = 12;
          fctx.beginPath(); fctx.arc(p.x, p.y, p.size * p.life + 0.3, 0, Math.PI * 2); fctx.fill();
        }
      }
      fctx.shadowBlur = 0;
      // lightning
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i];
        b.life -= 0.06;
        if (b.life <= 0) { this.bolts.splice(i, 1); continue; }
        const flick = Math.random() > 0.3 ? 1 : 0.3;
        for (const [w, col, blur] of [[7, glowColor, 30], [2.2, "#ffffff", 8]]) {
          fctx.globalAlpha = b.life * flick;
          fctx.strokeStyle = col; fctx.lineWidth = w; fctx.shadowColor = glowColor; fctx.shadowBlur = blur;
          fctx.lineJoin = "round";
          for (const path of b.paths) {
            fctx.beginPath(); fctx.moveTo(path[0].x, path[0].y);
            for (const pt of path) fctx.lineTo(pt.x, pt.y);
            fctx.stroke();
          }
        }
      }
      fctx.restore();
    }
  };

  function boltPath(x1, y1, x2, y2, disp) {
    let pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    for (let it = 0; it < 6; it++) {
      const next = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        next.push(a, { x: (a.x + b.x) / 2 + (Math.random() - 0.5) * disp, y: (a.y + b.y) / 2 + (Math.random() - 0.5) * disp * 0.4 });
      }
      next.push(pts[pts.length - 1]);
      pts = next; disp /= 1.8;
    }
    return pts;
  }
  function lightning(targetEl) {
    if (reduceMotion) return;
    const r = (targetEl || $("#calc")).getBoundingClientRect();
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    const paths = [];
    for (let k = 0; k < 3; k++) {
      const sx = Math.random() * W;
      const main = boltPath(sx, -10, tx + (Math.random() - 0.5) * 80, ty, 260);
      paths.push(main);
      // a branch
      const from = main[(main.length * (0.3 + Math.random() * 0.4)) | 0];
      paths.push(boltPath(from.x, from.y, from.x + (Math.random() - 0.5) * 300, from.y + 150 + Math.random() * 150, 120));
    }
    FX.bolts.push({ paths, life: 1 });
    Sound.zap();
    flash();
  }

  // Thanos snap: turn the display text into drifting dust
  function dustify(el) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const off = document.createElement("canvas");
    off.width = Math.ceil(r.width); off.height = Math.ceil(r.height);
    const o = off.getContext("2d");
    o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    o.textBaseline = "middle"; o.textAlign = "right";
    o.fillStyle = "#fff";
    o.fillText(el.textContent, off.width - 2, off.height / 2);
    let data;
    try { data = o.getImageData(0, 0, off.width, off.height).data; } catch { return; }
    const step = reduceMotion ? 6 : 2;
    const cols = ["#d9c7a0", "#b49b6c", "#7d6a4a", c2Color, "#ffffff"];
    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        if (data[(y * off.width + x) * 4 + 3] > 120) {
          FX.parts.push({
            x: r.left + x, y: r.top + y,
            vx: 0, vy: 0, life: 1, decay: 0.006 + Math.random() * 0.01,
            size: step, color: cols[(Math.random() * cols.length) | 0],
            grav: 0, drag: 0.99, kind: "dust",
            delay: ((off.width - x) / off.width) * 50 + Math.random() * 25 // dissolve right → left
          });
        }
      }
    }
  }

  function shockwave(x, y) {
    if (reduceMotion) return;
    ["", "s2"].forEach(cls => {
      const s = document.createElement("div");
      s.className = "shockwave " + cls;
      s.style.left = x + "px"; s.style.top = y + "px";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1200);
    });
  }
  function flash(type = "go") {
    const f = $("#flash");
    f.className = ""; void f.offsetWidth; f.className = type;
  }
  function shake() {
    if (reduceMotion) return;
    document.body.classList.remove("shake"); void document.body.offsetWidth;
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 500);
  }
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }
  function hearts() {
    for (let i = 0; i < 26; i++) {
      const h = document.createElement("div");
      h.className = "heart";
      h.textContent = ["❤", "💛", "❤️", "💖"][i % 4];
      h.style.left = Math.random() * 100 + "vw";
      h.style.top = 85 + Math.random() * 15 + "vh";
      h.style.setProperty("--r", (Math.random() * 80 - 40) + "deg");
      h.style.animationDelay = Math.random() * 0.8 + "s";
      h.style.fontSize = 18 + Math.random() * 26 + "px";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 4000);
    }
  }

  /* =======================================================
     3D TILT
     ======================================================= */
  const calcEl = $("#calc");
  function tilt(e) {
    if (reduceMotion || e.pointerType !== "mouse") return;
    const r = calcEl.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
    const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
    calcEl.style.setProperty("--tilt-y", (dx * 14).toFixed(2) + "deg");
    calcEl.style.setProperty("--tilt-x", (-dy * 14).toFixed(2) + "deg");
  }
  document.addEventListener("pointerleave", () => {
    calcEl.style.setProperty("--tilt-x", "0deg");
    calcEl.style.setProperty("--tilt-y", "0deg");
  });

  /* =======================================================
     CALCULATOR ENGINE
     ======================================================= */
  const MAX_DIGITS = 15;
  const SYM = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  const state = {
    current: "0",       // string being typed / shown
    previous: null,     // number stored before an operator
    operator: null,     // "+", "-", "*", "/"
    waiting: false,     // next digit starts a fresh number
    justEvaluated: false,
    locked: false       // during the Thanos snap animation
  };

  const resultEl = $("#result"), exprEl = $("#expr");

  function clean(n) {
    // kill float noise: 0.1 + 0.2 → 0.3
    return parseFloat(Number(n).toPrecision(12));
  }
  function toStr(n) {
    n = clean(n);
    if (Object.is(n, -0)) n = 0;
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e15 || a < 1e-9)) {
      return n.toExponential(8).replace(/\.?0+e/, "e");
    }
    return String(n);
  }
  function pretty(str) {
    // add thousands separators to the integer part, keep what the user typed after "."
    if (str === null || str === undefined) return "";
    str = String(str);
    if (/e/i.test(str)) return str;
    const neg = str.startsWith("-");
    if (neg) str = str.slice(1);
    const [int, dec] = str.split(".");
    const intFmt = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "−" : "") + intFmt + (dec !== undefined ? "." + dec : "");
  }
  function compute(a, op, b) {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/": return b === 0 ? null : a / b;
    }
    return b;
  }

  function render(fx = true) {
    const txt = pretty(state.current);
    resultEl.classList.remove("error", "dusting");
    resultEl.textContent = txt;
    // auto-shrink long numbers
    const len = txt.length;
    const size = len <= 8 ? 52 : len <= 11 ? 40 : len <= 14 ? 32 : len <= 18 ? 25 : 20;
    resultEl.style.setProperty("--rsize", size + "px");
    exprEl.innerHTML = state.operator && state.previous !== null
      ? `${pretty(toStr(state.previous))} <b style="color:var(--c2)">${SYM[state.operator]}</b>`
      : (state.lastExpr || "&nbsp;");
    $$(".key.op").forEach(k => k.classList.toggle("selected", state.waiting && k.dataset.op === state.operator));
    if (fx && !reduceMotion) {
      resultEl.classList.remove("flicker"); void resultEl.offsetWidth; resultEl.classList.add("flicker");
    }
  }

  function charge() {
    const r = $("#reactor");
    r.classList.add("charged");
    clearTimeout(charge.t);
    charge.t = setTimeout(() => r.classList.remove("charged"), 600);
  }

  function inputDigit(d) {
    if (state.justEvaluated || state.waiting) {
      state.current = d;
      state.waiting = false;
      if (state.justEvaluated) { state.justEvaluated = false; state.lastExpr = ""; }
    } else {
      const digits = state.current.replace(/[-.]/g, "").length;
      if (digits >= MAX_DIGITS) { glitch(); return; }
      state.current = state.current === "0" ? d : state.current === "-0" ? "-" + d : state.current + d;
    }
    render();
  }
  function inputDot() {
    if (state.justEvaluated || state.waiting) {
      state.current = "0."; state.waiting = false;
      if (state.justEvaluated) { state.justEvaluated = false; state.lastExpr = ""; }
    } else if (!state.current.includes(".")) {
      if (/e/.test(state.current)) return;
      state.current += ".";
    }
    render();
  }
  function setOperator(op) {
    const cur = parseFloat(state.current);
    if (state.operator && !state.waiting) {
      // chain: 2 + 3 × → shows 5 then multiplies
      const res = compute(state.previous, state.operator, cur);
      if (res === null) return thanosSnap();
      state.previous = clean(res);
      state.current = toStr(res);
    } else if (!state.operator || !state.waiting) {
      state.previous = cur;
    }
    state.operator = op;
    state.waiting = true;
    state.justEvaluated = false;
    state.lastExpr = "";
    render();
  }
  function equals(btn) {
    if (!state.operator) {
      // nothing to assemble — still give a little feedback
      if (btn) FX.burstAt(btn, 12);
      return;
    }
    const a = state.previous;
    const b = state.waiting ? state.previous : parseFloat(state.current);
    const res = compute(a, state.operator, b);
    if (res === null) return thanosSnap();

    const expr = `${pretty(toStr(a))} ${SYM[state.operator]} ${pretty(toStr(b))} =`;
    const out = toStr(res);
    addHistory(expr, out);

    state.current = out;
    state.previous = null;
    state.operator = null;
    state.waiting = false;
    state.justEvaluated = true;
    state.lastExpr = expr;
    render(false);

    assembleFX(btn);
    scramble(pretty(out));

    if (clean(res) === 3000) loveYou3000();
  }
  function clearAll(fx = true) {
    Object.assign(state, { current: "0", previous: null, operator: null, waiting: false, justEvaluated: false, lastExpr: "" });
    render();
    if (fx) {
      flash();
      FX.burstAt(resultEl, 24);
    }
  }
  function toggleSign() {
    if (state.waiting) { state.current = "0"; state.waiting = false; }
    if (state.current === "0") state.current = "-0";
    else if (state.current === "-0") state.current = "0";
    else state.current = state.current.startsWith("-") ? state.current.slice(1) : "-" + state.current;
    state.justEvaluated = false;
    render();
  }
  function percent() {
    const n = parseFloat(state.current);
    // with an operator pending, % means "percent of the previous number" (50 + 10% → 55)
    const v = state.operator && (state.operator === "+" || state.operator === "-") && state.previous !== null
      ? state.previous * n / 100
      : n / 100;
    state.current = toStr(v);
    state.waiting = false;
    render();
  }
  function backspace() {
    if (state.justEvaluated) { state.lastExpr = ""; state.justEvaluated = false; render(); return; }
    if (state.waiting) return;
    let s = state.current.slice(0, -1);
    if (s === "" || s === "-") s = "0";
    state.current = s;
    render();
  }
  function glitch() {
    resultEl.classList.remove("glitch"); void resultEl.offsetWidth; resultEl.classList.add("glitch");
    Sound.click(140);
  }

  // Result "materialises": digits scramble, then lock in
  function scramble(finalText) {
    if (reduceMotion) { resultEl.textContent = finalText; return; }
    const glyphs = "0123456789#%&$@▓▒░";
    let frame = 0;
    const total = 14;
    clearInterval(scramble.t);
    scramble.t = setInterval(() => {
      frame++;
      const lock = Math.floor((frame / total) * finalText.length);
      let s = "";
      for (let i = 0; i < finalText.length; i++) {
        const ch = finalText[i];
        s += i < lock || ch === "," || ch === "." || ch === "−" ? ch : glyphs[(Math.random() * glyphs.length) | 0];
      }
      resultEl.textContent = s;
      if (frame >= total) { clearInterval(scramble.t); resultEl.textContent = finalText; }
    }, 32);
  }

  function assembleFX(btn) {
    const r = (btn || $(".key.eq")).getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    FX.spawn(x, y, 90, { speed: 12, size: 3.5 });
    shockwave(x, y);
    shake();
    flash();
    warp = 14;
    Sound.boom();
    if (document.body.dataset.hero === "thor") setTimeout(() => lightning(resultEl), 120);
    if (document.body.dataset.hero === "hulk") setTimeout(() => FX.spawn(x, y, 60, { speed: 16, size: 5, grav: 0.3 }), 80);
  }

  // Divide by zero → the snap
  function thanosSnap() {
    state.locked = true;
    Sound.snap();
    flash("snap");
    dustify(resultEl);
    resultEl.classList.add("dusting");
    exprEl.innerHTML = '<span style="color:#e8b923">*snap*</span>';
    setTimeout(() => {
      resultEl.classList.remove("dusting");
      resultEl.classList.add("error");
      resultEl.textContent = "Perfectly balanced… ERROR: can't divide by zero";
      resultEl.style.setProperty("--rsize", "22px");
    }, 1400);
    setTimeout(() => {
      state.locked = false;
      clearAll(false);
      exprEl.innerHTML = "Universe restored";
    }, 3600);
    // Reset engine immediately so state is sane
    Object.assign(state, { current: "0", previous: null, operator: null, waiting: false, justEvaluated: false, lastExpr: "" });
    $$(".key.op").forEach(k => k.classList.remove("selected"));
  }

  function loveYou3000() {
    setTimeout(() => {
      hearts();
      toast("❤  I love you 3000  ❤");
      Sound.chime();
    }, 400);
  }

  /* =======================================================
     MISSION LOG (history) + INFINITY STONES
     ======================================================= */
  let history = store.get("avc-history", []);
  let stonesToastShown = false;
  function addHistory(expr, out) {
    history.unshift({ expr, out });
    history = history.slice(0, 10);
    store.set("avc-history", history);
    renderHistory();
    lightStones(true);
  }
  function renderHistory() {
    const ul = $("#logList");
    ul.innerHTML = "";
    if (!history.length) { ul.innerHTML = '<li class="empty">No missions yet.</li>'; return; }
    history.forEach(h => {
      const li = document.createElement("li");
      li.innerHTML = `${h.expr} <b>${pretty(h.out)}</b>`;
      li.title = "Use this result";
      li.addEventListener("click", () => {
        state.current = h.out;
        state.justEvaluated = false;
        if (!state.operator) state.waiting = false;
        else state.waiting = false;
        render();
        Sound.click(900);
      });
      ul.appendChild(li);
    });
  }
  function lightStones(announce) {
    const n = Math.min(6, history.length);
    $$(".stones i").forEach((s, i) => s.classList.toggle("lit", i < n));
    if (announce && n === 6 && !stonesToastShown && history.length === 6) {
      stonesToastShown = true;
      setTimeout(() => toast("💎  All six Infinity Stones collected!"), 700);
    }
  }

  /* =======================================================
     INPUT WIRING
     ======================================================= */
  function ripple(btn, x, y) {
    const r = btn.getBoundingClientRect();
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.left = (x ?? r.width / 2 + r.left) - r.left + "px";
    s.style.top = (y ?? r.height / 2 + r.top) - r.top + "px";
    btn.appendChild(s);
    setTimeout(() => s.remove(), 650);
  }

  function press(btn, x, y) {
    if (state.locked) return;
    Sound.init();
    ripple(btn, x, y);
    charge();
    const { num, op, action } = btn.dataset;
    if (num !== undefined) { Sound.click(500 + Number(num) * 45); inputDigit(num); return; }
    if (op) {
      Sound.whoosh();
      const r = btn.getBoundingClientRect();
      FX.spawn(r.left + r.width / 2, r.top + r.height / 2, 16, { speed: 5 });
      setOperator(op);
      return;
    }
    switch (action) {
      case "dot": Sound.click(1100); inputDot(); break;
      case "clear": Sound.snap(); clearAll(); break;
      case "sign": Sound.click(700); toggleSign(); break;
      case "percent": Sound.click(760); percent(); break;
      case "back": Sound.click(300); backspace(); break;
      case "equals": equals(btn); break;
    }
  }

  $("#keys").addEventListener("click", e => {
    const btn = e.target.closest(".key");
    if (!btn) return;
    press(btn, e.clientX || undefined, e.clientY || undefined);
  });

  const KEYMAP = {
    "+": '[data-op="+"]', "-": '[data-op="-"]', "*": '[data-op="*"]', "x": '[data-op="*"]', "/": '[data-op="/"]',
    "Enter": '[data-action="equals"]', "=": '[data-action="equals"]',
    "Backspace": '[data-action="back"]', "Delete": '[data-action="clear"]', "Escape": '[data-action="clear"]',
    ".": '[data-action="dot"]', ",": '[data-action="dot"]', "%": '[data-action="percent"]'
  };
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$("#intro").classList.contains("done")) { endIntro(); return; }
    const sel = /^\d$/.test(e.key) ? `[data-num="${e.key}"]` : KEYMAP[e.key];
    if (!sel) return;
    const btn = $(".keys " + sel);
    if (!btn) return;
    e.preventDefault();
    btn.classList.add("pressed");
    setTimeout(() => btn.classList.remove("pressed"), 130);
    press(btn);
  });

  // Hero buttons
  $$(".hero-btn").forEach(b => b.addEventListener("click", () => { Sound.init(); setHero(b.dataset.hero); }));

  // Tools
  const muteBtn = $("#muteBtn");
  function syncMute() { muteBtn.textContent = Sound.muted ? "🔇" : "🔊"; muteBtn.classList.toggle("on", !Sound.muted); }
  muteBtn.addEventListener("click", () => {
    Sound.muted = !Sound.muted;
    store.set("avc-muted", Sound.muted);
    syncMute();
    if (!Sound.muted) Sound.chime();
  });
  $("#historyBtn").addEventListener("click", () => {
    const open = $("#log").classList.toggle("open");
    $("#historyBtn").classList.toggle("on", open);
    Sound.whoosh();
  });
  $("#logClear").addEventListener("click", () => {
    history = []; store.set("avc-history", history);
    renderHistory(); lightStones(false);
    stonesToastShown = false;
    Sound.snap();
  });

  /* =======================================================
     INTRO BOOT SEQUENCE
     ======================================================= */
  const BOOT = [
    "> INITIALISING S.H.I.E.L.D. MATH PROTOCOL ......... OK",
    "> ARC REACTOR OUTPUT ............................ 3 GJ/s",
    "> LOADING OPERATORS [ + ] [ − ] [ × ] [ ÷ ] ......... OK",
    "> CALIBRATING VIBRANIUM KEYPAD .................... OK",
    "> SCANNING FOR INFINITY STONES .................. 0 / 6",
    "> ALL SYSTEMS NOMINAL. AVENGERS..."
  ];
  let introTimers = [];
  function runIntro() {
    const pre = $("#bootText");
    let line = 0, ch = 0, out = "";
    const typer = setInterval(() => {
      if (line >= BOOT.length) { clearInterval(typer); return; }
      out += BOOT[line][ch++] || "";
      if (ch > BOOT[line].length) { out += "\n"; line++; ch = 0; }
      pre.textContent = out;
    }, 9);
    introTimers.push(() => clearInterval(typer));
    const t1 = setTimeout(() => { $("#intro").classList.add("slam"); Sound.boom(); }, 1500);
    const t2 = setTimeout(endIntro, 3400);
    introTimers.push(() => clearTimeout(t1), () => clearTimeout(t2));
  }
  function endIntro() {
    const intro = $("#intro");
    if (intro.classList.contains("done")) return;
    introTimers.forEach(f => f());
    intro.classList.add("done");
    warp = 22;
    setTimeout(() => FX.burstAt(calcEl, 80), 300);
  }
  $("#skipIntro").addEventListener("click", e => { e.stopPropagation(); Sound.init(); endIntro(); });
  $("#intro").addEventListener("click", () => { Sound.init(); endIntro(); });

  /* =======================================================
     BOOT
     ======================================================= */
  function loop() {
    drawSpace();
    FX.draw();
    requestAnimationFrame(loop);
  }

  resize();
  addEventListener("resize", resize);
  for (let i = 0; i < (reduceMotion ? 120 : 380); i++) stars.push(makeStar());

  setHero(store.get("avc-hero", "ironman"), false);
  syncMute();
  renderHistory();
  lightStones(false);
  render(false);
  if (reduceMotion) endIntro(); else runIntro();
  loop();

  // expose for console testing
  window.AvengersCalc = { state, compute, toStr, pretty };
})();

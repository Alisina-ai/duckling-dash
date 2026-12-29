(() => {
  'use strict';

  // Duckling Dash: a single-screen rope puzzle using the supplied artwork
  // and an original obstacle arrangement tuned for a taut neck.
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = 360, H = 640, TAU = Math.PI * 2;
  const ROOT = { x: 65, y: 151 };
  const HOME = { x: 79, y: 124 };
  const HEAD = 14, NECK = 7.5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const point = (x, y) => ({ x, y });
  const rect = (x, y, w, h, crate = false) => ({ x, y, w, h, crate });
  const C = {
    sky: '#a6e5f5', ink: '#24465b', yellow: '#ffdf3f',
    light: '#fff18a', dark: '#ad681f', red: '#f04458',
    mortar: '#ffdab1', brick: '#913d30', white: '#fffef4'
  };

  const walls = [
    rect(0, 176, 120, 100),
    rect(0, 276, 120, 30),
    rect(0, 306, 14, 86),
    rect(0, 392, 120, 38)
  ];
  const crates = [rect(244, 196, 36, 36, true), rect(244, 302, 36, 36, true)];
  const solids = [...walls, ...crates];
  const saws = [{ x: 148, y: 257, r: 22 }, { x: 148, y: 386, r: 22 }];
  const pool = rect(14, 306, 106, 86);
  const goal = point(67, 348);

  // The collision hull is expanded by the rope radius. Its convex vertices
  // are the only possible bends; no sampled finger history forms the neck.
  const hulls = solids.map(b => ({
    l: b.x - NECK, t: b.y - NECK,
    r: b.x + b.w + NECK, b: b.y + b.h + NECK, owner: b
  }));
  const corners = [];
  for (const b of hulls) {
    for (const x of [b.l, b.r]) for (const y of [b.t, b.b]) {
      if (x < 0 || x > W) continue;
      if (hulls.some(q => q !== b && x > q.l - 0.001 && x < q.r + 0.001 && y > q.t - 0.001 && y < q.b + 0.001)) continue;
      corners.push({ x, y, owner: b.owner });
    }
  }

  let scale = 1, ox = 0, oy = 0, dpr = 1;
  let hudScale = 1, hudW = W, hudH = H;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    hudScale = Math.max(0.001, Math.min(r.width / W, r.height / H));
    hudW = r.width / hudScale;
    hudH = r.height / hudScale;

    // Fit the puzzle independently of the screen-anchored HUD.
    const fieldTop = 101, fieldBottom = 433;
    const fieldHeight = fieldBottom - fieldTop;
    const topLimit = 64 * hudScale;
    const bottomLimit = r.height - 184 * hudScale;
    scale = Math.max(0.001, Math.min(r.width * 0.92 / 300, (bottomLimit - topLimit) / fieldHeight));
    ox = 0;
    oy = clamp(r.height * 0.45 - (fieldTop + fieldBottom) * scale / 2,
      topLimit - fieldTop * scale, bottomLimit - fieldBottom * scale);
  }
  function toScreen(x, y) {
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ox + x * scale, y: r.top + oy + y * scale };
  }
  function logical(e) {
    const r = canvas.getBoundingClientRect();
    return point((e.clientX - r.left - ox) / scale, (e.clientY - r.top - oy) / scale);
  }
  function hudPoint(e) {
    const r = canvas.getBoundingClientRect();
    return point((e.clientX - r.left) / hudScale, (e.clientY - r.top) / hudScale);
  }
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  resize();

  function read(key, fallback) {
    try { return localStorage.getItem('duckling-dash-' + key) ?? fallback; }
    catch (_) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('duckling-dash-' + key, String(value)); }
    catch (_) {}
  }
  let soundOn = read('sound', '1') !== '0';
  let audio = null;
  function wakeAudio() {
    if (!soundOn) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!audio && Audio) audio = new Audio();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    } catch (_) {}
  }
  function tone(from, to, duration, volume = 0.045, type = 'sine', delay = 0) {
    if (!audio || !soundOn) return;
    try {
      const t = audio.currentTime + delay;
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(t); osc.stop(t + duration + 0.02);
    } catch (_) {}
  }
  function sfx(name) {
    switch (name) {
      case 'grab': tone(420, 850, 0.12); break;
      case 'stretch': tone(490 + Math.random() * 100, 760, 0.08, 0.014); break;
      case 'return': tone(530, 180, 0.2, 0.03); break;
      case 'hit':
        tone(210, 40, 0.25, 0.075, 'sawtooth');
        tone(360, 80, 0.3, 0.04, 'triangle'); break;
      case 'sad':
        tone(390, 270, 0.2, 0.04, 'triangle');
        tone(270, 145, 0.34, 0.04, 'triangle', 0.15); break;
      case 'chomp':
        tone(260, 65, 0.09, 0.08, 'triangle');
        tone(550, 930, 0.14, 0.04, 'sine', 0.08); break;
      case 'win':
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, f * 1.012, 0.25, 0.04, 'triangle', i * 0.095)); break;
      default: tone(410, 650, 0.1);
    }
  }

  let state = 'idle', outcome = '', timer = 0, time = 0;
  let head = { ...HOME }, target = { ...HOME }, wraps = [];
  let direction = 0, pointer = null, lastPointer = null;
  let pressed = '', buttonPointer = null;
  let lastStretch = -1, particles = [], drain = 0;
  let rewindSpeed = 0, settling = false;
  let hintTime = read('rope-hint', '0') === '1' ? 0 : 5;
  let lastFrame = performance.now();
  const anchor = () => wraps.length ? wraps[wraps.length - 1] : ROOT;
  const rope = () => [ROOT, ...wraps, head];

  function segmentDistanceSq(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = dx * dx + dy * dy;
    const t = len ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len, 0, 1) : 0;
    return (p.x - a.x - dx * t) ** 2 + (p.y - a.y - dy * t) ** 2;
  }

  // Open-interior slab test: touching a face or following one is valid.
  function through(a, b, h) {
    let lo = 0, hi = 1;
    for (const [p, d, min, max] of [
      [a.x, b.x - a.x, h.l + 0.00001, h.r - 0.00001],
      [a.y, b.y - a.y, h.t + 0.00001, h.b - 0.00001]
    ]) {
      if (Math.abs(d) < 1e-10) {
        if (p <= min || p >= max) return false;
      } else {
        let u = (min - p) / d, v = (max - p) / d;
        if (u > v) [u, v] = [v, u];
        lo = Math.max(lo, u); hi = Math.min(hi, v);
        if (lo >= hi) return false;
      }
    }
    return hi > 0 && lo < 1;
  }
  const clear = (a, b) => !hulls.some(h => through(a, b, h));

  function fitHead(p) {
    const q = point(clamp(p.x, HEAD + 2, W - HEAD - 2), clamp(p.y, 68, H - 24));
    for (let k = 0; k < 3; k++) {
      for (const b of solids) {
        const x = clamp(q.x, b.x, b.x + b.w), y = clamp(q.y, b.y, b.y + b.h);
        const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy);
        if (d < HEAD && d > 0.000001) {
          q.x = x + dx * HEAD / d; q.y = y + dy * HEAD / d;
        } else if (d <= 0.000001) {
          const sides = [
            [q.x - b.x, b.x - HEAD, q.y], [b.x + b.w - q.x, b.x + b.w + HEAD, q.y],
            [q.y - b.y, q.x, b.y - HEAD], [b.y + b.h - q.y, q.x, b.y + b.h + HEAD]
          ].sort((a, b) => a[0] - b[0]);
          q.x = sides[0][1]; q.y = sides[0][2];
        }
      }
      q.x = clamp(q.x, HEAD + 2, W - HEAD - 2);
      q.y = clamp(q.y, 68, H - 24);
    }
    return q;
  }

  // Resolve each small swept triangle from the current anchor to the old
  // and new head. The first corner crossed becomes a winding-aware pivot.
  function updateWraps(old, next) {
    let sweepStart = old;
    for (let pass = 0; pass < 32; pass++) {
      const a = anchor();
      if (wraps.length) {
        const prev = wraps.length > 1 ? wraps[wraps.length - 2] : ROOT;
        const side = cross(prev, a, next) * a.sign;
        const forward = (a.x - prev.x) * (next.x - a.x) + (a.y - prev.y) * (next.y - a.y);
        if (side <= 0.00001 && forward >= -0.00001 && clear(prev, next)) {
          wraps.pop();
          sweepStart = a;
          continue;
        }
      }
      if (clear(a, next)) return true;
      const turn = cross(a, sweepStart, next);
      const sign = Math.sign(turn);
      let best = null, bestAngle = Infinity, bestDistance = Infinity;
      for (const c of corners) {
        const d = dist(a, c);
        if (d < 0.001 || !clear(a, c)) continue;
        if (wraps.length > 1 && dist(c, wraps[wraps.length - 2]) < 0.001) continue;
        const startSide = cross(a, sweepStart, c) * sign;
        const endSide = cross(a, c, next) * sign;
        const outerSide = cross(sweepStart, next, c) * sign;
        if (!sign || startSide < -0.001 || endSide < -0.001 || outerSide < -0.001) continue;
        const dot = (sweepStart.x - a.x) * (c.x - a.x) + (sweepStart.y - a.y) * (c.y - a.y);
        const angle = Math.atan2(Math.abs(cross(a, sweepStart, c)), dot);
        if (angle < bestAngle - 1e-7 || (Math.abs(angle - bestAngle) < 1e-7 && d < bestDistance)) {
          best = c; bestAngle = angle; bestDistance = d;
        }
      }
      if (!best) {
        // Handle exact tangencies and two corners crossing in one substep.
        let cost = Infinity;
        for (const c of corners) {
          if (dist(a, c) < 0.001 || !clear(a, c) || !clear(c, next)) continue;
          const bend = cross(a, c, next);
          if (sign && bend * sign < -0.001) continue;
          const v = dist(a, c) + dist(c, next);
          if (v < cost && v <= dist(a, old) + dist(old, next) + 0.1) {
            cost = v; best = c;
          }
        }
      }
      if (!best) return false;
      const winding = Math.sign(cross(a, best, next)) || sign;
      if (!winding) return false;
      const vx = best.x - a.x, vy = best.y - a.y;
      const denom = vx * vx + vy * vy;
      const t = Math.max(1, ((sweepStart.x - a.x) * vx + (sweepStart.y - a.y) * vy) / denom);
      sweepStart = point(a.x + vx * t, a.y + vy * t);
      wraps.push({ ...best, sign: winding });
    }
    return false;
  }

  function hitsSaw(old) {
    const path = rope();
    for (const s of saws) {
      if (segmentDistanceSq(s, old, head) <= (s.r + HEAD) ** 2) return true;
      for (let i = 1; i < path.length; i++) {
        if (segmentDistanceSq(s, path[i - 1], path[i]) <= (s.r + NECK) ** 2) return true;
      }
    }
    return false;
  }
  function detach() {
    const id = pointer;
    pointer = null; lastPointer = null;
    if (id !== null) {
      try { if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id); } catch (_) {}
    }
  }
  function reset() {
    detach();
    state = 'idle'; outcome = ''; timer = 0; wraps = [];
    head = { ...HOME }; target = { ...HOME }; direction = 0;
    drain = 0; particles = []; settling = false;
  }
  function lose() {
    detach(); state = 'hit'; outcome = 'lose'; timer = 0;
    sfx('hit'); burst(head.x, head.y, 'spark', 14);
  }
  function win() {
    detach(); state = 'chomp'; outcome = 'win'; timer = 0;
    direction = Math.PI; sfx('chomp');
    burst(head.x - 12, head.y, 'heart', 9);
    burst(head.x - 12, head.y, 'star', 12);
  }
  function advance(destination) {
    if (state !== 'drag') return;
    const start = { ...head };
    const dx = destination.x - start.x, dy = destination.y - start.y;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 1.25));
    for (let i = 1; i <= n && state === 'drag'; i++) {
      const old = head;
      const next = fitHead(point(old.x + dx / n, old.y + dy / n));
      if (dist(old, next) < 0.0001) continue;
      const backup = wraps.slice();
      if (!updateWraps(old, next)) { wraps = backup; break; }
      direction = Math.atan2(next.y - old.y, next.x - old.x);
      head = next;
      if (hitsSaw(old)) { lose(); break; }
      if (head.x <= pool.x + pool.w - 6 && head.x >= pool.x &&
          head.y >= pool.y + HEAD && head.y <= pool.y + pool.h - HEAD) {
        win(); break;
      }
    }
    if (state === 'drag' && time - lastStretch > 0.19 && dist(start, head) > 0.8) {
      sfx('stretch'); lastStretch = time;
    }
  }
  function beginRewind() {
    detach(); state = 'rewind'; timer = 0; settling = false;
    const p = rope();
    let length = 0;
    for (let i = 1; i < p.length; i++) length += dist(p[i - 1], p[i]);
    rewindSpeed = Math.max(390, length / (outcome === 'lose' ? 0.3 : 0.48));
    if (!outcome) sfx('return');
  }
  function rewind(dt) {
    let remaining = dt * rewindSpeed;
    while (remaining > 0 && state === 'rewind') {
      const a = settling ? HOME : anchor();
      const d = dist(head, a);
      if (d > remaining) {
        const f = remaining / d;
        direction = Math.atan2(a.y - head.y, a.x - head.x);
        head = point(mix(head.x, a.x, f), mix(head.y, a.y, f));
        return;
      }
      head = point(a.x, a.y); remaining -= d;
      if (wraps.length) { wraps.pop(); continue; }
      if (!settling) { settling = true; continue; }
      head = { ...HOME }; target = { ...HOME }; direction = 0;
      timer = 0; state = outcome ? 'result' : 'idle';
      if (outcome === 'win') {
        sfx('win');
        for (let i = 0; i < 7; i++) burst(20 + i * 53, 265 + Math.random() * 100, 'confetti', 19);
      } else if (outcome === 'lose') sfx('sad');
    }
  }

  function burst(x, y, kind, count) {
    const colors = ['#ffdf3f', '#ff5878', '#48d9a7', '#fffef4', '#ff9244', '#8e73ee', '#389cf5'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, conf = kind === 'confetti';
      const speed = 35 + Math.random() * (conf ? 200 : 85);
      const life = conf ? 1.6 + Math.random() * 1.4 : 0.4 + Math.random() * 0.6;
      particles.push({ x, y, kind, life, max: life, size: 3 + Math.random() * 5,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - (conf ? 155 : 50),
        spin: Math.random() * TAU, color: colors[Math.floor(Math.random() * colors.length)] });
    }
  }
  function update(dt) {
    time += dt; timer += dt; hintTime = Math.max(0, hintTime - dt);
    if (state === 'drag') {
      const f = 1 - Math.exp(-38 * dt);
      advance(point(mix(head.x, target.x, f), mix(head.y, target.y, f)));
    } else if (state === 'hit' && timer >= 0.18) beginRewind();
    else if (state === 'chomp' && timer >= 0.3) beginRewind();
    else if (state === 'rewind') rewind(dt);
    else if (state === 'result' && outcome === 'lose' && timer >= 1.05) reset();
    if (outcome === 'win') drain = Math.min(1, drain + dt * 1.8);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.kind === 'heart' ? 35 : p.kind === 'confetti' ? 300 : 155) * dt;
      p.spin += dt * 5;
    }
  }

  // Procedural canvas artwork.
  function paint(fill, stroke, width = 2) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function rounded(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function box(x, y, w, h, r, fill, stroke, width) {
    rounded(x, y, w, h, r); paint(fill, stroke, width);
  }
  function ellipse(x, y, rx, ry, fill, stroke, width = 2, rotation = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rotation, 0, TAU); paint(fill, stroke, width);
  }
  function circle(x, y, r, fill, stroke, width) { ellipse(x, y, r, r, fill, stroke, width); }
  function line(p, color, width = 2) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    paint(null, color, width);
  }
  function polygon(p, fill, stroke, width = 2) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath(); paint(fill, stroke, width);
  }
  function arc(x, y, r, a, b, color, width = 2) {
    ctx.beginPath(); ctx.arc(x, y, r, a, b); paint(null, color, width);
  }
  function text(value, x, y, size, fill = C.ink, weight = 900, stroke = null, sw = 3) {
    ctx.font = `${weight} ${size}px 'Trebuchet MS',Arial,sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(value, x, y); }
    ctx.fillStyle = fill; ctx.fillText(value, x, y);
  }
  function star(x, y, r, color, rotation = 0) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = rotation - Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? r * 0.45 : r;
      p.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    }
    polygon(p, color);
  }
  function heart(x, y, size) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 10, size / 10);
    ctx.beginPath(); ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-17, -3, -7, -14, 0, -6);
    ctx.bezierCurveTo(7, -14, 17, -3, 0, 8);
    paint('#ff5e80'); ctx.restore();
  }
  function drop(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y - s);
    ctx.bezierCurveTo(x + s, y, x + s * 0.65, y + s, x, y + s);
    ctx.bezierCurveTo(x - s * 0.65, y + s, x - s, y, x, y - s);
    paint('#53c9ff', '#248abd', 1); circle(x - s * 0.2, y, s * 0.19, '#e9fbff');
  }
  function wall(b) {
    const { x, y, w, h } = b;
    const rows = Math.max(2, Math.round(h / 19)), rh = (h - 2) / rows, bw = 36;
    const palette = ['#e9583d', '#f26a43', '#df4f37', '#ef5c3b', '#f47448', '#e55339'];
    box(x, y, w, h, 2, C.mortar, C.brick, 2);
    ctx.save(); rounded(x + 1, y + 1, w - 2, h - 2, 1); ctx.clip();
    for (let row = 0; row < rows; row++) {
      const by = y + 1 + row * rh;
      for (let col = 0; col <= Math.ceil(w / bw) + 1; col++) {
        const bx = x + col * bw - (row % 2 ? bw / 2 : 0);
        const seed = Math.abs(col * 13 + row * 17 + Math.floor(y * 0.2));
        box(bx + 1, by + 1, bw - 2, rh - 2, 2, palette[seed % palette.length]);
        line([bx + 3, by + 3, bx + bw - 4, by + 3], '#ffa27c', 1.4);
        line([bx + 3, by + rh - 3, bx + bw - 3, by + rh - 3], '#c74430', 1.4);
        if (seed % 3 === 0) {
          ellipse(bx + 9 + seed % 9, by + rh * 0.56, 2.3, 0.9, '#b64832');
          circle(bx + 22, by + rh * 0.61, 0.8, '#b64832');
        }
      }
    }
    ctx.restore(); box(x, y, w, h, 2, null, C.brick, 2);
    line([x + 2, y + 1.5, x + w - 2, y + 1.5], '#ffac80', 1.2);
  }
  function drawCrate(b) {
    const { x, y, w, h } = b;
    if (wraps.some(p => p.owner === b)) {
      ctx.save(); ctx.shadowColor = '#fff000'; ctx.shadowBlur = 15 * scale * dpr;
      box(x - 3.5, y - 3.5, w + 7, h + 7, 6, '#ffe72f', '#fff62f', 5);
      ctx.restore();
    }
    box(x, y + 2, w, h, 4, '#a16f43');
    box(x, y, w, h, 4, '#e68b38', '#854d32', 2.4);
    for (let i = 0; i < 4; i++) {
      const px = x + 4 + i * (w - 8) / 4;
      box(px, y + 4, (w - 8) / 4 - 1, h - 8, 1, i % 2 ? '#f5a34b' : '#db8139');
      line([px + 2, y + 7, px + 2, y + h - 7], '#bf7038', 0.9);
    }
    for (const [color, width] of [['#99562e', 7], ['#ffbf68', 4.5]]) {
      line([x + 5, y + 5, x + w - 5, y + h - 5], color, width);
      line([x + 5, y + h - 5, x + w - 5, y + 5], color, width);
    }
    box(x + 2, y + 2, w - 4, h - 4, 2, null, '#ffca7b', 2.5);
    for (const px of [x + 5, x + w - 5]) for (const py of [y + 5, y + h - 5]) {
      circle(px, py, 1.5, '#835332'); circle(px - 0.4, py - 0.4, 0.5, '#ead0a3');
    }
  }
  function saw(s, index) {
    const { x, y, r } = s;
    ctx.save(); ctx.translate(x, y);
    circle(1, 3, r * 0.82, 'rgba(47,83,109,.2)');
    ctx.rotate(time * (index ? -3.7 : 3.7));
    const p = [];
    for (let i = 0; i < 14; i++) {
      for (const [f, m] of [[0, 0.73], [0.16, 1], [0.34, 0.98], [0.82, 0.74]]) {
        const a = (i + f) * TAU / 14;
        p.push(Math.cos(a) * r * m, Math.sin(a) * r * m);
      }
    }
    polygon(p, '#e7e4fa', '#51476e', 1.7);
    circle(0, 0, r * 0.74, '#a49aba', '#64597f', 1.4);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      circle(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.1, '#625777');
    }
    circle(0, 0, r * 0.34, '#78678f', '#4d4363', 1.5);
    circle(0, 0, r * 0.16, '#f5eef9', '#54486e', 1);
    ctx.restore(); arc(x, y, r * 0.71, 3.6, 5.2, '#edeafa', 1.7);
  }
  function fish(x, y, s = 1) {
    ctx.save(); ctx.translate(x, y + Math.sin(time * 3.7) * 1.8 * s); ctx.scale(s, s);
    const wiggle = Math.sin(time * 8) * 2.2;
    polygon([8, -2, 19, -9 + wiggle, 17, 0, 19, 9 + wiggle, 7, 3], '#ff9136', '#ad5529', 1.7);
    polygon([-2, -6, 4, -12, 7, -5], '#ffb349', '#ad5529', 1.4);
    ellipse(-1, 0, 13, 9, '#ff993a', '#ad5529', 1.8);
    ellipse(-2, 3.5, 9, 3.4, '#ffd575'); arc(1, -1, 5.3, -1.1, 1, '#ffe299', 2.4);
    ellipse(-7, -2, 3.4, 3.9, '#fff'); circle(-8, -2, 2, C.ink); circle(-8.5, -2.7, 0.7, '#fff');
    arc(-12, 1.5, 2.5, -0.5, 1.3, '#9d4929', 1); ctx.restore();
  }
  function water() {
    const { x, y, w, h } = pool;
    const top = y + h * drain;
    if (drain < 1) {
      ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, y + h - top); ctx.clip();
      box(x, y, w, h, 0, '#47bdec');
      box(x + 3, y + 3, w - 6, h - 6, 6, '#65dafa');
      for (let j = 0; j < 7; j++) {
        const p = [];
        for (let i = 0; i <= w; i += 2) p.push(x + i, y + 6 + j * 13 + Math.sin(i * 0.16 + time * 2 + j) * 1.8);
        line(p, j % 2 ? '#52bde8' : '#a3eaff', 2);
      }
      for (let i = 0; i < 5; i++) {
        const f = (time * 0.38 + i * 0.21) % 1;
        circle(31 + (i % 2) * 12 + Math.sin(f * 6 + i) * 3, y + h - f * h, 3 - f * 1.6, null, '#effcff', 1.2);
      }
      line([x, top + 2, x + w, top + 2], '#eaffff', 2.5); ctx.restore();
    }
    if (outcome !== 'win') fish(goal.x, goal.y, 1.23);
    else if (state === 'chomp') {
      const f = clamp(timer / 0.24, 0, 1);
      if (f < 1) fish(mix(goal.x, head.x - 13, f), mix(goal.y, head.y + 5, f), 1.23 * (1 - f));
    }
  }
  function duckBody() {
    ctx.save(); ctx.translate(56, 157);
    ellipse(-2, 19, 26, 4, 'rgba(39,102,98,.24)');
    ellipse(-9, 16, 9, 3.1, '#f79035', '#a85d25', 1.5);
    ellipse(10, 16, 9, 3.1, '#f79035', '#a85d25', 1.5);
    polygon([-16, -3, -30, -10, -26, 1, -31, 4, -17, 9], C.yellow, C.dark, 2);
    ellipse(0, 0, 25, 17, C.yellow, C.dark, 2.4); ellipse(3, 7, 17, 7, '#fff079');
    ctx.beginPath(); ctx.moveTo(4, -3);
    ctx.bezierCurveTo(-7, -12, -23, -4, -17, 5);
    ctx.bezierCurveTo(-11, 14, 5, 9, 9, 1); ctx.quadraticCurveTo(8, -2, 4, -3);
    paint('#f7c831', '#c78a27', 1.6); arc(-6, 0, 8, 0.8, 2.3, '#ffe77a', 1.6);
    ctx.restore();
  }
  function duckHead(mood) {
    ctx.save(); ctx.translate(head.x, head.y);
    const angle = state === 'idle' || state === 'result' ? 0 : direction;
    if (Math.cos(angle) < -0.05) ctx.scale(-1, 1);
    ctx.rotate(clamp(Math.atan2(Math.sin(angle), Math.abs(Math.cos(angle))) * 0.63, -0.87, 0.87));
    const hit = mood === 'hit', fill = hit ? '#ff6670' : C.yellow, outline = hit ? '#b02b40' : C.dark;
    ctx.beginPath(); ctx.moveTo(-8, -12); ctx.quadraticCurveTo(-14, -21, -4, -16);
    ctx.quadraticCurveTo(-4, -23, 2, -15); ctx.lineTo(3, -11); paint(fill, outline, 1.8);
    ellipse(0, 0, 16.2, 15.2, fill, outline, 2.5);
    ellipse(-5.7, -8.1, 5.5, 2.5, hit ? '#ffabb0' : '#fff397', null, 0, -0.35);
    const open = state === 'chomp' ? 5 * Math.sin(clamp(timer / 0.3, 0, 1) * Math.PI) : 0;
    ctx.beginPath(); ctx.moveTo(8, 3); ctx.quadraticCurveTo(16, 2 - open, 22, 5 - open);
    ctx.quadraticCurveTo(24, 9 - open, 11, 8); ctx.quadraticCurveTo(8, 7, 8, 3);
    paint('#ff9c38', '#ad5828', 1.5);
    ctx.beginPath(); ctx.moveTo(10, 7); ctx.quadraticCurveTo(18, 8 + open, 20, 7 + open);
    ctx.quadraticCurveTo(17, 13 + open, 9, 9); paint('#f87d30', '#ad5828', 1.3);
    if (mood === 'sad') {
      line([-1, -3, 5, -1, 9, -4], C.ink, 2.1); arc(3, -4, 5, 3.8, 5.3, C.ink, 1.6);
    } else if (mood === 'happy') arc(4, -1, 4, Math.PI, TAU, C.ink, 2.4);
    else if (hit) {
      line([0, -6, 7, 0], C.ink, 2.2); line([7, -6, 0, 0], C.ink, 2.2);
    } else if (Math.sin(time * 2.2) > 0.992) line([0, -2, 7, -2], C.ink, 2);
    else {
      ellipse(4, -3.7, 4.2, 5.4, '#fffef5', C.ink, 1.1);
      ellipse(5, -3.2, 2.6, 3.8, C.ink); circle(5.8, -4.8, 1.05, '#fff');
    }
    ellipse(-3, 4, 4.3, 2.2, hit ? '#f38e98' : '#f6ac56');
    ctx.restore();
    if (mood === 'sad') for (let i = 0; i < 4; i++) {
      const f = (time * 1.7 + i / 4) % 1;
      drop(head.x + 4 - f * 9, head.y + 3 + f * 30, 3.8 - f * 1.5);
    }
  }
  function drawDuck() {
    duckBody();
    const red = outcome === 'lose' && state !== 'result';
    const p = rope().flatMap(q => [q.x, q.y]);
    line(p, red ? '#b52d45' : C.dark, NECK * 2);
    line(p, red ? '#ff4359' : C.yellow, NECK * 2 - 3.6);
    line(p.map(v => v - 1.8), red ? '#ff98a1' : '#ffef87', 2.5);
    if (state === 'hit' && Math.floor(timer * 25) % 2 === 0) line(p, '#ff99a3', 7);
    const mood = red ? 'hit' : outcome === 'win' ? 'happy' : outcome === 'lose' ? 'sad' : 'normal';
    duckHead(mood);
  }
  function drawParticles() {
    for (const p of particles) {
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2);
      if (p.kind === 'heart') heart(p.x, p.y, p.size);
      else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y); ctx.rotate(p.spin);
        box(-p.size / 2, -2, p.size, 4, 1, p.color);
      } else star(p.x, p.y, p.size, p.kind === 'spark' ? '#fff6c4' : '#ffdf3f', p.spin);
      ctx.restore();
    }
  }
  function icon(id, x, y) {
    const yy = y + (pressed === id ? 2 : 0);
    circle(x, y + 3, 18, '#65b4cc', C.ink, 2);
    circle(x, yy, 18, C.white, C.ink, 2);
    ctx.save(); ctx.translate(x, yy);
    if (id === 'restart') {
      arc(0, 1, 8.8, -2.5, 2.7, C.ink, 3);
      polygon([-10, -10, -11, 0, -2, -4], C.ink);
    } else {
      polygon([-11, -4, -6, -4, 0, -9, 0, 9, -6, 4, -11, 4], C.ink);
      if (soundOn) {
        arc(0, 0, 6.5, -0.8, 0.8, C.ink, 2.3); arc(0, 0, 11, -0.85, 0.85, C.ink, 2.3);
      } else {
        line([4, -4, 11, 4], C.red, 2.5); line([11, -4, 4, 4], C.red, 2.5);
      }
    }
    ctx.restore();
  }
  function ui() {
    icon('restart', 28, 30); icon('sound', 75, 30);
    ctx.save(); ctx.translate(hudW - 48, 32); ctx.rotate(-0.07);
    text('HARD', 0, 2, 19, '#77bfce', 1000);
    text('HARD', 0, 0, 19, C.ink, 1000); ctx.restore();
    ctx.save(); ctx.translate((hudW - W) / 2, hudH - H + 22);
    if (hintTime > 0 && state === 'idle') {
      ctx.save(); ctx.globalAlpha = Math.min(1, hintTime * 2);
      box(35, 485, 290, 40, 20, '#ffffffd9', '#6cbace', 1.5);
      text(`Drag the duck's head to the fish!`, 180, 505, 16, C.ink, 800);
      ctx.restore();
    }
    if (state === 'result' && outcome === 'lose') {
      ctx.save(); ctx.translate(180, 475);
      const f = 1 + Math.sin(Math.min(1, timer * 4) * Math.PI) * 0.1;
      ctx.scale(f, f); text('YOU LOSE!', 0, 2, 28, '#a53646', 1000, '#fffef4', 6);
      text('YOU LOSE!', 0, 0, 28, '#ee3f53', 1000); ctx.restore();
    }
    if (state === 'result' && outcome === 'win') {
      text('YOU WIN!', 180, 468, 41, '#21664e', 1000, '#fffef4', 8);
      text('YOU WIN!', 180, 465, 41, '#32bd79', 1000, '#21664e', 2);
      const y = 505 + (pressed === 'again' ? 4 : 0);
      box(82, 510, 196, 49, 24, '#b8752c', C.ink, 2.5);
      box(82, y, 196, 49, 24, '#ffca43', C.ink, 2.5);
      line([104, y + 6, 256, y + 6], '#fff4a7', 3);
      text('Play again', 180, y + 25, 23, C.ink);
    }
    ctx.restore();
    text('Built with GPT-6.3 Astra on GMI Cloud', hudW / 2, hudH - 19, 10.5, '#427f91', 700);
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.sky; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save();
    if (state === 'hit') ctx.translate(Math.sin(timer * 120) * 2, Math.cos(timer * 105) * 2);
    water(); walls.forEach(wall); crates.forEach(drawCrate); saws.forEach(saw); drawDuck();
    ctx.restore();
    if (hintTime > 0 && state === 'idle') {
      ctx.save(); ctx.globalAlpha = Math.min(1, hintTime * 2);
      circle(HOME.x, HOME.y, 24 + Math.sin(time * 4) * 3, null, '#ffffffc9', 2.5);
      ctx.restore();
    }
    drawParticles();
    ctx.setTransform(hudScale * dpr, 0, 0, hudScale * dpr, 0, 0);
    ui();
  }

  function buttonAt(p) {
    if (dist(p, point(28, 30)) <= 22) return 'restart';
    if (dist(p, point(75, 30)) <= 22) return 'sound';
    const x = p.x - (hudW - W) / 2, y = p.y - (hudH - H + 22);
    if (state === 'result' && outcome === 'win' && x >= 79 && x <= 281 && y >= 502 && y <= 563) return 'again';
    return '';
  }
  function activate(id) {
    if (id === 'sound') {
      soundOn = !soundOn; save('sound', soundOn ? 1 : 0);
      if (soundOn) { wakeAudio(); sfx('button'); }
    } else { sfx('button'); reset(); }
  }
  function capture(id) { try { canvas.setPointerCapture(id); } catch (_) {} }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if ((e.pointerType === 'mouse' && e.button !== 0) || pointer !== null || buttonPointer !== null) return;
    wakeAudio();
    const p = logical(e), id = buttonAt(hudPoint(e));
    if (id) { pressed = id; buttonPointer = e.pointerId; capture(buttonPointer); return; }
    if (outcome === 'lose') { reset(); return; }
    if (state !== 'idle') return;
    hintTime = 0; save('rope-hint', 1);
    pointer = e.pointerId; capture(pointer); lastPointer = p;
    target = { ...head }; state = 'drag'; timer = 0;
    lastStretch = time; sfx('grab');
  }, { passive: false });

  function sample(p) {
    if (state !== 'drag' || !lastPointer) return;
    const dx = p.x - lastPointer.x, dy = p.y - lastPointer.y;
    lastPointer = p;
    if (Math.abs(dx) + Math.abs(dy) < 0.0001) return;
    // Consume the preceding target before changing direction. This preserves
    // swept corners even when several pointer samples arrive in one frame.
    if (dist(head, target) > 0.01) advance(target);
    if (state !== 'drag') return;
    target = point(clamp(head.x + dx, HEAD + 2, W - HEAD - 2), clamp(head.y + dy, 68, H - 24));
    const d = dist(head, target);
    if (d > 5) {
      const f = (d - 5) / d;
      advance(point(mix(head.x, target.x, f), mix(head.y, target.y, f)));
    }
  }
  canvas.addEventListener('pointermove', e => {
    e.preventDefault();
    if (e.pointerId === pointer && state === 'drag') {
      const samples = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      for (const s of samples) sample(logical(s));
      sample(logical(e));
    } else if (e.pointerType === 'mouse') {
      canvas.style.cursor = buttonAt(hudPoint(e)) ? 'pointer' : state === 'idle' ? 'grab' : 'default';
    }
  }, { passive: false });
  function end(e, cancelled) {
    e.preventDefault();
    if (e.pointerId === buttonPointer) {
      const id = pressed;
      buttonPointer = null; pressed = '';
      if (!cancelled && id && buttonAt(hudPoint(e)) === id) activate(id);
      return;
    }
    if (e.pointerId !== pointer || state !== 'drag') return;
    if (!cancelled) {
      sample(logical(e));
      if (state === 'drag') advance(target);
    }
    if (state === 'drag') beginRewind();
  }
  canvas.addEventListener('pointerup', e => end(e, false), { passive: false });
  canvas.addEventListener('pointercancel', e => end(e, true), { passive: false });
  canvas.addEventListener('lostpointercapture', e => {
    if (e.pointerId === pointer && state === 'drag') beginRewind();
    if (e.pointerId === buttonPointer) { buttonPointer = null; pressed = ''; }
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('dragstart', e => e.preventDefault());
  function cancelInput() {
    if (state === 'drag') beginRewind();
    buttonPointer = null; pressed = ''; lastFrame = performance.now();
  }
  window.addEventListener('blur', cancelInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelInput();
    lastFrame = performance.now();
  });
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.key.toLowerCase() === 'r') reset();
    else if (e.key.toLowerCase() === 'm') activate('sound');
    else if (e.key === 'Escape' && state === 'drag') beginRewind();
    else if ((e.key === 'Enter' || e.key === ' ') && state === 'result') { e.preventDefault(); reset(); }
  });

  // Client-coordinate conversion and a relative-drag reference route.
  const solution = [
    [79, 124], [155, 124], [228, 124], [306, 124],
    [313, 161], [313, 213], [313, 266], [313, 319],
    [313, 366], [287, 372], [250, 372], [220, 365],
    [207, 341], [194, 327], [169, 326], [148, 326],
    [128, 326], [110, 326], [88, 336], [67, 348]
  ].map(([x, y]) => point(x, y));
  window.__duck = {
    solution, toScreen,
    get state() {
      return { state, outcome, head: { ...head }, soundOn,
        wraps: wraps.map(p => ({ x: p.x, y: p.y, sign: p.sign })),
        rope: rope().map(p => point(p.x, p.y)), drain };
    }
  };

  function frame(now) {
    const dt = Math.min(0.075, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const count = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < count; i++) update(dt / count);
    render(); requestAnimationFrame(frame);
  }
  render(); requestAnimationFrame(frame);
})();
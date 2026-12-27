/* The flight itself: Moon gravity, engines, fuel, and the autopilot that uses the AI's danger map.
   The browser and the test script fly with exactly this code. Distances in metres, times in seconds. */
(function (root) {
  const node = typeof module !== 'undefined', { M, K, inspect, look } = node ? require('./moon.js') : root.MOON;
  const START = 150, LOCK = 16, SCAN = 0.7, HOVER = 22, PUSH = 5;        // hover height, height where the choice is final, time between scans, hover limit, strongest push in m/s2

  function best(risk, x0, y0, S, from, reach) {    // score every spot the lander can still reach
    const W = M + 1, T = new Float64Array(W * W); for (let y = 0; y < M; y++) { let t = 0; for (let x = 0; x < M; x++) { t += risk[y * M + x]; T[(y + 1) * W + x + 1] = T[y * W + x + 1] + t; } }
    const box = (x, y, k) => (T[(y + k + 1) * W + x + k + 1] - T[(y - k) * W + x + k + 1] - T[(y + k + 1) * W + x - k] + T[(y - k) * W + x - k]) / (2 * k + 1) ** 2;
    const score = (x, y) => 3 * risk[y * M + x] + 2 * box(x, y, 2) + box(x, y, 5) + 0.5 * box(x, y, 9) + 0.006 * Math.hypot(x0 + x + 0.5 - from.x, y0 + y + 0.5 - from.y);
    const at = (X, Y) => { const x = Math.floor(X - x0), y = Math.floor(Y - y0); return x < 9 || y < 9 || x >= M - 9 || y >= M - 9 ? 9 : score(x, y); };
    const danger = (X, Y) => { const x = Math.floor(X - x0), y = Math.floor(Y - y0); return x < 9 || y < 9 || x >= M - 9 || y >= M - 9 ? 1 : Math.max(risk[y * M + x], box(x, y, 2)); };
    let b = { s: 1e9 }; for (let y = 9; y < M - 9; y++) for (let x = 9; x < M - 9; x++) { const X = x0 + x + 0.5, Y = y0 + y + 0.5; if (Math.hypot(X - from.x, Y - from.y) > reach) continue; const s = score(x, y); if (s < b.s) b = { s, x: X, y: Y }; }
    return { ...b, at, danger };
  }

  class Flight {
    constructor(site, mode) {                      // mode: 'ai', 'you' (player controls thrust) or 'blind' (goes straight to the planned spot)
      const c = site.S / 2; this.site = site; this.mode = mode; this.x = c; this.y = c; this.vx = 0; this.vy = 0; this.vz = 0; this.fuel = 100; this.throttle = 0.324; this.going = mode !== 'you'; this.legs = true; this.inBand = [0, 0]; this.t = 0; this.thrust = 0;
      this.plan = { x: c, y: c }; this.target = mode === 'you' ? null : { x: c, y: c }; this.z = this.ground().z + START; this.log = []; this.done = null; this.scans = 0; this.locked = false; this.reading = null;
    }
    ground() { return inspect(this.site.h, Math.max(4, Math.min(this.site.S - 4, this.x)), Math.max(4, Math.min(this.site.S - 4, this.y)), this.site.S); }
    want(h) { return h < 10 ? 1 : Math.min(8, 0.6 + h * 0.07); }   // the fall speed the flight plan asks for at this height
    height() { return this.z - this.ground().z; }
    window() { const f = v => Math.max(0, Math.min(this.site.S - M, Math.round(v - M / 2))); return [f(this.x), f(this.y)]; }
    camera() { const [x0, y0] = this.window(); return { x0, y0, img: look(this.site, x0, y0) }; }
    scan(risk, x0, y0) {                           // called with the AI's danger map
      this.scans++; if (this.done) return; const h = this.height(), here = { x: this.x, y: this.y }; if (h < LOCK) this.locked = true;
      const b = best(risk, x0, y0, this.site.S, here, Math.max(4, Math.min(52, h * 0.5)));
      if (this.mode === 'ai' && !this.locked && b.x) { const old = b.at(this.target.x, this.target.y);
        if (old - b.s > (this.scans === 1 ? 0.05 : 0.35)) { const d = Math.hypot(b.x - this.target.x, b.y - this.target.y), was = b.danger(this.target.x, this.target.y); this.target = { x: b.x, y: b.y }; if (d > 2) this.log.push({ h, d, was, now: b.danger(b.x, b.y) }); } }
      const p = this.target || here; this.reading = b.danger(p.x, p.y); this.tip = b.x ? { x: b.x, y: b.y } : null;
    }
    step(dt) {
      if (this.done) return; this.t += dt; const g = this.ground(), h = this.z - g.z; let wx = 0, wy = 0, far = 0;
      if (this.target && this.going) { const dx = this.target.x - this.x, dy = this.target.y - this.y; far = Math.hypot(dx, dy); const v = Math.min(8, far * 0.4), k = far > 0.01 ? v / far : 0; wx = dx * k; wy = dy * k; }
      let down = this.want(h); if (far > 1.2 && h < 6 + far * 1.5) down = 0; if (!this.going || (this.mode === 'ai' && this.t < 3)) down = 0;
      const lim = (v, m) => Math.max(-m, Math.min(m, v)); let ax = lim((wx - this.vx) * 1.4, 2.4), ay = lim((wy - this.vy) * 1.4, 2.4), up = lim(1.62 + (-down - this.vz) * 1.5, 6); up = Math.max(0, up);
      if (this.mode === 'you' && this.going) up = this.throttle * PUSH;
      if (this.mode === 'you' ? this.going : this.t > 3) { const w = this.mode === 'you' ? this.want(h) : down, ok = Math.abs(-this.vz - w) < 0.45 + 0.25 * w; this.inBand[1] += dt; if (ok) this.inBand[0] += dt; }
      if (this.manual && this.going) {                // Hard mode: the player tilts the lander, the engines answer a moment later, and nothing stops the drift by itself
        const s = this.stick || { x: 0, y: 0 }, k = Math.min(1, dt * 2.6); this.tx = (this.tx || 0) + (s.x * 0.3 - (this.tx || 0)) * k; this.ty = (this.ty || 0) + (s.y * 0.3 - (this.ty || 0)) * k; this.push = (this.push ?? this.throttle) + (this.throttle - (this.push ?? this.throttle)) * Math.min(1, dt * 5);
        const F = this.push * PUSH * (1 + 0.0012 * (100 - this.fuel)), c = Math.cos(this.tx) * Math.cos(this.ty); up = F * c; ax = F * Math.sin(this.tx); ay = F * Math.sin(this.ty); }   // lighter as fuel burns, so the same thrust pushes harder
      else if (this.manual) { ax = ay = 0; }
      if (this.fuel <= 0) { ax = ay = up = 0; } this.thrust = Math.hypot(ax, ay, up); this.fuel = Math.max(0, this.fuel - this.thrust * dt * 0.62); this.ax = ax; this.ay = ay;
      this.vx += ax * dt; this.vy += ay * dt; this.vz += (up - 1.62) * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
      const m = this.site.S - 12; this.x = Math.max(12, Math.min(m, this.x)); this.y = Math.max(12, Math.min(m, this.y));
      const q = this.ground(); if (this.z <= q.z + Math.min(0.4, Math.max(0, q.bump))) { const side = Math.hypot(this.vx, this.vy), fall = -this.vz; this.touchZ = this.z; this.z = q.z;
        const why = !this.legs ? 'legs' : fall > 3.2 ? 'fast' : side > 1.8 ? 'side' : q.slope > 10 ? 'slope' : q.bump > 0.5 ? 'bump' : ''; this.done = { ...q, side, fall, why, safe: !why, moved: Math.hypot(this.x - this.plan.x, this.y - this.plan.y) }; this.thrust = 0; }
    }
  }
  /* The same marks for a player and the AI: 30 for the spot (half for safe ground under the lander, half for safe ground around it), 30 for the touchdown. */
  function marks(f) { const d = f.done, S = f.site.S, c = (v, a, b) => Math.max(a, Math.min(b, v)); let n = 0, s = 0;
    for (let j = -10; j <= 10; j += 2) for (let i = -10; i <= 10; i += 2) if (i * i + j * j <= 100) { n++; s += inspect(f.site.h, c(f.x + i, 5, S - 5), c(f.y + j, 5, S - 5), S).safe; }
    return { spot: d.slope <= 10 && d.bump <= 0.5 ? Math.round(15 + 15 * s / n) : 0, soft: d.safe ? Math.round(15 * c((3.2 - d.fall) / 1.7, 0, 1) + 15 * (f.manual ? c((1.8 - d.side) / 1.2, 0, 1) : c(f.inBand[0] / Math.max(0.1, f.inBand[1]) / 0.8, 0, 1))) : 0 }; }
  const MISSIONS = [
    { id: 'plain', name: 'Quiet plain', text: 'High Sun and few craters.', hard: 0.3, rocks: 0.6, elev: 32 },
    { id: 'rocks', name: 'Boulder field', text: 'Rocks as tall as you, everywhere.', hard: 0.7, rocks: 2.6, elev: 24 },
    { id: 'valley', name: 'Winding valley', text: 'Steep walls above a narrow, flat floor.', kind: 'valley', hard: 0.25, rocks: 0.9, elev: 27 },
    { id: 'crater', name: 'Giant crater', text: 'Stepped walls around you and a hill in the middle.', kind: 'crater', hard: 0.25, rocks: 0.8, elev: 29 },
    { id: 'peaks', name: 'Mountains', text: 'Level ground hides between the slopes.', kind: 'peaks', hard: 0.2, rocks: 1, elev: 30 },
    { id: 'pits', name: 'Collapsed tunnels', text: 'Deep pits where old lava tunnels fell in.', kind: 'pits', hard: 0.2, rocks: 0.7, elev: 30 },
    { id: 'fresh', name: 'Recent impact', text: 'Bright streaks and blocks thrown out of a new crater.', kind: 'fresh', hard: 0.2, rocks: 0.6, elev: 30 },
    { id: 'low', name: 'Low Sun', text: 'Long shadows hide the ground, like near the poles.', hard: 0.6, rocks: 1, elev: 10 },
    { id: 'vikram', name: 'Shiv Shakti Point', text: 'The real ground where Chandrayaan-3 landed, from NASA orbiter data.', real: true, elev: 19 }];
  root.PILOT = { Flight, MISSIONS, best, marks, START, SCAN, LOCK, HOVER, PUSH }; if (node) module.exports = root.PILOT;
})(typeof window !== 'undefined' ? window : globalThis);

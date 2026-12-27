/* What happens when the lander meets the ground: a small rigid-body simulation in Moon gravity.
   The lander is one solid body on four sprung legs. Each foot pushes on the ground under it, grips by friction and sinks into the soft top layer.
   The score never comes from here. pilot.js has already decided if the landing was inside the limits; this shows what those forces then do. */
const PHYS = (() => {
  const G = 1.62, CM = 1.9, I = 2.3, STEP = 1 / 240, R = 3.098, HALF = Math.PI / 4;   // metres, seconds, per kg of lander
  const feet = [0, 1, 2, 3].map(i => [R * Math.cos(HALF + i * Math.PI / 2), -CM, R * Math.sin(HALF + i * Math.PI / 2)]);
  const hull = [[1.5, 0.62], [1.5, 3.1]].flatMap(([r, y]) => [[r, y, r], [-r, y, r], [r, y, -r], [-r, y, -r]]).concat([[0.55, 0.45, 0], [-0.55, 0.45, 0], [0, 0.45, 0.55], [0, 0.45, -0.55], [0, 4.1, 0]]).map(p => [p[0], p[1] - CM, p[2]]);
  const rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  class Touch {
    /* ground(x, z) is the height; p is the point between the feet; q the lean as a quaternion; broken lists legs that give way */
    constructor({ ground, p, v, q = [0, 0, 0, 1], legs = true, broken = [] }) {
      this.ground = ground; this.q = [...q]; const c = rot(q, [0, CM, 0]); this.c = [p[0] + c[0], p[1] + c[1], p[2] + c[2]]; this.v = [...v]; this.w = [0, 0, 0]; this.left = 0; this.t = 0; this.legs = legs; this.hits = [];
      this.foot = feet.map((b, i) => ({ b, k: broken.includes(i) ? 0.5 : 26, sink: 0, press: 0, on: false, from: null, at: [0, 0], load: 0 }));
    }
    push(b, k, c, foot) {
      const r = rot(this.q, b), x = this.c[0] + r[0], y = this.c[1] + r[1], z = this.c[2] + r[2], g = this.ground(x, z), deep = g - y; if (foot) foot.at = [x, z];
      if (deep <= 0) { if (foot) { foot.press = 0; foot.load = 0; } return; }
      if (!foot) this.belly++; const w = this.w, vx = this.v[0] + w[1] * r[2] - w[2] * r[1], vy = this.v[1] + w[2] * r[0] - w[0] * r[2], vz = this.v[2] + w[0] * r[1] - w[1] * r[0];
      const e = 0.3, gx = (this.ground(x + e, z) - this.ground(x - e, z)) / (2 * e), gz = (this.ground(x, z + e) - this.ground(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz), n = [-gx / l, 1 / l, -gz / l], vn = vx * n[0] + vy * n[1] + vz * n[2];
      const N = Math.max(0, Math.min(60, k * deep - c * vn)), tx = vx - vn * n[0], ty = vy - vn * n[1], tz = vz - vn * n[2], s = Math.hypot(tx, ty, tz), m = 0.75 * N / Math.max(s, 0.06);
      const F = [N * n[0] - m * tx, N * n[1] - m * ty, N * n[2] - m * tz]; for (let i = 0; i < 3; i++) this.F[i] += F[i]; this.T[0] += r[1] * F[2] - r[2] * F[1]; this.T[1] += r[2] * F[0] - r[0] * F[2]; this.T[2] += r[0] * F[1] - r[1] * F[0];
      if (foot) { if (!foot.on) { foot.on = true; foot.from = [x, z]; this.hits.push({ x, z, v: Math.abs(vn), foot: true }); } foot.press = deep; foot.load = N; foot.sink = Math.max(foot.sink, Math.min(0.16, 0.03 + 0.012 * N)); } else if (vn < -0.35 && this.t - (this.last || 0) > 0.25) { this.last = this.t; this.hits.push({ x, z, v: -vn }); }
    }
    step() {
      this.F = [0, -G, 0]; this.T = [0, 0, 0]; if (this.legs) for (const f of this.foot) this.push(f.b, f.k, f.k > 1 ? 2.6 : 0.5, f); this.belly = 0; for (const h of hull) this.push(h, 90, 5);
      for (let i = 0; i < 3; i++) { this.v[i] += this.F[i] * STEP; this.w[i] += this.T[i] / I * STEP; this.w[i] *= 1 - 0.12 * STEP; this.c[i] += this.v[i] * STEP; }
      if (this.foot.filter(f => f.load).length + (this.belly || 0) > 2 && this.speed < 0.3) for (let i = 0; i < 3; i++) { this.v[i] *= 1 - 3 * STEP; this.w[i] *= 1 - 3 * STEP; }
      const [x, y, z, w] = this.q, [a, b, c] = this.w, h = STEP / 2, q = [x + h * (a * w + b * z - c * y), y + h * (b * w + c * x - a * z), z + h * (c * w + a * y - b * x), w - h * (a * x + b * y + c * z)], l = Math.hypot(...q); this.q = q.map(v => v / l); this.t += STEP;
    }
    run(dt) { this.left += dt; while (this.left >= STEP) { this.step(); this.left -= STEP; } const o = rot(this.q, [0, -CM, 0]); this.p = [this.c[0] + o[0], this.c[1] + o[1], this.c[2] + o[2]]; const h = this.hits; this.hits = []; return h; }
    get lean() { const u = rot(this.q, [0, 1, 0]); return Math.acos(Math.min(1, u[1])) * 180 / Math.PI; }
    get speed() { return Math.hypot(...this.v) + Math.hypot(...this.w); }
  }
  /* How far the point between the feet must sit above the ground so that no foot starts inside it */
  const clear = (ground, x, z, q = [0, 0, 0, 1]) => Math.max(...feet.map(b => { const r = rot(q, [b[0], 0, b[2]]); return ground(x + r[0], z + r[2]) - r[1]; }));
  /* Which legs give way when a landing breaks the limits */
  const weak = (why, d, v) => { if (why === 'fast') return [0, 1, 2, 3]; const [x, z] = why === 'side' ? v : why === 'slope' ? [-d.gx, -d.gy] : [d.gx || 1, d.gy || 0]; const s = feet.map((b, i) => [b[0] * x + b[2] * z, i]).sort((a, b) => b[0] - a[0]); return [s[0][1], s[1][1]]; };
  return { Touch, clear, weak, feet, G };
})();
if (typeof module !== 'undefined') module.exports = PHYS;

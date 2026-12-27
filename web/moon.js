/* Safe Landing: makes Moon landing sites and works out where it is truly safe.
   One site is 128 m x 128 m. The browser and the training script both use this file. */
function buildMoon(root) {
  const M = 128, K = 3, R = M * K;                 // 1 m cells for the AI, 3 pixels per metre for the picture
  const LIMIT = { slope: 10, bump: 0.5, foot: 3 }; // lander limits: degrees, metres, metres (leg radius)
  function rng(seed) { let a = seed >>> 0; const u = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { u, n: () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(6.283185 * u()) }; }

  function noise(r, cells, S = M) {                       // smooth random hills
    cells = Math.round(cells * S / M); const g = cells + 3, v = Float32Array.from({ length: g * g }, () => r.n());
    return (x, y) => { x = x / S * cells; y = y / S * cells; const i = x | 0, j = y | 0; let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
      const p = j * g + i; return (v[p] * (1 - a) + v[p + 1] * a) * (1 - b) + (v[p + g] * (1 - a) + v[p + g + 1] * a) * b; };
  }
  function crater(d, D, depth, soft) {             // height of a crater at distance d from its centre
    const q = d / (D / 2);
    if (q < 1) return depth * ((q * q - 1) + 0.22 * Math.pow(q, 6));
    return depth * 0.22 * Math.exp(-(q - 1) * soft);
  }
  /* Big landforms. Each returns the extra height at (x, y), in metres from the middle of a 384 m area, and may brighten the ground. */
  const st = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const LAND = {
    valley(r) { const a = r.u() * 6.283, c = Math.cos(a), s = Math.sin(a), off = (r.u() < 0.5 ? -1 : 1) * (22 + 18 * r.u()), ph = r.u() * 6.283, ph2 = r.u() * 6.283, D = 15 + 6 * r.u(), b0 = 26 * Math.sin(ph) + 8 * Math.sin(ph2);
      return { h: (x, y) => { const u = x * c + y * s, v = -x * s + y * c, d = Math.abs(v - off - 26 * Math.sin(u / 58 + ph) - 8 * Math.sin(u / 21 + ph2) + b0), k = st(15, 50, d); return D * (k - 1) + 1.6 * Math.exp(-(((d - 56) / 9) ** 2)); } }; },
    crater(r) { const a = r.u() * 6.283, R0 = 66 + 14 * r.u(), X = R0 * Math.cos(a), Y = R0 * Math.sin(a), H = 38 + 10 * r.u(), P = 13 + 6 * r.u(), A = noise(r, 2, 384), B = noise(r, 6, 384), C = noise(r, 15, 384);
      return { h: (x, y) => { const X0 = Math.max(0, Math.min(383, x + 192)), Y0 = Math.max(0, Math.min(383, y + 192)), n1 = A(X0, Y0), n2 = B(X0, Y0), n3 = C(X0, Y0), dx = x - X, dy = y - Y, d = Math.hypot(dx, dy) + 5 * n1 + 1.6 * n2, t = (d - 56) / 74; let z = 0;
        if (t > 0) { const T = Math.min(1, t), n = 2.6 * T + 0.35 * n1 + 0.12 * n2, i = Math.floor(n), step = (i + st(0.2, 1, n - i) - 0.35 * n1 - 0.12 * n2) / 2.6, k = Math.min(1, T * 5) * Math.min(1, (1 - T) * 6) * (0.5 + 0.35 * Math.max(-1, Math.min(1, n2))); z = H * (T * T * (3 - 2 * T) * (1 - k) + step * k) * (t > 1 ? Math.exp(-(t - 1) * 1.25) : 1) + Math.min(1, T * 6) * Math.max(0, 1 - Math.max(0, t - 0.9) * 2.5) * 0.8 * n3; }
        const e = Math.hypot(dx * 1.15, dy) / (13 * (1 + 0.16 * n2)), g = Math.hypot(dx - 17, dy + 9) / (8.5 * (1 + 0.2 * n3)); return z + P * Math.exp(-e * e) * (1 + 0.12 * n3) + 0.45 * P * Math.exp(-g * g); } }; },
    peaks(r) { const a0 = r.u() * 6.283, m = [[48 + 10 * r.u(), a0, 24 + 8 * r.u(), 26]]; for (let i = 1; i < 6; i++) m.push([112 + 55 * r.u(), a0 + i * 1.047 + 0.3 * r.n(), 40 + 26 * r.u(), 42 + 14 * r.u()]); const p = m.map(([d, a, H, w]) => [d * Math.cos(a), d * Math.sin(a), H, w, r.u() * 3.14, 1.15 + 0.5 * r.u()]), N = [4, 9, 19, 37].map(c => noise(r, c, 384)), W1 = noise(r, 4, 384), W2 = noise(r, 4, 384);
      return { h: (x, y) => { const X0 = Math.max(0, Math.min(383, x + 192)), Y0 = Math.max(0, Math.min(383, y + 192)); let q = 0, e = 0; for (const [X, Y, H, w, f, s] of p) { const dx = x - X + 6 * W1(X0, Y0), dy = y - Y + 6 * W2(X0, Y0), a = (dx * Math.cos(f) + dy * Math.sin(f)) / s, b = (-dx * Math.sin(f) + dy * Math.cos(f)) * s, d2 = (a * a + b * b) / (w * w); if (d2 < 5) { const v = Math.exp(-1.7 * d2); q = Math.max(q, H * v) + 0.25 * Math.min(q, H * v); e = Math.max(e, v); } }
        if (e < 0.004) return 0; let g = 0, k = 0.5; for (const n of N) { g += k * (0.8 - Math.abs(n(X0, Y0))); k *= 0.5; } return q * (0.86 + 0.42 * g) * st(0, 0.12, e); } }; },
    pits(r) { const a = r.u() * 6.283, c = Math.cos(a), s = Math.sin(a), off = 7 * r.n(), p = []; let u = -190 + 25 * r.u(); while (u < 190) { p.push([u, off + 5 * r.n(), 10 + 9 * r.u(), 14 + 14 * r.u(), r.u() * 6.283]); u += 34 + 26 * r.u(); } p.push([4 * r.n(), off * 0.4, 12 + 4 * r.u(), 20, 1]);
      return { h: (x, y) => { const X = x * c + y * s, Y = -x * s + y * c; let z = -2.6 * Math.exp(-(((Y - off) / 21) ** 2)); let g = 0; for (const [U, V, R0, D, f] of p) { const q = Math.atan2(Y - V, X - U), d = Math.hypot(X - U, Y - V) / (R0 * (1 + 0.1 * Math.sin(3 * q + f) + 0.05 * Math.sin(8 * q))); if (d < 1.6) g = Math.max(g, D * (1 - st(0.8, 1.04, d)) + 1.5 * (1 - st(1, 1.6, d))); } return z - g; } }; },
    ridge(r) { const a = r.u() * 6.283, c = Math.cos(a), s = Math.sin(a), ph = r.u() * 6.283, w = 17 + 5 * r.u(), D = 44 + 14 * r.u(), off = 6 * r.n(), N = noise(r, 14, 384); return { h: (x, y) => { const u = x * c + y * s, v = -x * s + y * c, e = N(Math.max(0, Math.min(383, x + 192)), Math.max(0, Math.min(383, y + 192))), d = Math.abs(v - off - 13 * Math.sin(u / 47 + ph) + 13 * Math.sin(ph)) + 3 * e; return -D * st(w, w + 62, d) + 2.4 * e * st(w, w + 25, d); } }; },
    domes(r) { const p = [[(r.u() < 0.5 ? -1 : 1) * (24 + 10 * r.u()), 18 * r.n(), 13 + 5 * r.u(), 34]]; for (let i = 0; i < 13; i++) p.push([(r.u() - 0.5) * 360, (r.u() - 0.5) * 360, 9 + 14 * r.u(), 24 + 22 * r.u()]); return { h: (x, y) => { let z = 0; for (const [X, Y, H, w] of p) { const d = Math.hypot(x - X, y - Y) / w; if (d < 1.5) z = Math.max(z, H * (1 - st(0.22, 1.25, d)) - 1.6 * Math.exp(-((d / 0.13) ** 2))); } return z; } }; },
    fresh(r) { const a = r.u() * 6.283, R0 = 60 + 10 * r.u(), X = R0 * Math.cos(a), Y = R0 * Math.sin(a), D = 84 + 14 * r.u(), k = Array.from({ length: 9 }, () => [r.u() * 6.283, 0.05 + 0.09 * r.u(), 0.6 + 0.6 * r.u()]);
      return { c: [X, Y, D], h: (x, y) => { const d = Math.hypot(x - X, y - Y), q = Math.atan2(y - Y, x - X); return crater(d, D, D * 0.21, 2.6) + (d > D / 2 ? 0.5 * Math.exp(-(d - D / 2) / 26) * Math.sin(14 * q + 3 * Math.sin(5 * q)) : 0); },
        glow: (x, y) => { const dx = x - X, dy = y - Y, d = Math.hypot(dx, dy) / (D / 2), q = Math.atan2(dy, dx); let v = 0; for (const [b, w, s] of k) { let e = Math.abs(q - b); if (e > Math.PI) e = 6.283 - e; v = Math.max(v, s * Math.exp(-((e / w) ** 2))); } return 1 + (d < 1.12 ? 0.45 : 0.45 * Math.exp(-(d - 1.12) * 2.2) + 0.55 * v * Math.exp(-(d - 1.12) * 0.42)); } }; } };
  /* Real ground: heights and photo around Chandrayaan-3's landing point. Each visit starts over a slightly different part of it. */
  let real; function realSite(seed, S, opt) {
    if (!real) { const V = root.VIKRAM || (typeof VIKRAM !== 'undefined' ? VIKRAM : require('./vikram.js')), by = s => typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(s, 'base64')) : Uint8Array.from(atob(s), c => c.charCodeAt(0)); real = { n: V.n, z: new Int16Array(by(V.z).buffer), p: by(V.p) }; }
    const r = rng(seed), m = (real.n - S) / 2; return { ...raise(real, m + (r.u() - 0.5) * 1.5 * m, m + (r.u() - 0.5) * 1.5 * m, S), seed, elev: opt.elev * Math.PI / 180, az: 0, real: true }; }
  const tile = (z, p, n) => raise({ n, z, p }, (n - M) / 2, (n - M) / 2, M);
  function raise(real, ox, oy, S) { const n = real.n, R = S * K, h = new Float32Array(R * R), pix = new Float32Array(R * R), w = t => [-0.5 * t ** 3 + t * t - 0.5 * t, 1.5 * t ** 3 - 2.5 * t * t + 1, -1.5 * t ** 3 + 2 * t * t + 0.5 * t, 0.5 * t ** 3 - 0.5 * t * t];
    const X = Array.from({ length: R }, (_, i) => { const x = ox + (i + 0.5) / K - 0.5, a = Math.floor(x); return [a, w(x - a)]; }), Y = Array.from({ length: R }, (_, i) => { const y = oy + (i + 0.5) / K - 0.5, a = Math.floor(y); return [a, w(y - a)]; }), at = v => Math.max(0, Math.min(n - 1, v));
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const [a, A] = X[x], [b, B] = Y[y]; let z = 0, q = 0; for (let j = 0; j < 4; j++) { const o = at(b + j - 1) * n; for (let i = 0; i < 4; i++) { const k = o + at(a + i - 1), f = A[i] * B[j]; z += f * real.z[k]; q += f * real.p[k]; } } h[y * R + x] = z / 100; pix[y * R + x] = Math.max(0, Math.min(1, q / 255)); }
    const mid = h[(R >> 1) * R + (R >> 1)]; for (let i = 0; i < h.length; i++) h[i] -= mid; return { S, h, pix }; }
  function makeSite(seed, S = M, opt = {}) {
    if (opt.real) return realSite(seed, S, opt);         // S is the width in metres. opt can fix hard (0 to 1), rocks, elev (Sun height in degrees)
    const R = S * K, A = (S / M) ** 2, r = rng(seed), big = LAND[opt.kind]?.(r), ox = big ? (384 - S) * r.u() - 192 : 0, oy = big ? (384 - S) * r.u() - 192 : 0, h = new Float32Array(R * R), h0 = r.u(), hard = opt.hard ?? h0;
    const n1 = noise(r, 3, S), n2 = noise(r, 7, S), n3 = noise(r, 20, S), n4 = noise(r, 60, S), a1 = 1.2 + 2.6 * r.u(), tx = r.n() * 0.03, ty = r.n() * 0.03;
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const X = x / K, Y = y / K; h[y * R + x] = a1 * n1(X, Y) + 0.45 * n2(X, Y) + 0.09 * n3(X, Y) + 0.03 * n4(X, Y) + tx * X + ty * Y + (big ? big.h(X + ox, Y + oy) : 0); }
    const add = (cx, cy, rad, f) => { const x0 = Math.max(0, Math.floor((cx - rad) * K)), x1 = Math.min(R - 1, Math.ceil((cx + rad) * K)), y0 = Math.max(0, Math.floor((cy - rad) * K)), y1 = Math.min(R - 1, Math.ceil((cy + rad) * K));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = Math.hypot(x / K - cx, y / K - cy); if (d < rad) h[y * R + x] += f(d); } };
    const nc = Math.round((25 + Math.floor(55 * hard)) * A);
    for (let k = 0; k < nc; k++) { const D = Math.min(56, 3 * Math.pow(1 - r.u() * 0.996, -0.62)), fresh = 0.25 + 0.75 * r.u(), dep = D * 0.19 * fresh, soft = 3 + 2 * r.u();
      add(r.u() * S, r.u() * S, D * 1.3, d => crater(d, D, dep, soft)); }
    const fields = [...Array(Math.round((1 + Math.floor(r.u() * 3)) * A))].map(() => [r.u() * S, r.u() * S, 6 + r.u() * 16]), nb = Math.floor((10 + 70 * r.u()) * (0.4 + hard) * A * (opt.rocks ?? 1));
    for (let k = 0; k < nb; k++) { const f = fields[k % fields.length], far = r.u() < 0.35, x = far ? r.u() * S : f[0] + r.n() * f[2], y = far ? r.u() * S : f[1] + r.n() * f[2], s = 0.45 + 1.3 * Math.pow(r.u(), 2.5);
      add(x, y, s, d => s * 0.95 * Math.sqrt(Math.max(0, 1 - (d / s) ** 2))); }
    if (big?.c) for (let k = 0; k < 1500; k++) { const a = r.u() * 6.283, d = big.c[2] / 2 * (0.9 + 2.2 * Math.pow(r.u(), 1.7)), s = 0.35 + 1.7 * Math.pow(r.u(), 5), x = big.c[0] + d * Math.cos(a) - ox, y = big.c[1] + d * Math.sin(a) - oy; if (x > 0 && y > 0 && x < S && y < S) add(x, y, s, e => s * 0.9 * Math.sqrt(Math.max(0, 1 - (e / s) ** 2))); }
    for (let k = 0; k < 260 * A; k++) { const D = 0.8 + 1.6 * r.u(); add(r.u() * S, r.u() * S, D, d => crater(d, D, D * 0.1, 4)); }
    const e0 = r.u(), elev = (opt.elev ?? 9 + 31 * e0) * Math.PI / 180, az = (r.u() - 0.5) * 50 * Math.PI / 180;       // Sun always comes from the left, roughly
    return { seed, S, h, elev, az, pix: render(h, elev, az, r, S, big?.glow && ((x, y) => big.glow(x + ox, y + oy))) };
  }
  function render(h, elev, az, r, S, glow) {
    const R = S * K;                // sunlight, cast shadows, a little camera noise
    let mx = -1e9; for (const v of h) if (v > mx) mx = v;
    const out = new Float32Array(R * R), sx = -Math.cos(az) * Math.cos(elev), sy = -Math.sin(az) * Math.cos(elev), sz = Math.sin(elev), dx = -Math.cos(az) * 1.5, dy = -Math.sin(az) * 1.5, up = Math.tan(elev) * 1.5 / K, al = noise(r, 5, S), al2 = noise(r, 30, S);
    let sum = 0;
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const p = y * R + x, x0 = Math.max(0, x - 1), x1 = Math.min(R - 1, x + 1), y0 = Math.max(0, y - 1), y1 = Math.min(R - 1, y + 1);
      const gx = (h[y * R + x1] - h[y * R + x0]) * K / (x1 - x0), gy = (h[y1 * R + x] - h[y0 * R + x]) * K / (y1 - y0), l = 1 / Math.sqrt(1 + gx * gx + gy * gy);
      const mu0 = (-gx * sx - gy * sy + sz) * l; let v = mu0 > 0 ? mu0 / (mu0 + l) : 0;
      if (v > 0) { let X = x, Y = y, H = h[p] + 0.02, hid = 0; for (;;) { X += dx; Y += dy; H += up; if (H > mx || X < 0 || Y < 0 || X >= R || Y >= R) break; const q = h[(Y | 0) * R + (X | 0)] - H; if (q > 0) { hid = 1; break; } } if (hid) v *= 0.05; }
      v = (v + 0.012) * (1 + 0.05 * al(x / K, y / K) + 0.03 * al2(x / K, y / K)) * (glow ? glow(x / K, y / K) : 1); out[p] = v; sum += v;
    }
    const g = 0.42 / (sum / out.length); for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(1, out[i] * g + r.n() * 0.012));
    return out;
  }
  function shrink(a) { const o = new Float32Array(M * M); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { let s = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) s += a[(y * K + j) * R + x * K + i]; o[y * M + x] = s / (K * K); } return o; }

  function inspect(h, cx, cy, S = M) {                    // put the lander at (cx, cy) metres: tilt and biggest bump under it
    const F = LIMIT.foot, R = S * K; let n = 0, s = 0, u = 0, v = 0, uu = 0; const P = [];
    for (let j = -F * K; j <= F * K; j++) for (let i = -F * K; i <= F * K; i++) { if (i * i + j * j > F * F * K * K) continue; const x = Math.round(cx * K) + i, y = Math.round(cy * K) + j; if (x < 0 || y < 0 || x >= R || y >= R) continue; const z = h[y * R + x], a = i / K, b = j / K; P.push([a, b, z]); n++; s += z; }
    s /= n; for (const [a, b, z] of P) { u += a * (z - s); v += b * (z - s); uu += a * a; } const gx = u / uu, gy = v / uu; let bump = 0; for (const [a, b, z] of P) bump = Math.max(bump, z - s - gx * a - gy * b);
    const slope = Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI; return { slope, bump, gx, gy, z: s, safe: slope <= LIMIT.slope && bump <= LIMIT.bump };
  }
  const DISC = []; for (let j = -LIMIT.foot * K; j <= LIMIT.foot * K; j++) for (let i = -LIMIT.foot * K; i <= LIMIT.foot * K; i++) if (i * i + j * j <= (LIMIT.foot * K) ** 2) DISC.push([i / K, j / K, j * R + i]);
  const DN = DISC.length, DA = Float64Array.from(DISC, d => d[0]), DB = Float64Array.from(DISC, d => d[1]), DO = Int32Array.from(DISC, d => d[2]), DU = DA.reduce((s, a) => s + a * a, 0), TL = Math.tan(LIMIT.slope * Math.PI / 180);
  function truth(h) {                              // 1 = not safe to land with the centre here (same test as inspect, for every metre)
    const o = new Uint8Array(M * M).fill(1), F = LIMIT.foot + 1;
    for (let y = F; y < M - F; y++) for (let x = F; x < M - F; x++) { const c = Math.round((y + 0.5) * K) * R + Math.round((x + 0.5) * K); let s = 0, u = 0, v = 0;
      for (let i = 0; i < DN; i++) { const z = h[c + DO[i]]; s += z; u += DA[i] * z; v += DB[i] * z; } s /= DN; u /= DU; v /= DU; if (Math.sqrt(u * u + v * v) > TL) continue;
      let ok = 0; for (let i = 0; i < DN; i++) if (h[c + DO[i]] - s - u * DA[i] - v * DB[i] > LIMIT.bump) { ok = 1; break; } o[y * M + x] = ok; }
    return o; }
  function look(site, x0, y0) {                    // what the camera sees: 128 m x 128 m with its top left corner at (x0, y0)
    const R = site.S * K, o = new Float32Array(M * M); let m = 0;
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { let s = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) s += site.pix[((y0 + y) * K + j) * R + (x0 + x) * K + i]; o[y * M + x] = s /= K * K; m += s; }
    const g = 0.42 / (m / o.length); return o.map(v => Math.min(1, v * g)); }
  function pick(risk) {                            // best spot: low risk with the widest safe margin around it
    let b = [-1e9, 0, 0]; const S = new Float64Array((M + 1) * (M + 1));
    for (let y = 0; y < M; y++) { let t = 0; for (let x = 0; x < M; x++) { t += risk[y * M + x]; S[(y + 1) * (M + 1) + x + 1] = S[y * (M + 1) + x + 1] + t; } }
    const box = (x, y, k) => { const a = x - k, c = y - k, d = x + k + 1, e = y + k + 1; return (S[e * (M + 1) + d] - S[c * (M + 1) + d] - S[e * (M + 1) + a] + S[c * (M + 1) + a]) / ((2 * k + 1) ** 2); };
    for (let y = 9; y < M - 9; y++) for (let x = 9; x < M - 9; x++) { const q = -(3 * risk[y * M + x] + 2 * box(x, y, 2) + box(x, y, 5) + 0.5 * box(x, y, 9)); if (q > b[0]) b = [q, x + 0.5, y + 0.5]; } return { x: b[1], y: b[2] };
  }
  root.MOON = { M, K, R, LIMIT, makeSite, shrink, inspect, truth, pick, look, rng, tile };
  if (typeof module !== 'undefined') module.exports = root.MOON;
}
buildMoon(typeof window !== 'undefined' ? window : globalThis);

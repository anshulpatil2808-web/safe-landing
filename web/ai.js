/* Runs the trained network in plain JavaScript. Photo in, danger from 0 to 1 for every square metre out. */
function buildAI(root) {
  const S = 128;
  function unpack(model) { return model.map(L => { const s = typeof atob === 'function' ? atob(L.w) : Buffer.from(L.w, 'base64').toString('binary'), w = new Float32Array(s.length), m = 9 * L.i;
    for (let k = 0; k < s.length; k++) w[k] = (s.charCodeAt(k) << 24 >> 24) * L.s[(k / m) | 0]; return { ...L, w }; }); }
  function conv(L, x, n, d = 1, relu = true) {     // 3x3 convolution on n x n maps
    const q = n * n, y = new Float32Array(L.o * q);
    for (let o = 0; o < L.o; o++) { const t = y.subarray(o * q, (o + 1) * q); t.fill(L.b[o]);
      for (let i = 0; i < L.i; i++) { const s = x.subarray(i * q, (i + 1) * q), b = (o * L.i + i) * 9;
        for (let k = 0; k < 9; k++) { const w = L.w[b + k]; if (!w) continue; const dy = (((k / 3) | 0) - 1) * d, dx = (k % 3 - 1) * d, x0 = Math.max(0, -dx), x1 = Math.min(n, n - dx);
          for (let r = Math.max(0, -dy); r < Math.min(n, n - dy); r++) { const a = r * n, c = (r + dy) * n + dx; for (let p = x0; p < x1; p++) t[a + p] += w * s[c + p]; } } }
      if (relu) for (let p = 0; p < q; p++) if (t[p] < 0) t[p] = 0; }
    return y;
  }
  function pool(x, n) { const h = n / 2, c = x.length / (n * n), y = new Float32Array(c * h * h); for (let i = 0; i < c; i++) for (let r = 0; r < h; r++) for (let p = 0; p < h; p++) { const a = i * n * n + 2 * r * n + 2 * p; y[i * h * h + r * h + p] = (x[a] + x[a + 1] + x[a + n] + x[a + n + 1]) / 4; } return y; }
  function up(x, n) { const N = 2 * n, c = x.length / (n * n), y = new Float32Array(c * N * N); for (let i = 0; i < c; i++) for (let r = 0; r < N; r++) for (let p = 0; p < N; p++) y[i * N * N + r * N + p] = x[i * n * n + (r >> 1) * n + (p >> 1)]; return y; }
  const cat = (a, b) => { const y = new Float32Array(a.length + b.length); y.set(a); y.set(b, a.length); return y; }, add = (a, b) => { for (let i = 0; i < a.length; i++) a[i] += b[i]; return a; };
  function danger(P, img) {
    const a = conv(P[1], conv(P[0], img.map(v => (v - 0.42) * 4), S), S), b = conv(P[3], conv(P[2], pool(a, S), 64), 64);
    let c = conv(P[4], pool(b, 64), 32); c = add(c, conv(P[5], c, 32, 2)); c = add(c, conv(P[6], c, 32, 4));
    const u = conv(P[7], cat(up(c, 32), b), 64), o = conv(P[9], conv(P[8], cat(up(u, 64), a), S), S, 1, false);
    return o.map(v => 1 / (1 + Math.exp(-v)));
  }
  root.AI = { unpack, danger }; if (typeof module !== 'undefined') module.exports = root.AI;
}
buildAI(typeof window !== 'undefined' ? window : globalThis);

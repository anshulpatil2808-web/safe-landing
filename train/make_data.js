// node make_data.js <first seed> <count> <file> [workers] [high]: pictures (float32) and danger masks (uint8)
const m = require('../web/moon.js'), { MISSIONS } = require('../web/pilot.js'), fs = require('fs'), W = require('worker_threads');
const high = W.isMainThread ? process.argv[6] === 'high' : W.workerData[2];   // high: Sun 34 to 64 degrees up
const make = (s0, n) => { const A = new Float32Array(n * 16384), B = new Uint8Array(n * 16384);
  for (let k = 0; k < n; k++) { const e = high ? 34 + 30 * ((k * 0.618) % 1) : 0, s = m.makeSite(s0 + k, 128, k % 10 < 2 ? (high ? { elev: e } : {}) : { ...MISSIONS[k % 10 - 2], elev: e || MISSIONS[k % 10 - 2].elev * (0.9 + 0.2 * ((k * 0.618) % 1)) }); A.set(m.look(s, 0, 0), k * 16384); B.set(m.truth(s.h), k * 16384); } return [A, B]; };
if (!W.isMainThread) { const [A, B] = make(...W.workerData); W.parentPort.postMessage([A, B], [A.buffer, B.buffer]); }
else { const [s0, n, f, c] = [+process.argv[2], +process.argv[3], process.argv[4], +process.argv[5] || 1], per = Math.ceil(n / c), t = Date.now(), jobs = [];
  for (let i = 0; i < c; i++) { const a = i * per, q = Math.min(per, n - a); if (q > 0) jobs.push(new Promise((r, x) => { const w = new W.Worker(__filename, { workerData: [s0 + a, q, high] }); w.on('message', r); w.on('error', x); })); }
  Promise.all(jobs).then(R => { const I = fs.openSync(f + '.img', 'w'), K = fs.openSync(f + '.msk', 'w'); let u = 0; for (const [A, B] of R) { fs.writeSync(I, new Uint8Array(A.buffer)); fs.writeSync(K, B); for (const v of B) u += v; } console.log(n, 'sites', (u / n / 16384).toFixed(3), 'unsafe', Math.round((Date.now() - t) / 1000), 's'); }); }

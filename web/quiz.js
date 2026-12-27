{
const { M, K, R, makeSite, shrink, inspect, truth, pick } = MOON, $ = q => document.querySelector(q), P = AI.unpack(MODEL), cv = $('#photo'), g = cv.getContext('2d');
const YOU = '#ffb000', BLUE = '#57c7ff'; let site, danger, real, you = null, ai, mode = 'choose', layer = '', round = 0, won = { you: 0, ai: 0 }, base, over = {}, clock = 0;
cv.width = cv.height = R * 2;
const canvas = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) f(d.data, i * 4, i); x.putImageData(d, 0, 0); return c; };
const red = a => canvas(M, (d, p, i) => { d[p] = 255; d[p + 1] = 60; d[p + 2] = 40; d[p + 3] = 165 * Math.max(0, Math.min(1, (a[i] - 0.3) / 0.4)); });

function newSite() {
  round++; site = makeSite(200000 + Math.floor(Math.random() * 1e8)); base = canvas(R, (d, p, i) => { const v = 255 * Math.pow(site.pix[i], 0.85); d[p] = v; d[p + 1] = v * 0.985; d[p + 2] = v * 0.955; d[p + 3] = 255; });
  danger = AI.danger(P, shrink(site.pix)); ai = pick(danger); real = null; you = null; mode = 'choose'; layer = ''; show();
}
function marker(p, c, name) {
  const s = 2 * K, x = p.x * s, y = p.y * s; g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.65)'; for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(x, y, 5 * s, 0, 7); g.moveTo(x - 8 * s, y); g.lineTo(x - 5 * s, y); g.moveTo(x + 5 * s, y); g.lineTo(x + 8 * s, y); g.moveTo(x, y - 8 * s); g.lineTo(x, y - 5 * s); g.moveTo(x, y + 5 * s); g.lineTo(x, y + 8 * s); g.stroke(); g.lineWidth = 4; g.strokeStyle = c; }
  g.font = '600 27px Saira, system-ui'; const w = g.measureText(name).width + 16, tx = Math.min(R * 2 - w - 4, Math.max(4, x + 6 * s)), ty = y < 60 ? y + 6 * s : y - 7 * s; g.fillStyle = c; g.fillRect(tx, ty - 6, w, 36); g.fillStyle = '#111'; g.fillText(name, tx + 8, ty + 21);
}
function draw() { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(base, 0, 0, R * 2, R * 2); if (layer) g.drawImage(layer === 'ai' ? (over.ai ||= red(danger)) : (over.real ||= red(real)), 0, 0, R * 2, R * 2);
  if (mode === 'done') marker(ai, BLUE, 'AI'); if (you) marker(you, YOU, 'You'); }

function picture(p, q, col) {                      // side view of the ground, cut along the steepest direction, with the lander on it
  const a = Math.atan2(q.gy, q.gx), n = 60, half = 9, zs = []; for (let i = 0; i <= n; i++) { const t = (i / n * 2 - 1) * half, x = Math.round((p.x + t * Math.cos(a)) * K), y = Math.round((p.y + t * Math.sin(a)) * K); zs.push(site.h[Math.max(0, Math.min(R - 1, y)) * R + Math.max(0, Math.min(R - 1, x))] - q.z); }
  const X = t => 100 + t * 11, Y = z => 86 - z * 11, line = zs.map((z, i) => `${X((i / n * 2 - 1) * half).toFixed(1)},${Y(z).toFixed(1)}`).join(' '), tip = q.safe ? -q.slope : -Math.min(78, Math.max(q.slope * 2.2, 34)), lift = Math.min(1.4, q.bump) * 11;
  return `<svg viewBox="0 0 200 130" role="img" aria-label="Lander ${q.safe ? 'standing' : 'tipped over'}"><polygon points="0,130 ${line} 200,130" fill="#8f887d"/><g transform="translate(100 ${86 - lift}) rotate(${tip.toFixed(1)})" stroke="${col}" stroke-width="3" fill="none" stroke-linejoin="round"><path d="M-17-20L-31 0M17-20L31 0M-37 0h12M25 0h12"/><path d="M-19-40h38l5 20h-48z" fill="${col}"/><path d="M0-40v-9M-7-51q7 7 14 0"/></g></svg>`;
}
const why = q => q.safe ? `Tilt ${q.slope.toFixed(0)}°, tallest bump ${Math.round(q.bump * 100)} cm.` : q.slope > 10 && q.bump > 0.5 ? `Tilt ${q.slope.toFixed(0)}° and a ${Math.round(q.bump * 100)} cm bump under the legs.` : q.slope > 10 ? `The ground tilts ${q.slope.toFixed(0)}°. The limit is 10°.` : `A ${Math.round(q.bump * 100)} cm bump under the legs. The limit is 50 cm.`;
function show() {
  const done = mode === 'done'; $('#map').hidden = $('#real').hidden = !done; $('#main').textContent = done ? 'Next landing site' : 'Land here'; $('#main').disabled = !done && !you; $('#tag').textContent = 'Site ' + round + ', 128 m across';
  if (!done) { over = {}; $('#lead').textContent = 'Tap the photo to choose your landing spot. The AI is choosing its own from the same photo.'; $('#panel').innerHTML = '<ul class="how"><li>Shadows hide craters and boulders.</li><li>The lander tips over if the ground tilts more than 10°.</li><li>A rock taller than 50 cm under its legs is too much.</li></ul>'; }
  else { const a = inspect(site.h, you.x, you.y), b = inspect(site.h, ai.x, ai.y); $('#lead').textContent = a.safe && b.safe ? 'Both landers are standing.' : a.safe ? 'You beat the AI on this one.' : b.safe ? 'The AI landed safely. You didn\'t.' : 'Both landers were lost.';
    $('#panel').innerHTML = `<div class="res">${[['y', 'You', you, a, YOU], ['a', 'AI', ai, b, BLUE]].map(([c, n, p, q, k]) => `<div class="${c}"><h2>${n}</h2>${picture(p, q, k)}<b class="${q.safe ? 'ok' : 'no'}">${q.safe ? 'Safe landing' : 'Tipped over'}</b><p>${why(q)}</p></div>`).join('')}</div>`; }
  const n = done ? round : round - 1; $('#score').innerHTML = `<span>You <strong>${won.you} of ${n}</strong> safe</span><span>AI <strong>${won.ai} of ${n}</strong> safe</span>`;
  for (const [id, l] of [['#map', 'ai'], ['#real', 'real']]) $(id).setAttribute('aria-pressed', layer === l); draw();
}
const clamp = v => Math.max(5, Math.min(M - 5, v));
function land() { if (mode === 'done') return newSite(); if (!you) return; mode = 'done'; real = truth(site.h); won.you += inspect(site.h, you.x, you.y).safe; won.ai += inspect(site.h, ai.x, ai.y).safe; show(); }
cv.onclick = e => { if (mode === 'done') return; const b = cv.getBoundingClientRect(); you = { x: clamp((e.clientX - b.left) / b.width * M), y: clamp((e.clientY - b.top) / b.height * M) }; show(); };
cv.onkeydown = e => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (e.key === 'Enter') { e.preventDefault(); land(); } if (d && mode !== 'done') { e.preventDefault(); you = you ? { x: clamp(you.x + d[0]), y: clamp(you.y + d[1]) } : { x: M / 2, y: M / 2 }; show(); } };
$('#main').onclick = land; $('#map').onclick = () => { layer = layer === 'ai' ? '' : 'ai'; show(); }; $('#real').onclick = () => { layer = layer === 'real' ? '' : 'real'; show(); };
newSite();
}

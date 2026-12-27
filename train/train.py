"""Trains the landing AI: picture in, danger map out. Uses the GPU if there is one. Writes web/model.js.
   python train.py <data folder> <steps> [seconds limit] [start from model.js] [save to]"""
import sys, json, time, base64, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from pathlib import Path
D, N = Path(sys.argv[1]), int(sys.argv[2]); LIM = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9; S, E = 128, 4
dev = "xpu" if hasattr(torch, "xpu") and torch.xpu.is_available() else "cuda" if torch.cuda.is_available() else "cpu"; print("device", dev, flush=True)
def load(n): return np.fromfile(D / f"{n}.img", "f4").reshape(-1, 1, S, S), np.fromfile(D / f"{n}.msk", "u1").reshape(-1, S, S)
X, Y = load("train"); real = load("real") if (D / "real.img").exists() else None; high = load("high") if (D / "high.img").exists() else None; VX, VY = load("val"); A, B, C = 16, 32, 48
class Net(nn.Module):
    def __init__(s):
        super().__init__(); c = lambda i, o, d=1: nn.Conv2d(i, o, 3, padding=d, dilation=d)
        s.L = nn.ModuleList([c(1, A), c(A, A), c(A, B), c(B, B), c(B, C), c(C, C, 2), c(C, C, 4), c(C + B, B), c(B + A, A), c(A, 1)])
    def forward(s, x):
        L, r = s.L, F.relu; a = r(L[1](r(L[0]((x - .42) * 4)))); b = r(L[3](r(L[2](F.avg_pool2d(a, 2))))); c = r(L[4](F.avg_pool2d(b, 2)))
        c = c + r(L[5](c)); c = c + r(L[6](c)); up = lambda v: F.interpolate(v, scale_factor=2, mode="nearest")
        return L[9](r(L[8](torch.cat([up(r(L[7](torch.cat([up(c), b], 1)))), a], 1))))[:, 0]
torch.manual_seed(0); net = Net()
if len(sys.argv) > 4:                                                  # carry on from an earlier web/model.js
    for q, p in zip(json.loads(Path(sys.argv[4]).read_text().split("=", 1)[1].split(";\nif")[0]), net.L): p.weight.data = torch.from_numpy((np.frombuffer(base64.b64decode(q["w"]), "i1").reshape(p.weight.shape) * np.array(q["s"])[:, None, None, None]).astype("f4")); p.bias.data = torch.tensor(q["b"])
net = net.to(dev); PK = 1.6e-3 if len(sys.argv) > 4 else 4e-3; BS = 32; opt = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=1e-4); sch = torch.optim.lr_scheduler.OneCycleLR(opt, PK, N)
r = np.random.default_rng(0); t0 = time.time(); run = []
for i in range(N):
    j = np.sort(r.integers(0, len(X), BS)); x, y = X[j], Y[j].astype("f4")
    if real: m = np.sort(r.integers(0, len(real[0]), 12)); x[-12:], y[-12:] = real[0][m], real[1][m]      # 12 of 32 are real NASA ground
    if high: m = np.sort(r.integers(0, len(high[0]), 10)); x[:10], y[:10] = high[0][m], high[1][m]           # 10 of 32 have a high Sun
    if r.random() < .5: x, y = x[:, :, ::-1].copy(), y[:, ::-1].copy()
    if r.random() < .5: g = r.normal(0, 1, (BS, 1, S // 2, S // 2)).repeat(2, 2).repeat(2, 3); x = x * (1 + g * r.uniform(0, .07, (BS, 1, 1, 1)))   # soil texture
    if high and r.random() < .6: g = torch.from_numpy(r.normal(0, 1, (BS, 1, 9, 9)).astype("f4")); g = F.interpolate(g, (S, S), mode="bicubic").numpy(); x = x * np.exp(g * r.uniform(0, .13, (BS, 1, 1, 1)))   # light and dark soil that is not a slope
    if r.random() < .3: x = (x + np.roll(x, 1, 2) + np.roll(x, 1, 3) + np.roll(x, (1, 1), (2, 3))) / 4 if r.random() < .5 else x ** r.uniform(.8, 1.25); x = x * .42 / np.maximum(.02, x.mean((1, 2, 3), keepdims=True))
    x = np.clip(x * r.uniform(.85, 1.18, (BS, 1, 1, 1)) + r.normal(0, .006, x.shape), 0, 1).astype("f4")
    x, y = torch.from_numpy(x).to(dev), torch.from_numpy(y).to(dev); l = F.binary_cross_entropy_with_logits(net(x)[:, E:-E, E:-E], y[:, E:-E, E:-E]); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step()
    if i % 50 == 49: run.append(l.item())
    if i % 500 == 499: print(i + 1, round(float(np.mean(run[-10:])), 4), round(time.time() - t0), "s", flush=True)
    if time.time() - t0 > LIM: break
with torch.no_grad(): o = torch.cat([net(torch.from_numpy(VX[k:k + 32]).to(dev)).cpu() for k in range(0, len(VX), 32)]).numpy()[:, E:-E, E:-E]
y = VY[:, E:-E, E:-E]; q = o > 0; print("unseen sites: accuracy", (q == y).mean().round(4), "danger found", q[y == 1].mean().round(4), "danger right", (y[q] == 1).mean().round(4))
out = []
for p in net.L:
    w, b = p.weight.detach().cpu().numpy(), p.bias.detach().cpu().numpy(); s = np.abs(w).max((1, 2, 3)) / 127
    out.append(dict(o=w.shape[0], i=w.shape[1], s=[float(f"{v:.5g}") for v in s], b=[float(f"{v:.5g}") for v in b], w=base64.b64encode(np.round(w / s[:, None, None, None]).astype("i1").tobytes()).decode()))
f = Path(sys.argv[5]) if len(sys.argv) > 5 else Path(__file__).parent.parent / "web/model.js"; f.write_text("const MODEL = " + json.dumps(out) + ";\nif (typeof module !== 'undefined') module.exports = MODEL;\n"); print("SAVED", f.stat().st_size // 1024, "KB", flush=True)

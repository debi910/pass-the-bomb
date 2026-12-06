// SIMULATED phone flaws: uneven speaker response (notches/tilt) + clock mismatch + noise.
const M = require('../src/modem.js');
let seed = 777; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
function biquad(x, b0, b1, b2, a1, a2) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
function peak(x, sr, f, gainDb, Q) { const A = Math.pow(10, gainDb / 40), w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + al / A; return biquad(x, (1 + al * A) / a0, -2 * c / a0, (1 - al * A) / a0, -2 * c / a0, (1 - al / A) / a0); }
function resample(x, r) { const n = Math.floor(x.length / r), y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i * r, k = Math.floor(t), f = t - k; y[i] = (x[k] || 0) * (1 - f) + (x[k + 1] || 0) * f; } return y; }
function trial(sym, notches, ppm, snr) {
  const sr = 48000, msg = { t: 0, from: 1, to: 2, hop: Math.floor(rnd() * 256), fuse: Math.floor(rnd() * 256), gid: 91 };
  let x = new Float32Array(sr * 2.5); const tx = M.encode(M.pack(msg), sr, { sym }), pre = Math.floor(rnd() * sr * 0.4);
  x.set(tx, pre);
  for (let k = 0; k < notches; k++) x = peak(x, sr, 1500 + rnd() * 3000, -(10 + rnd() * 15), 3);
  x = resample(x, 1 + ppm * 1e-6);
  let p = 0; for (const v of x) p += v * v; const nr = Math.sqrt(p / x.length) / Math.pow(10, snr / 20);
  for (let i = 0; i < x.length; i++) x[i] += nr * gauss();
  let got = null; const d = new M.Decoder(sr, { sym }, q => { if (!got) got = q; });
  for (let i = 0; i < x.length; i += 2048) d.push(x.subarray(i, i + 2048));
  return got ? (JSON.stringify(M.unpack(got.bytes)) === JSON.stringify(msg) ? 'ok' : 'wrong') : 'miss';
}
const rows = [], T = +process.argv[2] || 30;
for (const sym of [0.08, 0.05]) for (const [name, n, ppm, snr] of [['clean', 0, 0, 20], ['1 speaker notch', 1, 0, 10], ['3 notches', 3, 0, 10], ['clock +500 ppm', 0, 500, 10], ['clock +2000 ppm', 0, 2000, 10], ['3 notches + 1000 ppm + 5 dB noise', 3, 1000, 5]]) {
  const c = { ok: 0, miss: 0, wrong: 0 }; for (let t = 0; t < T; t++) c[trial(sym, n, ppm, snr)]++;
  rows.push({ sym_ms: sym * 1000, condition: name, ...c, pct: Math.round(100 * c.ok / T) });
}
console.table(rows);

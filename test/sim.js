// SIMULATED channel test for the modem (not a real-room result).
// Adds delay, gain loss, white noise, chatter-like noise and room echo, then decodes.
// Usage: node test/sim.js [trials]
const M = require('../src/modem.js');
const trials = +process.argv[2] || 40;
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

function babble(n, sr, amp) { // crude "people talking": random harmonic voices 100-300 Hz
  const out = new Float32Array(n);
  for (let v = 0; v < 4; v++) {
    const f0 = 100 + rnd() * 200, env = 3 + rnd() * 4;
    for (let h = 1; h <= 25; h++) {
      const a = amp / h, ph = rnd() * 6.28;
      for (let i = 0; i < n; i++) out[i] += a * Math.sin(2 * Math.PI * f0 * h * i / sr + ph) * (0.5 + 0.5 * Math.sin(2 * Math.PI * env * i / sr));
    }
  }
  return out;
}

function echo(x, sr, rt) { // sparse exponentially decaying reflections
  const y = Float32Array.from(x), taps = [];
  for (let k = 0; k < 40; k++) { const d = Math.floor(rnd() * rt * sr); taps.push([d, 0.5 * Math.exp(-6.9 * d / (rt * sr)) * (rnd() < 0.5 ? -1 : 1)]); }
  for (const [d, g] of taps) for (let i = d; i < x.length; i++) y[i] += g * x[i - d];
  return y;
}

function trial(sr, sym, snrDb, bab, rt) {
  const msg = { t: 0, from: Math.floor(rnd() * 8), to: Math.floor(rnd() * 8), hop: Math.floor(rnd() * 256), fuse: Math.floor(rnd() * 256), gid: Math.floor(rnd() * 256) };
  const tx = M.encode(M.pack(msg), sr, { sym });
  const pre = Math.floor(rnd() * sr * 0.5), n = pre + tx.length + sr * 0.5;
  let x = new Float32Array(n);
  const gain = 0.05 + rnd() * 0.2;
  for (let i = 0; i < tx.length; i++) x[pre + i] = tx[i] * gain;
  if (rt) x = echo(x, sr, rt);
  const sigRms = gain * 0.9 / Math.SQRT2, nr = sigRms / Math.pow(10, snrDb / 20);
  const b = bab ? babble(n, sr, sigRms * bab) : null;
  for (let i = 0; i < n; i++) x[i] += nr * gauss() + (b ? b[i] : 0);
  let got = null;
  const d = new M.Decoder(sr, { sym }, p => { if (!got) got = p; });
  for (let i = 0; i < n; i += 2048) d.push(x.subarray(i, i + 2048));
  if (!got) return 'miss';
  return JSON.stringify(M.unpack(got.bytes)) === JSON.stringify(msg) ? 'ok' : 'wrong';
}

const rows = [];
for (const sym of [0.08, 0.06, 0.05])
  for (const [name, snr, bab, rt] of [['quiet room', 20, 0, 0], ['echoey hostel room', 15, 0, 0.3], ['chatter (equal loudness)', 15, 1, 0.2], ['loud chatter (2x)', 10, 2, 0.3], ['very noisy (0 dB)', 0, 1, 0.3], ['brutal (-6 dB, 4x chatter)', -6, 4, 0.4]])
    for (const sr of [48000, 44100]) {
      const c = { ok: 0, miss: 0, wrong: 0 };
      for (let t = 0; t < trials; t++) c[trial(sr, sym, snr, bab, rt)]++;
      rows.push({ sym_ms: sym * 1000, sr, channel: name, ok: c.ok, miss: c.miss, wrong: c.wrong, pct: Math.round(100 * c.ok / trials), packet_s: +(sym * M.NSYM).toFixed(2) });
    }
console.table(rows);
const bad = rows.filter(r => r.wrong > 0);
if (bad.length) { console.error('WRONG DECODES (CRC false positive):', bad.length); process.exitCode = 1; }

// False-alarm check: 60 s of noise + chatter with no packet must decode nothing.
{
  const sr = 48000, n = sr * 60, x = babble(n, sr, 0.05);
  for (let i = 0; i < n; i++) x[i] += 0.02 * gauss();
  let fa = 0;
  const d = new M.Decoder(sr, {}, () => fa++);
  for (let i = 0; i < n; i += 2048) d.push(x.subarray(i, i + 2048));
  console.log('False packets in 60 s of noise + chatter:', fa);
  if (fa) process.exitCode = 1;
}

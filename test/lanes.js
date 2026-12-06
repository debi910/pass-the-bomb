// SIMULATED: two rooms on different pitch lanes chirp at the SAME moment; both must still decode.
const M = require('../src/modem.js'); const sr = 48000; let res = { same: 0, diff: 0 }, T = 20;
for (const [name, b1, b2] of [['same lane', 1500, 1500], ['different lanes', 1500, 3700]]) {
  let both = 0;
  for (let t = 0; t < T; t++) {
    const x = new Float32Array(sr * 2.5), a = M.encode([1, t, 3, 4], sr, { base: b1 }), b = M.encode([9, t, 7, 6], sr, { base: b2 }), off = Math.floor(Math.random() * 4000);
    for (let i = 0; i < a.length; i++) x[2000 + i] += 0.3 * a[i]; for (let i = 0; i < b.length; i++) x[2000 + off + i] += 0.25 * b[i];
    for (let i = 0; i < x.length; i++) x[i] += 0.02 * (Math.random() * 2 - 1);
    let ga = 0, gb = 0; const da = new M.Decoder(sr, { base: b1 }, p => { if (p.bytes[0] === 1) ga = 1 }), db = new M.Decoder(sr, { base: b2 }, p => { if (p.bytes[0] === 9) gb = 1 });
    for (let i = 0; i < x.length; i += 2048) { da.push(x.subarray(i, i + 2048)); db.push(x.subarray(i, i + 2048)); }
    both += ga && gb;
  }
  console.log(name + ': both rooms decoded ' + both + '/' + T);
}

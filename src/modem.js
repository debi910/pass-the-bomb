/* Pass the Bomb sound modem: tiny MFSK over speaker -> mic.
 * Packet = 4 preamble symbols + 10 data symbols (4 bytes + CRC8, 4 bits per symbol).
 * Even symbols use band A, odd symbols use band B, so a room echo of the previous
 * symbol lands in the other band and cannot be mistaken for the current one. */
(function (root) {
  'use strict';
  var PRE = [15, 0, 15, 0];          // preamble nibbles (A15, B0, A15, B0)
  var NSYM = 14;                      // 4 preamble + 10 data symbols

  function crc8(b) {                  // CRC-8, poly 0x07
    var c = 0;
    for (var i = 0; i < b.length; i++) {
      c ^= b[i];
      for (var j = 0; j < 8; j++) c = c & 0x80 ? ((c << 1) ^ 7) & 255 : (c << 1) & 255;
    }
    return c;
  }

  function cfg(sr, o) {
    o = o || {};
    var sym = o.sym || 0.08;          // symbol length in seconds
    var sp = 5 / sym;                 // tone spacing (Hz), a multiple of 1/symbol
    var a0 = o.base || 1500;
    var N = Math.round(sr * sym);
    var fa = [], fb = [];
    for (var i = 0; i < 16; i++) { fa.push(a0 + i * sp); fb.push(a0 + (17 + i) * sp); }
    return { sr: sr, sym: sym, N: N, H: Math.round(N / 4), W: Math.round(N * 0.7), fa: fa, fb: fb };
  }

  function nibbles(bytes) {
    var d = bytes.concat([crc8(bytes)]), n = PRE.slice();
    d.forEach(function (x) { n.push(x >> 4, x & 15); });
    return n;
  }

  // bytes: array of 4 numbers 0..255 -> Float32Array of samples
  function encode(bytes, sr, o) {
    var c = cfg(sr, o), n = nibbles(bytes), out = new Float32Array(c.N * NSYM);
    var R = Math.round(sr * 0.004);   // 4 ms fade in/out to avoid clicks
    n.forEach(function (v, k) {
      var f = (k % 2 ? c.fb : c.fa)[v], w = 2 * Math.PI * f / sr, off = k * c.N;
      for (var i = 0; i < c.N; i++) {
        var g = i < R ? i / R : i > c.N - R ? (c.N - i) / R : 1;
        out[off + i] = 0.9 * g * Math.sin(w * i);
      }
    });
    return out;
  }

  function goertzel(buf, start, len, f, sr) {
    var w = 2 * Math.PI * f / sr, k = 2 * Math.cos(w), s1 = 0, s2 = 0;
    for (var i = 0; i < len; i++) { var s = buf[start + i] + k * s1 - s2; s2 = s1; s1 = s; }
    return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - k * s1 * s2)) / len;
  }

  function best(buf, start, len, fs, sr) {
    var m = fs.map(function (f) { return goertzel(buf, start, len, f, sr); });
    var i1 = 0;
    for (var i = 1; i < 16; i++) if (m[i] > m[i1]) i1 = i;
    var m2 = 0;
    for (i = 0; i < 16; i++) if (i !== i1 && m[i] > m2) m2 = m[i];
    return { i: i1, r: m[i1] / (m2 + 1e-9), e: m[i1] };
  }

  // Streaming decoder. push() raw mic samples; onPacket({bytes, q}) fires on a valid CRC.
  function Decoder(sr, o, onPacket) {
    var c = cfg(sr, o), cap = c.N * (NSYM + 2) * 2;
    var buf = new Float32Array(cap), fill = 0, since = 0, recs = [], cool = 0;
    var minR = (o && o.minRatio) || 1.6;
    this.cfg = c;
    this.level = 0;
    this.reset = function () { fill = 0; since = 0; recs = []; cool = 0; };
    this.push = function (x) {
      for (var i = 0; i < x.length; i++) {
        if (fill === cap) { buf.copyWithin(0, cap / 2); fill = cap / 2; }
        buf[fill++] = x[i];
        this.level = this.level * 0.9995 + Math.abs(x[i]) * 0.0005;
        if (++since >= c.H && fill >= c.W) { since = 0; step(fill - c.W); }
      }
    };
    function step(st) {
      recs.push({ a: best(buf, st, c.W, c.fa, sr), b: best(buf, st, c.W, c.fb, sr) });
      var L = 4 * (NSYM - 1) + 1;
      if (recs.length > L + 8) recs.shift();
      if (cool > 0) { cool--; return; }
      if (recs.length < L) return;
      var s = recs.length - L, q = 0;
      for (var k = 0; k < 4; k++) {
        var r = recs[s + 4 * k][k % 2 ? 'b' : 'a'];
        if (r.i !== PRE[k] || r.r < minR) return;
        q += r.r;
      }
      var nb = [];
      for (k = 4; k < NSYM; k++) { var d = recs[s + 4 * k][k % 2 ? 'b' : 'a']; nb.push(d.i); q += d.r; }
      var bytes = [];
      for (k = 0; k < 10; k += 2) bytes.push((nb[k] << 4) | nb[k + 1]);
      if (crc8(bytes.slice(0, 4)) !== bytes[4]) return;
      cool = 4 * NSYM;                 // ignore the tail of this packet
      onPacket({ bytes: bytes.slice(0, 4), q: q / NSYM });
    }
  }

  // Message helpers: type(2) from(3) to(3) | hop | fuse(0.1 s units) | game id
  var T = { THROW: 0, ACK: 1, JOIN: 2, BOOM: 3 };
  function pack(m) { return [((m.t & 3) << 6) | ((m.from & 7) << 3) | (m.to & 7), m.hop & 255, m.fuse & 255, m.gid & 255]; }
  function unpack(b) { return { t: b[0] >> 6, from: (b[0] >> 3) & 7, to: b[0] & 7, hop: b[1], fuse: b[2], gid: b[3] }; }

  var M = { encode: encode, Decoder: Decoder, crc8: crc8, cfg: cfg, pack: pack, unpack: unpack, T: T, NSYM: NSYM };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.Modem = M;
})(this);

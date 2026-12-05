# Changelog

All work was created during Minimalist Hack (submission period Dec 5 2026 19:00 EET to Dec 7 2026 17:00 EET).

## 2026-12-06 (IST)
- Sound modem (`src/modem.js`): 16-tone MFSK in two alternating bands, 4-symbol preamble, 4-byte payload + CRC-8, streaming Goertzel decoder.
- Addressed messages (type, from, to, hop, fuse, game id) so every phone can overhear but only the target catches.
- Link test page (`linktest.html`): throw/ACK benchmark with retries, live mic level, results history and copy-out.
- Simulated channel test (`test/sim.js`) and headless-Chrome end-to-end test with a fake mic (`test/e2e.js`).

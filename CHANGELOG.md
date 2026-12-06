# Changelog

All work was created during Minimalist Hack (submission period Dec 5 2026 19:00 EET to Dec 7 2026 17:00 EET).

## 2026-12-06 (IST)
- Sound modem (`src/modem.js`): 16-tone MFSK in two alternating bands, 4-symbol preamble, 4-byte payload + CRC-8, streaming Goertzel decoder.
- Addressed messages (type, from, to, hop, fuse, game id) so every phone can overhear but only the target catches.
- Link test page (`linktest.html`): throw/ACK benchmark with retries, live mic level, results history and copy-out.
- Simulated channel test (`test/sim.js`) and headless-Chrome end-to-end test with a fake mic (`test/e2e.js`).
- Game (`index.html`, built from `src/game.html`): one-button lobby by sound, colour clash resolution, hidden fuse carried in each throw, throw only counts after the target's ACK, retries, "too noisy" failure, explosions, ghost jamming, revenge start, winner screen.
- Practice mode: two computer players that throw and catch through your own speaker and mic.
- Phone-flaw simulation (`test/devsim.js`) and a two-browser full-game test through a simulated room (`test/game2.js`).
- Polished UI: 3D-shaded bomb with tilt (pointer/gyroscope), orbiting player orbs, aiming beam, fuse sparks, sound-wave rings on every chirp, throw/catch animations, explosion particles + shockwave + screen shake, win confetti, reduced-motion support.
- Rooms: joining phones scan for nearby rooms by sound, are offered the closest one first (tap = next / new room, hold = join). Every packet carries the room id, so other groups' chirps are ignored. Three-browser test: two rooms side by side, one plays a full game while the other stays untouched.
- Pitch lanes: 3 non-overlapping frequency lanes (1.5–3.6, 3.7–5.8, 5.9–8.0 kHz). Scanning listens on all lanes; a new room takes the lowest lane no nearby room uses. Simulated: two rooms chirping at the same moment both decode 20/20 on different lanes vs 0/20 on the same lane.
- Fixes from first real phone+laptop test (Debi, 2026-12-06): answers took ~2 s to arrive but the wait window was 2.0 s, so most good catches were counted as failures (window now 3.7 s, late answers still count). Bomb hop number is now the authority, so a phone never keeps a stale bomb (this caused "both phones say the other won"). Screen wake lock. Clearer how-to and practice text. Game test with 1.5 s added latency passes.

// Two real browser pages play a full game; audio between them goes through a SIMULATED room
// (gain loss + echo + noise). Checks: lobby discovery, start, throw+ACK handoff, explosion, winner.
const { chromium } = require('playwright'); const path = require('path');
const sr = 48000, DELAY = +process.env.DELAY || 0, Q = []; // DELAY: extra real-world latency (ms) per sound, like phone audio buffers
function room(s) { const y = new Float32Array(s.length + 9600); for (let i = 0; i < s.length; i++) { y[i] += 0.15 * s[i]; y[i + 4800] += 0.04 * s[i]; y[i + 9000] -= 0.02 * s[i]; } for (let i = 0; i < y.length; i++) y[i] += 0.01 * (Math.random() * 2 - 1); return Array.from(y); }
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pages = [await b.newPage(), await b.newPage(), await b.newPage()];
  for (const p of pages) { p.on('pageerror', e => console.log('PAGEERROR', e.stack)); await p.goto('file://' + path.resolve('index.html') + '?test'); }
  // relay: every 100 ms move audio a page played into the other page's mic (plus silence filler)
  let stop = false;
  (async () => { try { while (!stop) { for (let k = 0; k < 3; k++) { const out = await pages[k].evaluate(() => window.__ptb ? window.__ptb.out.splice(0) : []); for (const s of out) Q.push({ at: Date.now() + DELAY, k, s: room(s) }); }
      while (Q.length && Q[0].at <= Date.now()) { const it = Q.shift(); for (let j = 0; j < 3; j++) if (j !== it.k) await pages[j].evaluate(a => window.__ptb && window.__ptb.feed(a), it.s); }
      for (const p of pages) await p.evaluate(n => window.__ptb && window.__ptb.feed(new Array(n).fill(0).map(() => 0.005 * (Math.random() * 2 - 1))), 4800); await new Promise(r => setTimeout(r, 60)); } } catch (e) { if (!stop) throw e; } })();
  const st = p => p.evaluate(() => { const S = window.__ptbState; return { room: document.getElementById('pillt').textContent, phase: S.phase, me: S.me, holder: S.holder, alive: S.alive.slice(), msg: document.getElementById('msg').textContent }; });
  const btn = async (p, ms) => { const bb = await p.locator('#btn').boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); };
  await btn(pages[0], 50); await pages[0].waitForTimeout(9000); // A: no rooms heard -> creates room
  await btn(pages[1], 50); await pages[0].waitForTimeout(9000); // B: hears A's room
  console.log('B pick screen:', (await st(pages[1])).msg); await btn(pages[1], 1000); // hold = join A's room
  await btn(pages[2], 50); await pages[0].waitForTimeout(9000); // C: hears the room
  await btn(pages[2], 100); await pages[0].waitForTimeout(300); console.log('C option 2:', (await st(pages[2])).msg); await btn(pages[2], 1000); // tap = next (new room), hold = create
  await pages[0].waitForTimeout(6000);
  console.log('lobby', await st(pages[0]), await st(pages[1]), await st(pages[2]));
  await btn(pages[0], 1500); // hold to start
  await pages[0].waitForTimeout(3000);
  let a = await st(pages[0]), c = await st(pages[1]);
  console.log('started', a, c);
  let handoffs = 0;
  for (let t = 0; t < 40; t++) {
    a = await st(pages[0]); c = await st(pages[1]);
    if (a.phase === 'over' || c.phase === 'over') break;
    const h = [a, c].findIndex(s => s.holder === s.me && s.alive.includes(s.me));
    if (h >= 0) { const before = h; await btn(pages[h], 300); await pages[0].waitForTimeout(3500); const s2 = await st(pages[1 - before]); if (s2.holder === s2.me) handoffs++; console.log('throw by', before, '->', s2.holder === s2.me ? 'CAUGHT' : 'not caught', s2.msg); }
    else await pages[0].waitForTimeout(1000);
  }
  await pages[0].waitForTimeout(4000);
  a = await st(pages[0]); c = await st(pages[1]);
  const z = await st(pages[2]); console.log('end', a, c, 'C:', z, 'handoffs', handoffs);
  stop = true; await b.close();
  const ok = a.phase === 'over' && c.phase === 'over' && handoffs >= 2 && z.phase === 'lobby' && z.room !== a.room && /lane 2/.test(z.room) && /lane 1/.test(a.room);
  console.log(ok ? 'GAME E2E PASS' : 'GAME E2E FAIL'); process.exit(ok ? 0 : 1);
})();

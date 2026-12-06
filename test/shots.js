// Screenshots of key states on a phone-sized viewport (test mode, no real mic).
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('file://' + path.resolve('index.html') + '?test');
  const out = process.argv[2];
  await p.waitForTimeout(600); await p.screenshot({ path: out + '/1-intro.png' });
  await p.locator('#btn').click({force:true}); await p.waitForTimeout(800); await p.screenshot({ path: out + '/2-lobby.png' });
  const bb = await p.locator('#btn').boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await p.mouse.down(); await p.waitForTimeout(1500); await p.mouse.up(); await p.waitForTimeout(900);
  await p.screenshot({ path: out + '/3-holding.png' });
  await p.mouse.down(); await p.waitForTimeout(800); await p.screenshot({ path: out + '/4-aiming.png' }); await p.mouse.up();
  await p.waitForTimeout(400); await p.screenshot({ path: out + '/5-throwing.png' });
  await p.evaluate(() => { const S = window.__ptbState; S.flight = null; S.holder = S.me; S.fuseEnd = performance.now() + 2500; });
  await p.waitForTimeout(1800); await p.screenshot({ path: out + '/6-hot.png' });
  await p.waitForTimeout(950); await p.screenshot({ path: out + '/7-boom.png' });
  await b.close();
})();

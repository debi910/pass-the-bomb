// End-to-end: Chrome with a fake mic playing a recorded THROW packet; the page must catch it and ACK.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + process.argv[2], '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  await p.addInitScript(() => localStorage.ptbMe = '0');
  await p.goto('file://' + path.resolve('linktest.html'));
  await p.click('#start');
  await p.waitForTimeout(9000);
  const log = await p.textContent('#log');
  console.log(log);
  const ok = /caught throw from Blue hop 42/.test(log);
  console.log(ok ? 'E2E PASS' : 'E2E FAIL');
  await b.close();
  process.exit(ok ? 0 : 1);
})();

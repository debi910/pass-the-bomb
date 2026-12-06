// Inlines src/modem.js into the HTML pages so each output is one standalone file.
const fs = require('fs');
const modem = fs.readFileSync('src/modem.js', 'utf8');
for (const [src, out] of [['src/linktest.html', 'linktest.html'], ['src/game.html', 'index.html']]) {
  const html = fs.readFileSync(src, 'utf8').replace('/*MODEM*/', () => modem);
  fs.writeFileSync(out, html);
  console.log(out, Buffer.byteLength(html), 'bytes');
}

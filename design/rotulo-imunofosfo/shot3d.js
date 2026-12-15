const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const jobs = [
    { name: 'frasco_3d_frente.png', w: 1400, h: 1600, a: '0' },
    { name: 'frasco_3d_3angulos.png', w: 2400, h: 1400, a: '-130,0,130' },
    { name: 'frasco_3d_costas.png', w: 1400, h: 1600, a: '180' },
  ];
  for (const j of jobs) {
    const p = await b.newPage({ viewport: { width: j.w, height: j.h } });
    p.on('console', m => console.log('console:', m.text()));
    p.on('pageerror', e => console.log('pageerror:', e.message));
    await p.goto('file://' + path.join(__dirname, `bottle.html?w=${j.w}&h=${j.h}&a=${j.a}`));
    await p.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
    await p.screenshot({ path: path.join(__dirname, j.name) });
    await p.close();
    console.log('ok', j.name);
  }
  await b.close();
})();

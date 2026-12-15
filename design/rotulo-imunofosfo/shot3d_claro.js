const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'] });
  for (const j of [{ name: 'frasco_claro_3angulos.png', w: 2400, h: 1400, a: '-130,0,130' }, { name: 'frasco_claro_costas.png', w: 1400, h: 1600, a: '180' }]) {
    const p = await b.newPage({ viewport: { width: j.w, height: j.h } });
    await p.goto('file://' + path.join(__dirname, `bottle.html?w=${j.w}&h=${j.h}&a=${j.a}&tex=rotulo_claro.png`));
    await p.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
    await p.screenshot({ path: path.join(__dirname, j.name) }); await p.close(); console.log('ok', j.name);
  }
  await b.close();
})();

const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  await p.goto('https://americanutrition.com/pages/batch?l=10326US', { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(8000);
  await p.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      if ((s.position === 'fixed' || s.position === 'sticky') && el.getBoundingClientRect().top > 300) el.style.display = 'none';
    }
  });
  await p.waitForTimeout(500);
  const pos = await p.evaluate(() => {
    const f = t => { const x=[...document.querySelectorAll('body *')].find(e=>e.childElementCount===0 && e.textContent.trim()===t); return x? x.getBoundingClientRect().top+scrollY : null; };
    return { enc: f('Batch encontrado'), sit: f('SITUAÇÃO') || f('Situação'), laudo: f('LAUDO DE PUREZA') || f('Laudo de pureza') };
  });
  console.log(JSON.stringify(pos));
  await p.screenshot({ path: 'lote_clean.png', fullPage: true });
  await b.close();
})();

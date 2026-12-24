const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const check=`<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/><path d="M6 10.5l2.6 2.6L14 7.5"/></svg>`;
const claims=[['Bioidentical formula','1,950 mg per serving'],['Original synthesis','Developed with the original method'],['Nano-micronized','High-purity raw material'],['Purity report','For every batch'],['Made in the USA','GMP-certified facility'],['3 capsules a day','Part of your daily routine']];
const page=(theme)=>{const dark=theme==='escuro';return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'InterT';font-weight:400;src:url(fonts/Inter-400.ttf)}@font-face{font-family:'InterT';font-weight:800;src:url(fonts/Inter-800.ttf)}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:${dark?'#0C2152':'transparent'};font-family:'InterT',sans-serif;-webkit-font-smoothing:antialiased}
.claims{width:490px;padding:24px;color:${dark?'#fff':'#0A1A3F'}}
h4{font-size:13.5px;font-weight:800;letter-spacing:3px;text-transform:uppercase;color:${dark?'#C9D8F7':'#163A7E'};margin-bottom:7px;display:flex;align-items:center;gap:10px}
h4::before{content:'';width:18px;height:3px;background:#E1283F;border-radius:2px}
ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:6px}
li{display:flex;gap:10px;align-items:flex-start}
li svg{width:24px;height:24px;flex:none;margin-top:1px;fill:none;stroke:${dark?'#7FA6F2':'#2A5BD7'};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
b{display:block;font-size:16px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;line-height:1.2}
span{display:block;font-size:14px;color:${dark?'#9FB3DC':'#5B6B8C'};margin-top:3px;line-height:1.25}
</style></head><body><div class="claims"><h4>Why ImunoFosfo</h4><ul>${claims.map(([a,b])=>`<li>${check}<div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ul></div></body></html>`};
(async()=>{const b=await chromium.launch();
for(const t of ['escuro','claro']){const p=await b.newPage();const f=path.join(__dirname,'why_'+t+'.html');fs.writeFileSync(f,page(t));await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);
const r=await p.$eval('.claims',e=>{const x=e.getBoundingClientRect();return{w:Math.ceil(x.width),h:Math.ceil(x.height)}});
await p.addStyleTag({content:`@page{size:${r.w}px ${r.h}px;margin:0}html,body{width:${r.w}px;height:${r.h}px;overflow:hidden}`});
await p.pdf({path:path.join(__dirname,`why_imunofosfo_${t}.pdf`),width:r.w+'px',height:r.h+'px',printBackground:true,pageRanges:'1'});
await p.setViewportSize({width:r.w,height:r.h});await p.screenshot({path:path.join(__dirname,`why_${t}_prev.png`)});
console.log(t,r);await p.close();}
await b.close();})();

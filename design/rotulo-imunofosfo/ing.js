const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const {chromium}=require('playwright');
const dir=__dirname,BLUE='#1E3F8C';
const ff=[400,600,700,900].map(w=>`@font-face{font-family:'InterT';font-weight:${w};src:url(fonts/Inter-${w}.ttf)}`).join('');
const txt='Microcrystalline cellulose (stabilizer), gelatin (capsule), silicon dioxide (anti-caking agent).';
const html=`<!doctype html><html><head><meta charset="utf-8"><style>${ff}*{margin:0;padding:0}html,body{background:transparent}
.t{width:580px;padding:4px 8px;font-family:'InterT';color:${BLUE};font-size:17px;line-height:1.4;text-transform:uppercase;letter-spacing:.2px;-webkit-font-smoothing:antialiased}
b{font-weight:900}</style></head><body><p class="t"><b>Other ingredients:</b> ${txt}</p></body></html>`;
(async()=>{const f=path.join(dir,'ing.html');fs.writeFileSync(f,html);const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);
const r=await p.$eval('.t',e=>{const x=e.getBoundingClientRect();return{w:Math.ceil(x.width),h:Math.ceil(x.height)}});
await p.addStyleTag({content:`@page{size:${r.w}px ${r.h}px;margin:0}html,body{width:${r.w}px;height:${r.h}px;overflow:hidden}`});
const ed=path.join(dir,'other_ingredients_editavel.pdf');await p.pdf({path:ed,width:r.w+'px',height:r.h+'px',printBackground:true,pageRanges:'1'});
const raw=path.join(dir,'ing_outl.svg');execFileSync('pdftocairo',['-svg',ed,raw]);let s=fs.readFileSync(raw,'utf8');
const g={};s.replace(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"\/>\s*<\/g>/g,(m,id,d)=>(g[id]=d,m));
s=s.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([^"]+)" y="([^"]+)"\/>/g,(m,id,x,y)=>g[id]!==undefined?`<path transform="translate(${x},${y})" d="${g[id]}"/>`:'');
s=s.replace(/<g id="glyph-[\d-]+">[\s\S]*?<\/g>/g,'');if(/<use /.test(s))throw new Error('use');
fs.writeFileSync(path.join(dir,'other_ingredients_vetorizado.svg'),s);
const p2=await b.newPage();await p2.setContent(`<!doctype html><style>@page{size:${r.w}px ${r.h}px;margin:0}html,body{margin:0}svg{display:block;width:${r.w}px;height:${r.h}px}</style>${s.replace(/^<\?xml[^>]*>/,'')}`);
await p2.pdf({path:path.join(dir,'other_ingredients_vetorizado.pdf'),width:r.w+'px',height:r.h+'px',printBackground:true,pageRanges:'1'});
await b.close();console.log('ok',r);})();

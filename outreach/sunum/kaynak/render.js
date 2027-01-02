// node render.js <deckdir> <out.pdf|png-dir> [slideId]
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
(async () => {
  const [,, dir, out, only] = process.argv;
  const deck = JSON.parse(fs.readFileSync(path.join(dir,'project/deck.json')));
  const css = fs.readFileSync(path.join(dir,'project/deck.css'),'utf8');
  const fonts = Object.values(deck.faces).map(f=>`<link rel="stylesheet" href="${f.href}">`).join('');
  const ids = only ? [only] : deck.order;
  const slides = ids.map(id=>fs.readFileSync(path.join(dir,`project/slides/${id}.html`),'utf8').replace(/<aside>[\s\S]*?<\/aside>/,'')).join('\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"><base href="file://${path.resolve(dir)}/">${fonts}<style>${css}
  @page{size:1920px 1080px;margin:0} html,body{margin:0} section{width:1920px;height:1080px;overflow:hidden;position:relative;page-break-after:always}
  x-shape{display:inline-block;clip-path:polygon(0 35%,65% 35%,65% 0,100% 50%,65% 100%,65% 65%,0 65%)}</style></head><body>${slides}</body></html>`;
  fs.writeFileSync(path.join(dir,'_render.html'), html);
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1920,height:1080}});
  await p.goto('file://'+path.resolve(dir,'_render.html'), {waitUntil:'networkidle'}); await p.evaluate(()=>document.fonts.ready);
  if (out.endsWith('.pdf')) await p.pdf({path:out, width:'1920px', height:'1080px', printBackground:true});
  else await p.screenshot({path:out});
  await b.close();
})();

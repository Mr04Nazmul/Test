// Draws the sheets of number plates, painted words and dials.
// CHROME=<browser> node signs.mjs <Noto Sans Bengali 700 .woff2>, SIL Open Font License.
// Cells are in pixels of 2048; the sheets are saved at half that.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url))
const plate=(x,y,w,h,bg,fg,a,b)=>`<div class=plate style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};color:${fg};border-color:${fg}"><b style="font-size:${Math.min(h*.29,w*.145)}px">${a}</b><b style="font-size:${Math.min(h*.42,w*.2)}px;letter-spacing:.04em">${b}</b></div>`
const line=(x,y,w,h,css,t)=>`<div class=line style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}"><span>${t}</span></div>`
const dial=(x,y,d,max,by,unit)=>{let g='';const c=d/2,n=max/by
 for(let i=0;i<=n*5;i++){const a=(-220+260*i/(n*5))*Math.PI/180,big=i%5===0,r0=c*(big?.74:.82);g+=`<line x1="${c+r0*Math.cos(a)}" y1="${c+r0*Math.sin(a)}" x2="${c+c*.92*Math.cos(a)}" y2="${c+c*.92*Math.sin(a)}" stroke="#fff" stroke-width="${big?7:3}"/>`
  if(big)g+=`<text x="${c+c*.58*Math.cos(a)}" y="${c+c*.58*Math.sin(a)+13}" fill="#fff" font-size="${c*.19}" text-anchor="middle" font-family="Arial">${i/5*by}</text>`}
 const a=-220*Math.PI/180
 return `<svg style="position:absolute;left:${x}px;top:${y}px" width=${d} height=${d}><rect width=${d} height=${d} fill="#0c0e10"/><circle cx=${c} cy=${c} r=${c*.96} fill="#14171a"/>${g}<text x=${c} y=${c*1.42} fill="#cfd6da" font-size=${c*.13} text-anchor=middle font-family=Arial>${unit}</text><line x1=${c} y1=${c} x2=${c+c*.78*Math.cos(a)} y2=${c+c*.78*Math.sin(a)} stroke="#ff4a1c" stroke-width=9 /><circle cx=${c} cy=${c} r=${c*.11} fill="#23272b"/></svg>`}
const checks=(x,y,w,h,a,b,n)=>{let g='';const s=w/n;for(let i=0;i<n;i++)for(let j=0;j<Math.round(h/s);j++)g+=`<rect x=${i*s} y=${j*h/Math.round(h/s)} width=${s+.5} height=${h/Math.round(h/s)+.5} fill="${(i+j)%2?a:b}"/>`;return `<svg style="position:absolute;left:${x}px;top:${y}px" width=${w} height=${h}>${g}</svg>`}
const sheets={
 cng:[
  plate(0,0,1000,480,'#0c6b3c','#fff','রূপনগর-থ','১১-২৪৬৮'),
  plate(1024,0,1000,480,'#f4f3ec','#111','রূপনগর-থ','১৪-০৭৮৬'),
  line(0,512,2048,200,'color:#ffd43a;font-size:138px','মায়ের দোয়া পরিবহন'),
  line(0,730,2048,170,'color:#f2f2ea;font-size:112px','সিএনজি চালিত অটোরিকশা'),
  line(0,920,1300,170,'color:#f2f2ea;font-size:104px','রূপনগর-থ ১১-২৪৬৮'),
  line(1320,920,700,170,'color:#fff;font-size:120px','CNG'),
  dial(0,1120,600,80,10,'km/h'),
  line(640,1120,700,300,"background:#130404;color:#ff3b22;font:700 210px 'DejaVu Sans Mono',monospace",'40.00'),
  line(1360,1120,660,300,'background:#d9b32a;color:#141414;font-size:120px','মিটার'),
  line(0,1760,1500,180,'color:#ffd43a;font-size:108px','ধন্যবাদ, আবার আসবেন'),
 ],
 bike:[
  plate(0,0,1000,640,'#f4f3ec','#111','রূপনগর-ল','১২-৪৮২৬'),
  dial(1024,0,640,140,20,'km/h'),
  line(0,680,1400,250,"color:#f5f5f2;font:italic 900 210px Arial,'Liberation Sans',sans-serif",'BIJOY 125'),
  line(0,950,1400,250,"color:#f5f5f2;font:italic 900 220px Arial,'Liberation Sans',sans-serif",'TUFAN 160'),
  line(0,1220,1400,250,"color:#f5f5f2;font:italic 900 230px Arial,'Liberation Sans',sans-serif",'BAGH 155R'),
  line(0,1490,1400,200,'color:#ffd43a;font-size:140px','মা-বাবার দোয়া'),
  line(1420,680,600,330,"background:#0a1512;color:#9ff5dc;font:700 200px 'DejaVu Sans Mono',monospace",'0 km'),
 ],
 police:[
  line(0,0,2048,420,'color:#fff;font-size:370px;font-weight:800','পুলিশ'),
  line(0,430,2048,330,"color:#fff;font:900 300px Arial,'Liberation Sans',sans-serif;letter-spacing:.08em",'POLICE'),
  plate(0,780,1000,480,'#f4f3ec','#111','রূপনগর-ঠ','১১-০০০১'),
  plate(1024,780,1000,480,'#f4f3ec','#111','রূপনগর-ঠ','১১-০০০২'),
  line(0,1280,1400,190,'color:#fff;font-size:130px','রূপনগর থানা'),
  line(1420,1280,600,190,'color:#ffd43a;font-size:120px','জরুরি ৯৯৯'),
  checks(0,1500,2048,130,'#f2f3f2','#123a86',32),
  dial(0,1660,380,180,20,'km/h'),dial(400,1660,380,8,1,'x1000 r/min'),
 ],
 family:[plate(0,780,1000,480,'#f4f3ec','#111','রূপনগর-ঘ','১৫-৪২০৭'),dial(0,1660,380,200,20,'km/h'),dial(400,1660,380,7,1,'x1000 r/min')]}
const font=fs.readFileSync(process.argv[2]).toString('base64')
const b=await chromium.launch({executablePath:process.env.CHROME}),p=await b.newPage({viewport:{width:2048,height:2048},deviceScaleFactor:.5})
for(const [n,cells] of Object.entries(sheets).filter(([n])=>!process.argv[3]||n===process.argv[3])){ // one alone: its name last
 await p.setContent(`<style>@font-face{font-family:Bangla;font-weight:100 900;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box;margin:0}body{width:2048px;height:2048px;font-family:Bangla,Arial,'Liberation Sans',sans-serif;font-weight:700}.plate,.line{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden}.plate{flex-direction:column;border:10px solid;border-radius:30px;line-height:1.25}.line{line-height:1.3}</style>${cells.join('')}`)
 await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:here+n+'.png',omitBackground:true})
}
await b.close()

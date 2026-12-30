// Pictures of faces in the game itself: node lab/game.mjs <folder> [group …]
import {chromium} from 'playwright'
const [,,out='.',...only]=process.argv,url=process.env.URL||'http://localhost:8111/'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function open(w=390,h=600,more=''){
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:+process.env.DPR||1});page.setDefaultTimeout(400000)
 page.on('pageerror',e=>console.log('ERROR',e.message));page.on('console',m=>{if(/error|shader/i.test(m.text())&&!/404|favicon/.test(m.text()))console.log('LOG',m.text().slice(0,900))})
 await page.goto(url+'?play&capture&noopening&purse'+more,{timeout:120000});await page.waitForFunction(()=>window.test?.game?.school?.ready)
 await page.evaluate(()=>{const G=test.game;window.G=G;window.S=G.school;window.s=G.s;window.c=G.c;window.up=G.update.bind(G);window.draw0=test.draw;test.draw=()=>{};G.update=()=>{}
  window.step=(n=1)=>{for(let i=0;i<n;i++){S.set?.(S.second+1/30);up(1/30,true)}};window.put=(x,z,y=2.2)=>{s.p.set(x,y,z);G.ph.place()}})
 return page
}
const shot=async(page,name)=>{await page.evaluate(()=>{test.draw=draw0;draw0(performance.now())});if(process.env.BARE)await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await page.screenshot({path:out+'/'+name+'.png'});await page.evaluate(()=>{test.draw=()=>{}})}
export {open,shot,browser,only,out}
if(import.meta.url==='file://'+process.argv[1]){
 const page=await open();console.log(await page.evaluate(()=>({game:Object.keys(G).join(),test:Object.keys(test).join(),ph:Object.keys(G.ph).join().slice(0,900),res:G.ph.residents.length,p:s.p.toArray(),yaw:s.yaw,angle:s.angle})))
 await browser.close()
}

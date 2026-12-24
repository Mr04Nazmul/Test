import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright'
import layout from './layout.json' with {type:'json'}
import parcels from './parcels.json' with {type:'json'}
import {places} from './player/places.js'

// Stands him at every kind of place in turn and records what the game plays there.
// node check-places.mjs <url> [folder for sound] [folder for pictures]
const url=process.argv[2]||'http://localhost:8111/',out=process.argv[3],pics=process.argv[4]
const shops=layout.buildings.filter(b=>b.id.startsWith('shop')),stalls=shops.map((b,i)=>({i,g:{position:b}}))
const {spots}=places(stalls),of=(name,near=[0,0])=>spots.filter(q=>q.name===name).sort((a,b)=>Math.hypot(a.x-near[0],a.z-near[1])-Math.hypot(b.x-near[0],b.z-near[1]))[0]
// name: where he stands, what he looks at
const list=shops.map((b,i)=>[spots[i].name,[b.x,b.z<100?95.3:104.7],[b.x,b.z]])
const pump=of('pump',[-284,220]),kitchen=of('kitchen',[-284,220])
list.push(['mosque',[-117,46.5],[-141,44]],['secondary',[105,-226],[105,-266]],['primary',[366,73],[366,49]],['clinic',[-352,-43],[-352,-31]],['office',[-55,-330],[-55,-344]],
 ['madrasa',[-159.9,99],[-159.9,84.5]],['stand',[-81.5,101.5],[-81.5,109.5]],['station',[102,99],[102,88]],['bridge',[238,99],[262,100]],['pond',[-47,317],[-47,355]],['paddy',[100,370],[60,400]],['orchard',[-318,-364],[-340,-372]],
 ['pump',[pump.x-2.4,pump.z+1.4],[pump.x,pump.z]],['kitchen',[kitchen.x+.5,kitchen.z-3.4],[kitchen.x,kitchen.z]])
// The fourteenth of the smaller shops, as life.js hands out the trades.
const v=parcels.sites.filter(b=>b.kind==='shop')[13];list.push(['s_fuchka',[v.x+6.6*Math.sin(v.a),v.z+6.6*Math.cos(v.a)],[v.x,v.z]])
const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']}),bad=[]
const jobs=list.filter(([n])=>!process.argv[5]||process.argv[5].split(',').includes(n))
await Promise.all([0,1,2].map(async()=>{
 const page=await browser.newPage({viewport:{width:854,height:480},hasTouch:true})
 page.on('pageerror',e=>bad.push(e.message));page.on('console',m=>m.text().startsWith('sound')&&bad.push(m.text()))
 await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic')
 await page.waitForFunction(()=>window.test?.game,null,{timeout:90000});await page.touchscreen.tap(427,200)
 await page.addStyleTag({content:'#game,.cart-panel,.station-actions,#loading,header,footer,#openAtlas{display:none!important}'})
 while(jobs.length){
  const [name,at,to]=jobs.shift()
  const r=await page.evaluate(async([name,at,to,pics])=>{
   const {game:g,cam}=window.test,{s,ph,c}=g,w=c.a.world,wait=ms=>new Promise(r=>setTimeout(r,ms));let said=0,level=0
   // The high school is only loud while the students are there.
   if(name==='secondary'){for(let i=0;i<300&&!g.school.ready;i++)await wait(200);g.school.set(600)}
   s.p.set(at[0],2.6,at[1]);s.fall=0;s.tumble=null;ph.place();s.yaw=Math.atan2(to[0]-at[0],-(to[1]-at[1]));s.pitch=.1
   if(pics){for(let k=0;k<4;k++){for(let i=0;i<6;i++)g.update(1/60,true);window.test.draw(performance.now());await wait(150)}return {}}
   const {once,bed}=w;w.once=(n,o)=>{const ok=once(n,o);if(ok&&n===name){said++;level=Math.max(level,o.gain)}return ok};w.bed=(n,v,...a)=>{if(n===name)level=Math.max(level,v);return bed(n,v,...a)}
   let on=true,last=performance.now();const loop=(async()=>{while(on){const now=performance.now();g.update(Math.min(.1,(now-last)/1000),true);last=now;cam.updateMatrixWorld();await wait(5)}})()
   await wait(1300)
   const ctx=w.out.context,tap=ctx.createScriptProcessor(4096,2,1),got=[];tap.onaudioprocess=e=>{const a=e.inputBuffer.getChannelData(0),b=e.inputBuffer.getChannelData(1);got.push(Float32Array.from(a,(v,i)=>(v+b[i])/2))}
   w.out.connect(tap).connect(ctx.destination);await wait(5200);on=false;await loop;w.out.disconnect(tap);tap.disconnect();w.once=once;w.bed=bed
   const all=new Float32Array(got.length*4096);got.forEach((a,i)=>all.set(a,i*4096));let sum=0;for(const v of all)sum+=v*v
   const u8=new Uint8Array(Int16Array.from(all,v=>Math.max(-1,Math.min(1,v))*32767).buffer);let b='';for(let i=0;i<u8.length;i+=8192)b+=String.fromCharCode(...u8.subarray(i,i+8192))
   return {rate:ctx.sampleRate,playing:said>0||w.playing.includes(name),gain:+level.toFixed(2),level:+(10*Math.log10(sum/all.length)).toFixed(1),near:w.playing.filter(n=>!['birds','wind'].includes(n)),pcm:btoa(b)}
  },[name,at,to,!!pics])
  if(pics){fs.mkdirSync(pics,{recursive:true});await page.screenshot({path:pics+'/'+name+'.png'});continue}
  if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/'+name+'.s16',Buffer.from(r.pcm,'base64'))}
  delete r.pcm;console.log(name.padEnd(14),JSON.stringify(r))
  if(!r.playing||r.gain<.1)bad.push(name+' is not heard')
 }
}))
await browser.close();assert.deepEqual(bad,[]);console.log('places ok')

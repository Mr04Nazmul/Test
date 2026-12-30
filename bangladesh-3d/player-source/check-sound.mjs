import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright'

// What is really heard: the game's own output, recorded at places on the map.
// node check-sound.mjs <url> [folder for the recordings]
const url=process.argv[2]||'http://localhost:8111/',out=process.argv[3]
const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']})
const scenes={
 road:{at:[-60,95.5],birds:1},field:{at:[104,372],birds:1},homes:{at:[-310,250],birds:1},river:{at:[236,92],birds:1,beds:['river']},
 bazaar:{at:[-13.9,96.5],birds:1,beds:['bazaar','tea']},walk:{at:[-60,95.5],go:1,birds:1,steps:1},night:{at:[-60,95.5],sky:'Night',beds:['night']},rain:{at:[-60,95.5],sky:'Rain',beds:['rain']},
 ride:{at:[-60,95.5],use:'ride',go:1,birds:1,beds:['chain'],said:['bell']},
 bike:{at:[-60,95.5],use:'commuter',go:1,beds:['bike'],said:[]},cng:{at:[-60,95.5],use:'cng',go:1,beds:['cng'],said:[]},
 boat:{at:[236,92],use:'boat',go:1,beds:['river'],said:['paddle']},swim:{at:[243,60],use:'swim',go:1,said:['swim']},police:{at:[102,99],use:'police',go:1,beds:['diesel','siren']},
}
async function hear(name,q){
 const page=await browser.newPage({viewport:{width:640,height:320},hasTouch:true}),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.text().startsWith('sound')&&errors.push(m.text()))
 await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic')
 await page.waitForFunction(()=>window.test?.game,null,{timeout:90000})
 // The first touch of the glass is what lets a phone make sound.
 await page.touchscreen.tap(400,160)
 const r=await page.evaluate(async q=>{
  const {game:g,cam}=window.test,{s,c,ph}=g,w=c.a.world,wait=ms=>new Promise(r=>setTimeout(r,ms)),said={}
  if(q.sky)window.test.climate(q.sky)
  const once=w.once;w.once=(n,o)=>{const ok=once(n,o);if(ok)said[n]=(said[n]||0)+1;return ok}
  s.p.set(q.at[0],2.6,q.at[1]);s.yaw=Math.PI/2;ph.place()
  // Speech is as loud as speech is; here what lies around him is measured.
  if(!q.use)s.voice.say=()=>0
  let last=performance.now(),on=true
  const run=async()=>{while(on){const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;c.input.y=q.go||0;g.update(dt,true);cam.updateMatrixWorld();await wait(4)}};let loop=run()
  await wait(1500)
  const V=s.p.constructor,go=(n,y=0)=>{for(let i=0;i<n;i++){c.input.y=y;g.update(1/60,true)}},till=f=>{for(let i=0;i<1200&&!f();i++)go(1)}
  if(q.use){
   on=false;await loop
   if(q.use==='ride'){s.p.set(-32,2.3,97.1);ph.place();go(30);const u=ph.transport.all.find(u=>u.id==='roadster'&&u.slot);u.model.updateMatrixWorld(true);s.p.copy(u.model.localToWorld(new V(.7,.05,-.2)));ph.place();go(20);ph.transport.ride.toggle();go(220)}
   if(q.use==='boat'){const b=ph.boats.fleet[0];for(const n of [3,40]){s.p.copy(b.point(-2,0,-.5));s.p.y=1;ph.place();go(n)}ph.boats.toggle();till(()=>ph.boats.mode==='pilot')}
   if(q.use==='swim'){s.p.set(q.at[0],-.9,q.at[1]);ph.place();go(30)}
   if(q.use==='police'){const a=ph.police.cars[0],seat=ph.police.seat;s.p.copy(a.car.body.translation()).add(new V(-1.6,0,-.7));ph.place();go(40);document.querySelector('[data-k=board]').click();till(()=>seat.state==='in');a.siren=true}
   if(q.use==='commuter'||q.use==='cng'){s.p.set(-61,2.3,100.5);ph.place();go(30);ph.transport.deliver(q.use,{x:-60,y:2.1,z:98.9},-Math.PI/2);till(()=>ph.transport.ride.metrics?.state==='ride')}
   on=true;last=performance.now();loop=run();await wait(1500)
   if(q.use==='ride')s.bell=true
  }
  // What was still to be heard of where he stood before has died away by then.
  await wait(1500)
  const ctx=w.out.context,tap=ctx.createScriptProcessor(4096,2,1),got=[]
  tap.onaudioprocess=e=>{const a=e.inputBuffer.getChannelData(0),b=e.inputBuffer.getChannelData(1);got.push(Float32Array.from(a,(v,i)=>(v+b[i])/2))}
  w.out.connect(tap).connect(ctx.destination)
  // What drives past while it is recorded may be as loud as any vehicle.
  const past=new Set();for(let i=0;i<44;i++){await wait(250);for(const b of w.playing)past.add(b)}on=false;await loop
  const all=new Float32Array(got.length*4096);got.forEach((a,i)=>all.set(a,i*4096))
  let sum=0,peak=0;for(const v of all){sum+=v*v;peak=Math.max(peak,Math.abs(v))}
  const i16=Int16Array.from(all,v=>Math.max(-1,Math.min(1,v))*32767),u8=new Uint8Array(i16.buffer);let b='';for(let i=0;i<u8.length;i+=8192)b+=String.fromCharCode(...u8.subarray(i,i+8192))
  return {state:ctx.state,rate:ctx.sampleRate,level:+(10*Math.log10(sum/all.length)).toFixed(1),peak:+peak.toFixed(2),beds:w.playing,passed:[...past].filter(b=>/^(cng|bike|diesel|cart|chain|ev|siren|tiller|petrol|horn)/.test(b)),said,speed:+(s.riding?ph.transport.cart.speed:ph.police.seat.car?.car.speed||s.speed).toFixed(1),pcm:btoa(b)}
 },q)
 await page.close()
 if(out){const d=Buffer.from(r.pcm,'base64'),h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(r.rate,24);h.writeUInt32LE(r.rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/'+name+'.wav',Buffer.concat([h,d]))}
 delete r.pcm;console.log(name.padEnd(8),JSON.stringify({...r,errors}))
 return ()=>{
  assert.deepEqual(errors,[],name);assert.equal(r.state,'running',name)
  // What goes on around him is a twentieth as loud as a vehicle would be.
  const quiet=!['ride','bike','cng','police'].includes(name)
  assert.ok(r.level>(quiet?-75:-46)&&r.level<(quiet&&!r.passed.length?-40:-14)&&r.peak<1.3,name+' level '+r.level+' peak '+r.peak)
  if(q.birds){assert.ok(r.beds.includes('birds'),name);assert.ok(['koel','doel','dove','bulbul','sparrow','crow'].some(k=>r.said[k]),name+': no bird sings')}
  for(const b of q.beds||[])assert.ok(r.beds.some(k=>k.replace(/\d$/,'')===b),name+' without '+b)
  for(const b of q.said||[])assert.ok(r.said[b],name+' without '+b)
  if(q.steps)assert.ok(Object.keys(r.said).some(k=>/^(grass|soil|hard|wood)\d/.test(k)),'no steps')
 }
}
const only=process.argv[4]?.split(','),list=Object.entries(scenes).filter(([n])=>!only||only.includes(n)),checks=[]
await Promise.all([0,1,2].map(async()=>{while(list.length)checks.push(await hear(...list.shift()))}))
await browser.close();for(const c of checks)c()
console.log('sound ok')

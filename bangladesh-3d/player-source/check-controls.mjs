import assert from 'node:assert/strict'
import {chromium} from 'playwright'

// The buttons and the view, touched the way a phone is touched: several
// fingers at once, on a phone's screen.
// node check-controls.mjs http://localhost:8111/
const url=process.argv[2]||'http://localhost:8111/'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),page=await ctx.newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic')
await page.waitForFunction(()=>window.test?.game,null,{timeout:90000})
const cdp=await ctx.newCDPSession(page),on=new Map()
const touch=(type,list)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:list})
const down=(id,x,y)=>{on.set(id,{id,x,y});return touch('touchStart',[...on.values()])}
const move=(id,x,y)=>{on.set(id,{id,x,y});return touch('touchMove',[...on.values()])}
const up=id=>{const p=on.get(id);on.delete(id);return touch('touchEnd',on.size?[p]:[])}
const at=k=>page.evaluate(k=>{const r=[...document.querySelectorAll(k)].find(e=>e.getBoundingClientRect().width).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}},k)
const key=k=>at('[data-k='+k+']')
await page.evaluate(()=>{
 const g=window.test.game,cam=window.test.cam,{s,c,ph}=g,V=s.p.constructor
 window.K={s,c,ph,g,cam,done:[]}
 const act=c.act;c.act=k=>{const r=act(k);K.done.push(k+':'+r);return r}
 K.go=(n,each)=>{for(let i=0;i<n;i++){g.update(1/60);each?.(i)}}
 K.far=()=>cam.position.distanceTo(new V(s.p.x,s.p.y+1.02,s.p.z))
 // Running into something parked throws him: up again first.
 K.home=()=>{for(let i=0;i<900&&s.fall;i++)g.update(1/60);s.p.set(-60,2.3,95.5);s.yaw=Math.PI/2;s.pitch=.129;ph.place();K.go(60)}
 K.home()
})
const go=n=>page.evaluate(n=>K.go(n),n)
const done=async k=>{await page.evaluate(()=>K.done.length=0);const p=await key(k);await down(9,p.x,p.y);const now=await page.evaluate(()=>K.done.join());await up(9);await new Promise(r=>setTimeout(r,40));return {now,after:await page.evaluate(()=>K.done.length)}}
const show=(n,v)=>console.log(n.padEnd(10),JSON.stringify(v))

// 1. Every button answers when the finger comes down, once, also while the
// stick and the shoe are held.
const J=await at('.joy'),run=await key('run')
for(const held of [[],[[1,J.x,J.y-J.h*.42]],[[1,J.x,J.y-J.h*.42],[2,run.x,run.y]]]){
 for(const f of held)await down(...f)
 await go(80)
 const speed=await page.evaluate(()=>K.s.speed),out={}
 for(const k of ['jump','wave','strafe','crouch']){out[k]=await done(k);await go(75)}
 if(held.length<2)await done('crouch')
 await page.evaluate(()=>{if(K.s.strafe)K.c.act('strafe');if(K.c.crouched)K.c.act('crouch')})
 const first=await page.evaluate(()=>K.s.first),p=await key('camera');await down(9,p.x,p.y);const turned=await page.evaluate(()=>K.s.first)!==first;await up(9);await new Promise(r=>setTimeout(r,40))
 const stays=await page.evaluate(()=>K.s.first)!==first;await page.evaluate(()=>{K.s.first=false})
 show(held.length+' held',{speed:+speed.toFixed(2),...out,camera:turned&&stays})
 for(const [k,v] of Object.entries(out)){assert.equal(v.now.split(':')[0],k,k+' does nothing with '+held.length+' fingers down');assert.equal(v.after,1,k+' ran twice')}
 assert.ok(turned&&stays,'camera button')
 assert.ok(held.length===0?speed<.1:held.length===1?speed>1.2&&speed<1.6:speed>4,'speed with '+held.length+' held: '+speed)
 for(const f of held)await up(f[0])
 await go(60);await page.evaluate(()=>K.home())
}

// 2. The stick comes to the thumb, and lets go cleanly.
await down(1,190,250);const still=await page.evaluate(()=>{K.g.ui.read(1/60);return {...K.c.input}});await move(1,190,200);const ahead=await page.evaluate(()=>{K.g.ui.read(1/60);return {...K.c.input}})
await move(1,190,60);await move(1,190,110);const back=await page.evaluate(()=>{K.g.ui.read(1/60);return {...K.c.input}})
await up(1);const off=await page.evaluate(()=>{K.g.ui.read(1/60);return {...K.c.input}})
show('stick',{still:still.y,ahead:ahead.y,back:back.y,off:off.y})
assert.ok(Math.abs(still.y)<.01&&ahead.y>.6&&back.y<.7&&off.y===0&&!off.analog,'stick')

// 3. A press a moment too early is kept.
const kept=await page.evaluate(async()=>{K.home();const {s,c,g}=K,out={};c.act('jump');let air=0;K.go(200,()=>{if(!s.ground){air++;if(air===26)g.ui.click('jump')}});out.jumps=K.done.filter(d=>d==='jump:true').length
 K.home();c.input.y=1;for(let i=0;i<60;i++)g.update(1/60,true);c.input.y=0;g.ui.click('sit');K.go(90);out.sits=!!s.rest;K.go(200);c.act('ground');K.go(220);return out})
show('early',kept);assert.ok(kept.jumps>=2&&kept.sits,'early presses')

// 4. Turning: every report of the finger is taken in, without steps, also on the shoe button.
await page.evaluate(()=>K.home())
const swing=async(id,x,y)=>{const a=await page.evaluate(()=>K.s.yaw),track=[a];await down(id,x,y);for(let i=1;i<=24;i++){if(i%2)await move(id,x-i*6,y);await go(1);track.push(await page.evaluate(()=>K.s.yaw))}await go(14);const end=await page.evaluate(()=>K.s.yaw);await up(id)
 const d=track.slice(6).map((v,i)=>v-track[i+5]);return {turned:+(end-a).toFixed(2),most:Math.max(...d.map(Math.abs)),least:Math.min(...d.map(Math.abs))}}
const view=await swing(4,600,120),shoe=await swing(5,run.x,run.y);show('view',{view,shoe})
for(const v of [view,shoe]){assert.ok(Math.abs(v.turned)>.55&&Math.abs(v.turned)<.95,'turned '+v.turned);assert.ok(v.least>.2*v.most,'the view moves in steps')}

// 5. Two views, no zoom: not by pinching, walking, running, stopping or a wall.
const size=await page.evaluate(()=>{K.home();const a=[],{c,g}=K,keep=(n,i)=>{Object.assign(c.input,{x:0,y:0,run:false},i);for(let k=0;k<n;k++){g.update(1/60,true);a.push(K.far())}};keep(60);keep(120,{y:1});keep(200,{y:1,run:true});keep(80);K.s.pitch=-.5;keep(50);K.s.pitch=.8;keep(50);K.s.pitch=.129;keep(30);return a})
await down(1,560,150);await down(2,620,170);for(let i=1;i<8;i++){await move(1,560-i*18,150);await move(2,620+i*18,170)}await up(1);await up(2)
size.push(...await page.evaluate(()=>{K.s.pitch=.129;const a=[];K.go(40,()=>a.push(K.far()));return a}))
const zoom={least:+Math.min(...size).toFixed(2),most:+Math.max(...size).toFixed(2)};show('distance',zoom);assert.ok(zoom.most-zoom.least<.12,'the camera zooms')

// 6. Nothing lies over anything else, and nothing is too small for a thumb.
const bad=await page.evaluate(()=>{const L=[...document.querySelectorAll('#game .controls button,.cart-panel button,.joy,#game .rail button,#openAtlas')].filter(b=>getComputedStyle(b).visibility==='visible'&&b.getBoundingClientRect().width).map(b=>({n:b.dataset.k||b.className||b.id,r:b.getBoundingClientRect(),c:!!b.closest('.controls')})),bad=[]
 for(const a of L){if(a.c&&a.r.width<46)bad.push(a.n+' is '+a.r.width);for(const b of L)if(a!==b&&Math.hypot(a.r.x+a.r.width/2-b.r.x-b.r.width/2,a.r.y+a.r.height/2-b.r.y-b.r.height/2)<(Math.min(a.r.width,a.r.height)+Math.min(b.r.width,b.r.height))/2-2)bad.push(a.n+' over '+b.n)}return bad})
show('layout',bad);assert.deepEqual(bad,[])
assert.deepEqual(errors,[])
await browser.close();console.log('controls ok')

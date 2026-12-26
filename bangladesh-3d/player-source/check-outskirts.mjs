import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {outer,LIMIT} from './land.js'
import {climb,PEAK} from './teapath.js'
// The land outside, walked in the running game: the ground under every road, the way
// over the bridges, in at the doors, the end of the land.
// node check-outskirts.mjs http://localhost:8111/ [roads|homes|walk|edge]
const url=process.argv[2]||'http://localhost:8111/',only=process.argv[3]
const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']}),bad=[]
const page=await (await browser.newContext({viewport:{width:480,height:270}})).newPage();page.on('pageerror',e=>bad.push(e.message))
await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic');await page.waitForFunction(()=>window.test?.game,null,{timeout:120000})
await page.evaluate(()=>{
 const g=test.game,{s,c,ph,man}=g,V=s.p.constructor
 const go=async(n,y=0)=>{for(let i=0;i<n;i++){Object.assign(c.input,{x:0,y,run:y>0,analog:true});g.update(1/60,true);if(i%30===0)await new Promise(r=>setTimeout(r,4))}}
 const put=(x,z,y=2.2)=>{s.p.set(x,y,z);ph.place()}
 const face=(x,z)=>{s.yaw=Math.PI-Math.atan2(x-s.p.x,z-s.p.z)}
 // Along a line of points, on his own feet; how far he was left from the last.
 const follow=async(pts,most=900)=>{let n=0;for(const [x,z] of pts){while(Math.hypot(x-s.p.x,z-s.p.z)>.8&&n<most){face(x,z);await go(4,1);n+=4}}const [x,z]=pts.at(-1);return +Math.hypot(x-s.p.x,z-s.p.z).toFixed(2)}
 window.T={g,s,c,ph,man,V,go,put,face,follow}
})
const jobs={
 async roads(){ // the surface is there, at its height, along the whole of every road
  const r=await page.evaluate(async roads=>{const {s,ph}=T,miss=[];let n=0
   for(const r of roads)for(let i=0;i<r.points.length;i+=5){const [x,z]=r.points[i];s.p.set(x,2.3,z);ph.place();const f=ph.floor(s.p);n++;if(!f||Math.abs(f.y-2.1)>.09)miss.push([r.id,x,z,f&&+f.y.toFixed(2)])}
   return {n,miss}},outer.roads)
  console.log('roads',r.n,JSON.stringify(r.miss.slice(0,12)));assert.equal(r.miss.length,0)
 },
 async homes(){ // from the road through the gate to the door, for a share of the houses and shops
  const list=outer.sites.filter(b=>['home','shop','masjid','madrasa'].includes(b.kind)).filter((b,i)=>i%9===0||b.kind.startsWith('ma'))
  const r=await page.evaluate(async list=>{const {ph,put,follow,go}=T,miss=[]
   for(const b of list){const [gate,road]=b.access,reach={home:5.2,shop:4.4,masjid:4.6,madrasa:4.6}[b.kind];put(...road);await go(5)
    const to=[b.x+reach*Math.sin(b.a),b.z+reach*Math.cos(b.a)],d=await follow([gate,to],620);if(d>1)miss.push([b.id,d,b.x,b.z])}
   return {n:list.length,miss}},list)
  console.log('homes',r.n,JSON.stringify(r.miss));assert.equal(r.miss.length,0)
 },
 async walk(){ // over both bridges, up a hill, into a room
  const r=await page.evaluate(async ([bridges,climb,peak])=>{const {s,ph,put,follow,go,face}=T,out={}
   for(const b of bridges){const [[a,z],[e]]=b.points;put(a-5,z);await go(5);let low=9;const step=(e-a+10)/8;out[b.id]=0;for(let i=1;i<=8;i++){out[b.id]=await follow([[a-5+step*i,z]],500);low=Math.min(low,s.p.y)}out[b.id+'.low']=+low.toFixed(2)}
   put(30,-770);await go(5);out.hill=await follow([[10,-770],[-20,-763],[-50,-763]],5000);out.top=+s.p.y.toFixed(1)
   put(1010,-1061);await go(5);out.lookout=await follow([...climb,peak],15000);out.high=+s.p.y.toFixed(1)
   out.rooms=[];for(const h of ph.moving.filter(f=>f.id.startsWith('ohome')&&!f.id.endsWith('.2')).filter((_,i)=>i%53===0)){const q=h.matrix.elements,yaw=Math.atan2(q[8],q[10]);h.goal=1.75;h.open=true
    put(q[12]+Math.sin(yaw)*1.2,q[14]+Math.cos(yaw)*1.2,2.45);await go(110);const d=await follow([[q[12]-Math.sin(yaw)*1.5,q[14]-Math.cos(yaw)*1.5]],300);out.rooms.push([h.id,d,+s.p.y.toFixed(2)])}
   return out},[outer.bridges,climb,PEAK])
  console.log('walk',JSON.stringify(r))
  for(const b of outer.bridges){assert.ok(r[b.id]<1);assert.ok(r[b.id+'.low']>1.9)}
  assert.ok(r.hill<1&&r.top>16);assert.ok(r.lookout<1&&r.high>30);for(const [id,d,y] of r.rooms)assert.ok(d<1&&y>2.25,id)
 },
 async edge(){
  const r=await page.evaluate(async L=>{const {s,put,go,face,follow}=T,out=[];for(const [x,z] of [[L-6,66],[6-L,70],[-112,L-8],[-150,8-L]]){put(x,z);await go(5);face(x*2,Math.abs(x)>L/2?z:z*2);await go(240,1);out.push(s.p.toArray().map(v=>+v.toFixed(1)))}return out},LIMIT)
  console.log('edge',JSON.stringify(r));for(const [x,y,z] of r)assert.ok(y>1.8&&Math.max(Math.abs(x),Math.abs(z))<=LIMIT)
 }
}
try{for(const k of only?[only]:Object.keys(jobs))await jobs[k]();assert.deepEqual(bad,[]);console.log('ok')}finally{await browser.close()}

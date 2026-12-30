import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright'
import layout from './layout.json' with {type:'json'}
import parcels from './parcels.json' with {type:'json'}
import near from './outskirts.json' with {type:'json'}
import far from './outlands.json' with {type:'json'}

// Every building of the whole country, not a choice of them (check-camera.mjs
// looks closer at fewer). He is stood under each roof, on every floor, and the
// view turned round. Compared with what stops him and with what is drawn.
// node check-buildings.mjs <url> [kinds, or all] [part/of] [file for the list]
const [,,url='http://localhost:8111/',only='all',part='0/1',file]=process.argv,[k0,kn]=part.split('/').map(Number)
const list=[...layout.buildings.filter(b=>b.type!=='home'&&!b.id.startsWith('shop')).map(b=>({id:b.id,kind:b.type,x:b.x,z:b.z,a:b.rotation*Math.PI/180,w:b.width,d:b.depth})),
 ...[...parcels.sites,...near.sites,...far.sites].filter(b=>!['home','shop','board'].includes(b.kind)).map(b=>({id:b.id,kind:b.kind,x:b.x,z:b.z,a:b.a,w:b.w,d:b.d})),
 ...[['round house',-50,-770],['weighing shed',25.2,-746.6],['gate',33.2,-753.4],['lookout',1000,-1300]].map(([id,x,z])=>({id,kind:'tea',x,z,a:0,w:11,d:11}))]
const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[],rows=[]
const page=await browser.newPage({viewport:{width:844,height:390}});page.setDefaultTimeout(200000)
page.on('pageerror',e=>errors.push(e.message))
await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic')
await page.waitForFunction(()=>window.test?.game,null,{timeout:150000})
const jobs=await page.evaluate(list=>{
 const {game:g,cam,scene,stream}=window.test,{s,ph}=g,V=s.p.constructor,Ray=window.test.Raycaster,jobs=[],up=new V(0,1,0)
 for(const f of ph.moving)jobs.push({id:f.id,kind:'home',at:[[0,-2.2],[-1.2,-1],[1.6,-3.4],[0,.7]].map(([x,z])=>new V(x,.36,z).applyMatrix4(f.matrix).toArray())})
 for(const q of g.c.life.stalls)jobs.push({id:'shop '+q.store.id,kind:'shop',most:6,at:[[0,.9],[1.4,.5],[-1.6,-.9],[1.7,-.9],[-2,.6],[.8,1.3],[0,-1.6],[2.2,-1.7],[-2.2,-2],[-1,1.2],[1,-2.4],[2.3,.9],[-.8,-2.6],[0,2]].map(([x,z])=>new V(x,.3,z).applyMatrix4(q.store.matrix).toArray())})
 for(const b of list){const at=[],step=b.w>40?1.7:b.kind==='tea'?1.2:2.1;for(let x=-b.w/2+1;x<b.w/2;x+=step)for(let z=-b.d/2+1;z<b.d/2;z+=step)at.push([b.x+x*Math.cos(b.a)+z*Math.sin(b.a),b.z-x*Math.sin(b.a)+z*Math.cos(b.a)]);jobs.push({id:b.id,kind:b.kind,grid:at,c:[b.x,b.z]})}
 const from=new V(),to=new V(),side=new V(),blocked=(a,b)=>{const l=a.distanceTo(b),h=l>.02&&ph.cast(a,b.clone().sub(a).normalize(),l,null,true);return !!h&&l-h.timeOfImpact>.05}
 // What is drawn: solid things only, no leaves and nobody.
 // Nobody takes him by the hand through the prayer, and nobody arrests him.
 ph.visit.tick=()=>{};ph.visit.film=()=>false
 let shown=[];const list_=()=>{shown=[];scene.updateMatrixWorld();const walk=o=>{if(!o.visible||/people|atmosphere|surface|Meadow|stand\/|signs|ground|horizon|road|flag/i.test(o.name))return;if(o.isMesh&&!o.isSkinnedMesh&&!o.geometry.morphAttributes?.position&&o.material&&!Array.isArray(o.material)&&!o.material.transparent&&!o.material.alphaTest&&!o.material.alphaMap){if(o.isInstancedMesh)o.boundingSphere=null;shown.push(o)}o.children.forEach(walk)};scene.children.forEach(walk)}
 const drawn=(a,b)=>{const l=a.distanceTo(b),ray=new Ray(a,b.clone().sub(a).normalize(),.3,l-.02);let best=null;for(const o of shown){for(const h of ray.intersectObject(o,false))if(!best||h.distance<best.distance)best=h}return best&&{o:best.object,t:best.distance,l}}
 const stand=(x,y,z)=>{s.fall=0;s.tumble=null;s.first=false;s.p.set(x,y,z);ph.place();const q=ph.footing(s.p);if(!q||Math.hypot(q.x-x,q.z-z)>.5)return false;s.p.copy(q);ph.place();return true}
 // Up in the hills: every level one could stand on.
 const levels=(x,z)=>{s.p.set(x,30,z);ph.place();const out=[];for(let y=70;y>1;y-=.4){const f=ph.floor(new V(x,y,z),.2,.65);if(f&&!out.some(v=>Math.abs(v-f.y)<.3))out.push(f.y)}return out.map(y=>y+.05)}
 const roof=()=>ph.sweep(from.set(s.p.x,s.p.y+1.2,s.p.z),up,6,.1,null)<5.9
 window.B={run(j){
  const r={id:j.id,kind:j.kind,places:0,views:0,wall:0,passing:0,cut:0,drawn:0,what:{},pics:[]};let at=j.at
  if(!at){at=[];s.p.set(j.c[0],2.5,j.c[1]);ph.place()
   for(const [x,z] of j.grid){let last=-9;for(const y of j.kind==='tea'?levels(x,z):[2.3,2.75,6.05]){if(!stand(x,y,z))continue;if(Math.abs(s.p.y-last)<.6)continue;last=s.p.y;if(roof())at.push([s.p.x,s.p.y,s.p.z])}}}
  for(const [x,y,z] of at){
   if(r.places>=(j.most||999)||!stand(x,y,z))continue
   r.places++;s.pitch=.129;s.yaw=r.places;for(let i=0;i<16;i++)g.update(1/60,true)
   if(s.custody||s.visit||s.rest){r.lost=(r.lost||0)+1;continue}
   for(let a=0;a<48;a++){
    s.yaw+=Math.PI/24;s.pitch=a%16>7?.4:.05;g.update(1/60,true);cam.updateMatrixWorld();r.views++
    from.set(s.p.x,s.p.y+1.02,s.p.z);const high=from.clone();high.y+=.4;const e=cam.matrixWorld.elements;side.set(e[0],0,e[2]).normalize().multiplyScalar(.46)
    const lines=(f)=>f(from,cam.position)&&f(high,cam.position)&&[1,-1].some(k=>f(from.clone().addScaledVector(side,k),cam.position.clone().addScaledVector(side,k)))
    // A post that comes between them for a moment is no wall: one that stays is.
    if(lines(blocked)){for(let i=0;i<30;i++)g.update(1/60,true);cam.updateMatrixWorld();from.set(s.p.x,s.p.y+1.02,s.p.z);high.copy(from);high.y+=.4;if(lines(blocked)){r.wall++;if(r.pics.length<3)r.pics.push({wall:true,at:s.p.toArray().map(v=>+v.toFixed(2)),yaw:+s.yaw.toFixed(2),pitch:s.pitch,cam:cam.position.toArray().map(v=>+v.toFixed(2))})}else r.passing++}
    const h=Math.tan(cam.fov*Math.PI/360)*cam.near;for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]]){to.set(u*h*cam.aspect,v*h,-cam.near).applyMatrix4(cam.matrixWorld);const l=to.distanceTo(cam.position);if(ph.cast(cam.position,to.clone().sub(cam.position).normalize(),l,null,true)){r.cut++;break}}
    if(a%12===5){stream(cam,1);list_();const hit=drawn(from,cam.position)
     // A lath or a beam that is gone in a moment does no harm.
     const still=()=>{for(let i=0;i<30;i++)g.update(1/60,true);cam.updateMatrixWorld();from.set(s.p.x,s.p.y+1.02,s.p.z);high.copy(from);high.y+=.4;stream(cam,1);list_();return lines((p,q)=>!!drawn(p,q))}
     if(hit&&lines((p,q)=>!!drawn(p,q))&&still()){r.drawn++;const o=hit.o,k=(o.userData.kind||o.name||o.parent?.name||'')+':'+o.geometry.type;r.what[k]=(r.what[k]||0)+1;if(r.pics.length<3)r.pics.push({at:s.p.toArray().map(v=>+v.toFixed(2)),yaw:+s.yaw.toFixed(2),pitch:s.pitch,t:+hit.t.toFixed(2),l:+hit.l.toFixed(2),k})}}
   }}
  return r}}
 return jobs.map(({id,kind},i)=>({id,kind,i,jobs:0}))&&(window.J=jobs).map(({id,kind},i)=>({id,kind,i}))
},list)
const mine=jobs.filter(j=>only==='all'||only.split(',').includes(j.kind)).filter((_,i)=>i%kn===k0)
for(let i=0;i<mine.length;i+=8)rows.push(...await page.evaluate(l=>l.map(i=>B.run(J[i])),mine.slice(i,i+8).map(j=>j.i)))
await browser.close()
if(file)fs.writeFileSync(file,JSON.stringify(rows))
const kinds={};for(const r of rows){const k=kinds[r.kind]??={buildings:0,none:0,places:0,views:0,wall:0,passing:0,cut:0,drawn:0};k.buildings++;if(!r.places)k.none++;for(const n of ['places','views','wall','passing','cut','drawn'])k[n]+=r[n]}
console.table(kinds)
const bad=rows.filter(r=>r.lost||r.wall||r.cut||r.drawn);for(const r of bad.slice(0,30))console.log(JSON.stringify(r).slice(0,420))
assert.deepEqual(errors,[]);assert.equal(bad.length,0,bad.length+' buildings are not right');console.log('buildings ok')

import assert from 'node:assert/strict'
import {chromium} from 'playwright'

// Houses and shops as he uses them: doors, lamps, beds, benches, tea, a smoke, a meal, a haircut.
// node check-village.mjs http://localhost:8111/ [home|rooms|people|shops|goods|opening]
const url=process.argv[2]||'http://localhost:8111/',only=process.argv[3]
const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']}),bad=[]
async function open(extra='',light='&eco'){
 const page=await (await browser.newContext({viewport:{width:480,height:270}})).newPage();page.on('pageerror',e=>bad.push(e.message))
 await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1'+light+'&capture&logic&purse'+extra);await page.waitForFunction(()=>window.test?.game,null,{timeout:90000})
 await page.evaluate(()=>{
  const g=test.game,{s,c,ph,man}=g,V=s.p.constructor,t=c.life.tasks
  const go=async(n,y=0,every=30)=>{for(let i=0;i<n;i++){Object.assign(c.input,{x:0,y,run:false,analog:true});g.update(1/60,true);if(i%every===0)await new Promise(r=>setTimeout(r,8))}}
  const at=(m,x,y,z,yaw)=>{const p=new V(x,y,z).applyMatrix4(m),a=Math.atan2(m.elements[8],m.elements[10])+yaw;s.p.copy(p);s.angle=a;s.yaw=Math.PI-a;man.rge.model.rotation.y=a;ph.place()}
  const until=async(f,most)=>{let n=0;while(!f()&&n<most){await go(10,0,1);n+=10}return f()?n/60:null}
  window.T={g,s,c,ph,man,V,t,go,at,until,offers:()=>t.find().map(o=>o.id)}
 });return page
}
const jobs={
 async home(){
  const page=await open(),r=await page.evaluate(async()=>{
   const {s,ph,t,go,at,until,offers,V,man,c}=T,out={kinds:[]}
   // Every kind of house, both floors of the tall one.
   const seen=new Set()
   for(const f of ph.moving){
    const kind=f.id.replace(/.*(?=\.2$)/,'')+'|'+f.room+'|'+Math.round(f.y*10)+'|'+(ph.moving.indexOf(f)%6);if(seen.has(kind)||seen.size>9)continue;seen.add(kind)
    const inner=()=>s.p.clone().applyMatrix4(f.inverse)
    at(f.matrix,0,.36,1.0,Math.PI);await go(40);const k={id:f.id,level:f.y,stands:+inner().y.toFixed(2)}
    if(!f.open){await go(120,1);k.shut=+inner().z.toFixed(2)}
    k.offer=offers();t.choose('door');await go(100);at(f.matrix,0,.36,1.0,Math.PI);await go(10);await go(170,1);k.inside=+inner().z.toFixed(2);k.floor=+inner().y.toFixed(2)
    const was=f.lamp.on;t.find();t.next;await go(12);t.choose('lamp');k.lamp=[was,f.lamp.on]
    out.kinds.push(k)
   }
   const f=ph.moving.find(f=>f.room==='RoomA');at(f.inverse.clone().invert(),0,.36,-1.5,Math.PI);await go(20)
   const b=f.beds[0];s.p.copy(b.side);s.p.y+=.03;ph.place();await go(20);test.climate('Cycle')
   out.asks=t.choose('bed');out.lies=await until(()=>s.seated==='lie',900);const hips=man.rge.bones.Hips.getWorldPosition(new V());await go(60)
   out.over=+Math.hypot(man.rge.bones.Hips.getWorldPosition(hips).x-b.p.x,hips.z-b.p.z).toFixed(2);out.high=+(hips.y-b.p.y).toFixed(2)
   s.fatigue=80;s.energy=20;const cash=s.money;out.sleeps=t.choose('sleep');await go(320);out.rested=[s.fatigue<2,s.energy>98]
   out.up=t.choose('up');out.stood=await until(()=>!s.rest,900);out.clear=+(s.p.y-b.side.y).toFixed(2)
   // Up the outside stairs of a house of two floors, on his own feet.
   const H=ph.moving.find(f=>f.id.endsWith('.2')).home,back=H.matrix.clone().invert(),turn=Math.atan2(H.matrix.elements[8],H.matrix.elements[10]);at(H.matrix,4.3,.05,-5.6,0);out.stairs=[]
   for(const [x,z] of [[4.3,-1.2],[4.25,1.1],[.1,.85]]){let n=0;for(;n<900;n++){const q=s.p.clone().applyMatrix4(back);if(Math.hypot(x-q.x,z-q.z)<.2)break;s.yaw=Math.PI-Math.atan2(x-q.x,z-q.z)-turn;await go(1,1)}out.stairs.push(n)}
   out.stairs.push(+s.p.clone().applyMatrix4(back).y.toFixed(2))
   c.save();const save=JSON.parse(Object.values(localStorage).find(v=>v.includes('"lights"')));out.saved=[Object.keys(save.lights).length>0,Object.keys(save.doors).length>0]
   return out})
  console.log(JSON.stringify(r))
  for(const k of r.kinds){if(k.shut!==undefined)assert.ok(k.shut>0,'a shut door keeps him out '+k.id);assert.ok(k.offer.includes('door'));assert.ok(k.inside<-1&&Math.abs(k.floor-.32)<.1,'walks in '+JSON.stringify(k));assert.notEqual(k.lamp[0],k.lamp[1],'lamp '+k.id)}
  assert.ok(r.stairs[0]<400&&r.stairs[3]>2.9,'climbs the stairs '+r.stairs)
  assert.ok(r.lies&&r.over<.4&&Math.abs(r.high)<.3&&r.stood,'lies on the bed and gets up');assert.deepEqual([...r.rested,...r.saved],[true,true,true,true])
 },
 async rooms(){
  const r=await (await open()).evaluate(async()=>{
   const {s,c,ph,man,V,t,go,at,until}=T,out={}
   // From anywhere in the room, round the furniture, on to every bed and chair.
   out.beds=[];for(const room of ['RoomA','RoomB']){const f=ph.moving.filter(f=>f.room===room)[1]
    for(const [bi,b] of f.beds.entries())for(const [x,z] of [[0,-.7],[1.4,-2.2],[-.6,-2.6]]){at(f.matrix,x,.36,z,1);await go(12);t.lieOn(f,b);const time=await until(()=>s.seated==='lie',900);await go(150)
     const q=n=>man.rge.bones[n].getWorldPosition(new V()).applyMatrix4(f.inverse),h=q('Head'),p=b.p.clone().applyMatrix4(f.inverse),hands=[q('LeftHand'),q('RightHand')]
     out.beds.push([room+bi,!!time,h.y>p.y+.08&&h.y<p.y+.32,Math.abs(h.x-p.x)<.2,hands.every(v=>Math.abs(v.y-p.y)<.2)]);c.act('ground');await until(()=>!s.rest,900)}
    for(const [ci,q] of f.chairs.entries()){at(f.matrix,0,.36,-1,1);await go(12);t.sitOn(q);const ok=await until(()=>s.seated==='sit',900);await go(60);out.beds.push([room+' chair '+ci,!!ok,Math.cos(s.angle-q.a)>.98]);c.act('ground');await until(()=>!s.rest,900)}}
   // He stands on the yard, not in it. (The chairman's garden is flat ground, without a raised yard.)
   const f=ph.moving.findLast(f=>!f.id.endsWith('.2')&&!f.id.includes('manor'));out.yard=[];for(const [x,z] of [[2.6,3.4],[-3,4.6],[3,2.6]]){at(f.matrix,x,.3,z,0);await go(40);out.yard.push(+(s.p.y-2).toFixed(3))}
   return out})
  console.log(JSON.stringify(r))
  for(const b of r.beds)assert.ok(b.slice(1).every(Boolean),'bed or chair '+b)
  for(const y of r.yard)assert.ok(y>.05,'feet in the yard '+r.yard)
 },
 // The drawn figure is the figure as it moves, and hands go where they belong.
 async people(){ // with the full shadows: they take turns with the picture
  const r=await (await open('','')).evaluate(async()=>{
   const {g,s,c,man,V,go,until}=T,out={},P=b=>b.getWorldPosition(new V())
   const a=g.people.residents.find(r=>r.id.startsWith('02'));s.p.set(a.x+1.6,2.5,a.z+2.2);T.ph.place()
   for(let i=0;i<60&&!a.model;i++){await go(15);await new Promise(r=>setTimeout(r,60))}if(!a.model)return {none:true}
   await go(60);a.living.play('Wave')
   const look=()=>{const p=a.body.translation();test.cam.position.set(p.x+Math.sin(a.model.rotation.y)*3,p.y+.6,p.z+Math.cos(a.model.rotation.y)*3);test.cam.lookAt(p.x,p.y,p.z);test.cam.updateMatrixWorld(true)}
   const update=g.update;let still=9,late=0,ms=performance.now();g.update=()=>{for(let i=0;i<3;i++)update.call(g,1/60,true);look()}
   for(let i=0;i<14;i++){test.draw(ms+=50);still=Math.min(still,P(a.rig.bones.RightHand).distanceTo(P(a.rig.bones.Head)))
    a.model.traverse(m=>{if(!m.isSkinnedMesh)return;const k=m.skeleton,M=m.matrixWorld.constructor;k.bones.forEach((b,j)=>{const now=new M().multiplyMatrices(b.matrixWorld,k.boneInverses[j]).elements;for(const e of [12,13,14])late=Math.max(late,Math.abs(now[e]-k.boneMatrices[16*j+e]))})})}
   g.update=update;out.late=late;out.waves=still
   const me=n=>P(man.rge.bones[n]),from=async(id,n)=>{await until(()=>!s.using,900);c.act(id);await go(n)}
   s.p.set(-9,2.4,97.6);T.ph.place();await go(60)
   let lean=9;c.act('wave');for(let i=0;i<8;i++){await go(12);const d=me('Neck').sub(me('Hips')).normalize();lean=Math.min(lean,d.y)}out.lean=lean;await go(60)
   await from('phone',150);{const h=me('RightHandMiddle1'),e=me('Head');out.phone=[h.distanceTo(e),h.y-e.y]};c.act('phone')
   return out})
  console.log(JSON.stringify(r));assert.ok(!r.none,'nobody came')
  assert.ok(r.late<.002,'limbs drawn where they were: '+r.late);assert.ok(r.waves>.15,'hand through the head '+r.waves);assert.ok(r.lean>.96,'leans back waving '+r.lean)
  assert.ok(r.phone[0]<.24&&r.phone[1]<.14,'phone at the ear '+r.phone)
 },
 async shops(){
  const page=await open(),r=await page.evaluate(async()=>{
   const {s,c,t,go,at,until,offers}=T,out={},st=c.life.stalls
   const stand=async(b,x,z,yaw=Math.PI)=>{at(b.store.matrix,x,.3,z,yaw);await until(()=>t.shop.at(b.store),900);await go(30)}
   const serve=(b,word)=>{const i=t.services(b).findIndex(v=>v[0].includes(word));return t.serve(b,i)}
   await stand(st[1],-.4,.8);let cash=s.money
   out.tea=[serve(st[1],'দুধ চা'),await until(()=>s.using==='tea',1800),cash-s.money];await until(()=>!s.using,900)
   cash=s.money;out.cig=[serve(st[1],'একটা'),await until(()=>s.using==='smoke',1800),cash-s.money];let puffs=0;for(let i=0;i<60;i++){await go(10);puffs=Math.max(puffs,s.puff?.breath||0)}out.smoke=[puffs,t.smoke.points.geometry.drawRange.count];c.act('smoke');await until(()=>!s.using,300)
   // A shopkeeper who has worked a while still holds his head up.
   {const a=t.shop.at(st[1].store);out.heads=[];for(let i=0;i<6;i++){a.acting.start('work',{point:s.p.clone().setY(s.p.y+1),until:2,pace:1});await go(170)}const h=a.rig.bones.Head,u=new s.p.constructor(0,1,0).applyQuaternion(h.getWorldQuaternion(h.quaternion.clone()));out.heads.push(+u.y.toFixed(2))}
   await stand(st[1],-1.4,1.9,0);out.bench=[t.choose('sit'),await until(()=>s.seated==='sit',900)];out.seated=[serve(st[1],'দুধ চা'),await until(()=>s.using==='tea',2400)];await until(()=>!s.using,900);c.act('ground');await until(()=>!s.rest,600)
   await stand(st[10],.9,-1.2);out.refuse=serve(st[10],'ভাত');t.choose('sit');await until(()=>s.seated==='sit',900);out.meal=[serve(st[10],'ভাত'),await until(()=>s.using==='eat',2400)];c.act('eat');await go(60);c.act('ground');await until(()=>!s.rest,600)
   await stand(st[9],-.7,-1.2);t.choose('sit');out.chair=await until(()=>s.seated==='sit',900);s.hygiene=20;out.hair=[serve(st[9],'চুল'),await until(()=>s.hygiene>90,2400)];c.act('ground');await until(()=>!s.rest,600)
   s.money=0;s.due=300;await stand(st[1],-.4,.8);out.broke=serve(st[1],'দুধ চা');return out})
  console.log(JSON.stringify(r))
  assert.ok(!r.tea[0]&&r.tea[1]&&r.tea[2]===10,'tea is made and paid');assert.ok(!r.cig[0]&&r.cig[1]&&r.smoke[0]>.9&&r.smoke[1]>5,'a smoke');assert.ok(r.bench[1]&&r.seated[1],'tea brought to the bench')
  assert.ok(r.heads[0]>.8,'head up '+r.heads)
  assert.ok(r.refuse&&r.meal[1],'a meal at the table');assert.ok(r.chair&&r.hair[1],'a haircut');assert.ok(r.broke,'no money, no tea')
 },
 async goods(){
  const all=Object.assign({},...await Promise.all([0,1,2].map(async part=>(await open()).evaluate(async part=>{
   const {s,c,t,go,at,until}=T,out={},st=c.life.stalls,stand=async(b,x,z,yaw=Math.PI)=>{at(b.store.matrix,x,.3,z,yaw);await until(()=>t.shop.at(b.store),900);await go(30)}
   // Something bought in every kind of shop.
   out.bought={};for(const b of [...st.slice(0,17),st.find(b=>b.i===17)].filter((b,i)=>i%3===part)){if(!b||out.bought[b.i])continue;await stand(b,-.4,.75);if(!t.shop.at(b.store)){out.bought[b.i]='no keeper';continue}
    s.money=500;const g=b.goods[0],had=s.market.owned[g.id]||0;let no=null;no=t.buy(b,g,()=>{s.market.owned[g.id]=had+1});const time=no||await until(()=>(s.market.owned[g.id]||0)>had,2100);out.bought[b.i]=time?[time,500-s.money===g.price]:'never came at '+JSON.stringify([t.shop.at(b.store)?.x,t.shop.at(b.store)?.z]);await until(()=>!t.shop.at(b.store)?.order,300)}
   return out.bought},part))))
  console.log(JSON.stringify(all));assert.equal(Object.keys(all).length,18);for(const [k,v] of Object.entries(all))assert.ok(Array.isArray(v)&&v[1]===true,'shop '+k+': '+v)
 },
 async opening(){
  const page=await open('&opening');await page.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<30;i++){test.draw(performance.now());await wait(20)}test.opening?.finish();for(let i=0;i<4;i++)test.draw(performance.now())});console.log('opening runs')
 }
}
await Promise.all(Object.entries(jobs).filter(([n])=>!only||n===only).map(([,f])=>f()))
await browser.close();assert.deepEqual(bad,[]);console.log('village ok')

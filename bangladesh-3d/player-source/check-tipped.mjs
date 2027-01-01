// However the cycle comes to lie, on its side, against him or on its head, one
// press sets it up and he rides; and he does not push it along the road.
// node check-tipped.mjs http://localhost:8111/ [x z]
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const [,,url='http://localhost:8111/',sx=-39,sz=140,ks='1.5,1.7,1.9,2.3,2.7,3.1']=process.argv
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:480,height:270}});p.setDefaultTimeout(200000)
await p.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic');await p.waitForFunction(()=>window.test?.game)
const rows=await p.evaluate(([sx,sz,ks])=>{const g=test.game,{s,c,ph}=g,tr=ph.transport,V=s.p.constructor,Q=tr.model.quaternion.constructor;g.people.residents.length=0;if(ph.fares)ph.fares.off=true;const o=[]
 const go=n=>{for(let i=0;i<n;i++){Object.assign(c.input,{x:0,y:0,run:false});g.update(1/60,true)}}
 go(40);const u=tr.all.find(u=>u.cart===tr.cart),B=u.cart.body,tilt=()=>new V(0,1,0).applyQuaternion(B.rotation()).y
 s.p.set(sx,3,sz);ph.place();go(60);const at=s.p.clone(),yf=at.y
 for(const k of ks)for(const side of [1,-1]){if(s.riding||tr.ride.metrics.state!=='walk'){tr.ride.toggle();go(200)}
  s.p.copy(at);ph.place();const r=Math.max(.35,.3-1.11*Math.cos(k));B.setTranslation({x:at.x+.63,y:yf+r,z:at.z},true);B.setRotation(new Q().setFromAxisAngle(new V(0,0,1),side*k),true);B.setLinvel({x:0,y:0,z:0},true);B.setAngvel({x:0,y:0,z:0},true);go(240)
  // Thrown out of his reach by the fall he has to walk up to it first.
  {const t=B.translation(),d=Math.hypot(t.x-s.p.x,t.z-s.p.z);if(d>2){s.p.set(t.x+(s.p.x-t.x)/d*1.3,yf+.1,t.z+(s.p.z-t.z)/d*1.3);ph.place();go(40)}}
  const t0={...B.translation()},lay=tilt(),same=tr.cart===u.cart;let n=0,press=0,far=0
  for(;press<3&&tr.ride.metrics.state!=='ride';press++){tr.ride.toggle();for(let i=0;i<650&&tr.ride.metrics.state!=='ride';i++){go(1);n++;const t=B.translation();far=Math.max(far,Math.hypot(t.x-t0.x,t.z-t0.z))}}
  o.push({turned:k*side,lay:+lay.toFixed(2),same,state:tr.ride.metrics.state,press,seconds:+(n/60).toFixed(1),moved:+far.toFixed(1),up:+tilt().toFixed(2)})}
 return o},[+sx,+sz,ks.split(',').map(Number)]);await b.close();console.table(rows)
for(const r of rows)assert.ok(r.same&&r.state==='ride'&&r.press===1&&r.up>.95&&r.moved<2,JSON.stringify(r))
console.log('tipped ok')

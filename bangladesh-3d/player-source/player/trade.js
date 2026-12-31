// What those do who carry nothing: the rickshaw man looks after his rickshaw,
// the hujur reads, the muezzin sweeps, the elder weaves a basket, the
// grandmother sews. They sit down to it at one end of their way, get up after
// a while, take a few steps and go on with it.
import * as T from 'three'
import {devotion} from './devotion.js'
import {onRoad,quiet,trunk} from './school/plan.js'
import {sits,under} from './village/places.js'
import {homes,stores} from '../structures.js'
import {sites,outer} from '../land.js'
import layout from '../layout.json'
import {loadModel} from '../transport/models.js'
const {sin,cos,hypot,atan2,abs,PI}=Math,V=T.Vector3
const TRADES={hujur:{clip:'book',thing:'book',at:[.33,.26],pale:true},kabir:{clip:'book',thing:'book',at:[.33,.26],pale:true},jobbar:{clip:'book',thing:'book',at:[.33,.26],pale:true},
 idris:{clip:'book',thing:'book',at:[.33,.26],pale:true},sathi:{clip:'basket',thing:'basket',at:[.40,.05],sells:true},asma:{clip:'basket',thing:'basket',at:[.40,.05],sells:true},kohinur:{clip:'quilt',thing:'quilt',at:[.34,.09],dyed:true},
 harun:{clip:'sweep',thing:'broom'},kader:{clip:'basket',thing:'basket',at:[.40,.05],sells:true},rokeya:{clip:'quilt',thing:'quilt',at:[.34,.09],dyed:true},nasima:{clip:'linen',thing:'quilt',at:[.36,.08],dyed:true}}
const RICKSHAW={clip:'dishes',thing:'rickshaw'}
export const tradeOf=a=>a.police||a.keeper||a.pick||a.bx===undefined||a.follow!==undefined?null:a.role==='রিকশাচালক'?RICKSHAW:TRADES[a.figure]&&/^\d\d-[A-Z]/.test(a.id)?TRADES[a.figure]:null
export function trades({scene,ph,s,residents,floor}){
 const {world,R}=ph,q=new T.Quaternion(),Y=new V(0,1,0),own=new Map(),h=new V(),e=new V(),m=new T.Matrix4(),one=new V(1,1,1)
 // His rickshaw stands beside the end of his way, and nobody else rides it.
 function rick(a){
  let r=own.get(a);if(r)return r
  const l=hypot(a.bx-a.x,a.bz-a.z)||1,fx=(a.bx-a.x)/l,fz=(a.bz-a.z)/l
  let best=null
  for(const d of [1.45,-1.45,2.1,-2.1]){const x=a.bx+fz*d+fx*.45,z=a.bz-fx*d+fz*.45,y=floor(x,z,a.body.translation().y-a.h/2);if(onRoad(x,z))continue;if([[.6,1],[-.6,1],[.6,-1.6],[-.6,-1.6]].every(([u,v])=>{const X=x+u*fz+v*fx,Z=z-u*fx+v*fz;return Math.abs(floor(X,Z,y)-y)<.16&&!ph.cast(new V(x,y+.8,z),h.set(X-x,0,Z-z).normalize(),1.8)})){best=[x,y,z];break}}
  r={g:null,body:null,yaw:atan2(fx,fz),at:best};own.set(a,r);if(!best)return r
  loadModel('rickshaw').then(g=>{r.g=g;g.position.set(...best);g.rotation.y=r.yaw;g.visible=!!a.model;scene.add(g)}).catch(e=>console.warn('No rickshaw',e))
  r.body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...best).setRotation(q.setFromAxisAngle(Y,r.yaw)));r.body.userData={fixture:true};world.createCollider(R.ColliderDesc.cuboid(.5,.6,1.15).setTranslation(0,.65,-.35),r.body);return r
 }
 // Nobody sits down on the road: the end of his way is moved to beside it.
 // Nor on the way from a road to a door.
 const drives=[...sites,...outer.sites,...layout.buildings].flatMap(b=>(b.access||[]).slice(1).map((q,i)=>{const p=b.access[i],u=q[0]-p[0],v=q[1]-p[1],l=hypot(u,v)||1;return [p[0],p[1],u/l,v/l,l+(i===b.access.length-2?6:0)]})),drive=(x,z)=>drives.some(([X,Z,u,v,l])=>{const t=(x-X)*u+(z-Z)*v;return t>-1&&t<l&&Math.abs((x-X)*v-(z-Z)*u)<2.1})
 const clear=(x,z)=>!drive(x,z)&&[[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4],[1,1],[-1,1],[1,-1],[-1,-1]].every(([u,v])=>!onRoad(x+u,z+v))
 // By a house, in its yard, or under a tree: there one sits down to work.
 const cosy=(x,z)=>(trunk(x,z)<2.8&&trunk(x,z)>.75?1:0)+(homes.some(b=>{const u=x-b.x,v=z-b.z,X=u*cos(b.a)-v*sin(b.a),Z=u*sin(b.a)+v*cos(b.a);return abs(X)<7&&Z>1.1&&Z<5.5&&abs(X)>1.3&&under(X,Z+b.front)})?1.4:0)
 const good=(x,z,near)=>clear(x,z)&&quiet(x,z,near?1.7:2.2)&&(near?!stores.some(b=>hypot(b.x-x,b.z-z)<4.6):sits(x,z))&&!ph.danger?.over(x,2,z,1.7)
 function aside(a){
  if(a.job?.at)return settle(a)
  a.beside=true;const o=a.offset||0;if(clear(a.bx,a.bz+o))return
  const y=a.body.translation().y-a.h/2,X=a.bx,Z=a.bz
  for(let d=.8;d<6;d+=.5)for(let k=0;k<12;k++){const u=sin(k*PI/6),v=cos(k*PI/6),x=X+u*d,z=Z+v*d
   if(!clear(x,z+o)||Math.abs(floor(x,z+o,y)-floor(X,Z+o,y))>.2||hypot(x-a.x,z-a.z)<2.5)continue
   if([.35,1].some(h_=>ph.cast(new V(X,floor(X,Z+o,y)+h_,Z+o),h.set(u,0,v),d+.6)))continue
   // Room to sit there: nothing stands within an arm's length of it.
   if([0,1,2,3,4,5].some(i=>ph.cast(new V(x,floor(x,z+o,y)+.4,z+o),h.set(sin(i*PI/3),0,cos(i*PI/3)),.75)))continue
   a.bx=x;a.bz=z;if(a.day?.work){a.day.work[2]=x;a.day.work[3]=z}a.blocked=1;return}
 }
 function settle(a){
  a.beside=true;const o=a.offset||0,y=a.body.translation().y-a.h/2,X=a.bx,Z=a.bz+o;if(good(X,Z)&&cosy(X,Z))return
  const l=[];for(let d=.8;d<17;d+=.7)for(let k=0;k<16;k++){const x=X+sin(k*PI/8)*d,z=Z+cos(k*PI/8)*d,g=good(x,z)?0:good(x,z,true)?4:-1;if(g>=0&&hypot(x-a.x,z-a.z)>2.5)l.push([g+d*.2-3*cosy(x,z),x,z])}
  l.sort((p,q)=>p[0]-q[0]);const Y0=floor(X,Z,y),way=(x0,z0,x,z)=>{const u=x-x0,v=z-z0,n=hypot(u,v);return [-.35,0,.35].every(s=>[.4,1].every(e=>!ph.cast(new V(x0+v/n*s,floor(x0,z0,y)+e,z0-u/n*s),h.set(u/n,0,v/n),n+.4)))}
  // With no yard and no tree about, beside a wall rather than out in the open.
  const wall=(x,z)=>[0,1,2,3,4,5,6,7].some(i=>ph.cast(new V(x,floor(x,z,y)+1.7,z),h.set(sin(i*PI/4),0,cos(i*PI/4)),2.3))
  const near=function*(){for(const q of l)if(cosy(q[1],q[2]))yield q;for(const q of l)if(wall(q[1],q[2]))yield q;yield*l.slice(0,60)}
  for(const [,x,z] of near()){
   if(abs(floor(x,z,y)-Y0)>.25||[0,1,2,3,4,5,6,7].some(i=>abs(floor(x+.55*sin(i*PI/4),z+.55*cos(i*PI/4),y)-floor(x,z,y))>.12||ph.cast(new V(x,floor(x,z,y)+.4,z),h.set(sin(i*PI/4),0,cos(i*PI/4)),1.2)))continue
   if(!way(a.x,a.z+o,x,z))continue
   a.bx=x;a.bz=z-o;if(a.day?.work){a.day.work[2]=x;a.day.work[3]=z-o}a.blocked=1;return}
  a.nosit=true
 }
 const free=a=>!a.fall&&!a.away&&!a.quarrel&&!(a.angry>0)&&!a.meet&&!a.aboard&&!a.duty&&!a.dodge&&!a.strike&&!a.goal&&!(a.fearful>ph.temper?.clock)
 function tick(dt){
  for(const [a,r] of own)if(r.g){const on=!!a.model||hypot(a.x-s.p.x,a.z-s.p.z)<60;r.g.visible=on;r.body.setEnabled(on)}
  for(const a of residents){
   const job=a.model&&a.rig?a.job??=tradeOf(a)||false:null;if(!job)continue
   if(!a.beside&&(!a.day||a.day.at==='work'))aside(a)
   const at=!a.day||a.day.at==='work',t=a.trade??={was:a.toward,left:0,n:0}
   if(job.thing==='rickshaw'&&at)t.rick=rick(a)
   if(t.left>0){
    t.left-=dt;if(!free(a)||!at){t.left=0;a.devout?.rise();a.pause=0;continue}
    a.pause=Math.max(a.pause,.5);if(t.left<=.9)a.devout.rise();else a.devout.sit(job.clip);continue
   }
   // As good as there, and something in the way: here will do.
   const c=a.body.translation();if(a.toward&&a.pause<-3&&hypot(c.x-a.bx,c.z-a.bz-(a.offset||0))<.9){a.toward=false;a.pause=0}
   if(a.pause>3&&!a.calls&&!a.devout?.w&&free(a)&&at)a.pause=1.5
   if(t.was===a.toward)continue
   t.was=a.toward;if(a.toward||!free(a)||!at||a.acting?.id||a.nosit)continue
   const lib=ph.village?.lib?.['03'];if(!lib||job.thing==='rickshaw'&&!t.rick?.at)continue
   a.devout??=devotion(lib,a.rig.bones);if(!a.devout)continue
   t.left=job.clip==='sweep'?16:28+a.i%5*3;t.n++;a.pause=t.left
   // Turned to what he works at.
   if(t.rick){const p=a.body.translation();t.face=atan2(t.rick.at[0]-p.x,t.rick.at[2]-p.z)}else t.face=job.sells?toRoad(a):null
  }
 }
 // Who sells what he makes sits with his face to those who pass.
 function toRoad(a){const p=a.body.translation();for(let d=1;d<14;d+=.5)for(let k=0;k<16;k++){const u=sin(k*PI/8),v=cos(k*PI/8);if(onRoad(p.x+u*d,p.z+v*d))return atan2(u,v)}return null}
 // Which way he faces while he is at it, if it matters.
 const facing=a=>a.trade?.left>0?a.trade.face:null
 // Drawn along with what the crowd has in its hands.
 function paint(tools){
  for(const a of residents){
   const job=a.job,t=a.trade;if(!job||!a.model)continue
   const down=a.devout?.w>.55&&!a.fall,p=a.model.position,yaw=a.model.rotation.y
   // Mat and work stay where they are while he stretches his legs, till he goes home.
   if(job.at){
    if(a.day&&a.day.at!=='work')t&&(t.spot=null);else if(down&&t)Object.assign(t.spot??={},{x:p.x,y:p.y,z:p.z,yaw})
    const o=t?.spot;if(!o||hypot(o.x-s.p.x,o.z-s.p.z)>45)continue
    const set=(u,v,y,thing=job.thing)=>tools[thing].put(m.compose(h.set(o.x+sin(o.yaw)*v+cos(o.yaw)*u,o.y+y,o.z+cos(o.yaw)*v-sin(o.yaw)*u),q.setFromAxisAngle(Y,o.yaw+u*3),one),job.dyed?DYE[a.i%3]:undefined)
    ph.village.mat?.(o.x,o.y,o.z,o.yaw);q.setFromAxisAngle(Y,o.yaw);set(0,job.at[0],job.at[1])
    // What is ready stands beside him for sale.
    if(job.sells){for(const [u,v,y] of [[.92,.42,0],[.92,.42,.07],[.92,.42,.14],[1.0,.02,0],[1.0,.02,.07],[-.92,.40,0],[-.98,.0,0]])set(u,v,y)
     const d=hypot(p.x-s.p.x,p.z-s.p.z);if(down&&d<3.6&&d>.5&&!s.custody&&!(t.called>ph.temper.clock)){t.called=ph.temper.clock+50;ph.temper.say(a,CALLS[(t.calls=(t.calls??-1)+1)%CALLS.length])}}
    continue
   }
   if(!down)continue
   q.setFromAxisAngle(Y,yaw)
   if(job.thing==='broom'){a.rig.bones.RightHand.getWorldPosition(h);a.rig.bones.LeftHand.getWorldPosition(e);tools.broom.put(m.compose(h,q.setFromUnitVectors(Y,e.set(sin(yaw)*.62,-.60,cos(yaw)*.62).normalize()),one))}
  }
 }
 return {tick,facing,paint,busy:a=>a.trade?.left>0}
}
const CALLS=['দেইখা যান, কিনতে হইব না!','দাম কম, জিনিস ভালো ভাই!','কী দিমু ভাই? কন দেখি।']
const DYE=['#b8464a','#3f6f9c','#5d8a52'].map(c=>new T.Color(c).multiplyScalar(.62))

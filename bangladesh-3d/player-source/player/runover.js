// Those of the village and the school whom a vehicle runs into. They are drawn
// in crowds and have no limbs of their own to fall with, so one body of a man's
// weight falls for them: it is flung, slides, is pushed along and stopped by
// walls like any other thing. When it lies still he sits up, holds his knee,
// gets on his feet and walks back to what he was doing.
import * as T from 'three'
const {sin,cos,min,max,abs,hypot,atan2}=Math,V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0)
const HALF=[.20,.80,.12],MID=.86
const WEIGHT={roadster:95,rickshaw:185,van:190,cng:430,commuter:200,naked:220,sport:220,easybike:400,porag:300,tractor:2000,tiller:390}
export function runover(s,ph,level){
 // The floor he fell on, not the table or the sill above it.
 const under=(x,z,y0)=>{const f=ph.floor(a2.set(x,y0,z),.42,1.6)?.y;return f===undefined?level(x,z):f},a2=new V()
 // Room to get up in: where he lies, or the nearest free place beside it.
 function room(x,z,y0){
  for(const r of [0,.25,.45,.7,1,1.35])for(let i=0,n=r?10:1;i<n;i++){const X=x+r*cos(i/n*6.2832),Z=z+r*sin(i/n*6.2832),y=under(X,Z,y0);if(abs(y-y0)<.35&&ph.standing({x:X,y,z:Z})&&(!r||!ph.cast(b2.set(x,y0+.5,z),c2.set((X-x)/r,0,(Z-z)/r),r)))return [X,y,Z]}
  return null
 }
 const b2=new V(),c2=new V()
 const {world,R}=ph,down=new Set(),a=new V(),b=new V(),q0=new Q()
 // What the blow costs the vehicle, and him who sits in it.
 function slow(c,mass){
  if(!c.mine&&!c.own)return
  const body=c.own?ph.police.seat.car.car.body:ph.transport.cart.body,M=c.own?1500:WEIGHT[ph.transport.id]||200,v=body.linvel(),n=hypot(v.x,v.z)||1,k=max(M/(M+mass*.8),1-(c.own?1.2:1.5)/n)
  body.setLinvel({x:v.x*k,y:v.y,z:v.z*k},true)
  if(c.mine)s.jolted={at:s.t,k:min(1,.2+c.v*(1-k)/3),hold:0}
  s.jar={at:s.t,k:min(1,.3+c.v*.08)}
 }
 // Does something drive into the one who stands here?
 const hit=(x,y,z)=>ph.danger.hit(x,y,z)
 function strike(p,c){
  if(p.down)free(p)
  if(down.size>=8)return false
  const kid=p.k<.86||!!p.a.student,mass=kid?36:62,k=p.k||1,x=p.px,z=p.pz,y=p.ground??level(x,z),yaw=p.yaw||0
  const l=((x-c.x)*c.uz-(z-c.z)*c.ux)/(c.half||.5),v=min(c.v,9.5),fast=v*(kid?.72:.88)
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x+c.ux*.12,y+MID*k+.05,z+c.uz*.12).setRotation(q0.setFromAxisAngle(Y,yaw)).setLinearDamping(.25).setAngularDamping(1.2).setCcdEnabled(true))
  world.createCollider(R.ColliderDesc.roundCuboid(HALF[0]*k-.04,HALF[1]*k-.04,HALF[2]*k-.04,.04).setMass(mass).setFriction(.85).setRestitution(.02).setCollisionGroups(0x0010ffef).setSolverGroups(0x0010ffdf),body)
  // Over the bonnet or off to the side, the feet left behind.
  const side=l*min(2.2,.5+v*.22);body.setLinvel({x:c.ux*fast+c.uz*side,y:min(2.4,.5+v*.2),z:c.uz*fast-c.ux*side},true)
  const w=min(3.6,1.2+v*.32);body.setAngvel({x:c.uz*w,y:l*1.3,z:-c.ux*w},true)
  p.down={k:'fly',t:0,quiet:0,body,force:v,pos:new V(x,y,z),q:new Q().setFromAxisAngle(Y,yaw),at:{x,y,z,yaw},rest:1.1+v*.3}
  p.heed=null;down.add(p);slow(c,mass)
  if(c.mine||c.own){ph.law?.crime('hit',p,2.5);p.pushedAt=undefined}
  s.volume&&ph.thud?.(v);return true
 }
 function free(p){const d=p.down;if(!d)return;if(d.body)world.removeRigidBody(d.body);p.down=null;down.delete(p)}
 // One step of it. Sets where he is and which pose he is in; true once he is
 // up again. `say(kind)` lets him cry out.
 function drive(p,dt,say){
  const d=p.down,k=p.k||1;d.t+=dt
  const seen=()=>{p.px=d.pos.x;p.pz=d.pos.z;p.py=p.ground=d.pos.y}
  if(d.k==='fly'||d.k==='lie'){
   const b_=d.body,t=b_.translation(),v=b_.linvel();d.q.copy(b_.rotation());a.set(0,-MID*k,0).applyQuaternion(d.q);d.pos.set(t.x+a.x,t.y+a.y,t.z+a.z)
   p.px=t.x;p.pz=t.z;p.py=p.ground=max(under(t.x,t.z,min(p.ground??d.pos.y,t.y)),-.4)
   // Under the wheels or against the side of it: it shoves him along and out to
   // the side, he does not lift it.
   {const c=ph.danger.over(t.x,t.y-.3,t.z,.22);if(c&&c.v>.6){const side=c.l<0?-1:1,o=1.4+c.v*.22,f=c.v*.55;b_.setLinvel({x:c.car.ux*f+c.car.uz*side*o,y:min(v.y,.2),z:c.car.uz*f-c.car.ux*side*o},true);b_.setAngvel({x:c.car.ux*side*2.2,y:side*1.2,z:c.car.uz*side*2.2},true)
    if(!d.under){d.under=true;if(c.car.mine||c.car.own)s.jar={at:s.t,k:.5};if(d.k==='lie'){d.t=0;say('hit')}}}else if(!c)d.under=false
    // Nor does he lie through one that stands: its frame is as solid as he is.
    if(!c||c.v<=.6)for(const u of [.15,.86,1.6]){a.set(0,(u-MID)*k,0).applyQuaternion(d.q);const w=ph.danger.inside(t.x+a.x,t.y-.3,t.z+a.z,.18);if(w){const l=hypot(w.x,w.z)||1,f=min(1.9,.5+l*3);b_.setLinvel({x:w.x/l*f,y:min(v.y,.3),z:w.z/l*f},true);break}}}
   const n=hypot(v.x,v.y,v.z);if(n>11)b_.setLinvel({x:v.x*11/n,y:v.y*11/n,z:v.z*11/n},true)
   if(d.k==='fly'){p.clip_='flail';d.quiet=n<.35?d.quiet+dt:0;if(d.t>.35&&!d.cried){d.cried=true;say('hit')}if(d.t>.5&&n<2.2)p.clip_='limp';if(d.quiet>.3||d.t>5){d.k='lie';d.t=0;d.at={x:t.x,z:t.z}}}
   else{p.clip_='limp';
    // Something pushes on him or drives over him while he lies there.
    if(n>1.1&&hypot(t.x-d.at.x,t.z-d.at.z)>.12){d.at={x:t.x,z:t.z};d.t=max(0,min(d.t,d.rest)-1.2);if(!(d.again>0)){d.again=2.5;say('hit')}}d.again=(d.again||0)-dt
    if(d.t>d.rest&&(!ph.danger.near(t.x,p.py,t.z)||d.t>d.rest+9)&&!ph.danger.over(t.x,t.y-.3,t.z,.3)){
     // Up from the hips, his face to where the feet are.
     b.set(0,1,0).applyQuaternion(d.q);const yaw=hypot(b.x,b.z)>.3?atan2(-b.x,-b.z):atan2(2*(d.q.x*d.q.z+d.q.w*d.q.y),1-2*(d.q.x**2+d.q.y**2))
     a.set(t.x,0,t.z).addScaledVector(b,.10*k);d.from={p:d.pos.clone(),q:d.q.clone()};const at=room(a.x,a.z,p.ground);d.to={p:at?new V(...at):new V(a.x,p.ground,a.z),q:new Q().setFromAxisAngle(Y,yaw)};d.yaw=yaw
     world.removeRigidBody(b_);d.body=null;d.k='rise';d.t=0}}
   if(t.y<-3){free(p);return true}
   return false
  }
  if(d.k==='rise'){const u=min(1,d.t/1.15),e=u*u*(3-2*u);d.pos.lerpVectors(d.from.p,d.to.p,e);d.q.slerpQuaternions(d.from.q,d.to.q,e);p.px=d.to.p.x;p.pz=d.to.p.z;p.py=p.ground=d.to.p.y;p.clip_='hurt';if(u===1){d.k='sit';d.t=0;d.pos.copy(d.to.p);d.q.copy(d.to.q);p.yaw=d.yaw;say('sit')}return false}
  seen();p.yaw=d.yaw
  if(d.k==='sit'){p.clip_='hurt';if(d.t>1.6+min(3,d.force*.3)){d.k='stand';d.t=0}return false}
  p.clip_='idle';if(d.t<1.1)return false
  free(p);p.limp=clock()+18;return true
 }
 const clock=()=>s.t||0
 return {hit,slow,strike,drive,free,down}
}
// For the libraries of poses: in the air, on the ground, and sitting there with
// both hands round the knee that hurts.
export const falls=({u,hipY,wave})=>({
 flail:[12,.75,(h,f)=>{const w=wave(f),v=wave(f,1,.3);h.hips(0,hipY,0);h.pelvis(.05*w);h.body(.16+.08*v,.12*w);h.head(-.10+.12*w,.2*v);h.arm(0,[1,.25+.35*w,.35],[.7,.75+.2*v,.45]);h.arm(1,[1,.05-.35*w,.30],[.8,-.35+.4*v,.55]);h.leg(0,[.22,-1,.30+.22*w],[.10,-1,-.28],.5);h.leg(1,[.24,-1,.06-.22*w],[.14,-1,-.42],.55)}],
 limp:[10,3.6,(h,f)=>{const w=wave(f);h.hips(0,hipY,0);h.pelvis(0,.05);h.body(.02+.012*w,.05);h.head(-.04,.55+.05*w);h.arm(0,[1,-.42,.02],[.55,.85,.10],[.1,0]);h.arm(1,[.55,-1,.05],[-.55,-.62,.42],[.2,0]);h.leg(0,[.16,-1,.03],[.10,-1,-.03],.75);h.leg(1,[.42,-1,.30],[.02,-1,-.36],.6)}],
 hurt:[16,2.4,(h,f)=>{const w=wave(f),v=wave(f,2);h.hips(0,.11*u,0);h.body(.34+.05*w,.04*w);h.head(.12+.10*v,.10*w);h.step(0,[.13*u,.075*u,.80*u],[.2,1,.1],-.35,.25);h.step(1,[-.10*u,h.sole,.42*u],[.05,1,.3],0,.15);h.hold(0,[-.015*u,.40*u,.37*u],[1,-.3,-.2]);h.hold(1,[-.17*u,.37*u,.35*u],[1,-.3,-.2])}],
})

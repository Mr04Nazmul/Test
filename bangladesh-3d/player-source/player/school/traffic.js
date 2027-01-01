// The rickshaws of the pullers as things of weight: they are shoved, spun and
// tipped by what runs into them, and drive on when it is over. And he can stop
// one, or take it.
import * as T from 'three'
const {sin,cos,min,max,abs,hypot,atan2,PI}=Math,diff=(a,b)=>atan2(sin(a-b),cos(a-b))
const MASS=135,GROUP=0x0010,ROAD=(GROUP<<16|0xffe7)>>>0,LOOSE=(GROUP<<16|0xffef)>>>0
export function traffic({out,me,s,ph,mind,level,now,person}){
 const {world,R}=ph,pool=[],Y=new T.Vector3(0,1,0),turn=new T.Quaternion()
 function make(){
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,-60,0).setGravityScale(0).enabledTranslations(true,false,true).enabledRotations(false,true,false).setCanSleep(false))
  const c=world.createCollider(R.ColliderDesc.cuboid(.52,.5,1.02).setMass(MASS).setFriction(.04).setRestitution(.02).setCollisionGroups(ROAD),body);body.setEnabled(false);return {body,c,of:null,cx:0,cz:0,cw:0}
 }
 const middle=(x,z,yaw,k=-.35)=>[x+k*sin(yaw),z+k*cos(yaw)]
 const free=h=>{h.of.hull=null;h.of=null;h.body.setLinvel({x:0,y:0,z:0},false);h.body.setTranslation({x:pool.indexOf(h)*4,y:-60,z:0},false);h.c.setEnabled(false);h.body.setEnabled(false)}
 // Vehicles of his that stand about are in their way too.
 let list=[],listed=-1
 function things(){
  if(now()-listed>.4){listed=now();list=(ph.transport?.all||[]).filter(u=>u.slot&&!(s.riding&&u.cart===ph.transport.cart)).map(u=>u.cart.body.translation()).filter(p=>hypot(p.x-me.x,p.z-me.z)<26)}
  return list
 }
 // Does one stand in the other, as they are turned? Beside it is not in it.
 const HALF={roadster:[.25,.9],commuter:[.38,1],naked:[.38,1],sport:[.38,1],cng:[.7,1.45],easybike:[.68,1.36],porag:[.6,1.2],tractor:[.88,2.1],tiller:[.48,1.45]}
 function within(u,p,w,spare){
  const q=u.cart.body.translation(),dx=q.x-p.x,dz=q.z-p.z;if(hypot(dx,dz)>3.4)return false
  const r=u.cart.body.rotation(),a=atan2(2*(r.x*r.z+r.w*r.y),1-2*(r.x*r.x+r.y*r.y))-w,c=abs(cos(a)),n=abs(sin(a)),[half,len]=HALF[u.id]||[.62,1.45]
  return abs(dx*cos(w)-dz*sin(w))<.52+half*c+len*n+spare&&abs(dx*sin(w)+dz*cos(w))<1.02+half*n+len*c+spare
 }
 const mine=()=>s.riding?ph.transport?.cart?.body:ph.police?.driving?ph.police.seat.car?.car.body:null
 // What a rider may lose in one blow without being thrown: these give way.
 ph.yields=at=>out.ricks.some(k=>k.hull&&hypot(k.px-at.x,k.pz-at.z)<3.4)
 // Where the plan has them comes in; where they are goes out.
 function carry(k,dt,x,z,yaw){
  if(k.taken)return null
  // Before it is first drawn it has no height yet, and a body at no height ends the whole world.
  if(!Number.isFinite(k.py))k.py=level(x,z)
  k.sx??=0;k.sz??=0;k.sr??=0
  const near=hypot(x+k.sx-me.x,z+k.sz-me.z)<15&&!k.gone,h=k.hull
  if(!near){if(h)free(h);if(!k.knock){k.sx=k.sz=k.sr=0;k.tilt=k.tv=0}}
  if(near&&!h){
   let n=pool.find(h=>!h.of);if(!n&&pool.length<6)pool.push(n=make())
   if(n){n.of=k;k.hull=n;const [a,b]=middle(x+k.sx,z+k.sz,yaw+k.sr);n.body.setEnabled(true);n.body.setTranslation({x:a,y:k.py+.62,z:b},true);n.body.setRotation(turn.setFromAxisAngle(Y,yaw+k.sr),true);n.body.setLinvel({x:0,y:0,z:0},true);n.body.setAngvel({x:0,y:0,z:0},true);n.cx=n.cz=n.cw=0;n.fresh=3;n.ghost=null}
  }
  if(k.hull&&dt>0){
   const h=k.hull,b=h.body,p=b.translation(),v=b.linvel(),r=b.rotation(),w=2*atan2(r.y,r.w),car=mine()
   if(h.fresh)h.fresh--
   // Never put into a vehicle that already stands there: only solid once clear of it.
   const close=(ph.transport?.all||[]).some(u=>u.slot&&within(u,p,w,h.ghost?.3:0)),ghost=close&&(h.fresh>0||!!h.ghost)
   if(ghost!==h.ghost){h.ghost=ghost;h.c.setEnabled(!ghost)}
   const dx=v.x-h.cx,dz=v.z-h.cz,blow=hypot(dx,dz),c=car&&!h.fresh&&car.translation()
   if(c&&!ghost&&blow>.55&&hypot(c.x-p.x,c.z-p.z)<4.2&&!(k.knock&&k.knock.t<.35)){
    // Hit from the side it rocks onto two wheels; empty and hit hard it goes over.
    const lat=dx*cos(w)-dz*sin(w);k.knock={t:0,force:blow,said:false};b.setLinearDamping(2.1);b.setAngularDamping(2.4);h.c.setCollisionGroups(LOOSE)
    k.tv=(k.tv||0)-T.MathUtils.clamp(lat*1.1,-2.4,2.4)
    if(abs(lat)>(k.rider?.leg?.k==='aboard'?2.3:2)&&!k.rider?.leg?.climb)tip(k,lat>0?-1:1)
    out.crash=now();mind.alarm(4,k)
   }
   if(k.knock){
    const n=k.knock;n.t+=dt;k.halt=now()+.4
    // His own keeps its wheels on the ground.
    if(n.t<.8&&car&&s.riding){const w0=car.angvel(),v0=car.linvel();car.setAngvel({x:w0.x*.5,y:w0.y,z:w0.z*.5},true);if(v0.y>.25)car.setLinvel({x:v0.x,y:.25,z:v0.z},true)}
    const [ox,oz]=middle(0,0,w);k.sx=p.x-ox-x;k.sz=p.z-oz-z;k.sr=diff(w,yaw)
    if(n.t>.5&&!n.said){n.said=true;mind.say(k.stray||k,mind.pick(mind.LINES.bump),3)}
    if(n.t>1.8&&hypot(v.x,v.z)<.12&&!k.over){k.knock=null;b.setLinearDamping(0);b.setAngularDamping(0);h.c.setCollisionGroups(ROAD)}
    h.cx=v.x;h.cz=v.z
   }else{
    // Back to its lane while it rolls, not sideways where it stands.
    const roll=k.stop?0:k.o.v||0,l=hypot(k.sx,k.sz);if(l){const f=max(0,l-(.12+.45*roll)*dt)/l;k.sx*=f;k.sz*=f}
    k.sr-=T.MathUtils.clamp(k.sr,-(.1+.5*roll)*dt,(.1+.5*roll)*dt)
    const [tx,tz]=middle(x+k.sx,z+k.sz,yaw+k.sr),gx=tx-p.x,gz=tz-p.z,off=hypot(gx,gz)
    if(off>3){b.setTranslation({x:tx,y:k.py+.62,z:tz},true);h.fresh=2;h.cx=h.cz=0}
    else{
     const q=min(1,5/(off/dt||1));h.cx=gx/dt*q;h.cz=gz/dt*q
     // Somebody or something holds it: it stands there rather than pushing on.
     const mx=me.x-p.x,mz=me.z-p.z,lat=mx*cos(w)-mz*sin(w),fwd=mx*sin(w)+mz*cos(w),him=me.on&&!me.wheels&&abs(me.y-k.py)<1&&abs(lat)<.86&&fwd>-1&&fwd<1.5
     if(!h.fresh&&(him||!ghost&&(blow>.8||off>.45))){k.halt=now()+(him?.25:.8);h.cx=h.cz=0;const [ox,oz]=middle(0,0,w);k.sx=p.x-ox-x;k.sz=p.z-oz-z}
    }
    b.setLinvel({x:h.cx,y:0,z:h.cz},true);b.setAngvel({x:0,y:T.MathUtils.clamp(diff(yaw+k.sr,w)/dt,-6,6),z:0},true)
   }
   if(abs(p.y-k.py-.62)>.06)b.setTranslation({x:p.x,y:k.py+.62,z:p.z},true)
  }
  rock(k,dt);return [x+k.sx,z+k.sz,yaw+k.sr]
 }
 function rock(k,dt){
  k.tilt??=0;k.tv??=0;if(!k.tilt&&!k.tv&&!k.over)return
  if(k.over){
   k.over.t+=dt;const goal=k.over.t<6.5?1.36*k.over.side:0;k.tilt=T.MathUtils.damp(k.tilt,goal,k.over.t<.25?1.5:k.over.t<6.5?5:3.6,dt);k.tv=0
   if(k.over.t>5.2&&k.stray&&!k.over.lift){k.over.lift=true;k.stray.act={...k.stray.act,k:'idle',t:0};mind.say(k.stray,'আল্লাহ, রিকশাডা তুলি আগে')}
   if(k.over.t>8.4&&abs(k.tilt)<.03){k.tilt=0;k.over=null;drop(k)}
   return
  }
  k.tv+=(-34*k.tilt-5.5*k.tv)*dt;k.tilt=T.MathUtils.clamp(k.tilt+k.tv*dt,-.38,.38);if(abs(k.tilt)<.002&&abs(k.tv)<.02)k.tilt=k.tv=0
 }
 const drop=k=>{if(k.stray){const i=out.strays.indexOf(k.stray);if(i>=0)out.strays.splice(i,1);k.stray=null}}
 // The puller on his own feet beside it.
 function down(k,side){
  // He was off it already, about his own affairs.
  if(k.stray&&out.strays.includes(k.stray))return k.stray
  const x=k.px+side*1.15*cos(k.yaw),z=k.pz-side*1.15*sin(k.yaw)
  const p=Object.assign(person({i:k.a.i+500,build:1},k.kind),{lib:k.lib,k:k.k,half:.27,cloth:k.cloth,px:x,pz:z,py:level(x,z),ground:level(x,z),yaw:atan2(me.x-x,me.z-z),leg:{k:'stay',clip:'idle'},stray:k,nature:k.nature,dist:3,born:now()})
  p.act={k:'idle',t:0,x,z,yaw:p.yaw,v:0,clip:'idle',still:false};out.strays.push(p);k.stray=p;return p
 }
 // How far its passenger is off the seat, and where they stand meanwhile:
 // behind, on the side it does not fall to.
 const ease=T.MathUtils.smoothstep,off=p=>{const v=p.rick?.over;return v&&p.leg?.k==='aboard'&&!p.onfoot?ease(v.t,0,.4)*(1-ease(v.t,7.7,8.3)):0}
 const beside=k=>{const e=k.over.side*1.05;return [k.px+e*cos(k.yaw)-1.9*sin(k.yaw),k.pz-e*sin(k.yaw)-1.9*cos(k.yaw)]}
 function tip(k,side){if(k.over||k.taken)return;k.over={side,t:0};if(k.rider?.leg?.k==='aboard')mind.say(k.rider,'ও মা! লাফ দিয়া নামছি!',3);const p=down(k,-side);mind.begin(p,'reel',{dx:-side*cos(k.yaw),dz:side*sin(k.yaw),push:.8,next:()=>{mind.begin(p,'tell',{line:mind.pick(mind.LINES.scolds),more:mind.LINES.bump})}})}
 // ---- what he does with one --------------------------------------------------
 const able=()=>!s.riding&&!s.boating&&!s.pushing&&!s.swim&&!s.fall&&!s.carry&&s.ground&&!s.rest&&!s.using&&!s.vault&&!ph.police?.driving
 const at=r=>out.ricks.filter(k=>!k.taken&&!k.gone&&!k.over&&k.px===k.px&&abs((k.py??0)-me.y)<1).map(k=>[hypot(k.px-.5*sin(k.yaw)-me.x,k.pz-.5*cos(k.yaw)-me.z),k]).filter(a=>a[0]<r).sort((a,b)=>a[0]-b[0])[0]?.[1]
 const stoppable=()=>{const k=able()&&at(8.5);return k&&k.leg?.k==='move'&&!(k.halt>now())&&!k.stop?k:null}
 function stop(k){k.halt=now()+9;k.wait=0;mind.say(k,mind.pick(k.rider?.leg?.k==='aboard'?mind.LINES.full:mind.LINES.stop),3.2);return true}
 // Struck at on the road: he jumps down and leaves it, or gets down to hit back.
 // `x`, `z`: the part of it that is nearest to him.
 function reachable(r){
  if(!able())return null
  let best=null;for(const k of out.ricks){
   if(k.taken||k.gone||k.over||k.stray||k.clip==='seat'||k.px!==k.px||abs((k.py??0)-me.y)>1)continue
   const c=cos(k.yaw),n=sin(k.yaw),dx=me.x-k.px,dz=me.z-k.pz,l=T.MathUtils.clamp(dx*c-dz*n,-.55,.55),g=T.MathUtils.clamp(dx*n+dz*c,-1.7,.95),x=k.px+l*c+g*n,z=k.pz-l*n+g*c,d=hypot(x-me.x,z-me.z)
   if(d<r){r=d;best={k,x,z}}
  }
  return best
 }
 function attacked(k){
  if(!k.rider)return false
  const hot=k.nature==='tough'&&Math.random()<.6;return take(k,p=>{
   if(hot){mind.say(p,mind.pick(mind.LINES.fight));const a=ph.fray?.enlist(p)&&ph.fray.actor(p);if(a){a.brave=true;a.angry=10}}
   else{const a=mind.flee(p,mind.pick(mind.LINES.robAfraid));if(a)a.shock=.12}})
 }
 const takeable=()=>{const k=able()&&at(2.4);return k&&ph.transport?.deliver?k:null}
 function take(k,left=null){
  if(k.taken||!ph.transport?.deliver)return false
  // He goes to the left of it, so the puller gets off to the other side.
  const side=((me.x-k.px)*cos(k.yaw)-(me.z-k.pz)*sin(k.yaw))>0?-1:1,yaw=k.yaw,spot={x:k.px,y:level(k.px,k.pz)+.03,z:k.pz}
  if(k.hull)free(k.hull);k.taken=true;k.knock=null
  if(!ph.transport.deliver('rickshaw',spot,yaw,undefined,!!left)){k.taken=false;return false}
  for(const q of out.ricks)if(q!==k&&q.hull&&hypot(q.px-spot.x,q.pz-spot.z)<4){q.hull.fresh=3;q.halt=now()+3}
  const p=down(k,side);k.rider.onfoot=true;if(k.rider.leg?.k==='aboard')mind.say(k.rider,left?'ও মাগো!':mind.pick(mind.LINES.rider),3)
  if(left){p.stray={stray:p,taken:true,nature:k.nature,car:true,px:p.px,pz:p.pz,yaw};k.stray=null;left(p);listed=-1;return true}
  mind.begin(p,'reel',{dx:side*cos(yaw),dz:-side*sin(yaw),push:.9,next:()=>mind.rob(k,p)});listed=-1;out.robbed=(out.robbed||0)+1;return true
 }
 function tick(dt){
  for(const p of [...out.strays]){const k=p.stray;if(k.taken&&p.dist>48&&now()-p.born>20)drop(k)}
 }
 function reset(){for(const k of out.ricks){if(k.hull)free(k.hull);k.taken=false;k.knock=k.over=null;k.sx=k.sz=k.sr=k.tilt=k.tv=0;k.halt=0;if(k.stray&&k.stray.dist<40)k.stray=null;else drop(k);if(k.rider)k.rider.onfoot=false}
  for(const p of [...out.strays])if(!p.stray?.stray||p.stray.stray!==p){if(!(p.dist<40))out.strays.splice(out.strays.indexOf(p),1)}}
 // Out of the upright, about the wheel it stands on.
 const lean=new T.Matrix4(),a=new T.Matrix4(),b=new T.Matrix4()
 function tilted(k){
  if(!k.tilt)return null
  const side=k.tilt>0?-.62:.62;a.makeRotationY(k.yaw).setPosition(k.px,k.py,k.pz)
  b.makeTranslation(side,0,0).multiply(lean.makeRotationZ(k.tilt)).multiply(new T.Matrix4().makeTranslation(-side,0,0))
  return lean.copy(a).multiply(b).multiply(a.invert())
 }
 out.unseat=k=>down(k,((me.x-k.px)*cos(k.yaw)-(me.z-k.pz)*sin(k.yaw))>.0===hypot(k.px+1.15*cos(k.yaw)-me.x,k.pz-1.15*sin(k.yaw)-me.z)>.7?1:-1);out.mount=drop
 return {reachable,attacked,carry,tick,reset,things,stoppable,stop,takeable,take,tilted,tip,off,beside}
}

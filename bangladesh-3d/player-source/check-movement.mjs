import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {drawnSkin} from './check-skin.mjs'

// Measures the player's movement in the built game, at the fixed 60 Hz step.
// node check-movement.mjs http://localhost:8111/ [group]   groups: gait, hold, grip, falls, body, ride, climb, car, boat, skin, room, floor, indoors, hung, upset, pinned, whole, shallows
const url=process.argv[2]||'http://localhost:8111/',only=process.argv[3]
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
const groups={
 gait(){
  const {s,c,ph,h,go,reset,out,V}=K
  const feet=()=>{h.model.updateMatrixWorld(true);return h.legs.map(l=>l.foot.getWorldPosition(new V()))}
  for(const [name,mag,run,analog,limp,gear] of [['walk',1,false],['stroll',.3,false,1],['stick',1,false,1],['run',1,true,1,0,.25],['sprint',1,true],['limp',1,false,0,1]]){
   reset();s.limp=limp||0
   go(170,0,mag,run,analog,()=>{if(limp)s.limp=1,s.injury=100,s.health=5;if(gear)s.gear=gear})
   const slide=[];let prev
   go(80,0,mag,run,analog,()=>{if(limp)s.limp=1;if(gear)s.gear=gear
    const f=feet(),on=h.legs.map((l,i)=>h.support(i)>.98)
    // The part of the sole on the ground must stay put while the ankle rolls over it.
    const soles=h.legs.map(l=>l.markers.map(m=>m.toe?m.toe.clone().applyMatrix4(l.toe.matrixWorld):m.clone().applyMatrix4(l.foot.matrixWorld)))
    if(prev)f.forEach((_,i)=>{if(!on[i]||!prev.on[i])return
     const a=prev.soles[i],b=soles[i],k=a.reduce((k,p,j)=>p.y+b[j].y<a[k].y+b[k].y?j:k,0)
     slide.push(Math.hypot(b[k].x-a[k].x,b[k].z-a[k].z)*60)})
    prev={soles,f,on}})
   h.model.updateMatrixWorld(true)
   const up=h.bones.Neck.getWorldPosition(new V()).sub(h.bones.Hips.getWorldPosition(new V())).applyQuaternion(h.model.quaternion.clone().invert())
   slide.sort((a,b)=>a-b)
   const speed=s.speed,x=s.p.clone();let time=null
   go(120,0,0,false,0,i=>{if(time===null&&s.speed<.06)time=(i+1)/60})
   out[name]={speed,trunk:Math.atan2(up.z,up.y)*57.3,slide95:slide[Math.floor(slide.length*.95)],stopDistance:s.p.distanceTo(x),stopTime:time}
  }
  reset();go(150,0,1,true)
  let last=h.model.rotation.y,rate=0;const slow=[]
  go(90,0,-1,true,0,()=>{rate=Math.max(rate,Math.abs(h.model.rotation.y-last)*60);last=h.model.rotation.y;slow.push(s.speed)})
  out.reverse={turnRate:rate,slowest:Math.min(...slow),facing:Math.sin(h.model.rotation.y)}
  reset();go(30);const tall=h.bones.Head.getWorldPosition(new V()).y;c.act('crouch');go(60)
  const head=tall-h.bones.Head.getWorldPosition(new V()).y,soles=Math.max(...feet().map(p=>p.y-s.p.y));go(60,0,1)
  out.crouch={head,soles,speed:s.speed};go(30,0,1,true);out.crouch.stands=s.short===false
  // Standing up again and small steps down: the feet stay on or go to the ground.
  const above=()=>Math.min(...['LeftFoot','RightFoot'].map(n=>h.bones[n].getWorldPosition(new V()).y))-s.p.y
  reset();go(30);const y0=s.p.y,foot=above();c.act('crouch');go(72);go(156,0,1);go(36);let hop=0,float=0;c.act('crouch');go(70,0,0,false,0,()=>{hop=Math.max(hop,s.p.y-y0);float=Math.max(float,above()-foot)})
  let hang=0;for(const step of [.1,.25,.5]){reset();go(60);s.p.y+=step;ph.place();go(80,0,0,false,0,i=>{if(i>30)hang=Math.max(hang,above()-foot)})}
  out.stand={hop,float,hang};reset()
 },
 hold(){
  // Leading the cycle: the camera must keep the walker in view from every side.
  const {s,ph,go,out,V}=K,t=ph.transport.all.find(u=>u.id==='roadster');let near=9,hidden=0,reach=0
  go(30);s.p.copy(t.target());ph.place();go(20);t.toggle();go(120)
  for(const d of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   s.yaw=s.angle+d;s.zoom=3.2;s.pitch=.09
   go(45,1,0,false,0,()=>{});const v=test.cam.position.distanceTo(new V(s.p.x,s.p.y+1,s.p.z));near=Math.min(near,v);hidden+=!test.game.man.root.visible
  }
  out.lead={pushing:!!s.pushing,near,hidden,moved:s.speed}
 },
 // Everything he takes hold of: how far the drawn skin of each finger is from the
 // thing, in millimetres (negative: inside it), and whether the hand is on it.
 grip(){
  const {s,c,ph,go,reset,out,V}=K,{man}=test.game,rge=man.rge,digits=['Index','Middle','Ring','Pinky','Thumb'],lists=new Map()
  const skinned=b=>{let m=null,r=b;while(r.parent&&r!==man.root)r=r.parent;r.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.bones.includes(b)&&(!m||o.geometry.attributes.position.count>m.geometry.attributes.position.count))m=o});return m}
  const fingers=(mesh,side)=>{const key=mesh.uuid+side;if(lists.has(key))return lists.get(key);const {skinIndex:I,skinWeight:W}=mesh.geometry.attributes,l=[]
   for(let i=0;i<I.count;i++){let k=0;for(let c=1;c<4;c++)if(W.getComponent(i,c)>W.getComponent(i,k))k=c;const m=mesh.skeleton.bones[I.getComponent(i,k)].name.match(new RegExp(side+'Hand(Index|Middle|Ring|Pinky|Thumb)([123])$'));if(m)l.push([i,m[1],+m[2],W.getComponent(i,k)])}
   lists.set(key,l);return l}
  const look=name=>{
   const foot=rge.group.visible,H=foot?rge.acting.hands:man.grasping,G=foot?rge.bearing.grips:s.grips||{},r={}
   man.root.updateMatrixWorld(true)
   for(const side of ['Left','Right']){
    const g=G[side]??G[side[0]]??(foot?rge.acting.grips[side]||rge.acting.taken[side]:null);if(!g?.solid||(g.w??1)<.97)continue
    const h=H[side],hold=h.clasped(g,h.turn(g)),k=h.hand.getWorldScale(new V()).x,at=h.seat(g),mesh=skinned(h.hand),gap={},v=new V();let deep=9,where
    for(const [i,d,j,w] of fingers(mesh,side)){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);const n=hold.sdf(h.hand.worldToLocal(v))*k*1e3;gap[d]=Math.min(gap[d]??99,n);if(n<deep){deep=n;where=d+j+' '+w.toFixed(2)}}
    r[side]={off:at.p.distanceTo(g.point)*1e3,gaps:digits.map(d=>Math.round(gap[d]*10)/10),deep,where}
   }
   out['grip '+name]=r
  }
  const press=t=>{if(t==='চালান')return document.querySelector('[data-k=board]').click();const b=[...document.querySelectorAll('.station-actions button')].find(b=>!b.hidden&&b.textContent.startsWith(t));if(!b)throw Error('no button '+t);b.click()}
  for(const [n,id,t] of [['tea','tea',1.6],['water','water',3],['phone','phone',3],['eat','eat',2]]){reset();c.act(id);go(Math.round(t*60));look(n);if(s.using)c.act(s.using);go(40)}
  for(const [n,id] of [['bag',0],['cucumber',24],['plug',130],['stick',162],['pencil',151]]){reset();s.market.held=id;go(50);go(60,0,.8,false,1);look(n);s.market.held=null;go(20)}
  const fish=[...document.querySelectorAll('button')].find(b=>/মাছ ধরুন|ছিপ তুলুন/.test(b.textContent))
  for(const f of ph.boats.fleet)for(const w of [-1,1])for(let d=1.6;d<9&&!s.cast;d+=.5){const q=f.point(w*d,0,-1);s.p.set(q.x,2.2,q.z);ph.place();s.swim=false;go(25);if(fish?.style.display==='flex'&&!s.swim&&s.ground){fish.click();go(3)}}
  if(s.cast){go(70);look('rod');fish.click();go(20)}
  reset();const t=ph.transport.all.find(u=>u.id==='roadster');for(let i=0;i<2;i++){s.p.copy(t.target());ph.place();go(20)}ph.transport.toggle();go(150);go(30,.6);look('lead');ph.transport.toggle();go(60)
  const u=ph.transport.all.find(u=>u.id==='roadster');u.model.updateMatrixWorld(true);s.p.copy(u.model.localToWorld(new V(.7,.05,-.2)));ph.place();go(20);ph.transport.ride.toggle();go(220);go(30,.6);look('cycle');ph.transport.ride.toggle();go(160)
  const b=ph.boats.fleet[0],put=()=>{s.p.copy(b.point(-2,0,-.5));s.p.y=1;ph.place()};put();go(3);put();go(40);ph.boats.toggle();for(let i=0;i<900&&ph.boats.mode!=='pilot';i++)go(1);go(30,1);look('oars');ph.boats.toggle();for(let i=0;i<900&&ph.boats.mode!=='free';i++)go(1)
  const a=ph.police.cars[0],seat=ph.police.seat;s.p.copy(a.car.body.translation()).add(new V(-1.6,0,-.7));ph.place();go(40);press('চালান');for(let i=0;i<900&&seat.state!=='in';i++)go(1)
  while(seat.state==='in'&&seat.metrics.t<.6)go(1);look('handle');while(seat.state==='in'&&seat.metrics.t<2.6)go(1);look('pull');for(let i=0;i<300&&seat.state!=='in-seat';i++)go(1);go(30);look('wheel')
 },
 falls(){
  const {s,c,ph,h,go,reset,out,V,box}=K;let lens=9,deep=9
  const recover=()=>{let t=null;const cam=test.cam;go(1);if(ph.actor.body.isEnabled())return 'no ragdoll';go(720,0,0,false,0,i=>{if(s.fall)for(const n of ['Head','LeftHand','RightHand','LeftLeg','RightLeg','LeftFoot','RightFoot']){const p=h.bones[n].getWorldPosition(new V()),q=ph.world.castRay(new K.R.Ray({x:p.x,y:p.y+1.2,z:p.z},{x:0,y:-1,z:0}),6,true,K.R.QueryFilterFlags.ONLY_FIXED);if(q&&q.timeOfImpact>.05)deep=Math.min(deep,q.timeOfImpact-1.2)}const f=ph.world.castRay(new K.R.Ray({x:cam.position.x,y:cam.position.y+1.5,z:cam.position.z},{x:0,y:-1,z:0}),20,true,K.R.QueryFilterFlags.ONLY_FIXED);lens=Math.min(lens,f?f.timeOfImpact-1.5:9);if(t===null&&i>5&&!s.fall&&ph.actor.body.isEnabled())t=i/60});return t}
  // Running into things does not throw him; `down` lays him there to see him get up.
  const hit=(name,make,limit=150,down=null)=>{
   reset();const undo=make?.();let kind=null
   for(let i=0;i<limit&&!s.fall;i++)go(1,0,1,true)
   if(down&&!s.fall){const a=h.model.rotation.y;s.fall=1.62;s.tumble={kind:down,x:Math.sin(a)*3.5,z:Math.cos(a)*3.5,force:4}}
   kind=s.fall?s.tumble?.kind:null
   out[name]={kind,recovered:kind?recover():null,ground:s.ground,upright:h.bones.Head.getWorldPosition(new V()).y-s.p.y}
   // He stands on the ground after it, both feet.
   if(kind)out[name].stands=Math.max(...['LeftFoot','RightFoot'].map(n=>h.bones[n].getWorldPosition(new V()).y))-s.p.y
   undo?.()
  }
  hit('kerb',()=>box(-52,.38,.16))
  hit('wall',()=>box(-52,1.6,.2))
  hit('kerbDown',()=>box(-52,.38,.16),150,'trip')
  hit('wallDown',()=>box(-52,1.6,.2),150,'crash')
  hit('clear',null,120)
  // Wet: slips come from a hard change of direction, not from walking.
  reset();const m=ph.actor.momentum
  let slipped=0;const wet=()=>{s.damp=1;m.state.mu=Math.min(m.state.mu,.2)}
  go(110,0,1,false,0,wet);out.wetWalk={fall:s.fall}
  go(100,0,1,true,0,wet);for(let i=0;i<60&&!s.fall;i++)go(1,1,-1,true,0,wet)
  out.lens=lens;out.deep={deepest:deep}
  out.wetTurn={kind:s.fall?s.tumble?.kind:null,recovered:s.fall?recover():null}
 },
 body(){
  const {s,c,ph,h,go,reset,out,V}=K,hip=()=>h.bones.Hips.getWorldPosition(new V()).y-s.p.y
  reset();let low=9;out.stand=hip();c.act('jump');let air=0
  go(110,0,0,false,0,()=>{if(!s.ground)air++;else if(air)low=Math.min(low,hip())});out.jump={air:air/60,landingHip:low}
  reset();s.p.y+=3.6;ph.place();go(20);let drop=0;go(700,0,0,false,0,()=>{drop||=s.fall?s.tumble?.kind:0});out.drop={kind:drop,ground:s.ground,upright:h.bones.Head.getWorldPosition(new V()).y-s.p.y}
  reset();c.act('ground');go(260);out.sit={seat:h.footing.seat,hip:hip()};go(4,1);go(280);out.up={rest:s.rest,hip:hip()}
  reset();const still=h.bones.RightHand.getWorldPosition(new V());c.act('wave');let top=-9;go(150,0,0,false,0,()=>top=Math.max(top,h.bones.RightHand.getWorldPosition(new V()).y-s.p.y,h.bones.LeftHand.getWorldPosition(new V()).y-s.p.y));out.wave={hand:top}
  reset();s.stamina=1;s.winded=true;go(120);out.winded={bent:h.living.bent}
  // Planted soles against a 12 degree ramp and a flight of 16 cm steps.
  for(const kind of ['ramp','steps']){
   reset();const y=s.p.y,tilt=.21,made=[],{R}=K
   const add=d=>made.push(ph.world.createCollider(d))
   if(kind==='ramp')add(R.ColliderDesc.cuboid(5,.5,2).setTranslation(-55+5*Math.cos(tilt)+.5*Math.sin(tilt),y+5*Math.sin(tilt)-.5*Math.cos(tilt),100).setRotation({x:0,y:0,z:Math.sin(tilt/2),w:Math.cos(tilt/2)}))
   else for(let i=0;i<5;i++)add(R.ColliderDesc.cuboid(.17+(i===4?2:0),.08*(i+1),2).setTranslation(-55+.34*i+.17+(i===4?2:0),y+.08*(i+1),100))
   const gaps=[];go(kind==='ramp'?430:420,0,1,false,0,()=>{
    if(s.p.x<-54.6)return
    h.model.updateMatrixWorld(true)
    h.legs.forEach((l,i)=>{if(h.support(i)<.98)return
     const f=l.foot.getWorldPosition(new V())
     const low=Math.min(...l.markers.map(m=>m.toe?m.toe.clone().applyMatrix4(l.toe.matrixWorld):m.clone().applyMatrix4(l.foot.matrixWorld)).filter(m=>Math.hypot(m.x-f.x,m.z-f.z)<.07).map(m=>m.y))
     const hit=ph.world.castRay(new R.Ray({x:f.x,y:low+.3,z:f.z},{x:0,y:-1,z:0}),1,true,R.QueryFilterFlags.ONLY_FIXED)
     if(hit)gaps.push(hit.timeOfImpact-.3)})})
   gaps.sort((a,b)=>a-b);out[kind]={rise:s.p.y-y,low:gaps[Math.floor(gaps.length*.05)],median:gaps[gaps.length>>1]}
   made.forEach(m=>ph.world.removeCollider(m,true))
  }
  reset();const t=performance.now();go(240,0,1,true);out.cost={msPerTick:(performance.now()-t)/240}
 },
 climb(){
  // Obstacles 0.75 m ahead of a standing player, one met at a run, and a bench.
  const {s,c,ph,h,go,reset,out,V,R}=K
  const wall=(x,high,deep)=>{const col=ph.world.createCollider(R.ColliderDesc.cuboid(deep/2,high/2,1).setTranslation(x+deep/2,s.p.y-.028+high/2,100));return()=>ph.world.removeCollider(col,true)}
  for(const [name,high,deep,run] of [['step',.42,.12],['hop',.7,.12],['over',1.05,.1],['scale',1.75,.12],['mount',.6,1.4],['climb',1.1,1.6],['haul',1.8,1.6],['hurdle',.8,.1,true],['vault',1,.1,true],['tooHigh',2.4,.2]]){
   reset();const y=s.p.y,near=run?-52:-59.25,undo=wall(near,high,deep);let kind=null,sunk=0,palm=9,jerk=0,last=null,snap=0,knee=[180,0],elbow=[180,0],wide=0,wrist=0,was=null
   go(2);if(run)for(let i=0;i<400&&s.p.x<near-1.9;i++)go(1,0,1,true)
   c.act('jump');go(330,0,run?1:0,!!run,0,()=>{
    kind||=s.vault?.kind;h.model.updateMatrixWorld(true)
    const hip=h.bones.Hips.getWorldPosition(new V())
    if(last)jerk=Math.max(jerk,hip.distanceTo(last)*60);last=hip
    if(!s.vault)return
    // Joints within what a body can do, and none of them jumping.
    const at=n=>h.bones[n].getWorldPosition(new V()),bend=(a,b,c)=>at(a).sub(at(b)).angleTo(at(c).sub(at(b)))*57.3
    for(const S of ['Left','Right']){
     const k=bend(S+'UpLeg',S+'Leg',S+'Foot'),e=bend(S+'Arm',S+'ForeArm',S+'Hand');knee=[Math.min(knee[0],k),Math.max(knee[1],k)];elbow=[Math.min(elbow[0],e),Math.max(elbow[1],e)]
     // How far the thigh is spread sideways from the pelvis.
     const side=h.rig.live('Hips',new V(S==='Left'?1:-1,0,0)),leg=at(S+'Leg').sub(at(S+'UpLeg')).normalize();wide=Math.max(wide,Math.asin(leg.dot(side))*57.3)
     const fore=at(S+'Hand').sub(at(S+'ForeArm')).normalize();wrist=Math.max(wrist,fore.angleTo(h.rig.live(S+'Hand',new V(S==='Left'?1:-1,0,0)))*57.3)
    }
    const now=Object.keys(h.bones).filter(n=>/Arm|Leg|Spine|Hips|Foot$/.test(n)).map(n=>h.bones[n].quaternion.clone());if(was)now.forEach((q,i)=>snap=Math.max(snap,q.angleTo(was[i])*57.3));was=now
    // No ankle or knee inside the obstacle; a hand on top of it.
    for(const l of h.legs)for(const b of [l.foot,l.knee]){for(const p of b===l.knee?[b.getWorldPosition(new V())]:[0,.25,.5,.75].map(t=>l.foot.getWorldPosition(new V()).lerp(l.knee.getWorldPosition(new V()),t)))if(p.x>near+.01&&p.x<near+deep-.01)sunk=Math.max(sunk,y+high-p.y)}
    for(const n of ['LeftHand','RightHand']){const p=h.bones[n].getWorldPosition(new V());if(p.x>near-.12&&p.x<near+deep+.12)palm=Math.min(palm,Math.abs(p.y-y-high))}})
   out[name]={kind,past:s.p.x-near-deep,rise:s.p.y-y,sunk,palm,knee,elbow,wide,wrist,snap,fastest:jerk,free:!s.vault&&s.ground&&!s.fall};undo()
  }
  reset();const y=s.p.y,undo=wall(-59.3,.5,.45);go(2);c.act('ground');go(400)
  h.model.updateMatrixWorld(true)
  out.bench={seat:h.footing.seat,hip:h.bones.Hips.getWorldPosition(new V()).y-y,back:-59.3-h.bones.Hips.getWorldPosition(new V()).x,soles:Math.max(...h.legs.map(l=>Math.abs(l.foot.getWorldPosition(new V()).y-y-.08))),facing:Math.sin(h.model.rotation.y)}
  c.act('ground');go(300);out.bench.after=h.bones.Hips.getWorldPosition(new V()).y-y;out.bench.rest=s.rest;undo();reset()
 },
 ride(){
  // From the spawn point, beside the parked roadster.
  const {s,c,ph,h,go,out,V,R}=K,ride=ph.transport.ride,cart=()=>ph.transport.cart
  go(40);ride.toggle();go(110);out.mounted={mode:ride.metrics.state}
  // Out onto the road first: a shop's step lies straight ahead.
  go(45,1,-1);go(255,1);out.riding={speed:cart().speed}
  const b=cart().body,q=b.rotation(),f=new V(0,0,1).applyQuaternion(q),p=b.translation()
  const x=p.x+f.x*3.2,z=p.z+f.z*3.2
  const col=ph.world.createCollider(R.ColliderDesc.cuboid(2,1,.15).setTranslation(x,p.y+.6,z).setRotation(q))
  // At full speed. Slower than that he only jerks and stays on.
  b.setLinvel({x:f.x*5.5,y:b.linvel().y,z:f.z*5.5},true)
  let t=null,kind=null,at=0;for(let i=0;i<200&&!s.fall;i++){at=cart().speed;go(1,1)}
  kind=s.tumble?.kind;go(1);const ragdoll=!ph.actor.body.isEnabled();let far=0,bad=0
  go(720,0,0,false,0,i=>{far=Math.max(far,Math.hypot(s.p.x-x,s.p.z-z));if(!isFinite(s.p.x))bad++;if(t===null&&!s.fall)t=i/60})
  out.thrown={kind,ragdoll,at,recovered:t,far,bad,mode:ride.metrics.state,upright:h.bones.Head.getWorldPosition(new V()).y-s.p.y,ground:s.ground}
  ph.world.removeCollider(col,true)
 },
 // Hung up on a block with the wheels off the ground he can still get off.
 hung(){
  const {s,c,ph,go,out,R}=K,ride=ph.transport.ride,b=ph.transport.cart.body
  go(40);ride.toggle();go(140);const mode=ride.metrics.state,p=b.translation(),q=b.rotation()
  const col=ph.world.createCollider(R.ColliderDesc.cuboid(.3,.3,.35).setTranslation(p.x,p.y,p.z).setRotation(q))
  b.setTranslation({x:p.x,y:p.y+.75,z:p.z},true);b.setLinvel({x:0,y:0,z:0},true);go(150)
  const air=ph.transport.cart.axles.filter(w=>!w.ground).length;ride.toggle();let n=0;while(ride.metrics.state!=='walk'&&n++<600)go(1)
  go(60);out.hung={mode,air,took:n,state:ride.metrics.state,ground:s.ground,y:s.p.y};ph.world.removeCollider(col,true)
 },
 // A vehicle on its side: he goes round to it, sets it up and gets on. Going over
 // while he rides, he goes with it.
 // Out of the boat into shallow water and back in, over a gunwale as high as his hips.
 shallows(){
  const {s,ph,go,out,V}=K,{boats}=ph,R=ph.R,skin=drawnSkin(),f=boats.fleet[0],Q=ph.transport.model.quaternion.constructor
  const p=f.point(0,.25,-1.94);s.p.set(p.x,p.y+.35,p.z);ph.place();go(44);boats.toggle();for(let i=0;i<900&&boats.mode!=='pilot';i++)go(1)
  const a=f.point(0,0,1).sub(f.point(0,0,0)),yaw=Math.atan2(a.x,a.z),up=new V(0,1,0),c=new V(2.05,0,-1.5).applyAxisAngle(up,yaw).add(f.body.translation()),y=f.body.translation().y
  let bed=null
  for(const [n,low] of [['knee',-.2],['thigh',-.48]]){
   if(bed)ph.world.removeCollider(bed,true)
   bed=ph.world.createCollider(R.ColliderDesc.cuboid(1,1,1.4).setTranslation(c.x,y+low-1,c.z).setRotation(new Q().setFromAxisAngle(up,yaw)));go(30)
   const r=out['shallows '+n]={torn:0,jump:0}
   for(const way of ['out','in']){
    boats.toggle();let was=null,t=0
    while((way==='out'?s.boating:boats.mode!=='pilot')&&t++<900){go(1);if(s.boating){if(t%4===0)r.torn=Math.max(r.torn,skin().torn);const v=s.p.clone();if(was)r.jump=Math.max(r.jump,v.distanceTo(was));was=v}}
    r[way]=t;if(way==='out'){r.stands=s.ground&&!s.swim;r.deep=+(f.body.translation().y-s.p.y).toFixed(3);go(30)}}
  }
 },
 upset(){
  const {s,ph,h,go,out,V}=K,tr=ph.transport,skin=drawnSkin(),Q=ph.transport.model.quaternion.constructor
  const heel=(a)=>{const b=tr.cart.body,p=b.translation(),q=b.rotation(),z=new Q().setFromAxisAngle(new V(0,0,1),a);b.setTranslation({x:p.x,y:p.y+.3,z:p.z},true);b.setRotation(new Q(q.x,q.y,q.z,q.w).multiply(z),true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true)}
  const tilt=()=>new V(0,1,0).applyQuaternion(tr.cart.body.rotation()).y
  const home=()=>{const b=tr.cart.body;b.setTranslation(began.p,true);b.setRotation(began.q,true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);s.p.copy(began.at);ph.place();go(60)}
  let began
  const once=(name,side)=>{
   // Set on its edge it now and then rolls on, back on its wheels or on its roof:
   // then again from where it stood, until it lies still on its side.
   const b=tr.cart.body,p={...b.translation()},q={...b.rotation()}
   for(const k of [1.5,1.56,1.65,1.52]){b.setTranslation(p,true);b.setRotation(q,true);heel(side*k);go(110);for(let i=0;i<20&&Object.values(b.linvel()).some(v=>Math.abs(v)>.1);i++)go(10);if(Math.abs(tilt())<.6)break}
   const r=out['upset '+name]={lay:tilt(),torn:0,lifted:0,hips:0};tr.ride.toggle();let n=0,was=null // was: where his hips were, once the lift has him
   while(tr.ride.metrics.state!=='ride'&&n++<1500){go(1);const st=tr.ride.metrics.state;if(st==='lift'){r.lifted++;if(n%6===0)r.torn=Math.max(r.torn,skin().torn)}
    const v=s.p.clone();if(was&&st==='lift')r.hips=Math.max(r.hips,v.distanceTo(was));was=st==='lift'&&r.lifted>1?v:null}
   r.state=tr.ride.metrics.state;r.up=tilt();go(30)
   for(let i=0;i<500&&tr.ride.metrics.state!=='walk';i++){if(i===0)tr.ride.toggle();go(1)}go(30)}
  go(40);began={p:{...tr.cart.body.translation()},q:{...tr.cart.body.rotation()},at:s.p.clone()};once('left',1);home();once('right',-1)
  const van=tr.list.find(o=>o.id==='van'&&o.p.distanceTo(s.p)<60)||tr.list.find(o=>o.id==='van')
  s.p.copy(van.p).add(new V(1.3,0,0).applyQuaternion(van.q));s.p.y=van.p.y+.2;ph.place();go(60);out.van={id:tr.cart===van.live?.cart};once('van',1)
  tr.ride.toggle();for(let i=0;i<900&&tr.ride.metrics.state!=='ride';i++)go(1)
  go(60,1);heel(1.5);let t=null;go(3);const fell=s.fall>0;go(780,0,0,false,0,i=>{if(t===null&&!s.fall&&s.ground)t=i/60})
  out.capsize={fell,recovered:t,upright:h.bones.Head.getWorldPosition(new V()).y-s.p.y,state:tr.ride.metrics.state}
 },
 // Into the police car from the far side of it, a turn of the wheel, and out;
 // then in with the driver's door against a wall.
 car(){
  const {s,ph,go,out,V}=K,{seat,cars:[a]}=ph.police,{watch,grip}=follow()
  const press=t=>{if(t==='চালান')return document.querySelector('[data-k=board]').click();const b=[...document.querySelectorAll('.station-actions button')].find(b=>!b.hidden&&b.textContent.startsWith(t));if(!b)throw Error('no button '+t);b.click()}
  const doors=()=>Math.max(...a.doors.map(d=>Math.abs(d.door.rotation.y))),until=(state,most)=>{let n=0;while(seat.state!==state&&n++<most)go(1,0,0,false,0,watch);return n}
  const beside=k=>{s.p.copy(a.car.body.translation()).add(new V(1.6*k,0,-.7));ph.place();go(40)}
  beside(1);watch.reset();press('চালান');const walked=until('in',900)
  const opened=[];for(let i=0;i<230&&seat.state==='in';i++){go(1,0,0,false,0,watch);opened.push(doors())}
  go(30,0,0,false,0,watch);out.carIn={walked,state:seat.state,most:Math.max(...opened),shut:doors(),...watch.most,grip:grip(),sits:watch.inside(a.g,'Hips')}
  go(45,1,0,false,1);const speed=a.car.speed;go(20,0,1,false,1);out.carDrive={speed,rim:a.rim.rotation.y,grip:grip(),sits:watch.inside(a.g,'Hips')};go(120)
  watch.reset();press('নামুন');out.carOut={took:until('out',400),...watch.most,shut:doors(),riding:s.riding,ground:s.ground,stand:watch.inside(a.g,'Hips')};go(30)
  // No room at the wheel: in by the other door and across the seats.
  const was=ph.footing,at=a.car.body
  ph.footing=(p,b)=>b===at&&a.g.worldToLocal(p.clone()).x<0?null:was(p,b)
  beside(1);watch.reset();press('চালান');until('in-seat',1400);go(20,0,0,false,0,watch);out.carAcross={state:seat.state,...watch.most,sits:watch.inside(a.g,'Hips'),grip:grip()}
  press('নামুন');until('out',700);out.carBack={state:seat.state,...watch.most,stand:watch.inside(a.g,'Hips')}
 },
 // The boat at the landing: from the boards and back, then out of the water.
 boat(){
  const {s,ph,go,out,V}=K,{boats}=ph,b=boats.fleet[0],{watch,grip}=follow()
  const put=(u,y,z)=>{s.p.copy(b.point(u,0,z));s.p.y=y;ph.place()},until=(mode,most)=>{let n=0;while(boats.mode!==mode&&n++<most)go(1,0,0,false,0,watch);return n}
  let tilt=0;const lean=()=>{const u=new V(0,1,0).applyQuaternion(b.body.rotation());tilt=Math.max(tilt,Math.acos(Math.min(1,u.y))*57.3)}
  put(-2,1,-.5);go(3);put(-2,1,-.5);go(40)
  watch.reset();boats.toggle();until('pilot',900);go(20,0,0,false,0,watch);out.boatIn={mode:boats.mode,...watch.most,sits:watch.inside(b.group,'Hips'),grip:grip()}
  watch.reset();boats.toggle();until('free',900);go(30,0,0,false,0,watch);out.boatOut={mode:boats.mode,...watch.most,swim:!!s.swim,ground:s.ground,y:s.p.y}
  put(2.2,-1.03,-1.9);s.swim=true;go(80);tilt=0
  watch.reset();boats.toggle();let n=0;while(boats.mode!=='pilot'&&n++<900){go(1,0,0,false,0,watch);lean()}out.waterIn={mode:boats.mode,...watch.most,tilt,sits:watch.inside(b.group,'Hips'),grip:grip()}
  const x=b.body.translation().z;go(300,1);out.row={moved:Math.abs(b.body.translation().z-x),grip:grip()}
  // Dropped into it he sits down where he stands.
  boats.toggle();until('free',1500);go(30);s.swim=false;s.p.copy(b.point(.1,.6,-1.94));ph.place();go(44);watch.reset();boats.toggle();until('pilot',900);go(20,0,0,false,0,watch);out.inside={mode:boats.mode,...watch.most,sits:watch.inside(b.group,'Hips'),grip:grip()}
  const was=ph.footing;ph.footing=()=>null;go(60);watch.reset();boats.toggle();until('free',1500);go(50,0,0,false,0,watch);ph.footing=was;out.waterOut={mode:boats.mode,...watch.most,swim:!!s.swim}
 }
}
Object.assign(groups,{
 // The drawn skin in the acts that fold him most: how far neighbouring points are
 // pulled apart, and how many are pulled to more than twice their distance.
 skin(){
  const {s,c,h,go,reset,out}=K,skin=drawnSkin()
  const look=(name,n,...a)=>{const r={stretch:0,torn:0};go(n,...a,i=>{if(i%8)return;const k=skin();r.stretch=Math.max(r.stretch,k.stretch);r.torn=Math.max(r.torn,k.torn)});out['skin '+name]=r}
  const over=()=>{for(let i=0;i<900&&(s.fall||s.rest||s.using||s.strike);i++){if(s.rest&&i===0)c.act('ground');go(1)}}
  reset();look('run',120,0,1,true,0)
  reset();c.act('kick');look('kick',60,0,0,false,0);over()
  reset();c.act('ground');look('sit',360,0,0,false,0);over()
  reset();c.act('phone');look('phone',160,0,0,false,0);if(s.using)c.act(s.using);go(120)
  for(const [name,side] of [['trip',.2],['crash',2.6],['slip',-1.5]]){
   reset();go(40,0,1,true);const a=h.model.rotation.y+side;s.fall=1.62;s.tumble={kind:name,x:Math.sin(a)*3,z:Math.cos(a)*3,force:3};look(name,300,0,0,false,0);over()
  }
 },
 // A wall right in front of him, behind him and on either side: what he does there
 // happens in front of the wall and not in it.
 room(){
  const {R,s,c,ph,V,h,go,reset,out}=K,skin=drawnSkin()
  for(const [side,turn] of [['ahead',0],['left',Math.PI/2],['behind',Math.PI],['right',-Math.PI/2]]){
   for(const [name,n,act] of [['stand',50],['crouch',70,'crouch'],['punch',50,'punch'],['kick',60,'kick'],['sit',330,'ground']]){
    if(s.short)c.act('crouch');if(s.rest)c.act('ground');for(let i=0;i<300&&(s.rest||s.strike);i++)go(1)
    reset();const a=h.model.rotation.y+turn,normal=new V(-Math.sin(a),0,-Math.cos(a)),p=s.p.clone().addScaledVector(normal,-.275)
    const wall=ph.world.createCollider(R.ColliderDesc.cuboid(4,1.5,.15).setTranslation(p.x-normal.x*.15,s.p.y+1.4,p.z-normal.z*.15).setRotation({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)}))
    go(20);if(act)c.act(act);let deep=0,part=''
    go(n,0,0,false,0,i=>{if(i%6)return;const k=skin({n:normal,p});if(k.deep>deep){deep=k.deep;part=k.part}})
    const r=out['room '+side]??={};r[name]=Math.round(deep*1e3);r.part=(r.part||'')+(deep>.05?' '+name+':'+part:'')
    ph.world.removeCollider(wall,true)
   }
  }
 },
 // Sitting down on the road, sitting and getting up again: nothing of him goes into it.
 floor(){
  const {s,c,ph,go,reset,out}=K,skin=drawnSkin();reset();const y=ph.floor(s.p).y
  const look=(name,n)=>{let low=9;go(n,0,0,false,0,i=>{if(i%6===0)low=Math.min(low,skin().low-y)});out['floor '+name]={low}}
  c.act('ground');look('down',150);look('sit',150);c.act('ground');look('up',170)
 },
 // Down where there is no room to stand for a long time: nothing breaks, and he
 // walks on afterwards.
 whole(){
  // His own limbs stay out of his own body: climbing, turning sharply, in a narrow place, falling
  // (there an arm he lies on may be hidden in him).
  const {s,c,ph,h,V,R,go,reset,out}=K,skin=drawnSkin(),P=n=>h.bones[n].getWorldPosition(new V());let m,n=0
  const own=()=>{const H=P('Hips'),L=P('Spine2').sub(H),up=P('Spine').sub(P('LeftUpLeg').lerp(P('RightUpLeg'),.5)).normalize()
   const off=p=>{const u=p.clone().sub(H);return u.addScaledVector(L,-Math.max(0,Math.min(1,u.dot(L)/L.lengthSq()))).length()}
   for(const S of ['Left','Right']){m.thigh=Math.max(m.thigh,P(S+'Leg').sub(P(S+'UpLeg')).normalize().dot(up));const e=P(S+'ForeArm'),w=P(S+'Hand');for(const k of [0,.5,1])m.arm=Math.min(m.arm,off(e.clone().lerp(w,k)))}
   if(n++%8===0)m.torn=Math.max(m.torn,skin().torn)}
  const run=(name,f)=>{reset();m={thigh:-1,arm:9,torn:0};f();out['whole '+name]=m},box=(x,z,a,b,high)=>{const col=ph.world.createCollider(R.ColliderDesc.cuboid(a/2,high/2,b/2).setTranslation(x,s.p.y-.028+high/2,z));return()=>ph.world.removeCollider(col,true)}
  for(const [high,deep] of [[.6,1.4],[.9,.04],[1.19,.04],[1.7,.3],[1.4,1.4]])run('climb '+high+'x'+deep,()=>{const undo=box(-59.6+deep/2,100,deep,2,high);go(2);c.act('jump');go(300,0,0,false,0,own);undo()})
  run('turns',()=>{for(let i=0;i<9;i++){s.yaw+=2.2;go(34,1,0,true,0,own)}})
  run('narrow',()=>{const undo=[box(-59.58,100,.1,3,2),box(-60,100.42,3,.1,2),box(-60,99.55,3,.1,2)];go(2);for(let i=0;i<5;i++){s.yaw+=1.3;go(30,1,0,false,0,own);c.act(i%2?'kick':'punch');go(50,0,0,false,0,own)}undo.forEach(f=>f())})
  for(const [i,[x,z]] of [[3,0],[-3,0],[0,3]].entries())run('fall '+i,()=>{s.fall=1.6;s.tumble={kind:'trip',x,z,force:3};go(560,0,0,false,0,own)})
 },
 pinned(){
  const {s,ph,V,R,go,reset,out}=K,skin=drawnSkin();reset();const p=s.p.clone()
  const lid=ph.world.createCollider(R.ColliderDesc.cuboid(6,.1,6).setTranslation(p.x,p.y+1.25,p.z));lid.setEnabled(false);go(2)
  s.fall=1.62;s.tumble={kind:'trip',x:0,z:3,force:3};go(60);lid.setEnabled(true);let torn=0;go(780,0,0,false,0,i=>{if(i%10===0&&s.fall)torn=Math.max(torn,skin().torn)})
  ph.world.removeCollider(lid,true);for(let i=0;i<500&&s.fall;i++)go(1);const from=s.p.clone();go(90,1);out.pinned={up:!s.fall,far:s.p.distanceTo(from),torn}
 },
 // Knocked down in small rooms, among beds, benches and shelves: he comes up whole
 // and where he fell.
 indoors(){
  const {s,ph,V,R,h,go,out}=K,skin=drawnSkin(),kinds=['trip','crash','slip'];let n=0
  for(const [name,x,z] of [['home',-143.647,-170.962],['house',-157.421,465.663],['grocery',-24,89],['shop',-30.7,139.244]])for(const side of [.4,2.5,4.6]){
   s.p.set(x,2.2,z);ph.place()
   const ray=ph.world.castRay(new R.Ray({x,y:2.9,z},{x:0,y:-1,z:0}),5,true,R.QueryFilterFlags.EXCLUDE_SENSORS|R.QueryFilterFlags.ONLY_FIXED)
   s.p.copy(ph.footing(new V(x,2.95-ray.timeOfImpact,z))||s.p);ph.place();go(40)
   const r=out['indoors '+name]??={torn:0,step:0,up:true};s.fall=1.62;s.tumble={kind:kinds[n++%3],x:Math.sin(side)*4,z:Math.cos(side)*4,force:4}
   const last=new V();go(2);h.bones.Hips.getWorldPosition(last)
   go(330,0,0,false,0,i=>{const p=h.bones.Hips.getWorldPosition(new V());r.step=Math.max(r.step,p.distanceTo(last));last.copy(p);if(i%8===0)r.torn=Math.max(r.torn,skin().torn)})
   for(let i=0;i<400&&ph.fallen();i++)go(1);r.up&&=!ph.fallen()
  }
 }
})
// The figure that is seen, whichever rig moves it: how far its parts go within
// one step, and where they are.
function follow(){
 const {s,ph,h,V}=K,{man}=test.game;let skin;man.root.traverse(o=>{if(o.name==='RGE Blue')skin=o})
 const own={};skin.traverse(o=>{if(o.isBone)own[o.name.replace(/^mixamorig[:_]?/,'')]=o})
 const bones=()=>h.group.visible?h.bones:own,at=n=>bones()[n].getWorldPosition(new V())
 const parts={hips:['Hips'],head:['Head'],feet:['LeftFoot','RightFoot'],hands:['LeftHand','RightHand']}
 let last=null;const watch=()=>{const now={};for(const [k,l] of Object.entries(parts))now[k]=l.map(at);if(last)for(const k in now)now[k].forEach((p,i)=>{watch.most[k]=Math.max(watch.most[k]||0,p.distanceTo(last[k][i]))});last=now}
 watch.reset=()=>{last=null;watch.most={}};watch.inside=(g,n)=>{g.updateMatrixWorld(true);return g.worldToLocal(at(n)).toArray()}
 return {watch,grip:()=>Math.max(...['L','R'].map(k=>s.grips?.[k]?own[(k==='L'?'Left':'Right')+'HandMiddle1'].getWorldPosition(new V()).distanceTo(s.grips[k].point):9))}
}
async function measure(name){
 const page=await browser.newPage({viewport:{width:480,height:270}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic',{timeout:180000})
 await page.waitForFunction(()=>window.test?.game,null,{timeout:90000})
 await page.evaluate(()=>{
  const g=test.game,{s,c,ph,man}=g,h=man.rge,V=s.p.constructor,R=ph.R
  g.people.residents.length=0;if(g.ph.fares)g.ph.fares.off=true
  const go=(n,y=0,x=0,run=false,analog=0,each)=>{Object.assign(c.input,{y,x,run,analog:!!analog});for(let i=0;i<n;i++){g.update(1/60,true);each?.(i)}}
  // An open stretch of the bazaar road, facing east.
  const reset=()=>{Object.assign(s,{limp:0,injury:0,energy:100,fatigue:0,hunger:0,stamina:100,winded:false,damp:0,health:100,yaw:0,unsteady:0,skid:0})
   s.p.set(-60,2.3,100);s.angle=h.model.rotation.y=Math.PI/2;ph.place();go(50)}
  const box=(x,height,deep)=>{const col=ph.world.createCollider(R.ColliderDesc.cuboid(deep/2,height/2,3).setTranslation(x,s.p.y+height/2,100));return()=>ph.world.removeCollider(col,true)}
  window.K={R,s,c,ph,h,V,go,reset,box,out:{}}
 })
 await page.evaluate('window.follow='+follow+';window.drawnSkin='+drawnSkin)
 const out=await page.evaluate('('+groups[name].toString().replace(/^\w+/,'function')+')();K.out')
 assert.deepEqual(errors,[]);await page.close()
 return out
}
try{
 const names=only?[only]:Object.keys(groups)
 const r=Object.assign({},...await Promise.all(names.map(measure)))
 for(const [k,v] of Object.entries(r))console.log(k.padEnd(9),JSON.stringify(v,(q,n)=>typeof n==='number'?+n.toFixed(3):n))
 if(r.walk){
  const speeds=['stroll','walk','run','sprint'].map(k=>r[k].speed)
  speeds.reduce((a,b)=>{assert.ok(b>a,'gaits in order');return b})
  assert.ok(Math.abs(r.stick.speed-r.walk.speed)<.05,'the stick alone never runs')
  assert.ok(Math.abs(r.limp.speed-r.walk.speed)<.02&&Math.abs(r.limp.stopDistance-r.walk.stopDistance)<.02,'hurt, he walks as always')
  for(const k of ['walk','stroll','stick','run','sprint','limp'])assert.ok(r[k].slide95<.25,k+' foot slide')
  assert.ok(Math.abs(r.walk.trunk)<6&&r.run.trunk<13&&r.sprint.trunk<18,'upright trunk')
  assert.ok(r.crouch.head>.2&&r.crouch.head<.6&&r.crouch.soles<.16&&r.crouch.speed<.9&&r.crouch.stands,'crouch')
  assert.ok(r.stand.hop<.03&&r.stand.float<.06&&r.stand.hang<.05,'feet on the ground: '+JSON.stringify(r.stand))
  assert.ok(r.walk.stopDistance<r.run.stopDistance&&r.run.stopDistance<r.sprint.stopDistance,'momentum')
  assert.ok(r.sprint.stopDistance>1&&r.sprint.stopDistance<4,'sprint stop')
  assert.ok(r.reverse.turnRate<9&&r.reverse.slowest<1.5&&r.reverse.facing<-.9,'reversal')
 }
 if(r.lead){assert.ok(r.lead.pushing);assert.equal(r.lead.hidden,0,'walker in view while leading');assert.ok(r.lead.near>1)}
 for(const [k,v] of Object.entries(r)){
  if(k.startsWith('floor '))assert.ok(v.low>-.09,k+' goes into the ground: '+v.low)
  if(k.startsWith('indoors '))assert.ok(v.torn<75&&v.step<.22&&v.up,k+' in a small room: '+JSON.stringify(v))
  if(k.startsWith('skin '))assert.ok(v.stretch<.065&&v.torn<45,k+' comes apart: '+JSON.stringify(v))
  if(k.startsWith('room '))for(const n of ['stand','crouch','punch','kick','sit'])assert.ok(v[n]<100,k+' '+n+' '+v[n]+' mm into the wall:'+v.part)
 }
 if(r['grip cycle']){
  const both=['rod','cycle','oars','wheel','eat'],all=['tea','water','phone','eat','bag','cucumber','plug','stick','pencil','rod','lead','cycle','oars','handle','pull','wheel']
  for(const k of all){
   const l=Object.entries(r['grip '+k]||{});assert.ok(l.length>=(both.includes(k)?2:1),k+' is held')
   for(const [side,{off,gaps,deep}] of l){
    if(!['tea','water','phone','eat'].includes(k))assert.ok(off<10,k+' '+side+' hand is on it: '+off.toFixed(0)+' mm') // The others go with the hand.
    // The flesh at the root of the thumb gives way round something thick.
    assert.ok(deep>-7,k+' '+side+' fingers stay outside it: '+deep.toFixed(1)+' mm')
    assert.ok(gaps.filter(g=>g<5).length>=3,k+' '+side+' fingers touch it: '+gaps)
   }
  }
 }
 if(r.kerb){
  assert.ok(r.lens>.02,'camera stays above ground');assert.ok(r.deep.deepest>-.12,'body stays above ground')
  assert.ok(r.kerbDown.stands<.17&&r.wallDown.stands<.17,'both feet down after getting up: '+[r.kerbDown.stands,r.wallDown.stands]);assert.equal(r.kerb.kind,null);assert.equal(r.wall.kind,null);assert.equal(r.clear.kind,null)
  assert.equal(r.wetWalk.fall,0);assert.equal(r.wetTurn.kind,null)
  for(const k of ['kerbDown','wallDown'])assert.ok(r[k].recovered<8&&r[k].recovered>1&&r[k].upright>1.3,k+' recovery')
 }
 if(r.thrown){
  assert.equal(r.mounted.mode,'ride');assert.ok(r.riding.speed>2.2&&r.riding.speed<3,'cycle keeps its earlier pace')
  assert.equal(r.thrown.kind,'thrown');assert.ok(r.thrown.ragdoll);assert.equal(r.thrown.bad,0);assert.equal(r.thrown.mode,'walk')
  assert.ok(r.thrown.recovered&&r.thrown.far<8&&r.thrown.upright>1.3&&r.thrown.ground,'thrown rider recovers')
 }
 // Nothing on him may be in another place from one moment to the next.
 const steady=(m,k)=>assert.ok(m.hips<.1&&m.head<.13&&m.feet<.2&&m.hands<.24,k+' moves without a jump: '+JSON.stringify(m))
 if(r.carIn){
  for(const k of ['carIn','carOut','carAcross','carBack'])steady(r[k],k)
  assert.ok(r.carIn.walked>150&&r.carIn.state==='in-seat'&&r.carIn.most>.85&&r.carIn.shut<.02,'walks round, opens the door and shuts it')
  for(const k of ['carIn','carDrive','carAcross'])assert.ok(r[k].grip<.07&&Math.abs(r[k].sits[0]+.4)<.04,k+' sits at the wheel with both hands on it')
  assert.ok(r.carDrive.speed>1&&Math.abs(r.carDrive.rim)>.5,'drives and steers')
  assert.ok(!r.carOut.riding&&r.carOut.ground&&r.carOut.shut<.02&&r.carOut.stand[0]<-1.2,'out at the driver\'s side')
  assert.ok(r.carAcross.state==='in-seat'&&r.carBack.state==='out'&&r.carBack.stand[0]>1.2,'by the other door if there is a wall')
 }
 if(r.hung)assert.ok(r.hung.mode==='ride'&&r.hung.air&&r.hung.took<500&&r.hung.state==='walk'&&r.hung.ground,'gets off a vehicle hung up on a block')
 for(const [k,v] of Object.entries(r))if(k.startsWith('upset '))assert.ok(v.lay<.6&&v.lifted>100&&v.state==='ride'&&v.up>.95&&v.torn<20&&v.hips<.06,k+' set up and ridden: '+JSON.stringify(v))
 for(const [k,v] of Object.entries(r))if(k.startsWith('shallows '))assert.ok(v.stands&&v.out<900&&v.in<900&&v.torn<20&&v.jump<.09,k+' over the gunwale and back: '+JSON.stringify(v))
 for(const [k,v] of Object.entries(r))if(k.startsWith('whole '))assert.ok(v.thigh<.86&&(v.arm>.09||k.startsWith('whole fall'))&&v.torn<45,k+': a limb goes through his own body: '+JSON.stringify(v))
 if(r.pinned)assert.ok(r.pinned.up&&r.pinned.far>.7,'gets up after lying where there is no room: '+JSON.stringify(r.pinned))
 if(r.capsize)assert.ok(r.capsize.fell&&r.capsize.recovered&&r.capsize.upright>1.3&&r.capsize.state==='walk','goes over with it and gets up: '+JSON.stringify(r.capsize))
 if(r.boatIn){
  for(const k of ['boatIn','boatOut','waterIn','waterOut','inside'])steady(r[k],k)
  for(const k of ['boatIn','waterIn','inside'])assert.ok(r[k].mode==='pilot'&&Math.abs(r[k].sits[0])<.06&&Math.abs(r[k].sits[2]+1.96)<.08&&r[k].grip<.07,k+' sits on the thwart, oars in hand')
  assert.ok(r.boatOut.mode==='free'&&!r.boatOut.swim&&r.boatOut.ground&&r.boatOut.y>.4,'back on the landing')
  assert.ok(r.waterIn.tilt>3&&r.waterIn.tilt<16,'the boat gives under his weight');assert.ok(r.row.moved>1.5&&r.row.grip<.07,'rows')
  assert.ok(r.waterOut.mode==='free'&&r.waterOut.swim,'into the water')
 }
 if(r.vault){
  const kinds={step:'step',hop:'hop',over:'climb',scale:'climb',mount:'mount',climb:'climb',haul:'climb',hurdle:'hurdle',vault:'climb'},all=Object.keys(kinds)
  for(const k of ['step','hop','over','scale','hurdle','vault'])assert.ok(r[k].past>.15&&Math.abs(r[k].rise)<.06,k+' gets across')
  for(const [k,v] of [['mount',.6],['climb',1.1],['haul',1.8]])assert.ok(Math.abs(r[k].rise-v)<.06,k+' stands on top')
  for(const k of all)assert.equal(r[k].kind,kinds[k])
  for(const k of all){const j=r[k];assert.ok(j.knee[0]>25&&j.knee[1]<=180&&j.elbow[0]>25&&j.wide<62&&j.wrist<72&&j.snap<22,k+' joints')}
  assert.ok(!r.tooHigh.kind&&r.tooHigh.past<0,'a high wall stays a wall')
  for(const k of all)assert.ok(r[k].free&&r[k].sunk<.09&&r[k].fastest<7,k+' stays outside and steady')
  for(const k of ['over','scale','climb','haul','vault'])assert.ok(r[k].palm<.07,k+' uses the hands')
  assert.ok(r.bench.seat==='sit'&&r.bench.hip>.5&&r.bench.hip<.72&&r.bench.soles<.05&&r.bench.after>.8&&!r.bench.rest,'bench')
 }
 if(r.jump){
  assert.ok(r.jump.air>.3&&r.jump.landingHip<r.stand-.02,'landing')
  assert.equal(r.drop.kind,'drop');assert.ok(r.drop.ground&&r.drop.upright>1.3)
  assert.ok(r.sit.hip<.35&&r.up.hip>.8&&!r.up.rest,'sit and stand')
  for(const k of ['ramp','steps'])assert.ok(r[k].rise>.6&&r[k].low>-.03&&r[k].median<.04,k+' foot contact')
  assert.ok(r.wave.hand>1.2&&r.winded.bent>.8)
 }
}finally{await browser.close()}

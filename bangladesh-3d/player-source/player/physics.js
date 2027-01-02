import {createPhysics} from './rge/physics.js'
import {createCharacter} from './rge/character.js'
import {createMomentum} from './body/momentum.js'
import {rise} from '../nature.js'
import {profile as cfg} from './profile'
import {homes,swing} from '../structures.js'
import {roads,LIMIT} from '../land.js'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import vegetation from '../grove.js'
const V=T.Vector3, up=new V(0,1,0),down=new V(0,-1,0)
export async function physics(scene,p){
 const runtime=await createPhysics({x:0,y:-cfg.gravity,z:0})
 const {world}=runtime,dt=cfg.dt
 world.timestep=dt
 const index=new Map(),moving=[],tiles=[],active=new Map()
 const key=(x,z)=>Math.floor(x/12)*10000+Math.floor(z/12)
 const still=new T.Quaternion(),trunk=new V(.38,2.7,.38)
 function add(pos,size,q=still,type='concrete'){
  let k=key(pos.x,pos.z)
  if(!index.has(k))index.set(k,[])
  index.get(k).push({pos,size,q,type})
 }
 const m=new T.Matrix4()
 // What only the camera minds: roofs and awnings. A world of its own, so that
 // nothing else ever touches them. Boxes, or triangles.
 const sky=new R.World({x:0,y:0,z:0}),roofs=new Map(),overhead=new Map(),none=new V();let under=[]
 function shade(o){const k=key(o.pos.x,o.pos.z);if(!roofs.has(k))roofs.set(k,[]);roofs.get(k).push(o)}
 function shades(keys){
  for(const k of keys)if(!overhead.has(k)&&roofs.has(k))overhead.set(k,roofs.get(k).map(({pos:v,size:s,q,cover,round})=>{
   const c=sky.createCollider((round==='ball'?R.ColliderDesc.ball(Math.min(s.x,s.y,s.z)/2):round?R.ColliderDesc.cylinder(s.y/2,Math.max(s.x,s.z)/2):cover===true?R.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2):R.ColliderDesc.trimesh(cover,Uint32Array.from({length:cover.length/3},(_,i)=>i))).setTranslation(v.x,v.y,v.z).setRotation(q))
   let r=0;if(cover===true)r=Math.hypot(s.x,s.y,s.z)/2;else for(let i=0;i<cover.length;i+=3)r=Math.max(r,Math.hypot(cover[i],cover[i+1],cover[i+2]))
   return {c,at:v,r}
  }))
  for(const [k,list] of overhead)if(!keys.has(k)){list.forEach(o=>sky.removeCollider(o.c,false));overhead.delete(k)}
  under=[...overhead.values()].flat()
 }
 for(const o of scene.userData.extensionSolids||[])if(o.cover)shade(o);else add(o.pos,o.size,o.q,o.type)
 scene.updateMatrixWorld(true)
 for(let o of scene.children){
  if(o.isInstancedMesh && o.geometry.userData.bund){
   // Split long earthen ridges across the streamer's twelve-metre cells.
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    const q=new T.Quaternion(),scale=new V()
    m.decompose(new V(),q,scale)
    for(const z of [-.375,-.125,.125,.375])
      add(new V(0,.05,z).applyMatrix4(m),new V(.59,.16,scale.z/4),q,'soil')
   }
  }
  if(o.name==='ground' ||o.name==='road'){
   const g=o.geometry;g.computeBoundingBox()
   tiles.push({g,surface:o.userData.siteID,b:g.boundingBox.clone(),type:o.name==='ground'?'grass':'road'})
  }
  // A wall made in one piece, with its openings: the parts of it that are solid.
  if(o.isInstancedMesh&&o.geometry.userData.solids)for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);const q=new T.Quaternion();m.decompose(new V(),q,new V())
   for(const [x,y,z,w,h,d] of o.geometry.userData.solids)add(new V(x,y,z).applyMatrix4(m),new V(w,h,d),q,'concrete')
  }
  if(o.isInstancedMesh&&['BoxGeometry','CylinderGeometry'].includes(o.geometry.type)){
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    let v=new V(),q=new T.Quaternion(),s=new V();m.decompose(v,q,s)
    if(o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.height!==1)continue
    if(v.y<-.5||s.y<.032||Math.max(s.x,s.y,s.z)<.28||Math.min(s.x,s.z)<.014)continue
    add(v,s,q,o.geometry.type==='BoxGeometry'&&s.y>.25?'concrete':'wood')
   }
  }
 }
 for(const h of homes)moving.push(...h.floors)
 for(let t of vegetation)add(new V(t.x,3.35+rise(t.x,t.z),t.z),trunk,undefined,'wood')
 const roadType=new Map()
 const roadMaterials=new Map(roads.map(r=>[r.id,'road']))
 const material=new Map()
 const solid=(d,type)=>{let c=world.createCollider(d.setCollisionGroups(0x0008ffff));material.set(c.handle,type);return c}
 const record=new Map()
 const remove=c=>{record.delete(c.handle);roadType.delete(c.handle);material.delete(c.handle);world.removeCollider(c,true)}
 // The end of the land stops wheels and boats; whoever is on foot is held back without a bump.
 const EDGE=LIMIT-2.4,end=(x,z,X,Z)=>solid(R.ColliderDesc.cuboid(x,40,z).setTranslation(X,0,Z),'concrete').setCollisionGroups(0x0008fffb)
 for(const k of [-1,1]){end(1,LIMIT+2,k*(LIMIT-1),0);end(LIMIT+2,1,0,k*(LIMIT-1))}
 const body_=o=>{const {pos:v,size:s,q,type}=o,c=solid(R.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2).setTranslation(v.x,v.y,v.z).setRotation(q),type);record.set(c.handle,o);return c}
 // What stands within this box, as it was put there; and one of them gone for
 // good, with what is left of it in its place.
 function near(at,half,q){const list=[];world.intersectionsWithShape(at,q,new R.Cuboid(half.x,half.y,half.z),c=>{const o=record.get(c.handle);if(o)list.push(o);return true});return list}
 function shatter(o,rest=[]){
  const k=key(o.pos.x,o.pos.z),list=index.get(k),i=list?.indexOf(o)??-1;if(i<0)return false
  list.splice(i,1);const cs=active.get(k),j=cs?.findIndex(c=>record.get(c.handle)===o)??-1;if(j>=0){remove(cs[j]);cs.splice(j,1)}
  for(const r of rest){const n=key(r.pos.x,r.pos.z);if(!index.has(n))index.set(n,[]);index.get(n).push(r);if(active.has(n))active.get(n).push(body_(r))}
  return true
 }
 let prior=''
 let known=null
 // Others who are on their way to him from afar need ground under them too.
 let since=0,others=[],afield=()=>[]
 const reached=b=>others.some(o=>b.distanceToPoint(o)<9)
 function region(force=false){
  const id=key(p.x,p.z)
  if(!force&&prior===id){
   if((since+=1)<20)return
   since=0;const had=others.length;others=afield();if(had||others.length)lay();return
  }
  prior=id
  const fresh=[];scene.userData.nearSolids?.(p.x,p.z,o=>{if(o.cover)return shade(o);const {pos,size,q,type}=o;add(pos,size,q,type);fresh.push({pos,size,q})});known?.ways?.add(fresh)
  const keys=new Set()
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   let k=id+i*10000+j;keys.add(k)
   if(!active.has(k))active.set(k,(index.get(k)||[]).map(body_))
  }
  shades(keys)
  for(let [k,cs] of active)if(!keys.has(k)){cs.forEach(remove);active.delete(k)}
  others=afield();lay()
 }
 function lay(){
  for(let t of tiles){
   let near=t.b.distanceToPoint(p)<32||reached(t.b)
   if(near&&!t.c)t.c=solid(R.ColliderDesc.trimesh(t.g.attributes.position.array,new Uint32Array(t.g.index.array)),t.type)
   if(near&&t.c&&t.surface)roadType.set(t.c.handle,t.surface)
   if(!near&&t.c){remove(t.c);t.c=null}
  }
 }
 // Land that is there, but not solid as long as he is far from it.
 const unlaid=(x,z)=>tiles.some(t=>!t.c&&x>=t.b.min.x&&x<=t.b.max.x&&z>=t.b.min.z&&z<=t.b.max.z)
 // Two leaves to a door. One that swings lets him be, and is solid again
 // where it comes to rest as soon as he is out of its way.
 const LEAF=new V(.25,1.03,0),turned=new T.Quaternion(),spot=new V()
 function doors(){
  for(let d of moving){
   if(d.door.distanceToSquared(p)>625){
    if(d.c){d.c.forEach(remove);d.c=null}
    if(d.angle!==d.goal)swing(d,d.goal)
    continue
   }
   const turning=Math.abs(d.angle-d.goal)>.004
   if(turning)swing(d,T.MathUtils.damp(d.angle,d.goal,4.2,dt))
   else if(d.angle!==d.goal)swing(d,d.goal)
   d.c??=d.leaves.map(()=>solid(R.ColliderDesc.cuboid(.24,1.03,.022),'wood'))
   d.leaves.forEach((leaf,i)=>{
    const c=d.c[i];turned.setFromRotationMatrix(leaf.matrix)
    spot.set(LEAF.x*leaf.side,LEAF.y,0).applyMatrix4(leaf.matrix)
    c.setTranslation(spot);c.setRotation(turned)
    const x=(p.x-spot.x),z=(p.z-spot.z),y=p.y-d.y
    const away=!turning&&(x*x+z*z>.36||Math.abs(y)>2)
    if(turning)c.setEnabled(false);else if(away)c.setEnabled(true)
   })
  }
 }
 const actor=createCharacter(runtime,null,{feet:p,radius:cfg.capsuleRadius,mass:cfg.mass,momentum:createMomentum()})
 const {body}=actor
 let capsule=actor.collider
 // Preserve the original movement profile for swimming, vaults and pushing.
 let onFoot=false
 const control=world.createCharacterController(cfg.skinWidth)
 control.enableAutostep(cfg.stepHeight,cfg.stepMinWidth,false);control.enableSnapToGround(cfg.footSnapDistance)
 control.setMaxSlopeClimbAngle(cfg.slopeLimitDeg*Math.PI/180);control.setMinSlopeSlideAngle((cfg.slopeLimitDeg+2)*Math.PI/180)
 control.setCharacterMass(cfg.mass)
 let mounted=null,riderHull=null,bearer=null;const crates=[]
 // Neither the upper-body springs nor a falling body block the camera.
 // Nor the shape of someone who has fallen, left where they last stood.
 // Nor the students of the school, who come and go in dozens (group 16).
 const excludePuppet=c=>{const g=c.collisionGroups()>>>16;return g!==2&&g!==0&&g!==16}
 function footing(pos,vehicle,over=0){
  const ray=new R.Ray(new V(pos.x,pos.y+.42,pos.z),down)
  const hit=world.castRayAndGetNormal(ray,.75,true,undefined,undefined,capsule,vehicle,excludePuppet)
  if(!hit||hit.normal.y<.87||hit.collider.parent())return null
  const y=pos.y+.42-hit.timeOfImpact+.028
  const dest=new V(pos.x,y+(cfg.height+over)/2,pos.z)
  const block=world.intersectionWithShape(dest,body.rotation(),new R.Capsule((cfg.height-over)/2-.25,.25),undefined,undefined,capsule,vehicle,excludePuppet)
  return block||simulation.taken?.(pos.x,y,pos.z,vehicle)?null:new V(pos.x,y,pos.z)
 }
 // Beside a vehicle. The edge of the road is a hand high: he can stand with a
 // foot against it, it is no wall.
 const foothold=(pos,vehicle)=>simulation.footing(pos,vehicle)||simulation.footing(pos,vehicle,.16)
 // The way on foot over a few metres, round furniture: corners to walk to, the
 // last of them `to`. Null if there is none.
 function route(from,to,far=4.6){
  const cell=.13,n=Math.ceil(far/cell),w=2*n+1,seen=new Int32Array(w*w).fill(-2),y=from.y+cfg.height/2+.13,shape=new R.Capsule(cfg.height/2-.40,.25),turn=body.rotation()
  const open=(x,z)=>!world.intersectionWithShape(new V(x,y,z),turn,shape,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule,body,excludePuppet)
  const clear=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z),k=Math.ceil(l/.1);for(let i=1;i<k;i++)if(!open(a.x+(b.x-a.x)*i/k,a.z+(b.z-a.z)*i/k))return false;return true}
  if(clear(from,to))return [to.clone()]
  const at=i=>new V(from.x+(i%w-n)*cell,from.y,from.z+((i/w|0)-n)*cell),list=[n*w+n];seen[list[0]]=-1
  let end=-1
  for(let h=0;h<list.length&&end<0;h++){
   const i=list[h],p=at(i);if(Math.hypot(p.x-to.x,p.z-to.z)<.24){end=i;break}
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x=i%w+dx,z=(i/w|0)+dz,j=z*w+x;if(x<0||z<0||x>=w||z>=w||seen[j]!==-2)continue
    const q=at(j);if(!open(q.x,q.z)&&Math.hypot(q.x-from.x,q.z-from.z)>.3){seen[j]=-3;continue}
    seen[j]=i;list.push(j)
   }
  }
  if(end<0)return null
  const path=[to.clone()];for(let i=seen[end];i>=0;i=seen[i])path.unshift(at(i))
  const out=[];let here=from;for(let i=0;i<path.length;){let k=path.length-1;while(k>i&&!clear(here,path[k]))k--;out.push(here=path[k]);i=k+1}
  return out
 }
 // Height of the bare ground here, whatever stands on it.
 function terrain(x,z,from){
  const h=world.castRay(new R.Ray(new V(x,from+25,z),down),40,true,undefined,undefined,undefined,undefined,c=>material.get(c.handle)==='grass')
  return h?from+25-h.timeOfImpact:-Infinity
 }
 // Feet in the ground or in a floor: something lies across the middle of the
 // body, where on foot nothing ever can.
 const fixed=c=>excludePuppet(c)&&!c.parent()
 function sunk(at){
  if(world.castRay(new R.Ray(new V(at.x,at.y+.95,at.z),down),.8,true,undefined,undefined,capsule,body,fixed))return true
  return terrain(at.x,at.z,at.y)>at.y+.2
 }
 // The nearest place to stand, looking a little up and down and round about.
 function safe(at){
  for(let r=0;r<=8;r+=.4)for(let i=0,n=r?Math.ceil(r*7):1;i<n;i++){
   const x=at.x+Math.cos(i/n*6.2832)*r,z=at.z+Math.sin(i/n*6.2832)*r,ground=terrain(x,z,at.y),low=Math.max(at.y,ground)
   for(let k=0;k<1.6;k+=.35){const q=footing(new V(x,low+k,z));if(q&&q.y>ground-.05&&q.y>-.4&&!sunk(q))return q}
  }
  return null
 }
 // Room for a standing person at pos, on much the same level.
 function standing(pos){
  const y=pos.y+cfg.height/2+.12
  return !world.intersectionWithShape(new V(pos.x,y,pos.z),body.rotation(),new R.Capsule(cfg.height/2-.30,.24),R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule,body,excludePuppet)
 }
 // `takes`: it carries him along; one he is only lifting does not.
 function onBoard(vehicle,z=-.11,takes=true){
  bearer=takes?vehicle:null
  onFoot=false;mounted=vehicle;world.removeCollider(capsule,true);capsule=undefined
  // Nobody sits on one that is being set up: a rider's body over the saddle of a
  // cycle upside down stood in the ground and held it there.
  riderHull=world.createCollider(R.ColliderDesc.capsule(.18,.22).setTranslation(0,1.38,z).setMass(0).setSensor(!takes),vehicle)
 }
 function offBoard(){
  world.removeCollider(riderHull,true);mounted=riderHull=bearer=null
  body.setTranslation(new V(p.x,p.y+h/2,p.z),true);capsule=world.createCollider(R.ColliderDesc.capsule(h/2-radius,radius).setCollisionGroups(0x0004fffd),body)
 }
 function advanceRide(){region();doors();simulation.beforeStep?.(dt);runtime.fixedUpdate(dt)}
 // `through` is one body the ray ignores, such as the cycle being led.
 function cast(origin,dir,length,through,past){
  const open=past?c=>{if(!excludePuppet(c))return false;const b=c.parent();return !b||b.handle!==through?.handle&&!b.userData?.vehicle}:through?c=>excludePuppet(c)&&c.parent()?.handle!==through.handle:excludePuppet
  return world.castRay(new R.Ray(origin,dir),length,true,undefined,undefined,capsule,mounted||body,open)
 }
 // How far a ball gets from here: for the camera, which has a size of its own.
 // Whatever can be knocked about does not stop it.
 function sweep(origin,dir,length,size,through){
  const open=c=>{if(!excludePuppet(c)||c.isSensor())return false;const b=c.parent();return !b||b.handle!==through?.handle&&!b.userData?.vehicle&&!b.isDynamic()}
  const hit=world.castShape(origin,still,dir,ball(size),0,length,false,undefined,undefined,capsule,mounted||body,open)
  return aloft(origin,dir,hit?Math.min(length,hit.time_of_impact):length,size)
 }
 // What the rain falls on there, looked at from far above: a roof, an awning, a wall,
 // the ground. And whether somebody who stands there has anything over his head.
 const plumb=new R.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0})
 function shed(x,y,z,dir,far){
  plumb.origin.x=x;plumb.origin.y=y;plumb.origin.z=z;plumb.dir.y=dir
  let d=world.castRay(plumb,far,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC|R.QueryFilterFlags.EXCLUDE_KINEMATIC|R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,capsule)?.timeOfImpact??-1
  for(const {c,at,r} of under){if((at.x-x)**2+(at.z-z)**2>r*r)continue;const t=c.castRay(plumb,far,true);if(t>=0&&(d<0||t<d))d=t}
  return d
 }
 const roof=(x,y,z)=>{const d=shed(x,y+11,z,-1,15);return d<0?null:y+11-d},dry=(x,y,z)=>shed(x,y+1.72,z,1,7)>0
 // The same with roofs and awnings alone.
 function aloft(origin,dir,far,size){
  for(const {c,at,r} of under){
   if(Math.hypot(at.x-origin.x,at.z-origin.z)>r+far+size)continue
   const over=c.castShape(none,ball(size),origin,still,dir,0,far,false);if(over)far=Math.min(far,over.time_of_impact)
  }
  return far
 }
 const balls=new Map(),ball=r=>{if(!balls.has(r))balls.set(r,new R.Ball(r));return balls.get(r)}
 // Is there anything here that the ball would stick in?
 function inside(at,size,through){
  return under.some(o=>Math.hypot(o.at.x-at.x,o.at.z-at.z)<o.r+size&&o.c.intersectsShape(ball(size),at,still))||!!world.intersectionWithShape(at,still,ball(size),R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule,mounted||body,c=>{const b=c.parent();return excludePuppet(c)&&!c.isSensor()&&(!b||b.handle!==through?.handle&&!b.userData?.vehicle)})
 }
 function floor(at,lift=.36,range=.9){
  const h=cast(at.clone().addScaledVector(up,lift),down,range)
  return h?{y:at.y+lift-h.timeOfImpact,type:material.get(h.collider.handle)}:null
 }
 let h=cfg.height, radius=cfg.capsuleRadius
 function place(){
  onFoot=false
  body.setTranslation(new V(p.x,p.y+h/2,p.z),true)
  region(true);doors();runtime.fixedUpdate(dt)
 }
 place()
 function step(delta,short,running=false,intent=null){
  region();doors()
  let height=short?1.16:cfg.height
  // Maintain the same sole height. Reject growth under ceilings or beside a wall.
  const target=running&&!short?cfg.runRadius:cfg.capsuleRadius
  let next=radius+T.MathUtils.clamp(target-radius,-cfg.radiusRate*dt,cfg.radiusRate*dt)
  if(height>h||next>radius){
   const shape=new R.Capsule(height/2-next,next)
   const center=new V(p.x,p.y+height/2,p.z)
   if(world.intersectionWithShape(center,body.rotation(),shape,undefined,undefined,capsule,body,excludePuppet)){
    height=Math.min(height,h);next=Math.min(next,radius)
   }
  }
  if(height!==h||radius!==next){
   h=height;radius=next
   capsule.setHalfHeight(h/2-radius);capsule.setRadius(radius)
   body.setTranslation(new V(p.x,p.y+h/2,p.z),true)
   // The capsule grew where it was, half of it in the ground, and he was thrown
   // up. It has to be moved along before anything is measured with it.
   world.propagateModifiedBodyPositionsToColliders()
  }
  // The drawn figure hangs from the middle of a full-height capsule.
  actor.raise=(cfg.height-h)/2
  let result
  // A box gives way to a man who walks against it. Whatever stands on wheels with
  // its brake on does not: he comes to a stop at it.
  const loose=!!known?.heaving||crates.some(b=>{const q=b.translation();return Math.hypot(q.x-p.x,q.z-p.z)<1.1&&Math.abs(q.y-p.y)<1.4})
  actor.controller.setApplyImpulsesToDynamicBodies(loose);control.setApplyImpulsesToDynamicBodies(loose)
  // A cycle that came down on him is no wall: held fast in it he could not go a
  // step, whichever way he turned. He gets out from under it.
  const on=known?.toppled;let free;simulation.beneath=false
  if(on?.isValid()&&Math.hypot(on.translation().x-p.x,on.translation().z-p.z)<3){
   const mine=new R.Capsule(h/2-radius,radius-.015),at=new V(p.x,p.y+h/2,p.z);let held=false
   for(let i=0;i<on.numColliders()&&!held;i++)held=on.collider(i).intersectsShape(mine,at,still)
   simulation.beneath=held
   if(held)free=c=>c.parent()?.handle!==on.handle
  }
  actor.free=free
  if(intent){
   if(!onFoot){
    actor.reset(capsule,intent.ground)
    if(actor.keep)actor.momentum.set(actor.keep.x,actor.keep.z)
   }
   actor.keep=null
   Object.assign(actor.axes,intent)
   result=actor.fixedUpdate(dt,intent.limit)
  }else{
   control.computeColliderMovement(capsule,delta,undefined,0x0004fffd,free)
   result={d:control.computedMovement(),ground:control.computedGrounded()}
  }
  onFoot=!!intent
  const {d}=result
  p.add(d);p.x=T.MathUtils.clamp(p.x,-EDGE,EDGE);p.z=T.MathUtils.clamp(p.z,-EDGE,EDGE)
  body.setNextKinematicTranslation(new V(p.x,p.y+h/2,p.z))
  simulation.beforeStep?.(dt)
  runtime.fixedUpdate(dt)
  return {...result,short:h<cfg.height}
 }
 const simulation={R,roof,dry,unlaid,set afield(f){afield=f},near,shatter,actor,boxes:()=>[...index.values()].flat(),runtime,footing,foothold,route,standing,sunk,safe,onBoard,offBoard,get carrier(){return bearer},advanceRide,surface:c=>roadMaterials.get(roadType.get(c.handle))||material.get(c.handle),world,get capsule(){return capsule},cast,floor,step,moving,place,sweep,aloft,inside,crate(pos){
  const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...pos).setLinearDamping(1).lockRotations())
  world.createCollider(R.ColliderDesc.cuboid(.23,.21,.23).setMass(9).setFriction(.37),b);crates.push(b)
  return b
 }}
 known=simulation
 return simulation
}

// Getting up off the ground with recorded motion, chosen from the way the
// body actually came to rest.
import R from '@dimforge/rapier3d-compat'
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {pos,rot,setRot,reach} from './reach.js'
const up=new V(0,1,0),MOST=.5
// Limbs crossing from the fallen pose to the recorded one can swing below the
// ground. Tilt each segment just enough to rest on it.
const limbs=['Left','Right'].flatMap(s=>[[s+'Arm',s+'ForeArm',s+'Hand',.04,.025],[s+'UpLeg',s+'Leg',s+'Foot',.05,.035]])
function tilt(bone,end,level,ahead){
  const a=pos(bone),d=pos(end).sub(a),l=d.length()
  if(a.y+d.y>=level||l<1e-4)return false
  d.divideScalar(l)
  const y=M.clamp((level-a.y)/l,-1,1),flat=d.clone().setY(0).addScaledVector(ahead,.02).normalize()
  const to=flat.multiplyScalar(Math.sqrt(1-y*y)).setY(y),turn=new Q().setFromUnitVectors(d,to),a0=2*Math.acos(Math.min(1,Math.abs(turn.w)))
  // By no more than a joint gives: a limb is not thrown over by the ground.
  if(a0>MOST)turn.slerp(new Q(),1-MOST/a0)
  setRot(bone,turn.multiply(rot(bone)))
  bone.updateMatrixWorld(true)
  return true
}
function restOnGround(rig,ground,ahead){
  for(const [upper,mid,tip,m,e] of limbs){
    const [a,b,c]=[upper,mid,tip].map(n=>rig.bones[n]);if(!a||!b||!c)continue
    const floor=ground(pos(c)),held=rot(c)
    if(floor===null)continue
    const moved=tilt(a,b,floor+m,ahead),also=tilt(b,c,floor+e,ahead)
    // The ankle and the wrist take half of it.
    if(moved||also){setRot(c,held.slerp(rot(c),.5));c.updateMatrixWorld(true)}
  }
}
// A hand that would go into a wall is put against it instead.
function offWalls(rig,world){
  for(const s of ['Left','Right']){
    const [a,b,c]=['Arm','ForeArm','Hand'].map(n=>rig.bones[s+n]);if(!a||!b||!c)continue
    const from=pos(a),to=pos(c).sub(from),l=to.length();if(l<.05)continue
    to.divideScalar(l)
    const hit=world.castRayAndGetNormal(new R.Ray(from,to),l+.09,true,R.QueryFilterFlags.ONLY_FIXED)
    if(!hit||Math.abs(hit.normal.y)>.5||hit.timeOfImpact<.02)continue
    const held=rot(c)
    reach(a,b,c,from.clone().addScaledVector(to,Math.max(.12,hit.timeOfImpact-.09)),pos(b).sub(from).add(new V(0,-.05,0)))
    setRot(c,held);c.updateMatrixWorld(true)
  }
}
const heading=v=>Math.atan2(v.x,v.z)
export function chooseRise(rig,random=Math.random){
  const chest=rig.live('Hips',new V(0,0,1)).y,left=rig.live('Hips',new V(1,0,0)).y
  let name=chest>.45?'RiseBack':chest<-.45?'RiseFront':'RiseSide'
  let mirror=random()<.5
  if(name==='RiseSide')mirror=rig.axis(name,0,new V(1,0,0)).y*left<0
  const lying=rig.live('Spine1',up.clone())
  const clip=rig.axis(name,0,up.clone(),'Spine1');if(mirror)clip.x*=-1
  return {name,mirror,yaw:heading(lying)-heading(clip),chest,left}
}
// root: the object whose position moves the character; its origin sits
// `height` over the ground. clear(at) tells whether a standing body fits.
export function createRise({rig,root,setYaw,height,world,clear,base=null,home=null,rate=1.15,random}){
  const pick=chooseRise(rig,random),pose=[]
  const hips=rig.bones.Hips.getWorldPosition(new V())
  rig.sample(pick.name,0,pose,pick.mirror)
  const turn=new Q().setFromAxisAngle(up,pick.yaw)
  const natural=hips.clone().sub(pose.hips.clone().setY(0).applyQuaternion(turn))
  const ground=(x,z)=>{
    const hit=world.castRay(new R.Ray({x,y:hips.y+.7,z},{x:0,y:-1,z:0}),2.6,true,R.QueryFilterFlags.ONLY_FIXED)
    return hit?hips.y+.7-hit.timeOfImpact:null
  }
  // Somewhere to stand with nothing solid between it and the hips. The level
  // the fall began on comes first, before any ledge or bench beside it.
  let spot=null
  search:for(const level of base===null?[false]:[true,false])for(const d of [0,.3,.6,.95,1.4,1.9])for(let i=0;i<(d?8:1);i++){
    const a=i*Math.PI/4,x=natural.x+d*Math.sin(a),z=natural.z+d*Math.cos(a),y=ground(x,z)
    if(y===null||Math.abs(y-hips.y)>.75||base!==null&&(level?Math.abs(y-base)>.2:y>base+.25))continue
    const way=new V(x-hips.x,0,z-hips.z),l=way.length()
    if(l>.05&&world.castRay(new R.Ray({x:hips.x,y:hips.y+.28,z:hips.z},way.divideScalar(l)),l,true,R.QueryFilterFlags.ONLY_FIXED))continue
    if(clear(new V(x,y,z))){spot=new V(x,y,z);break search}
  }
  // Boxed in: go back to where the body stood before the fall.
  if(!spot&&home&&clear(home.clone()))spot=home.clone()
  if(!spot)return null
  // From the fallen pose to the recorded one each joint keeps to the way round
  // it set out on, even where the other way has become the shorter.
  const start=rig.joints.map(b=>b.quaternion.clone()),back=start.map(q=>q.clone().invert()),way=start.map(()=>null),part=new Q()
  function cross(b,i,blend){
    part.copy(back[i]).multiply(pose[i])
    if(way[i]?way[i].dot(part)<0:part.w<0)part.set(-part.x,-part.y,-part.z,-part.w)
    way[i]=(way[i]??new Q()).copy(part)
    const half=Math.acos(M.clamp(part.w,-1,1)),sin=Math.sin(half)
    if(Math.abs(sin)<1e-5||blend>=1)return b.quaternion.copy(pose[i])
    const k=Math.sin(half*blend)/sin
    b.quaternion.copy(start[i]).multiply(part.set(part.x*k,part.y*k,part.z*k,Math.cos(half*blend)))
  }
  // What a limb lies on: not the top of the bench or the wall it lies beside.
  const under=p=>{
    const hit=world.castRay(new R.Ray({x:p.x,y:p.y+.24,z:p.z},{x:0,y:-1,z:0}),1.6,true,R.QueryFilterFlags.ONLY_FIXED|R.QueryFilterFlags.EXCLUDE_SENSORS)
    return hit&&hit.timeOfImpact>.001?p.y+.24-hit.timeOfImpact:null
  }
  const low=ground(hips.x,hips.z)??spot.y
  const span=rig.clips[pick.name].duration
  const ahead=new V(Math.sin(pick.yaw),0,Math.cos(pick.yaw))
  let t=0,time=0
  setYaw(pick.yaw)
  return {pick,spot,get progress(){return t/span},settle:()=>restOnGround(rig,under,ahead),update(dt){
    time+=dt
    const blend=M.smootherstep(time,0,.6)
    t=Math.min(span,t+dt*rate*M.lerp(.25,1,blend))
    rig.sample(pick.name,t,pose,pick.mirror)
    rig.joints.forEach((b,i)=>cross(b,i,blend))
    const u=t/span,warp=M.smoothstep(u,.15,.8)
    const goal=pose.hips.clone().setY(0).applyQuaternion(turn).add(natural)
    goal.x+=(spot.x-natural.x)*warp;goal.z+=(spot.z-natural.z)*warp
    goal.y=M.lerp(low,spot.y,warp)+pose.hips.y
    goal.lerpVectors(hips,goal,blend)
    root.updateMatrixWorld(true)
    const now=rig.bones.Hips.getWorldPosition(new V())
    root.position.add(goal.sub(now))
    // End exactly where the standing controller takes over.
    const end=M.smootherstep(span-t,0,.5)
    // The body comes up the last bit over feet that stay where they stand: the
    // legs straighten, he is not lifted off the ground.
    const stand=end<1?['Left','Right'].map(n=>['UpLeg','Leg','Foot'].map(j=>rig.bones[n+j])).map(l=>[l,pos(l[2]),rot(l[2])]):[]
    root.position.lerpVectors(spot.clone().setY(spot.y+height),root.position.clone(),end)
    root.updateMatrixWorld(true)
    for(const [[a,b,c],at,turned] of stand){
      reach(a,b,c,at,pos(b).sub(pos(a)));setRot(c,turned);c.updateMatrixWorld(true)
    }
    restOnGround(rig,under,ahead)
    offWalls(rig,world)
    return t>=span
  }}
}

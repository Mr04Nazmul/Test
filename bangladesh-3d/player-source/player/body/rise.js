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
// A thigh does not go up along the belly. Squatting that low the pelvis tilts
// back under him, and the small of the back is round; legs and chest stay.
const FULL=2.25,ROUND=.75
function tuckPelvis(rig){
  const {Hips:h,Spine:s}=rig.bones,x=rig.live('Hips',new V(1,0,0)).normalize(),y=rig.live('Hips',new V(0,1,0)).normalize(),z=rig.live('Hips',new V(0,0,1)).normalize()
  let most=0
  const legs=['Left','Right'].map(n=>['UpLeg','Leg','Foot'].map(j=>rig.bones[n+j])).map(l=>{
    // How far up it is drawn, whichever way it points: out to the side it has room.
    const d=pos(l[1]).sub(pos(l[0])).normalize()
    most=Math.max(most,(Math.acos(M.clamp(-d.dot(y),-1,1))-FULL)*M.smoothstep(d.dot(z),0,.3))
    return [l,pos(l[1]),pos(l[2]),rot(l[2])]
  })
  if(most<=0)return
  const back=ROUND*(1-Math.exp(-most/ROUND)),held=rot(s)
  setRot(h,new Q().setFromAxisAngle(x,-back).multiply(rot(h)));h.updateMatrixWorld(true)
  setRot(s,held);s.updateMatrixWorld(true)
  for(const [[a,b,c],K,F,q] of legs){reach(a,b,c,F,K.sub(pos(a)));a.updateMatrixWorld(true);setRot(c,q);c.updateMatrixWorld(true)}
}
const heading=v=>Math.atan2(v.x,v.z)
export function chooseRise(rig,random=Math.random){
  const chest=rig.live('Hips',new V(0,0,1)).y,left=rig.live('Hips',new V(1,0,0)).y
  // More on his side than on his back or his belly he gets up from that side.
  let name=Math.abs(left)>Math.abs(chest)*.9?'RiseSide':chest>0?'RiseBack':'RiseFront'
  let mirror=random()<.5
  if(name==='RiseSide')mirror=rig.axis(name,0,new V(1,0,0)).y*left<0
  const lying=rig.live('Spine1',up.clone())
  const clip=rig.axis(name,0,up.clone(),'Spine1');if(mirror)clip.x*=-1
  return {name,mirror,yaw:heading(lying)-heading(clip),chest,left}
}
// root: the object whose position moves the character; its origin sits
// `height` over the ground. clear(at) tells whether a standing body fits.
export function createRise(o){
  const {rig,root}=o,was=root.rotation.y,first=build(o,chooseRise(rig,o.random))
  // From back and belly he can turn over either shoulder: not the one that would
  // take a leg through the ground.
  if(!first||first.pick.name==='RiseSide'||first.deep<.1)return first
  root.rotation.y=was;root.updateMatrixWorld(true)
  const second=build(o,chooseRise(rig,()=>first.pick.mirror?1:0))
  if(second&&second.deep<first.deep-.08)return second
  root.rotation.y=was;root.updateMatrixWorld(true)
  return build(o,first.pick)
}
function build({rig,root,setYaw,height,world,clear,solid=null,base=null,home=null,rate=1.15},pick){
  const pose=[]
  const hips=rig.bones.Hips.getWorldPosition(new V())
  rig.sample(pick.name,0,pose,pick.mirror)
  const turn=new Q().setFromAxisAngle(up,pick.yaw)
  const natural=hips.clone().sub(pose.hips.clone().setY(0).applyQuaternion(turn))
  const ground=(x,z)=>{
    const hit=world.castRay(new R.Ray({x,y:hips.y+.7,z},{x:0,y:-1,z:0}),2.6,true,R.QueryFilterFlags.ONLY_FIXED)
    return hit?hips.y+.7-hit.timeOfImpact:null
  }
  // A van or a cycle stands in the way as a wall does, low or high.
  const barred=(y,way,l)=>world.castRay(new R.Ray({x:hips.x,y,z:hips.z},way),l,true,R.QueryFilterFlags.ONLY_FIXED)||
    solid&&[y,y+.22].some(y=>world.castRay(new R.Ray({x:hips.x,y,z:hips.z},way),l,true,R.QueryFilterFlags.EXCLUDE_FIXED|R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,solid))
  // Somewhere to stand with nothing solid between it and the hips. The level
  // the fall began on comes first, before any ledge or bench beside it.
  let spot=null
  search:for(const level of base===null?[false]:[true,false])for(const d of [0,.3,.6,.95,1.4,1.9])for(let i=0;i<(d?8:1);i++){
    const a=i*Math.PI/4,x=natural.x+d*Math.sin(a),z=natural.z+d*Math.cos(a),y=ground(x,z)
    if(y===null||Math.abs(y-hips.y)>.75||base!==null&&(level?Math.abs(y-base)>.2:y>base+.25))continue
    const way=new V(x-hips.x,0,z-hips.z),l=way.length()
    if(l>.05&&barred(hips.y+.28,way.divideScalar(l),l))continue
    if(clear(new V(x,y,z))){spot=new V(x,y,z);break search}
  }
  // Boxed in: go back to where the body stood before the fall.
  if(!spot&&home&&clear(home.clone()))spot=home.clone()
  if(!spot)return null
  // From the fallen pose to the recorded one each joint keeps to the way round
  // it set out on, even where the other way has become the shorter.
  const start=rig.joints.map(b=>b.quaternion.clone()),back=start.map(q=>q.clone().invert()),way=start.map(()=>null),other=start.map(()=>false),part=new Q()
  function cross(b,i,blend){
    part.copy(back[i]).multiply(pose[i])
    if(way[i]?way[i].dot(part)<0:part.w<0!==other[i])part.set(-part.x,-part.y,-part.z,-part.w)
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
  // How far the bare ground there lies above what the recording took for level.
  const bare=c=>c.shape.type===R.ShapeType.TriMesh||c.shape.type===R.ShapeType.HeightField
  const above=(p,level)=>{
    const hit=world.castRay(new R.Ray({x:p.x,y:level+.9,z:p.z},{x:0,y:-1,z:0}),1.4,true,R.QueryFilterFlags.ONLY_FIXED|R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,bare)
    return hit?M.clamp(level+.9-hit.timeOfImpact-level,0,.5):0
  }
  // A leg he draws in from beyond a kerb or a step goes over it, not through it.
  const raised=[0,0],went=[null,null]
  function overSteps(dt,level){
    ['Left','Right'].forEach((s,i)=>{
      const [a,b,c]=['UpLeg','Leg','Foot'].map(n=>rig.bones[s+n]);if(!a||!b||!c)return
      const p=pos(c),v=went[i]?p.clone().sub(went[i]).setY(0):new V();went[i]=p.clone();if(v.length()>.0015)v.setLength(.15);else v.set(0,0,0);let top=-1e9
      for(const [x,z] of [[0,0],[v.x*.5,v.z*.5],[v.x,v.z]]){
        const hit=world.castRay(new R.Ray({x:p.x+x,y:p.y+.52,z:p.z+z},{x:0,y:-1,z:0}),.52,true,R.QueryFilterFlags.ONLY_FIXED|R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,c=>!bare(c))
        // The floor itself is seen to elsewhere, and on to a bed he does not climb.
        const y=hit&&hit.timeOfImpact>.001?p.y+.52-hit.timeOfImpact:-1e9;if(y>level+.12&&y<level+.42)top=Math.max(top,y)
      }
      // No higher than the knee gives.
      const h=pos(a),long=h.distanceTo(pos(b))+pos(b).distanceTo(p),flat=Math.hypot(p.x-h.x,p.z-h.z),least=long*.5,room=flat>=least?.5:Math.max(0,h.y-Math.sqrt(least*least-flat*flat)-p.y)
      const need=M.clamp(top+.05-p.y,0,Math.min(.5,room));raised[i]+=M.clamp(need-raised[i],-1.6*dt,4.5*dt)
      if(raised[i]<.004)return
      const held=rot(c);reach(a,b,c,p.clone().setY(p.y+raised[i]),pos(b).sub(pos(a)));setRot(c,held);c.updateMatrixWorld(true)
    })
  }
  const span=rig.clips[pick.name].duration
  const ahead=new V(Math.sin(pick.yaw),0,Math.cos(pick.yaw))
  let t=0,time=0,lift=0
  setYaw(pick.yaw)
  // One step from lying to the recording: every joint, and the hips over their place.
  function step(dt){
    time+=dt
    const blend=M.smootherstep(time,0,.6)
    t=Math.min(span,t+dt*rate*M.lerp(.25,1,blend))
    rig.sample(pick.name,t,pose,pick.mirror)
    rig.joints.forEach((b,i)=>cross(b,i,blend))
    const u=t/span,warp=M.smoothstep(u,.15,.8)
    const goal=pose.hips.clone().setY(0).applyQuaternion(turn).add(natural)
    goal.x+=(spot.x-natural.x)*warp;goal.z+=(spot.z-natural.z)*warp
    const level=M.lerp(low,spot.y,warp)
    goal.y=level+pose.hips.y
    goal.lerpVectors(hips,goal,blend)
    root.updateMatrixWorld(true)
    const now=rig.bones.Hips.getWorldPosition(new V())
    root.position.add(goal.sub(now));root.updateMatrixWorld(true)
    return {u,level}
  }
  // How far a leg would go into the ground on its way from lying to the recording.
  // One that has half a turn to go can come round either way: he takes the one
  // over the ground, unless that is further than a hip likes.
  let deep=0
  function look(){
    const at=root.position.clone(),legs=['Left','Right'].map(s=>[rig.joints.indexOf(rig.bones[s+'UpLeg']),rig.bones[s+'Leg'],rig.bones[s+'Foot']])
    const depth=()=>{
      const down=[0,0],far=[0,0]
      for(let n=0;n<14;n++){step(.045);legs.forEach(([i,k,f],j)=>{down[j]=Math.max(down[j],low-pos(k).y,low-pos(f).y);far[j]=Math.max(far[j],2*Math.acos(M.clamp(way[i]?.w??1,-1,1)))})}
      rig.joints.forEach((b,i)=>b.quaternion.copy(start[i]));root.position.copy(at);root.updateMatrixWorld(true);way.fill(null);t=time=0
      return {down,far}
    }
    let best=depth()
    legs.forEach(([i],j)=>{
      if(i<0||best.down[j]<.1)return
      other[i]=true;const now=depth()
      if(now.down[j]<best.down[j]-.08&&now.far[j]<3.75)best=now;else other[i]=false
    })
    deep=Math.max(...best.down)
  }
  look()
  return {pick,spot,deep,get progress(){return t/span},settle:()=>restOnGround(rig,under,ahead),update(dt){
    const {u,level}=step(dt)
    // With his feet up a slope he comes up over them: the hips rise with the
    // ground they stand on, instead of the knees being pushed into his chest.
    const need=Math.max(...['LeftFoot','RightFoot'].map(n=>{const p=pos(rig.bones[n]);return above(p,level)*(1-M.smoothstep(p.y-level,.2,.45))}))*M.smoothstep(u,.12,.4)
    lift+=M.clamp(need-lift,-1.2*dt,1.2*dt);root.position.y+=lift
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
    restOnGround(rig,under,ahead);overSteps(dt,level)
    if(time>.3)tuckPelvis(rig)
    offWalls(rig,world)
    return t>=span
  }}
}

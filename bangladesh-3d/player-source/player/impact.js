import {createRise} from './body/rise.js'
import R from '@dimforge/rapier3d-compat'
import {Vector3 as V, Quaternion as Q} from 'three'
import profile from './impact.json'

// Each rigid body starts in world axes so both sides of a hinge share its axis.
const segments=[
  ['Hips','Spine','pelvis'],['Spine','Spine2','spine',0],
  ['Spine2','Neck','chest',1],['Head','HeadTop_End','head',2]
]
for(const side of ['Left','Right']){
  const i=segments.length
  segments.push([side+'Arm',side+'ForeArm','upperarm',2],
    [side+'ForeArm',side+'Hand','lowerarm',i,'elbow'],
    [side+'UpLeg',side+'Leg','thigh',0],
    [side+'Leg',side+'Foot','calf',i+2,'knee'],
    [side+'Foot',side+'ToeBase','foot',i+3],
    [side+'Hand',side+'HandMiddle1','hand',i+1])
}
const total=segments.reduce((n,[,,part])=>n+profile.boneMassesKg[part],0)
// Rotation ranges relative to the pose at contact. Keep the axial skeleton
// together and let the hips, knees and elbows absorb the fall independently.
const limits={
  spine:[-12,16],chest:[-12,18],head:[-25,26],
  upperarm:[-105,55],lowerarm:[-116,0],hand:[-32,30],
  thigh:[-85,24],calf:[0,118],foot:[-24,32]
}
const up=new V(0,1,0)
// How the first moments differ. Multipliers on the entry velocity by region,
// and the pitch rate: tripping stops the feet, slipping sends them ahead.
const kinds={
  hit:{upper:1,legs:.5,pitch:1.45},
  trip:{upper:1.12,legs:.32,pitch:3.1},
  slip:{upper:.62,legs:1.25,pitch:-3.0},
  crash:{upper:.55,legs:.8,pitch:-1.7},
  thrown:{upper:1.1,legs:.82,pitch:2.2},
  drop:{upper:1,legs:.9,pitch:1.2}
}
export function impact(a,world,direction,kind='hit'){
  if(a.fall)return
  const stood=new V().copy(a.body.translation()),base=stood.y-a.h/2
  stood.y=base
  const style=kinds[kind]||kinds.hit
  const model=a.model
  model.updateMatrixWorld(true)
  const bones=segments.map(([start,end])=>[start,end].map(n=>model.getObjectByName('mixamorig'+n)))
  if(bones.some(pair=>pair.some(b=>!b)))return
  const parts=[]
  const origin=model.position.clone()
  const axis=new V()
  // Resolve left/right from hip positions even on rigs with rotated bind axes.
  const hip=name=>bones[segments.findIndex(([bone])=>bone===name)][0].getWorldPosition(new V())
  axis.copy(hip('LeftUpLeg')).sub(hip('RightUpLeg')).normalize()
  const tumble=up.clone().cross(direction).setY(0).normalize()
  // Which way the body goes over, seen from its own front.
  const face=axis.clone().cross(up).normalize()
  const fore=(direction.dot(face)>=0?1:-1)*Math.sign(style.pitch)
  const muscles=[]
  for(const [i,[,,part,parent]] of segments.entries()){
    const [bone,tip]=bones[i]
    const start=bone.getWorldPosition(new V()),end=tip.getWorldPosition(new V())
    const center=start.clone().lerp(end,.5)
    const length=start.distanceTo(end)
    const radius=profile.colliderHalfExtents[part][0]
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...center.toArray())
      .setLinearDamping(.38).setAngularDamping(2.4).setAdditionalSolverIterations(5)
      .setCcdEnabled(true))
    const rot=new Q().setFromUnitVectors(up,end.sub(start).normalize())
    // Exclude the other limb proxies from self-contact.
    const torso=['pelvis','spine','chest'].includes(part)
    const shape=torso?R.ColliderDesc.capsule(radius*.48,radius*.66)
      .setRotation(new Q().setFromUnitVectors(up,axis)):
      R.ColliderDesc.capsule(Math.max(.001,length/2-radius),radius).setRotation(rot)
    world.createCollider(shape.setCollisionGroups(0x0002fffd).setFriction(.85)
      .setMass(a.cfg.mass*profile.boneMassesKg[part]/total),body)
    if(parent!==undefined){
      const base=parts[parent]
      const l=start.clone().sub(base.center),r=start.clone().sub(center)
      const data=R.JointData.revolute(l,r,axis)
      const joint=world.createImpulseJoint(data,base.body,body,true)
      const [lo,hi]=limits[part]
      joint.setLimits(lo*Math.PI/180,hi*Math.PI/180)
      muscles.push({joint,part,torso})
    }
    const low=['foot','calf'].includes(part)?1:part==='thigh'?.62:0
    const impulse=style.upper+(style.legs-style.upper)*low
    body.setLinvel(direction.clone().multiplyScalar(impulse),true)
    body.setAngvel(tumble.clone().multiplyScalar(style.pitch*(torso?1:.5)),true)
    parts.push({body,center,bone,part,rotation:bone.getWorldQuaternion(new Q()),rest:bone.quaternion.clone()})
  }
  a.body.setEnabled(false)
  a.wave=0;a.vx=a.vz=a.vy=0
  let time=0,blend=0,target,rise=null,quiet=0,retry=0
  // Protective reflex: hands towards the ground, knees giving way, chin away
  // from it. The muscles let go once the body has landed.
  function brace(){
    const alarm=Math.min(1,time/.10),hold=1-Math.min(1,Math.max(0,(time-.75)/.45))
    const k=alarm*hold
    const goal=fore>0?{upperarm:-1.32,lowerarm:-.42,head:-.30,chest:-.05,spine:-.04,thigh:-.42,calf:.86,foot:.1,hand:-.35}
      :{upperarm:.62,lowerarm:-.30,head:.42,chest:.24,spine:.18,thigh:-.72,calf:.70,foot:0,hand:-.4}
    for(const {joint,part,torso} of muscles)
      joint.configureMotorPosition(goal[part]*k,(torso?60:part==='head'?22:part==='upperarm'?34:18)*(.18+.82*k),torso?8:4.5)
  }
  brace()
  function dispose(){
    for(const part of parts)world.removeRigidBody(part.body)
    parts.length=0
  }
  function pose(){
    if(target)return
    for(const p of parts){
      const q=new Q().copy(p.body.rotation())
      if(p===parts[0])model.position.copy(origin).add(p.body.translation()).sub(p.center)
      p.bone.quaternion.copy(p.bone.parent.getWorldQuaternion(new Q())).invert().multiply(q).multiply(p.rotation)
    }
  }
  function getUp(){
    pose()
    model.updateMatrixWorld(true)
    const size=a.collider.shape
    rise=createRise({rig:a.rig,root:model,setYaw:a.setYaw,height:a.stand,world,base,home:time>5?stood:null,rate:a.vigor??1.4,
      clear:at=>{
        at.y+=a.h/2+a.cfg.skinWidth+.01
        return !world.intersectionWithShape(at,new Q(),size,undefined,undefined,a.collider,a.body,
          c=>!parts.some(p=>p.body.handle===c.parent()?.handle)&&c.collisionGroups()!==0x00020008)
      }})
    if(!rise)return
    target=rise.spot.clone();target.y+=a.h/2+a.cfg.skinWidth
    for(const p of parts)world.removeRigidBody(p.body)
    a.body.setTranslation(target,true);a.body.setEnabled(true)
    a.lastRise=rise.pick
  }
  function tick(dt){
    time+=dt
    if(a.rig){
      if(rise){
        if(rise.update(dt)){a.fall=null;a.pause=1;a.coolImpact=2;a.recovered?.()}
        return
      }
      if(time<1.3)brace()
      const v=parts[0].body.linvel(),w=parts[0].body.angvel()
      quiet=Math.hypot(v.x,v.y,v.z)<.32&&Math.hypot(w.x,w.y,w.z)<.9?quiet+dt:0
      // Stay down longer after a harder knock.
      if(time>1.1&&(quiet>.28+(a.daze||0)||time>3.2)&&time>retry){retry=time+.25;getUp()}
      if(rise||!a.player||time<7)return
    }
    if(time<1.65)return
    if(!target){
      pose()
      const hip=parts[0].body.translation()
      for(const pos of [hip,origin]){
        const hit=world.castRay(new R.Ray({x:pos.x,y:pos.y+1,z:pos.z},{x:0,y:-1,z:0}),2.8,true,
          undefined,undefined,undefined,undefined,c=>c.shapeType()===R.ShapeType.TriMesh)
        if(!hit)continue
        const at=new V(pos.x,pos.y+1-hit.timeOfImpact+a.h/2+a.cfg.skinWidth,pos.z)
        if(world.intersectionWithShape(at,new Q(),a.collider.shape,undefined,undefined,a.collider,a.body,c=>!parts.some(p=>p.body.handle===c.parent()?.handle)))continue
        target=at;break
      }
      if(!target&&a.player&&time>2.4)target=origin.clone()
      if(!target)return
      a.body.setTranslation(target,true);a.body.setEnabled(true)
      if(!a.player)target.y-=a.h/2+a.cfg.skinWidth
      origin.copy(model.position)
      for(const p of parts)p.start=p.bone.quaternion.clone()
      for(const p of parts)world.removeRigidBody(p.body)
      if(!a.player){
        a.mixer.stopAllAction();a.actions.Idle.reset().play();a.action='Idle'
        a.mixer.update(0)
        for(const p of parts)p.rest=p.bone.quaternion.clone()
      }
    }
    blend=Math.min(1,blend+dt/profile.recoverBlendSec)
    const f=blend*blend*(3-2*blend)
    model.position.lerpVectors(origin,target,f)
    // Fold the legs under the hips before extending to standing.
    const crouch=Math.sin(Math.PI*f)**2
    model.position.y-=.16*crouch
    for(const p of parts){
      p.bone.quaternion.slerpQuaternions(p.start,p.rest,f)
      const bend={thigh:-.53,calf:1.06,foot:-.53,spine:.16,lowerarm:-.42}[p.part]
      if(!bend)continue
      const localAxis=axis.clone().applyQuaternion(p.bone.parent.getWorldQuaternion(new Q()).invert())
      p.bone.quaternion.premultiply(new Q().setFromAxisAngle(localAxis,bend*crouch))
    }
    if(blend===1){a.fall=null;a.pause=1;a.coolImpact=2}
  }
  a.fall={kind,pose:()=>{if(!rise)pose()},tick,get rising(){return !!rise},dispose:()=>{if(!target)dispose()}}
}

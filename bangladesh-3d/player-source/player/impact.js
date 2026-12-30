import {createRise} from './body/rise.js'
import {segments,range,middle,middlePose,limbDirection,towards,vector,link} from './body/skeleton.js'
import R from '@dimforge/rapier3d-compat'
import {Vector3 as V, Quaternion as Q, MathUtils as M} from 'three'
import profile from './impact.json'

const total=segments.reduce((n,[,,part])=>n+profile.boneMassesKg[part],0)
const up=new V(0,1,0)
// How the first moments differ. Multipliers on the entry velocity by region,
// and the pitch rate: tripping stops the feet, slipping sends them ahead.
const kinds={
  hit:{upper:1,legs:.5,pitch:1.45},
  // Knocked out: the head goes first and the knees fold.
  ko:{upper:1.25,legs:.1,pitch:1.5},
  trip:{upper:1.12,legs:.32,pitch:3.1},
  slip:{upper:.50,legs:1.55,pitch:-3.0},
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
  const middles=middlePose(),facing=new Q().setFromAxisAngle(up,Math.atan2(face.x,face.z))
  const index=a.rig&&Object.fromEntries(a.rig.names.map((n,i)=>[n,i]))
  const loose=()=>1+.5*(Math.random()-.5)
  for(const [i,[name,,part,parent]] of segments.entries()){
    const [bone,tip]=bones[i],s=name.startsWith('Right')?-1:1
    const start=bone.getWorldPosition(new V()),end=tip.getWorldPosition(new V())
    const center=start.clone().lerp(end,.5)
    const length=start.distanceTo(end),along=end.clone().sub(start).normalize()
    const radius=profile.colliderHalfExtents[part][0]
    const seen=bone.getWorldQuaternion(new Q())
    // How far the segment has turned from the T-pose.
    const own=index?.[name]
    const delta=own===undefined?new Q().setFromUnitVectors(limbDirection(part,s).applyQuaternion(facing),along).multiply(facing)
      :seen.clone().multiply(a.rig.rest[own].clone().invert())
    const frame=delta.clone().multiply(middles[i].clone().invert())
    const base=parts[parent]
    let hinge=null,angle=null
    if(base){
      const relative=base.frame.clone().invert().multiply(frame)
      if(part==='calf'||part==='lowerarm'){
        // The bend already present shows the true axis of an elbow or a knee.
        const seenAxis=base.along.clone().cross(along)
        const usual=(part==='calf'?new V(1,0,0):new V(0,-s,0)).applyQuaternion(base.delta)
        hinge=seenAxis.length()>.3&&seenAxis.normalize().dot(usual)>.35?seenAxis:usual
        hinge.applyQuaternion(base.frame.clone().invert()).normalize()
        const w=hinge.x*relative.x+hinge.y*relative.y+hinge.z*relative.z
        const pure=new Q(hinge.x*w,hinge.y*w,hinge.z*w,relative.w).normalize()
        frame.copy(base.frame).multiply(pure)
        angle=[2*Math.atan2(w,relative.w)*180/Math.PI]
        if(angle[0]>180)angle[0]-=360;if(angle[0]<-180)angle[0]+=360
      }else angle=vector(relative)
    }
    const inverse=frame.clone().invert()
    const torso=['pelvis','spine','chest'].includes(part)
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...center.toArray()).setRotation(frame)
      .setLinearDamping(.12).setAngularDamping(torso?1.1:.7).setAdditionalSolverIterations(8)
      .setCcdEnabled(true))
    const shape=torso?R.ColliderDesc.capsule(radius*.48,radius*.66)
      .setRotation(new Q().setFromUnitVectors(up,axis.clone().applyQuaternion(inverse))):
      R.ColliderDesc.capsule(Math.max(.001,length/2-radius*(part==='thigh'||part==='upperarm'?.8:.55)),radius)
        .setRotation(new Q().setFromUnitVectors(up,along.clone().applyQuaternion(inverse)))
    // Arms and legs meet the rest of the body instead of passing through it.
    // The waist overlaps its neighbours in a deep bend, so it stays out.
    world.createCollider(shape.setCollisionGroups(part==='spine'?0x0002fffd:0x0002ffff).setSolverGroups(0x0010ffdf).setFriction(part==='foot'||part==='hand'?.95:.7)
      .setMass(a.cfg.mass*profile.boneMassesKg[part]/total),body)
    // Whoever knocked them down stands closer than the shapes allow. Ignore
    // standing people until each limb is clear of them, or it is flung away.
    if(kind==='ko')body.collider(0).setCollisionGroups(part==='spine'?0x0002fff9:0x0002fffb)
    if(base){
      const l=start.clone().sub(base.center).applyQuaternion(base.frame.clone().invert())
      const r=start.clone().sub(center).applyQuaternion(inverse)
      const reach=hinge?[range[part]]:range[part]
      const muscle=link(world,base.body,body,l,r,part,hinge)
      muscles.push(Object.assign(muscle,{from:base.body,to:body,torso,side:s,reach,start:angle,slack:reach.map(()=>40*(Math.random()-.5)),
        aim:d=>towards(part,s,middles[i],middles[parent],d)}))
    }
    const low=['foot','calf'].includes(part)?1:part==='thigh'?.62:0
    const impulse=style.upper+(style.legs-style.upper)*low
    body.setLinvel(direction.clone().multiplyScalar(impulse),true)
    body.setAngvel(tumble.clone().multiplyScalar(style.pitch*(torso?1:.5)),true)
    parts.push({name,body,center,bone,part,along,delta,frame,hinge:!!hinge,
      skin:frame.clone().invert().multiply(seen),rest:bone.quaternion.clone()})
  }
  // Bones between two simulated segments share the bend, so that the back and
  // the neck curve instead of folding at a single place.
  const by=n=>parts.find(p=>p.name===n)
  const between=[['Spine1','Spine','Spine2',.5],['Neck','Spine2','Head',.42]].flatMap(([name,p,q,k])=>{
    const bone=model.getObjectByName('mixamorig'+name)
    if(!bone)return []
    const from=by(p),to=by(q),w=bone.getWorldQuaternion(new Q())
    return [{bone,from,to,k,a:from.frame.clone().invert().multiply(w),b:to.frame.clone().invert().multiply(w)}]
  })
  parts[0].offset=bones[0][0].getWorldPosition(new V()).sub(parts[0].center)
  // A disabled capsule still pushes for a step or two, and it stands exactly
  // where the falling body is. Take it out of all contact as well.
  const own=a.collider?.collisionGroups()
  a.collider?.setCollisionGroups(0)
  a.body.setEnabled(false)
  a.wave=0;a.vx=a.vz=a.vy=0
  let time=0,blend=0,target,rise=null,quiet=0,retry=0
  // Protective reflex: hands towards the ground, knees giving way, chin away
  // from it. The muscles let go once the body has landed.
  const looseness=loose()
  let landed=null
  const facesUp=()=>new V(0,0,1).applyQuaternion(new Q().copy(parts[2].body.rotation())).y
  function brace(){
    // The trunk has reached the ground: stop fighting and let it settle.
    if(landed===null&&time>.12){
      const c=parts[2].body.translation(),h=parts[0].body.translation()
      const hit=world.castRay(new R.Ray({x:c.x,y:c.y,z:c.z},{x:0,y:-1,z:0}),2.5,true,R.QueryFilterFlags.ONLY_FIXED)
      if(hit&&hit.timeOfImpact<(fore>0?.36:.42)||time>1.5&&Math.abs(parts[2].body.linvel().y)<.4&&h.y<base+.6){
        landed=time
        // Flesh soaks up the blow: a body does not spring back off the ground.
        for(const {body,part} of parts){
          const soft=!/hand|foot|lowerarm|calf/.test(part)
          body.setLinearDamping(soft?1.5:.25);body.setAngularDamping(soft?5:.9)
        }
      }
    }
    if(landed!==null&&time<landed+.7)for(const {body,part} of parts)if(/pelvis|spine|chest|head/.test(part)){
      const v=body.linvel();if(v.y>.25)body.setLinvel({x:v.x,y:.25+(v.y-.25)*.5,z:v.z},true)
    }
    // No limb of a person whips faster than this, even when caught under them.
    for(const {body,part} of parts){
      const w=body.angvel(),n=Math.hypot(w.x,w.y,w.z),most=(/arm|hand|foot|calf/.test(part)?15:9)*(landed===null?1:M.lerp(1,.4,M.smoothstep(time,landed,landed+.5)))
      if(n>most)body.setAngvel({x:w.x*most/n,y:w.y*most/n,z:w.z*most/n},true)
    }
    const alarm=Math.min(1,time/.12),hold=landed===null?1:1-M.smoothstep(time,landed,landed+.16)
    const k=alarm*hold,settled=M.smoothstep(time,.12,.8)
    const guard=fore>0?{upperarm:[.34,-.30,.89],lowerarm:38,head:-26,spine:-1,chest:-1,thigh:26,calf:42,foot:8,hand:0}
      :{upperarm:[.62,-.66,-.42],lowerarm:34,head:30,spine:20,chest:20,thigh:74,calf:kind==='slip'?18:52,foot:0,hand:0}
    const fz=facesUp(),lie={upperarm:null,lowerarm:46,head:4,spine:4,chest:4,thigh:18,calf:24,foot:14,hand:0}
    // The upper arm of someone on their side drops across the chest.
    const leftUp=new V(1,0,0).applyQuaternion(new Q().copy(parts[2].body.rotation())).y
    for(const m of muscles){
      const {part,torso}=m,high=Math.max(0,m.side*leftUp)
      if(part==='upperarm')lie.upperarm=[.72-.95*high,-.62,-.14-.42*fz+.8*high]
      const want=(set,wander)=>part==='upperarm'?m.aim(set.upperarm).map((x,i)=>x+wander*m.slack[i])
        :m.hinge?[set[part]-middle[part]+wander*m.slack[0]]
        :part==='thigh'?[middle.thigh-set.thigh+wander*m.slack[0],0,m.side*4]:[set[part]-(middle[part]||0)+wander*.3*m.slack[0],wander*.4*(m.slack[1]||0),0]
      const g=want(guard,.25),l=want(lie,1)
      // From the posture at contact, through the reflex, to a relaxed body.
      const goal=g.map((x,i)=>{
        const y=M.lerp(m.start[i],M.lerp(l[i],x,hold),alarm)
        return M.clamp(y,-m.reach[i]*.94,m.reach[i]*.94)
      })
      const strong=torso?190:part==='head'?130:part==='upperarm'?88:part==='thigh'?(kind==='slip'?170:95):part==='calf'?(kind==='slip'?150:80):part==='lowerarm'?62:50
      const tone=torso?80:part==='head'?26:part==='calf'?(fz<-.3?260:60)*looseness:part==='thigh'?26*looseness:4*looseness
      // Turned to the end of every axis at once, a shoulder or hip is strained
      // and gravity cannot free it. The muscles ease it back.
      let strain=0
      if(!m.hinge&&/arm|thigh/.test(part)){
        const at=vector(new Q().copy(m.from.rotation()).invert().multiply(new Q().copy(m.to.rotation())))
        strain=M.smoothstep(Math.hypot(...at.map((x,i)=>x/m.reach[i])),1.15,1.5)
      }
      m.hold(goal,M.lerp(tone+110*strain,strong,Math.max(k,1-alarm)),torso?17:part==='head'?11:part==='calf'&&fz<-.3?24*(1-k)+11*k:M.lerp(/arm|hand/.test(part)?4:7.5,11,k))
      const room=1-settled
      m.limit(m.reach.map((r,i)=>-Math.max(r,room*(3-m.start[i]))),m.reach.map((r,i)=>Math.max(r,room*(3+m.start[i]))))
    }
  }
  brace()
  function dispose(){
    for(const part of parts)world.removeRigidBody(part.body)
    parts.length=0
  }
  function pose(){
    if(target)return
    model.position.copy(origin).add(parts[0].body.translation()).sub(parts[0].center)
    const seen=new Q(),other=new Q()
    const set=(bone,q)=>bone.quaternion.copy(bone.parent.getWorldQuaternion(new Q())).invert().multiply(q)
    // Keep the hips on their joint: the bone turns about its own origin.
    for(const p of parts){
      for(const m of between)if(m.to===p)set(m.bone,seen.copy(m.from.body.rotation()).multiply(m.a)
        .slerp(other.copy(m.to.body.rotation()).multiply(m.b),m.k))
      set(p.bone,seen.copy(p.body.rotation()).multiply(p.skin))
      if(p===parts[0]){
        model.updateMatrixWorld(true)
        const q=other.copy(p.body.rotation()).multiply(p.frame.clone().invert())
        const hip=p.offset.clone().applyQuaternion(q).add(p.body.translation())
        model.position.add(hip.sub(p.bone.getWorldPosition(new V())))
        model.updateMatrixWorld(true)
      }
    }
  }
  function getUp(){
    pose()
    model.updateMatrixWorld(true)
    const size=a.collider.shape
    rise=createRise({rig:a.rig,root:model,setYaw:a.setYaw,height:a.stand,world,base,home:time>5?stood:null,rate:a.vigor??1.4,solid:heavy,
      clear:at=>{
        at.y+=a.h/2+a.cfg.skinWidth+.01
        return !world.intersectionWithShape(at,new Q(),size,undefined,undefined,a.collider,a.body,
          c=>!parts.some(p=>p.body.handle===c.parent()?.handle)&&c.collisionGroups()!==0x00020008)
      }})
    if(!rise)return
    target=rise.spot.clone();target.y+=a.h/2+a.cfg.skinWidth
    for(const p of parts)world.removeRigidBody(p.body)
    a.body.setTranslation(target,true);a.body.setEnabled(true);a.collider?.setCollisionGroups(own)
    a.lastRise=rise.pick
  }
  // Come down on a van or across a cycle he does not get up through it: he
  // rolls off the nearer side first, or the other where that is against a wall.
  const heavy=o=>{const b=o.parent();return !!b&&b.isDynamic()&&b.mass()>15&&!parts.some(p=>p.body.handle===b.handle)}
  function offLoad(){
    for(const i of [0,2,1]){
      const c=parts[i].body.translation()
      const hit=world.castRay(new R.Ray({x:c.x,y:c.y+.05,z:c.z},{x:0,y:-1,z:0}),.55,true,R.QueryFilterFlags.EXCLUDE_FIXED|R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,heavy)
      if(!hit)continue
      const load=hit.collider.parent(),q=new Q().copy(load.rotation()),side=new V(1,0,0).applyQuaternion(q).setY(0).normalize()
      const h=parts[0].body.translation(),mid=load.translation()
      if((h.x-mid.x)*side.x+(h.z-mid.z)*side.z<0)side.negate()
      const wall=d=>world.castRay(new R.Ray({x:h.x,y:h.y+.1,z:h.z},d),1.5,true,R.QueryFilterFlags.ONLY_FIXED)
      if(rolling)side.copy(rolling);else{if(wall(side)&&!wall(side.clone().negate()))side.negate();rolling=side.clone()}
      const turn=up.clone().cross(side)
      for(const {body,part} of parts){
        const v=body.linvel(),soft=/pelvis|spine|chest|head|thigh/.test(part)
        body.setLinearDamping(.3);body.setLinvel({x:side.x*1.5,y:Math.max(v.y,soft?.55:.4),z:side.z*1.5},true)
        if(soft)body.setAngvel({x:turn.x*2.6,y:0,z:turn.z*2.6},true)
      }
      return true
    }
    return false
  }
  // A limb flung hard comes to lie half inside the ground, which has no thickness
  // it could be pushed out of: it is lifted back on top.
  const ground=c=>c.shapeType()===R.ShapeType.TriMesh
  function surface(){
    for(const {body,part} of parts){
      const c=body.translation(),v=body.linvel();if(c.y>base+.7)continue
      const hit=world.castRay(new R.Ray({x:c.x,y:c.y+.75,z:c.z},{x:0,y:-1,z:0}),1.3,true,R.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,ground)
      if(!hit)continue
      const least=c.y+.75-hit.timeOfImpact+profile.colliderHalfExtents[part][0]*.6
      if(c.y<least){body.setTranslation({x:c.x,y:Math.min(least,c.y+.05),z:c.z},true);if(v.y<0)body.setLinvel({x:v.x*.9,y:0,z:v.z*.9},true)}
    }
  }
  let rolling=null
  let apart=kind!=='ko'
  function clearOf(){
    apart=true
    for(const {body,part} of parts){
      const c=body.collider(0),to=part==='spine'?0x0002fffd:0x0002ffff
      if(c.collisionGroups()===to)continue
      if(world.intersectionWithShape(c.translation(),c.rotation(),c.shape,R.QueryFilterFlags.EXCLUDE_FIXED,0xffff0004,undefined,undefined,o=>o.collisionGroups()!==0x00020008&&!parts.some(p=>p.body.handle===o.parent()?.handle)))apart=false
      else c.setCollisionGroups(to)
    }
  }
  function tick(dt){
    time+=dt
    if(!apart&&!rise&&!target&&time>.25)clearOf()
    // Once the other way up has begun the simulated body is gone.
    if(a.rig&&!target||rise){
      if(rise){
        if(rise.update(dt)){a.fall=null;a.pause=1;a.coolImpact=2;a.recovered?.()}
        return
      }
      brace();surface()
      const v=parts[0].body.linvel(),w=parts[0].body.angvel()
      quiet=Math.hypot(v.x,v.y,v.z)<.32&&Math.hypot(w.x,w.y,w.z)<.9?quiet+dt:0
      // Stay down longer after a harder knock.
      if(time>1.1&&(quiet>.28+(a.daze||0)||time>3.2+Math.max(0,(a.daze||0)-1.6))&&time>retry){retry=time+.25;if(!(time<6&&offLoad()))getUp()}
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
      a.body.setTranslation(target,true);a.body.setEnabled(true);a.collider?.setCollisionGroups(own)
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
  a.fall={kind,muscles,parts,pose:()=>{if(!rise)pose()},tick,get rising(){return rise?Math.max(.001,rise.progress):0},settle:()=>rise?.settle(),dispose:()=>{if(!target)dispose()}}
}

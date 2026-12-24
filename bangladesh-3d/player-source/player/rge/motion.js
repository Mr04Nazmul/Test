import {createActivities} from '../body/activities.js'
import {createRig,poseBlend} from '../body/captures.js'
import {createLocomotion} from '../body/locomotion.js'
import {createBones} from '../body/bones.js'
import {solePoint,hingeToes} from '../body/sole.js'
import {createLiving} from '../body/living.js'
import {createScaling} from '../body/scale.js'
import {createFootwork} from '../body/footwork.js'
import {stairPose} from './stairs.js'
import {bodyVolume} from './volume.js'
import {createFlesh} from '../body/flesh.js'
import {createAnatomy} from '../body/anatomy.js'
import {createInertia} from '../body/inertia.js'
import {createRoom} from '../body/room.js'
import {createGround} from '../body/ground.js'
import {createFirm} from './firm.js'
import {createSolid} from '../body/solid.js'
import {pos as joint,rot as turned,setRot as turn,reach as bend,folded} from '../body/reach.js'
import {gestures} from './gestures.js'
import {quietIdle} from './quiet.js'
import {wind as air} from '../../wind.js'
import {styleBlue,styleHair,fineMap} from './breeze.js'
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {R} from './physics.js'
import {createAnimation} from './animation.js'
import {createCharacter} from './character.js'
const vec=()=>new T.Vector3(), quat=()=>new T.Quaternion()
const pos=b=>b.getWorldPosition(vec()),rot=b=>b.getWorldQuaternion(quat())
const clamp=T.MathUtils.clamp
function setWorld(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q))}
function aim(b,child,target){
  const p=pos(b)
  const delta=quat().setFromUnitVectors(pos(child).sub(p).normalize(),target.clone().sub(p).normalize())
  setWorld(b,delta.multiply(rot(b)))
}

// Calibrate the sole on the standing mesh. Keep heel and toe samples in
// ankle-local space so that the contact height follows the foot roll.
export function soleMarkers(model,legs){
  const points=legs.map(()=>[]),ankles=legs.map(l=>pos(l.foot))
  const v=vec()
  model.updateMatrixWorld(true)
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
      const side=v.distanceToSquared(ankles[0])<v.distanceToSquared(ankles[1])?0:1
      if(v.y<ankles[side].y-.035)points[side].push(v.clone())
    }
  })
  legs.forEach((leg,i)=>{
    const low=points[i].reduce((y,p)=>Math.min(y,p.y),Infinity)
    const bins=new Map()
    for(const p of points[i]){
      if(p.y>low+.025)continue
      const key=Math.round(p.z*40)
      if(!bins.has(key)||bins.get(key).y>p.y)bins.set(key,p)
    }
    leg.markers=[...bins.values()].map(p=>leg.foot.worldToLocal(p))
    if(!leg.markers.length)leg.markers=[leg.foot.worldToLocal(ankles[i].clone().add(new T.Vector3(0,-.09,0)))]
    hingeToes(leg)
  })
}

// Correct ground contact only. An airborne foot keeps its animated arc.
export function plant(world,leg,forward,dt,grounded,walk,support=0,straight=.982){
  const {thigh,knee,foot}=leg
  const a=pos(thigh),b=pos(knee),c=pos(foot),q=rot(foot)
  leg.toe?.updateWorldMatrix(true,false)
  const sole=leg.markers.reduce((y,p)=>Math.min(y,solePoint(leg,p,vec()).y),Infinity)
  const hit=grounded&&world.castRayAndGetNormal(new R.Ray({x:c.x,y:sole+.32,z:c.z},{x:0,y:-1,z:0}),.65,true,R.QueryFilterFlags.ONLY_FIXED)
  if(!hit){leg.offset=0;leg.pin=leg.held=null;return}
  const gap=hit.timeOfImpact-.32
  const contact=1-T.MathUtils.smoothstep(gap,.012,.033)
  // Streamed village stairs have no global forward axis. Sample the next
  // tread in the direction of travel and lift the swinging toe before contact.
  let clearance=0
  if(walk>.1&&contact<.95){
    const ahead=c.clone().addScaledVector(forward,.16)
    ahead.y=sole+.32
    const step=world.castRay(new R.Ray(ahead,{x:0,y:-1,z:0}),.58,true,R.QueryFilterFlags.ONLY_FIXED)
    if(step){
      const rise=hit.timeOfImpact-step.timeOfImpact
      if(rise>.055&&rise<.26)clearance=clamp(.35-step.timeOfImpact,0,.2)*walk*(1-contact)
    }
  }
  const correction=clamp(.002-gap,-.025,.22)*contact+clearance
  leg.offset=T.MathUtils.damp(leg.offset,correction,45,dt)
  // Soften the last part of the forward swing before heel strike.
  const reach=c.clone().sub(a).dot(forward)
  // Recorded steps on this ground bring their own.
  const soften=(straight>.99?.2:1)*walk*(1-contact)*T.MathUtils.smoothstep(reach,.15,.36)
  // The planted foot rolls from heel to toe: the ankle travels over whichever
  // part of the sole is on the ground, and only that part stays put.
  const spots=leg.markers.map(m=>solePoint(leg,m,vec()).sub(c))
  if(leg.pin&&leg.arm){leg.pin.x-=spots[leg.roll].x-leg.arm.x;leg.pin.z-=spots[leg.roll].z-leg.arm.z}
  leg.roll=spots.reduce((k,p,i)=>p.y<spots[k].y?i:k,0);leg.arm=spots[leg.roll]
  // Keep the supporting ankle in world space until toe-off. Release it on
  // a pivot or a sudden change of height rather than stretching the leg.
  // At a run the ankle rolls well ahead of the planted toes, so past the
  // comfortable reach the pin trails the ankle instead of letting go.
  const drift=leg.pin?Math.hypot(leg.pin.x-c.x,leg.pin.z-c.z):0
  if(!support||gap>.055||drift>.36||leg.pin&&Math.abs(leg.pin.y-c.y)>.15)leg.pin=null
  else if(!leg.pin)leg.pin=leg.held?c.clone().add(leg.held):c.clone()
  else if(drift>.17){
    leg.pin.x=c.x+(leg.pin.x-c.x)*.17/drift
    leg.pin.z=c.z+(leg.pin.z-c.z)*.17/drift
  }
  // A released foot eases back onto the recorded step instead of jumping.
  const held=leg.held??=vec(),lock=leg.pin?support*(1-T.MathUtils.smoothstep(gap,.02,.055)):0
  const free=Math.exp(-16*dt),fx=leg.pin?lock*(leg.pin.x-c.x):0,fz=leg.pin?lock*(leg.pin.z-c.z):0
  const ex=fx-held.x*free,ez=fz-held.z*free,e=Math.hypot(ex,ez),most=leg.pin&&support>.9?1:Math.min(1,.022*dt*60/Math.max(e,1e-6))
  held.set(held.x*free+ex*most,0,held.z*free+ez*most)
  if(!leg.pin&&held.length()<.0005&&Math.abs(leg.offset)<.0002&&contact===0&&!soften)return
  const end=c.clone()
  end.addScaledVector(forward,-.021*soften)
  end.x+=held.x;end.z+=held.z
  end.y+=leg.offset-.005*soften
  // A planted foot may not pull the leg straighter than the recorded step did,
  // or the knee would snap when it lets go. The heel comes up instead.
  const full=a.distanceTo(b)+b.distanceTo(c),far=end.distanceTo(a),taut=Math.max(a.distanceTo(c),straight*full)
  if(far>taut)end.sub(a).multiplyScalar(taut/far).add(a)
  // The knee comes round to the front over a few frames, not in one.
  leg.ahead=T.MathUtils.damp(leg.ahead||0,T.MathUtils.smoothstep(held.length(),.02,.09),12,dt)
  solveLeg(leg,end,forward,leg.ahead)
  setWorld(foot,quat().slerp(quat().setFromUnitVectors(new T.Vector3(0,1,0),vec().copy(hit.normal)),contact).multiply(q))
}

function solveLeg({thigh,knee,foot},end,forward,ahead=0){
  const a=pos(thigh),b=pos(knee),c=pos(foot)
  const axis=end.clone().sub(a),l=a.distanceTo(b),m=b.distanceTo(c)
  const d=clamp(axis.length(),folded(l,m),l+m-.002)
  axis.normalize()
  const along=(l*l+d*d-m*m)/(2*d)
  const pole=b.clone().sub(a).projectOnPlane(axis)
  // A foot held well aside of the recorded step must not twist the knee outwards.
  // A nearly straight leg says little about where its knee points: the less it
  // is bent, the more the knee simply looks ahead.
  const front=vec().copy(forward).projectOnPlane(axis).normalize(),out=pole.dot(front)
  ahead=Math.max(ahead,1-T.MathUtils.smoothstep(out,.012,.07))
  if(out>0)pole.normalize().lerp(front,ahead);else pole.copy(front)
  const bend=a.clone().addScaledVector(axis,along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,l*l-along*along)))
  aim(thigh,knee,bend);aim(knee,foot,a.addScaledVector(axis,d))
}

// Slow changes of support with brief glances separated by quiet intervals.
function idlePose(model,bones,legs,forward,t,w,pose,slim){
  const shift=w*pose.shift,look=w*pose.look
  const breath=w*Math.sin(1.56*t+.24*Math.sin(.73*t))
  bones.Spine.rotateZ(-.025*shift)
  bones.Spine1?.rotateX(-.008*breath)
  bones.Spine2?.rotateY(.17*look)
  bones.Neck?.rotateY(.24*look)
  bones.Head.rotateY(.59*look)
  bones.Head.rotateZ(.021*shift)
  bones.Head.rotateX(.008*breath+.12*Math.abs(look))
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    bones[side+'Shoulder']?.rotateZ(sign*.008*breath)
    bones[side+'Arm'].rotateX(.010*shift*sign)
    bones[side+'ForeArm'].rotateX(.009*breath)
  }
  // He stands broad: feet apart, arms hanging clear of the body. In a loose shirt
  // that looks stuffed, so there the arms hang down and the feet stay closer.
  const right=vec().set(forward.z,0,-forward.x)
  model.updateMatrixWorld(true)
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const arm=bones[side+'Arm'];setWorld(arm,quat().setFromAxisAngle(forward,sign*(slim?-.02:.13)*w).multiply(rot(arm)))
    const low=bones[side+'ForeArm'];setWorld(low,quat().setFromAxisAngle(vec().copy(right),-.10*w).multiply(rot(low)))
  }
  // Preserve the terrain-corrected ankle transforms while moving the pelvis.
  const pins=legs.map(({foot})=>[pos(foot),rot(foot)])
  const side0=pins.map(([p])=>Math.sign(p.clone().sub(model.position).dot(right)))
  model.position.addScaledVector(vec().set(forward.z,0,-forward.x),.024*shift)
  model.position.y-=.005*shift*shift+(slim?-.0045:.004)*w
  pins.forEach(([p],i)=>p.addScaledVector(right,side0[i]*(slim?.005:.04)*w))
  legs.forEach((leg,i)=>{
    solveLeg(leg,pins[i][0],forward)
    setWorld(leg.foot,pins[i][1])
  })
}

// Shoulder, neck and elbow links rotate about anchors in each parent's local frame.
function puppet(world,bones){
  const root=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...pos(bones.Spine).toArray()))
  const parts=new Map()
  for(const [name,parent,radius,mass] of [
    ['Spine',null,.125,12],['Head','Spine',.09,4],
    ...['Left','Right'].flatMap(s=>[[s+'Arm','Spine',.065,2],[s+'ForeArm',s+'Arm',.05,1.4]])
  ]){
    const bone=bones[name],p=pos(bone),q=rot(bone)
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p.toArray()).setRotation(q).setGravityScale(.18).setAngularDamping(.8))
    const length=name==='Spine'?.30:name==='Head'?.11:.225
    world.createCollider(R.ColliderDesc.capsule(length/2,radius).setTranslation(0,length/2,0).setMass(mass).setCollisionGroups(0x00020008),body)
    const base=parts.get(parent)?.body||root
    const pivot=p.sub(base.translation()).applyQuaternion(quat().copy(base.rotation()).invert())
    world.createImpulseJoint(R.JointData.spherical(pivot,vec()),base,body,true)
    parts.set(name,{bone,body})
  }
  let shock=0,stale=false
  return {
    // Another motion has the body; start afresh from its pose afterwards.
    skip(){stale=true;shock=0},
    enable(active){
      root.setEnabled(active)
      root.setTranslation(pos(bones.Spine),true)
      for(const {body,bone} of parts.values()){
        body.setEnabled(active)
        if(active){
          body.setTranslation(pos(bone),true)
          body.setRotation(rot(bone),true)
          body.setLinvel(vec(),true)
          body.setAngvel(vec(),true)
        }
      }
      shock=0
    },
    get shock(){return shock},
    push(force,name='Spine'){
      const part=parts.get(name)
      if(!part)throw Error('Unknown body link '+name)
      const point=vec().copy(part.body.translation()).add(new T.Vector3(0,.24,0))
      part.body.applyImpulseAtPoint(vec().copy(force).clampLength(0,16),point,true)
      shock=1
    },
    // While a recording plays the springs only add a little to it.
    update(dt,own=0){
      root.setNextKinematicTranslation(pos(bones.Spine))
      shock*=Math.exp(-3*dt)
      const targets=[...parts.values()].map(({bone})=>rot(bone))
      if(stale){
        stale=false
        root.setTranslation(pos(bones.Spine),true)
        for(const {body,bone} of parts.values()){
          body.setTranslation(pos(bone),true);body.setRotation(rot(bone),true)
          body.setLinvel(vec(),true);body.setAngvel(vec(),true)
        }
      }
      let i=0
      for(const {body,bone} of parts.values()){
        const goal=targets[i++],actual=quat().copy(body.rotation())
        const error=goal.clone().multiply(actual.clone().invert())
        const velocity=vec().copy(body.angvel())
        // Damped angular spring tracking animation, softer immediately after impact.
        const torque=new T.Vector3(error.x,error.y,error.z).multiplyScalar((error.w<0?-1:1)*(900-550*shock))
        velocity.addScaledVector(torque,dt).multiplyScalar(Math.exp(-32*dt)).clampLength(0,15)
        body.setAngvel(velocity,true)
        setWorld(bone,goal.slerp(actual,.16*(1-.75*own)*(1-shock)+.79*shock))
      }
    },
    dispose(){for(const {body} of parts.values())world.removeRigidBody(body);world.removeRigidBody(root)}
  }
}

// Circumferential spring chain. Skin weights anchor neck, arms and waistband.
export function shirt(model){
  const flesh=createFlesh(model)
  const gust=vec(), n=16,x=new Float32Array(n),v=new Float32Array(n),materials=[]
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||Array.isArray(mesh.material))return
    mesh.material=mesh.material.clone()
    materials.push(mesh.material)
    const ids=mesh.skeleton.bones.map((b,i)=>/Spine/.test(b.name)?i:-1).filter(i=>i>=0)
    if(!ids.length)return
    const blue=[33490,148092].includes(mesh.geometry.attributes.position.count)
    const navy=!!mesh.geometry.attributes._hair
    const volume=bodyVolume(mesh),fine=!!mesh.material.userData.fine
    // A loose shirt keeps the round of its shoulders.
    const muscle=flesh.shader(mesh,!fine)
    // Nothing on him swells or flutters.
    if(fine){const f=mesh.geometry.attributes.flesh;for(let i=0;i<f.count;i++)f.setY(i,0)}
    const preserve=shader=>{muscle(shader);volume(shader);if(fine)fineMap(shader)}
    mesh.material.customProgramCacheKey=()=>JSON.stringify(['flesh',blue,navy,fine,ids,!!mesh.geometry.attributes.centre])
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.ripples={value:fine?new Float32Array(n):x}
      if(blue){
        shader.vertexShader='uniform float ripples[16];\n'+shader.vertexShader
        styleBlue(shader,gust)
        return preserve(shader)
      }
      preserve(shader)
      const mask=ids.map(i=>'dot(skinWeight,1.0-step(vec4(0.5),abs(skinIndex-vec4('+i+'.0))))').join('+')
      shader.vertexShader='uniform float ripples[16];\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float weight=smoothstep(.18,.85,${mask});
        float u=(atan(position.x,position.z)+3.141593)*2.546479;
        int j=int(floor(u))%16;
        transformed+=normal*weight*mix(ripples[j],ripples[(j+1)%16],fract(u));
      `)
      if(navy)styleHair(shader,gust)
    }
  })
  let t=0
  return {x,flesh,update(dt,speed,wind){
    t+=dt
    flesh.update(dt)
    const flow=clamp(wind+.12*speed,-1.4,1.4)
    const pulse=.67+.29*Math.sin(t*3.4)+.18*Math.sin(t*7.3)
    gust.set(.034*flow*pulse,.008*flow*pulse,t)
    for(let j=0;j<n;j++){
      const drive=(wind+.55*speed)*Math.sin(t*7+j*.785)+.45*flow*Math.sin(13*t-j*1.18)
      const neighbors=x[(j+1)%n]+x[(j+n-1)%n]-2*x[j]
      v[j]+=dt*(drive+110*neighbors-220*x[j]-10*v[j])
    }
    for(let j=0;j<n;j++)x[j]=clamp(x[j]+v[j]*dt,-.012,.018)
  },dispose(){materials.forEach(m=>m.dispose())}}
}

export function spawnHumanoid(physics,scene,template,clips,{feet={x:0,y:0,z:0},boneMap={},character=null,captures=null,walker=null}={}){
  const model=clone(template),group=new T.Group(),bones={}
  model.traverse(b=>{if(b.isBone)bones[b.name.replace(/^mixamorig[:_]?/,'')]=b})
  for(const [key,value] of Object.entries(boneMap))bones[key]=model.getObjectByName(value)
  const sides=['Left','Right']
  for(const k of ['Spine','Head',...sides.flatMap(s=>['Arm','ForeArm','UpLeg','Leg','Foot'].map(n=>s+n))])
    if(!bones[k])throw Error('Missing humanoid bone '+k)
  group.add(model);scene.add(group)
  const actor=character||createCharacter(physics,group,{feet,mass:60})
  group.position.copy(actor.body.translation())
  const rig=captures&&createRig(model,captures)
  const acting=rig&&createActivities(rig,model,group)
  const animation=createAnimation(model,clips,actor)
  animation.fixedUpdate(0)
  const legs=sides.map(s=>({thigh:bones[s+'UpLeg'],knee:bones[s+'Leg'],foot:bones[s+'Foot'],toe:walker?bones[s+'ToeBase']:null,offset:0}))
  soleMarkers(model,legs)
  const stairs=physics.stairs
  const flats=legs.map(l=>({q:rot(l.foot),height:-Math.min(...l.markers.map(m=>m.clone().applyQuaternion(rot(l.foot)).y))}))
  let slim=false;model.traverse(m=>{if(m.geometry?.attributes._hair)slim=true})
  const neutral=sides.map(side=>bones[side+"Arm"].quaternion.clone())
  const steps=rig&&walker?createLocomotion(rig,walker,legs,group.position.y-.85):null
  const sprung=steps?createBones(model,bones):null
  const origin=model.position.clone(),baseY=origin.y
  const rag=puppet(physics.world,bones),cloth=shirt(model)
  const modified=[...new Set(Object.values(bones))]
  const rest=modified.map(b=>b.quaternion.clone()),shown=rest.map(q=>q.clone())
  const still=quietIdle(),gesture=rig?null:gestures(bones,model)
  const living=rig&&createLiving(rig,model),footing=rig&&createFootwork({rig,model,group,legs,actor,world:physics.world,origin})
  const firm=rig&&slim&&createFirm({model,bones,legs})
  let slack=null
  const anatomy=rig&&createAnatomy(rig),solid=rig&&createSolid(rig),inertia=rig&&createInertia(rig.names),room=rig&&createRoom({rig,bones,model,group,actor,world:physics.world}),
    ground=rig&&createGround({rig,bones,model,actor,world:physics.world,soles:i=>legs[i].markers.map(m=>solePoint(legs[i],m,vec()))}),stood=bones.Hips?.position.clone(),before=vec().copy(group.position)
  const handover=poseBlend(modified),scaling=rig&&createScaling({rig,model,group,legs})
  const condition={limp:0,tired:0,sleepy:0,winded:false,still:true,speed:0,hurry:1}
  const wishing=new T.Vector3(),moving=new T.Vector3()
  let land=0,stuck=0,steep=false,hipTurn=0,twist=0,sector='ahead',spin=0,bank=0,turnRate=0,settle=0,climb=0,speed=0,t=0,low=0,lean=0,rate=0,wasGrounded=false
  // Facing one way and walking another: which gait, and how far the hips turn
  // towards the path. Oblique directions are walked with turned hips.
  const heading=a=>Math.atan2(Math.sin(a),Math.cos(a))
  function sidestep(dt){
    const face=actor.axes.face
    if(face==null){sector='ahead';hipTurn=T.MathUtils.damp(hipTurn,0,9,dt);condition.way=null;return null}
    const v=actor.velocity,pace=Math.hypot(v.x,v.z)
    if(pace>.12){
      const to=heading(Math.atan2(v.x,v.z)-face),a=Math.abs(to)
      const keep=.14 // Do not flicker between gaits on a border.
      const ahead=1.02+(sector==='ahead'?keep:-keep),back=2.12+(sector==='back'?-keep:keep)
      sector=a<ahead?'ahead':a>back?'back':to>0?'left':'right'
      const goal=sector==='ahead'?to:sector==='back'?heading(to-Math.PI):to-Math.sign(to)*Math.PI/2
      hipTurn=T.MathUtils.damp(hipTurn,goal,9,dt)
    }else hipTurn=T.MathUtils.damp(hipTurn,0,6,dt)
    condition.way={back:+(sector==='back'),left:+(sector==='left'),right:+(sector==='right')}
    return face
  }
  // A carrying leg that has to reach back to its foot does not lift it off the
  // ground: the hips give a little, and the toes of the free foot come up.
  let give=0,giving=0,regard=0,regarding=0
  function settleHips(dt,own){
    let need=0
    if(own>.01){
      model.updateMatrixWorld(true)
      legs.forEach((l,i)=>{
        const k=carries(i);if(!l.pin||k<.05)return
        const a=pos(l.thigh),b=pos(l.knee),c=pos(l.foot),full=.99*(a.distanceTo(b)+b.distanceTo(c))
        const flat=Math.hypot(l.pin.x-a.x,l.pin.z-a.z),tall=Math.sqrt(Math.max(.01,full*full-flat*flat))
        need=Math.max(need,k*own*(a.y-c.y-l.offset-tall))
      })
    }
    const was=give
    const fast=actor.speed>2.6,w0=need>give?(fast?22+22*T.MathUtils.smoothstep(actor.speed,3.8,4.8):20):fast?16:9
    // At a run the heel comes up instead of the hips being held down.
    if(fast)need*=.3
    giving+=dt*(w0*w0*(clamp(need,0,.06)-give)-2*w0*giving);give=Math.max(0,give+dt*giving)
    if(give<.0002&&!need){give=giving=0}
    if(!give&&!was)return
    model.position.y-=give
    for(const l of legs)l.offset+=give-was
    model.updateMatrixWorld(true)
  }
  const carries=i=>footing?.support(i)??(steps?.weight>.5?steps.support(i):animation.support(i))
  const limbs=['Left','Right'].flatMap(s=>['Arm','ForeArm','Hand'].map(n=>bones[s+n])),kept=limbs.map(()=>new T.Quaternion())
  let risen=0,ease=1
  function gently(pass){
    if(ease<1)limbs.forEach((b,i)=>kept[i].copy(b.quaternion))
    pass()
    if(ease<1){limbs.forEach((b,i)=>b.quaternion.slerp(kept[i],1-ease));model.updateMatrixWorld(true)}
  }
  return {actor,model,group,bones,animation,steps,sprung,
    // How much of the weight each foot carries, whichever movement is playing.
    support:carries,
    // The wind from his side, as his hair and shirt feel it.
    get wind(){const a=this.model?.rotation.y||0;return 1.25*(air.x*Math.cos(a)-air.z*Math.sin(a))},
    rag,legs,cloth,rig,living,acting,condition,handover,footing,anatomy,inertia,room,ground,solid,
    // Last of all, once every movement has had its say: joints fold the right
    // way, the mass of the limbs is felt, and flesh and shirt follow.
    finish(dt,quick=1,planted=true,nimble=1,rising=0){
      model.updateMatrixWorld(true)
      // Nobody lands on straight legs: coming down the knees are already a
      // little bent, and they give on from there.
      const falling=!actor.grounded&&(actor.rise??0)<-.4
      land=falling?Math.min(1,land+dt/.16):Math.max(0,land-dt/(actor.grounded?.42:.2))
      if(land>0&&!this.vault){
        for(const s of ['Left','Right']){
          const thigh=bones[s+'UpLeg'],knee=bones[s+'Leg'],foot=bones[s+'Foot'],a=joint(thigh),k=joint(knee),f=joint(foot)
          const full=a.distanceTo(k)+k.distanceTo(f),most=full*(1-.05*T.MathUtils.smoothstep(land,0,1)),far=a.distanceTo(f)
          if(far<=most)continue
          const held=turned(foot)
          bend(thigh,knee,foot,f.clone().sub(a).multiplyScalar(most/far).add(a),k.clone().sub(a).addScaledVector(rig.live(s+'UpLeg',new T.Vector3(0,0,1)),.2))
          turn(foot,held);foot.updateMatrixWorld(true)
        }
      }
      if(firm){
        const fast=T.MathUtils.smoothstep(actor.speed,1.9,3.4),hands=Object.keys(acting.grips||{}).length||Object.keys(this.bearing?.grips||{}).length
        firm.update(dt,{on:planted&&!rising&&!this.vault&&actor.grounded&&footing.seat!=='lie'&&!footing.lap,
          free:!acting.id&&!footing.seat&&!this.busy&&!hands,low:actor.low&&!footing.seat?.1:0,lean:footing.seat?footing.seat==='sit'?.14:.5:actor.low?.16:this.busy?.2:.05+.09*fast})
      }
      // Beginning to get up beside a wall his arms leave it little by little, from
      // just where he had them.
      risen=rising?risen+dt:0;ease=rising?T.MathUtils.smoothstep(risen,0,.4):1
      // Going over something he starts with his arms as they were seen, folded or not.
      if(this.vault){if(room.arms.some(f=>f>0))inertia.arms(bones);room.forget()}
      else gently(()=>room.update(dt,{legs:!footing.seat,rising}))
      anatomy.update()
      inertia.update(dt,bones,model,by=>model.position.add(by),quick,planted,nimble)
      model.updateMatrixWorld(true)
      gently(()=>room.fold(dt,!footing.lap&&!this.vault,!footing.seat&&!this.vault&&!rising))
      ground.update(dt,!!footing.seat||rising>0)
      solid.update(dt,ease<1?undefined:room.arms)
      model.updateMatrixWorld(true)
      cloth.update(dt,this.vault?1:footing.seat?0:speed,this.wind)
    },
    // Knocked off balance without going down.
    stagger(x,z,strength){
      rate+=2.6*strength
      footing.stagger(strength)
      rag.push(new T.Vector3(x,.2,z).multiplyScalar(9*strength))
    },
    enable(active){
      bank=turnRate=0
      for(const leg of legs)leg.pin=null
      acting?.cancel()
      if(active)handover.start(.32)
      footing?.reset()
      rag.enable(active)
    },
    push:rag.push,
    fixedUpdate(dt){
      // Hand over from the pose on screen, before the joints are put back.
      if(rig&&!!this.vault!==scaling.active){
        handover.start(this.vault?(this.vault.fast?.24:this.vault.h>1.28?.5:this.vault.kind==='mount'?.2:.34):.3)
        slack=this.vault?null:{time:0,hips:pos(bones.Hips)}
      }
      if(this.vault&&!scaling?.active)modified.forEach((b,i)=>shown[i].copy(b.quaternion))
      modified.forEach((b,i)=>b.quaternion.copy(rest[i]))
      if(rig)bones.Hips.position.copy(stood)
      const here=actor.body.translation()
      const approach=stairs&&Math.abs(here.x)<stairs.halfWidth-.18&&here.z>stairs.front-.72&&here.z<stairs.front+stairs.count*stairs.depth+.2&&actor.axes.z>.95
      if(!character)actor.fixedUpdate(dt,approach?1.04:Infinity)
      group.position.copy(actor.body.translation())
      group.position.y+=actor.raise||0
      // Set down somewhere else: nothing swings after him from the old place.
      if(rig&&before.distanceTo(group.position)>.5){
        rag.skip();sprung?.reset();inertia.forget();room.forget();solid.forget()
        for(const leg of legs)leg.pin=leg.held=null
      }
      before.copy(group.position)
      if(this.vault&&rig){
        if(!scaling.active){living.stop();acting.cancel();scaling.begin(this.vault)}
        model.position.copy(origin)
        scaling.update()
        handover.apply(dt)
        // Leaving the run and entering the leap add up. No joint is that quick.
        modified.forEach((b,i)=>{const a=shown[i].angleTo(b.quaternion),most=20/57.3*dt*60;if(a>most)b.quaternion.copy(shown[i].slerp(b.quaternion,most/a));shown[i].copy(b.quaternion)})
        model.updateMatrixWorld(true)
        if(!rig)cloth.update(dt,1,this.wind)
        for(const leg of legs)leg.pin=null
        rag.skip()
        return
      }
      if(scaling?.active){scaling.end();animation.rest();footing.reset();speed=actor.speed;rate=0}
      if(footing?.sitting(dt)){
        model.updateMatrixWorld(true)
        if(footing.lap>.01)acting.lap(footing.lap)
        acting.update(dt,.35)
        handover.apply(dt)
        model.updateMatrixWorld(true)
        if(!rig)cloth.update(dt,0,this.wind)
        rag.skip()
        return
      }
      const face=rig?sidestep(dt):null
      condition.speed=actor.speed
      condition.still=actor.grounded&&animation.state==='Idle'&&rag.shock<.1
      const shuffle=rig&&actor.speed<.3?Math.min(.75,Math.abs(turnRate)*.24):0
      if(shuffle>.1)condition.still=false
      // Going down on bent knees takes a man about half a second.
      const under=actor.low&&actor.grounded&&!footing?.leaping?1:0
      low=under>low?Math.min(1,low+dt/.42):Math.max(0,low-dt/.36)
      animation.fixedUpdate(dt,approach&&actor.grounded ? .88 : shuffle>.1?shuffle:0,footing?{...condition,low:T.MathUtils.smootherstep(low,0,1),hurry:footing.hurry}:undefined)
      // Kept as the gaits left it. They only write what changed, so anything put
      // on top must not be left behind in the joints.
      modified.forEach((b,i)=>rest[i].copy(b.quaternion))
      if(rig)stood.copy(bones.Hips.position)
      // Going ahead at a man's own pace is played from his recordings.
      let own=0
      if(steps){
        const v=actor.velocity,a=actor.axes,to=a.x||a.z?wishing.set(a.x,0,a.z).multiplyScalar(a.limit||1.4):wishing.set(0,0,0)
        // Against a wall nobody goes on striding on the spot.
        stuck=to.length()>.5&&actor.speed<.35?stuck+dt:actor.speed>.5||to.length()<.1?0:stuck
        const going=stuck<.28&&(to.length()>.8||steps.weight>.5&&(actor.speed>.2||to.length()>.6))
        // He was recorded on a flat floor: stairs and steep ground have steps of their own.
        steep=footing.slope>(steep?.12:.26)
        const fit=actor.grounded&&!steep&&going&&face==null&&!stairs&&condition.limp<.1&&!(actor.low)&&!footing.leaping&&!footing.halting
        moving.set(v.x,0,v.z)
        own=steps.update(dt,fit,moving,to,model.rotation.y)
      }
      model.position.copy(origin)
      model.position.y=baseY-.015*(1-own)+.012*animation.weights[0]-(rig?0:.012)*animation.weights[1]
      const {x,z}=actor.axes
      const yaw=(face??Math.atan2(x,z))-model.rotation.y
      const error=face!=null||x||z?Math.atan2(Math.sin(yaw),Math.cos(yaw)):0
      let turn=clamp(error*(1-Math.exp(-14*dt)),-8*dt,8*dt)
      if(rig){
        // Above a slow walk the hips follow the path. Otherwise turn on the
        // spot, easing in while the eyes and shoulders are already there.
        const v=actor.velocity,pace=Math.hypot(v.x,v.z)
        const path=Math.atan2(v.x,v.z)-model.rotation.y
        const along=face!=null?heading(face+hipTurn-model.rotation.y):pace>.9?Math.atan2(Math.sin(path),Math.cos(path)):error
        const top=pace>.9?7.5:5.6
        const goal=clamp(along*(pace>.9?13:7),-top,top)
        spin+=clamp(goal-spin,-46*dt,46*dt)
        turn=Math.abs(spin*dt)>Math.abs(along)&&spin*along>0?along:spin*dt
      }
      model.rotation.y+=turn
      turnRate=T.MathUtils.damp(turnRate,turn/dt,12,dt)
      const lateral=actor.grounded?clamp(turnRate*actor.speed*.012,-.19,.19)*(1-.7*own):0
      bank=T.MathUtils.damp(bank,lateral,10,dt)
      t+=dt
      if(actor.grounded&&!wasGrounded&&t>.2){
        rate+=rig?.42*actor.impact:1.6
        footing?.land(actor.impact)
      }
      wasGrounded=actor.grounded
      const target=actor.speed*(rig?.005*(1-own):.012)+(1-climb)*(1-.8*own)*clamp((actor.speed-speed)*.6,-.08,.08)+rag.shock*.14+(footing?.lean||0)
      rate+=dt*(130*(target-lean)-17*rate)
      lean+=dt*rate
      bones.Spine.rotateX(lean+(rig?0:.009*(1-animation.weights[0])*Math.sin(t*3)))
      bones.Spine.rotateZ(-bank)
      bones.Spine2.rotateY(clamp(turnRate*.022,-.12,.12))
      // Shoulders stay with the eyes when the hips are turned to the path.
      twist=T.MathUtils.damp(twist,face!=null?clamp(error,-1.05,1.05):0,12,dt)
      for(const [n,k] of [['Spine',.24],['Spine1',.3],['Spine2',.3]])bones[n]?.rotateY(twist*k)
      bones.Head.rotateZ(bank*.72)
      let glance=face!=null?error-twist*.84:error
      if(rig){
        // The eyes lead a turn, but a head has weight and takes a moment to swing.
        regarding+=dt*(121*(clamp(glance,-1.5,1.5)-regard)-22*regarding);glance=regard+=dt*regarding
      }
      bones.Head.rotateY(clamp(glance*(rig?.42:.28),-(rig?.62:.39),rig?.62:.39))
      if(rig){
        bones.Neck.rotateY(clamp(glance*.16,-.24,.24))
        if(face==null)bones.Spine1.rotateY(clamp(glance*.14,-.2,.2))
      }
      // The recorded runner looks up at the ceiling cameras. Look at the road.
      bones.Head.rotateX(-lean*.6+(rig?.13*animation.weights[2]+.09*(animation.weights[4]||0):0))
      if(climb<.05&&speed-actor.speed>1.6&&actor.grounded)rag.push(new T.Vector3(0,0,-6).applyQuaternion(model.quaternion))
      speed=actor.speed
      const forward=new T.Vector3(0,0,1).applyQuaternion(model.quaternion)
      if(rig){
        const sink=living.before(dt,condition)
        footing.update(dt,forward,sink,animation)
      }
      if(steps)settleHips(dt,own)
      legs.forEach((leg,i)=>plant(physics.world,leg,forward,dt,actor.grounded,
        rig?animation.moving:animation.weights[1]+animation.weights[2],this.support(i),own>.5?.998:.982))
      if(stairs){
        const p=group.position
        const end=stairs.front+stairs.count*stairs.depth
        const active=actor.grounded&&forward.z>.95&&Math.abs(p.x)<stairs.halfWidth-.18
        const amount=active?T.MathUtils.smoothstep(p.z,stairs.front-1,stairs.front-.52)*(1-T.MathUtils.smoothstep(p.z,end-.23,end+.3)):0
        climb=T.MathUtils.damp(climb,amount,22,dt)
        if(climb>.001){
          settle=T.MathUtils.damp(settle,!approach&&actor.speed<.05?1:0,12,dt)
          const step=stairPose(stairs,p,settle)
          const swing=Math.cos(step.phase*Math.PI)*.24*(1-settle)
          sides.forEach((s,i)=>{
            const arm=bones[s+'Arm']
            arm.quaternion.slerp(neutral[i],climb)
            setWorld(arm,quat().setFromAxisAngle(new T.Vector3(forward.z,0,-forward.x),climb*swing*(i?-1:1)).multiply(rot(arm)))
          })
          const hip=pos(legs[0].thigh).lerp(pos(legs[1].thigh),.5)
          model.position.y+=(step.pelvis+.83-hip.y)*climb
          bones.Spine.rotateX(.095*climb*(1-settle))
          legs.forEach((leg,i)=>{
            const goal=step.feet[i]
            const q=rot(leg.foot).slerp(flats[i].q,climb)
            const endPoint=pos(leg.foot).lerp(new T.Vector3(p.x+(i?-.099:.099),goal.y+flats[i].height+.003,goal.z),climb)
            solveLeg(leg,endPoint,new T.Vector3(0,0,1))
            setWorld(leg.foot,q)
          })
        }
      }
      const idle=animation.weights[0]*(1-rag.shock)*(1-(living?.bent||0))
      const pose=still(dt,actor.grounded&&animation.state==="Idle"&&rag.shock<.1,idle)
      if(actor.grounded&&idle>.001&&climb<.01)idlePose(model,bones,legs,forward,t+Math.abs(feet.x*2+feet.z),idle,pose,slim)
      rag.update(dt,own)
      sprung?.update(dt,own*(1-rag.shock))
      if(living){
        if(acting.id)living.stop()
        else living.after(dt,condition,idle)
        footing.arms()
        acting.update(dt,idle)
        handover.apply(dt)
        if(slack){
          // The hips drift into place instead of jumping there.
          model.updateMatrixWorld(true)
          if(!slack.time)slack.gap=slack.hips.sub(pos(bones.Hips))
          slack.time+=dt
          const k=1-T.MathUtils.smootherstep(slack.time,0,.34)
          if(k>0)model.position.addScaledVector(slack.gap,k);else slack=null
        }
      }else gesture(dt,actor.grounded&&animation.state==='Idle'&&rag.shock<.1,idle)
      if(!rig)cloth.update(dt,speed,this.wind)
    },
    dispose(){
      rag.dispose();cloth.dispose();animation.dispose();if(!character)actor.dispose();scene.remove(group)
      model.traverse(m=>{if(m.isSkinnedMesh)m.skeleton.dispose()})
    }
  }
}

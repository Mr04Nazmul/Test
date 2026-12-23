import {createHand,seatTool} from './body/grip.js'
import {openKnee} from './body/solid.js'
import {createAnimation} from './rge/animation.js'
import {plant,soleMarkers} from './rge/motion.js'
import {Box3, MathUtils, Quaternion, Vector3} from 'three'

// Drive the new skin from the gameplay rig so interactions still use the
// same IK, physics, and attachment points.
export function attachDrivePlayer(root, driver, skin, clips, solve, world) {
  const links = [
    ['Pelvis','Spine','Hips','Spine'],
    ['Spine','Chest','Spine','Spine1'],
    ['Chest','UpperChest','Spine1','Spine2'],
    ['UpperChest','Neck','Spine2','Neck'],
    ['Neck','Head','Neck','Head']
  ]
  for (const [suffix, side] of [['L','Left'],['R','Right']]) {
    for (const [from,to,a,b] of [
      ['Arm','Forearm','Arm','ForeArm'], ['Forearm','Hand','ForeArm','Hand'],
      ['Thigh','Shin','UpLeg','Leg'], ['Shin','Foot','Leg','Foot'],
      ['Foot','Toe','Foot','ToeBase']
    ]) links.push([from+suffix,to+suffix,side+a,side+b])
  }
  const target = {}
  skin.traverse(node => {
    if (node.isBone) target[node.name.replace(/^mixamorig:?/, '')] = node
    if (node.isMesh) {
      node.castShadow = node.receiveShadow = true
      node.frustumCulled = false
    }
  })
  const pairs = links.map(([a,b,c,d]) => [driver[a],driver[b],target[c],target[d]])
  if (pairs.some(pair => pair.some(bone => !bone))) throw new Error('Player rig links missing')
  const bounds = new Box3().setFromObject(skin, true)
  const scale = 1.7 / (bounds.max.y-bounds.min.y)
  skin.scale.multiplyScalar(scale)
  skin.position.y = -bounds.min.y * scale
  root.add(skin)
  root.updateMatrixWorld(true)
  const rest = pairs.map(([, , bone]) => bone.quaternion.clone())
  // The two spines are built differently, so pointing one along the other
  // pushes the belly out. Carry over how far each part has turned instead.
  const standing0 = root.getWorldQuaternion(new Quaternion()).invert()
  const trunk = links.slice(0,4).map(([a,,c]) => ({
    from:driver[a], to:target[c],
    fromRest:standing0.clone().multiply(driver[a].getWorldQuaternion(new Quaternion())).invert(),
    toRest:standing0.clone().multiply(target[c].getWorldQuaternion(new Quaternion()))
  }))
  // Which way his pelvis points, as he was built.
  const pelvis = {live:(_,v)=>v.applyQuaternion(sampleB.copy(trunk[0].toRest).invert()).applyQuaternion(target.Hips.getWorldQuaternion(sampleA))}
  const headRest = target.Head.quaternion.clone()
  const driverHeadRest = driver.Head.quaternion.clone().invert()
  const from = new Vector3(), to = new Vector3(), axis = new Vector3(), delta = new Vector3()
  const restHip = root.worldToLocal(driver.Pelvis.getWorldPosition(new Vector3()))
  const meshHip = root.worldToLocal(target.Hips.getWorldPosition(new Vector3()))
  const rotation = new Quaternion(), parent = new Quaternion()
  const idleAim = new Vector3()
  const bend = new Quaternion()
  const sideAxis = new Vector3(1,0,0)
  const upAxis = new Vector3(0,1,0)
  const hipRest = target.Hips.position.clone()
  const idleHeadRest = target.Head.quaternion.clone()
  const wrists = [['Left','L',1],['Right','R',-1]].map(([side,suffix,sign]) => {
    const hand = target[side+'Hand']
    const source = driver['Hand'+suffix]
    const bind = hand.getWorldQuaternion(new Quaternion()).invert()
      .multiply(source.getWorldQuaternion(new Quaternion()))
    return {
      hand, source, sign, bind, inverseBind:bind.clone().invert(),
      rest:hand.quaternion.clone(), sourceRest:source.quaternion.clone().invert()
    }
  })
  const hands={L:createHand(target,'Left'),R:createHand(target,'Right')}
  // What each hand is holding this frame.
  const crateTurn=new Quaternion(),CRATE={is:'box',x:.23,y:.2145,z:.235,turn:crateTurn,along:-.02,aside:-.198,thumb:'side'}
  function holds(state){
    if(state.riding||state.boating||state.pushing)return state.grips||{}
    if(!state.carry)return {}
    // The crate rests on both hands: under its lower edges, thumbs up the sides.
    const at=(x,y,z)=>new Vector3(x,y,z).applyAxisAngle(upAxis,state.angle)
    crateTurn.setFromAxisAngle(upAxis,state.angle)
    return Object.fromEntries([['L',1],['R',-1]].map(([k,a])=>[k,{point:at(0,1,.38).add(state.p),
      fingers:at(-a*.42,-.10,.9),palm:at(0,1,0),w:1,solid:CRATE}]))
  }
  function aim(bone, tip, direction) {
    axis.copy(tip.getWorldPosition(axis)).sub(bone.getWorldPosition(from)).normalize()
    rotation.setFromUnitVectors(axis,direction)
    bone.parent.getWorldQuaternion(parent)
    bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent))
  }
  // What the arm cannot reach the back leans to, as far as a back goes: from the
  // hips, shared by the spine, while the head stays up.
  const spine=[target.Spine,target.Spine1,target.Spine2],LEAN=36*Math.PI/180
  const leaning=spine.map(()=>new Quaternion())
  function leanTo(grips,dt){
    const list=[['Left','L'],['Right','R']].filter(([,k])=>grips[k]?.solid&&grips[k].w>.02).map(([side,k])=>{
      const arm=target[side+'Arm'],fore=target[side+'ForeArm'],hand=target[side+'Hand'],g=grips[k],p=arm.getWorldPosition(new Vector3()),q=fore.getWorldPosition(new Vector3())
      return {arm,w:g.w,goal:hands[k].wrist(g,hands[k].turn(g)),long:p.distanceTo(q)+q.distanceTo(hand.getWorldPosition(new Vector3()))}
    })
    const short=l=>l.goal.distanceTo(l.arm.getWorldPosition(from))-l.long*.965-.022
    const still=!list.some(l=>short(l)*l.w>.0015)
    if(still&&leaning[0].angleTo(sampleA.identity())<.002){leaning.forEach(q=>q.identity());return}
    const was=spine.map(b=>b.quaternion.clone()),upper=target.Head.getWorldQuaternion(new Quaternion()),turn=new Quaternion(),pivot=new Vector3()
    for(let n=0;n<10;n++)for(const l of list){
      const miss=short(l)*l.w;if(miss<=.0015)continue
      l.arm.getWorldPosition(from);spine[0].getWorldPosition(pivot)
      to.copy(l.goal).sub(from).normalize().multiplyScalar(miss).add(from).sub(pivot).normalize()
      turn.setFromUnitVectors(from.sub(pivot).normalize(),to)
      for(const b of spine){b.parent.getWorldQuaternion(parent);bend.copy(parent).invert().multiply(rotation.identity().slerp(turn,.5)).multiply(parent);b.quaternion.premultiply(bend);b.updateMatrixWorld(true)}
      const far=spine.reduce((n,b,i)=>n+b.quaternion.angleTo(was[i]),0)
      if(far>LEAN){spine.forEach((b,i)=>b.quaternion.copy(rotation.copy(was[i]).slerp(b.quaternion,LEAN/far)));spine[0].updateMatrixWorld(true);break}
    }
    // He leans over and comes back, both in his own time.
    const ease=1-Math.exp(-11*dt)
    spine.forEach((b,i)=>{leaning[i].slerp(rotation.copy(was[i]).invert().multiply(b.quaternion),ease);b.quaternion.copy(was[i]).multiply(leaning[i])})
    spine[0].updateMatrixWorld(true)
    target.Head.getWorldQuaternion(rotation).slerp(upper,.7)
    target.Head.quaternion.copy(target.Head.parent.getWorldQuaternion(parent).invert().multiply(rotation));target.Head.updateMatrixWorld(true)
  }
  // Fit relaxed arms in the target's own neutral stance. Its leg lengths
  // and pelvis height differ from those of the motion-capture driver.
  for (const [side, sign] of [['Left',1],['Right',-1]]) {
    aim(target[side+'Arm'],target[side+'ForeArm'],idleAim.set(sign*.13,-1,-.04).normalize())
    aim(target[side+'ForeArm'],target[side+'Hand'],idleAim.set(sign*-.025,-1,.13).normalize())
  }
  for(const wrist of wrists){
    wrist.hand.getWorldQuaternion(parent).invert()
    idleAim.set(1,0,wrist.sign*.4).normalize().applyQuaternion(parent)
    wrist.idle = wrist.rest.clone().multiply(bend.setFromAxisAngle(idleAim,.15))
    wrist.idleAxis = idleAim.clone()
  }
  const idle = pairs.map(([, , bone]) => bone.quaternion.clone())
  const restBones = Object.values(target).map(bone=>[bone,bone.quaternion.clone()])
  const legs = ['Left','Right'].map(side=>{
    const foot = target[side+'Foot']
    return {
      thigh:target[side+'UpLeg'], shin:target[side+'Leg'], foot,
      localPoint:root.worldToLocal(foot.getWorldPosition(new Vector3()))
    }
  })
  const native = Object.fromEntries(clips.map(clip=>[clip.name,{
    duration:clip.duration,
    tracks:new Map(clip.tracks.map(track=>[
      track.name.replace(/^mixamorig:?/, ''),track.createInterpolant()
    ]))
  }]))
  const sampleA = new Quaternion(), sampleB = new Quaternion(), footRotation = new Quaternion()
  const forward = new Vector3(), hipShift = new Vector3(), anklePoint = new Vector3()
  // Someone holding a thing still walks like anyone else: the same recorded
  // gait from the hips down and an upright back, with only the arms engaged.
  const walker = {grounded:true,speed:0}
  const gait = clips.length ? createAnimation(skin,clips,walker) : null
  const strides = ['Left','Right'].map(side=>({thigh:target[side+'UpLeg'],knee:target[side+'Leg'],foot:target[side+'Foot'],offset:0}))
  if(gait)soleMarkers(skin,strides)
  const moving = Object.values(target).map(bone=>[bone,bone.quaternion.clone()])
  const hipMove = target.Hips.position.clone(), lastSpot = new Vector3()
  let strolling = false, stoop = 0
  gait?.rest()
  function stroll(state,dt){
    const here = root.position
    if(!strolling){lastSpot.copy(here);walker.speed=state.speed||0;for(const l of strides){l.pin=null;l.offset=0}}
    const pace = dt>1e-3 ? Math.hypot(here.x-lastSpot.x,here.z-lastSpot.z)/dt : walker.speed
    lastSpot.copy(here)
    walker.speed = MathUtils.damp(walker.speed,Math.min(pace,4),14,dt)
    for(const [bone,q] of moving)bone.quaternion.copy(q)
    target.Hips.position.copy(hipMove)
    gait.fixedUpdate(dt,0,{})
    for(const [bone,q] of moving)q.copy(bone.quaternion)
    hipMove.copy(target.Hips.position)
    // A slight lean into the load, shared by the whole back.
    const load = state.pushing ? (state.grips?.L&&state.grips?.R ? .26 : .03) : state.carry ? -.05 : 0
    stoop = MathUtils.damp(strolling?stoop:0,load,7,dt)
    for(const bone of [target.Spine,target.Spine1,target.Spine2])bone.rotateX(stoop/3)
    target.Head.rotateX(-stoop*.5)
    root.updateMatrixWorld(true)
    forward.set(0,0,1).applyQuaternion(root.quaternion)
    strides.forEach((leg,i)=>plant(world,leg,forward,Math.max(dt,1e-4),true,gait.moving,gait.support(i)))
    root.updateMatrixWorld(true)
    strolling = true
  }
  const ANKLE = .62, ankleRest = {L:target.LeftFoot.quaternion.clone(),R:target.RightFoot.quaternion.clone()}
  let gaitPhase = 0
  let idleWeight = 0
  root.traverse(node => {
    if (node.isMesh && !skin.getObjectById(node.id)) node.visible = false
  })
  const step = (state,dt) => {
    const standing = state.ground && !state.jumpStage && !state.short &&
      !state.riding && !state.pushing && !state.boating && !state.swim &&
      !state.seat && !state.action && !state.carry && !state.sleep && !state.fall
    const weight = standing ? 1-MathUtils.smoothstep(state.speed,.05,.42) : 0
    idleWeight = standing ? MathUtils.damp(idleWeight,weight,12,dt) : 0
    for (const [bone, bind] of restBones) bone.quaternion.copy(bind)
    for (let i=0; i<pairs.length; i++) pairs[i][2].quaternion.copy(rest[i])
    root.updateMatrixWorld(true)
    delta.copy(root.worldToLocal(driver.Pelvis.getWorldPosition(from))).sub(restHip).add(meshHip)
    target.Hips.position.copy(target.Hips.parent.worldToLocal(root.localToWorld(delta)))
    for (const {from:a,to:b,fromRest,toRest} of trunk) {
      root.getWorldQuaternion(parent)
      rotation.copy(parent).multiply(sampleA.copy(parent).invert().multiply(a.getWorldQuaternion(sampleB)).multiply(fromRest)).multiply(toRest)
      b.quaternion.copy(b.parent.getWorldQuaternion(parent).invert().multiply(rotation))
    }
    for (const [a,b,c,d] of pairs.slice(4)) {
      to.copy(b.getWorldPosition(to)).sub(a.getWorldPosition(from)).normalize()
      aim(c,d,to)
    }
    target.Head.quaternion.copy(headRest).multiply(rotation.copy(driverHeadRest).multiply(driver.Head.quaternion))
    for(const wrist of wrists){
      rotation.copy(wrist.sourceRest).multiply(wrist.source.quaternion)
      bend.copy(wrist.bind).multiply(rotation).multiply(wrist.inverseBind)
      wrist.hand.quaternion.copy(wrist.rest).multiply(bend)
      if(standing){
        const swing = Math.sin(state.phase*Math.PI*2)*wrist.sign
        const flex = (.055+.065*swing)*MathUtils.smoothstep(state.speed,.12,2.4)
        wrist.hand.quaternion.multiply(bend.setFromAxisAngle(wrist.idleAxis,flex))
        wrist.hand.quaternion.slerp(wrist.idle,idleWeight)
      }
    }
    // Solve contacts on the visible skeleton. The animation rig has different
    // arm and leg lengths, so matching its joint directions misses the grips.
    const bending=/hoe|sow|waterCrop|harvest|wash|pickup|drop|sweep/.test(state.action?.id||'')
    const upright=gait&&(state.pushing||state.carry||state.action)&&!state.riding&&!state.boating&&!state.swim&&
      !state.seat&&!state.sleep&&!state.short&&!state.fall&&!state.jumpStage&&!bending
    if(upright)stroll(state,dt);else strolling=false
    const grips=step.grips=holds(state)
    const working=!!state.action&&!state.seat&&!state.sleep
    if(state.riding||state.boating)leanTo(grips,dt)
    else leaning.forEach(q=>q.identity())
    if(state.riding||state.boating||state.swim||state.pushing||state.carry||working){
      for(const [side,k,sign] of [['Left','L',1],['Right','R',-1]]){
        for(const [a,b,c,end,pole] of [
          ['Arm','ForeArm','Hand','Hand',new Vector3(sign,-.8,-.42)],
          // A swimmer's knees go out and down, not up in front of him.
          ['UpLeg','Leg','Foot','Foot',state.swim?new Vector3(.65*sign,-1,.08):new Vector3(.31*sign,.25,1)]
        ]){
          if(upright&&(a==='UpLeg'||state.pushing&&!grips[k]))continue
          const tip=target[side+c],held=a==='Arm'&&grips[k]
          const end3=driver[end+k].getWorldPosition(new Vector3())
          tip.getWorldQuaternion(footRotation)
          if(held){
            const turned=hands[k].turn(held)
            // Before it takes hold and after it lets go: how the free hand hangs.
            if(held.free)footRotation.copy(hands[k].turn(held.free))
            footRotation.slerp(turned,held.w)
            end3.lerp(hands[k].wrist(held,turned),held.w)
          }
          if(a==='Arm'&&target[side+'Shoulder']){
            const shoulder=target[side+'Shoulder'],arm=target[side+a]
            const goal=end3.clone()
            const start=arm.getWorldPosition(new Vector3()),mid=target[side+b].getWorldPosition(new Vector3())
            const shortage=goal.distanceTo(start)-start.distanceTo(mid)-mid.distanceTo(tip.getWorldPosition(new Vector3()))
            if(shortage>0){
              const pivot=shoulder.getWorldPosition(new Vector3())
              const direction=start.sub(pivot).normalize()
              direction.lerp(goal.sub(pivot).normalize(),Math.min(.62,shortage*10)).normalize()
              aim(shoulder,arm,direction)
            }
          }
          // Getting on and off, the knee points where the movement takes it.
          const way=(state.riding||state.boating)&&state.poles&&(a==='UpLeg'?state.poles:state.elbows)?.[k]
          solve(target[side+a],target[side+b],tip,
            end3,way?way.clone():pole.applyQuaternion(root.quaternion))
          // Bent double as he steps over a side, his thigh goes past his belly.
          if(a==='UpLeg'&&(state.riding||state.boating))openKnee(pelvis,target[side+a],target[side+b],tip,sign,.4)
          tip.quaternion.copy(tip.parent.getWorldQuaternion(parent).invert().multiply(footRotation))
          if(a==='UpLeg'&&(state.riding||state.boating)){
            // An ankle turns only so far on the shin; the rest the foot gives up.
            const rest=ankleRest[k],turned=tip.quaternion.angleTo(rest)
            if(turned>ANKLE)tip.quaternion.copy(sampleA.copy(rest).slerp(tip.quaternion,(ANKLE+(turned-ANKLE)*.1)/turned))
          }
          if(held?.free)hands[k].close(.34,1)
          if(held)hands[k].take(held,held.w)
          if(a==='Arm'&&state.swim){
            // Flat hands in line with the forearm: palms down as they reach,
            // turned back against the water as they pull.
            tip.updateWorldMatrix(true,false)
            const fingers=tip.getWorldPosition(new Vector3()).sub(target[side+b].getWorldPosition(new Vector3())).normalize()
            const pull=Math.sin(Math.PI*MathUtils.clamp(((state.stroke||0)-.04)/.41,0,1))**2
            const palm=new Vector3(.25*sign*pull,pull-1.05,-pull).applyQuaternion(root.quaternion)
            tip.quaternion.copy(tip.parent.getWorldQuaternion(parent).invert().multiply(hands[k].turn({fingers,palm})))
            hands[k].close(.12)
          }
        }
      }
    }
    // Tools and shopping sit in the closed fist, not on the fingertips.
    for(const [k,hand] of Object.entries(hands)){
      const items=driver['Hand'+k].children.filter(o=>!o.isBone&&o.visible&&!o.isSkinnedMesh)
      if(!items.length||grips[k]?.w>.5)continue
      for(const item of items)seatTool(item,hand)
    }
    if(standing&&native.Walk&&native.Run){
      const run = MathUtils.smoothstep(state.speed,2.05,3.5)
      const gait = MathUtils.smoothstep(state.speed,.14,.62)
      const rate = state.speed/MathUtils.lerp(1.4,3.65,run)
      gaitPhase = (gaitPhase+dt*rate/MathUtils.lerp(native.Walk.duration,native.Run.duration,run))%1
      const walkTime = gaitPhase*native.Walk.duration, runTime = gaitPhase*native.Run.duration
      if(gait>.001){
        for(const [name,bone] of Object.entries(target)){
          const walk = native.Walk.tracks.get(name+'.quaternion')
          const sprint = native.Run.tracks.get(name+'.quaternion')
          if(!walk||!sprint)continue
          sampleA.fromArray(walk.evaluate(walkTime))
          sampleB.fromArray(sprint.evaluate(runTime))
          bone.quaternion.slerp(sampleA.slerp(sampleB,run),gait)
        }
        const walkHip = native.Walk.tracks.get('Hips.position')
        const runHip = native.Run.tracks.get('Hips.position')
        if(walkHip&&runHip){
          delta.fromArray(walkHip.evaluate(walkTime))
          to.fromArray(runHip.evaluate(runTime))
          target.Hips.position.lerp(delta.lerp(to,run),gait)
        }
      }
    }
    if(idleWeight>.001){
      for(let i=0;i<pairs.length;i++)pairs[i][2].quaternion.slerp(idle[i],idleWeight)
      target.Hips.position.lerp(hipRest,idleWeight)
      const shift = Math.sin(state.t*.61)+.27*Math.sin(state.t*.29+.7)
      const breath = Math.sin(state.t*(state.stamina<20?3.1:1.65))
      const glance = Math.sin(state.t*.56)*Math.pow(Math.sin(state.t*.33),4)
      hipShift.set(.036*shift,-.011-.006*Math.abs(shift),.009*breath).multiplyScalar(idleWeight)
      target.Hips.position.copy(target.Hips.parent.worldToLocal(root.localToWorld(
        root.worldToLocal(target.Hips.getWorldPosition(delta)).add(hipShift)
      )))
      target.Spine1.quaternion.multiply(bend.setFromAxisAngle(sideAxis,.022*breath*idleWeight))
      target.Spine2.quaternion.multiply(bend.setFromAxisAngle(upAxis,(.066*glance-.035*shift)*idleWeight))
      const gaze = .17*glance+MathUtils.clamp(state.lookYaw||0,-.28,.28)
      bend.setFromAxisAngle(upAxis,gaze)
      target.Head.quaternion.slerp(parent.copy(idleHeadRest).multiply(bend),idleWeight)
      for(const wrist of wrists){
        const elbow = wrist.hand.parent
        elbow.quaternion.multiply(bend.setFromAxisAngle(wrist.idleAxis,
          (.035*breath+.032*shift*wrist.sign)*idleWeight))
        wrist.hand.quaternion.multiply(bend.setFromAxisAngle(wrist.idleAxis,.034*glance*idleWeight))
      }
      for(const leg of legs){
        leg.foot.getWorldQuaternion(footRotation)
        root.localToWorld(anklePoint.copy(leg.localPoint))
        leg.foot.getWorldPosition(from).lerp(anklePoint,idleWeight)
        forward.set(0,0,1).applyQuaternion(root.quaternion)
        solve(leg.thigh,leg.shin,leg.foot,from,forward)
        leg.foot.quaternion.copy(leg.shin.getWorldQuaternion(parent).invert().multiply(footRotation))
      }
    }
  }
  step.hands={Left:hands.L,Right:hands.R}
  return step
}

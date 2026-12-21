import {Box3, MathUtils, Quaternion, Vector3} from 'three'

// Drive the new skin from the gameplay rig so interactions still use the
// same IK, physics, and attachment points.
export function attachDrivePlayer(root, driver, skin, clips, solve) {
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
  function aim(bone, tip, direction) {
    axis.copy(tip.getWorldPosition(axis)).sub(bone.getWorldPosition(from)).normalize()
    rotation.setFromUnitVectors(axis,direction)
    bone.parent.getWorldQuaternion(parent)
    bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent))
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
  let gaitPhase = 0
  let idleWeight = 0
  root.traverse(node => {
    if (node.isMesh && !skin.getObjectById(node.id)) node.visible = false
  })
  return (state,dt) => {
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
    for (const [a,b,c,d] of pairs) {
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
    if(state.riding||state.boating||state.pushing||state.carry){
      for(const [side,sign] of [['Left',1],['Right',-1]]){
        for(const digit of ['Index','Middle','Ring','Pinky','Thumb']){
          for(let i=1;i<=3;i++){
            const finger=target[side+'Hand'+digit+i]
            if(finger)finger.rotateZ(-sign*(digit==='Thumb'?.32:i===2?1.12:.79))
          }
        }
      }
    }
    if(state.riding||state.boating||state.swim||state.pushing||state.carry){
      for(const [side,k,sign] of [['Left','L',1],['Right','R',-1]]){
        for(const [a,b,c,end,pole] of [
          ['Arm','ForeArm','Hand','Hand',new Vector3(sign,-.8,-.42)],
          ['UpLeg','Leg','Foot','Foot',new Vector3(.31*sign,.25,1)]
        ]){
          const tip=target[side+c]
          tip.getWorldQuaternion(footRotation)
          if(a==='Arm'&&target[side+'Shoulder']){
            const shoulder=target[side+'Shoulder'],arm=target[side+a]
            const goal=driver[end+k].getWorldPosition(new Vector3())
            const start=arm.getWorldPosition(new Vector3()),mid=target[side+b].getWorldPosition(new Vector3())
            const shortage=goal.distanceTo(start)-start.distanceTo(mid)-mid.distanceTo(tip.getWorldPosition(new Vector3()))
            if(shortage>0){
              const pivot=shoulder.getWorldPosition(new Vector3())
              const direction=start.sub(pivot).normalize()
              direction.lerp(goal.sub(pivot).normalize(),Math.min(.62,shortage*10)).normalize()
              aim(shoulder,arm,direction)
            }
          }
          solve(target[side+a],target[side+b],tip,
            driver[end+k].getWorldPosition(from),pole.applyQuaternion(root.quaternion))
          tip.quaternion.copy(tip.parent.getWorldQuaternion(parent).invert().multiply(footRotation))
        }
      }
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
}

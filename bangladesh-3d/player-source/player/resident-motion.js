import {Vector3,MathUtils} from 'three'
import {createHand} from './body/grip.js'
import {solePoint} from './body/sole.js'
import {plant,soleMarkers} from './rge/motion.js'

export function residentMotion(model,world,onsettle){
  const bones={}
  model.traverse(b=>{if(b.isBone)bones[b.name.replace(/^mixamorig[:_]?/,'')]=b})
  const legs=['Left','Right'].map(side=>({
    thigh:bones[side+'UpLeg'],knee:bones[side+'Leg'],foot:bones[side+'Foot'],offset:0
  }))
  soleMarkers(model,legs)
  const hands=bones.LeftHandIndex1&&bones.RightHandIndex1?['Left','Right'].map(s=>createHand(bones,s)):[]
  const links=[bones.Spine,bones.Head,...legs.flatMap(l=>[l.thigh,l.knee,l.foot])]
  const base=links.map(b=>b.quaternion.clone()),bind=base.map(q=>q.clone())
  // The standing pose. The mixer writes a constant track only once, so it
  // cannot be relied on to bring the arms down from the bind pose again.
  const standing=new Map(Object.values(bones).map(b=>[b,b.quaternion.clone()]))
  const state={limp:0,tired:0,sleepy:.1,winded:false,still:true,speed:0}
  const spot=new Vector3()
  let quiet=0,ease=1,free=1
  let lean=0,rate=0,look=0,speed=0
  const clean=[]
  const move=(a,s,elapsed)=>{
    const dt=Math.min(.05,elapsed)
    links.forEach((b,i)=>b.quaternion.copy(base[i]))
    // Joints without a track in the current clip return to standing.
    if(a.rig)a.rig.joints.forEach((b,i)=>{if(!links.includes(b))b.quaternion.copy(clean[i]??=standing.get(b).clone())})
    a.manner?.before()
    a.mixer.update(elapsed)
    if(a.rig)a.rig.joints.forEach((b,i)=>(clean[i]??=b.quaternion.clone()).copy(b.quaternion))
    links.forEach((b,i)=>base[i].copy(b.quaternion))
    const forward=new Vector3(0,0,1).applyQuaternion(model.quaternion)
    const next=Math.hypot(a.vx,a.vz)
    const target=MathUtils.clamp(.035*next+.17*(next-speed),-.14,.21)
    speed=next
    rate+=(100*(target-lean)-16*rate)*dt
    lean+=rate*dt
    if(a.manner){
      // How far each sole reaches below its ankle in the recorded pose.
      model.updateMatrixWorld(true)
      const soles=legs.map(l=>{const y=l.foot.getWorldPosition(spot).y;return Math.min(...l.markers.map(m=>solePoint(l,m,spot).y))-y})
      const calm=a.strike||a.guard>.05||a.stun>30||a.vx*forward.x+a.vz*forward.z<-.1?0:1
      ease=MathUtils.damp(ease,calm,8,dt)
      free=MathUtils.damp(free,calm&&!a.meet&&!a.acting?.id&&!a.living.active&&next<1.9?1:0,6,dt)
      a.manner.update(dt,{still:a.action==='Idle'||a.action==='Wave',speed:next,free,calm:ease,soles})
    }
    bones.Spine.rotateX(lean*(a.manner?.5:1))
    const toPlayer=s.p.clone().sub(model.position)
    const angle=Math.atan2(toPlayer.x,toPlayer.z)-model.rotation.y
    const yaw=toPlayer.lengthSq()<16?Math.atan2(Math.sin(angle),Math.cos(angle)):0
    look=MathUtils.damp(look,MathUtils.clamp(yaw,-.56,.56),6,dt)
    bones.Head.rotateY(look)
    bones.Head.rotateX(-.65*lean)
    if(a.living){
      state.speed=next;state.still=a.action==='Idle'
      a.living.before(dt,state)
    }
    for(const leg of legs)plant(world,leg,forward,dt,a.control.computedGrounded(),Math.min(1,speed))
    if(a.living){
      quiet=MathUtils.damp(quiet,state.still?1:0,a.manner&&!state.still?5:9,dt)
      // Nobody walks about with outstretched fingers.
      for(const h of hands)h.close(.24)
      a.manner?.fingers()
      if(a.acting?.id)a.living.stop()
      else a.living.after(dt,state,quiet)
      a.acting?.update(dt,quiet)
      a.blend.apply(dt)
      // On guard, striking back, and taking blows.
      const p=a.body.translation(),ground=p.y-a.h/2-a.cfg.skinWidth
      a.fighter?.update(dt,a.strike&&{move:a.strike.move,time:a.strike.time,go:null,target:a.strike.target},
        a.guard||0,ground,MathUtils.smoothstep(next,.15,.6),a.knock?.block?1:0)
      a.flinch?.wear(MathUtils.smoothstep(a.stun||0,30,85))
      a.flinch?.update(dt,!a.strike)
    }
  }
  move.settle=()=>{
    // The mixer goes back to the pose a joint had when a gait first took hold of
    // it, and that must not be the one of lying or sitting.
    standing.forEach((q,b)=>b.quaternion.copy(q))
    links.forEach((b,i)=>base[i].copy(bind[i]));clean.length=0
    lean=rate=0;onsettle?.()
  }
  // A gait that starts remembers the pose it finds and goes back to it when it
  // ends. While one is still getting up from a seat that would be sitting.
  move.start=play=>{
    const now=[...standing.keys()].map(b=>b.quaternion.clone())
    standing.forEach((q,b)=>b.quaternion.copy(q))
    play();let i=0
    standing.forEach((_,b)=>b.quaternion.copy(now[i++]))
  }
  return move
}

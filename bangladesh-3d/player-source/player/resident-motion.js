import {Vector3,MathUtils} from 'three'
import {plant,soleMarkers} from './rge/motion.js'

export function residentMotion(model,world){
  const bones={}
  model.traverse(b=>{if(b.isBone)bones[b.name.replace(/^mixamorig[:_]?/,'')]=b})
  const legs=['Left','Right'].map(side=>({
    thigh:bones[side+'UpLeg'],knee:bones[side+'Leg'],foot:bones[side+'Foot'],offset:0
  }))
  soleMarkers(model,legs)
  const links=[bones.Spine,bones.Head,...legs.flatMap(l=>[l.thigh,l.knee,l.foot])]
  const base=links.map(b=>b.quaternion.clone())
  let lean=0,rate=0,look=0,speed=0
  return (a,s,elapsed)=>{
    const dt=Math.min(.05,elapsed)
    links.forEach((b,i)=>b.quaternion.copy(base[i]))
    a.mixer.update(elapsed)
    links.forEach((b,i)=>base[i].copy(b.quaternion))
    const forward=new Vector3(0,0,1).applyQuaternion(model.quaternion)
    const next=Math.hypot(a.vx,a.vz)
    const target=MathUtils.clamp(.035*next+.17*(next-speed),-.14,.21)
    speed=next
    rate+=(100*(target-lean)-16*rate)*dt
    lean+=rate*dt
    bones.Spine.rotateX(lean)
    const toPlayer=s.p.clone().sub(model.position)
    const angle=Math.atan2(toPlayer.x,toPlayer.z)-model.rotation.y
    const yaw=toPlayer.lengthSq()<16?Math.atan2(Math.sin(angle),Math.cos(angle)):0
    look=MathUtils.damp(look,MathUtils.clamp(yaw,-.56,.56),6,dt)
    bones.Head.rotateY(look)
    bones.Head.rotateX(-.65*lean)
    for(const leg of legs)plant(world,leg,forward,dt,a.control.computedGrounded(),Math.min(1,speed))
  }
}

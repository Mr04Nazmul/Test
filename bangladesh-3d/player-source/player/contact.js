import {Vector3, MathUtils} from 'three'
import {impact} from './impact.js'

// Locomotion alone never starts a knockdown. Recheck the target when the
// hands extend so a missed strike cannot affect someone who moved away.
export function contacts(s,ph,residents){
  const ready=()=>s.ground&&!s.action&&!s.short&&!s.carry&&!s.swim&&!s.riding&&
    !s.boating&&!s.pushing&&!s.fall&&!s.seat&&!s.jumpStage&&!s.vault
  function target(reach){
    if(!ready())return
    let best
    const chest=s.p.clone();chest.y+=1.18
    for(const a of residents){
      if(!a.model||a.fall||a.coolImpact>1)continue
      const p=a.body.translation()
      const d=new Vector3(p.x-s.p.x,0,p.z-s.p.z)
      const distance=d.length()
      if(distance>reach||Math.abs(p.y-s.p.y-a.h/2)>.48)continue
      d.normalize()
      if(d.x*Math.sin(s.angle)+d.z*Math.cos(s.angle)<.55)continue
      const hit=ph.cast(chest,d,distance)
      if(hit&&hit.collider.handle!==a.collider.handle)continue
      best={a,d};reach=distance
    }
    return best
  }
  ph.contactAvailable=()=>!!target(1.15)
  ph.strike=kind=>{
    if(s.strike||!target(1.15))return false
    s.strike={kind,time:0,hit:false}
    return true
  }
  return dt=>{
    const move=s.strike
    if(!move)return
    move.time+=dt
    if(!ready()||move.time>.64){s.strike=null;return}
    if(move.hit||move.time<.21)return
    move.hit=true
    const contact=target(1.15)
    if(contact)impact(contact.a,ph.world,contact.d.multiplyScalar(move.kind==='punch'?3.65:3.05))
  }
}

export function strikePose(human,s,solve){
  if(!s.strike)return
  const {kind,time}=s.strike
  const w=MathUtils.smoothstep(time,0,.2)*(1-MathUtils.smoothstep(time,.25,.55))
  const {model,bones}=human
  const punch=kind==='punch'
  bones.Spine.rotateX(.21*w)
  bones.Spine2.rotateY(punch?.36*w:0)
  const chest=bones.Spine2.getWorldPosition(new Vector3())
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const lead=!punch||sign<0
    const hand=bones[side+'Hand']
    const goal=new Vector3(sign*.16,lead?.03:.19,lead?.82:.31).applyQuaternion(model.quaternion).add(chest)
    solve(bones[side+'Arm'],bones[side+'ForeArm'],hand,
      hand.getWorldPosition(new Vector3()).lerp(goal,w),
      new Vector3(sign*.65,-1,-.2).applyQuaternion(model.quaternion))
    if(punch)for(const digit of ['Index','Middle','Ring','Pinky']){
      for(let j=1;j<=3;j++)bones[side+'Hand'+digit+j]?.rotateZ(-sign*w*.94)
    }
  }
}

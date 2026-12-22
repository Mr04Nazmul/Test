import {Vector3, Quaternion, MathUtils} from 'three'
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
    if(!ready()||move.time>.86){s.strike=null;return}
    if(move.hit||move.time<.21)return
    move.hit=true
    const contact=target(1.15)
    if(contact)impact(contact.a,ph.world,contact.d.multiplyScalar(move.kind==='punch'?3.65:3.05))
  }
}

// The whole body strikes: a short step, hips and shoulders turning behind the
// hand, knees giving, then a step back to an ordinary stand.
export function strikePose(human,s,solve){
  if(!s.strike)return
  const {kind,time:t}=s.strike,{smoothstep:ss}=MathUtils
  const {model,bones}=human,punch=kind==='punch'
  const load=ss(t,0,.09)*(1-ss(t,.1,.2)),hit=ss(t,.1,.21)*(1-ss(t,.27,.5))
  const out=ss(t,.02,.2),back=ss(t,.48,.84),step=out*(1-back),guard=ss(t,0,.1)*(1-ss(t,.44,.82))
  const local=(x,y,z)=>new Vector3(x,y,z).applyQuaternion(model.quaternion)
  const at=b=>b.getWorldPosition(new Vector3())
  const feet=['Left','Right'].map(side=>({side,p:at(bones[side+'Foot']),q:bones[side+'Foot'].getWorldQuaternion(new Quaternion())}))
  model.position.y-=.075*step
  model.position.add(local(0,0,.13*step+.05*hit-.03*load))
  const turn=punch?.34*hit-.22*load:0
  bones.Hips.rotateY(turn*.7)
  bones.Spine.rotateY(turn*.4)
  bones.Spine2.rotateY(turn*.7)
  bones.Neck.rotateY(-turn*.8);bones.Head.rotateY(-turn*.8)
  bones.Spine.rotateX(.17*step+(punch?.07:.13)*hit+.04*load)
  bones.Head.rotateX(-.12*step-.06*hit)
  model.updateMatrixWorld(true)
  // The left foot steps out and home; the right stays, its heel lifting.
  for(const f of feet){
    const left=f.side==='Left'
    const lift=left?.055*(Math.sin(Math.PI*out)+Math.sin(Math.PI*back)):.045*hit
    const goal=f.p.add(local(0,lift,left?.30*step:-.04*step))
    const foot=bones[f.side+'Foot']
    solve(bones[f.side+'UpLeg'],bones[f.side+'Leg'],foot,goal,local(left?.06:-.06,.1,1))
    const q=new Quaternion().setFromAxisAngle(local(1,0,0),left?0:.42*hit).multiply(f.q)
    foot.quaternion.copy(foot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q))
    foot.updateMatrixWorld(true)
  }
  const chest=at(bones.Spine2)
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const lead=!punch||sign<0,hand=bones[side+'Hand']
    const ready=punch?lead?local(-.17,-.03,.20-.10*load):local(.10,.09,.29):local(sign*.15,-.03,.25-.05*load)
    const goal=at(hand).lerp(ready.add(chest),guard)
    if(lead)goal.lerp(local(punch?-.03:sign*.14,punch?.10:.02,punch?.66:.60).add(chest),hit)
    solve(bones[side+'Arm'],bones[side+'ForeArm'],hand,goal,local(sign*(lead&&punch?.45:.6),-1,-.25))
    if(punch)for(const digit of ['Index','Middle','Ring','Pinky'])
      for(let j=1;j<=3;j++)bones[side+'Hand'+digit+j]?.rotateZ(-sign*guard*.94)
  }
}

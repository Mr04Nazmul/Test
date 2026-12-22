import {Vector3,MathUtils} from 'three'
const {sin,cos,PI}=Math
const {smoothstep,clamp,damp}=MathUtils
const tau=2*PI
export function surface(x,z,t){
  return .033*sin(z*.84-t*2.2)+.022*sin(x*1.5+t*1.7)
}

// One breaststroke cycle. The pull leads the frog kick, then the swimmer glides.
export function swimStep(s,dt,demand,velocity,desired,vy){
  const p=s.p
  s.effort=damp(s.effort||0,demand,6,dt)
  const effort=s.effort
  s.stroke=((s.stroke||0)+dt*(.42+.32*effort+.15*desired.length()))%1
  const t=s.stroke
  const pulse=(start,end)=>sin(PI*clamp((t-start)/(end-start),0,1))**2
  const pull=pulse(.04,.45),kick=pulse(.4,.76)
  s.breathLift=pulse(.08,.56)
  const current=new Vector3(p.x>200&&s.depth>3?.15:0,0,.04*sin(p.x*.1+s.t*.6))
  const relative=velocity.clone().sub(current)
  const drag=1.35+.95*relative.length()
  const propulsion=(.26+1.42*pull+2.46*kick)*(1.35+.95*desired.length())
  velocity.addScaledVector(desired,dt*propulsion).addScaledVector(relative,-dt*drag)
  velocity.clampLength(0,2.5)
  const level=surface(p.x,p.z,s.t)
  const rest=level-1.03+.066*s.breathLift+.012*sin(tau*t)
  return clamp(vy+dt*((rest-p.y)*42-10*vy),-1.8,1.3)
}

export function waterPose(s,root,b,solve){
  const pos=bone=>bone.getWorldPosition(new Vector3())
  const q=s.boating?s.boatRotation:root.quaternion
  const vector=(x,y,z)=>new Vector3(x,y,z).applyQuaternion(q)
  const hip=()=>pos(b.Pelvis)
  const weight=s.boating?s.boardBlend:1
  // Just off the boat no stroke has begun yet.
  const stroke=s.stroke||0,lift=s.breathLift||0
  if(s.boating){
    root.quaternion.slerp(q,weight)
    root.position.add(s.seatPoint.clone().sub(hip()).multiplyScalar(weight))
    b.Spine.rotateX(weight*(.11+.18*s.rowReach))
    b.Head.rotateX(-weight*.09)
  }else{
    const roll=.042*sin(tau*stroke)
    b.Spine.rotateZ(roll)
    b.Head.rotateX(-.19*lift)
    const height=surface(s.p.x,s.p.z,s.t)+.12+.094*lift
    root.position.y+=clamp(height-pos(b.Head).y,-.16,.18)
  }
  for(const [k,side] of [['L',1],['R',-1]]){
    const hand=b['Hand'+k],foot=b['Foot'+k]
    let grip,ankle
    if(s.boating){
      grip=s.seatPoint.clone().add(vector(side*.29,.21+.09*s.rowWet,.24+.39*s.rowReach))
      ankle=s.seatPoint.clone().add(vector(side*.185,-.365,.59))
    }else{
      const t=stroke
      const spread=sin(PI*clamp(t/.53,0,1))
      const fold=sin(PI*clamp((t-.19)/.53,0,1))**2
      const sweep=sin(PI*clamp((t-.4)/.43,0,1))**2
      const chest=pos(b.UpperChest)
      grip=chest.add(vector(side*(.09+.55*spread),-.08-.19*spread,.78-.72*spread**2))
      ankle=hip().add(vector(side*(.105+.16*fold+.28*sweep),-.13-.18*sweep,-.85+.48*fold))
    }
    const blend=s.boating?weight:.68
    solve(b['Arm'+k],b['Forearm'+k],hand,pos(hand).lerp(grip,blend),vector(side,-.56,-.34))
    solve(b['Thigh'+k],b['Shin'+k],foot,pos(foot).lerp(ankle,blend),
      s.boating?vector(side*.19,1,.34):vector(side*.65,-1,.08))
  }
  root.updateMatrixWorld(true)
}

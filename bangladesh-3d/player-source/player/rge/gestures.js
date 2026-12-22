import {Vector3,Quaternion,Matrix4,MathUtils} from 'three'
const v=(...a)=>new Vector3(...a)
const pos=b=>b.getWorldPosition(v())
const rot=b=>b.getWorldQuaternion(new Quaternion())
const set=(b,q)=>b.quaternion.copy(rot(b.parent).invert().multiply(q))
function point(b,child,end){
  const start=pos(b)
  set(b,new Quaternion().setFromUnitVectors(pos(child).sub(start).normalize(),end.clone().sub(start).normalize()).multiply(rot(b)))
}
function frame(long,across){
  long.normalize()
  const normal=long.clone().cross(across).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(long,normal.clone().cross(long),normal))
}
// The hand paths on their own, for callers with their own timing.
export function gesturePose(b,model){
  return (t,hair,weight)=>{
    if(t<0||weight<.001)return
    const side=hair?'Left':'Right'
    const arm=b[side+'Arm'],elbow=b[side+'ForeArm'],hand=b[side+'Hand']
    const [middle,index,pinky]=['Middle','Index','Pinky'].map(n=>b[side+'Hand'+n+'1'])
    if(!hand||!middle||!index||!pinky)return
    const smooth=MathUtils.smootherstep
    const reach=smooth(t,0,1.16)*(1-smooth(t,2.12,3.35))
    if(!reach)return
    const turn=rot(model),local=(...a)=>v(...a).applyQuaternion(turn)
    const wave=Math.sin((t-1.16)*12)*smooth(t,1,1.2)*(1-smooth(t,2,2.2))
    const start=pos(arm),mid=pos(elbow),wrist=pos(hand)
    const old=[arm,elbow,hand].map(o=>o.quaternion.clone())
    const basis=frame(pos(middle).sub(wrist),pos(index).sub(pos(pinky)))
    const palm=frame(...(hair?[local(-.48,.88,-.28),local(-.4,0,-1)]:[local(1,-.24,-.16),local(.2,1,0)]))
    const desired=palm.multiply(basis.invert()).multiply(rot(hand))
    const target=hair?pos(b.Head).add(local(.148,.106+.012*wave,.061-.018*wave)):
      pos(b.Spine).add(local(-.112,.045+.017*wave,.181))
    const arc=Math.sin(Math.PI*reach)
    const end=wrist.clone().lerp(target,reach).addScaledVector(hair?local(.088,0,.246):local(.014,0,.122),arc)
    const axis=end.sub(start),a=start.distanceTo(mid),c=mid.distanceTo(wrist)
    const d=MathUtils.clamp(axis.length(),Math.abs(a-c)+.002,a+c-.001)
    axis.normalize()
    const pole=(hair?local(.65,-1,-.65).lerp(local(.75,-.5,1),smooth(reach,.21,1)):local(-1,-.85,.14)).projectOnPlane(axis).normalize()
    const along=(a*a+d*d-c*c)/(2*d)
    const bend=start.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
    const initial=rot(hand)
    point(arm,elbow,bend)
    point(elbow,hand,start.addScaledVector(axis,d))
    if(hair){
      const direction=pos(hand).sub(pos(elbow)).normalize()
      const thumb=direction.clone().cross(local(1,0,0))
      const moving=frame(direction,thumb).multiply(basis).multiply(initial)
      set(hand,moving.slerp(desired,smooth(reach,.8,1)))
    }else{
      set(hand,initial.slerp(desired,reach))
      for(const digit of ["Index","Middle","Ring","Pinky"]){
        const joint=b[side+"Hand"+digit+"2"]
        if(joint)set(joint,new Quaternion().setFromAxisAngle(local(0,1,0),weight*reach*(.19+.11*wave)).multiply(rot(joint)))
      }
    }
    // Keep the palm close to the forearm axis and distribute its roll along
    // the forearm instead of twisting the wrist at the joint.
    const axisFore=pos(hand).sub(pos(elbow)).normalize()
    const fingers=pos(middle).sub(pos(hand)).normalize()
    const angle=fingers.angleTo(axisFore)
    const limit=MathUtils.degToRad(hair?16:14)
    if(angle>limit){
      const correction=new Quaternion().setFromUnitVectors(fingers,axisFore)
      set(hand,new Quaternion().slerp(correction,1-limit/angle).multiply(rot(hand)))
    }
    const final=rot(hand)
    const neutral=rot(elbow).multiply(old[2])
    const delta=final.clone().multiply(neutral.invert())
    if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w)
    const spin=2*Math.atan2(v(delta.x,delta.y,delta.z).dot(axisFore),delta.w)
    const roll=new Quaternion().setFromAxisAngle(axisFore,MathUtils.clamp(spin*.74,-1.15,1.15))
    set(elbow,roll.multiply(rot(elbow)))
    set(hand,final)
    const blend=weight*smooth(reach,0,.36)
    ;[arm,elbow,hand].forEach((o,i)=>o.quaternion.slerp(old[i],1-blend))
  }
}
export function gestures(b,model,random=Math.random){
  const pose=gesturePose(b,model)
  let clock=0,next=1+random()*.6,hair=random()<.5,count=0
  return (dt,standing,weight)=>{
    if(!standing){
      if(weight<.01){clock=0;next=1.5+random()*2;count=0}
    }else clock+=dt
    const t=clock-next
    if(t<0||weight<.001)return
    if(t>3.35){
      next=clock+(count++?6+random()*10:2.1+random()*.6)
      hair=!hair
      return
    }
    pose(t,hair,weight)
  }
}

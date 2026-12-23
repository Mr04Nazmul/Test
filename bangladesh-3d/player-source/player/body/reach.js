// Two-bone solver and helpers for hands that have to arrive somewhere.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
export const pos=b=>b.getWorldPosition(new V())
export const rot=b=>b.getWorldQuaternion(new Q())
export const setRot=(b,q)=>b.quaternion.copy(rot(b.parent).invert().multiply(q))
function aim(b,child,end){
  const p=pos(b)
  const turn=new Q().setFromUnitVectors(pos(child).sub(p).normalize(),end.clone().sub(p).normalize())
  setRot(b,turn.multiply(rot(b)))
}
// Calf meets thigh, forearm meets upper arm: no limb folds further than that.
export const folded=(l,m)=>Math.sqrt(l*l+m*m-1.68*l*m)
export function reach(arm,fore,hand,goal,pole,weight=1){
  if(weight<=.001)return
  const old=[arm.quaternion.clone(),fore.quaternion.clone()]
  const a=pos(arm),b=pos(fore),c=pos(hand)
  const l=a.distanceTo(b),m=b.distanceTo(c),axis=goal.clone().sub(a)
  const d=M.clamp(axis.length(),folded(l,m),(l+m)*.995)
  axis.normalize()
  const along=(l*l+d*d-m*m)/(2*d)
  const side=pole.clone().projectOnPlane(axis).normalize()
  aim(arm,fore,a.clone().addScaledVector(axis,along).addScaledVector(side,Math.sqrt(Math.max(0,l*l-along*along))))
  aim(fore,hand,a.clone().addScaledVector(axis,d))
  if(weight<1){arm.quaternion.slerp(old[0],1-weight);fore.quaternion.slerp(old[1],1-weight)}
}

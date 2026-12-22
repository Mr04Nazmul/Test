// The sole in two parts. Toes bend: while the heel lifts off, the ball of the
// foot and the toes stay flat on the ground and the leg pushes from there.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
const f=new V(),axis=new V(),turn=new Q(),up=new Q()

// Where a point of the sole is now. Those past the joint go with the toes.
export const solePoint=(leg,m,out)=>m.toe
  ?out.copy(m.toe).applyMatrix4(leg.toe.matrixWorld)
  :out.copy(m).applyMatrix4(leg.foot.matrixWorld)

// Call on a standing figure whose leg.markers are known.
export function hingeToes(leg){
  if(!leg.toe)return
  const foot=leg.foot.getWorldPosition(new V()),ball=leg.toe.getWorldPosition(new V())
  const ahead=ball.clone().sub(foot).setY(0).normalize(),p=new V()
  for(const m of leg.markers){
    p.copy(m).applyMatrix4(leg.foot.matrixWorld)
    if(p.clone().sub(ball).dot(ahead)>-.005)m.toe=leg.toe.worldToLocal(p.clone())
  }
  leg.toe.ahead=ahead.applyQuaternion(leg.toe.getWorldQuaternion(new Q()).invert())
}

// Bends the toes back until they are level: k from 0, as they are, to 1.
export function flattenToes(leg,k){
  if(!leg.toe||k<.01)return
  leg.toe.updateWorldMatrix(true,false)
  f.copy(leg.toe.ahead).applyQuaternion(leg.toe.getWorldQuaternion(turn))
  const down=Math.asin(M.clamp(-f.y,-1,1))
  if(down<.01)return
  axis.set(f.z,0,-f.x).normalize()
  leg.toe.parent.getWorldQuaternion(up)
  turn.setFromAxisAngle(axis.applyQuaternion(up.invert()),-Math.min(down,.95)*k)
  leg.toe.quaternion.premultiply(turn)
  leg.toe.updateWorldMatrix(false,true)
}

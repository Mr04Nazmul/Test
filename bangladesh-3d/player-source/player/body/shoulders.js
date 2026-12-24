// On these collar bones the recorded shoulders ride up to the ears as soon as he
// moves. Bring their middle down to where they hang when he stands. The swing of
// a step stays, and so does the way the arms point: the walk itself is not changed.
import {MathUtils as M,Quaternion as Q,Vector3 as V} from 'three'
import {pos,rot,setRot} from './reach.js'
const HANG=-9*Math.PI/180
export function createShoulders(bones){
  const drop=[null,null],axis=new V(),q=new Q()
  return {
    forget(){drop[0]=drop[1]=null},
    update(dt,w,yaw){
      if(w<.002)return this.forget()
      const S=Math.sin(yaw),C=Math.cos(yaw);axis.set(S,0,C)
      ;['Left','Right'].forEach((n,i)=>{
        const s=i?-1:1,collar=bones[n+'Shoulder'],arm=bones[n+'Arm'],d=pos(arm).sub(pos(collar)),held=rot(arm)
        const fall=M.clamp(HANG-Math.atan2(d.y,s*(d.x*C-d.z*S)),-.5,.05)
        drop[i]=drop[i]==null?fall:M.damp(drop[i],fall,2.5,dt)
        setRot(collar,rot(collar).premultiply(q.setFromAxisAngle(axis,s*drop[i]*w)));collar.updateMatrixWorld(true)
        setRot(arm,held);arm.updateMatrixWorld(true)
      })
    }
  }
}

// Joints of the human body for the ragdoll: which way each one bends, how far,
// and how hard the muscles around it can hold a posture.
//
// All body frames line up with the model axes (x left, y up, z front) in a
// loose half-crouch near the middle of every joint's range. A joint's rotation
// is therefore measured from the middle of its range, where the solver's
// angular limits behave evenly in both directions.
import R from '@dimforge/rapier3d-compat'
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
const rad=Math.PI/180,turn=(x,y,z,a)=>new Q().setFromAxisAngle(new V(x,y,z),a*rad)
export const axes=[3,4,5] // RawJointAxis.AngX, AngY, AngZ

// [joint, tip, part, parent]
export const segments=[['Hips','Spine','pelvis'],['Spine','Spine2','spine',0],['Spine2','Neck','chest',1],['Head','HeadTop_End','head',2]]
for(const side of ['Left','Right']){
  const i=segments.length
  segments.push([side+'Arm',side+'ForeArm','upperarm',2],[side+'ForeArm',side+'Hand','lowerarm',i],
    [side+'UpLeg',side+'Leg','thigh',0],[side+'Leg',side+'Foot','calf',i+2],
    [side+'Foot',side+'ToeBase','foot',i+3],[side+'Hand',side+'HandMiddle1','hand',i+1])
}
// Half ranges about x, y and z in degrees, or a hinge with one half range.
export const range={
  spine:[12,16,14],chest:[11,18,15],head:[42,58,30],
  upperarm:[72,66,60],hand:[42,42,42],thigh:[59,34,30],foot:[32,13,15],
  lowerarm:68,calf:66
}
export const middle={lowerarm:73,calf:69,thigh:49,spine:6,chest:5,head:0}
// T-pose limb directions of the left side.
const limb={upperarm:[1,0,0],lowerarm:[1,0,0],hand:[1,0,0],thigh:[0,-1,0],calf:[0,-1,0],foot:[0,0,1]}

// Orientation of each segment, away from the T-pose, in that middle posture.
export function middlePose(){
  const g=[]
  for(const [name,,part,parent] of segments){
    const s=name.startsWith('Right')?-1:1
    const own={pelvis:()=>new Q(),spine:()=>turn(1,0,0,middle.spine),chest:()=>turn(1,0,0,middle.chest),head:()=>turn(1,0,0,-2),
      upperarm:()=>turn(0,1,0,-40*s).multiply(turn(0,0,1,-45*s)),lowerarm:()=>turn(0,-s,0,middle.lowerarm),hand:()=>new Q(),
      thigh:()=>turn(1,0,0,-middle.thigh),calf:()=>turn(1,0,0,middle.calf),foot:()=>turn(1,0,0,12)}[part]()
    g.push(parent===undefined?own:g[parent].clone().multiply(own))
  }
  return g
}
export const limbDirection=(part,s)=>{
  const d=limb[part];return d?new V(d[0]*s,d[1],d[2]):new V(0,1,0)
}
const vector=q=>{ // rotation vector in degrees
  const w=M.clamp(Math.abs(q.w),0,1),a=2*Math.acos(w),n=Math.sqrt(1-w*w),k=(q.w<0?-1:1)*(n>1e-4?a/n:2)/rad
  return [q.x*k,q.y*k,q.z*k]
}
export {vector}

// Where a joint should be held, as angles from the middle of its range.
export function towards(part,s,g,parentG,direction){
  const from=limbDirection(part,s).applyQuaternion(g)
  return vector(new Q().setFromUnitVectors(from,new V(direction[0]*s,direction[1],direction[2]).normalize()))
}
export function link(world,base,body,anchorA,anchorB,part,hinge){
  const data=hinge?R.JointData.revolute(anchorA,anchorB,hinge):R.JointData.spherical(anchorA,anchorB)
  const joint=world.createImpulseJoint(data,base,body,true)
  joint.setContactsEnabled(false)
  const raw=joint.rawSet,h=joint.handle
  return {
    joint,hinge:!!hinge,part,
    // Room beyond the range covers a contact pose that starts outside it.
    limit(lo,hi){
      if(hinge)joint.setLimits(lo[0]*rad,hi[0]*rad)
      else axes.forEach((a,i)=>raw.jointSetLimits(h,a,lo[i]*rad,hi[i]*rad))
    },
    hold(target,stiffness,damping){
      if(hinge)joint.configureMotorPosition(target[0]*rad,stiffness,damping)
      else axes.forEach((a,i)=>raw.jointConfigureMotorPosition(h,a,target[i]*rad,stiffness,damping))
    }
  }
}

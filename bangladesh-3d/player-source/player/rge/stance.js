import {Quaternion,Vector3} from 'three'

// Angles are offsets from the Blue Shirt T-pose in model space.
export function standingPose(model) {
  const bones={},pose=new Map()
  model.traverse(b=>{
    if(b.isBone)bones[b.name.replace(/^mixamorig[:_]?/,'')]=b
  })
  const z=new Vector3(0,0,1),x=new Vector3(1,0,0)
  const turn=(axis,degrees)=>new Quaternion().setFromAxisAngle(axis,degrees*Math.PI/180)
  function offset(name,delta){
    const bone=bones[name]
    if(!bone)return
    const parent=bone.parent.getWorldQuaternion(new Quaternion())
    pose.set(bone.name,parent.clone().invert().multiply(delta).multiply(parent).multiply(bone.quaternion))
  }
  // Keep the ribcage over the pelvis with a soft upper back.
  offset('Spine',turn(x,-1))
  offset('Spine2',turn(x,3))
  offset('Neck',turn(x,2))
  for(const [side,s] of [['Left',1],['Right',-1]]){
    // Each local offset adds to the preceding joint.
    offset(side+'Shoulder',turn(z,-8*s).premultiply(turn(new Vector3(0,1,0),-s*8)))
    offset(side+'Arm',turn(z,-58*s).premultiply(turn(x,4)))
    offset(side+'ForeArm',turn(z,-23*s).premultiply(turn(x,-18)))
    offset(side+'Hand',turn(z,-1*s).premultiply(turn(x,6)))
    for(const [digit,bend] of Object.entries({Index:18,Middle:23,Ring:27,Pinky:30,Thumb:10})){
      for(const [i,scale] of [1,1.25,.55].entries()){
        const curl=turn(z,-s*bend*scale)
        if(digit==='Thumb')curl.premultiply(turn(new Vector3(0,1,0),s*[30,14,16][i]))
        offset(side+'Hand'+digit+(i+1),curl)
      }
    }
  }
  return track=>{
    const name=track.name.split('.')[0]
    const b=bones[name.replace(/^mixamorig[:_]?/,'')]
    if(!b)return
    if(track.name.endsWith('.quaternion'))return (pose.get(name)||b.quaternion).toArray()
    if(track.name.endsWith('.position'))return b.position.toArray()
  }
}

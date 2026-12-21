import {Box3, Quaternion, Vector3} from 'three'

// Drive the new skin from the gameplay rig so interactions still use the
// same IK, physics, and attachment points.
export function attachDrivePlayer(root, driver, skin) {
  const links = [
    ['Pelvis','Spine','Hips','Spine'],
    ['Spine','Chest','Spine','Spine1'],
    ['Chest','UpperChest','Spine1','Spine2'],
    ['UpperChest','Neck','Spine2','Neck'],
    ['Neck','Head','Neck','Head']
  ]
  for (const [suffix, side] of [['L','Left'],['R','Right']]) {
    for (const [from,to,a,b] of [
      ['Arm','Forearm','Arm','ForeArm'], ['Forearm','Hand','ForeArm','Hand'],
      ['Thigh','Shin','UpLeg','Leg'], ['Shin','Foot','Leg','Foot'],
      ['Foot','Toe','Foot','ToeBase']
    ]) links.push([from+suffix,to+suffix,side+a,side+b])
  }
  const target = {}
  skin.traverse(node => {
    if (node.isBone) target[node.name.replace(/^mixamorig:?/, '')] = node
    if (node.isMesh) {
      node.castShadow = node.receiveShadow = true
      node.frustumCulled = false
    }
  })
  const pairs = links.map(([a,b,c,d]) => [driver[a],driver[b],target[c],target[d]])
  if (pairs.some(pair => pair.some(bone => !bone))) throw new Error('Player rig links missing')
  const bounds = new Box3().setFromObject(skin, true)
  const scale = 1.7 / (bounds.max.y-bounds.min.y)
  skin.scale.multiplyScalar(scale)
  skin.position.y = -bounds.min.y * scale
  root.add(skin)
  root.updateMatrixWorld(true)
  const rest = pairs.map(([, , bone]) => bone.quaternion.clone())
  const headRest = target.Head.quaternion.clone()
  const driverHeadRest = driver.Head.quaternion.clone().invert()
  const from = new Vector3(), to = new Vector3(), axis = new Vector3(), delta = new Vector3()
  const restHip = root.worldToLocal(driver.Pelvis.getWorldPosition(new Vector3()))
  const meshHip = root.worldToLocal(target.Hips.getWorldPosition(new Vector3()))
  const rotation = new Quaternion(), parent = new Quaternion()
  root.traverse(node => {
    if (node.isMesh && !skin.getObjectById(node.id)) node.visible = false
  })
  return () => {
    for (let i=0; i<pairs.length; i++) pairs[i][2].quaternion.copy(rest[i])
    root.updateMatrixWorld(true)
    delta.copy(root.worldToLocal(driver.Pelvis.getWorldPosition(from))).sub(restHip).add(meshHip)
    target.Hips.position.copy(target.Hips.parent.worldToLocal(root.localToWorld(delta)))
    for (const [a,b,c,d] of pairs) {
      to.copy(b.getWorldPosition(to)).sub(a.getWorldPosition(from)).normalize()
      axis.copy(d.getWorldPosition(axis)).sub(c.getWorldPosition(from)).normalize()
      rotation.setFromUnitVectors(axis,to)
      c.parent.getWorldQuaternion(parent)
      c.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent))
    }
    target.Head.quaternion.copy(headRest).multiply(rotation.copy(driverHeadRest).multiply(driver.Head.quaternion))
  }
}

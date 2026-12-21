import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {Engine} from './rge/core.js'
import {prepareHumanoid} from './rge/prepare.js'
import {createAnimation} from './rge/animation.js'
import {attachDrivePlayer} from './drive-player.js'

export async function attachRgePlayer(loader,root,bones,solve){
  const hd=new URLSearchParams(location.search).has('hd')
  const mobile='./characters/rge-mobile.glb'
  const {scene:skin,animations}=await (hd
    ? loader.loadAsync('./characters/rge-blue.glb').catch(()=>loader.loadAsync(mobile))
    : loader.loadAsync(mobile))
  skin.name='RGE Blue'
  // Keep the mixer independent of IK writes during village interactions.
  const sample=clone(skin)
  prepareHumanoid(sample,animations)
  const body={speed:0,grounded:true}
  const engine=new Engine()
  const motion=createAnimation(sample,animations,body)
  engine.register('locomotion',{fixedUpdate:dt=>motion.fixedUpdate(dt)})
  motion.fixedUpdate(0)
  const nodes=[],pairs=[]
  sample.traverse(node=>nodes.push(node))
  let index=0
  skin.traverse(node=>{
    const pose=nodes[index++]
    if(node!==skin)pairs.push([node,pose])
  })
  const interact=attachDrivePlayer(root,bones,skin,[],solve)
  const base=skin.position.y
  return (s,dt)=>{
    if(s.short||s.riding||s.pushing||s.boating||s.swim||s.seat||s.action||s.carry||s.sleep||s.fall){
      skin.position.y=base
      interact(s,dt)
      return
    }
    body.speed=s.speed
    body.grounded=!!s.ground
    engine.advance(dt)
    skin.scale.copy(sample.scale)
    // RGE uses capsule center, the village root is at sole height.
    skin.position.y=sample.position.y+.85-.015-.012*motion.weights[1]
    for(const [bone,pose] of pairs){
      bone.position.copy(pose.position)
      bone.scale.copy(pose.scale)
      bone.quaternion.copy(pose.quaternion)
    }
    skin.updateMatrixWorld(true)
  }
}

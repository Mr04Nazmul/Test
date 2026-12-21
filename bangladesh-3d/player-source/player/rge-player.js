import {strikePose} from './contact.js'
import {impact} from './impact.js'
import {Vector3} from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {prepareHumanoid} from './rge/prepare.js'
import {spawnHumanoid} from './rge/motion.js'
import {attachDrivePlayer} from './drive-player.js'

export async function attachRgePlayer(loader,root,bones,solve,scene,ph,s){
  const hd=new URLSearchParams(location.search).has('hd')
  const mobile='./characters/rge-mobile.glb'
  const {scene:skin,animations}=await (hd
    ? loader.loadAsync('./characters/rge-blue.glb').catch(()=>loader.loadAsync(mobile))
    : loader.loadAsync(mobile))
  skin.name='RGE Blue'
  const template=clone(skin)
  prepareHumanoid(template,animations)
  const human=spawnHumanoid(ph.runtime,scene,template,animations,{
    feet:s.p.clone(),character:ph.actor
  })
  human.model.traverse(m=>{
    if(m.isMesh){m.frustumCulled=false;m.castShadow=m.receiveShadow=true}
  })
  const interact=attachDrivePlayer(root,bones,skin,[],solve)
  const player={model:human.group,body:ph.actor.body,player:true,h:1.7,cfg:{mass:68,skinWidth:.015}}
  let enabled=true
  ph.recover=dt=>{
    if(!player.fall)return false
    ph.beforeStep?.(dt)
    ph.runtime.fixedUpdate(dt)
    player.fall.tick(dt)
    player.fall?.pose()
    s.p.copy(human.group.position)
    s.p.y-=.85
    if(!player.fall){
      s.fall=0;s.speed=0;s.ground=true;s.jumpStage=null
      ph.actor.reset(ph.capsule,true)
      human.enable(true)
    }
    return true
  }
  const special=()=>s.short||s.riding||s.pushing||s.boating||s.swim||s.seat||
    s.action||s.carry||s.sleep||s.fall||s.vault||ph.police?.driving
  ph.updateHuman=dt=>{
    if(player.fall)return
    if(s.fall>0&&enabled&&!s.swim&&!s.riding){
      human.group.position.copy(ph.actor.body.translation())
      human.enable(false)
      player.collider=ph.capsule
      impact(player,ph.world,new Vector3(Math.sin(s.angle),-.65,Math.cos(s.angle)).multiplyScalar(Math.min(4,1+s.speed)))
      if(player.fall)return
      human.enable(true)
    }
    const active=!special()
    if(enabled!==active){
      enabled=active
      human.group.position.copy(ph.actor.body.translation())
      human.model.rotation.y=s.angle
      human.group.updateMatrixWorld(true)
      human.enable(enabled)
    }
    if(!enabled)return
    human.fixedUpdate(dt)
    strikePose(human,s,solve)
    s.angle=human.model.rotation.y
  }
  human.model.rotation.y=s.angle
  return {rge:human,syncAppearance(state,dt){
    skin.visible=!player.fall&&!!special()
    human.group.visible=root.visible&&!skin.visible
    if(skin.visible)interact(state,dt)
  }}
}

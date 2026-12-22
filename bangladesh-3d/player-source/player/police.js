import {say} from './touch.js'
import {attachDrivePlayer} from './drive-player.js'
import {solve} from './pose.js'
import kitURL from './patrol.glb?url'
import * as T from 'three'

import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import motion from './motion.glb?url'
import {running} from '../transport/running'
import {station,vehicle} from './precinct'
const V=T.Vector3
export async function police(scene,s,c,ph,man){
 const world=ph.world,setGate=station(scene,world)
 let open=false,angle=0,drive=null
 setGate(0)
 const kit=(await new GLTFLoader().loadAsync(kitURL)).scene
 kit.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.material.side=T.DoubleSide}})
 const clips=(await new GLTFLoader(new T.LoadingManager()).loadAsync(motion)).animations
 const cars=[[102,91,0],[107,92,0]].map(([x,z,yaw],i)=>{
   const car=running(world,'patrol',[x,2.17,z],yaw,ph.surface)
   const model=vehicle(scene,i===1,kit)
   return {...model,car,opening:0,door:false,siren:false,head:false,blink:0}
 })
 // Use the current player's rig only while driving.
 const seated=clone(man.root.children[0])
 const driver=new T.Group()
 driver.add(seated)
 const bones={}
 seated.traverse(b=>{if(b.isBone)bones[b.name]=b})
 const blue=man.root.getObjectByName('RGE Blue')
 const sync=blue&&attachDrivePlayer(driver,bones,clone(blue),[],solve)
 const mixer=new T.AnimationMixer(seated)
 const sit=mixer.clipAction(T.AnimationClip.findByName(clips,'Sit'))
 sit.setLoop(T.LoopOnce);sit.clampWhenFinished=true
 const dist=(x,z)=>Math.hypot(s.p.x-x,s.p.z-z)
 const gateDistance=()=>dist(102,96)
 const ui=document.createElement('div')
 ui.style.cssText='position:fixed;z-index:49;left:50%;transform:translateX(-50%);top:13%;display:flex;justify-content:center;flex-wrap:wrap;gap:4px;max-width:66vw;width:max-content;pointer-events:none'
 ui.className='station-actions'
 document.body.append(ui)
 const status=document.createElement('span')
 status.style.cssText='background:#122038e8;color:#ffe29d;padding:6px 12px;border-radius:20px;font:600 14px system-ui'
 ui.append(status)
 function button(text,fn){
  const el=document.createElement('button')
  el.style.cssText='pointer-events:auto;background:#132638ed;border:1px solid #e6cc88;color:white;border-radius:24px;padding:7px 12px;font:600 14px system-ui'
  el.textContent=text;el.onclick=fn;ui.append(el);return el
 }
 const idle=()=>!s.riding&&!s.boating&&!s.pushing&&!s.action&&!s.seat&&!s.swim
 const closest=()=>cars.find(a=>a.g.position.distanceTo(s.p)<2.65)
 const gate=button('ফটক',()=>{
  if(!idle()||gateDistance()>4)return
  if(open&&(gateDistance()<1.2||cars.some(a=>Math.abs(a.g.position.z-96)<3&&Math.abs(a.g.position.x-102)<3)))return c.tell('ফটক খালি করুন')
  open=!open
 })
 const door=button('দরজা',()=>{
   const a=drive||closest()
   if(a&&Math.abs(a.car.speed)<.35)a.door=!a.door
 })
 let audio,osc,gain
 function sound(){
  if(!window.AudioContext||audio)return
  audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain()
  osc.type='triangle';osc.connect(gain);gain.connect(audio.destination);gain.gain.value=0;osc.start()
 }
 const enter=button('চালান',()=>{
  if(drive){
    if(Math.abs(drive.car.speed)>.3)return c.tell('আগে থামুন')
    const a=drive
    for(const side of [-1,1]){
      const safe=ph.footing(a.g.localToWorld(new V(side*1.52,.12,0)),a.car.body)
      if(!safe)continue
      driver.removeFromParent();s.p.copy(safe);ph.offBoard();ph.place();s.riding=false;drive=null;a.siren=false;a.door=true
      if(gain)gain.gain.value=0
      return
    }
    return c.tell('নামার জায়গা নেই')
  }
  const a=closest()
  if(!a||!idle()||a.opening<.86)return
  drive=a;s.riding=true;sit.reset().play();mixer.update(sit.getClip().duration)
  a.g.add(driver);driver.position.set(-.42,.46,-.04);driver.visible=true
  a.door=false;ph.onBoard(a.car.body,0);sound()
 })
 const siren=button('সাইরেন',()=>{if(drive)drive.siren=!drive.siren})
 const lamp=button('আলো',()=>{if(drive)drive.head=!drive.head})
 const turn=button('সংকেত',()=>{if(drive)drive.blink=drive.blink===0?-1:drive.blink===-1?1:0})
 function tick(dt,input){

  const next=T.MathUtils.damp(angle,open?1.55:0,6,dt)
  if(Math.abs(next-angle)>.00001)setGate(angle=next)
  for(const a of cars){
   const {car}=a,p=car.body.translation(),active=a===drive
   const enabled=active||dist(p.x,p.z)<23
   if(enabled!==car.body.isEnabled())car.body.setEnabled(enabled)
   if(!enabled)continue
   const throttle=active?(a.opening<.1?input.y:0):0
   const stop=Math.abs(throttle)<.05||throttle*car.speed<-.1
   car.step(dt,{power:stop?0:throttle,turn:active?-input.x:0,brake:stop?1:0})
  }
  if(!drive)return false
  mixer.update(dt)
  driver.visible=!s.first
  sync?.(s,dt)
  ph.advanceRide()
  s.p.copy(drive.car.body.translation())
  s.angle=Math.atan2(new V(0,0,1).applyQuaternion(drive.car.body.rotation()).x,new V(0,0,1).applyQuaternion(drive.car.body.rotation()).z)
  const cameraTurn=Math.PI-s.angle-s.yaw
  s.yaw+=Math.atan2(Math.sin(cameraTurn),Math.cos(cameraTurn))*(1-Math.exp(-3*dt))
  return true
 }
 function paint(dt){
  for(const a of cars){
   const {car,g}=a
   g.position.copy(car.body.translation());g.quaternion.copy(car.body.rotation())
   g.visible=dist(g.position.x,g.position.z)<110
   a.opening=T.MathUtils.damp(a.opening,a.door?1:0,7,dt)
   for(const {door,side} of a.doors)door.rotation.y=-side*a.opening*1.13
   for(const {wheel,z,side} of a.wheels){
    const w=car.axles.find(w=>Math.sign(w.x)===side&&Math.sign(w.z)===Math.sign(z))
    wheel.position.y=w.y;wheel.rotation.set(w.spin,z>0?car.steer:0,0,'YXZ')
   }
   for(const l of a.beams)l.intensity=a.head?32:0
   a.lights.head.emissiveIntensity=a.head?3:0
   a.lights.brake.emissiveIntensity=a===drive&&c.input.y<=0?2:0
   for(const side of [-1,1]){
    a.lights['blink'+side].emissiveIntensity=a.blink===side&&Math.sin(s.t*7)>0?3:0
    a.lights['bar'+side].emissiveIntensity=a.siren&&Math.sin(s.t*19)*side>0?5:0
   }
  }
  if(drive&&osc){
    osc.frequency.value=drive.siren?740+245*Math.sin(s.t*6):42+Math.abs(drive.car.speed)*5
    gain.gain.value=s.volume*(drive.siren?.24:.08)
  }
  const a=drive||closest()
  door.hidden=!a||(!drive&&!idle())
  enter.hidden=!drive&&(!idle()||!a||a.opening<.86)
  say(enter,drive?'নামুন':'চালান')
  gate.hidden=!idle()||gateDistance()>4
  say(gate,open?'ফটক বন্ধ':'ফটক খুলুন')
  siren.hidden=turn.hidden=lamp.hidden=!drive
  say(status,drive?Math.round(Math.abs(drive.car.speed)*3.6)+' km/h':'')
  status.hidden=!status.textContent
 }
 return {tick,paint,cars,get driving(){return !!drive}}
}

import {say} from './touch.js'
import kitURL from './patrol.glb?url'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {running} from '../transport/running'
import {station,vehicle} from './precinct'
import {cabin,WIDE} from '../transport/cabin.js'
import {swing} from '../transport/swing.js'
const V=T.Vector3
export async function police(scene,s,c,ph,man){
 const world=ph.world,setGate=station(scene,world)
 let open=false,angle=0
 const seat=cabin(s,ph,man)
 setGate(0)
 const kit=(await new GLTFLoader().loadAsync(kitURL)).scene
 kit.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.material.side=T.DoubleSide}})
 const cars=[[102,91,0],[107,92,0]].map(([x,z,yaw],i)=>{
   const car=running(world,'patrol',[x,2.17,z],yaw,ph.surface)
   const model=vehicle(scene,i===1,kit)
   for(const d of model.doors){d.car=null;d.open=0}
   const a={...model,car,door:false,get opening(){return Math.max(...model.doors.map(d=>d.open))},siren:false,head:false,blink:0}
   for(const d of a.doors)d.car=a
   return a
 })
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
 const round=swing()
 // Near the car: beside it, or within a step or two of either end.
 const apart=a=>{const q=a.g.worldToLocal(s.p.clone());return Math.hypot(Math.max(0,Math.abs(q.x)-.93),Math.max(0,Math.abs(q.z)-2.42),q.y)}
 const closest=()=>cars.filter(a=>apart(a)<1.7).sort((a,b)=>apart(a)-apart(b))[0]
 const driven=()=>seat.driving?seat.car:null
 const gate=button('ফটক',()=>{
  if(!idle()||gateDistance()>4)return
  if(open&&(gateDistance()<1.2||cars.some(a=>Math.abs(a.g.position.z-96)<3&&Math.abs(a.g.position.x-102)<3)))return c.tell('ফটক খালি করুন')
  open=!open
 })
 const door=button('দরজা',()=>{
   const a=driven()||closest()
   if(a&&Math.abs(a.car.speed)<.35)a.door=!a.door
 })
 let audio,osc,gain
 function sound(){
  if(!window.AudioContext||audio)return
  audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain()
  osc.type='triangle';osc.connect(gain);gain.connect(audio.destination);gain.gain.value=0;osc.start()
 }
 const enter=button('চালান',()=>{
  if(seat.state==='going')return seat.enter()
  if(seat.driving){
    const a=seat.car
    if(!seat.ready)return
    if(Math.abs(a.car.speed)>.3)return c.tell('আগে থামুন')
    if(!seat.leave())return c.tell('নামার জায়গা নেই')
    a.siren=false
    return
  }
  const a=closest()
  if(!a||!idle()||Math.abs(a.car.speed)>.35)return
  if(!seat.enter(a))return c.tell('দরজা খোলার জায়গা নেই')
  sound()
 })
 const siren=button('সাইরেন',()=>{const a=driven();if(a)a.siren=!a.siren})
 const lamp=button('আলো',()=>{const a=driven();if(a)a.head=!a.head})
 const turn=button('সংকেত',()=>{const a=driven();if(a)a.blink=a.blink===0?-1:a.blink===-1?1:0})
 function tick(dt,input){
  seat.restore()
  const drive=driven()
  const next=T.MathUtils.damp(angle,open?1.55:0,6,dt)
  if(Math.abs(next-angle)>.00001)setGate(angle=next)
  for(const a of cars){
   const {car}=a,p=car.body.translation(),active=a===drive
   const enabled=active||dist(p.x,p.z)<23
   if(enabled!==car.body.isEnabled())car.body.setEnabled(enabled)
   if(!enabled)continue
   const throttle=active&&seat.ready&&a.opening<.1?input.y:0
   const stop=Math.abs(throttle)<.05||throttle*car.speed<-.1
   car.step(dt,{power:stop?0:throttle,turn:active&&seat.ready?-input.x:0,brake:stop?1:0})
  }
  if(!drive){seat.walk(dt,input);if(!seat.driving)return false}
  ph.advanceRide()
  const done=seat.tick(dt)
  if(done&&done!==true){done.door=false;if(gain)gain.gain.value=0;return true}
  if(seat.state==='in')seat.car.door=false
  round(s,Math.PI-s.angle,dt,3,seat.ready?4:1.7)
  return true
 }
 function paint(dt){
  const drive=driven()
  for(const a of cars){
   const {car,g}=a
   g.position.copy(car.body.translation());g.quaternion.copy(car.body.rotation())
   g.visible=dist(g.position.x,g.position.z)<110
   for(const d of a.doors)if(!seat.controls(d)){
    d.open=T.MathUtils.damp(d.open,a.door?1:0,7,dt)
    d.door.rotation.y=-d.side*d.open*WIDE
   }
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
  if(drive)drive.g.updateMatrixWorld(true)
  seat.paint(dt,c.input)
  if(drive&&osc){
    osc.frequency.value=drive.siren?740+245*Math.sin(s.t*6):42+Math.abs(drive.car.speed)*5
    gain.gain.value=s.volume*(drive.siren?.24:.08)
  }
  const a=drive||closest()
  door.hidden=!a||(drive?!seat.ready||Math.abs(drive.car.speed)>.35:!idle()||seat.state==='going')
  enter.hidden=!drive&&seat.state!=='going'&&(!idle()||!a)
  say(enter,{going:'বাতিল',in:'উঠছেন…',over:'সরছেন…',leaving:'নামছেন…'}[seat.state]||(drive?'নামুন':'চালান'))
  gate.hidden=!idle()||gateDistance()>4
  say(gate,open?'ফটক বন্ধ':'ফটক খুলুন')
  siren.hidden=turn.hidden=lamp.hidden=!drive||!seat.ready
  say(status,drive?Math.round(Math.abs(drive.car.speed)*3.6)+' km/h':'')
  status.hidden=!status.textContent||!seat.ready
 }
 return {tick,paint,cars,seat,get driving(){return seat.driving}}
}

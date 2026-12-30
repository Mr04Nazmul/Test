import {dazed,shaken} from '../transport/accident.js'
import {carBeam} from '../transport/headlight.js'
import {say} from './touch.js'
import * as T from 'three'
import {glide} from './between.js'
import {whole} from '../transport/whole.js'
import {driving} from '../transport/motor/drive.js'
import spots from '../transport/motor/spots.json'
import {load,vehicle} from '../transport/motor/pickup.js'
import {station} from './precinct'
import {cabin,WIDE} from '../transport/cabin.js'
import {swing} from '../transport/swing.js'
const V=T.Vector3
export async function police(scene,s,c,ph,man){
 const world=ph.world,setGate=station(scene,world)
 let open=false,nears=false,slid=0,pace=0
 const seat=cabin(s,ph,man)
 setGate(0)
 const kit=await load()
 const make=(kind,home,kit,covered)=>{
   const [x,z,yaw]=home,car=driving(world,kind,[x,2.17,z],yaw,ph.surface)
   glide(car.body)
   const model=vehicle(scene,covered,kit)
   for(const d of model.doors){d.car=null;d.open=0}
   const a={...model,car,home,civil:kind!=='pickup',door:false,ai:null,want:{},tailWant:0,tailOpen:0,get opening(){return Math.max(...model.doors.map(d=>d.open))},siren:false,head:false,blink:0};a.g.userData.slim=7.5
   for(const d of a.doors)d.car=a
   whole(a.g,()=>!a.ai&&a!==driven()&&a.opening<.02&&a.tailOpen<.02&&!a.siren&&!a.head)
   return a
 }
 const cars=[[102,91,0],[107,92,0]].map((at,i)=>make('pickup',at,kit,i===1))
 // The car of the rich house stands before its gate. It comes when all else is there.
 const rich=spots.find(a=>a[0]==='family')
 if(rich)load(true).then(kit=>{const a=make('family',rich.slice(2),kit,false);a.car.body.setTranslation({x:rich[2],y:-40,z:rich[3]},false);a.car.body.setEnabled(false);a.away=true;a.g.visible=false;cars.push(a);api.family=a}).catch(e=>console.warn('No car',e))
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
 const idle=()=>!s.custody&&!s.riding&&!s.boating&&!s.pushing&&!s.action&&!s.seat&&!s.swim
 const round=swing()
 // Near the car: beside it, or within a step or two of either end.
 const apart=a=>{const q=a.g.worldToLocal(s.p.clone());return Math.hypot(Math.max(0,Math.abs(q.x)-.95),Math.max(0,-3.02-q.z,q.z-2.5),q.y)}
 const closest=()=>cars.filter(a=>(!a.ai||a.civil&&ph.fares?.halted(a))&&!a.away&&apart(a)<1.7).sort((a,b)=>apart(a)-apart(b))[0]
 const driven=()=>seat.driving?seat.car:null
 // Asked to get out: it is braked first, whatever it was doing.
 let out=false
 const enter=button('চালান',()=>{
  if(seat.state==='going')return seat.enter()
  if(seat.driving){
    const a=seat.car
    if(!seat.ready)return
    out=!out;if(out)a.siren=false
    return
  }
  const a=closest()
  if(!a||!idle())return
  // Its driver stands in the road with it: out he goes, and those he drives.
  if(a.ai)ph.fares.yields(a)
  if(Math.abs(a.car.speed)>.35)return
  if(!seat.enter(a))return c.tell('দরজা খোলার জায়গা নেই')
  if(!a.civil)ph.law?.touched(a)
 })
 // The way in is a door among the buttons under his thumb (hud.js).
 const board={on:false,going:false,far:9,door:true,go:()=>enter.click()}
 // Parked with the brake on, two tons do not move for a man who leans on them.
 // Only another vehicle shoves it along.
 const upright=new V()
 function anchor(a,active,dt){
  const b=a.car.body,p=b.translation(),v=b.linvel()
  const rammed=[...cars.filter(o=>o!==a&&(o.ai?.speed>.5||o===driven())).map(o=>o.g.position),...(s.riding&&!seat.driving?[s.p]:[])].some(q=>Math.hypot(q.x-p.x,q.z-p.z)<5.6)
  upright.set(0,1,0).applyQuaternion(b.rotation())
  a.quiet=!active&&!rammed&&!a.ai&&upright.y>.93&&(a.held||Math.hypot(v.x,v.y,v.z)<.12)?(a.quiet||0)+dt:0
  const hold=a.quiet>.7;if(hold!==!!a.held){a.held=hold;b.lockTranslations(hold,true);b.lockRotations(hold,true);if(hold){b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true)}}
 }
 // Back to its place in the yard, when it was left somewhere.
 function garage(a){
  const [hx,hz,hy]=a.home,b=a.car.body;if(a.held){a.held=false;b.lockTranslations(false,true);b.lockRotations(false,true)}a.quiet=0
  b.setTranslation({x:hx,y:2.17,z:hz},true);b.setRotation({x:0,y:Math.sin(hy/2),z:0,w:Math.cos(hy/2)},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);a.siren=a.door=a.head=false;a.taken=false;ph.wreck?.wounds.get(a.car)?.mend()
 }
 // On its side or its roof, those about heave it back on its wheels.
 const top=new V()
 function right(a,dt){
  const b=a.car.body;top.set(0,1,0).applyQuaternion(b.rotation())
  a.over=top.y<.5&&Math.abs(a.car.speed)<1.5?(a.over||0)+dt:top.y>.96?0:a.over||0
  if(a.over<2.5)return
  const n=top.clone().cross(new V(0,1,0));if(n.lengthSq()<1e-3)n.set(0,0,1).applyQuaternion(b.rotation())
  b.setAngvel(n.normalize().multiplyScalar(Math.min(1.6,Math.acos(Math.max(-1,Math.min(1,top.y)))*3)),true)
  const v=b.linvel();b.setLinvel({x:v.x*.9,y:top.y<.8?Math.max(v.y,.5):v.y,z:v.z*.9},true)
  if(top.y>.93)a.over=0
 }
 const siren=button('সাইরেন',()=>{const a=driven();if(a)a.siren=!a.siren})
 const lamp=button('আলো',()=>{const a=driven();if(a)a.head=!a.head})
 const turn=button('সংকেত',()=>{const a=driven();if(a)a.blink=a.blink===0?-1:a.blink===-1?1:0})
 // The hand brake holds the rear wheels alone: on earth the tail comes round.
 let hand=false,horn=false
 const press=(text,set)=>{const b=button(text,null);b.onpointerdown=e=>{try{b.setPointerCapture(e.pointerId)}catch{}set(true)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>set(false);return b}
 const handKey=press('হ্যান্ডব্রেক',a=>hand=a),hornKey=press('হর্ন',a=>horn=a);hornKey.dataset.horn=''
 addEventListener('blur',()=>hand=horn=false)
 addEventListener('keydown',e=>{if(!driven())return;if(e.code==='Space')hand=true;if(e.code==='KeyN')horn=true})
 addEventListener('keyup',e=>{if(e.code==='Space')hand=false;if(e.code==='KeyN')horn=false})
 // Whether a leaf, `k` open, would stand in a car or against somebody in the
 // way in: then the gate waits.
 const spot=new T.Vector3(),back=new T.Quaternion()
 const strikes=k=>{
  if(dist(102,96)>60)return false
  const [from,,z]=setGate.leaf(k),on=q=>Math.abs(q.z-z)<.42&&Math.abs(q.x-102)<2.75&&Math.abs(q.x-102)>from-.36
  if(on(s.p)||ph.residents?.some(a=>a.model&&!a.aboard&&on(a.body.translation())))return true
  return cars.some(({car})=>{const p=car.body.translation();if(Math.hypot(p.x-102,p.z-96)>6)return false
   back.copy(car.body.rotation()).invert()
   for(const side of [-1,1])for(let r=from;r<2.6;r+=.2){spot.set(102+side*r-p.x,0,z-p.z).applyQuaternion(back);if(Math.abs(spot.x)<1.05&&Math.abs(spot.z)<2.78)return true}
   return false})
 }
 // The gate opens of itself for whoever comes up to it, sooner for one on
 // wheels, and shuts behind him. Going by on the road does not open it.
 const last=new V()
 function greet(){
  const l=gateDistance(),yard=s.p.z<96,wheels=s.riding||s.pushing,to=(last.x-s.p.x)*(s.p.x-102)+(last.z-s.p.z)*(s.p.z-96)
  const reach=wheels?yard||to>0?13:5:yard?5.5:4
  if(s.custody||l>40)nears=false
  else if(l<reach)nears=true
  else if(l>(wheels?14:6.5))nears=false
  last.copy(s.p)
 }
 // The gate and the cars nobody of ours sits in.
 function around(dt,drive,input){
  greet()
  // It rolls: gets under way, runs, and slows down before the stop.
  const goal=open||nears?1:0,left=goal-slid
  if(left){
   const want=Math.sign(left)*Math.min(goal?1.35:.75,.05+Math.sqrt(2*2.6*Math.abs(left)))
   pace+=T.MathUtils.clamp(want-pace,-4.5*dt,4.5*dt)
   let next=slid+pace*dt;if((goal-next)*left<=0||Math.abs(goal-next)<.002){next=goal;pace=0}
   if(next<slid&&strikes(next))pace=0;else setGate(slid=next)
  }
  for(const a of cars){
   if(a.ai)continue
   // Before its gate once there is ground for it, and seen from no nearer than that.
   if(a.away){if(dist(a.home[0],a.home[1])>21)continue;const f=ph.footing(new V(a.home[0],2.15,a.home[1]),a.car.body);if(!f)continue;garage(a);a.car.body.setTranslation({x:a.home[0],y:f.y+.03,z:a.home[1]},true);a.away=false}
   const {car}=a,p=car.body.translation(),active=a===drive
   const enabled=active||dist(p.x,p.z)<23
   if(enabled!==car.body.isEnabled())car.body.setEnabled(enabled)
   if(!enabled)continue
   const throttle=active&&seat.ready&&!out&&a.opening<.1?input.y:0
   car.running=active&&seat.ready&&!(stalled>0)
   // Against the way it rolls the pedal is the brake; let go, it rolls out on the engine.
   const against=throttle*car.speed<-.3,idle=Math.abs(throttle)<.05
   car.step(dt,{power:against||idle?0:throttle,turn:active&&seat.ready?-input.x:0,
    brake:!active||!seat.ready||out||a.opening>.1||input.brake>0?1:against?Math.min(1,Math.abs(throttle)+.1):idle&&Math.abs(car.speed)<1.2?.5:0,
    hand:active&&seat.ready&&(hand||input.hand)?1:0,wet:!!s.wetGround})
   if(active){ph.wreck?.through(car,dt);ph.wreck?.tyres(car,dt)}
   right(a,dt);anchor(a,active,dt)
  }
 }
 let bumped=0,stalled=0
 function tick(dt,input){
  seat.restore()
  const drive=driven()
  if(drive&&dazed(s))input={x:0,y:0}
  const had=drive&&new T.Vector3().copy(drive.car.body.linvel())
  around(dt,drive,input)
  if(!drive){seat.walk(dt,input);if(seat.driving){if(seat.car.civil)ph.fares?.robbed(seat.car);else ph.law?.theft(seat.car)}if(!seat.driving)return false}
  ph.advanceRide()
  // The belt and the wheel hold him, but he feels it.
  bumped=Math.max(0,bumped-dt)
  if(drive&&seat.ready&&!bumped){const jolt=had.clone().sub(drive.car.body.linvel()).setY(0).length();if(jolt>1.6)ph.wreck?.blow(drive.car,drive.g,had);if(jolt>1.2){bumped=.45;if(shaken(s,jolt,true))ph.temper?.wreck?.(jolt)}
   if(drive.car.whole<.1&&!(stalled>0))stalled=3}
  if(stalled>0&&(stalled-=dt)<=0&&drive)drive.car.whole=Math.max(.16,drive.car.whole)
  if(!drive)out=false
  else if(out&&seat.ready&&Math.abs(drive.car.speed)<.3&&seat.leave())out=false
  const done=seat.tick(dt)
  if(done&&done!==true){done.door=false;return true}
  if(seat.state==='in')seat.car.door=false
  round(s,Math.PI-s.angle,dt,3,seat.ready?5:2.2)
  return true
 }
 function paint(dt){
  const drive=driven()
  for(const a of cars){
   const {car,g}=a
   g.position.copy(car.body.translation());g.quaternion.copy(car.body.rotation())
   g.visible=!a.away&&dist(g.position.x,g.position.z)<(a.ai?190:110)
   for(const d of a.doors)if(!seat.controls(d)){
    d.open=T.MathUtils.damp(d.open,a.door||a.want[d.side]?1:0,7,dt)
    d.door.rotation.y=-d.side*d.open*WIDE
   }
   for(const {wheel,z,side} of a.wheels){
    const w=car.axles.find(w=>Math.sign(w.x)===side&&Math.sign(w.z)===Math.sign(z))
    wheel.position.y=w.y;wheel.rotation.set(w.spin,z>0?(a.ai||car).steer:0,0,'YXZ')
   }
   // The door in the tail, and the steps that fold down when it opens.
   a.tailOpen=T.MathUtils.damp(a.tailOpen,a.tailWant,5,dt);a.tail.rotation.y=-a.tailOpen*1.95;a.steps.rotation.x=(1-a.tailOpen)*2.05;a.steps.visible=a.tailOpen>.02
   const L=a.lights,set=(l,k)=>{if(l)l.emissiveIntensity=l.userData.broken?0:k}
   set(L.head,a.head?3:0)
   set(L.brake,a===drive&&(car.braking>.08||hand||c.input.hand)?3:a.ai&&a.ai.speed<.4?2:a.head?.6:0)
   for(const side of [-1,1]){
    set(L['blink'+side],a.blink===side&&Math.sin(s.t*7)>0?3:0)
    set(L['bar'+side],a.siren&&Math.sin(s.t*19)*side>0?5:0)
   }
  }
  carBeam(cars,s.p)
  if(drive)drive.g.updateMatrixWorld(true)
  seat.paint(dt,c.input)
  const a=drive||closest()
  board.on=!drive&&(seat.state==='going'||idle()&&!!a);board.going=seat.state==='going';board.far=a?apart(a):9
  enter.hidden=!drive
  say(enter,{going:'বাতিল',in:'উঠছেন…',over:'সরছেন…',leaving:'নামছেন…'}[seat.state]||(drive?out?'থামছে…':'নামুন':'চালান'))
  siren.hidden=!drive||!seat.ready||drive.civil
  turn.hidden=lamp.hidden=hornKey.hidden=!drive||!seat.ready;handKey.hidden=true
  if(drive)s.horn=horn||!!c.input.horn
  say(status,drive?Math.round(Math.abs(drive.car.speed)*3.6)+' km/h · '+(drive.car.gear<0?'R':Math.abs(drive.car.speed)<.3&&drive.car.gas<.05?'N':drive.car.gear):'')
  status.hidden=!status.textContent||!seat.ready
 }
 const api={garage,board,tick,around,paint,cars,seat,ui,cell:setGate.cell,gate(on){open=on},get gateOpen(){return slid>.8},get driving(){return seat.driving}}
 return api
}

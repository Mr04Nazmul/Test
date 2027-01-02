import {shared} from '../lean.js'
import {shelters} from './shelter.js'
import {asides} from './aside.js'
import {instinct} from './instinct.js'
import {melee} from './melee.js'
import {danger} from './danger'
import {attention} from './attention.js'
import {wrecks} from '../transport/wreck.js'
import {runover} from './runover'
import {voices} from './voice'
import {brain} from './brain.js'
import {memory} from './memory.js'
import {folk} from './npc/brain/index.js'
import {clock} from './school/clock.js'
import {sayings} from './said.js'
import {chatter} from './chatter'
import {beam} from '../transport/headlight.js'
import {onRoad} from './school/plan.js'
import {ways} from './ways.js'
import {tread,walkIn,nobody,springBack,wader} from '../real.js'
import {brush,taken} from '../rural.js'
import {life} from './life'
import {villagers} from './villagers'
import {overview} from "./overview"
import {profile as cfg} from './profile'
import * as T from 'three'
import {actor} from './pose'
import {physics} from './physics'
import {state,controller,cartMode,vehicle} from './controller'
import {hud} from './hud'
import {soundscape} from './soundscape'
import {schoolLife} from './school/index.js'
import {second,setSecond,skies,shower,gloomy,raining,stormy} from '../sky.js'
import {roofs} from '../rainfall.js'
import {height,bank} from '../world.js'
import {sight} from '../sight.js'
import {lost} from './npc/brain/lost.js'
import {manners} from './face/manner.js'
import {blocking} from './blocking.js'
import {sentry} from './sidearms.js'
import {roadLevel} from './school/road.js'
import {mansion} from './politics/mansion.js'
const V=T.Vector3,Y=new V(0,1,0)
function props(scene,man,s,c){
 const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:.66})
 const wood=mat(0x865332),dark=mat(0x5d331d),tin=mat(0xa3b2ac,.57),green=mat(0x589729),white=mat(0xffebbf),blue=mat(0x477fa9)
 function make(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const box=(p,m,x,y,z,w,h,d)=>make(p,new T.BoxGeometry(w,h,d),m,x,y,z)
 scene.add(beam,beam.target)
const crate=new T.Group();scene.add(crate)
 const grain=shared(new T.TextureLoader().load('./village/wood.jpg'),'./village/wood.jpg unturned');grain.flipY=false;grain.anisotropy=4;grain.colorSpace=T.SRGBColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping
 const slat=mat(0xc9b9a2),batten=mat(0x9a8872);slat.map=batten.map=grain;slat.roughness=batten.roughness=.92
 for(let i=0;i<5;i++)box(crate,slat,0,-.166+i*.083,0,.46,.078,.46)
 for(let x of [-.174,.174])box(crate,batten,x,0,0,.052,.429,.47)
 const litter=new T.Group();scene.add(litter);litter.position.set(-28.9,2.149,99)
 const blade=new T.CircleGeometry(.063,8)
 for(let i=0;i<22;i++){
  const l=make(litter,blade,i%3?wood:dark,Math.sin(i*3.6)*.39,.001*i,Math.cos(i*2)*.28)
  l.scale.y=.42;l.rotation.set(-1.54,0,i*1.94)
 }
 const plot=new T.Group();plot.position.copy(c.patch);scene.add(plot)
 const rows=[],stems=[]
 for(let i=0;i<4;i++){
  let z=(i-1.5)*.265
  rows.push(box(plot,dark,0,.009,z,1.43,.064,.245))
  for(let j=0;j<6;j++){
   const leaf=new T.Group();plot.add(leaf);leaf.position.set((j-2.5)*.217,.04,z)
   for(let a of [-1,0,1]){let o=make(leaf,new T.SphereGeometry(1,7,6),green,.04*a,.11,0);o.scale.set(.035,.144,.019);o.rotation.z=-.48*a}
   stems.push(leaf)
  }
 }
 const tools={}
 function prop(ids,left=false){
  let g=new T.Group();g.visible=false;tools[ids]=g
  man.bones[left?'HandL':'HandR'].add(g);g.position.y=.07
  return g
 }
 const shaft=(p,r,x,y,z,h)=>make(p,new T.CylinderGeometry(r*.94,r,h,14),wood,x,y,z)
 const hoe=prop('hoe harvest');shaft(hoe,.0155,0,.118,0,.79);hoe.userData.held={is:'rod',r:.0152,at:[0,.02,0],tilt:.42};hoe.userData.second={at:[0,-.215,0],r:.0155};box(hoe,tin,0,.494,.064,.14,.026,.14)
 const bottle=prop('water');bottle.userData.held={is:'rod',r:.0338,h:.095,at:[0,.005,0]};make(bottle,new T.CylinderGeometry(.032,.035,.19,16),blue);make(bottle,new T.CylinderGeometry(.021,.027,.046),white,0,.11)
 const cup=prop('tea');cup.userData.held={is:'cup',r0:.029,r1:.043,h:.046,at:[0,0,0]};make(cup,new T.CylinderGeometry(.043,.029,.092,18),white)
 const rice=prop('rice',true);rice.userData.held={is:'rod',r:.104,h:.0105,on:true,along:.028,aside:0,thumb:'side'};make(rice,new T.CylinderGeometry(.116,.096,.021,24),tin);const portion=make(rice,new T.SphereGeometry(.087,16,10),white,0,.016)
 const fruit=prop('fruit');fruit.userData.held={is:'ball',r:.045};make(fruit,new T.SphereGeometry(.045,24,16),green)
 const rod=prop('fish');rod.userData.held={is:'rod',r:.0098,at:[0,.06,0],tilt:.5};rod.userData.second={at:[0,-.10,0],r:.0098};make(rod,new T.CylinderGeometry(.0035,.0105,1.92,10),wood,0,.8,0)
 const phone=prop('phone');phone.userData.held={is:'box',x:.04,y:.0785,z:.006,e:.003,tilt:.35,along:.018,aside:.004,thumb:'side'};box(phone,tin,0,0,0,.08,.157,.012)
 const book=prop('read');book.userData.held={is:'box',x:.12,y:.09,z:.0135,e:.002,tilt:Math.PI/2,along:.052,aside:0,tip:0};box(book,white,0,0,0,.24,.18,.027)
 const can=prop('waterCrop');make(can,new T.CylinderGeometry(.09,.094,.18),tin);box(can,tin,0,.015,.13,.041,.044,.135)
 const broom=prop('sweep');broom.userData.held={is:'rod',r:.0135,at:[0,-.10,0],tilt:.42};broom.userData.second={at:[0,-.42,0],r:.0135};shaft(broom,.0138,0,0,0,1.23);make(broom,new T.CylinderGeometry(.026,.13,.32),wood,0,.68)
 return ()=>{
  crate.position.copy(c.body.translation())
  if(s.carry)crate.position.copy(s.p).add(new V(0,1,.38).applyAxisAngle(Y,s.angle))
  litter.visible=!s.swept
  for(let r of rows)r.position.y=s.plot?.027:0
  for(let leaf of stems)leaf.scale.setScalar([0,0,.43,1][s.plot])
  for(let [ids,g] of Object.entries(tools))g.visible=ids.split(' ').includes(s.action?.id)
  portion.scale.y=.4*(1-(s.action?.id==='rice'?s.action.elapsed/s.action.duration:0))
 }
}
const eye_=new T.Vector3(),way_=new T.Vector3()
// All who live here, whoever draws them, are one people with one kind of mind.
const everybody=(s,ph)=>folk({time:second,hour:()=>clock(second()),saved:s.folk,
 dark:()=>{const h=clock(second())%24;return h<5.7||h>18.7},
 // Can the one see the other from there: no wall between their heads.
 sight:(p,q)=>{const y=(p.y??q.y??s.p.y)+1.45,dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l<1.2)return true;const u=dx/l,v=dz/l,hit=ph.cast(eye_.set(p.x,y,p.z),way_.set(u,0,v),l-.6)
  // What is right at his eyes is his own body: the ray begins again before it.
  return !hit||hit.timeOfImpact<.34&&l>1.4&&!ph.cast(eye_.set(p.x+u*.36,y,p.z+v*.36),way_.set(u,0,v),l-.96)},
 // What is told of him who plays changes how they meet him.
 believed:(w,i,e)=>{if(e.who==='player')ph.memory?.told(w.id,i.kind,e.sure)},me:()=>s.p,sources:()=>{
 const o=s.school,v=ph.village,S=ph.politics?.S
 return [v?.people,o?.ready&&o.people,o?.ready&&o.sellers,o?.ready&&o.ricks,o?.guests?.filter(p=>!p.mind?.traits),o?.strays,ph.residents?.filter(a=>!a.mind_),ph.staff&&[...ph.staff.values()],S?.list].filter(Boolean)}})
const sole=new T.Vector3(),soles=[{x:0,z:0,up:9},{x:0,z:0,up:9}]
export async function start({scene,cam,canvas,bank,renderer}){
 const s=state(),manor=mansion(scene)
 const ph=await physics(scene,s.p)
 const man=await actor(scene,ph,s)
 scene.add(man.root)
 const c=controller(s,ph,bank),ui=hud(s,c,canvas),display=props(scene,man,s,c)
 s.voice=voices(s,c.a.world);ph.danger=danger(s,ph);ph.attention=attention(s);ph.runover=runover(s,ph,(x,z)=>ph.floor(new T.Vector3(x,s.p.y+.7,z),.9,3.4)?.y??ph.floor(new T.Vector3(x,3.2,z),.5,4)?.y??s.p.y)
 ph.wreck=wrecks(scene,ph,s);ph.memory=memory(s,ph);ph.sky={shower,gloomy,raining,stormy};ph.folk=everybody(s,ph);s.folk=ph.folk.record;ph.level=(x,z)=>Math.max(height(x,z),roadLevel(x,z)??-9);lost(ph.folk,{ph,s});ph.manner=manners({ph,s,me:{on:true},now:()=>ph.folk.age});ph.brain=brain({s,ph,cam});ph.said=sayings(()=>s.voice.clock,(k,l)=>!!s.voice.file(k,l))
 const people=villagers(scene,ph,s,c.tell,id=>c.a.play(id==='shove'?'cloth':id),cam,second)
 ph.beforeStep=people.tick;ph.residents=people.residents;ph.people=people
 if(cartMode)ph.transport=await (await import('../transport/cart')).manual(scene,s,ph,man,vehicle)
 if(ph.transport)ph.transport.afar=(await import('../transport/afar')).afar(scene,ph.transport.list,(x,z)=>Math.max(height(x,z),roadLevel(x,z)))
 if(cartMode)ph.boats=(await import('../transport/boats')).boats(scene,ph,s,man)
 const orbit=overview(cam,s,ui),duel=melee(s,ph,cam)
 c.life=life(scene,cam,canvas,s,c,man,bank,ph)
 ph.police=await (await import("./police")).police(scene,s,c,ph,man)
 // What stands beside him to get into or onto; on the way there, a way back.
 c.board=()=>{const l=[ph.police.board,ph.transport?.board,ph.fares?.board].filter(Boolean);return l.find(b=>b.going)||l.filter(b=>b.on).sort((a,b)=>a.far-b.far)[0]||null}
 // The school: its students, their homes and the way between them.
 const school=s.school=schoolLife({renderer,residents:people.residents,scene,ph,s,cam,tell:c.tell,now:second,height,road:roadLevel,sound:id=>c.a.play(id==='shove'?'cloth':id),tier:window.terrainQuality?.current??1})
 school.set=setSecond
 ph.chatter=chatter(s,ph,{people,school,shops:c.life.tasks.shop});const self=instinct(s,ph,c)
 school.load().catch(e=>console.warn('No school today',e))
 // The map for all who have to find their way. What the station and other places
 // put up by themselves is on it too, but for doors and gates, which move.
 {const land=(x,z)=>Math.max(height(x,z),roadLevel(x,z)),more=[]
  ph.world.forEachCollider(c=>{const p=c.translation(),h=c.halfExtents?.();if(h&&(!c.parent()||c.parent().userData?.fixture)&&!ph.surface(c)&&!(Math.abs(p.z-96)<1.6&&Math.abs(p.x-102)<2.7&&h.y>.5)&&!(Math.abs(p.z-83.6)<.3&&Math.abs(p.x-105.9)<.6))more.push({pos:p,size:{x:h.x*2,y:h.y*2,z:h.z*2},q:c.rotation()})})
  ph.ways=ways(ph.boxes().concat(more),land);roofs.at=ph.roof;roofs.ground=land;onRoad(0,0);ph.onRoad=onRoad;ph.aside=asides(ph);ph.shelter=shelters(ph,s)}
 ph.law=(await import('./law.js')).law({scene,s,c,ph,man,people,bank,police:ph.police,cam,school,ground:(x,z)=>Math.max(height(x,z),roadLevel(x,z))})
 // Those who live round the mosques, and their day.
 const w=c.a.world,village=(await import('./village/index.js')).villageLife({scene,ph,s,cam,tell:c.tell,now:second,height,road:roadLevel,school,sound:{get ctx(){return w.out?.context},get master(){return w.out},once:w.once},night:()=>c.life.night(),tier:window.terrainQuality?.current??1});ph.village=village
 const visit=ph.visit=(await import('./village/visit.js')).visits({scene,ph,s,cam,man,village,school,now:second,tell:c.tell})
 const fares_=ph.fares=(await import('./village/fares.js')).fares({scene,ph,s,cam,school,height,road:roadLevel,night:()=>c.life.night(),tier:window.terrainQuality?.current??1})
 const politics=ph.politics=await (await import('./politics/index.js')).politics({scene,ph,s,c,cam,ui,man,people,school,village,fares:fares_,manor,now:second,setNow:setSecond,ground:(x,z)=>Math.max(height(x,z),roadLevel(x,z)),tier:window.terrainQuality?.current??1})
 const air=soundscape(s,c,ph,cam)
 const trail=new V();let trailing=false
 // Two views: through his eyes, and from behind at one distance. Only a wall, a
 // roof or a door brings the second one nearer.
 const BACK=3.6,LONG={rickshaw:5.6,van:5,roadster:4.2}
 const seen={how:'',at:new V(),off:new V()}
 // tight: 0 in the open, 1 with a wall right behind him; hand: the shoulder it looks over.
 let tight=0,hand=1,swap=1;const shoulder=new V(),tip_=new V()
 let d=BACK,tall=1.02,stand,veil=0,least=-1.2,low=0,rise=0,lift=0,hidden=false,crest=0
 let veiling=false,cut=0,bob=null;const hides=blocking(ph,s,cam)
 const look_=new V()
 const armed=sentry(scene)
 const veils=(x,y,z)=>{
  const c=cam.position
  // The lens is not to be in anybody, however near it is to him.
  if(!s.first&&!s.visit&&c.y>y-.1&&c.y<y+1.95&&Math.hypot(x-c.x,z-c.z)<.46)return true
  if(!veiling||c.y<y-.2||c.y>y+(cut>.3?4:2.3))return false
  look_.copy(s.p).sub(c);const l=Math.hypot(look_.x,look_.z)||1,ux=look_.x/l,uz=look_.z/l,dx=x-c.x,dz=z-c.z,f=dx*ux+dz*uz
  // What is cut off before a wall would show him in slices.
  if(cut>.3&&f>-.5&&f<cut+.55)return true
  return f>-.35&&f<Math.min(1.25,l-.7)&&Math.abs(dx*uz-dz*ux)<.42+.2*Math.max(0,f)
 }
 s.veils=veils
 // Bent over him, somebody's head is not over his feet.
 const leans=a=>{const p=a.model.position,c=cam.position,b=a.rig?.bones.Head
  return !!b&&!s.first&&!s.visit&&Math.hypot(p.x-c.x,p.z-c.z)<1.6&&look_.setFromMatrixPosition(b.matrixWorld).distanceTo(c)<(a.veiled?.4:.34)}
 // What he has in his hands, for the arrows and pedals.
 function wheel(){
  if(s.custody)return null
  if(s.pushing&&ph.transport?.id==='tiller')return ph.transport.grip===1?{kind:'tiller',speed:ph.transport.cart.speed}:null
  if(ph.police.driving)return ph.police.seat.ready?{kind:'car',speed:ph.police.seat.car.car.speed}:null
  const r=s.riding&&ph.transport?.ride;if(!r)return null
  const m=r.metrics;return m.state==='ride'||m.state==='braking'?{kind:r.motor?'motor':'cycle',speed:ph.transport.cart.speed}:null
 }
 let seated=null
 function update(dt,manual=false){
  if(s.stop){s.stop.t-=dt;const k=s.stop.k;if(s.stop.t<=0)s.stop=null;dt*=k}
  if(orbit(dt)){sight.value.x=0;politics.update(dt);school.update(dt);village.update(dt);return}
  if(!manual)ui.read(dt)
  ph.danger.tick(dt);ph.attention.tick(dt)
  // Drawn between the last two steps of the world, so that it glides.
  seated?.();seated=null
  skies(dt);ph.shelter.tick();{const g=gloomy();taken.value+=Math.max(-dt/80,Math.min(dt/24,(g>.3?1:0)-taken.value))}
  ph.folk.tick(dt)
  const part=c.update(dt);c.glass.show(manual?1:part)
  people.update(dt);duel(dt)
  armed.paint(ph.law?.guard,s.p,dt)
  ph.transport?.restore()
  man.update(s,dt,s.riding||s.boating||s.swim?null:ph.floor);display();c.life.update(dt);ph.police.paint(dt);seated=ph.law.present();air(dt)
  ph.transport?.paint();ph.boats?.paint();fares_.paint();ph.wreck.tick(dt)
  // Grass gives way to him and to wheels, and the water shows his legs.
  springBack(dt,s.p.x,s.p.z)
  if(s.boating||s.riding||ph.police.driving)nobody()
  else{
   const b=man.rge?.group?.visible!==false&&man.rge?.bones||man.bones,go=Math.hypot(s.motionX||0,s.motionZ||0)
   for(const [i,f] of [b.LeftFoot||b.FootL,b.RightFoot||b.FootR].entries())if(f){f.getWorldPosition(sole);const o=soles[i];o.x=sole.x;o.z=sole.z;o.up=sole.y-s.p.y}
   walkIn(s.p.x,s.p.z,go>.1?s.motionX/go:Math.sin(man.root.rotation.y),go>.1?s.motionZ/go:Math.cos(man.root.rotation.y),go,soles)
  }
  for(const p of village.people||[])if(!p.hid&&p.px!==undefined)tread(p,p.px,p.pz,.2,.85)
  for(const a of people.residents){const m=a.model;if(m?.visible!==false&&m?.position)tread(a,m.position.x,m.position.z,.2,.85)}
  for(const b of c.life.herd.animals)if(!b.fly)tread(b,b.x,b.z,b.kind==='cattle'?.42:b.kind==='hen'?.1:.2,b.kind==='hen'?.5:.85)
  brush(s.p.x,s.p.y,s.p.z,s.motionX||0,s.motionZ||0)
  const deep=!s.boating&&!s.riding&&(s.swim||s.p.y<-.03)
  // One bad number here and the whole surface would be gone.
  {const w=wader.value.w||0,k=Number.isFinite(dt)?dt*4:0;if(Number.isFinite(s.p.x+s.p.y+s.p.z))wader.value.set(s.p.x,s.p.z,s.p.y,T.MathUtils.clamp(deep?w+k:w-k,0,1))}
  const wheels=s.riding||s.pushing?ph.transport?.cart?.body:ph.police.driving?ph.police.seat.car?.car.body:null
  if(wheels){
   const o=wheels.translation(),f=new V(0,0,1).applyQuaternion(wheels.rotation()),wide=ph.police.driving?1.15:['roadster','commuter','naked','sport'].includes(ph.transport.id)?.42:.85
   for(const [i,k] of [wide>1?1.5:.6,wide>1?-1.5:-.75].entries())tread('wheel'+i,o.x+f.x*k,o.z+f.z*k,wide*.8,1)
  }
  s.drive=wheel()
  const yaw=s.yaw+(s.look?Math.PI:0)
  const drives=ph.police.driving,height=s.boating?1.48:s.swim?1.35:s.riding?s.first&&!drives?1.62:1.15:s.sleep?.21:s.seat?.76:s.short?.96:s.first?1.56:1.02
  // Getting on or into something the view rises and draws back with him.
  tall=s.first||!(dt>0)?height:T.MathUtils.damp(tall,height,7,dt)
  const focus=s.p.clone().add(new V(0,tall,0))
  if(s.first&&drives)focus.copy(ph.police.seat.eyes)
  const engine=!drives&&ph.transport?.ride?.motor
  if(s.first&&engine&&engine.ride.eyes.lengthSq())focus.copy(engine.ride.eyes)
  // Through his eyes there is no jump either when he changes from walking to
  // riding, rowing or driving: what is left over fades out.
  const how=s.first?drives?'car':s.boating?'boat':s.riding?'ride':s.swim?'swim':'foot':''
  if(how&&seen.how&&how!==seen.how&&seen.at.distanceTo(focus)<1.6)seen.off.add(seen.at).sub(focus)
  if(!how)seen.off.set(0,0,0)
  seen.how=how;seen.at.copy(focus);seen.off.multiplyScalar(Math.exp(-5*dt));focus.add(seen.off)
  // The camera has weight: he moves off first and it follows, and it swings
  // on a little when he stops. Jumps of place are not followed.
  if(!s.first&&!s.riding&&!s.boating&&!s.swim&&!ph.police.driving&&!s.vault){
   if(!trailing||trail.distanceTo(s.p)>1.6)trail.copy(s.p)
   trail.x=T.MathUtils.damp(trail.x,s.p.x,7.5,dt);trail.z=T.MathUtils.damp(trail.z,s.p.z,7.5,dt)
   trail.y=T.MathUtils.damp(trail.y,s.p.y,14,dt);trailing=true
   // Only sideways and up: along the view it would come nearer as he stops.
   const lag=trail.clone().sub(s.p),along=lag.x*-Math.sin(yaw)+lag.z*Math.cos(yaw)
   lag.x+=Math.sin(yaw)*along;lag.z-=Math.cos(yaw)*along
   focus.add(lag)
  }else trailing=false
  // Look lower while sitting. In a fall s.p already follows the body.
  low=T.MathUtils.damp(low,s.first?0:s.seated==='lie'?.3:s.seated==='sit'?.42:0,4,dt)
  // Sitting or lying his eyes are where the head is.
  if(s.first&&s.rest&&man.rge){const e=man.rge.bones.Head.getWorldPosition(new V());e.y+=.09;focus.lerp(e,1)}
  focus.y-=low
  // Over a rough road the machine shakes, the view does not.
  if(!s.first&&(s.riding||drives||s.custody==='ride')){
   if(bob===null||Math.abs(bob-s.p.y)>.9||!(dt>0))bob=s.p.y
   bob=T.MathUtils.clamp(T.MathUtils.damp(bob,s.p.y,6,dt),s.p.y-.3,s.p.y+.3);focus.y+=bob-s.p.y
  }else bob=null
  // Going over something, look at the body above it and not into the wall.
  // Afterwards stay up there for as long as the wall would hide him.
  const w=s.vault;if(w)crest=w.start.y+w.h+.38
  const wanted=!s.first&&(w||hidden)?T.MathUtils.clamp(crest-focus.y,0,1.1):0
  rise=T.MathUtils.damp(rise,wanted,wanted>rise?(w&&w.time/w.span<.4?9:30):3,dt)
  focus.y+=rise
  const back=BACK*(cam.aspect<1?1.28:1),away=s.boating?7:s.custody==='ride'?5.8:drives?T.MathUtils.lerp(back,7,ph.police.seat.view):engine?T.MathUtils.lerp(back,(({cng:6.2,easybike:6.2,porag:5.8,tractor:7.4})[engine.id]??4.9)*(back/BACK),engine.ride.view):s.riding&&LONG[ph.transport?.id]?LONG[ph.transport.id]*(back/BACK):back
  stand=T.MathUtils.damp(stand??away,away,drives?12:3.2,dt)
  const range=s.first?.005:stand
  // Looking up, the camera stops above the ground and only its head tilts back.
  const floor=s.first?null:s.boating?.48:s.swim?.19:null
  least=floor!==null?T.MathUtils.damp(Math.max(least,Math.min(s.pitch,floor)),floor,2.6,dt):!s.first&&least>s.pitch+.002?T.MathUtils.damp(least,s.pitch,2.6,dt):-1.2
  const wish=Math.max(least,s.pitch)
  const aim=s.first?wish:Math.max(wish,Math.asin(T.MathUtils.clamp((.34-(focus.y-s.p.y))/range,-1,1)))
  const dir=new V(),look=(pitch,from=focus)=>{
   dir.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
   const own=s.pushing?ph.transport?.cart?.body:null
   let hit=ph.cast(from,dir,range+.18,own,true)
   // A post or a trunk passing through the view is no wall: stay where we are.
   if(hit&&hit.timeOfImpact>.6&&hit.timeOfImpact<range-.3){
    const side=new V(Math.cos(yaw)*.24,0,Math.sin(yaw)*.24)
    if(![1,-1].some(k=>ph.cast(from.clone().addScaledVector(side,k),dir,range+.18,own,true)))hit=null
   }
   return Math.min(hit?Math.max(.015,hit.timeOfImpact-cfg.headRadius-.045):range,s.first?range:ph.sweep(from,dir,range,.05,own))
  }
  // With a low wall close behind, look over it instead of from under it.
  // Coming down behind a wall, look ahead to where the view will be.
  let up=0;const below=focus.clone();below.y-=rise
  // Not under a roof: there it would end up looking down on his head.
  if(!s.first&&!s.boating&&!s.swim&&!ph.police.driving&&look(aim,below)<range*.55&&ph.sweep(focus,Y,4.6,.1,null)>4.5){
   let best=look(aim,below)
   for(let k=.15;k<1&&aim+k<1.25;k+=.15){const l=look(aim+k,below);if(l>best+.35){best=l;up=k}if(l>range*.8)break}
  }
  lift=T.MathUtils.damp(lift,up,up>lift?7:2.5,dt)
  hidden=rise>.03&&look(aim+lift,below)<range*.7
  look(aim+lift)
  // The camera is a small ball on an arm behind him. It never goes through a wall,
  // a roof or a door: where the room ends the arm is shorter, and the lens wider.
  const near=cartMode?.075:.05
  const cell=!s.first&&s.jail&&s.p.x>104.9&&s.p.x<108.9&&s.p.z>79.1&&s.p.z<83.7
  if(s.first){d=range;tight=0;shoulder.set(0,0,0)}
  else{
   const own=s.pushing||s.riding?ph.transport?.cart?.body:null,side=new V(Math.cos(yaw),0,Math.sin(yaw)),tip=new V()
   look(aim+lift)
   // A post or a trunk passing through the view is no wall. One that stays
   // between him and the camera is.
   const arm=(from,size)=>{
    let l=ph.sweep(from,dir,range,size,own);if(l>range-.01||l<.45||cell||d<l+.25||ph.aloft(from,dir,range,size)<range-.01)return [l,false]
    for(const x of [-.46,.46])if(ph.sweep(tip.copy(from).addScaledVector(side,x),dir,range,.1,own)<range-.01)return [l,false]
    if(ph.inside(tip.copy(from).addScaledVector(dir,range),size,own))return [l,true]
    return veil>.35?[l,true,l]:[range,true,l]
   }
   // How little room there is, measured from the middle of him.
   const [free,slim]=arm(focus,.2)
   veil=slim?Math.min(.6,veil+dt):Math.max(0,veil-dt*.8)
   const squeeze=1-T.MathUtils.smoothstep(free,.9,2.3)
   tight=T.MathUtils.damp(tight,squeeze,squeeze>tight?9:3.5,dt)
   // Close behind him it looks over a shoulder, on the side where there is room.
   const over=s.riding||s.boating||s.swim||ph.police.driving||s.sleep?0:tight
   if(over>.01){
    const top=focus.clone();top.y+=ph.sweep(focus,Y,(s.seat||s.rest?.28:.46)*over,.15,own)
    const room=k=>ph.sweep(top,tip.copy(side).multiplyScalar(k),.46,.15,own)
    const here=room(hand);if(here<.4&&room(-hand)>here+.12)hand=-hand
    swap=T.MathUtils.damp(swap,hand,6,dt)
    const reach=ph.sweep(top,tip.copy(side).multiplyScalar(Math.sign(swap)||1),.46*over*Math.abs(swap),.15,own)
    shoulder.copy(top).sub(focus).addScaledVector(side,reach*(Math.sign(swap)||1))
   }else shoulder.set(0,0,0)
   focus.add(shoulder)
   // In at once, before anything gets between; out again without haste.
   // Past the edge of a wall that stands close behind him the shoulder is free,
   // but from out there the wall would hide him.
   const reach=slim||free>range-.01?range:free+.15
   let [most,,post]=arm(focus,.15),[goal]=arm(focus,.21);most=Math.min(most,reach);goal=Math.min(goal,reach)
   d=Math.max(.02,Math.min(most,T.MathUtils.damp(d,Math.min(goal,most),goal<d?16:3.6,dt)))
   if(post<d&&ph.inside(tip.copy(focus).addScaledVector(dir,d),.15,own))d=post
  }
  // Not drawn when the lens would be inside him.
  tip_.copy(focus).addScaledVector(dir,d)
  man.root.visible=!s.first&&(Math.hypot(tip_.x-s.p.x,tip_.z-s.p.z)>.3||tip_.y>s.p.y+(s.short||s.seat||s.rest?1.5:1.95))
  man.syncAppearance?.(s,dt)
  cam.position.copy(focus).addScaledVector(dir,d)
  // Never under the water: from below it is not to be seen, and the bed lies bare.
  if(cam.position.y<.24&&!s.visit&&bank(cam.position.x,cam.position.z)<.6)cam.position.y=.24
  if(s.jar){const t=s.t-s.jar.at,k=s.jar.k*.03*Math.exp(-t*11);if(t<0||t>.5)s.jar=null;else{cam.position.y+=k*Math.sin(t*62);cam.position.x+=k*.7*Math.sin(t*51+1);cam.position.z+=k*.7*Math.cos(t*57)}}
  cam.lookAt(focus.clone().addScaledVector(dir,-.04))
  if(!s.first&&aim>wish)cam.rotateX(aim-wish)
  cam.near=near;cam.fov=T.MathUtils.damp(cam.fov<40||cam.fov>78?47:cam.fov,cam.aspect<1?67+6*tight:47+15*tight,5,dt);cam.updateProjectionMatrix()
  // Whoever stands right before the camera, between it and him, is not drawn:
  // a back that fills the picture is no use to anybody.
  cut=near;sight.value.x=s.first||s.boating||s.swim?0:d;hides(d)
  veiling=!s.first&&!manual&&d>1.2&&!s.visit
  visit.tick(dt);visit.film(dt);politics.film(dt)
  for(const a of people.residents)if(a.model&&(a.veiled||!s.first)){const p=a.model.position,k=veils(p.x,p.y,p.z)||leans(a);if(k!==!!a.veiled){a.veiled=k;a.model.visible=!k}}
  ph.brain.tick(dt);fares_.update(dt);politics.update(dt);school.update(dt);village.update(dt)
  s.voice.tick(dt);ph.memory.tick(dt);ph.chatter?.tick(dt);self.tick(dt)
  ui.paint()
  c.glass.hide()
 }
 addEventListener('pagehide',c.save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)c.save()})
 for(let j=0;j<24;j++){c.update(1/60);man.update(s,1/60,ph.floor)}
 man.syncAppearance?.(s,1/60)
 return {update,s,man,c,ph,ui,people,school,village,visit,politics}
}

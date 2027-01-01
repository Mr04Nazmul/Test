import {mire} from '../mire.js'
import {second} from '../cast.js'
import {inspectRail,crossRail,inspectSeat,inspectFloor} from './vault'
import {driveClips,stride} from './gait'
import {swimStep} from './water-motion.js'
import {ripple} from '../real.js'
import {time} from '../world.js'
import {Engine} from './rge/core.js'
import {between} from './between.js'
import {friction,PACE} from './body/momentum.js'
import {weather} from '../sky'
import {profile as cfg} from './profile'
import {review,runWeight} from './capture'
import * as T from 'three'
import layout from '../layout.json'
import {LIMIT} from '../land.js'
import {sound} from './audio'
import {homes,swing} from '../structures.js'
const V=T.Vector3,Y=new V(0,1,0),{sin,cos,PI,min,max,abs}=Math,clamp=T.MathUtils.clamp
const SWING=1.75
const spawn=[-32,2.15,100]
export const vehicle=new URLSearchParams(location.search).get('transport')
export const cartMode=review&&['roadster','rickshaw','van','handcart','cng','commuter','naked','sport','easybike','porag','tractor'].includes(vehicle)
const savedVillage=cartMode&&new URLSearchParams(location.search).has('villageSave')&&!new URLSearchParams(location.search).has('ghat')
export const key=second?'amar.henley.2':cartMode&&!savedVillage?'amar.handcart.1':review?'amar.motion.1':'amar.player.1'
export const items=['hoe','seed','can','rice','water','fruit','tea','rod','broom','phone','book','crop','fish']
export const label={hoe:'কোদাল',seed:'বীজ',can:'পানির ঝাঁঝরি',rice:'ভাত',water:'পানি',tea:'চা',fruit:'ফল',rod:'ছিপ',broom:'ঝাড়ু',crop:'ফসল',fish:'মাছ',phone:'ফোন',book:'বই'}
export function state(){
 let data={}
 try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
 if(!data||typeof data!=='object'||(cartMode&&!savedVillage))data={}
 if(data.pos&&(!Array.isArray(data.pos)||data.pos.length!==3||!data.pos.every(Number.isFinite)||Math.abs(data.pos[0])>LIMIT-.4||Math.abs(data.pos[2])>LIMIT-.4||data.pos[1]<-4||data.pos[1]>90))delete data.pos
 const p=new V(...(data.pos||spawn))
 if(cartMode&&!data.pos&&vehicle!=="handcart")p.z=97.11
 if(cartMode&&new URLSearchParams(location.search).has("ghat"))p.set(239.92,.69,87.28)
 if(new URLSearchParams(location.search).has("precinct")){p.set(102,2.2,99.6);data.yaw=Math.PI;data.angle=Math.PI}
 return purse({health:100,energy:100,stamina:100,hunger:16,thirst:19,fatigue:0,cigs:0,hygiene:89,mood:86,injury:0,money:500,level:1,
 bag:{hoe:1,seed:5,can:3,rice:2,water:3,fruit:2,tea:1,rod:1,broom:1,phone:1,book:1,crop:0,fish:0},slots:['hoe','seed','can','rice','water'],slot:0,
 yaw:PI/2,pitch:.129,zoom:3.82,angle:PI/2,sensitivity:1,size:1,opacity:1,left:false,first:false,volume:.45,mapScale:1,plot:0,done:0,doors:{},lights:{},crate:[-30,2.48,101.52],
 ...data,p,t:0,phase:0,stride:1.38,lookYaw:0,short:false,ground:false,land:0,fall:0,swim:false,seat:null,seatHeight:0,sleep:false,speed:0,lateral:0,forward:1,pulse:0,level:0,message:'',action:null,expression:null})
}
// Money never runs out: whatever is paid, as much is left. What he had is kept
// in the saved game. With `?purse` it is counted again, for the checks.
function purse(s){
 if(new URLSearchParams(location.search).has('purse'))return s
 const had=Number.isFinite(s.money)?s.money:500
 Object.defineProperty(s,'money',{get:()=>Infinity,set(){},enumerable:true});s.had=had;s.due=0
 return s
}
export function controller(s,ph,bank){
 const a=sound(s),p=s.p,v=new V(),input={x:0,y:0,run:false,slow:false},facing=new V()
 let grace=0,peak=p.y,stood=[p.clone(),p.clone()],stoodT=0,deepT=1,deep=0
 let surfaceT=0,vy=0,crouched=false,jump=false,notice=0,saveT=0,step=0,breath=0,turn=0
 const clock=new Engine({hz:1/cfg.dt,maxSteps:12})
 const body=ph.crate(s.crate)
 const local=(b,x,y,z)=>new V(x,y,z).applyAxisAngle(Y,b.rotation*PI/180).add(new V(b.x,0,b.z))
 const targets=[]
 const point=(id,pos,angle=0)=>targets.push({id,pos,angle})
 for(let b of layout.buildings){
  let angle=b.rotation*PI/180
  if(b.type==='home'){
   point('pump',local(b,5.63,2.15,4.58),angle)
  }
 }
 for(const h of homes)for(const f of h.floors)for(const b of f.beds)point('bed',b.p.clone().lerp(b.side,.35).setY(b.p.y),Math.atan2(b.side.x-b.p.x,b.side.z-b.p.z))
 for(let d of ph.moving){
  d.open=!!s.doors[d.id];d.goal=d.open?SWING:0;swing(d,d.goal)
  targets.push({id:'door',pos:d.door.clone(),d})
 }
 const patch=new V(-27.1,2.05,104.45)
 point('sweep',new V(-28.9,2.14,99));point('plot',patch);point('shop',new V(-24,2.23,89))
 const cratePos=()=>new V().copy(body.translation())
 function tell(msg){s.message=msg;notice=s.t+2.1}
 function save(){
  if(s.custody==='ride'||s.custody&&s.jail?.from==='caught'&&s.jail.saved)return
  if(s.custody&&s.jail)s.jail.saved=true
  if(cartMode&&(!savedVillage||s.riding||s.pushing||s.boating||s.swim||!s.ground))return
  // A fall, a bed or a wall being climbed is no place to begin from next time.
  const out={pos:(s.fall||s.rest||s.vault||s.jumpStage||!s.ground||ph.sunk(p)?stood[1]:p).toArray(),crate:cratePos().toArray()}
  for(const k of 'health energy stamina hunger thirst fatigue hygiene mood injury limp money cigs due market level jail bag slots slot yaw pitch zoom angle sensitivity size opacity left first volume mapScale plot done doors lights swept minds lived freed politics folk'.split(' '))out[k]=s[k]
  out.money=s.had??s.money
  if(s.seat||s.carry||s.action?.sitting||s.action?.id==='stand'){try{const last=JSON.parse(localStorage.getItem(key));out.pos=last?.pos||spawn;out.crate=last?.crate||s.crate}catch{}}
  try{localStorage.setItem(key,JSON.stringify(out))}catch{}
 }
 function nearby(){
  const t=targets.filter(t=>!(t.id==="sweep"&&s.swept)&&t.pos.distanceToSquared(p)<(t.id==='shop'?8:3.24))
  if(cratePos().distanceTo(p)<1.58)t.push({id:'box',pos:cratePos()})
  if(abs(bank(p.x,p.z))<2.75)t.push({id:'shore',pos:p.clone()})
  return t.sort((a,b)=>a.pos.distanceToSquared(p)-b.pos.distanceToSquared(p))
 }
 const plantIDs=['hoe','sow','waterCrop','harvest']
 const requires={hoe:'hoe',sow:'seed',waterCrop:'can',rice:'rice',water:'water',tea:'tea',fruit:'fruit',fish:'rod',sweep:'broom',read:'book',phone:'phone'}
 const targetId={sweep:'sweep',door:'door',bed:'bed',chair:'chair',bench:'bench',wash:'pump',pickup:'box',fish:'shore',sell:'shop',buy:'shop'}
 const duration={door:.9,water:1.6,tea:1.8,rice:2.1,fruit:1.8,hoe:2.1,sow:1.7,waterCrop:2,harvest:2.6,fish:6,sweep:3,wash:2.6,phone:5,read:5,yawn:2.7,lie:1.2,wake:1.1,stand:.8,ground:.83,bed:1.05,chair:1.05,bench:1.05}
 const deny=msg=>{tell(msg);return false}
 function act(id){
  if(s.visit)return false
  if(s.boating||s.pushing||s.riding)return false
  if(s.custody&&(s.custody!=='cell'||s.meet)&&id!=='drop')return false
  if((id==='buy'||id==='sell')&&!(Math.abs(p.x+24)<2.56&&p.z>86.9&&p.z<90.84))return false
  if(id==='guard')return ph.shield?.(true)??false
  if(id==='punch'||id==='shove'||id==='kick')return s.rest?false:ph.strike?.(id)??false
  if(review&&id==='ground')return rest()
  if(review&&id==='wave'&&!s.rest&&!s.fall&&s.ground&&!s.swim){s.gesture='Wave';return true}
  if(review&&id==='strafe'){s.strafe=!s.strafe;tell(s.strafe?'সামনে তাকিয়ে পাশে ও পেছনে হাঁটা':'স্বাভাবিক হাঁটা');return true}
  if(review&&['eat','tea','water','phone','salam','greet','smoke'].includes(id)){
   if(s.fall||s.swim||s.jumpStage||s.strike||s.carry||s.meet||!s.ground)return false
   if(s.using){s.use='stop';return true}
   if(id==='smoke'){if(!(s.cigs>0))return deny('সিগারেট নেই। চায়ের দোকানে পাবেন');s.cigs--}
   if(id==='greet')return !s.rest&&(ph.greet?.()??false)
   s.use=id;return true
  }
  if(review&&id==='crouch'){
   if(s.rest||s.fall||s.swim||s.carry||s.using||s.meet||!s.ground)return false
   crouched=!crouched;return true
  }
  if(review&&id!=='jump')return false
  if(id==='cancel'){
   if(['stand','wake','door'].includes(s.action?.id))return false
   if(s.action?.start&&s.action.sitting){p.copy(s.action.start);ph.place()}
   s.action=null;s.expression=null;s.pulse=0;a.stop();return true
  }
  // Down on his feet again he can take off again.
  const landed=review&&s.jumpStage==='recover'&&s.jumpTime>.22
  if(s.jumpStage&&!landed||s.action||s.fall>0)return review?false:deny('কাজ চলছে')
  if(id==='jump'&&review&&crouched){crouched=false;return true}
  if(id==='jump'){if(!jump&&(!s.jumpStage||landed)&&!s.seat&&!s.carry&&(s.ground||grace>0)&&!s.short&&s.stamina>=8&&!s.swim){jump=true;return true}return false}
  if(id==='crouch'&&!s.seat&&!s.swim){crouched=!crouched;return true}
  if(!s.ground&&!s.seat||s.swim)return false
  if(s.carry&&id!=='drop'||!s.carry&&id==='drop')return false
  if(s.sleep&&id!=='wake'||!s.sleep&&id==='wake')return false
  if(id==='lie'&&!['ground','bed'].includes(s.seat)||id==='stand'&&!s.seat)return false
  if(s.seat&&!['stand','lie','wake','talk','rice','fruit','tea','water','read','phone','laugh','wave','nod','shake','happy','angry','sad','fear','yawn','surprise','cry','tired','pain'].includes(id))return false
  const work=plantIDs.includes(id)||['fish','sweep'].includes(id)
  const required=requires[id]
  if(required&&!s.bag[required])return deny(label[required]+' নেই')
  if(plantIDs.includes(id)&&id!==plantIDs[s.plot])return false
  if(work&&s.energy<3)return deny('বিশ্রাম নিন')
  if(id==='buy'&&s.money<25||id==='sell'&&!s.bag.crop)return false
  const tid=plantIDs.includes(id)?'plot':targetId[id],target=nearby().find(n=>n.id===tid)
  if(tid&&!target)return deny('আরও কাছে যান')
  if(id==='talk')a.talk()
  if(id==='door'){
   const d=target.d
   if(d.open&&p.distanceTo(target.pos)<.38)return deny('একটু পিছিয়ে যান')
   d.open=!d.open;d.goal=d.open?PI/2:0;s.doors[d.hinge.name]=d.open;a.play('door')
  }
  if(id==='pickup'||['chair','bed','ground','bench'].includes(id))save()
  const sitting=['bed','bench','chair','ground'].includes(id)
  const task=s.action={id,target,start:p.clone(),angle:s.angle,elapsed:0,duration:(id==='talk'?a.duration:duration[id]||2)*(work&&s.energy<20?1.6:1),work,sitting}
  if(sitting){s.before=p.toArray();s.beforeAngle=s.angle}
  if(id==='wake')s.sleep=false
  if(id==='stand'){s.seat=null;s.seatHeight=0}
  if(['happy','angry','sad','fear','yawn','surprise','cry','pain','tired'].includes(id))s.expression=id
  return true
 }
 function door(d){d.open=!d.open;d.goal=d.open?SWING:0;s.doors[d.id]=d.open;a.play('door')}
 // What stands in the way of it, in his own words.
 function why(id){
  if(s.custody&&s.custody!=='cell')return 'হাতে হাতকড়া!'
  if(s.boating||s.riding||s.pushing)return 'আগে নামুন'
  if(s.fall>0)return 'আগে উঠতে দিন'
  if(s.swim)return 'পানিতে হবে না'
  if(s.carry)return 'আগে বাক্স নামান'
  if(s.using||s.meet)return 'হাতের কাজ শেষ হোক'
  if(s.rest)return 'আগে উঠুন'
  if(id==='jump'&&s.stamina<8)return 'দম নেই, একটু জিরান'
  if(id==='jump'&&s.short)return 'মাথার উপরে জায়গা নেই'
  if(id==='ground'&&s.speed>.4)return 'আগে থামুন'
  if(id==='greet')return 'কাছে কেউ নেই'
 }
 // Sit down where you stand, or get back up.
 function rest(){
  if(s.rest){s.rest='up';return true}
  if(!s.ground||s.swim||s.speed>.4||s.fall>0||s.jumpStage||s.strike||s.carry)return false
  if(s.seek){s.seek=null;return true}
  // A bench within a step or two is better than the ground: walk to it, turn round, sit.
  s.bench=null
  if(ph.seatNear?.())return true
  const seat=review&&inspectSeat(ph,s)
  if(seat){s.seek={...seat,time:0};return true}
  if(review){
   const floor=inspectFloor(ph,s,s.angle)
   if(!floor)return deny('এখানে বসার জায়গা নেই')
   if(floor.cost){s.seek={...floor,floor:true,time:0};return true}
  }
  s.rest='down';return true
 }
 // Leave the feet. Direction and speed come from the actual movement.
 function knock(kind,force,x=ph.actor.velocity.x,z=ph.actor.velocity.z){
  s.tumble={kind,x,z,force}
  s.limp=min(1,max(s.limp||0,(force-1.5)*.17))
 }
 function falls(kind,force,x,z){
  s.fall=1.62;knock(kind,force,x,z)
  s.injury=min(100,s.injury+force*1.1);s.health=max(1,s.health-force*.8)
 }
 // Trips, slips and running into things, after the body has moved.
 function footingCheck(dt,result,before,sprinting){
  s.unsteady=max(0,(s.unsteady||0)-dt)
  const m=ph.actor.momentum,v=ph.actor.velocity,fast=Math.hypot(before.x,before.z)
  if(!result.ground||s.unsteady||s.fall>0||s.jumpStage)return
  const dir=fast>.1?{x:before.x/fast,z:before.z/fast}:{x:0,z:0}
  // Low and hard at shin height, open above the knee.
  if(result.lost>1.1&&result.lost>.4*fast&&fast>2.1){
   const at=h=>{const o=p.clone();o.y+=h;const hit=ph.cast(o,new V(dir.x,0,dir.z),.72);return !!hit}
   // A flight of steps is run up, not tripped over.
   let level=p.y,steps=0
   for(const d of [.2,.4,.6,.8]){
    const y=ph.floor(p.clone().addScaledVector(new V(dir.x,0,dir.z),d),.95,1.4)?.y
    if(y===undefined||y-level>.23){steps=-1;break}
    if(y-level>.05)steps++
    level=y
   }
   const shin=steps<2&&(at(.16)||at(.30)),chest=at(1.05)
   if(shin&&!chest){
    s.unsteady=1.4
    // He catches himself: a quick step, no fall. So with a wall and with mud.
    s.stumble={...dir,k:.1+fast*.05};return
   }
   if(chest&&fast>3.2){
    s.unsteady=1.2
    s.stumble={x:-dir.x,z:-dir.z,k:.06+fast*.04};return
   }
  }
  // Asking the shoes for more than a slick surface can give.
  const excess=m.state.demand-1
  s.skid=excess>0&&m.state.mu<.5&&fast>1.9?(s.skid||0)+dt*(.6+excess*2.2)*(fast/3):max(0,(s.skid||0)-dt*2)
  if(s.skid>.2){
   s.skid=0;s.unsteady=1.6
   s.stumble={...dir,k:.1+fast*.05}
  }
 }
 function complete(t){
  const id=t.id
  if(t.sitting){s.seat=id;s.seatHeight=t.target?max(.35,t.target.pos.y-t.start.y):0}
  if(id==='lie')s.sleep=true
  if(id==='pickup'){s.carry=true;body.setEnabled(false)}
  if(id==='drop'){body.setTranslation(p.clone().addScaledVector(facing,.79).add(new V(0,.46,0)),true);body.setEnabled(true);s.carry=false}
  if(['rice','fruit','tea','water'].includes(id)){
   s.bag[id]--;if(id==='rice'||id==='fruit')s.hunger=max(0,s.hunger-32);else s.thirst=max(0,s.thirst-36)
   s.energy=min(100,s.energy+4)
  }
  if(t.work){s.energy-=3;s.hygiene-=1;s.done++}
  if(plantIDs.includes(id)){s.plot=(s.plot+1)%4;if(id==='sow')s.bag.seed--;if(id==='waterCrop')s.bag.can--;if(id==='harvest')s.bag.crop++}
  if(id==='wash'){s.hygiene=100;s.bag.can=3}
  if(id==='sweep')s.swept=true
  if(id==='fish')s.bag.fish++
  if(id==='sell'){s.bag.crop--;s.money+=60}
  if(id==='buy'){s.money-=25;s.bag.seed+=3;s.bag.rice++;s.bag.water++}
  if(['read','laugh','phone'].includes(id))s.mood=min(100,s.mood+5)
  a.play(id);s.action=null;s.expression=null;s.pulse=0;a.stop()
  if(id==='stand'||t.sitting)ph.place()
  save()
 }
 function tick(dt){
  s.t+=dt;saveT+=dt
  if(ph.recover?.(dt)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  if(saveT>4){saveT=0;save()}
  if(s.t>notice)s.message=''
  s.land=max(0,s.land-dt*4);s.fall=max(0,s.fall-dt)
  let task=s.action
  if(task){
   task.elapsed+=dt;let u=min(1,task.elapsed/task.duration),e=u*u*(3-2*u)
   s.pulse=sin(u*PI);s.level=a.level()
   if(task.target){
    const target=task.target,dir=target.pos.clone().sub(task.start)
    const dest=task.sitting?target.angle:Math.atan2(dir.x,dir.z)
    s.angle=task.angle+Math.atan2(sin(dest-task.angle),cos(dest-task.angle))*min(1,u*4)
    if(task.sitting)p.lerpVectors(task.start,target.pos,e)
   }
   if(task.id==='stand')p.lerpVectors(task.start,new V(...s.before),e)
   if(u>=1)complete(task)
  }
  if(s.rest){
   if(s.rest==='down'&&['sit','lie'].includes(s.seated)&&Math.hypot(input.x,input.y)>.3&&(!s.custody||s.custody==='cell')||jump)s.rest='up'
   jump=false
  }
  s.reel=max(0,(s.reel||0)-dt*12)
  if(s.beat>0&&!s.fall&&!s.down){s.beat=0;s.health=max(s.health,30);s.reel=0}
  if(s.down){const d=s.down;s.down=null;s.strike=null;if(s.ground&&!s.fall)falls('ko',2.2,d.x,d.z)}
  if(s.limp)s.limp=max(0,s.limp-dt*(s.rest?.12:.06))
  if(s.hobble&&!s.fall)s.hobble=max(0,s.hobble-dt*(s.rest?3:1))
  s.wetGround=weather==='Rain'
  s.damp=weather==='Rain'?1:s.swim?1:max(0,(s.damp||0)-dt/45)
  const locked=s.seat||task||s.fall>0||s.strike||s.rest
  s.hunger=min(100,s.hunger+dt*.014);s.thirst=min(100,s.thirst+dt*.021)
  s.fatigue=clamp(s.fatigue+dt*(s.sleep?-4:s.seat||s.seated==='lie'?-2.4:s.seated==='sit'?-.6:.009),0,100)
  s.energy=clamp(s.energy+dt*(s.sleep?3:s.seat||s.seated==='lie'?1.4:s.seated==='sit'?.47:(review&&s.speed<2?.05:-.004)),0,100)
  if(!review&&(s.hunger>96||s.thirst>96))s.energy=max(0,s.energy-dt*.12)
  // He gets over a blow by himself: some seconds of peace, then he mends.
  if(s.health<(s.well??s.health)-.01)s.peace=9
  if((s.peace=max(0,(s.peace||0)-dt))<=0&&!s.fall){s.injury=max(0,s.injury-1.3*dt);s.health=min(100,s.health+1.1*dt)}
  s.well=s.health
  if(s.sleep){s.injury=max(0,s.injury-.3*dt);s.health=min(100,s.health+.35*dt)}
  if(s.seat||task?.sitting||task?.id==='stand'){s.speed=0;v.setScalar(0);return}
  s.walkTo=null
  if(ph.law?.tick(dt,input)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  if(ph.police?.tick(dt,input)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  if(ph.boats?.tick(dt,input)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  if(ph.transport?.ride?.tick(dt,input)){jump=false;v.setScalar(0);vy=0;peak=p.y;return}
  const push=ph.transport?.tick(dt,input)
  if(s.riding){jump=false;v.setScalar(0);vy=0;return}
  if(push||s.walkTo)jump=false
  if(jump&&review&&!locked&&s.ground&&!s.swim){
   const wall=inspectRail(ph,s)
   if(wall){s.approach={time:0,angle:s.angle};jump=false}
  }
  if(s.approach){
   // Walk or run up to it, then go over.
   s.approach.time+=dt
   const wall=s.ground&&inspectRail(ph,s,true)
   if(!wall||s.approach.time>1.6||s.fall||locked)s.approach=null
   else if(!wall.far){
    s.approach=null
    s.vault=wall;s.jumpStage='vault';s.stamina-=wall.kind==='step'||wall.kind==='mount'?3:8;v.setScalar(0);vy=0
   }else s.approach.go=wall.dir
  }
  if(s.vault){crossRail(ph,s,dt);peak=p.y;return}
  // Nobody falls out of the world: back to where he stood a moment ago.
  // Nor stands in the ground or a floor, as in games saved during a fall.
  if(!s.swim&&!s.fall&&!s.rest&&!s.vault&&!s.jumpStage&&!s.pushing&&!s.carry&&(deepT+=dt)>.5){
   deepT=0;if(!ph.sunk(p))deep=0
   else if(++deep>1||s.t<1){
    const q=ph.safe(p)||ph.safe(stood[0])||new V(...spawn)
    deep=0;p.copy(q);ph.place();v.setScalar(0);vy=0;peak=p.y;stood=[p.clone(),p.clone()];stoodT=0
   }
  }
  if(p.y<-12){
   p.copy(ph.safe(stood[0])||new V(...spawn));ph.place();v.setScalar(0);vy=0;peak=p.y;s.fall=0;s.jumpStage=null;s.ground=true
  }else if(s.ground&&!s.fall&&!s.rest&&!s.vault&&!deep&&(stoodT+=dt)>1.5){stoodT=0;stood=[stood[1],p.clone()]}
  const margin=bank(p.x,p.z)
  if(margin<0&&p.y<-.48&&!s.pushing){
    const bottom=ph.floor(new V(p.x,0,p.z),.12,6)
    s.depth=bottom?Math.max(0,-bottom.y):0
    s.swim=s.depth>(s.swim?.91:1.08)&&p.y<-.72
  }else s.swim=false
  if(s.swim){jump=false;s.jumpStage=null;s.fall=0;peak=p.y}
  s.meddle=Math.hypot(input.x,input.y)>.4
  if(s.used){
   if(s.used==='eat'){s.hunger=max(0,s.hunger-32);s.energy=min(100,s.energy+4)}
   if(s.used==='smoke'){s.mood=min(100,s.mood+6);s.health=max(5,s.health-1.5)}
   if(s.used==='tea'||s.used==='water')s.thirst=max(0,s.thirst-36)
   s.used=null
  }
  if(s.seek&&(Math.hypot(input.x,input.y)>.4||s.fall||jump||(s.seek.time+=dt)>5+(s.seek.long||0)))s.seek=null
  const x=locked||s.meet||s.seek||s.approach?0:input.x,y=locked||s.meet||s.seek||s.approach?0:input.y,n=min(1,Math.hypot(x,y))
  if(s.stamina<3&&!s.winded){s.winded=true;if(review&&input.run)tell('একটু হাঁপিয়ে গেছি')}else if(s.stamina>(review?20:24))s.winded=false
  // Running, jumping or losing the ground ends a crouch.
  if(review&&crouched&&(input.run&&n>.15||jump||s.fall||s.swim||s.rest||s.verticalSpeed<-1.5))crouched=false
  if(ph.actor)ph.actor.low=review&&(crouched||s.stoop||s.short&&!s.jumpStage)?1:0
  const sprint=!push&&n>.15&&input.run&&!s.winded&&!crouched&&!s.carry&&!s.swim
  // Only Shift or the shoe button makes him run; the stick alone always walks.
  // It builds from a run into a sprint.
  s.gear=sprint?min(1,(s.gear||0)+dt/1.3):max(0,(s.gear||0)-dt*2)
  const gearSpeed=n=>T.MathUtils.lerp(PACE.run,PACE.sprint,T.MathUtils.smoothstep(s.gear,.25,1))*(.72+.28*T.MathUtils.smoothstep(s.stamina,4,38))
  // Keep facing where the camera looks, and step back or aside from there.
  const strafing=review&&(s.strafe||s.first)&&!push&&!s.walkTo&&!s.swim&&!s.carry&&!locked
  // In a fight he keeps his eyes on the nearest of them, however he steps;
  // running he turns his back on them.
  const foe=review&&s.foe&&!sprint&&!push&&!locked&&!s.walkTo&&!s.seek&&!s.meet&&!crouched&&!s.first?s.foe:null
  s.wish={x:x*cos(s.yaw)+y*sin(s.yaw),z:x*sin(s.yaw)-y*cos(s.yaw)}
  const face=foe?foe.angle:strafing&&(n>.05||s.strafe)?PI-s.yaw:null
  const off=n>.05?abs(Math.atan2(x,y)):0,aside=strafing?T.MathUtils.smoothstep(off,.95,1.25):0
  const pace=(1-.5*(s.grabbed||0))*(1-aside)*(s.swim?(input.run&&s.stamina>5?2.25:1.38):s.carry?1.03:crouched?.84:input.slow?PACE.slow:sprint?gearSpeed(n):PACE.walk)*(!review&&s.energy<12?.72:1)+aside*(off>2.1?input.run?1.35:.95:input.run?.82:.58)
  s.stamina=clamp(s.stamina+dt*(sprint?-T.MathUtils.lerp(3,5,s.gear):s.swim?(n>.1?(input.run?-3:-.65):2):s.winded&&s.speed>.4?3:n>.1?4.5:6),0,100)
  if(sprint){s.energy=max(0,s.energy-dt*.24);s.thirst=min(100,s.thirst+.05*dt);if(s.t>breath){a.play('breath');breath=s.t+.68}}
  if(!review&&!task&&!s.fall){
   const dest=PI-s.yaw,delta=Math.atan2(sin(dest-s.angle),cos(dest-s.angle))
   s.angle+=delta*(1-Math.exp(-dt*cfg.turnSpeed))
  }
  s.lookYaw=s.custody==='held'?0:Math.atan2(sin(PI-s.yaw-s.angle),cos(PI-s.yaw-s.angle))
  facing.set(sin(s.angle),0,cos(s.angle))
  const reach=review&&input.analog&&n>.05?T.MathUtils.lerp(.55,1,T.MathUtils.smoothstep(n,.15,.6)):n
  const desired=new V(x*cos(s.yaw)+y*sin(s.yaw),0,x*sin(s.yaw)-y*cos(s.yaw)).normalize().multiplyScalar(reach*pace)
  // A thumb on glass trembles. Follow small changes of direction calmly and
  // real turns at once.
  if(review&&input.analog&&n>.05){
   const to=Math.atan2(desired.x,desired.z)
   if(s.steer==null)s.steer=to
   const d=Math.atan2(sin(to-s.steer),cos(to-s.steer))
   s.steer+=d*(1-Math.exp(-dt*(4.5+30*T.MathUtils.smoothstep(abs(d),.3,.9))))
   const m=desired.length();desired.set(sin(s.steer)*m,0,cos(s.steer)*m)
  }else s.steer=null
  if(foe){const m=desired.length();if(m>1.45)desired.multiplyScalar(1.45/m)}
  if(s.shield)desired.multiplyScalar(.55)
  if(s.dodge){desired.set(s.dodge.x,0,s.dodge.z).multiplyScalar(4.4);if(!s.dodge.off){s.dodge.off=true;ph.actor.momentum.set(s.dodge.x*3.4,s.dodge.z*3.4)}}
  if(s.meet)desired.copy(s.meet.go)
  const close=s.strike?.go
  if(close)desired.copy(close).multiplyScalar(2.3*(s.strike.slow??1))
  else if(s.strike?.hold)desired.set(s.strike.hold.x,0,s.strike.hold.z)
  // On his way to something he is about to use.
  if(s.walkTo)desired.copy(s.walkTo.go)
  else if(s.aside&&!locked&&!s.meet&&!s.seek)desired.set(s.aside.x,0,s.aside.z)
  if(s.approach?.go)desired.copy(s.approach.go).multiplyScalar(s.speed>2.4?s.speed:min(1.05,pace))
  if(s.seek){
   const path=s.seek.path;if(path?.length>1&&Math.hypot(path[0].x-p.x,path[0].z-p.z)<.16)path.shift()
   s.seek.via=path?.length>1?path[0]:null
   const to=(s.seek.via||s.seek.p).clone().sub(p).setY(0),l=s.seek.via?1:to.length()
   s.seek.face=l>.45&&!s.seek.near?null:s.seek.angle
   if(l<.45)s.seek.near=true
   desired.copy(to).multiplyScalar(s.seek.via?.95/to.length():l>.03?min(.95,max(.22,l*2.4))/l:0)
   const off=Math.atan2(sin(s.seek.angle-s.angle),cos(s.seek.angle-s.angle))
   if(l<.07&&abs(off)<.12&&s.speed<.3){s.bench=s.seek.floor?null:s.seek;s.rest='down';s.seek=null;desired.setScalar(0)}
  }
  const most=s.dodge?4.4:s.meet?.law?max(pace,2.9):close?2.3:s.strike?.hold?2.6:s.walkTo?max(pace,min(2.6,s.walkTo.go.length())):pace
  const intent=push||s.swim?null:{x:desired.x/most,z:desired.z/most,limit:most,run:sprint&&aside<.5,face:s.strike?close?null:s.strike.face:s.meet?s.meet.face:s.seek?s.seek.face:s.walkTo?s.walkTo.face:s.cast?Math.atan2(s.cast.dir.x,s.cast.dir.z):face,ground:s.ground,grace:grace>0,jump:false}
  if(push)v.copy(push)
  else if(locked&&!close&&!s.strike?.hold)v.setScalar(0)
  else if(s.swim){
    // Swimming up to a boat by himself he looks where he goes, too.
    const own=s.walkTo||s.meet?.law?min(1,desired.length()/1.38):0
    if(n>.08||own>.08||s.walkTo?.face!=null){
      const d=(s.walkTo?.face??Math.atan2(desired.x,desired.z))-s.angle
      s.angle+=Math.atan2(sin(d),cos(d))*(1-Math.exp(-dt*5))
    }
    vy=swimStep(s,dt,max(n,own),v,desired,vy)
  }
  else v.copy(desired)
  if(jump&&!locked&&!s.swim&&(s.ground||grace>0)){
   // From a stand the legs wind up first; a runner takes off from the stride.
   s.jumpStage='prepare';s.jumpTime=review&&s.speed<1.7?-.10:.24
  }
  jump=false
  if(s.jumpStage)s.jumpTime+=dt
  ph.actor.windup=review&&s.jumpStage==='prepare'?clamp((s.jumpTime+.10)/.34,0,1):null
  if(s.jumpStage==='prepare'&&(s.jumpTime>=.24||!s.ground)){
   intent.jump=true;intent.leap=review?s.speed<1.7?3.25:3.45:0;s.stamina-=8;s.ground=false;grace=0;a.play('jump')
   s.jumpStage='air';s.jumpTime=0
  }
  if(s.jumpStage==='recover'&&s.jumpTime>=20/30)s.jumpStage=null

  if(!s.swim&&!intent)vy=max(-cfg.maxFallSpeed,vy-dt*cfg.gravity)
  const before={...ph.actor.velocity}
  if(intent){
   surfaceT-=dt
   if(surfaceT<=0){
    surfaceT=.1
    const under=ph.cast(p.clone().addScaledVector(Y,.36),new V(0,-1,0),.9)
    let type=under&&ph.surface(under.collider)||'grass'
    // The river bank below the grass line stays muddy.
    if(['soil','road','grass','earth'].includes(type)&&margin<2.2&&p.y<1.6)type='mud'
    if(['soil','road','grass','earth'].includes(type)&&mire(p.x,p.z)>.45)type='mud'
    s.ground&&(s.terrain=type)
    ph.actor.momentum.state.mu=friction(type,s.damp)
   }
  }
  const old=p.clone(),result=ph.step(new V(v.x,vy,v.z).multiplyScalar(dt),crouched||s.stoop||s.swim,s.speed>PACE.jog,intent)
  if(intent){vy=result.vertical;footingCheck(dt,result,before,sprint)}
  peak=max(peak,p.y)
  s.verticalSpeed=vy
  if(s.swim)s.jumpStage=null
  const landingJump=result.ground&&vy<=0&&s.jumpStage==='air'
  if(landingJump){
   s.jumpStage='recover';s.jumpTime=0
  }
  if(!s.swim&&result.ground&&!s.ground&&vy<-2.1){
   a.play('land');s.land=1
   const hardFall=review
    ? vy < -7.6
    : vy < -cfg.fallRagdollImpactSpeed||peak-p.y>cfg.fallRagdollDropHeight
   if(hardFall){s.fall=1.62;knock('drop',abs(vy));s.injury=min(100,s.injury+abs(vy));s.health=max(1,s.health-abs(vy))}
  }
  if(result.ground)peak=p.y
  grace=result.ground?cfg.coyoteTime:max(0,grace-dt)
  s.ground=result.ground&&vy<=0;s.short=result.short
  if(s.ground||vy>0&&result.d.y<vy*dt*.4)vy=0
  const travel=p.clone().sub(old);travel.y=0
  const actual=travel.length()
  s.speed=T.MathUtils.damp(s.speed,actual/dt,15,dt)
  if(actual>.00025){
   travel.normalize();s.forward=travel.dot(facing);s.lateral=travel.dot(new V(cos(s.angle),0,-sin(s.angle)))
  }
  s.stride=driveClips?stride(s.speed):review?2*T.MathUtils.lerp(cfg.walkCycle.strideLength,cfg.runCycle.strideLength,min(s.moveBlend||0,runWeight(s.speed))):clamp(.72+s.speed*.4,.8,2.58)
  if(s.ground||s.swim){
   s.phase=(s.phase+actual/s.stride)%(driveClips?2:1)
   let next=Math.floor(s.phase*2)
   if(!s.swim&&next!==step){
    step=next;s.surface=ph.floor(p)?.type||'grass'
    if(!ph.stepping?.())footfall(.6)
   }
  }
 }
 // `force`: 0 a careful step, 1 the full weight at a run.
 function footfall(force){
  if(s.swim||s.riding||s.boating)return
  s.surface=ph.floor(p)?.type||'grass';s.tread=force
  a.play(p.y<-.05?'wade':s.surface)
  if(p.y<-.05)ripple(p.x,p.z,time.value,.55)
 }
 ph.footfall=footfall
 const glass=between(s)
 clock.register("before",{fixedUpdate:glass.before})
 clock.register("village",{fixedUpdate:tick})
 clock.register("humanoid",{fixedUpdate:dt=>ph.updateHuman?.(dt)})
 clock.register("after",{fixedUpdate:glass.after})
 return {unguard:()=>ph.shield?.(false),threat:()=>ph.threat?.(),door,canStrike:()=>ph.fightAvailable?.(),a,body,patch,input,act,why,get crouched(){return crouched},nearby,save,tell,plantIDs,glass,update(dt){return clock.advance(dt)}}
}

// The politics of the village: the chairman and his house, the man who stands
// against him, those who work for either, and everybody who has a vote.
import {needs} from './needs.js'
import {join} from './cast.js'
import {society} from '../npc/society.js'
import {doorway} from './mansion.js'
import {wear} from '../../nature.js'
import {clock} from '../school/clock.js'
import {CAST,voters} from './roster.js'
import {places,HOMES} from './places.js'
import {bodies} from './bodies.js'
import {routines} from './routines.js'
import {chauffeur} from './chauffeur.js'
import {paths} from './nav.js'
import {fights} from './fight.js'
import {alarm} from './alarm.js'
import {props} from './props.js'
import {ui} from './ui.js'
import {stagecraft} from './stagecraft.js'
import {mission} from './mission.js'
import {vehicles} from './vehicles.js'
const {hypot,min,max,abs}=Math
export async function politics(G){
 const {scene,ph,s,c,cam,man,people,school,village,fares,manor,now,ground,tier}=G,R=ph.R
 wear(manor.bare);const doors=doorway(manor,ph,s)
 const hour=()=>clock(now())%24,dark=()=>{const h=hour();return h>18.6||h<5.6}
 let time=0;const P=places(manor,ground),out={manor,P,owns:true,ready:false,G,errors:[],hour,dark,get time(){return time}},me={id:'player',name:'',get x(){return s.p.x},get y(){return s.p.y},get z(){return s.p.z},get fighting(){return s.fight>0||!!s.strike},party:null,roles:new Set()}
 // ---- what the minds can see and do here -----------------------------------------------------
 const ray=new R.Ray({x:0,y:0,z:0},{x:0,y:0,z:1});let rays=0
 const sight=(a,b)=>{if(a.lod===2||rays>14)return true;rays++;const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz);if(d<1.2)return true;ray.origin={x:a.x+dx/d*.5,y:(a.y||2)+1.5,z:a.z+dz/d*.5};const dy=(b.y??a.y??2)+1.2-(a.y||2)-1.5;const l=hypot(dx,dy,dz);ray.dir={x:dx/l,y:dy/l,z:dz/l};const h=ph.world.castRay(ray,l-1,true,undefined,undefined,undefined,undefined,k=>!k.parent()||k.parent().isFixed());return !h}
 const voice=m=>m.woman?(m.age>58?'tf':'w'):m.age>58?'rk':m.id.charCodeAt(m.id.length-1)%2?'m1':'m2'
 const kindOf=k=>out.B.lo.get(k)||out.B.hi.get(k)
 const S=out.S=society({now:()=>time,hour,dark,sight,path:paths(ph,ground),player:()=>me,lines:{
  flee:['পালাই! পালাই!','ও মাগো! বাঁচান!','কে আছেন, বাঁচান!'],intervene:['থামেন ভাই, থামেন! মারামারি কইরেন না!','আরে করেন কী! ছাড়েন ওরে!'],police:['হ্যালো পুলিশ! তাড়াতাড়ি আসেন ভাই!'],record:['কী হইছে ভাই? পুলিশ কেন?'],help:['আরে আরে! লাগছে নাকি ভাই?','কেউ পানি আনো! জ্ঞান আছে?'],shelter:['পালাই! পালাই!'],watch:['কী হইছে ভাই? পুলিশ কেন?']},
  say(m,line){if(!line)return;const k=out.B.actor(m)?.id??out.B.lo.get(m)??m,v=s.voice?.say(k,voice(m),line,()=>out.B.at(m),m.id==='motaleb'?.92:1);out.said?.(m,line,v)},
  step:(m,dt)=>out.B.step(m,dt),police:(m,e)=>out.police?.(m,e),fight:(m,f,e)=>out.fights.fight(m,f,e),quiet(m,o){/* who was just asked may answer */if(o&&out.asked?.[0]===o&&time-out.asked[1]<9){out.asked=null;return true}if(!s.voice?.quiet||hypot(m.x-s.p.x,m.z-s.p.z)>12)return false;s.voice.aired();out.asked=[m,time];return true},defend:(m,e)=>out.alarm.join(m,e),routine:(m,t)=>out.life.routine(m,t),
  open:(m,x,z)=>m.lod===2||ph.ways.level(Math.round(x*2),Math.round(z*2),2)>=0,
  // He notices who comes up to him, not everybody who goes by; a friend, or one
  // who has something against him, speaks first now and then.
  asked(m){if(ph.attention.spoken(m.x,m.z,m.y,2.1))return true;const l=m.opinion('player');return(l>.62||l<.25)&&ph.attention.hello()},
  greet(m,kind,opinion){if(m.frozen||m.inCar||m.seat&&m.id!=='mofiz')return;if(out.greet?.(m,kind,opinion))return;if(!s.voice?.quiet)return;s.voice.aired();const l=opinion<.25&&m.has?'এই লোকটা ভালো না, খালি মারামারি করে।':opinion>.62?'আপনি মানুষটা ভালো ভাই!':'আসসালামু আলাইকুম!';S.say(m,l);if((m.doing()?.pri??0)<2)m.order({name:'greet',pri:2.6,*run(){m.face=Math.atan2(s.p.x-m.x,s.p.z-m.z);m.clip=opinion<.25?'angry':opinion>.62?'salam':'talk';yield*S.wait(2);m.clip=null;m.face=undefined}})},
  onRoad:(x,z)=>!!ph.onRoad?.(x,z),
  aside(m,at=m,ahead){return m.lod===2&&m.range>120?null:ph.aside?.({x:at.x,y:m.y||2,z:at.z},{from:ahead?undefined:m,taken:(x,z)=>{let n=false;S.grid.near(x,z,.85,o=>{if(o!==m&&!o.inside&&!o.inCar)n=true});return n||hypot(x-s.p.x,z-s.p.z)<.9}})},
  unstick(m,to){if(!m.shown){m.x=to.x;m.z=to.z;if(to.y)m.y=to.y}},budget:[10,16,22,28,34][tier]??20})
 S.hour=hour;S.of=id=>S.minds.get(id);S.grid??=S.grid
 out.B=bodies({scene,ph,s,cam,people,school,ground,manor,tier})
 for(const spec of [...CAST,...voters(HOMES.map(h=>({id:h.id,x:h.door[0],z:h.door[1],y:ground(h.door[0],h.door[1])})))])join(S,spec,P)
 out.fights=fights({G,S,B:out.B,out})
 // One asks and the other answers that; what has just been said anywhere is not said again.
 const asked=new Map()
 S.topic=(m,o)=>{
  const own=out.topics?.(m,o);if(own)return own[Math.random()*own.length|0]
  const q=asked.get(o);if(q&&q.to===m&&time-q.t<8){asked.delete(o);return q.answer}
  const v=ph.chatter?.topic();if(!v)return null
  asked.set(m,{to:o,t:time,answer:v[1]});return v[0]
 }
 const wav=(id,at,gain=1)=>c.a.world?.once?.(id,{at:{...at,y:(at.y||2)+1},gain,rate:1})
 out.sound=wav
 out.car=chauffeur({ph,s,S,manor,ground,B:out.B,fares,sound:(k,at)=>wav(k==='horn'?'horn-car':k==='start'?'start-car':'wood2',at,k==='horn'?.8:.5)});out.car.dark=dark
 manor.sound=(d,g)=>{const p=manor.site.world?.(d.x,d.z);p&&hypot(p.x-s.p.x,p.z-s.p.z)<25&&wav(d.gate?'smash':'wood1',p,d.gate?.08:.35)}
 out.life=routines({S,P,car:out.car,manor,s})
 out.car.begin().then(()=>out.ready=true).catch(e=>{out.errors.push(String(e.stack||e));console.error(e)})
 // At the hour the day has come to, everybody is where he belongs.
 const by=(p=>[p.x,p.z])(manor.at([-7.95,-1.2,0]))
 out.settle=()=>{for(const m of S.list){if(m.voter){m.inside=true;continue}const t=S.slot(m),p=t&&P.at(t.at==='garage'?by:['union','market'].includes(t.at)&&m.id==='motaleb'?'porch':t.at,m);if(!p)continue;m.tasks.forEach(k=>k.it?.return?.());m.tasks=[];m.x=p.x;m.z=p.z;m.y=p.y;m.yaw=p.yaw??0;m.inside=!!p.inside;m.seat=null}}
 // ---- what happens around them that others have made --------------------------------------------
 let ears=0,was={}
 function listen(dt){
  if((ears-=dt)>0)return;ears=.3
  const at={who:'player',x:s.p.x,z:s.p.z,y:s.p.y}
  if(s.bell&&!was.bell||s.horn&&!was.horn){S.emit('horn',at);if((was.beep||-9)<(ph.folk?.age??0)-1.5&&ph.folk){was.beep=ph.folk.age;ph.folk.notice('horn',{x:at.x??s.p.x,z:at.z??s.p.z,loud:s.bell?9:16})}}was.horn=s.horn;was.bell=s.bell;s.bell&&setTimeout(()=>s.bell=false,300)
  const f=s.fight>0||!!s.strike&&ph.fray?.tense;if(f&&!was.fight){const o=nearest(at,4);S.emit('fight',{...at,whom:o?.id});}was.fight=f
  for(const p of [...school.guests,...school.strays,...school.people])if(p.down&&!p.told&&p.dist<70){p.told=true;S.emit(p.fray?'injured':'accident',{x:p.px,z:p.pz,whom:p.mind?.id})}else if(!p.down)p.told=false
  const men=ph.law?.field?.men?.length||0;if(men&&!was.men)S.emit('police',at);was.men=men
 }
 const nearest=(p,r,ok=()=>true)=>{let b=null,d=r;S.grid.near(p.x,p.z,r,m=>{const l=hypot(m.x-p.x,m.z-p.z);if(l<d&&!m.inside&&ok(m)){d=l;b=m}});return b}
 out.nearest=nearest
 out.police=(m,e)=>{if(e.who==='player')ph.law?.call({name:m.name});out.called?.(m,e)}
 out.needs=needs({S,ph,P,hour});out.U=ui();out.K=await props({scene,ph,ground});out.K.eye=cam.position;out.X=stagecraft({G,S,B:out.B,U:out.U});out.parts=[];out.shoutLine=(m,id)=>out.X.shout(m,id);out.traffic=[];out.fleet=vehicles({G,S,out});out.mission=mission({G,S,out,P});S.now_=()=>time;out.alarm=alarm({G,S,B:out.B,out,P});out.parts.push(out.alarm.tick,out.K.tick,out.U.tick,out.fleet.tick,out.mission.tick)
 // ---- every frame -----------------------------------------------------------------------------------
 let first=true
 out.update=dt=>{
  if(!(dt>0))return;time+=dt;rays=0
  if(first){first=false;const o=s.politics;out.settle();if(o)out.load(o)}
  try{
   listen(dt);S.tick(dt,s.p);out.B.tick(dt,S.list);out.car.tick(dt);doors(dt,S.list,dark());for(const f of out.parts)f(dt)
  }catch(e){if(out.errors.length<20){out.errors.push(String(e.stack||e));console.error(e)}}
  for(const e of S.errors.splice(0))if(out.errors.length<20){out.errors.push(String(e.stack||e));console.error(e)}
  if((keep-=dt)<0){keep=5;s.politics=out.save()}
 }
 let keep=5
 out.film=dt=>out.X.film(dt)
 out.heard=d=>out.car.heard(d)
 out.save=()=>({v:1,minds:S.save(),...out.more?.()})
 out.load=o=>{if(o?.v!==1)return;S.load(o.minds);out.restore?.(o)}
 out.offers=add=>{if(out.ready){out.alarm.offers(add);out.mission.offers(add)}};s.aim=()=>out.mission.mark();out.more=()=>({mission:out.mission.save(),alarm:out.alarm.save()});out.restore=o=>{out.mission.load(o.mission);out.alarm.load(o.alarm)}
 return out
}

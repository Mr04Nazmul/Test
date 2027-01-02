// The village in the rain. Each of them makes up his own mind (npc/brain/life.js):
// one runs for the nearest eaves and waits there with the others, one holds his
// umbrella or an arum leaf over him and goes on, the farmer with his hat works on,
// the children dance in it. When it stops they go back to where they were.
import {weather,umbrella,patience,drench} from '../npc/brain/life.js'
const {hypot,atan2,sin,cos,min,max,abs,PI}=Math
const WORKS=/sow|weed|hoe|cut|stack|plough|net|angle/
export function rains({out,ph,s,me,now}){
 const F=ph.folk,sky=ph.sky,done={shelter:0,home:0,hurry:0,work:0,carry:0,play:0,back:0,tea:0,none:0};let shower=0,wet=false,turn=0
 const o={done,get shower(){return shower}}
 const outside=p=>{const g=p.leg;return g&&!p.hid&&!p.down&&!p.afloat&&!p.river&&!g.room&&!g.bed&&!g.pray&&!g.recite&&!g.listens&&!g.sermon&&g.dress!=='white'&&p.px===p.px&&p.px!==undefined}
 // A call to prayer, a boat or a load does not wait.
 const bound=p=>{const g=p.leg,n=p.legs?.[p.hint+1],m=p.legs?.[p.hint+2];return !!(g.load||g.rig||g.wet||g.bathing||g.chair||g.dress==='white'||n?.pray||n?.dress==='white'||m?.pray||m?.dress==='white'||g.tool==='net'||g.tool==='rod')}
 function think(p){
  const w=F.of(p);if(!w)return;const g=p.leg,x=p.wx,roof=ph.shelter.over(p.px,p.ground,p.pz);if(roof===null)return
  if(roof&&!p.refuge){p.cover=null;p.haste=0;if(x.k!=='under')x.k='under';return}
  // First what lies open before him, then what he would have to go round a corner for.
  if(x.seek){const q=ph.shelter.find(x.seek,p.px,p.pz,p.ground,x.round?{far:true,most:13}:undefined);if(q===undefined)return;if(!q&&!x.round&&out.will.free(p)){x.round=true;x.seek={};return}x.seek=null;x.dry=q?hypot(q.x-p.px,q.z-p.pz)*(x.round?1.4:1):null;x.q=q;x.corner=x.round;x.round=false}
  else if(x.dry===undefined&&!bound(p)){x.seek={};x.round=false;return}
  const yard=w.house&&p.a.home&&p.src?.home?p.src.home.gate:null,home=yard?hypot(yard[0]-p.px,yard[1]-p.pz):null
  const c={hard:sky.shower.k,storm:sky.stormy(),hat:!!p.hat,cover:umbrella(w),works:g.k==='stay'&&(g.work||WORKS.test(g.clip||'')),dry:bound(p)?null:x.dry??null,home:home!==null&&home<70&&g.k==='move'?home:null,late:bound(p)&&g.k==='move'}
  const a=weather(w,c);x.k=a.k;x.next=now()+14+10*w.nature.calm;done[a.k]++;F.note('rain '+a.k,w);F.aim(w,a.k==='play'?'play':a.k==='work'?'work':'home',a.worth,'rain')
  p.cover=null;p.haste=0
  const off=()=>{if(!x.q)return false;if(!x.corner){go(p,w,x.q);return true}if(!out.will.free(p)||out.active.size>10)return false;out.will.dry(p,x.q,patience(w,sky.stormy()));return true}
  if(a.k==='shelter'&&off())return
  if(a.k==='play'){romp(p,w);return}
  if(a.k==='work')return
  if(umbrella(w))p.cover='umbrella';else if(w.sort!=='child'&&w.nature.clever>.6)p.cover='leaf'
  if(a.k!=='carry')p.haste=w.sort==='child'?.55:w.who.age>58?.2:.42
  // Standing about in the open with nothing to do there: under the next roof after all.
  if(g.k==='stay'&&a.k!=='carry')off()
 }
 function go(p,w,q){p.refuge={x:q.x,z:q.z,yaw:q.yaw,slot:ph.shelter.take(q),pace:w.sort==='child'?2.5:w.who.age>58?1.5:w.woman?1.9:2.3,t:0,long:patience(w,sky.stormy())};p.heed=null}
 // With another child if there is one, else for himself.
 function romp(p,w){
  const W=out.will;for(const q of out.people)if(q!==p&&q.px!==undefined&&hypot(q.px-p.px,q.pz-p.pz)<9&&W.free(p)&&W.free(q)&&W.will(q).nature.sort==='child'){W.play(p,q);return}
  p.wx.romp=now()+12
 }
 // One step of him who has left his way for a roof. Gives where he is and how he looks.
 o.step=(p,dt)=>{
  const r=p.refuge,w=F.of(p);r.t+=dt;r.px??=p.px;r.pz??=p.pz;const dx=r.x-r.px,dz=r.z-r.pz,l=hypot(dx,dz)
  if(l>.1&&!r.there){const v=min(r.pace,.6+l*2.4),k=min(1,v*dt/l);let ux=dx,uz=dz;r.px+=ux*k;r.pz+=uz*k;if(r.t>22)r.over=true;return {x:r.px,z:r.pz,yaw:atan2(dx,dz),v,over:r.over}}
  if(!r.there){r.there=r.t;if(w){w.stress*=.8}}
  const t=r.t-r.there;if(t>r.long||!wet&&t>2+6*(w?.nature.calm??.5)||p.leg.pray)r.over=true
  // With whoever waits there beside him he has a word, and where there is tea, tea.
  let yaw=r.yaw,clip='idle';if((r.look=(r.look||0)-dt)<0){r.look=2;r.mate=null;let m=1.9;for(const q of out.people)if(q!==p&&!q.hid&&q.px!==undefined&&(q.refuge?.there||q.leg?.k==='stay')&&!q.down){const d=hypot(q.px-r.px,q.pz-r.pz);if(d<m&&(w?.sort===F.of(q)?.sort||p.a.home===q.a.home)){m=d;r.mate=q}}
   if(r.mate&&!r.met){r.met=true;F.met(p,r.mate)}
   if(w&&!r.sip&&w.thirst>.3&&t>6&&w.sort!=='child'){const q=out.will.stall(p,1e9);if(q&&q.d<7&&F.weigh(w,'tea',.35+.6*w.thirst,{cost:10})>=.62&&F.pay(w,q.shop,10,'tea')){r.sip=r.t;w.thirst=0;done.tea++;F.note('tea in the rain',w)}}}
  if(r.sip&&r.t-r.sip<14)clip='eat';else if(r.mate?.px!==undefined){const a=atan2(r.mate.px-r.px,r.mate.pz-r.pz);yaw=a;clip=(r.t+p.a.i*1.7)%7<3?'talk':'chat'}
  return {x:r.px,z:r.pz,yaw,v:0,clip,over:r.over}
 }
 o.leave=p=>{if(p.refuge){ph.shelter.leave(p.refuge.slot);p.refuge=null;p.held_=true;done.back++}}
 o.tick=dt=>{
  const l=out.people,r=sky.raining();if(r&&!wet)shower++;wet=r;F.soaked=r||F.soaked&&now()-(o.dried||0)<400;if(r)o.dried=now()
  // Who goes on without a roof in a prayer, in bed or out of sight gives up his place.
  for(let n=0;n<14&&l.length;n++){
   const p=l[turn=(turn+1)%l.length];if(p.held_&&p.lag<14)p.held_=false
   if(p.refuge&&(p.dist>95||p.fray||p.down||!p.leg||p.hid))o.leave(p)
   if(!r){if(p.wx&&!p.refuge&&(p.wx.stop??=now()+3+9*(p.a.i%5)/5)<now()){p.wx=null;p.cover=null;p.haste=0}continue}
   if(!(p.dist<80)||p.refuge||p.fray||p.astray)continue
   if(!outside(p)){p.cover=null;p.haste=0;continue}
   if(p.cover){const v=ph.shelter.over(p.px,p.ground,p.pz);if(v!==null)p.dried=v}
   const x=p.wx??={k:null,next:now()+.3+1.6*((p.a.i*7)%10)/10}
   if(x.leg!==p.leg){x.leg=p.leg;x.next=min(x.next,now()+1);x.dry=undefined}
   if(x.stop)x.stop=undefined
   if(now()>x.next){if(x.k&&!x.seek&&x.k!=='under')x.dry=undefined;think(p)}
   const w=F.of(p);if(w&&x.k&&x.k!=='under'&&x.k!=='carry')drench(w,dt*l.length/14,x.k==='play')
  }
 }
 return o
}

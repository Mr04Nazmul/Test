import {confidence} from './npc/brain/person.js'
import {fits,now as air} from './sense.js'
import {register} from './said.js'
import {FRAY} from './words.js'
import {mood,moodIn,line as spirit} from './moods.js'
// What goes on in the people of the village: gladness, fear, anger, and what
// they remember of him. One who is afraid runs to some other place, hides there,
// calls the police if it was bad enough, and goes on with his day from there.
import {Vector3 as V} from 'three'
import {reach,pos} from './body/reach.js'
import {afoot} from './afoot.js'
const {hypot,atan2,sin,cos,min,max,abs}=Math,pick=a=>a[Math.floor(Math.random()*a.length)]
export const SAY={
 afraid:['ও মাগো! বাঁচান!','ভাই, মাইরেন না!','পালাই! পালাই!','কে আছেন, বাঁচান!','আমি কী করছি ভাই!'],
 again:['আবার আইতেছে! ও আল্লাহ!','আমার পিছে লাগছেন ক্যান!','দূরে থাকেন কইলাম!'],
 calm:['উফ… জানডা বাঁচল','ওইখানে আর যামু না','বুকটা এখনো কাঁপতেছে','লোকটা পাগল নাকি!'],
 phone:['হ্যালো, থানা? এইখানে একজন মারধর করতেছে!','হ্যালো পুলিশ! তাড়াতাড়ি আসেন ভাই!','স্যার, একটা লোক সবাইরে মারতেছে!'],
 phoned:['পুলিশ আইতেছে, এইবার বুঝবি!','থানায় জানাইছি'],
 glad:['আপনি মানুষটা ভালো ভাই!','মনটা ভালো হইয়া গেল','আল্লাহ আপনার ভালো করুক','হা হা, ভালোই আছি ভাই!'],
 happy:['আজকে আবহাওয়াটা সুন্দর!','হা হা হা!','আইজ মনটা বড় ভালো','ধান এইবার ভালো হইব','আহা, কী বাতাস!'],
 hurt:['উফ! লাগছে!','আহ্‌! এইডা কী করলেন!','ও বাবা গো!'],
 angry:['আয় দেখি, কত সাহস তোর!','আজকে তোরে ছাড়ুম না!','আমার গায়ে হাত দিলি!'],
 dodge:['আরে আরে! দেইখা চালান!','ওই মিয়া, চোখ নাই?','আস্তে চালান ভাই!','উফ! অল্পের জন্য বাঁচলাম!'],
 gawk:['পুলিশ ধরছে! ভালো হইছে।','দেখছেন, পুলিশ লোকটারে নিয়া যাইতেছে!','আহারে, কী করছিল লোকটা?','এইবার বুঝবো মজা!','যাক, এখন শান্তি।'],
 cops:['পুলিশ আইছে! কী হইছে?','ওই দেখেন, পুলিশ দৌড়াইতেছে!'],
 wreck:['আরে আরে! লাগছে নাকি ভাই?','ইশ! খুব ব্যথা পাইছেন?','আস্তে উঠেন ভাই, আস্তে!'],
 shy:['আমার কাছে আইবেন না!','আপনারে আমি চিনি, দূরে থাকেন','ওই যে, ওই লোকটা!'],
 evicted:{flee:['দোকান নেন ভাই, আমারে ছাড়েন!','যাইতেছি ভাই, যাইতেছি! মাইরেন না!'],
  fight:['আমার দোকান থেইকা আমারে বাইর করবি? আয়!','বাপের দোকান পাইছস? আয় দেখি!'],
  quarrel:['দোকান কি আপনার বাপের? বাইর হন!','আমি যামু না! কী করবেন করেন!']},
 quarrel:['মুখ সামলাইয়া কথা কন!','ভদ্রলোকের এই ব্যবহার?','দিনে-দুপুরে মাস্তানি!','মানুষ ডাকুম কইলাম!','এখনই থানায় ফোন দিতেছি!'],
 back:['দোকান খুললাম, আসেন ভাই','আর ঝামেলা কইরেন না ভাই'],
}
register(SAY);register(FRAY)
// The old and the women get away; the young men and the police do not.
// A woman never quarrels and never raises a hand: she is afraid, and runs.
const lady=a=>!a.police&&(a.meek||a.appearance===2||a.appearance===4)
// A brave one who is worn out, ill or scared has no heart for it; now and then a
// quiet one has. How he is when it begins counts, and stays so until it is over.
const heart=a=>{const w=a.soul;if(w&&!(a.angry>0||a.quarrel||a.away||a.fall||a.knock||a.strike||a.beaten||w.health<.97&&a.heart!==undefined))a.heart=confidence(w);return a.heart??.5}
const bold=a=>{if(lady(a))return false;if(a.police||a.riled>0)return true;const c=heart(a);return a.brave||a.keeper&&a.nature==='fight'?c>.2:c>.76}
const HARSH=new Set([...FRAY.rage,...FRAY.help,...FRAY.won,...SAY.angry,...SAY.quarrel,SAY.dodge[1],SAY.phoned[0],SAY.again[2]])
export function temper(s,ph,residents,cam){
 const walk=afoot(ph)
 let clock=0,spoke=0
 // How he moves, on foot or on whatever wheels.
 const was=new V().copy(s.p),pace={x:0,z:0,v:0}
 // ---- words: heard, never written over a head ----------------------------------
 const boxes=Array.from({length:5},()=>({a:null,until:0}))
 const words=[]
 function say(a,line,time=2.8){
  // Where people pray nobody talks, he least of all.
  if(!line||!a.model||s.visit||!fits(line))return false
  // In a brawl not everybody shouts at once: the view stays free.
  if(s.fight>0&&!a.police&&boxes.filter(b=>b.a&&b.a!==a&&clock<b.until).length>=2)return false
  if(HARSH.has(line)&&lady(a))line=pick(SAY.afraid)
  if(a.meek)line=pick(['ও মাগো!','ভাইয়া, মাইরেন না!','পালা! পালা!'])
  if(ph.said&&!(line=ph.said.choose(a.crowd||a.id,voiceOf(a),line)))return false
  const b=boxes.find(b=>b.a===a)||boxes.find(b=>!b.a)||boxes.reduce((x,y)=>x.until<y.until?x:y)
  // Heard from his mouth, as long as he speaks.
  {const l=voiced(a,line);if(l)ph.said?.done(a.crowd||a.id,line);time=max(time,.3+l)}a.tone=moodIn(line);a.toned=clock+time
  b.a=a;b.until=clock+time;words.push([a.id,line]);if(words.length>40)words.shift();return true
 }
 const VOICE={1:'m1',2:'w',3:'m2',4:'w',5:'m2',6:'m1'}
 const voiceOf=a=>a.voice||(a.police?'pl':VOICE[a.appearance]||'m1')
 const voiced=(a,line)=>s.voice?.say(a.crowd||a.id,voiceOf(a),line,()=>{const p=a.model?.position;if(p)a.mouth={x:p.x,y:p.y+1.5,z:p.z};return a.mouth||{x:s.p.x,y:s.p.y+99,z:s.p.z}},a.police?/আলম|রফিক/.test(a.name)?1.09:/হাসান/.test(a.name)?.93:1:a.appearance===3?.93:a.id==='05-Nahid'?1.05:1)||0
 function hush(){for(const b of boxes)if(b.a&&(clock>b.until||!b.a.model||s.visit))b.a=null}
 const foot=(a,p)=>({x:p.x,y:p.y-a.h/2,z:p.z})
 const go=(a,p,x,z,dt,pace,stop,y)=>{const q=walk.toward(a.nav??={},foot(a,p),x,z,dt,{self:a.body,collider:a.collider,stop,y});return q&&(q.waiting?{face:true,go:false,dx:0,dz:0,free:false}:{face:false,go:true,dx:q.x,dz:q.z,free:true,pace:min(pace,.7+q.l*1.8)})}
 const stay=(face=true)=>({face,go:false,dx:0,dz:0,free:false})
 // ---- fear -------------------------------------------------------------------
 function flee(a,line=pick(SAY.afraid)){
  a.wave=0;a.pause=0;a.angry=0;a.guard=0;a.riled=0;a.tell=null;a.quarrel=null;a.acting?.stop();a.fearful=clock+200;a.joy=0
  a.away={k:'run',t:0};a.nav={};if(line)say(a,line)
 }
 const wheels=()=>s.riding||ph.police?.driving
 const calls=a=>a.wantsCall&&ph.law?.due
 function away(a,p,range,dt){
  const w=a.away;w.t+=dt;a.pause=0;a.wave=0
  if(w.k==='run'){
   // The fright goes through her first; then she runs.
   if(w.t<(w.shock||0))return stay()
   w.goal??=walk.refuge(foot(a,p),s.p,a.body)
   if((a.nav?.stuck||0)>2&&(w.tries=(w.tries||0)+1)<6){w.goal=walk.refuge(foot(a,p),s.p,a.body,6,18);a.nav={}}
   if(w.t>(w.cry??2.2)&&range<9){w.cry=w.t+3+Math.random()*3;if(Math.random()<.6)say(a,pick(SAY.afraid),1.8)}
   const m=w.t<15&&go(a,p,w.goal.x,w.goal.z,dt,range<10?a.vigorous||3.7:2.9,.7);if(m)return m
   // Not far enough yet, as from inside a shop: on to somewhere else.
   if(range<11&&(w.hops=(w.hops||0)+1)<5){w.goal=null;w.t=0;w.cry=9;a.nav={};return stay(false)}
   w.k='hide';w.t=0;a.x=p.x;a.z=p.z;a.nav={};return stay()
  }
  if(w.k==='hide'){
   // He comes after him: on to the next place.
   if(range<5&&!s.custody){w.k='run';w.t=0;w.goal=null;w.tries=w.hops=0;w.cry=1.5;a.acting?.stop();if(Math.random()<.7)say(a,pick(SAY.again));return stay()}
   if(calls(a)&&w.t>1.6&&!w.called){
    if(!w.rings){w.rings=w.t;a.acting?.start('phone');say(a,pick(SAY.phone),3.6)}
    if(w.t-w.rings>3.6){w.called=true;a.wantsCall=false;a.acting?.stop();ph.law.call(a)}
    return stay(range<14)
   }
   if(w.t>(w.called?w.rings+5:3.5)&&!w.said){w.said=true;say(a,pick(w.called?SAY.phoned:SAY.calm))}
   if(w.t>(w.called?11:8)+(a.i%4)*2.5){
    if(a.keeper){w.k='wait';w.t=0}
    else{w.k='on';settle(a,p)}
   }
   return stay(range<14)
  }
  if(w.k==='wait'){
   // The shop is his living: he goes back once the man has gone from there.
   const b=a.keeper,x=b.matrix.elements[12],z=b.matrix.elements[14]
   if(range<4.5){w.k='run';w.t=0;w.goal=null;say(a,pick(SAY.again));return stay()}
   if(!s.custody&&hypot(s.p.x-x,s.p.z-z)<9&&w.t<70)return stay(range<12)
   // To the opening beside the counter, in through it, and to his place.
   const way=[[1.2,1.2],[1.2,-.95],[-.5,-1.05]],g=way[w.leg||=0]&&new V(way[w.leg][0],0,way[w.leg][1]).applyMatrix4(b.matrix),m=g&&go(a,p,g.x,g.z,dt,1.6,w.leg?.25:.5)
   if(m&&w.t<130)return m
   if(w.t<130&&w.leg<2){w.leg++;a.nav={};return stay(false)}
   a.leaving=true;return stay()
  }
  a.away=null;return null
 }
 // From now on he is to be found here: his walk goes from this place to another.
 function settle(a,p){
  const f=foot(a,p),g=walk.refuge(f,s.p,a.body,5,10);a.x=p.x;a.z=p.z;a.bx=g.x;a.bz=g.z;a.offset=0;a.toward=false;a.away=null;a.nav={};a.blocked=1;a.pause=1;a.sheltered=true
 }
 // ---- anger with words ---------------------------------------------------------
 function scold(a,lines,then){a.quarrel={t:0,next:.2,n:0,lines,then};a.nav={}}
 function quarrel(a,p,range,dt){
  const q=a.quarrel;q.t+=dt;a.pause=0;a.wave=0
  if(q.t>q.next){q.next=q.t+2.7;if(q.n>=q.lines.length||range>12){a.quarrel=null;q.then?.();return stay()}say(a,q.lines[q.n++],2.6)}
  a.point=min(1,(a.point||0)+dt*4)
  if(range>1.7&&range<9&&!q.stays){const m=go(a,p,s.p.x,s.p.z,dt,2.2,1.45);if(m)return m}
  return stay()
 }
 // Pushed about: first he is told off, and the second time he gets it hot.
 function pushed(a){
  if(a.police||a.away||a.quarrel||a.fall||a.angry>0||s.fight>0)return
  a.nudges=clock-(a.nudged??-99)<70?(a.nudges||0)+1:1;a.nudged=clock;a.joy=max(0,(a.joy||.4)-.2);ph.memory?.wrong('push',a)
  const l=spirit(a.id,lady(a),a.nudges>1?'curse':'scold',a.brave);a.wave=0;if(say(a,l,3)){spoke=clock;a.talk={who:s,until:a.toned+2.2};ph.chatter?.met(a,l)}
 }
 const HEATED=new Set(['cross','scold','curse'])
 const heated=a=>clock<(a.toned||0)&&HEATED.has(a.tone)
 // What his hands say when he listens, waits or asks: from brain/express.js. Each hand
 // has a place measured from a joint (x outwards), and a way the elbow points.
 const SIGNS={heart:{R:['Spine1',-.03,0,.20]},worry:{R:['Head',.085,0,.07]},ponder:{R:['Head',.02,-.10,.13],L:['Spine1',-.06,-.16,.19]},plead:{R:['Spine1',.022,.02,.26],L:['Spine1',.022,.02,.26]},point:{R:['RightArm',.10,.02,.48]},comfort:{R:['RightArm',-.06,-.05,.44]},soothe:{R:['RightArm',-.06,-.28,.42]},hips:{R:['Hips',.18,.05,.02],L:['Hips',.18,.05,.02]},refuse:{R:['RightArm',-.02,-.05,.33]},explain:{R:['RightArm',.02,-.26,.28],L:['LeftArm',.02,-.28,.27]},count:{R:['Spine1',.02,-.04,.27],L:['Spine1',.05,-.08,.25]},brow:{R:['Head',.04,.09,.12]},whisper:{R:['Head',.06,-.05,.17]},hail:{R:['RightArm',.10,.42,.16]}}
 function signs(a){
  const free=a.rig&&!a.acting?.id&&!a.strike&&!a.point&&!(a.chat>.05)&&!(a.cower>.03)&&!(a.scare>.03)&&!(a.wave>0)&&!(a.vx*a.vx+a.vz*a.vz>.5),want=free&&a.sign&&SIGNS[a.sign]?a.sign:null
  if(want&&!(a.signed>.04))a.shown=want;a.signed=(a.signed||0)+((want&&want===a.shown?1:0)-(a.signed||0))*.10;const S=SIGNS[a.shown];if(!S||!(a.signed>.03)||!a.rig)return
  const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),t=clock*3+(a.i||0),sway=a.shown==='refuse'?.07*sin(clock*6):a.shown==='brow'?.05*sin(clock*3.4):0;a.model.updateMatrixWorld(true)
  for(const [k,side,n] of [['R','Right',-1],['L','Left',1]]){const o=S[k];if(o&&b[o[0]])reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],pos(b[o[0]]).add(l(n*(o[1]+sway),o[2]+.012*sin(t),o[3])),l(n,a.shown==='hips'?.05:-.8,a.shown==='hips'?-.8:0),a.signed*.95)}
 }
 // The arm that goes with it: pointing and wagging at him.
 function gesture(a){
  // Who speaks lets a hand speak along, and nods.
  const talks=s.voice?.talking(a.id)&&!a.acting?.id&&!a.strike&&!a.angry&&!(a.wave>0)&&!(a.vx*a.vx+a.vz*a.vz>1)&&!a.custody&&!a.duty?.busy?1:0;a.chat=(a.chat||0)+(talks-(a.chat||0))*.09
  const tone=clock<(a.toned||0)?a.tone:null,heavy=a.mood==='moved'&&!a.police&&!a.away&&!a.quarrel&&!a.meet&&!(a.angry>0)&&!a.acting?.id?1:0;a.bowed=(a.bowed||0)+(heavy-(a.bowed||0))*.04
  if(a.bowed>.02&&a.rig){const b=a.rig.bones;b.Head.rotateX(.20*a.bowed);b.Spine1?.rotateX(.07*a.bowed)}
  if(a.chat>.03&&a.rig&&!a.point&&!(a.scare>.03)&&(tone==='moved'||tone==='fond')){const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q)
   // A hand on the heart.
   b.Head.rotateX((tone==='moved'?.27:.05)*a.chat);b.Head.rotateZ(.09*a.chat*sin(clock*1.1));a.model.updateMatrixWorld(true)
   reach(b.RightArm,b.RightForeArm,b.RightHand,pos(b.Spine1||b.Spine).add(l(-.03,-.01+.012*sin(clock*2),.20)),l(-1,-.7,.1),a.chat*.95)
  }else if(a.chat>.03&&a.rig&&!a.point&&!(a.scare>.03)&&tone==='funny'){const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),j=.5+.5*sin(clock*15),k=a.chat
   // Shaking with laughter, a hand on the belly.
   b.Spine.rotateX((.10+.05*j)*k);b.Head.rotateX((-.20+.06*j)*k);b.Head.rotateZ(.10*sin(clock*2.2)*k);a.model.updateMatrixWorld(true)
   reach(b.RightArm,b.RightForeArm,b.RightHand,pos(b.Spine1||b.Spine).add(l(-.03,-.10+.015*j,.19)),l(-1,-.6,0),k*.95)
  }else if(a.chat>.03&&a.rig&&!a.point&&!(a.scare>.03)&&!a.police){const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),t=clock*3.1+(a.i||0),v=.5+.5*sin(t)
   reach(b.RightArm,b.RightForeArm,b.RightHand,pos(b.RightArm).add(l(.02-.10*v,-.30+.12*sin(t*1.7),.30+.05*v)),l(-.7,-1,-.2),a.chat*.92)
   b.Head.rotateX(.045*sin(t*2.3)*a.chat);b.Head.rotateZ(.035*sin(t*.9)*a.chat)}
  // Startled: both hands up before the chest.
  const up=a.dodge&&a.dodge.t-a.dodge.ran>.15&&a.dodge.t-a.dodge.ran<1.7?1:0;a.scare=(a.scare||0)+(up-(a.scare||0))*.16
  if(a.scare>.03&&a.rig){const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q);for(const [side,k] of [['Left',1],['Right',-1]])reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],pos(b[side+'Arm']).add(l(-k*.03,.03,.34)),l(k*.9,-1,-.2),a.scare)}
  // Bent low, head down, both arms before the face.
  const near=hypot(a.model.position.x-s.p.x,a.model.position.z-s.p.z)<9
  const low=lady(a)&&!a.acting?.id&&(a.knock||a.sore>0&&!a.away||a.away&&near&&(a.away.k==='run'&&a.away.t<(a.away.shock||0)||a.away.k==='hide'&&a.away.t<3.4)||a.vx*a.vx+a.vz*a.vz<.16&&a.away?.k==='run'&&near)?1:0
  a.cower=(a.cower||0)+(low-(a.cower||0))*(low?.24:.12)
  if(a.cower>.03&&a.rig){const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),k=a.cower,t=.012*sin(clock*31+(a.i||0))
   b.Spine.rotateX(.26*k);b.Spine1?.rotateX(.14*k);b.Head.rotateX(.34*k);b.Head.rotateY((.22+t)*k);a.model.updateMatrixWorld(true)
   for(const [side,n] of [['Left',1],['Right',-1]])reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],pos(b.Head).add(l(n*.075+t,.05+(n>0?.03:0),.19)),l(n*.7,-1,.15),k)}
  if(!a.police)signs(a)
  const w=a.point||0;if(w<.02||!a.rig||a.acting?.id)return
  const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),beat=.5+.5*sin(clock*9)
  const goal=pos(b.RightArm).add(l(-.02+.03*sin(clock*2.1),-.02+.12*beat,.46));reach(b.RightArm,b.RightForeArm,b.RightHand,goal,l(-.8,-1,.1),w)
  for(const d of ['Middle','Ring','Pinky'])for(let j=1;j<=3;j++)b['RightHand'+d+j]?.rotateX(1.1*w)
  b.Head.rotateX(.05*sin(clock*8)*w)
 }
 // ---- every step ------------------------------------------------------------------
 // null leaves him to his own business.
 // An accident: those near by come to see whether he is hurt.
 let mishap=null
 function wreck(speed){if(speed>2.2&&!ph.law?.state.stage)mishap={until:clock+9+speed,said:0,next:clock+1.1,who:new Set()}}
 function help(a,p,range,dt){
  const w=mishap;if(!s.fall&&pace.v>.8)w.until=min(w.until,clock+1.2);if(clock>w.until){mishap=null;return null}
  if(!w.who.has(a)){if(w.who.size>=3||range>16)return range<11?stay():null;w.who.add(a);a.acting?.stop();a.wave=0}
  a.pause=0
  if(range<8&&clock>w.next&&w.said<w.who.size+1&&a!==w.last){w.said++;w.last=a;w.next=clock+2.8;say(a,pick(SAY.wreck),3)}
  if(range>1.9+.35*[...w.who].indexOf(a)){const m=go(a,p,s.p.x,s.p.z,dt,3.1,1.7);if(m)return m}
  return stay()
 }
 function tick(a,p,range,dt){
  if(heated(a)&&!a.away&&!a.fall)a.point=min(.95,(a.point||0)+dt*3);else if(a.point&&!a.quarrel)a.point=max(0,a.point-dt*4)
  if(!a.police&&!(a.minded>clock)){heart(a);a.minded=clock+1+Math.random();a.mood=mood(a.seed_??=[...a.id].reduce((h,c)=>(h*31+c.charCodeAt(0))%997,7),air.t,s.school?.day||0,{joy:a.soul?min(1,(a.trust?a.joy*.5:.0)+a.soul.joy*.8):a.trust?a.joy:.4,sore:clock-(a.nudged??-99)<50||a.soul&&(a.soul.anger>.45||a.soul.stress>.6)})}
  // Something with wheels comes straight at him: he runs out of its way, and
  // stands there with his hands up until it is past.
  if(!a.police&&!a.meet){
   const f=foot(a,p),w=ph.danger.threat(f.x,f.y,f.z,a.dodge?.k||0,a.dodge?1.05:.75)
   if(w){
    if(!a.dodge){a.dodge={t:0,ran:0,k:w.k};a.acting?.stop();a.wave=0;a.point=0;a.quarrel=a.calling=null;a.joy=max(0,(a.joy||0)-.15);if(range<17)say(a,pick(w.car.police&&Math.random()<.4?SAY.afraid:SAY.dodge),2.2)}
    const q=a.dodge;q.k=w.k;q.ran=q.t;q.x=w.x;q.z=w.z;q.t+=dt;q.held=(a.blocked||0)>.4?(q.held||0)+dt:0;if(q.held>.3){q.k=-q.k;q.held=0;a.blocked=0}
    return {face:false,go:true,dx:w.x,dz:w.z,free:true,pace:4.1}
   }
   if(a.dodge){
    const q=a.dodge,c=ph.danger.near(f.x,f.y,f.z);q.t+=dt;if(c&&q.t<30)q.calm=0;else q.calm=(q.calm||0)+dt
    if(q.t-q.ran<.22)return {face:false,go:true,dx:q.x,dz:q.z,free:true,pace:3}
    if(q.t-q.ran<1.3||q.calm<.8)return {yaw:c?atan2(c.x-f.x,c.z-f.z):undefined,face:!c,go:false,dx:0,dz:0,free:false}
    a.dodge=null
   }
  }
  if(a.away)return away(a,p,range,dt)
  // He need not touch her: raised fists are enough.
  if(lady(a)&&s.fight>0&&range<6.5&&!a.meet&&!s.custody&&!s.fall&&abs(p.y-a.h/2-s.p.y)<1.5){a.quarrel=null;flee(a,clock-(a.shrieked||-9)>2.5?pick(SAY.afraid):null);a.shrieked=clock;a.away.shock=.4+.25*Math.random();return away(a,p,range,dt)}
  if(a.quarrel)return quarrel(a,p,range,dt)
  if(a.police)return null
  if(mishap&&!a.keeper&&!a.meet&&!a.angry&&!a.calling&&!((a.fearful||0)>clock)){const m=help(a,p,range,dt);if(m)return m}
  // Deep in talk with somebody: he stays and faces him.
  if(a.talk){const q=a.talk;if(clock<q.until&&!((a.fearful||0)>clock&&range<4)){const f=foot(a,p);return {yaw:q.who===s?atan2(s.p.x-f.x,s.p.z-f.z):atan2(q.who.model.position.x-f.x,q.who.model.position.z-f.z),face:false,go:false,dx:0,dz:0,free:false}}a.talk=null}
  // On the phone in front of him, not afraid of him at all.
  if(a.calling){
   const q=a.calling;if(!q.t){a.acting?.start('phone');say(a,pick(SAY.phone),3.6)}
   q.t+=dt;if(q.t>3.8&&!q.done){q.done=true;a.wantsCall=false;a.acting?.stop();say(a,SAY.phoned[0],3);ph.law?.call(a)}
   if(q.t>7)a.calling=null
   return stay()
  }
  if(a.keeper&&!a.angry&&!a.flee&&!(a.sore>0)&&!a.point&&calls(a)&&range<9){a.calling={t:0};return stay()}
  if(a.keeper&&!a.angry&&!(a.sore>0)&&(range>9||s.custody)){a.away={k:'wait',t:0};a.nav={};return stay()}
  // Somebody is being taken away, or the police run past: that is worth a look.
  // What he makes of it and where he stands for it: brain.js.
  if(!a.meet&&!a.keeper){const m=ph.brain?.resident(a,p,range,dt);if(m)return m}
  a.joy=max(0,(a.joy??.35+.1*(a.i%4))-dt*.0008)
  // They meet again, and he has not forgotten.
  if(range<7.5&&range>.6&&!a.meet&&!a.talk&&!a.keeper&&!s.custody&&!s.sleep&&!s.fall&&!(s.fight>0)&&!a.angry&&!(a.sore>0)&&!(clock<(a.recalled??0))&&abs(p.y-a.h/2-s.p.y)<1.5&&!wheels()){
   const m=ph.memory?.recall(a)
   if(!m)a.recalled=clock+4
   else if(ph.memory.age(a)<14)a.recalled=clock+3
   else{
    const w=ph.memory.bad(a),sort=lady(a)?'woman':a.brave||(a.i*5+a.id.length)%4?'bold':'timid',l=ph.memory.word(a,sort)
    a.recalled=clock+180+40*(a.i%3);spoke=clock;a.acting?.stop();a.wave=0
    if(w>=4&&sort==='bold'){a.fearful=0;scold(a,[l,pick(SAY.quarrel)]);return quarrel(a,p,range,dt)}
    if(w>=4||w>=2&&sort!=='bold'&&range<4.5){flee(a,l);a.away.shock=.35;return away(a,p,range,dt)}
    if(say(a,l,3)){a.talk={who:s,until:a.toned+1.6};if(!w)ph.chatter?.met(a,l);if(w>1)a.point=.01}
   }
  }
  // Whom he has hurt once keeps away from him.
  if((a.fearful||0)>clock&&!a.meet&&!s.custody){
   if(range<4.2){if(!bold(a))flee(a,pick(SAY.shy));return null}
   if(range<9&&clock-spoke>9&&Math.random()<dt*.4){spoke=clock;say(a,pick(SAY.shy))}
   return null
  }
  if(range<6.5&&range>1.2&&clock-spoke>13&&clock-(a.aired??-999)>300&&(!s.voice||s.voice.quiet)&&!s.riding&&!s.custody&&!(s.fight>0)&&!a.keeper&&!a.acting?.id&&!s.voice?.talking('me')&&Math.random()<dt*.16){
   const merry=a.mood==='funny'&&Math.random()<.3,l=merry?pick(SAY.happy):spirit(a.id,lady(a),a.mood||'grave',a.brave)
   spoke=a.aired=clock;s.voice?.aired();if(say(a,l,3)){a.talk={who:s,until:a.toned+2.6};if(range<5)ph.chatter?.met(a,l)}
  }
  return null
 }
 // A friendly word or hand does him good.
 function please(a){a.joy=min(1,(a.joy||.4)+.4);a.trust=(a.trust||0)+1;a.fearful=0;const was=ph.memory?.amends(a);a.recalled=clock+120;say(a,was?ph.memory.sorry(lady(a)?'woman':'man'):pick(SAY.glad),3.2)}
 // What a blow does to him.
 function hurt(a,name){
  if(a.police)return
  a.joy=0;a.trust=0;a.quarrel=a.calling=null;a.acting?.stop();a.wantsCall=true
  // Most men hit back when they are hit themselves; some never do.
  if(!lady(a)&&!a.keeper&&!a.beaten&&(a.i*5+a.id.length)%4)a.riled=clock+60
  if(a.away){a.away=null}
  // Each blow hurts more than the one before; he does not cry out at every one.
  if(name!=='shove'&&clock-(a.moaned||-9)<(a.fall?2.6:1.1))return
  a.moaned=clock;const k=lady(a)?SAY.hurt:a.fall?FRAY.downed:(a.vital??100)<48?FRAY.badly:FRAY.hurt;say(a,pick(k),1.6)
 }
 // Those who see it get out of the way, or come closer to look.
 function alarm(victim){
  ph.fray?.alarm(victim)
  for(const a of residents){
   if(a===victim||a.police||!a.model||a.fall||a.away||a.meet||a.angry>0)continue
   const q=a.body.translation(),d=hypot(q.x-s.p.x,q.z-s.p.z);if(d>13)continue
   if(bold(a)&&!a.keeper){if(d<8&&Math.random()<.5)scold(a,[pick(SAY.quarrel),pick(SAY.quarrel)])}
   else{a.wantsCall=true;flee(a,Math.random()<.6?pick(SAY.afraid):null)}
  }
 }
 return {SAY,pushed,voiced,wreck,tick,flee,hurt,please,alarm,scold,say,settle,gesture,bold,lady,walk,go,stay,foot,words,update(dt){clock+=dt;if(dt>0){pace.x+=((s.p.x-was.x)/dt-pace.x)*.35;pace.z+=((s.p.z-was.z)/dt-pace.z)*.35;pace.v=hypot(pace.x,pace.z);if(pace.v>40)pace.x=pace.z=pace.v=0;was.copy(s.p)}hush()},get clock(){return clock},get mishap(){return !!mishap&&clock<mishap.until}}
}

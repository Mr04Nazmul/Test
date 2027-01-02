// Why a face looks as it does: what somebody goes through just now, put into
// one of the feelings of feel.js. For the people of the village, for those of
// the school and the fields, and for him.
import * as T from 'three'
import {createFeeling} from './feel.js'
import {time} from './shader.js'
import {moodIn} from '../moods.js'
const {hypot,min,max,abs,sin,PI}=Math
// The seven moods of a day, as they show while he speaks, and more faintly else.
const MOOD={funny:'laugh',grave:'doubt',moved:'cry',cross:'angry',scold:'angry',curse:'rage',fond:'happy'}
const QUIET={funny:['happy',.55],grave:['calm',1],moved:['sad',.9],cross:['angry',.55],scold:['angry',.45],curse:['angry',.7],fond:['kind',1]}
// What it does to somebody near by to see him so.
const ANSWER={laugh:'happy',cry:'sad',sad:'sad',pain:'sad',rage:'afraid',angry:'doubt',afraid:'surprised',scream:'surprised',surprised:'surprised'}
const CALLS=[['happy',.8],['doubt',.7],['laugh',.7],['sad',.8]]
const at=new T.Vector3()
const seen=s=>at.set(s.p.x,s.p.y+1.55,s.p.z)
// ---- people of the village, traders, police ------------------------------------
function resident(a,s,ph){
 const clock=ph.temper?.clock||0,police=a.police,lady=ph.temper?.lady(a)
 if(a.fall)return a.fall.rising?['strain',.8]:['pain',1]
 if(a.knock)return ['pain',1]
 if(a.strike)return ['rage',1]
 if(a.dodge)return ['scream',.8]
 if(a.away){const w=a.away;if(w.k==='run')return w.t<1.1?['scream',1]:['afraid',1];if(w.k==='hide')return lady||a.i%3===0?['cry',.9]:['afraid',.8];return ['sad',.8]}
 if(a.sore>0)return lady?['cry',1]:['pain',.7]
 if(a.angry>0)return (a.vital??100)<40?['strain',1]:['rage',.8]
 if(a.quarrel||a.point>.3&&!police)return ['rage',.75]
 if(a.devout?.w>.2)return ['devout',1]
 if(a.calling)return ['afraid',.6]
 if(police)return ph.law?.state.stage==='chase'?['rage',.75]:s.custody?['angry',.45]:s.voice?.talking(a.id)?['doubt',.8]:['calm',1]
 if((a.fearful||0)>clock)return ['afraid',.55]
 if(ph.temper?.mishap&&a.model.position.distanceTo(s.p)<9)return ['afraid',.5]
 if(a.meet)return ['happy',.95]
 if(clock<(a.toned||0)&&MOOD[a.tone])return [MOOD[a.tone],a.tone==='moved'?.8:.9]
 if(a.wave>0)return ['happy',1]
 const id=a.acting?.id;if(id==='yawn'||a.living?.active==='Yawn')return ['yawn',1]
 if(id==='phone')return CALLS[a.i%4];if(id==='eat'||id==='tea')return ['kind',1];if(id==='smoke')return ['tired',.5]
 if(a.talk)return a.talk.who===s||!a.talk.who?.tone?['kind',1]:[MOOD[a.talk.who.tone]==='laugh'?'happy':'kind',.8]
 if(a.man?.mien)return a.man.mien
 return a.joy>.75?['happy',.6]:QUIET[a.mood]||['calm',1]
}
// `a.lip` is his face. Called for every drawn frame.
export function showResident(a,s,ph,dt){
 const f=a.lip;if(!f)return
 f.value+=((s.voice?.mouth(a.id)||0)-f.value)*min(1,dt*22)
 const p=a.model.position,d=hypot(p.x-s.p.x,p.z-s.p.z)
 // Too far away to be seen: no work.
 if(d>26)return
 const [n,k]=resident(a,s,ph);f.feel(n,k)
 const id=a.acting?.id;f.chew=['eat','tea','water'].includes(id)?1:0
 const m=s.shows;if(m&&d<7&&f.answered!==m&&m.age>.7&&!a.angry&&!a.away&&!a.fall&&!a.strike&&ANSWER[m.name]){f.answered=m;f.flash(ANSWER[m.name],2.8,.85)}
 // Eyes on him, or on whom he talks with.
 const o=a.talk?.who,you=o&&o!==s&&o.model?.position
 const e=a.man?.seen;f.look(n==='devout'?null:you?at.set(you.x,you.y+1.5,you.z):e?at.set(e.x,(e.y??p.y)+1.5,e.z):d<7&&!a.man?seen(s):null);f.tick(dt)
}
// ---- the many: school, fields, passengers --------------------------------------
const BED=/lie|bed|sleep/,PRAY=/sujud|jalsa|qiyam|ruku|dua|mat|stand-pray|salam-/,PLAY=/cheer|toss|jump|hoop|kick|hurl|dive|flick|run/
function pupil(p,s){
 const c=p.clip||'',k=p.act?.k,i=p.a.i||0,g=p.leg||{}
 if(p.down)return p.down.k==='stand'?['strain',.8]:['pain',1]
 if(k==='flee')return p.act.t<1.1?['scream',.9]:i%3&&!p.a.teacher?['afraid',1]:['cry',.9]
 if(k==='fight'||k==='fray'||k==='chase')return ['rage',.85]
 if(k==='reel')return ['pain',1]
 if(k==='laugh')return ['laugh',1]
 if(k==='tell')return ['angry',.7]
 if(p.fray)return ['rage',.7]
 if(c==='reel'||c==='cower')return c==='reel'?['pain',1]:['cry',.8]
 if(g.k==='bed'||g.bed&&BED.test(c))return ['sleep',1]
 if(g.pray||PRAY.test(c)&&p.par)return ['devout',1]
 if(c==='shrink')return ['shy',1]
 if(c==='scold')return ['angry',.8]
 const tone=p.lip>.01||p.feels>0?p.toned:null;if(tone&&MOOD[tone])return [MOOD[tone],.85]
 if(k==='greet'||k==='come'||c==='salam')return p.nature==='shy'?['shy',1]:['happy',.9]
 if(p.man?.mien&&!PLAY.test(c))return p.man.mien
 if(PLAY.test(c))return i%4?['happy',1]:['laugh',.8]
 if(p.a.teacher&&!p.par)return p.nature==='strict'?['doubt',.6]:['kind',.7]
 if(c==='talk'||c==='chat')return i%3?['happy',.7]:['kind',1]
 if(c==='slate'||c==='write')return ['doubt',.5]
 if(/hoe|weed|load|steer|cut|sow|pull/.test(c))return ['strain',.35]
 return p.gaze?['kind',.9]:i%5===0?['happy',.45]:i%7===0?['tired',.4]:['calm',1]
}
// Gives the pulls for one who is drawn near by, or null; `forward` tells the
// head bone apart from upright, as these figures have no bones to ask.
export function showPupil(p,s,dt){
 if(!(p.dist<16)||p.hid){return p.pulls=null}
 const f=p.mien??=createFeeling({A:new T.Vector4(),B:new T.Vector4(),C:new T.Vector2(),seed:((p.a.i||0)*37%100)/100})
 p.feels=max(0,(p.feels||0)-dt);const [n,k]=pupil(p,s);f.feel(n,k);f.value=p.lip||0;f.chew=/^(eat|meal|lunch|snack)/.test(p.clip||'')?1:0
 const m=s.shows;if(m&&p.dist<6&&f.answered!==m&&m.age>.7&&!p.act&&ANSWER[m.name]){f.answered=m;f.flash(ANSWER[m.name],2.8,.9)}
 // His eyes find the one who comes near, as far as they go without the head.
 const e=p.eyeing||(p.man?.at===null&&!p.gaze?null:s.p);if(e&&p.px!==undefined&&(p.eyeing||p.dist<6)&&n!=='devout'){let w=Math.atan2(e.x-p.px,e.z-p.pz)-(p.yaw||0)-(p.look||0)*.85;w=Math.atan2(sin(w),Math.cos(w));f.toward(abs(w)<1.2?max(-1,min(1,w*1.5)):null,p.a.student||p.a.kind&&!p.a.teacher&&!p.par?.35:0)}else f.toward(null)
 f.tick(dt);return p.pulls=f.pulls
}
export const line=(p,l,time_=3)=>{p.toned=moodIn(l);p.feels=time_}
// ---- himself -------------------------------------------------------------------
// Everything that happens to him: blows, words, luck and loss, and what he sees
// others go through. What comes over him for a moment goes before how he feels.
export function createSelf(face,s,ph,living){
 let health=s.health,ago=9,wept=0,hurt=0,money=s.money,held=null,clock=0,busy=0,next=0,rage=0,shown=null,heard=null,seen_=null
 // Louder things win over quieter ones.
 const come=(n,time,k=1)=>{busy=clock+time;face.flash(n,time,k)}
 function around(){
  const now=ph.temper?.clock||0;let near=null,d=8
  for(const a of ph.residents){if(!a.model)continue;const p=a.model.position,l=hypot(p.x-s.p.x,p.z-s.p.z);if(l>8||abs(p.y-s.p.y)>2.2)continue
   // Somebody has something to say to him, and he takes it as it is meant.
   if(a.talk?.who===s&&now<(a.toned||0)&&a.tone&&heard!==a.toned){heard=a.toned;const m={funny:'laugh',moved:'sad',cross:'doubt',scold:'shy',curse:'angry',fond:'happy',grave:'doubt'}[a.tone];if(m)come(m,m==='laugh'?3.4:2.8,.9);return}
   const f=a.lip?.feeling;if(l<d&&(f==='cry'||f==='scream'||f==='laugh'||f==='pain')){d=l;near=a}}
  if(near&&seen_!==near&&clock>busy){seen_=near;const f=near.lip.feeling;come(f==='laugh'?'happy':f==='scream'?'surprised':'sad',2.6,.8)}else if(!near)seen_=null
 }
 function feels(dt){
  const id=s.using
  if(s.sleep)return ['sleep',1]
  if(s.fall||s.down||s.beat>0)return ['pain',1]
  if(ago<.9)return ['pain',1]
  if(s.strike)return ['rage',1]
  if(s.fight>0)return s.health<35?['afraid',1]:['angry',1]
  if(s.visit)return ['devout',1]
  // Behind bars he weeps for a while, and then only sits there.
  if(s.custody==='cell'){wept+=dt;return wept%50<16?['cry',.9]:['sad',1]}
  if(s.custody)return ['sad',1];wept=0
  if(ph.law?.state.stage==='chase')return ['afraid',.9]
  // Badly beaten, he weeps once it is over; an accident of his doing frightens him.
  if(hurt>0)return ['cry',1]
  if(ph.temper?.mishap)return ['afraid',.75]
  if(s.swim)return ['strain',s.stamina<30?1:.5]
  if(s.meet)return ['happy',1]
  if(living?.()==='Yawn')return ['yawn',1]
  if(id==='eat'||id==='tea')return ['kind',1]
  if(id==='smoke')return ['tired',.5]
  if(id==='phone')return [s.callTone||'happy',.75]
  const tone=s.voice?.talking('me')?moodIn(s.voice.speaking.get('me')?.line):null;if(tone)return [MOOD[tone],.85]
  if(s.winded)return ['strain',.75]
  if(s.health<32)return ['pain',.35]
  if((s.fatigue||0)>72||s.energy<12)return ['tired',1]
  if(s.jumpStage||s.vault)return ['strain',.6]
  if((s.hunger||0)>85||(s.thirst||0)>90)return ['sad',.6]
  if(rage>0)return ['angry',.6]
  if(s.riding&&s.speed>9)return ['happy',.7]
  return (s.mood??50)>70?['kind',.9]:['calm',1]
 }
 return {face,tick(dt){
  if(!(dt>0))return;time.value=(time.value+dt)%600;clock+=dt
  ago+=dt;hurt=max(0,hurt-dt);rage=max(0,rage-dt)
  if(health-s.health>.9){ago=0;if(health-s.health>16||s.health<25)hurt=9};health=s.health
  // The anger of a fight does not go at once.
  if(s.fight>0)rage=7
  if(s.dodge||s.slip)come('surprised',1,.9)
  if(Number.isFinite(s.money)){const by=s.money-money;if(by>=50)come('happy',3);else if(by<=-200)come('sad',2.6,.8)}money=s.money
  if(held&&!s.custody)come('happy',5);held=s.custody
  if((next-=dt)<0){next=.35;if(!s.sleep&&!s.fall&&!s.meet&&!s.custody&&!s.visit&&!s.strike&&!(s.fight>0)&&!hurt&&ago>1)around()}
  const [n,k]=feels(dt);face.feel(n,k);if(s.sleep||s.fall||s.down||ago<.9||s.strike||s.fight>0||s.custody==='cell')face.flash(n,.05,k)
  // Others can see it on him.
  const f=face.feeling;if(shown?.name!==f)s.shows=shown={name:f,age:0};shown.age+=dt
  face.value+=((s.voice?.mouth('me')||0)-face.value)*min(1,dt*22);face.chew=s.using==='eat'||s.using==='tea'||s.using==='water'?1:0
  // His eyes go to whom he talks with.
  const o=s.meet?.a;face.look(o?.model?at.set(o.model.position.x,o.model.position.y+1.5,o.model.position.z):null);face.tick(dt)
 }}
}

// What the day asks of people beside their plan: the weather, the duties of their
// trade, and what happens before their eyes. Here it is only weighed up, for every
// kind of person by the same sums; what the body then does about it is the business
// of those who move it (village/rain.js and village/will.js, school/own.js,
// routine.js, keepers.js, law.js, politics/needs.js).
import {weigh,feel,remember,relate,clamp,hash} from './person.js'
const {min,max}=Math
const best=l=>{let b=null;for(const o of l)if(o&&(!b||o.worth>b.worth))b=o;return b}

// ---- rain ---------------------------------------------------------------------------
// c: hard (0 to 1), storm, hat (bamboo hat), cover (umbrella), works (out of doors and
// not finished), dry (metres to a roof, or null), home (metres), school, late.
export function weather(w,c){
 const n=w.nature,hard=c.storm?1:.35+.5*(c.hard??.6),old=w.who.age>54,child=w.sort==='child',d=c.dry??null
 return best([
  c.works&&{k:'work',worth:.47+.24*(1-n.lazy)+(c.hat?.24:0)+.08*n.courage-.36*hard-(c.storm?.30:0)-.14*w.tired+(w.money<60?.10:0)},
  c.cover&&{k:'carry',worth:.84-(c.storm?.3:0)},
  child&&{k:'play',worth:weigh(w,'play',.26+.42*n.play+.16*n.courage-(c.storm?.55:0)-(c.school?.12:0))},
  d!==null&&{k:'shelter',worth:.53+.20*hard+(old?.10:0)+.06*n.calm+(1-w.health)*.1-.009*d+(c.works?-.05:0)},
  c.home!=null&&{k:'home',worth:.52+.16*hard+(w.woman?.12:0)+(old?.06:0)+(c.storm?.06:0)-.0035*c.home},
  {k:'hurry',worth:(c.late?.95:.45)+.10*(1-n.calm)+.08*n.courage-(c.storm?.2:0)}])
}
// An umbrella is for those who go out in clean clothes, and for the old.
const OWNS={teacher:.85,elder:.6,imam:.7,muezzin:.5,trader:.8,chairman:1,officer:.8,housewife:.34,shopkeeper:.45,other:.3,worker:.15,pupil:.3}
export const umbrella=w=>hash(w.id+'umbrella')<(OWNS[w.who.job]??.12)
// How long he waits under a roof before he has had enough of it and goes on, wet or not.
export const patience=(w,storm)=>(38+70*w.nature.calm+50*w.nature.lazy+(w.who.age>54?50:0))*(storm?2:1)*(w.hunger>.75?.5:1)
// What it does to him to get wet.
export function drench(w,dt,playing){if(playing){w.joy=min(1,w.joy+dt*.012);w.play=max(0,w.play-dt*.03)}else{w.stress=min(1,w.stress+dt*.0016*(1.3-w.nature.calm));if(w.who.age>54)w.tired=min(1,w.tired+dt*.002)}}

// ---- what his trade asks of him ------------------------------------------------------------
// with: whom he needs for it. at: the hours. worth: what it is to him now. does: the
// pose if he does it alone. done: what has come of it, for both.
const today=(w,F,k)=>(w.did??={})[k]===F.day,mark=(w,F,k)=>{(w.did??={})[k]=F.day}
const poor=w=>clamp(1-w.money/150),J=(...l)=>v=>l.includes(v.who.job)
export const DUTIES={
 hire:{jobs:['farmer','trader'],at:[6.5,15],with:J('labourer','worker'),worth:(w,v,F)=>w.money<60||today(v,F,'hired')||today(w,F,'hire')?0:.42+.18*w.nature.clever+.22*poor(v)+.25*(F.like(w,v)-.4)-.2*w.nature.thrift+(F.standing(w,v)==='enemy'?-.5:0),
  done:(w,v,F)=>{const pay=w.who.job==='trader'?50:30;if(!F.pay(w,v,pay,'wage'))return false;mark(v,F,'hired');mark(w,F,'hire');F.relate(v,w.id,.06);F.feel(v,'good',.6)}},
 'seek work':{jobs:['labourer','worker'],at:[6,14],with:J('farmer','trader','shopkeeper','chairman'),worth:(w,v,F)=>today(w,F,'hired')||today(w,F,'asked '+v.id)?0:.34+.42*poor(w)+.12*w.nature.social-.16*w.nature.pride+.15*(F.like(w,v)-.5)-.25*w.nature.lazy*(1-poor(w)),
  done:(w,v,F)=>{mark(w,F,'asked '+v.id);if(v.money>=60&&v.nature.thrift-.5*F.like(v,w)<.55&&F.pay(v,w,30,'wage')){mark(w,F,'hired');F.relate(w,v.id,.06)}else F.feel(w,'refused',.5)}},
 sell:{jobs:['farmer','fisher'],at:[8,18],with:J('shopkeeper','trader','tea','housewife'),worth:(w,v,F)=>today(w,F,'sell')||v.money<40?0:.36+.25*poor(w)+.14*w.nature.clever+.12*(F.like(w,v)-.5),done:(w,v,F)=>{if(!F.pay(v,w,40,'harvest'))return false;mark(w,F,'sell')}},
 crop:{jobs:['farmer'],at:[6,17.8],does:'weed',field:true,time:11,worth:(w,_,F)=>.40+.24*(1-w.nature.lazy)+(F.soaked?.16:0)-.3*w.tired,done:w=>{w.bored*=.4;w.tired=min(1,w.tired+.05)}},
 counsel:{jobs:['elder','imam','muezzin','teacher','chairman'],at:[6,20.5],with:v=>v.anger>.35||v.sad>.3||v.sort==='child'&&v.play>.75,worth:(w,v,F)=>.30+.28*w.nature.kind+.12*w.nature.patient+.35*max(v.anger,v.sad)+.15*(F.like(w,v)-.4),
  done:(w,v,F)=>{v.anger*=.45;v.stress*=.7;v.sad*=.7;F.relate(v,w.id,.05);for(const [id,b] of v.m?[]:v.bonds)if(b.like<-.1)b.like=min(0,b.like+.05)}},
 'hear news':{jobs:['elder','tea','shopkeeper','police','chairman','trader'],at:[7,21],with:v=>v.sort!=='child'&&v.knows?.size>0,worth:(w,v,F)=>.35+.26*w.nature.curious+(w.who.job==='police'?.24:0)+.14*w.bored,done:(w,v,F)=>{F.gossip(w,v,{again:3,most:3});w.bored*=.4}},
 'call in':{jobs:['housewife'],at:[16.6,20.5],with:(v,w,F)=>v.sort==='child'&&(F.kin(w,v)||v.who.age<9),worth:(w,v,F)=>today(v,F,'called')?0:.36+(F.kin(w,v)?.34:.04)+.14*w.nature.kind+(F.soaked?.1:0),done:(w,v,F)=>{mark(v,F,'called');v.play=0;v.company*=.5}},
 errand:{jobs:['pupil'],at:[7,19.5],shop:true,worth:(w,_,F)=>today(w,F,'errand')||w.house.purse<40||w.house.pantry>5?0:.38+.2*w.nature.honest+.14*w.nature.kind-.3*w.nature.play*w.play,done:(w,v,F)=>{if(w.house.purse<20)return false;w.house.purse-=20;if(v)v.money+=20;w.house.pantry+=1;mark(w,F,'errand');F.feel(w,'good',.3)}},
 stories:{jobs:['pupil'],at:[15.5,20.5],with:J('elder','imam','muezzin'),worth:(w,v,F)=>today(w,F,'stories')?0:.30+.26*w.nature.curious+.2*w.bored+.2*(F.like(w,v)-.4),done:(w,v,F)=>{mark(w,F,'stories');F.feel(w,'good',.5);F.feel(v,'talk',1.5);F.relate(w,v.id,.05)}},
 lesson:{jobs:['pupil'],at:[7,17],school:true,with:v=>v.who.job==='pupil',worth:(w,v,F)=>today(w,F,'lesson')?0:.32+.34*max(w.nature.clever,v.nature.clever)+.18*w.nature.patient+.15*(F.like(w,v)-.4)-.2*w.play,done:(w,v,F)=>{mark(w,F,'lesson');for(const x of [w,v])x.stress*=.75;F.relate(v,w.id,.04)}},
 attend:{jobs:['teacher'],at:[7,17],school:true,with:v=>v.sort==='child'&&(v.sad>.25||v.stress>.4||v.play>.55||v.hunger>.8),worth:(w,v,F)=>today(v,F,'seen to')?0:.42+.3*w.nature.kind+.16*w.nature.patient+.3*max(v.sad,v.stress,v.hunger-.6),
  done:(w,v,F)=>{mark(v,F,'seen to');const hard=w.nature.patient<.35&&v.play>.55;if(hard){v.play*=.3;F.feel(v,'snub')}else{F.feel(v,'comfort');F.relate(v,w.id,.05);if(v.hunger>.8&&v.money<5&&w.money>60)F.share(w,v,10)}}},
 inspect:{jobs:['labourer','worker','other','officer'],at:[7,18],does:'attend',time:9,worth:w=>.26+.26*w.nature.curious+.22*w.bored-.2*w.tired,done:w=>{w.bored*=.3}},
}
// The one duty that is worth most to him now among those he could do here.
// c: list ([{w,b,d}] of those near him), hour, field, shop (is there one near), school.
export function duty(w,F,c){
 const h=c.hour;let top=null
 for(const k in DUTIES){const D=DUTIES[k];if(!D.jobs.includes(w.who.job)||h<D.at[0]||h>D.at[1]||!!D.school!==!!c.school||D.field&&!c.field||D.shop&&!c.shop||(w.rested?.[k]||0)>F.age)continue
  const tries=D.with?c.list.filter(e=>e.w!==w&&D.with(e.w,w,F)):[null]
  for(const e of tries){const v=D.worth(w,e?.w,F);if(!(v>0))continue;const q=weigh(w,'work',v+.10+.12*hash(w.id+k+F.day))-(e?.d||0)*.006-.7*w.anger-(e&&F.standing(w,e.w)==='enemy'?.3:0);if(q>=.62&&(!top||q>top.worth))top={k,worth:q,with:e||null,D}}}
 return top
}
export function fulfil(w,v,F,k){(w.rested??={})[k]=F.age+150+120*hash(w.id+k);const r=DUTIES[k].done?.(w,v,F)!==false;F.learn(w,'duty',r?1:-1);F.note(r?'duty '+k:'in vain '+k,w);if(v)F.met(w,v);return r}

// ---- what happens before him ------------------------------------------------------------------
// What one runs from is not the same as what is bad: round an accident people gather.
const THREAT={accident:.2,run:.5,hit:.5,fight:.6,rob:.6,quarrel:.12,danger:1,horn:.1,police:.2}
// How bad it is, and whether somebody may be lying there.
const GRAVE={accident:.55,run:.8,hit:.55,fight:.6,rob:.5,quarrel:.22,danger:.95,horn:.12,gathering:0,loudspeaker:0,police:.15}
const HURT={accident:1,run:1,hit:.7,fight:.4}
// e: {kind, saw, whom, who, helped, fetched}. c: victim (person or null), lying (he lies
// there now), d (metres), post (he has goods or a gate to mind), reach (to somebody who can help).
export function respond(w,e,F,c){
 const n=w.nature,g=GRAVE[e.kind]??.2,v=c.victim,is=v&&v!==w?F.standing(w,v):null,kin=is==='kin',close=kin?1:is==='friend'?.6:0,foe=is==='enemy',hurt=c.lying?1:(HURT[e.kind]||0)*(.35+.45*close),job=w.who.job
 const child=w.sort==='child',police=job==='police'||job==='guard',cares=job==='teacher'||job==='elder'||job==='imam'?.12:0,near=clamp(1-c.d/40),timid=1.2-n.courage
 const l=[{k:'ignore',worth:.46+.10*n.calm-.25*g*near-(close?.4:0)}]
 if(!child){
  l.push({k:'help',worth:weigh(w,'help',hurt*(.16+.70*n.kind+.14*n.courage+cares+(police?.2:0)+.5*close-(foe?.7:0)-(e.helped&&!kin?.34:0)-(c.post?.28:0)-.10*(1-near)))})
  l.push({k:'fetch',worth:!c.reach||e.fetched||police?0:weigh(w,'help',hurt*(.44+.30*n.kind+.24*timid*.8+(e.helped?.22:0)+.2*close-(foe?.5:0)-(c.post?.3:0)))})
  if(e.kind==='quarrel'||e.kind==='fight')l.push({k:'part',worth:weigh(w,'help',.16+.36*n.kind+.34*n.courage+.2*close+cares+(police?.45:0)-.25*g-(c.post?.2:0))})
  if(c.post)l.push({k:'guard',worth:.40+.45*g+.15*n.thrift-.2*close})
 }
 l.push({k:'flee',worth:weigh(w,'flee',(THREAT[e.kind]??0)*(.35+.75*timid)*(.5+.5*near)+(child?.42*g:0)-(police?.8:0)-(kin?.5:0)-(e.saw?0:.15))})
 l.push({k:'look',worth:weigh(w,'look',.34+.42*n.curious-.30*g*timid-(e.helped&&!kin?.06:0)-(c.post?.1:0)+(e.kind==='gathering'||e.kind==='loudspeaker'?.14:0))})
 if(job==='teacher'&&c.school&&g>.3)l.push({k:'gather',worth:.62+.25*g+.1*n.kind})
 if(e.kind==='horn'&&c.road)l.push({k:'aside',worth:.72+.2*timid})
 return best(l)
}
// How it sits in him afterwards.
export function shaken(w,e,c){const g=GRAVE[e.kind]??.2,near=clamp(1-c.d/40);if(g>.3&&!w.m)feel(w,'seen',g*near*(e.saw?1:.5)*.8)}
export const grave=k=>GRAVE[k]??.2

// What can be seen of what goes on in somebody: his face, what his hands do while he
// speaks or listens, and how he carries his head. Only decisions, nothing is drawn or
// moved here; face/manner.js carries them out. Everything comes from his heart as it is
// just now, his nature, whom he is with and what they talk about.
import {clamp,hash} from './person.js'
const {max,min}=Math
// How a thing that happened shows while it is fresh, for who sees it and for who hears of it.
const SIGHT={accident:['surprised','sad'],hit:['surprised','angry'],run:['scream','afraid'],fight:['surprised','doubt'],rob:['surprised','angry'],quarrel:['doubt','doubt'],danger:['scream','afraid'],horn:['surprised','angry'],gathering:['kind','happy'],loudspeaker:['doubt','calm'],police:['doubt','calm']}
const TALE={accident:'sad',hit:'sad',run:'sad',rob:'doubt',fight:'doubt',quarrel:'doubt',treat:'happy',peace:'happy',sorry:'kind',refused:'doubt',home:'doubt'}
// c: {does, seen:{kind,age}, mate, like, speaks, topic}. Gives [feeling, how strongly].
export function mien(w,c={}){
 const n=w.nature,show=.55+.45*(n.social??.5),s=c.seen
 if(c.does==='quarrel')return ['rage',.6+.3*n.temper]
 if(c.does==='flee')return [w.fear>.6&&n.courage<.3?'scream':'afraid',.9]
 if(s&&s.age<9&&SIGHT[s.kind]){const [first,then]=SIGHT[s.kind],k=s.age<1.1?first:then;return [k,(s.age<1.1?.9:.75)*(s.kind==='horn'&&n.temper<.5&&s.age>=1.1?.3:1)]}
 if(c.does==='help'||c.does==='fetch'||c.does==='search')return ['doubt',.8]
 if(c.does==='lost')return w.sad>.5?['cry',.7]:['afraid',.7]
 if(w.fear>.5)return ['afraid',min(1,.35+w.fear*.6)]
 if(w.anger>.5)return ['angry',min(1,w.anger*1.05)]
 if(w.sad>.72&&n.courage<.55)return ['cry',.5*w.sad+.3]
 if(w.sad>.38)return ['sad',min(1,.35+w.sad)]
 if(c.mate){
  if((c.like??.5)<.28)return ['angry',.35+.3*n.temper]
  const t=c.topic&&TALE[c.topic];if(t)return [t,.75]
  if(w.joy>.62&&(c.like??.5)>.6&&n.social>.45)return [c.speaks?'happy':'laugh',.6+.3*show]
  return [(c.like??.5)>.45?'happy':'kind',(.35+.5*w.joy)*show+.1]
 }
 if(w.tired>.82)return ['tired',min(1,.3+w.tired*.7)]
 if(w.hunger>.86||w.thirst>.88)return ['sad',.5]
 if(w.stress>.55)return ['doubt',.3+.5*w.stress]
 if(w.joy>.7)return ['happy',.35+.5*(w.joy-.7)*2]
 if(w.bored>.85)return ['tired',.4]
 return [n.kind>.6?'kind':'calm',.7]
}
// What the hands can say. `speaks` true: he has the word; false: he listens; null: alone.
export function gestures(w,{speaks=null,like=.5,mate=null,topic=null,secret=false,grown=true,hot=0}={}){
 const n=w.nature,l=[],add=(k,v)=>{if(v>0)l.push([k,v])},grave=topic&&/accident|hit|run|rob|fight/.test(topic),poor=w.money<14,m=mate||{sad:0,anger:0,joy:.5}
 if(speaks===true){
  add('talk',.55);add('explain',.45+.4*n.clever)
  if(w.anger>.45){add('scold',1.4*w.anger);add('refuse',.7)}
  if(grave){add('point',.9);add('worry',.5+.5*n.kind)}
  if(secret&&grown)add('whisper',1.1*(1.1-n.honest))
  if(w.sad>.35){add('heart',1.2*w.sad);add('worry',.9*w.sad)}
  if(poor&&grown){add('plead',.6*(1-n.pride));add('count',.4)}
  if(w.joy>.55&&w.anger<.3&&!grave)add('laugh',.5*w.joy*like)
  if(grown&&/shopkeeper|trader|tea|farmer|labourer/.test(w.who?.job||''))add('count',.35)
  if(n.social>.55&&like>.5)add('heart',.25)
 }else if(speaks===false){
  add('agree',.35+.7*like);add('chat',.5);add('watch',.22)
  if(like<.35||w.anger>.45){add('refuse',.5+.5*n.temper);add('hips',.5);add('watch',.4)}
  if(grave){add('worry',.35+.7*n.kind);add('ponder',.5)}
  if(m.sad>.3&&n.kind>.45&&like>.4)add('comfort',1.6*n.kind)
  if(m.joy>.55&&w.joy>.45&&!grave&&like>.45)add('laugh',.45)
  add('ponder',.35*n.clever)
 }else{
  add('idle',3.2);add('watch',.35)
  if(grown){add('hips',.25+.2*n.pride);add('ponder',.25*n.clever+1.1*w.stress)}
  if(w.tired>.5||hot>.5)add('brow',.9*w.tired+.9*hot);if(w.sad>.5)add('worry',.9*w.sad)
 }
 return l
}
// One of them, seldom the one he made just now. `r` from 0 to 1.
export function gesture(w,c,last=[],r=Math.random()){
 const l=gestures(w,c).map(([k,v])=>[k,last[0]===k&&k!=='idle'?v*.12:last[1]===k&&k!=='idle'?v*.5:v]);let s=0;for(const e of l)s+=e[1];r*=s
 for(const [k,v] of l)if((r-=v)<=0)return k;return l.at(-1)?.[0]??'idle'
}
export const LONG={idle:[3,8],talk:[1.8,3.4],chat:[2.5,5],watch:[3.5,7],explain:[1.8,3.6],point:[1.4,2.4],refuse:[1.1,1.9],agree:[1.3,2.6],ponder:[3,6],plead:[1.8,3],hips:[3.5,7],whisper:[2.2,4],count:[1.8,3],heart:[1.8,3],brow:[1.5,2.3],comfort:[2.5,4.5],soothe:[3,5],worry:[2,4],scold:[1.5,3],laugh:[1.4,2.4]}
// How much somebody draws his eyes. kind: event, mate, player, person, vehicle.
export function draws(w,o){
 const n=w.nature
 if(o.kind==='event')return 3.2*(.5+.5*n.curious)
 if(o.kind==='mate')return o.speaks?2.1:1.5-.7*(n.social<.4?1:0)
 if(o.kind==='vehicle')return clamp(o.v/7)*(1-o.d/16)*(1.1-.3*n.courage)
 const l=o.like??.4,near=1-o.d/(o.kind==='player'?8:6),odd=o.odd||0
 return max(0,near)*((o.kind==='player'?.55:.22)*(.4+n.curious)+1.1*Math.abs(l-.42)+odd)*(.35**(o.times||0))
}
// The head hangs, or is carried high. Radians, downwards.
export const carriage=w=>.20*clamp(w.sad*1.3-.25)+.13*clamp(w.tired*2-1.3)+.10*clamp(.35-w.joy)-.05*(w.nature.pride>.7?1:0)-.04*clamp(w.anger)
export const shy=w=>clamp(.75-w.nature.social-.4*w.nature.courage+.5*hash(w.id+'shy'))

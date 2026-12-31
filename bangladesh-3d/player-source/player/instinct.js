// What he does by himself, without being told: he greets whoever stands before
// him, waves to one a little further off, eats and drinks where there is something to
// be had: seated at the tea stall, the eating house or the sweet shop. He lights a cigarette if he has any. Left standing on the road he steps to its side,
// sooner if somebody wants to get by. The phone he only takes out when told to. All this
// only while he is left standing or sitting; one move of the stick and he is off again.
import {now as air} from './sense.js'
const {hypot,abs,atan2,sin,cos,random}=Math
const within=(a,b)=>air.t>=a&&air.t<b
// The meals of a day, in minutes from midnight.
export const MEALS=[[450,560],[770,880],[1190,1300]]
export const TEATIME=()=>within(400,690)||within(950,1140)
// What is served near here: tea (1), rice (10), sweets (11).
export function serves(ph,x,z,far=5){
 let best=null,d=far;for(const b of ph.village?.stores||[]){if(b.type!==1&&b.type!==10&&b.type!==11)continue;const e=b.matrix.elements,l=hypot(e[12]-x,e[14]-z);if(l<d){d=l;best=b.type}}
 return best
}
export function instinct(s,ph,c){
 const known=new Map();let clock=0,still=0,look=0,met=-99,waved=-99,meal=null,tea=-400,smoke=-400,drank=-200,hot=0,step=null,stepped=-99
 const watched=!location.search.includes('logic')
 const ease=()=>!s.using&&!s.use&&!s.meet&&!s.action&&!s.message&&!s.custody&&!s.jail&&!s.sleep&&!s.visit&&!s.swim&&!s.riding&&!s.boating&&!s.pushing&&!s.carry&&!s.cast&&!s.fall&&!s.down&&!s.strike&&!s.jumpStage&&!s.vault&&!s.seek&&!s.approach&&!(s.fight>0)&&!s.with&&s.ground
  &&!ph.law?.state.stage&&!ph.police?.driving&&!ph.temper?.mishap&&!ph.fray?.tense
 const calm=a=>a.model&&!a.veiled&&!a.police&&!a.away&&!a.quarrel&&!a.fall&&!a.angry&&!a.aboard&&!a.duty&&!a.meet&&!a.devout?.busy&&!((a.fearful||0)>(ph.temper?.clock||0))
 // Somebody before him, not behind his back.
 function ahead(from,to){
  let best=null,d=to;for(const a of ph.residents){if(!calm(a))continue;const p=a.model.position,x=p.x-s.p.x,z=p.z-s.p.z,l=hypot(x,z);if(l<from||l>d||abs(p.y-s.p.y)>1.3)continue
   const w=atan2(x,z)-s.angle;if(abs(atan2(sin(w),cos(w)))<(l<1.6?1.5:1.0)){best=a;d=l}}
  return best
 }
 const does=id=>{const ok=c.act(id);if(ok)still=0;return ok}
 function wish(){
  // Not in the middle of the road: a vehicle that waits for him, or he has stood there for long.
  if(!s.rest&&!s.first&&still>2.5&&clock-stepped>6&&!ph.politics?.X?.on&&!c.life.tasks.list?.length){
   const held=ph.fares?.list.some(f=>f.on&&f.v.ai?.blocked>1&&hypot(f.v.ai.at.x-s.p.x,f.v.ai.at.z-s.p.z)<9)
   if(held||still>10){const q=ph.aside?.(s.p,{taken:(x,z)=>ph.residents.some(a=>a.model&&hypot(a.model.position.x-x,a.model.position.z-z)<.9)});stepped=clock;if(q){step={...q,t:0};return}}
  }
  // People come first.
  if(!s.rest&&still>1.1&&clock-met>25){const a=ahead(0,2.4);if(a&&clock-(known.get(a.id)??-999)>300){known.set(a.id,clock);met=clock;if(ph.greet?.(a)){still=0;return}}}
  if(!s.rest&&still>1.1&&clock-waved>45){const a=ahead(2.8,8);if(a&&clock-(known.get(a.id+'~')??-999)>240){known.set(a.id+'~',clock);waved=clock;if(does('wave'))return}}
  // Then what the body asks for, but only at a table: nobody pulls a plate out of his pocket.
  const at=s.rest&&s.seated==='sit'?serves(ph,s.p.x,s.p.z):null
  const m=MEALS.findIndex(([a,b])=>within(a,b)),key=m<0?null:(s.school?.day||0)+'/'+m
  if(at&&still>3&&clock-drank>90&&(s.thirst>68||hot>14&&s.thirst>8)){drank=clock;hot=0;if(does('water'))return}
  if(at>=10&&still>4&&(s.hunger>70||key&&key!==meal&&s.hunger>12)){if(does('eat')){meal=key;return}}
  if(at===1&&still>7&&TEATIME()&&clock-tea>420){tea=clock;if(does('tea'))return}
  if(still>11&&s.cigs>0&&clock-smoke>420){smoke=clock;if(does('smoke'))return}
 }
 return {get still(){return still},tick(dt){
  if(!(dt>0)||!(watched||s.instinct))return
  clock+=dt;const go=hypot(c.input.x||0,c.input.y||0)>.1
  // Running makes thirsty.
  hot=s.speed>3?Math.min(40,hot+dt):Math.max(0,hot-dt*.05)
  if(step){
   const x=step.x-s.p.x,z=step.z-s.p.z,l=hypot(x,z);step.t+=dt
   if(go||!ease()||l<.2||step.t>9)step=s.aside=null;else s.aside={x:x/l*Math.min(1.1,l*2+.25),z:z/l*Math.min(1.1,l*2+.25)}
   still=0;return
  }
  if(go||s.speed>.2||!ease()){still=0;return}
  still+=dt;if((look-=dt)<0){look=.4;wish()}
 }}
}

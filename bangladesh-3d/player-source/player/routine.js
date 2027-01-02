// The day of those who live here: at work from sunrise, home at noon to bathe,
// and eat, at work again until sunset, a while with the others at the shops in
// the evening, and home for the night. Nobody prays out here: that is done in
// the mosque only. They walk there by road and go in at their own door.
import {homes,stores} from '../structures.js'
import {outer} from '../land.js'
import {byRoad,sites} from './school/plan.js'
import {steer} from './crowd.js'
import {weather,umbrella,patience} from './npc/brain/life.js'
const {hypot,atan2,sin,cos,abs,PI,max,min}=Math
//            from  to    where
const DAY=[[88,520,'work'],[520,880,'home'],[880,1590,'work'],[1590,1880,'home'],[1880,2280,'evening']]
export const whereabouts=(t,shift=0)=>DAY.find(([a,b])=>t>=a+shift&&t<b+shift)?.[2]||'home'
const spot=(b,x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)]
let houses=null
const all=()=>houses??=[...sites.map(b=>({id:b.id,door:b.door,gate:b.gate})),...outer.sites.filter(b=>b.kind==='home').map(b=>({id:b.id,door:spot(b,0,.7),gate:b.access[0]}))]
export function routine({residents,s,ph,cam,now,clear}){
 let wait=0,turn=0
 const taken=new Set()
 function plan(a){
  const mid=[(a.x+a.bx)/2,(a.z+a.bz)/2],near=(l,p,most)=>{let best=null,d=most;for(const o of l){const k=hypot(p(o)[0]-mid[0],p(o)[1]-mid[1]);if(k<d&&!taken.has(o.id)){best=o;d=k}}return best}
  const home=near(all(),h=>h.gate,170);if(home)taken.add(home.id)
  const shop=near(stores,b=>[b.matrix.elements[12],b.matrix.elements[14]],130),e=shop?.matrix.elements,at=(x,z)=>[e[0]*x+e[8]*z+e[12],e[2]*x+e[10]*z+e[14]]
  const k=a.i%3*.9,evening=shop?[...at(-2.2+k,3.1),...at(1.6-k,3.4)]:null
  return {work:[a.x,a.z,a.bx,a.bz],home,evening,shift:(a.i*37%41)-20,at:'work'}
 }
 const own=a=>!a.police&&!a.keeper&&a.bx!==undefined&&!a.far&&a.follow===undefined&&!a.pick
 // Too hungry or too worn out to go on he does not wait for the hour: with money
 // he goes to the shops to eat, without it home, where there may be something.
 function lacks(a,w){
  const F=ph.folk,p=F?.of(a);if(!p)return null
  if(a.lacks==='rain'){if(ph.sky.raining())return 'home';a.lacks=null}
  if(a.lacks==='eat'&&(p.hunger<.55)||a.lacks==='rest'&&p.tired<.4)a.lacks=null
  if(!a.lacks&&w==='work'){if(F.weigh(p,'eat',.1+.74*p.hunger)>=.72)a.lacks='eat';else if(F.weigh(p,'rest',.2+.55*p.tired)>=.72-(p.nature.lazy-.5)*.1+(p.money<30?.12:0))a.lacks='rest';if(a.lacks){F.aim(p,a.lacks,p[a.lacks==='eat'?'hunger':'tired']);F.note(a.lacks==='eat'?'leaves work to eat':'leaves work to rest',p)}}
  return a.lacks==='eat'?(p.money>=45&&a.day.evening?'evening':a.day.home?'home':null):a.lacks==='rest'&&a.day.home?'home':null
 }
 const want=(a,t)=>{let w=whereabouts(t,a.day.shift);w=lacks(a,w)||w;return w==='evening'&&!a.day.evening?'home':w}
 const seen=a=>{const p=a.body.translation(),c=cam.position,x=p.x-c.x,z=p.z-c.z,d=hypot(x,z),e=cam.matrixWorld.elements;return d<7||(x*-e[8]+z*-e[10])/(d*hypot(e[8],e[10])||1)>.35}
 const route=(a,w)=>{if(w==='home')return;[a.x,a.z,a.bx,a.bz]=a.day[w];a.y=undefined}
 // From where he is to where he has to be.
 function journey(a,w){
  const p=a.body.translation(),from=[p.x,p.z],h=a.day.home,to=w==='home'?h?.gate:a.day[w];if(!to)return []
  const far=hypot(to[0]-p.x,to[1]-p.z),road=far>9?byRoad(from,to):null,l=(road||[]).map(q=>[q[0],q[1]])
  return [...l,[to[0],to[1]],...(w==='home'?[h.door]:[])]
 }
 function arrive(a){const w=a.goal;a.goal=a.path=null;a.day.at=w;if(w==='home'){clear(a);a.inside=true}else{route(a,w);a.toward=true;a.pause=1}}
 function walk(a,p,range,dt){
  let g=a.path[0];while(g&&hypot(g[0]-p.x,g[1]-p.z)<(a.path.length>1?.8:.4)){a.path.shift();g=a.path[0];a.late=0}
  if(!g){arrive(a);return {dx:0,dz:0,go:false,yaw:a.model?.rotation.y||0}}
  // What holds him up he leaves behind; where nobody sees it he is simply there.
  a.late=(a.late||0)+dt*(a.blocked>.3?3:.35);if(a.late>9){a.late=0;if(a.path.length>1)a.path.shift();else if(!seen(a)||range>15){arrive(a);return null}}
  if(a.goal==='home'&&a.path.length===1){const f=homes.find(o=>o.id===a.day.home.id)?.floors?.[0];if(f?.door&&hypot(p.x-f.door.x,p.z-f.door.z)<1.9)ph.village?.open?.(f)}
  const o=steer(a,residents,p,s,dt,g[0]-p.x,g[1]-p.z,false);return {...o,go:true,pace:a.blocked>.3?.8:undefined}
 }
 // ---- the rain and what happens on the road
 const foot=(a,p)=>({x:p.x,y:p.y-a.h/2,z:p.z}),still=yaw=>({yaw,face:false,go:false,dx:0,dz:0,free:false})
 const shelter=(a,p,dt)=>{
  const w=ph.folk.of(a),f=foot(a,p),r=a.dry,rain=ph.sky.raining()
  if(r){
   if(r.there?r.t>r.long||!rain&&r.t>3+a.i%5:r.t>25){ph.shelter.leave(r.slot);a.dry=null;a.drys=now()+30;if(!a.goal){a.goal=a.day.at;a.path=journey(a,a.goal);a.late=0}return null}
   r.t+=dt;if(!r.there){const g=ph.temper.walk.toward(r.nav,f,r.x,r.z,dt,{self:a.body,collider:a.collider,stop:.35});if(g)return g.waiting?still():{face:false,go:true,dx:g.x,dz:g.z,free:true,pace:min(2.5,.7+g.l*1.8)};r.there=true;r.t=0;w.stress*=.8}
   return still(r.yaw)
  }
  if(!rain||a.goal||a.inside||(a.drys||0)>now())return null
  const over=ph.shelter.over(f.x,f.y,f.z);if(over===null)return null;if(over){a.drys=now()+6;return null}
  a.seeks??={};const q=ph.shelter.find(a.seeks,f.x,f.z,f.y,{far:true});if(q===undefined)return null;a.seeks=null
  const h=a.day.home,c=weather(w,{hard:ph.sky.shower.k,storm:ph.sky.stormy(),works:!!a.work||a.day.at==='work',cover:umbrella(w)&&false,dry:q?hypot(q.x-f.x,q.z-f.z):null,home:h?hypot(h.gate[0]-f.x,h.gate[1]-f.z):null})
  ph.folk.note('rain '+c.k,w);ph.folk.aim(w,c.k==='work'?'work':'home',c.worth,'rain');a.drys=now()+25
  if(c.k==='home')a.lacks='rain';else if(q&&(c.k==='shelter'||c.k==='hurry')){a.acting?.stop();a.dry={x:q.x,z:q.z,yaw:q.yaw,slot:ph.shelter.take(q),nav:{},t:0,long:patience(w,ph.sky.stormy())}}
  return null
 }
 // Somebody has been run over, two are at each other, a cry: what he does about it.
 const stirred=(a,p,dt)=>{
  const F=ph.folk,w=F.of(a),f=foot(a,p);let m=a.stir
  if(!m){
   if(!w.event)return null;const e=w.event.e,lying=()=>{const v=e.whom&&F.queue.find(q=>q.w.id===e.whom)?.b;return v&&(v.down||v.fall)?v:null}
   const reach=F.around(f.x,f.z,40,(o,b)=>/police|guard|teacher|elder|shopkeeper/.test(o.who.job)&&!F.news.known(o,e.i)&&b!==a)[0],r=F.answer(w,{lying:!!lying(),reach:!!reach,road:!!ph.onRoad?.(f.x,f.z)});if(!r||r.k==='ignore')return null
   a.acting?.stop();m=a.stir={k:r.k,t:0,e:r.e,v:r.v,lying,nav:{},to:reach,long:5+5*w.nature.curious}
   if(r.k==='flee'||r.k==='aside'){const q=ph.temper.walk.refuge(f,{x:e.x,y:f.y,z:e.z},a.body,r.k==='aside'?2.5:9,r.k==='aside'?4:16);m.x=q.x;m.z=q.z}
  }
  m.t+=dt;const b=m.lying(),at=m.k==='flee'||m.k==='aside'?m:m.k==='fetch'&&!m.told?F.where(m.to.b)||m.e:b?{x:b.px??b.body?.translation().x,z:b.pz??b.body?.translation().z}:m.e,stop=m.k==='look'?6.5:m.k==='fetch'&&!m.told?1.5:m.k==='help'?1.1:m.k==='part'?1.5:.5
  if(m.t>32){a.stir=null;return null}
  if(!m.there){const g=m.k==='look'&&hypot(at.x-f.x,at.z-f.z)>26?null:ph.temper.walk.toward(m.nav,f,at.x,at.z,dt,{self:a.body,collider:a.collider,stop});if(g)return g.waiting?still():{face:false,go:true,dx:g.x,dz:g.z,free:true,pace:min(m.k==='look'?1.7:3.1,.7+g.l*1.6)}
   if(m.k==='fetch'&&!m.told){m.told=m.t;F.gossip(w,m.to.w,{again:1});F.summon(m.to.w,m.e);m.nav={};return still()}
   m.there=m.t;if(m.v&&(m.k==='help'||m.k==='part')){if(m.k==='help'){F.event('helped',m.v,{who:w.id});F.relate(m.v,w.id,.12)}else{m.v.anger*=.5;const o=m.e.who&&F.people.get(m.e.who);if(o){o.anger*=.5;F.ties.mend(o,m.v,.05)}}}}
  if(m.t-m.there>(m.k==='help'&&b?16:m.k==='aside'?2.5:m.long)){a.stir=null;if(!a.goal){a.goal=a.day.at;a.path=journey(a,a.goal);a.late=0}return null}
  const X=m.k==='flee'||m.k==='aside'?m.e:at;return {...still(atan2(X.x-f.x,X.z-f.z)),low:m.k==='help'&&!!b}
 }
 // What he has taken on for somebody: step by step from npc/brain/deeds.js.
 const doesDeed=(a,p,dt)=>{
  const F=ph.folk,d=F.of(a)?.deed;if(!d)return null;const f=foot(a,p),o=F.deeds.step(d,f,dt);a.acting?.stop();if(!o){a.signs=null;if(!a.goal&&a.day){a.goal=a.day.at;a.path=journey(a,a.goal);a.late=0}a.deedNav=null;return null}
  if(!o.go){a.signs=o.clip;return {...still(o.yaw??a.model.rotation.y),low:/ground|attend/.test(o.clip)}}a.signs=null
  const g=ph.temper.walk.toward(a.deedNav??={},f,o.x,o.z,dt,{self:a.body,collider:a.collider,stop:o.stop});return !g||g.waiting?still(a.model.rotation.y):{face:false,go:true,dx:g.x,dz:g.z,free:true,pace:min(3.1,o.pace,.5+g.l*1.8)}
 }
 // The police at their post: they leave it only for what they have taken on, and come back to it.
 function duties(a,p,range,dt){
  const w=ph.folk?.of(a);if(!w||a.fall||a.follow)return null;if(w.deed){a.post??={x:p.x,z:p.z,yaw:a.model.rotation.y};return doesDeed(a,p,dt)}
  const q=a.post;if(!q)return null;const f=foot(a,p),g=(q.t=(q.t||0)+dt)<60&&ph.temper.walk.toward(q.nav??={},f,q.x,q.z,dt,{self:a.body,collider:a.collider,stop:.35});if(!g){a.post=null;return still(q.yaw)}return g.waiting?still(a.model.rotation.y):{face:false,go:true,dx:g.x,dz:g.z,free:true,pace:min(1.3,.5+g.l)}
 }
 function mood(a,p,range,dt){
  if(!a.follow&&ph.folk&&!a.devout?.busy&&!a.meet){const q=stirred(a,p,dt)||doesDeed(a,p,dt)||shelter(a,p,dt);if(q)return q}
  return a.goal?walk(a,p,range,dt):null
 }
 function update(dt){
  if((wait-=dt)>0)return;wait=.12;const t=now();if(!residents.length)return
  // One of them at a time is enough.
  for(let n=0;n<8;n++){const a=residents[turn=(turn+1)%residents.length];if(a.police&&a.model&&!a.plan)a.plan=duties;if(!own(a))continue
   a.day??=plan(a);const w=want(a,t)
   if(!a.model){if(a.loading)continue;a.goal=a.path=null;if(w!==a.day.at||!a.settled){a.settled=true;a.day.at=w;route(a,w)}a.inside=w==='home';continue}
   a.settled=true;a.plan=mood
   if(a.goal===w||!a.goal&&a.day.at===w||a.fall||a.aboard||a.away||a.quarrel)continue
   if(w==='home'&&!a.day.home){if(!seen(a)&&a.day.at!==w){a.day.at=w;clear(a);a.inside=true}continue}
   a.goal=w;a.path=journey(a,w);a.late=0
  }
 }
 return {update,want}
}

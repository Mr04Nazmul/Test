// How those on wheels get past what is before them: him, a vehicle that stands
// there, somebody on foot. They look ahead along their own way, choose the side
// with room, on the road, and steer over while they roll. A cycle never slides
// sideways: who stands, stands.
import {sample,onRoad} from './plan.js'
const {sin,cos,abs,min,max,hypot,atan2}=Math
const SIDES=[0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8,2.3,-2.3,2.8,-2.8,3.3,-3.3],o={},a={},b={}
const ease=u=>u*u*(3-2*u)
// Where he is beside his line, `d` metres on.
export const beside=(w,d)=>{const u=max(0,min(1,(d-w.d)/w.swing));return w.from+(w.to-w.from)*ease(u)}
const slope=(w,d)=>{const u=(d-w.d)/w.swing;return u<=0||u>=1?0:(w.to-w.from)*6*u*(1-u)/w.swing}
/** `round`: what is near: {x,z,r,vx,vz,him,still}; `cars`: as danger.js lists them. Returns what to do: {stop,slow,him}. */
export function pass(p,dt,round,cars,now){
 const g=p.leg,path=g.path,d=p.o.d,v=max(p.o.v||0,1.2),left=path.length-d
 let w=p.way;if(!w||w.g!==g||d<w.d-.5)w=p.way={g,d,from:p.side,to:0,swing:max(2,abs(p.side)*3),next:0}
 // The first thing in the way, if he went so; null where it is free.
 const meets=(w,far,spare,walking=true)=>{
  for(let e=.35;e<=far;e+=.45){
   sample(path,d+e,o);sample(path,d+e-.4,a);sample(path,d+e+.4,b);const yaw=atan2(b.x-a.x,b.z-a.z),s=beside(w,d+e),fx=sin(yaw),fz=cos(yaw),x=o.x+fz*s,z=o.z-fx*s,t=e/v
   // To the side he stays on the road; on his own line he may go wherever it leads.
   if(abs(s)>.3&&abs(s)>abs(w.from)-.05&&!onRoad(x,z))return {e,edge:true}
   for(const q of round){
    if(!walking&&!q.still)continue
    const k=q.still?0:min(t,2.5),dx=q.x+q.vx*k-x,dz=q.z+q.vz*k-z,f=dx*fx+dz*fz,l=abs(dx*fz-dz*fx)
    // What he is beside already he only leaves behind.
    if(l<q.r+p.half+spare&&abs(f)<q.r+.35&&!(e<1&&f<.1))return {e:max(0,e+f-q.r),q}
   }
   for(const c of cars){const k=min(t,2.5)*(c.v>.4?c.v:0),dx=x-c.x-c.ux*k,dz=z-c.z-c.uz*k;if(abs(dx*c.ux+dz*c.uz)<c.len+.45&&abs(dx*c.uz-dz*c.ux)<c.half+p.half+spare&&!(e<1&&(c.x-x)*fx+(c.z-z)*fz<0))return {e,q:{still:c.v<.5,car:true}}}
  }
  return null
 }
 const far=min(left,4.5+v*1.5),act=p.todo??={stop:false,slow:1,him:false}
 w.next-=dt
 if(w.next<=0){
  w.next=.16+.02*(p.a.i%5)
  const way=(to,swing)=>({g,d,from:p.side,to,swing,next:w.next})
  const on=meets(w,far,.1);let take=null
  act.stop=false;act.slow=1;act.him=false
  // Back to his own line as soon as it is free. At the end of the way he is on it.
  if(!on){if(w.to&&(left<7||!meets(way(0,4),far,.22)))take=way(0,min(4,max(1.5,left*.7)))}
  else{
   act.him=!!on.q?.him
   // He is rung at and given a moment; what merely stands there is not waited for.
   const patient=on.q?.him?p.wait>1.1:on.q?.still||on.edge?true:p.held>.8
   if(patient){let cost=1e9
    for(const tight of [.2,.06]){for(const to of SIDES)for(const swing of [3.6,2.3,1.3]){
     const c=abs(to)+.5*abs(to-p.side)+.3*abs(to-w.to)+(4-swing)*.25;if(c>=cost||abs(to-p.side)/swing>1)continue
     const n=way(to,swing);if(!meets(n,far,tight)){cost=c;take=n}}
     if(take||p.held<2)break}}
   if(!take){const room=on.e-.75;act.stop=room<.25+.12*v;act.slow=act.stop?0:min(1,max(.25,room/(1.2*v)))}
  }
  if(take)w=p.way=take
 }
 // Round somebody he goes slowly.
 const turning=d<w.d+w.swing&&abs(w.to-w.from)>.1;if(turning)act.slow=min(act.slow,.7)
 if(!act.stop){p.side=p.aside=beside(w,d);p.veer=atan2(slope(w,d),1)}
 return act
}

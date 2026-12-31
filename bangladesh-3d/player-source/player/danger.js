// What drives, as those on foot see it: how much room it takes, whether it is
// coming at somebody, and to which side he had better jump.
const {sin,cos,abs,hypot}=Math
// Half the width, half the length, and how far its middle lies before the origin.
const SIZE={roadster:[.2,.92,0],rickshaw:[.56,1.3,-.35],van:[.6,1.4,-.4],handcart:[.6,1.1,0],cng:[.66,1.42,0],commuter:[.32,1,0],naked:[.32,1,0],sport:[.32,1,0],easybike:[.64,1.32,0],porag:[.56,1.16,0],tractor:[.86,1.95,-.2],tiller:[.42,1,0]}
const WIDE={cng:.72,easybike:.7,porag:.64,tractor:.92}
export function danger(s,ph){
 // He walks behind it: what meets people is the machine in front of him.
 const front=()=>{const p=ph.transport.cart.body.translation();return {x:p.x,z:p.z,half:.45,len:1.4}}
 const list=[],was={x:NaN,z:0,vx:0,vz:0}
 function tick(dt){
  list.length=0
  for(const a of ph.police?.cars||[]){
   if(a.away)continue
   if(ph.police.driving&&ph.police.seat.car===a)continue
   const p=a.g.position;if(hypot(p.x-s.p.x,p.z-s.p.z)>130)continue
   if(a.ai){const {at,speed}=a.ai;list.push({who:a,police:!a.civil,drives:true,x:at.x,y:at.y,z:at.z,ux:sin(at.yaw),uz:cos(at.yaw),v:speed,live:a.ai.busy,turning:a.ai.turning,half:.96,len:2.55})}
   else{const q=a.g.quaternion,x=2*(q.x*q.z+q.w*q.y),z=1-2*(q.x*q.x+q.y*q.y),l=hypot(x,z)||1;list.push({who:a,x:p.x,y:p.y,z:p.z,ux:x/l,uz:z/l,v:0,live:false,half:.96,len:2.55})}
  }
  // Those who drive for hire.
  for(const f of [...ph.fares?.list||[],...ph.politics?.traffic||[]]){
   if(f.id==='family')continue
   const p=f.v.car.body.translation(),[half,len,back]=SIZE[f.id];if(hypot(p.x-s.p.x,p.z-s.p.z)>110)continue
   const x=sin(f.yaw),z=cos(f.yaw),v=abs(f.v.ai?.speed||0);list.push({who:f,drives:true,x:p.x+x*back,y:p.y,z:p.z+z*back,ux:x,uz:z,v,live:v>.6,half,len})
  }
  // His own: it goes where it moves to.
  if(dt>0&&was.x===was.x){const x=(s.p.x-was.x)/dt,z=(s.p.z-was.z)/dt;if(hypot(x,z)<45){was.vx+=(x-was.vx)*.35;was.vz+=(z-was.vz)*.35}}
  was.x=s.p.x;was.z=s.p.z
  const v=hypot(was.vx,was.vz),car=ph.police?.driving
  if(car){
   const b=ph.police.seat.car.car.body,p=b.translation(),q=b.rotation(),x=2*(q.x*q.z+q.w*q.y),z=1-2*(q.x*q.x+q.y*q.y),l=(hypot(x,z)||1)*(x*was.vx+z*was.vz<0?-1:1)
   list.push({who:s,own:true,x:p.x,y:p.y,z:p.z,ux:x/l,uz:z/l,v,live:v>.8,half:.96,len:2.55})
  }else if(s.riding||s.pushing&&ph.transport?.id==='tiller'){
   // Slow or standing it lies as its frame does; driving, it goes where it goes.
   const id=ph.transport?.id,auto=!!WIDE[id],b=ph.transport?.cart?.body
   if(v>1.5)list.push({who:s,mine:true,x:s.p.x,y:s.p.y,z:s.p.z,ux:was.vx/v,uz:was.vz/v,v,live:true,half:auto?WIDE[id]:.6,len:auto?SIZE[id][1]+.18:1.1,...(id==='tiller'?front():{})})
   else if(b){const p=b.translation(),q=b.rotation(),x=2*(q.x*q.z+q.w*q.y),z=1-2*(q.x*q.x+q.y*q.y),l=hypot(x,z)||1,[half,len,back]=SIZE[id]||SIZE.naked;list.push({who:s,mine:true,x:p.x+x/l*back,y:s.p.y,z:p.z+z/l*back,ux:x/l,uz:z/l,v,live:false,half,len})}
  }
  // The tillers others plough with.
  for(const u of ph.village?.tillers||[])if(u.of&&u.d<60)list.push({who:u,x:u.at.x,y:u.y,z:u.at.z,ux:sin(u.at.yaw),uz:cos(u.at.yaw),v:0,live:false,half:.42,len:1})
  // What stands parked is walked round, not through.
  for(const u of ph.transport?.all||[]){
   if(!u.slot||(s.riding||s.pushing)&&ph.transport.cart===u.cart)continue
   const b=u.cart.body,p=b.translation();if(hypot(p.x-s.p.x,p.z-s.p.z)>26)continue
   const q=b.rotation(),x=2*(q.x*q.z+q.w*q.y),z=1-2*(q.x*q.x+q.y*q.y),l=hypot(x,z)||1,[half,len,back]=SIZE[u.id]||SIZE.naked
   list.push({who:u,x:p.x+x/l*back,y:p.y,z:p.z+z/l*back,ux:x/l,uz:z/l,v:0,live:false,half,len})
  }
 }
 // Is something coming at the one who stands here? Gives the way out: which way
 // and how far. `k` is the side he has chosen before, so that he does not dither.
 function threat(x,y,z,k=0,spare=.75){
  for(const c of list){
   if(!c.live||abs(y-c.y)>1.7)continue
   const dx=x-c.x,dz=z-c.z,d=hypot(dx,dz)
   if(c.turning){if(d<4.4){const l=d||1;return {car:c,x:dx/l,z:dz/l,far:5-d,k:0,d}}continue}
   const f=dx*c.ux+dz*c.uz;if(f<-c.len||f>c.len+2.2+c.v*1.6)continue
   const l=dx*c.uz-dz*c.ux;if(abs(l)>c.half+spare)continue
   let side=k||(l<0?-1:1);const need=n=>c.half+1.5-l*n
   // Not into a wall, if the other side is open.
   if(!k){const free=n=>(ph.temper?.walk.cast(x,y+.6,z,c.uz*n,-c.ux*n,need(n)+.3)??99)>=need(n);if(!free(side)&&free(-side))side=-side}
   return {car:c,x:c.uz*side,z:-c.ux*side,far:need(side),k:side,d}
  }
  return null
 }
 // Still going by: he had better stay where he is.
 function near(x,y,z){
  for(const c of list)if(c.live&&abs(y-c.y)<1.7){const dx=x-c.x,dz=z-c.z,f=dx*c.ux+dz*c.uz,l=abs(dx*c.uz-dz*c.ux);if(f>-c.len-1&&f<c.len+3+c.v*1.8&&l<c.half+3||c.turning&&hypot(dx,dz)<6)return c}
  return null
 }
 // Where one would be inside of it: the shortest way out to the side.
 // `him`: who stands there too; the way out does not lead through him.
 function inside(x,y,z,r=.3,him=null){
  for(const c of list){
   if(c.live&&c.v>2.1||abs(y-c.y)>1.5)continue
   const dx=x-c.x,dz=z-c.z,f=dx*c.ux+dz*c.uz,l=dx*c.uz-dz*c.ux,a=c.half+r-abs(l),b=c.len+r-abs(f);if(a<=0||b<=0)continue
   if(him&&hypot(him.x-x,him.z-z)<1.1){
    const g=l<0?-1:1,h=f<0?-1:1,A=c.half+r+abs(l),B=c.len+r+abs(f),shut=(u,w)=>{const m=hypot(u,w)||1,q=(him.x-x)*u/m+(him.z-z)*w/m;return q>0&&abs((him.x-x)*w/m-(him.z-z)*u/m)<.5}
    if(shut(c.uz*g,-c.ux*g)){const o=[[b,c.ux*h,c.uz*h],[B,-c.ux*h,-c.uz*h],[A,-c.uz*g,c.ux*g]].filter(([,u,w])=>!shut(u,w)).sort((a,b)=>a[0]-b[0])[0];if(o)return {x:o[1]*o[0],z:o[2]*o[0]}}
   }
   if(b<a&&b<.5){const n=f<0?-1:1;return {x:c.ux*n*b,z:c.uz*n*b}}
   const n=l<0?-1:1;return {x:c.uz*n*a,z:-c.ux*n*a}
  }
  return null
 }
 // Which vehicle stands or drives over this spot, and how far from its middle.
 function over(x,y,z,r=.2){
  for(const c of list){if(abs(y-c.y)>1.3)continue;const dx=x-c.x,dz=z-c.z,f=dx*c.ux+dz*c.uz,l=dx*c.uz-dz*c.ux;if(abs(l)<c.half+r&&abs(f)<c.len+r)return {car:c,v:c.live?c.v:0,l,f}}
  return null
 }
 // The one that drives into him who stands here, if it is fast enough to throw
 // him down: he is before the wheels, and it is still coming.
 function hit(x,y,z){
  for(const c of list){
   if(!c.live||c.turning||c.v<2.1||abs(y-c.y)>1.5)continue
   const dx=x-c.x,dz=z-c.z,f=dx*c.ux+dz*c.uz,l=abs(dx*c.uz-dz*c.ux);if(l<c.half+.2&&f>c.len-1.1&&f<c.len+.28+c.v*.035)return c
  }
  return null
 }
 // He himself on foot, before a car that somebody else drives.
 function run(){
  if(s.riding||ph.police?.driving||s.fall||s.boating||s.swim||s.visit||s.custody||s.sleep)return
  const c=list.find(c=>c.drives&&c.live)&&hit(s.p.x,s.p.y,s.p.z);if(!c||!c.drives)return
  const v=Math.min(c.v,9);s.rest=null;s.fall=1.62;s.ground=false;s.speed=0;s.tumble={kind:'hit',x:c.ux*v*.85,z:c.uz*v*.85,force:v}
  s.injury=Math.min(100,(s.injury||0)+v*1.8);s.health=Math.max(1,s.health-v*1.8);s.peace=6;s.crashed=Math.max(2,v);s.limp=Math.min(1,v*.13);s.hobble=Math.max(s.hobble||0,6+v*1.7)
 }
 // A man weighs little against a vehicle, and it is not his body that lifts or
 // turns it over: what he does to it is reckoned in runover.js. The shapes of
 // people (whose forces are of group 0x0010) and of what drives (0x0020) let
 // each other through; everything else is as solid to both as ever.
 const DRIVES=0x0020ffff,held=new Map()
 function firm(dt){
  const b=ph.police?.driving?ph.police.seat.car.car.body:s.riding?ph.transport?.cart?.body:null
  if(b)held.set(b,1.6)
  for(const [o,t] of held){
   if(!o.isValid()){held.delete(o);continue}
   const on=o===b||t>0;for(let i=0;i<o.numColliders();i++){const c=o.collider(i),want=on?DRIVES:0xffffffff;if(c.solverGroups()>>>0!==want>>>0)c.setSolverGroups(want>>>0)}
   if(o!==b){if(!on)held.delete(o);else held.set(o,t-dt)}
  }
 }
 return {list,tick:dt=>{tick(dt);firm(dt);run()},threat,near,inside,hit,over}
}

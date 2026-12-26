// What drives, as those on foot see it: how much room it takes, whether it is
// coming at somebody, and to which side he had better jump.
const {sin,cos,abs,hypot}=Math
// Half the width, half the length, and how far its middle lies before the origin.
const SIZE={roadster:[.2,.92,0],rickshaw:[.56,1.3,-.35],van:[.6,1.4,-.4],handcart:[.6,1.1,0],cng:[.66,1.42,0],commuter:[.32,1,0],naked:[.32,1,0],sport:[.32,1,0]}
export function danger(s,ph){
 const list=[],was={x:NaN,z:0,vx:0,vz:0}
 function tick(dt){
  list.length=0
  for(const a of ph.police?.cars||[]){
   if(ph.police.driving&&ph.police.seat.car===a)continue
   const p=a.g.position;if(hypot(p.x-s.p.x,p.z-s.p.z)>130)continue
   if(a.ai){const {at,speed}=a.ai;list.push({who:a,police:true,x:at.x,y:at.y,z:at.z,ux:sin(at.yaw),uz:cos(at.yaw),v:speed,live:a.ai.busy,turning:a.ai.turning,half:.96,len:2.55})}
   else{const q=a.g.quaternion,x=2*(q.x*q.z+q.w*q.y),z=1-2*(q.x*q.x+q.y*q.y),l=hypot(x,z)||1;list.push({who:a,x:p.x,y:p.y,z:p.z,ux:x/l,uz:z/l,v:0,live:false,half:.96,len:2.55})}
  }
  // His own: it goes where it moves to.
  if(dt>0&&was.x===was.x){const x=(s.p.x-was.x)/dt,z=(s.p.z-was.z)/dt;if(hypot(x,z)<45){was.vx+=(x-was.vx)*.35;was.vz+=(z-was.vz)*.35}}
  was.x=s.p.x;was.z=s.p.z
  const v=hypot(was.vx,was.vz),car=ph.police?.driving
  if(car){
   const b=ph.police.seat.car.car.body,p=b.translation(),q=b.rotation(),x=2*(q.x*q.z+q.w*q.y),z=1-2*(q.x*q.x+q.y*q.y),l=(hypot(x,z)||1)*(x*was.vx+z*was.vz<0?-1:1)
   list.push({who:s,own:true,x:p.x,y:p.y,z:p.z,ux:x/l,uz:z/l,v,live:v>.8,half:.96,len:2.55})
  }else if(s.riding&&v>1.5){const auto=ph.transport?.id==='cng';list.push({who:s,mine:true,x:s.p.x,y:s.p.y,z:s.p.z,ux:was.vx/v,uz:was.vz/v,v,live:true,half:auto?.72:.6,len:auto?1.6:1.1})}
  // What stands parked is walked round, not through.
  for(const u of ph.transport?.all||[]){
   if(!u.slot||s.riding&&ph.transport.cart===u.cart)continue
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
 function inside(x,y,z,r=.3){
  for(const c of list){
   if(c.mine||c.live&&c.v>2.1||abs(y-c.y)>1.5)continue
   const dx=x-c.x,dz=z-c.z,f=dx*c.ux+dz*c.uz,l=dx*c.uz-dz*c.ux,a=c.half+r-abs(l),b=c.len+r-abs(f);if(a<=0||b<=0)continue
   if(b<a&&b<.5){const n=f<0?-1:1;return {x:c.ux*n*b,z:c.uz*n*b}}
   const n=l<0?-1:1;return {x:c.uz*n*a,z:-c.ux*n*a}
  }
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
  const c=list.find(c=>c.police&&c.live)&&hit(s.p.x,s.p.y,s.p.z);if(!c||!c.police)return
  const v=Math.min(c.v,9);s.rest=null;s.fall=1.62;s.ground=false;s.speed=0;s.tumble={kind:'hit',x:c.ux*v*.85,z:c.uz*v*.85,force:v}
  s.injury=Math.min(100,(s.injury||0)+v*1.8);s.health=Math.max(1,s.health-v*1.8);s.peace=6;s.crashed=Math.max(2,v);s.limp=Math.min(1,v*.13);s.hobble=Math.max(s.hobble||0,6+v*1.7)
 }
 return {list,tick:dt=>{tick(dt);run()},threat,near,inside,hit}
}

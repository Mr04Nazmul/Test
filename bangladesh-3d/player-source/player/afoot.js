// Finding the way on foot for anybody but the player: straight on while it is
// free, round what stands there, and along it when there is no way round close by.
import {Vector3 as V} from 'three'
const {hypot,atan2,sin,cos,abs,min,max}=Math
export function afoot(ph){
 const {world,R}=ph,ray=new R.Ray({x:0,y:0,z:0},{x:0,y:0,z:0})
 // Falling bodies, the crowd and the player himself are not in the way.
 const solid=c=>{const g=c.collisionGroups()>>>16;return g!==2&&g!==0&&g!==16&&g!==4}
 function cast(x,y,z,dx,dz,l,self=null){
  Object.assign(ray.origin,{x,y,z});Object.assign(ray.dir,{x:dx,y:0,z:dz})
  return world.castRay(ray,l,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,self,solid)?.timeOfImpact??Infinity
 }
 // Room for the whole width of a man, at the knee and at the chest.
 function clear(p,x,z,self){
  const dx=x-p.x,dz=z-p.z,l=hypot(dx,dz);if(l<.05)return true
  const u=dx/l,w=dz/l
  for(const h of [.42,1.1])for(const k of [-.24,.24])if(cast(p.x-w*k,p.y+h,p.z+u*k,u,w,l+.1,self)<l)return false
  return true
 }
 const sees=(a,b,self)=>{const dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz)||1;return cast(a.x,a.y+1.45,a.z,dx/l,dz/l,l,self)>l-.4}
 function route(p,x,z,collider){
  const kept=collider?.collisionGroups();collider?.setCollisionGroups(0)
  const way=ph.route(new V(p.x,p.y,p.z),new V(x,p.y,z));if(collider)collider.setCollisionGroups(kept);return way
 }
 // The ground is solid only round the player. Where it is not there yet nobody can
 // tell water by it: the map, which the way comes from, has none in the way.
 const deep=(x,y,z)=>{const f=ph.floor(new V(x,y+.5,z),.3,4);return f?f.y<-.5:!ph.unlaid(x,z)}
 // ---- the way ----------------------------------------------------------------
 // At the police station the doors and gates move: there it is felt out on the
 // spot. Everywhere else the map of the village knows.
 const yard=(x,z)=>abs(x-102)<8.2&&z>78&&z<97.4
 const TURNS=[0,.55,-.55,1.1,-1.1,1.6,-1.6,2.2,-2.2]
 function close(n,p,x,z,dt,l,self,collider){
  n.wait=(n.wait||0)-dt
  while(n.way?.length&&hypot(n.way[0].x-p.x,n.way[0].z-p.z)<.26)n.way.shift()
  if(n.way&&!n.way.length){n.way=null;n.wait=0}
  if(n.wait<=0){
   n.wait=.35+Math.random()*.15
   const k=min(1,5/l)
   if(!(n.still>.8)&&!n.try&&clear(p,p.x+(x-p.x)*k,p.z+(z-p.z)*k,self))n.way=null
   else if(!n.way){
    // One try at a time, and a pause after it: looking for the way costs something.
    const j=(n.try||0)%TURNS.length,near=l<4.3&&!j,a=atan2(x-p.x,z-p.z)+TURNS[j]*(n.side||1),r=near?l:3.7
    const way=route(p,near?x:p.x+sin(a)*r,near?z:p.z+cos(a)*r,collider);n.try=(n.try||0)+1
    if(way){n.way=way;n.try=0}else n.wait=.12
   }
  }
  return n.way?.[0]||{x,z}
 }
 // Along the way over the map; asked for anew when the goal has moved on.
 function wide(n,p,x,y,z,dt,l){
  const map=ph.ways
  if((n.see=(n.see||0)-dt)<=0){
   n.see=.22+Math.random()*.08
   n.free=abs(y-p.y)<1&&!(n.still>1)&&l<26&&abs((map.line(p.x,p.z,p.y,x,z,false,!!n.hard)??-99)-y)<1.3
   if(n.free){n.way=null;if(n.job){n.job.dead=true;n.job=null}}
   // The farthest corner he can go straight to.
   if(n.way)for(let i=min(n.way.length-1,5);i>0;i--)if(abs((map.line(p.x,p.z,p.y,n.way[i].x,n.way[i].z,false,!!n.hard)??-99)-n.way[i].y)<.35){n.way.splice(0,i);break}
  }
  if(n.free)return {x,z}
  if(n.job?.done){n.way=n.job.way?.points||null;n.whole=n.job.way?.whole;n.job=null;n.rest=n.way?.length?.4:1.2}
  n.rest=(n.rest||0)-dt
  while(n.way?.length>1&&hypot(n.way[0].x-p.x,n.way[0].z-p.z)<.34)n.way.shift()
  if(n.way?.length===1&&hypot(n.way[0].x-p.x,n.way[0].z-p.z)<.34){n.way=null;if(n.whole)n.rest=0}
  const end=n.way?.at(-1),off=end?hypot(end.x-x,end.z-z)+abs(end.y-y):99
  if(!n.job&&n.rest<=0&&off>1.2+l*.16)n.job=map.ask(p,{x,y,z},{most:min(95,l*1.3+32),hard:!!n.hard})
  return n.way?.[0]||null
 }
 // One step of the way. `n` remembers it from one to the next. Gives the
 // direction to go in and how far it still is, or null on arrival.
 function toward(n,p,x,z,dt,{self=null,collider=null,stop=.3,y=null}={}){
  const l=hypot(x-p.x,z-p.z);y??=p.y;if(l<stop&&abs(y-p.y)<1.2){n.way=null;return null}
  n.still=(n.still||0)+dt
  if(!n.at||hypot(p.x-n.at.x,p.z-n.at.z)>.3){n.at={x:p.x,z:p.z};n.still=0}
  // Or only to and fro on one spot.
  n.span=(n.span||0)+dt;if(n.span>2.4){if(n.from&&l>1.6&&hypot(p.x-n.from.x,p.z-n.from.z)<.75&&!n.job)n.still=2;n.from={x:p.x,z:p.z};n.span=0}
  if(n.still>1.3){n.still=0;n.stuck=(n.stuck||0)+1;n.way=null;n.wait=n.see=n.rest=0;n.side=-(n.side||1);n.try=1+Math.floor(Math.random()*4);n.aside=.55}
  const here=yard(p.x,p.z),local=!ph.ways||here&&yard(x,z)
  if(n.local!==local){n.local=local;n.way=null;n.wait=n.see=0}
  const g=local?close(n,p,x,z,dt,l,self,collider):wide(n,p,x,y,z,dt,l)
  // Still looking for it: he stands, or keeps going if there is room.
  if(!g){n.still=max(0,n.still-dt);return {x:0,z:0,l:0,near:false,waiting:true}}
  let dx=g.x-p.x,dz=g.z-p.z,d=hypot(dx,dz)||1;dx/=d;dz/=d
  // Whatever is not on the map, a parked cycle or a car: a step to the side.
  if(!local&&(n.feel=(n.feel||0)-dt)<=0){
   n.feel=.16;const free=t=>{const c=cos(t),q=sin(t),u=dx*c+dz*q,w=dz*c-dx*q,r=min(.95,d);return clear(p,p.x+u*r,p.z+w*r,self)}
   n.turn=0;if(!free(0)){const k=n.side||1;for(const t of [.7,-.7,1.35,-1.35])if(free(t*k)){n.turn=t*k;break}}
  }
  if(n.aside>0){n.aside-=dt;n.turn=1.2*(n.side||1)}
  if(!local&&n.turn){const c=cos(n.turn),q=sin(n.turn);[dx,dz]=[dx*c+dz*q,dz*c-dx*q]}
  // Nobody runs into the river: at the water's edge that is the end of the way.
  if((n.look=(n.look||0)-dt)<=0){n.look=.2;n.wet=p.y>-.5&&!!(deep(p.x+dx*.8,p.y,p.z+dz*.8)&&deep(p.x+dx*1.6,p.y,p.z+dz*1.6))}
  if(n.wet){n.way=null;return null}
  return {x:dx,z:dz,l:local||n.free?l:max(l,1.5),near:!n.way}
 }
 // Somewhere else to be, away from `from`: open ground, best out of his sight.
 function refuge(p,from,self,near=12,far=25){
  const off=atan2(p.x-from.x,p.z-from.z);let best=null,most=-9
  for(let i=0;i<12;i++){
   const turn=(Math.random()-.5)*(i<6?1.9:4.2),r=near+Math.random()*(far-near),u=sin(off+turn),w=cos(off+turn)
   const way=min(r,cast(p.x,p.y+.6,p.z,u,w,r,self)-.8);if(way<3.5)continue
   const g={x:p.x+u*way,y:p.y,z:p.z+w*way},floor=ph.floor(new V(g.x,p.y+.5,g.z),.6,2.4)
   if(!floor||floor.y<.6||abs(floor.y-p.y)>1.1)continue
   g.y=floor.y
   const v=hypot(g.x-from.x,g.z-from.z)+(sees(from,g,self)?0:8)-abs(turn)*2;if(v>most){most=v;best=g}
  }
  return best||{x:p.x+sin(off)*5,y:p.y,z:p.z+cos(off)*5}
 }
 return {cast,clear,sees,toward,refuge}
}

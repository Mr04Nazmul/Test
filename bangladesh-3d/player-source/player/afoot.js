// Finding the way on foot for anybody but the player: straight on while it is
// free, round what stands there, and along it when there is no way round close by.
import {Vector3 as V} from 'three'
const {hypot,atan2,sin,cos,abs,min}=Math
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
 const deep=(x,y,z)=>{const f=ph.floor(new V(x,y+.5,z),.3,4);return !f||f.y<-.5}
 const TURNS=[0,.55,-.55,1.1,-1.1,1.6,-1.6,2.2,-2.2]
 // One step of the way. `n` remembers it from one to the next. Gives the
 // direction to go in and how far it still is, or null on arrival.
 function toward(n,p,x,z,dt,{self=null,collider=null,stop=.3}={}){
  const l=hypot(x-p.x,z-p.z);if(l<stop){n.way=null;return null}
  n.wait=(n.wait||0)-dt;n.still=(n.still||0)+dt
  if(!n.at||hypot(p.x-n.at.x,p.z-n.at.z)>.3){n.at={x:p.x,z:p.z};n.still=0}
  if(n.still>1.3){n.still=0;n.stuck=(n.stuck||0)+1;n.way=null;n.wait=0;n.side=-(n.side||1);n.try=1+Math.floor(Math.random()*4)}
  while(n.way?.length&&hypot(n.way[0].x-p.x,n.way[0].z-p.z)<.26)n.way.shift()
  if(n.way&&!n.way.length){n.way=null;n.wait=0}
  if(n.wait<=0){
   n.wait=.35+Math.random()*.15
   const k=min(1,5/l)
   if(!(n.still>.8)&&!n.try&&clear(p,p.x+(x-p.x)*k,p.z+(z-p.z)*k,self)){n.way=null;n.free=true}
   else{
    n.free=false
    if(!n.way){
     // A try or two at a time: looking for the way costs something.
     for(let i=0;i<2;i++){
      const j=(n.try||0)%TURNS.length,near=l<4.3&&!j,a=atan2(x-p.x,z-p.z)+TURNS[j]*(n.side||1),r=near?l:3.7
      const way=route(p,near?x:p.x+sin(a)*r,near?z:p.z+cos(a)*r,collider);n.try=(n.try||0)+1
      if(way){n.way=way;n.try=0;break}
     }
     if(!n.way)n.wait=.05
    }
   }
  }
  const g=n.way?.[0]||{x,z},dx=g.x-p.x,dz=g.z-p.z,d=hypot(dx,dz)||1
  // Nobody runs into the river: at the water's edge that is the end of the way.
  if((n.look=(n.look||0)-dt)<=0){n.look=.2;n.wet=p.y>-.5&&!!(deep(p.x+dx/d*.8,p.y,p.z+dz/d*.8)&&deep(p.x+dx/d*1.6,p.y,p.z+dz/d*1.6))}
  if(n.wet){n.way=null;return null}
  return {x:dx/d,z:dz/d,l,near:!n.way}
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

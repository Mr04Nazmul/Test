import R from '@dimforge/rapier3d-compat'
// A local detour is only computed when the character controller stalls.
function detour(ph,start,dest){
 const queue=[{x:start.x,z:start.z}],seen=new Set(),shape=new R.Capsule(.48,.3)
 const rotation={x:0,y:0,z:0,w:1},point=new V()
 const dist=n=>Math.hypot(n.x-dest.x,n.z-dest.z)
 for(let i=0;i<500&&queue.length;i++){
  queue.sort((a,b)=>b.cost-a.cost)
  const n=queue.pop()
  if(dist(n)<.45){
   const result=[]
   for(let a=n;a.parent;a=a.parent)result.unshift(a)
   return result
  }
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const x=n.x+dx*.45,z=n.z+dz*.45,key=Math.round(x/.45)+':'+Math.round(z/.45)
   if(seen.has(key))continue
   seen.add(key)
   point.set(x,start.y+.95,z)
   if(ph.world.intersectionWithShape(point,rotation,shape,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,ph.capsule,ph.capsule.parent()))continue
   const node={x,z,parent:n,length:(n.length||0)+.45}
   node.cost=node.length+dist(node)*1.25
   queue.push(node)
  }
 }
 return []
}
import {Vector3 as V} from 'three'
const hall=[[102,98.3],[102,96],[102,87],[102,84.8],[106.27,84.8],[106.27,82]]
const sentences=[0,30,60,90,150,240]
export function custody(s,c,ph,van){
 const state=s.police
 let path=[],stall=0,time=0,index=0,entry,side=-1
 const stage=(name)=>{path=[];stall=0;s.custody=name;time=0;index=0}
 if(state.until){
  stage('cell')
  s.p.set(106.27,2.17,82);ph.place()
 }
 function arrest(a){
  stage('restrain');state.arrests=(state.arrests||0)+1
  c.tell('থামুন! আপনাকে আটক করা হচ্ছে।')
 }
 ph.escort=(dt,input)=>{
  time+=dt
  const move=(x=0,z=0)=>{
   const d=ph.step(new V(x*dt,-.08,z*dt),false).d
   s.speed=Math.hypot(d.x,d.z)/dt
   if(s.speed>.1)s.angle=Math.atan2(d.x,d.z)
   s.phase+=s.speed*dt*4.5
  }
  const walk=(x,z)=>{
   const dest={x,z}
   while(path.length&&Math.hypot(path[0].x-s.p.x,path[0].z-s.p.z)<.13)path.shift()
   if(path.length)({x,z}=path[0])
   const a=x-s.p.x,b=z-s.p.z,d=Math.hypot(a,b)
   if(!path.length&&d<.18){move();return true}
   move(1.65*a/d,1.65*b/d)
   stall=s.speed<.44?stall+dt:0
   if(stall>.45){path=detour(ph,s.p,dest);stall=0}
  }
  const door=van.at(side*1.54,.04,-.58),seat=van.at(side*.36,.26,-.56)
  switch(s.custody){
   case 'restrain':
    move()
    if(time>1&&van.parked){
     side=van.at(1.54,0,-.58).distanceTo(s.p)<van.at(-1.54,0,-.58).distanceTo(s.p)?1:-1
     stage('escort')
    }
    break
   case 'escort':
    if(walk(door.x,door.z)){
     entry=s.p.clone();ph.onBoard(van.car.body,-.56);stage('board')
    }
    break
   case 'board':
    ph.advanceRide();s.p.lerpVectors(entry,seat,Math.min(1,time))
    if(time>=1){stage('ride');van.send({x:97,z:100},false)}
    break
   case 'ride':
    ph.advanceRide();s.p.copy(seat)
    if(van.parked&&time>1){
     side=van.at(1,0,0).z<van.at(-1,0,0).z?1:-1
     stage('exit')
    }
    break
   case 'exit':
    ph.advanceRide();s.p.lerpVectors(seat,door,Math.min(1,time))
    if(time>=1){ph.offBoard();stage('intake');van.gate(1.55,true)}
    break
   case 'intake':
    if(walk(...hall[index])&&++index===hall.length){
     stage('cell');van.gate(1.55)
     state.until=Date.now()+1000*sentences[state.level];state.level=0;s.ground=true;c.save()
    }
    break
   case 'cell':{
    const u=Math.cos(s.yaw),v=Math.sin(s.yaw)
    move(input.x*u+input.y*v,input.x*v-input.y*u)
    if(Date.now()>=state.until){stage('release');van.gate(1.55,true)}
    break
   }
   case 'release':
    if(walk(...hall[hall.length-1-index])&&++index===hall.length){
     stage(null);van.gate(1.55);delete state.until;s.ground=true;c.save();c.tell('আপনি মুক্ত।')
    }
  }
 }
 return {arrest,status:()=>s.custody==='cell'?'হাজত · '+Math.max(0,Math.ceil((state.until-Date.now())/1000))+' সেকেন্ড':s.custody?'পুলিশ হেফাজতে':''}
}

import {Vector3 as V} from 'three'
const hall=[[102,96],[102,87],[102,84.8],[106.27,84.8],[106.27,82]]
const sentences=[0,30,60,90,150,240]
export function custody(s,c,ph,van){
 const state=s.police
 let time=0,index=0,entry,side=-1
 const stage=(name)=>{s.custody=name;time=0;index=0}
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
   const a=x-s.p.x,b=z-s.p.z,d=Math.hypot(a,b)
   if(d<.18){move();return true}
   move(1.65*a/d,1.65*b/d)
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

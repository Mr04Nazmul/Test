import {Vector3 as V,Quaternion,DoubleSide} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import kitURL from './patrol.glb?url'
import {station,vehicle} from './precinct'
import {running} from '../transport/patrolRunning'
import layout from '../layout.json'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const nodes=[]
for(const {points} of layout.roads){
 let last
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)/3)
  for(let j=i===1?0:1;j<=n;j++){
   const q={x:x+(u-x)*j/n,z:z+(v-z)*j/n,edges:[]}
   if(last){last.edges.push(q);q.edges.push(last)}
   nodes.push(q);last=q
  }
 }
}
for(const a of nodes)for(const b of nodes)if(a!==b&&distance(a,b)<2.6&&!a.edges.includes(b))a.edges.push(b)
const near=p=>nodes.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)
export function route(p,q){
 const start=near(p),end=near(q),open=new Set([start]),cost=new Map([[start,0]]),parent=new Map()
 const score=a=>cost.get(a)+distance(a,end)
 while(open.size){
  let a
  for(const n of open)if(!a||score(n)<score(a))a=n
  if(a===end){
   const path=[]
   while(a!==start){path.unshift(a);a=parent.get(a)}
   return path
  }
  open.delete(a)
  for(const b of a.edges){
   const d=cost.get(a)+distance(a,b)
   if(d>=(cost.get(b)??Infinity))continue
   parent.set(b,a);cost.set(b,d);open.add(b)
  }
 }
 return null
}
export async function dispatch(scene,s,ph){
 const gate=station(scene,ph.world)
 gate(1.55)
 const kit=(await new GLTFLoader().loadAsync(kitURL)).scene
 kit.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.material.side=DoubleSide}})
 const car=running(ph.world,'patrol',[97,2.17,100],-Math.PI/2,ph.surface)
 ph.track(car.body)
 const {g,doors,wheels,lights,beams}=vehicle(scene,false,kit)
 let path=[],active=false,door=0,braking=false
 let sound
 function unlock(){
  if(sound)return
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return
  const ctx=new AC(),osc=ctx.createOscillator(),gain=ctx.createGain()
  gain.gain.value=0;osc.connect(gain);gain.connect(ctx.destination);osc.start()
  sound={ctx,osc,gain}
 }
 window.addEventListener('pointerdown',unlock,{once:true})
 window.addEventListener('keydown',unlock,{once:true})
 function send(goal,incident=true){
  path=route(car.body.translation(),goal)
  if(incident&&path?.length>2)path.splice(-2)
  active=!!path
 }
 function tick(dt){
  const p=car.body.translation(),rot=new Quaternion().copy(car.body.rotation())
  const aim=new V(0,0,1).applyQuaternion(rot)
  let power=0,turn=0,brake=1
  if(active){
   while(path.length>1&&distance(p,path[0])<3.8)path.shift()
   const q=path[0],d=q?distance(q,p):0
   if(d<2.4)active=false
   else{
    const delta=new V(q.x-p.x,0,q.z-p.z).normalize()
    const sign=aim.dot(delta)<0?-1:1
    turn=(aim.z*delta.x-aim.x*delta.z)*3
    const speed=Math.min(10,Math.sqrt(7*Math.max(0,d-2+3*(path.length-1))))/(1+Math.abs(turn))
    brake=car.speed*sign>speed?1:0
    power=brake?0:sign*speed/car.limit
   }
  }
  braking=!!brake;car.step(dt,{turn,power,brake,wet:s.wetRoad})
 }
 function paint(dt,open){
  g.position.copy(car.body.translation());g.quaternion.copy(car.body.rotation())
  g.visible=distance(g.position,s.p)<115
  if(sound){
   const {osc,gain,ctx}=sound
   osc.frequency.value=705+215*Math.sin(s.t*6)
   gain.gain.setTargetAtTime(active?s.volume*.08/(1+distance(g.position,s.p)/10):0,ctx.currentTime,.08)
  }
  door+=(Number(open)-door)*(1-Math.exp(-7*dt))
  for(const {door:h,side} of doors)h.rotation.y=-side*door*1.13
  for(const {wheel,z,side} of wheels){
   const w=car.axles.find(w=>Math.sign(w.x)===side&&Math.sign(w.z)===Math.sign(z))
   wheel.position.y=w.y;wheel.rotation.set(w.spin,z>0?car.steer:0,0,'YXZ')
  }
  for(const l of beams)l.intensity=active?25:0
  lights.head.emissiveIntensity=active?3:0
  lights.brake.emissiveIntensity=braking?2:0
  for(const side of [-1,1])lights['bar'+side].emissiveIntensity=active&&Math.sin(s.t*19)*side>0?5:0
 }
 return {gate,car,send,tick,paint,get parked(){return !active&&path!==null&&Math.abs(car.speed)<.35},
  at:(x,y,z)=>new V(x,y,z).applyQuaternion(car.body.rotation()).add(car.body.translation())}
}

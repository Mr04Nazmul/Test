// Every way a "not a number" can reach the physics, and that the world outlives it.
// node check-numbers.mjs [plain]  -  "plain" leaves the guard out, to see it crash.
import R from '@dimforge/rapier3d-compat'
import {guardWrites,keepSound} from './player/rge/sound-numbers.js'
await R.init()
const plain=process.argv[2]==='plain',N={x:NaN,y:1,z:0},raw=R.RigidBody.prototype.setLinvel
if(!plain)guardWrites(R)
console.warn=()=>{}
const ways={
  nothing:()=>{},position:w=>w.b[7].setTranslation(N,true),velocity:w=>w.b[7].setLinvel(N,true),spin:w=>w.b[7].setAngvel(N,true),
  push:w=>w.b[7].applyImpulse(N,true),'push at a point':w=>w.b[7].applyImpulseAtPoint({x:0,y:1,z:0},N,true),force:w=>w.b[7].addForce({x:Infinity,y:0,z:0},true),
  walker:w=>w.k.setNextKinematicTranslation(N),wall:w=>w.f.setTranslation(N),
  // Past the guard on writing, as if the solver had made it.
  'from the solver':w=>raw.call(w.b[7],N,true),'from the solver, jointed':w=>raw.call(w.b[20],N,true)
}
let failed=0
for(const [name,way] of Object.entries(ways)){
  const w=new R.World({x:0,y:-9.81,z:0}),sound=keepSound(w);w.b=[]
  w.createCollider(R.ColliderDesc.cuboid(80,.5,80).setTranslation(0,-.5,0))
  for(let i=0;i<150;i++){const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((i%13)*1.7-9,1+i%3,Math.floor(i/13)*1.7-9));w.createCollider(R.ColliderDesc.ball(.4),b);w.b.push(b)}
  for(const i of [20,21])w.createImpulseJoint(R.JointData.spherical({x:.8,y:0,z:0},{x:-.8,y:0,z:0}),w.b[i],w.b[i+1],true)
  w.k=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(3,1,3));w.createCollider(R.ColliderDesc.ball(.4),w.k)
  w.f=w.createCollider(R.ColliderDesc.ball(.4).setTranslation(5,1,5))
  let end='fine'
  try{
    for(let i=0;i<1500;i++){if(i===60)way(w);if(i>60)w.b[(i*7)%150].applyImpulse({x:Math.sin(i),y:1,z:Math.cos(i)},true);w.step();if(!plain)sound.check()}
    if(w.b.some(b=>!Number.isFinite(b.translation().x+b.linvel().y)))end='still not a number'
  }catch(e){end='crash: '+e.message}
  if(end!=='fine')failed++
  console.log(name.padEnd(26),end)
}
console.log(failed?failed+' failed':'numbers ok');process.exit(failed?1:0)

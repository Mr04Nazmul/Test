import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {running as pedals} from './transport/running.js'
import {running as patrol} from './transport/patrolRunning.js'
await R.init()
function brake(make,id,wet){
 const world=new R.World({x:0,y:-9.81,z:0}),dt=1/60
 world.timestep=dt
 world.createCollider(R.ColliderDesc.cuboid(70,.1,100).setTranslation(0,-.1,0))
 const rig=make(world,id,[0,.14,0],0,()=>'mud')
 for(let i=0;i<65;i++){rig.step(dt,{brake:1});world.step()}
 rig.body.setLinvel({x:0,y:0,z:6},true)
 const initial=rig.body.translation().z
 for(let i=0;i<45;i++){rig.step(dt,{brake:1,wet});world.step()}
 const distance=rig.body.translation().z-initial
 world.free()
 return distance
}
for(const [make,id] of [[pedals,'roadster'],[pedals,'rickshaw'],[patrol,'patrol']]){
 const dry=brake(make,id,false),wet=brake(make,id,true)
 console.log(id,{dry,wet})
 assert.ok(wet>dry+.05,'wet ground should lengthen braking distance on mud for '+id)
}

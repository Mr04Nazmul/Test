import R from '@dimforge/rapier3d-compat'
import {running} from './running.js'
import assert from 'node:assert/strict'
await R.init()
for(const id of ['roadster','rickshaw','van','handcart']){
 const world=new R.World({x:0,y:-9.81,z:0})
 world.timestep=1/60
 world.createCollider(R.ColliderDesc.cuboid(1000,.5,1200).setTranslation(0,-.5,0))
 const car=running(world,id,[0,.03,0])
 if(id!=='handcart')car.load(65)
 world.step()
 const step=(n,power,brake)=>{for(let i=0;i<n;i++){car.step(world.timestep,{power,brake,held:true});world.step()}}
 step(50,0,1);step(1100,1,0);assert.ok(Math.abs(car.body.translation().x)<.1)
 const speed=car.speed,limit=car.limit; assert.equal(limit,({roadster:8.25,rickshaw:6.2,van:5.3,handcart:1.76})[id]);assert.ok(speed>0&&speed<=limit+.05)
 step(440,0,1)
 assert.ok(Math.abs(car.speed)<.16);console.log(id,limit,speed.toFixed(2),car.speed.toFixed(2),car.body.translation().y)
 world.free()
}

import R from '@dimforge/rapier3d-compat'
import {running} from './running.js'
import assert from 'node:assert/strict'
await R.init()
for(const id of ['roadster','rickshaw','van','handcart','patrol']){
 const w=new R.World({x:0,y:-9.81,z:0});w.timestep=1/60
 w.createCollider(R.ColliderDesc.cuboid(35,.5,350).setTranslation(0,-.5,0))
 w.createCollider(R.ColliderDesc.cuboid(35,2,.06).setTranslation(0,2,155))
 const v=running(w,id,[0,.03,0])
 if(!['handcart','patrol'].includes(id))v.load(65)
 w.step()
 let peak=0,end=0
 for(let t=0;t<2100;t++){
  v.step(1/60,{power:1,held:true});w.step()
  peak=Math.max(peak,v.speed)
  const p=v.body.translation()
  end=Math.max(end,p.z)
  assert.ok(p.z<155 && p.y>-.5,id)
  if(end>151&&Math.abs(v.speed)<.3)break
 }
 assert.ok(end>151,id+' did not reach wall')
 console.log(id,peak,end)
 w.free()
}

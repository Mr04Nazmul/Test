import assert from 'node:assert/strict'
import {chromium} from 'playwright'

// Run against the built game served from bangladesh-3d.
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 await page.goto((process.argv[2]||'http://localhost:8111/')+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic'+(process.argv[3]||''))
 await page.waitForFunction(()=>window.test?.game,null,{timeout:90000})
 const results=await page.evaluate(()=>{
  const {game:g}=test,{s,c,ph,man}=g,h=ph.transport
  const skin=man.root.getObjectByName('RGE Blue')
  const gap=(a,b)=>man.bones[a].getWorldPosition(s.p.clone()).distanceTo(skin.getObjectByName('mixamorig'+b).getWorldPosition(s.p.clone()))
  function run(n,y=0,x=0,run=false){
   Object.assign(c.input,{y,x,run})
   let hand=0,foot=0
   for(let i=0;i<n;i++){
    g.update(1/60,true)
    if(h.ride.metrics.state==='ride'&&h.cart.speed>.5){
     for(const [k,side] of [['L','Left'],['R','Right']]){
      foot=Math.max(foot,gap('Foot'+k,side+'Foot'))
      // The wrist sits behind the bar; the palm is what has to meet it.
      const at=n=>skin.getObjectByName('mixamorig'+side+n).getWorldPosition(s.p.clone())
      const palm=at('Hand').lerp(at('HandIndex1').lerp(at('HandPinky1'),.5),.86)
      hand=Math.max(hand,Math.abs(palm.distanceTo(s.grips[k].point)-.03))
     }
    }
   }
   return {mode:h.ride.metrics.state,speed:h.cart.speed,foot,hand,
    motion:man.rge.animation.state,onFoot:man.rge.group.visible,ground:s.ground}
  }
  const idle=run(40)
  h.ride.toggle()
  const mount=run(100),straight=run(155,1),turn=run(80,1,.35)
  h.ride.toggle()
  const exit=run(255),walk=run(50,1),sprint=run(40,1,0,true)
  c.act('jump')
  const jump=run(20,1),land=run(100)
  s.fall=1.62
  run(15)
  const fell=!ph.actor.body.isEnabled()
  // Settling, the captured get-up and the return of control.
  run(520)
  if(!fell||!ph.actor.body.isEnabled()||s.fall||!s.ground)throw Error("Fall recovery failed")
  return {idle,mount,straight,turn,exit,walk,sprint,jump,land}
 })
 console.table(results)
 await page.waitForFunction(()=>test.game.people.residents.some(a=>a.model),null,{timeout:15000})
 const npc=await page.evaluate(async()=>{
   const {game:g}=test,{s,c,ph}=g
   // Who goes home for the day leaves the world: then the next one is met.
   const here=a=>a.model&&a.body?.isValid()
   // The old and the timid run away from the first shove, as they should: one
   // who stands his ground is needed here.
   const bold=a=>here(a)&&!a.police&&!a.keeper&&g.people.mind.bold(a)
   let a=g.people.residents.find(bold)
   for(const r of g.people.residents){
     if(a)break
     if(r.police||r.keeper||r.inside||!g.people.mind.bold(r))continue
     s.p.set(r.x+1.6,2.5,r.z+2.2);ph.place()
     for(let i=0;i<60&&!r.model;i++){for(let k=0;k<10;k++)g.update(1/60,true);await new Promise(f=>setTimeout(f,60))}
     if(bold(r))a=r
   }
   if(!a)throw Error('Nobody bold about')
   const run=n=>{for(let i=0;i<n;i++)g.update(1/60,true)}
   const approach=()=>{
     if(!here(a))a=g.people.residents.find(bold)||g.people.residents.find(here)
     const p=a.body.translation()
     s.p.set(p.x,p.y-a.h/2+.05,p.z+.86)
     s.angle=Math.PI
     g.man.rge.model.rotation.y=Math.PI
     ph.place()
     run(24)
   }
   const records=[]
   for(const kind of ['shove','punch']){
     // They walk about. Go up to them again if they strolled out of reach.
     for(let n=0;n<12;n++){approach();if(ph.contactAvailable())break}
     if(a.fall)throw Error('Fall without explicit contact')
     // Villagers are of different heights: each is measured against himself.
     const tall=a.model.getObjectByName('mixamorigHead').getWorldPosition(s.p.clone()).distanceTo(a.model.getObjectByName('mixamorigHips').getWorldPosition(s.p.clone()))
     if(!c.act(kind))throw Error('No target '+JSON.stringify([kind,s.p,a.body.translation(),s.ground,s.angle,a.coolImpact]))
     // One blow staggers. Several, one after the other, bring them down.
     let staggered=false,blows=1
     // Someone who is just walking off can be missed: then he is followed.
     for(let n=0;n<3&&!staggered;n++){
       if(n){for(let k=0;k<12;k++){approach();if(ph.contactAvailable())break}c.act(kind)}
       for(let i=0;i<90&&!staggered;i++){run(1);staggered=!!a.knock}
     }
     if(!staggered||a.fall)throw Error('No stagger '+kind)
     const stood=[]
     // He hits back and parries some, so it takes a few more.
     while(!a.fall&&blows<15){
       if(!s.strike||!here(a)){approach();if(c.act(kind))blows++}
       const q=a.body.translation();stood[0]=q.x;stood[1]=q.z
       run(1)
     }
     if(!a.fall)throw Error('Never went down '+kind)
     let highest=0
     const from=a.model.getObjectByName('mixamorigHips').getWorldPosition(s.p.clone())
     for(let i=0;i<54;i++){run(1);highest=Math.max(highest,a.model.getObjectByName('mixamorigHips').getWorldPosition(s.p.clone()).y-from.y)}
     const end=a.model.getObjectByName('mixamorigHips').getWorldPosition(s.p.clone()),thrown=Math.hypot(end.x-from.x,end.z-from.z)
     const pos=n=>a.model.getObjectByName('mixamorig'+n).getWorldPosition(s.p.clone())
     const torso=pos('Head').distanceTo(pos('Hips'))/tall
     records.push({kind,torso,blows,thrown,highest})
     // Beaten senseless he lies there longer, and gets up all the same.
     run(620);if(a.out)for(let i=0;i<900&&a.fall;i++)run(1)
     if(a.fall||!a.body.isEnabled())throw Error('NPC recovery')
   }
   return records
 })
 console.table(npc)
 for(const {torso,blows,thrown,highest} of npc){
   assert.ok(torso>.77&&torso<1.12,'the back neither folds up nor stretches: '+torso)
   // They crumple where they stand: no flying through the air.
   assert.ok(blows>1&&thrown<1.7&&highest<.12,JSON.stringify(npc))
 }
 if(process.env.RENDER)await page.evaluate(()=>{test.draw(performance.now())})
 assert.deepEqual(errors,[])
 const {idle,mount,straight,turn,exit,walk,sprint,jump,land}=results
 assert.equal(idle.motion,'Idle')
 assert.equal(mount.mode,'ride')
 assert.ok(!mount.onFoot&&straight.speed>1&&turn.speed>1)
 for(const ride of [straight,turn])assert.ok(ride.hand<.025&&ride.foot<.025)
 assert.equal(exit.mode,'walk')
 assert.ok(exit.onFoot&&exit.ground&&Math.abs(exit.speed)<.16)
 assert.equal(walk.motion,'Walk')
 assert.equal(sprint.motion,'Run')
 assert.equal(jump.motion,'Jump')
 assert.ok(land.ground)
}finally{await browser.close()}

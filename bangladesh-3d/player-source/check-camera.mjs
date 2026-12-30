import assert from 'node:assert/strict'
import fs from 'node:fs'
import {chromium} from 'playwright'

// Indoors the camera stays indoors: he is stood in every kind of house, in the
// shops, the police station and the cell, close to the walls too, and the view
// is turned all the way round. No wall, roof or door may stand between him and
// the camera, nor may the lens cut one open.
// node check-camera.mjs <url> [folder for pictures]
const url=process.argv[2]||'http://localhost:8111/',pics=process.argv[3]
const browser=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[],rows=[]
const N=3
await Promise.all(Array.from({length:N},async(_,n)=>{
 const page=await browser.newPage({viewport:{width:844,height:390}})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url+'?play&motion&drive&transport=roadster&villageSave=1&eco&capture&logic')
 await page.waitForFunction(()=>window.test?.game,null,{timeout:100000})
 const names=await page.evaluate(()=>{
  const {game:g,cam,scene,stream}=window.test,{s,ph}=g,V=s.p.constructor,spots=[]
  const add=(name,m,list,y)=>{for(const [i,[x,z]] of list.entries())spots.push({name:name+' '+i,at:new V(x,y,z).applyMatrix4(m)})}
  const every=Math.floor(ph.moving.length/12);for(const [i,f] of ph.moving.entries()){if(i%every)continue
   add('home '+f.id,f.matrix,[[0,-1],[0,-2.6],[-1.2,-1],[1.6,-3.4],[0,.7],[0,-.15]],.36)}
  for(const [i,q] of g.c.life.stalls.entries())if(i%2===0&&i<36)add("shop "+i,q.store.matrix,[[0,.9],[1.4,.5],[-1.6,-.9]],.3)
  spots.push(...[[102,84.6],[98,84],[104.6,85],[102,87.5],[106.9,81.4],[105.6,80.2],[108.2,83]].map(([x,z],i)=>({name:(i>3?'cell ':'station ')+i,at:new V(x,2.15,z),cell:i>3})))
  window.K={spots,V}
  // One picture of the state: what lies between him and the lens.
  K.stand=at=>{s.fall=0;s.tumble=null;s.first=false;s.p.copy(at);ph.place();const q=ph.footing(at)||ph.safe(at);if(!q||Math.hypot(q.x-at.x,q.z-at.z)>.7)return false;s.p.copy(q);ph.place();s.pitch=.129;for(let i=0;i<30;i++)g.update(1/60,true);return true}
  const to=new V(),town=scene.getObjectByName('Village houses'),Ray=window.test.Raycaster
  // The same with what is really drawn: walls and roofs of the houses.
  K.seen=()=>{
   stream(cam,1);scene.updateMatrixWorld();const from=new V(s.p.x,s.p.y+1.02,s.p.z),l=from.distanceTo(cam.position),ray=new Ray(from,cam.position.clone().sub(from).normalize(),0,l+.05)
   return town.children.some(o=>{if(!o.visible||!['tin','thatch','bera','limewash','plaster','brick','clay'].includes(o.userData.kind))return false;o.boundingSphere=null;return ray.intersectObject(o,false).length>0})
  }
  K.look=()=>{
   cam.updateMatrixWorld();const e=cam.matrixWorld.elements,from=new V(s.p.x,s.p.y+1.02,s.p.z),half=Math.tan(cam.fov*Math.PI/360)*cam.near;let blocked=0,cut=0
   // From him to the lens; and from the lens to the corners of what it cuts off.
   const hit=(a,b)=>{const l=a.distanceTo(b),h=l>.02&&ph.cast(a,b.clone().sub(a).normalize(),l,null,true);return h?l-h.timeOfImpact:0}
   for(const y of [0,.4])blocked+=hit(from.clone().setY(from.y+y),cam.position)>.05?.5:0
   for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]])if(hit(cam.position,to.set(x*half*cam.aspect,y*half,-cam.near).applyMatrix4(cam.matrixWorld))>0)cut=1
   // A slim post may pass between them for a moment.
   if(blocked===1){const side=new V(e[0],0,e[2]).multiplyScalar(.46),line=cam.position.clone();if([1,-1].every(k=>!hit(from.clone().addScaledVector(side,k),line.clone().addScaledVector(side,k))))blocked=0}
   return {blocked:blocked===1,cut:!!cut,near:cam.near,d:cam.position.distanceTo(from)}
  }
  return spots.map(q=>q.name)
 })
 for(let i=n;i<names.length;i+=N){
  const r=await page.evaluate(i=>{
   const {game:g}=window.test,{s}=g,q=K.spots[i];if(!K.stand(q.at))return null
   let views=0,blocked=0,cut=0,open=0,least=9,most=0,jump=0,last=null,at=null
   for(const pitch of [.129,.5,-.25]){s.pitch=pitch;for(let k=0;k<24;k++)g.update(1/60,true)
    for(let a=0;a<120;a++){s.yaw+=Math.PI/60;g.update(1/60,true);const v=K.look();views++;blocked+=v.blocked;cut+=v.cut;if(a%8===0&&K.seen())open++;least=Math.min(least,v.d);most=Math.max(most,v.d)
     if(at===null&&(v.blocked||v.cut))at=[+s.yaw.toFixed(2),pitch,+v.near.toFixed(2),+v.d.toFixed(2)]}}
   return {name:q.name,views,blocked,cut,open,least:+least.toFixed(2),most:+most.toFixed(2),at}
  },i)
  if(r)rows.push(r);else rows.push({name:names[i],skipped:true})
 }
 if(pics){
  fs.mkdirSync(pics,{recursive:true});await page.addStyleTag({content:'#game,.cart-panel,.station-actions,#loading,header,footer,#openAtlas{display:none!important}'})
  const kinds=[...new Set(names.map(n=>n))].filter(n=>/ (1|2|4|5)$/.test(n)&&(!/^home/.test(n)||names.indexOf(n)<24)&&(!/^shop/.test(n)||/shop [0-3] /.test(n)))
  for(let j=n;j<kinds.length;j+=N)for(const yaw of [0,2.2]){
   const ok=await page.evaluate(async([name,yaw])=>{const {game:g,draw}=window.test;if(!K.stand(K.spots.find(q=>q.name===name).at))return false;g.s.yaw+=yaw;for(let i=0;i<70;i++)g.update(1/60,true);for(let i=0;i<4;i++){draw(performance.now());await new Promise(r=>setTimeout(r,60))}return true},[kinds[j],yaw])
   if(ok)await page.screenshot({path:pics+'/'+kinds[j].replace(/ /g,'-')+'-'+yaw+'.png'})
  }
 }
}))
await browser.close()
rows.sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))
const done=rows.filter(r=>!r.skipped),bad=done.filter(r=>r.blocked||r.cut||r.open),sum=k=>done.reduce((n,r)=>n+r[k],0)
for(const r of process.env.ALL?done:bad)console.log(r.name.padEnd(18),JSON.stringify(r))
console.log('places',done.length,'skipped',rows.length-done.length,'views',sum('views'),'behind a wall',sum('blocked'),'cut open',sum('cut'),'seen through',sum('open'))
assert.deepEqual(errors,[]);assert.ok(done.length>40,'too few places');assert.equal(bad.length,0,'the camera leaves the room at '+bad.length+' places')
console.log('camera ok')

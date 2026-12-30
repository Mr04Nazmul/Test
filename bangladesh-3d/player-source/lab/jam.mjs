// Do the vehicles in the bazaar get by each other? node lab/jam.mjs . <x,z,hour …>
import {open,browser} from './game.mjs'
await Promise.all(process.argv.slice(3).map(async q=>{const page=await open(480,270);console.log(q,JSON.stringify(await page.evaluate(async([x,z,h])=>{
 const F=G.ph.fares,still=new Map(),old=new Map();let worst=0,over=0,deepest=0,dodges=0,driven=0,standing=0,errors=0;S.set(h);up(1/30,true);put(x,z);const long=[]
 const R=1/30;for(let i=0;i<=5400;i++){step();if(i%2===0)await new Promise(r=>setTimeout(r,1));s.p.x=x;s.p.z=z
  for(const f of F.list){const o=f.v.car.body.translation(),w=old.get(f),v=w?Math.hypot(o.x-w[0],o.z-w[1]):0;old.set(f,[o.x,o.z]);driven+=v;if(f.v.ai?.dodging)dodges+=R
   // Held up: he wants to go on and does not.
   if(f.v.ai?.busy&&v<.004){const t=(still.get(f)||0)+R;still.set(f,t);standing+=R;if(t>worst)worst=t;if(t>15&&t-R<=15)long.push([f.key,Math.round(i/30),Math.round(o.x),Math.round(o.z)])}else if(v>.01)still.set(f,0)
   for(const g of F.list)if(g!==f){const p=g.v.car.body.translation();if(Math.hypot(p.x-o.x,p.z-o.z)<1.15)over+=R}
  }}
 return {made:F.made,done:F.done,'longest hold-up s':+worst.toFixed(0),'held up s':Math.round(standing),'metres driven':Math.round(driven),'going round s':Math.round(dodges),'in each other s':+over.toFixed(1),long,errors:F.errors}},q.split(',').map(Number))));await page.close()}));await browser.close()

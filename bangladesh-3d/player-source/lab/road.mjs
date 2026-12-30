// He stands in the road at breakfast, then sits at the eating house: node lab/road.mjs <folder>
import {open,shot,browser} from './game.mjs'
await Promise.all([['bhor',440,45],['bikal',1500,50]].map(async([name,h,sec])=>{const page=await open(900,415);console.log(name,await page.evaluate(async([h,sec])=>{
 S.set(h);up(1/30,true);put(-24,101);s.hunger=60;s.thirst=80;s.instinct=true;const did=new Set(),npc={}
 for(let i=0;i<sec*30;i++){step();if(i%2===0)await new Promise(r=>setTimeout(r,1));if(s.using||s.use)did.add(s.using||s.use);for(const a of G.ph.residents)if(a.calls)npc[a.does]=(npc[a.does]||0)+1/30|0||1}
 return JSON.stringify({did:[...did],npc,hour:Math.round(S.second)})},[h,sec]));await shot(page,'r-'+name)
 console.log(name,'seated',await page.evaluate(async()=>{const out=[];S.set(480);up(1/30,true)
  for(const type of [1,10]){const b=G.ph.village.stores.filter(b=>b.type===type&&b.benches?.length)[0],q=b.benches[0],did=new Set();s.rest=null;s.seated=null;put(q.x,q.z,q.y+1);step(60);s.rest='down';s.seated='sit';s.hunger=75;s.thirst=80
   for(let i=0;i<1500;i++){step();if(i%4===0)await new Promise(r=>setTimeout(r,1));if(s.using||s.use)did.add(s.using||s.use)}out.push([type,s.rest,...did])}return JSON.stringify(out)}));await page.close()}));await browser.close()

import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
const url=new URL(process.env.URL??'http://127.0.0.1:4385/');
url.search='?play&capture&logic&transport=roadster&villageSave=1';
await page.goto(url.href);await page.waitForFunction(()=>window.test?.game?.policeGameplay,null,{timeout:120000});
assert.deepEqual(await page.locator('.npc-police-actions button').evaluateAll(items=>items.filter(x=>getComputedStyle(x).display!=='none').map(x=>x.textContent)),['পুলিশে ফোন']);
const fixtureRun=async ()=>await page.evaluate(()=>{
  const g=test.game,{s,c,ph,policeGameplay,residents}=g;
  const run=(sec)=>{for(let i=0;i<Math.ceil(sec/.05);i++)g.update(.05,true)};
  const restore=(x,y,z)=>{s.p.set(x,y,z);ph.place();s.money=500;run(.5)};
  const open=(title)=>{const b=[...document.querySelectorAll('.npc-police-actions button')].find(b=>b.textContent===title);return {present:!!b,hidden:b?.hidden,click:()=>b?.click()}};
  const near=()=>policeGameplay.snapshot().reports.at(-1);
  const arrival=()=>{
    const start=policeGameplay.snapshot().elapsedSeconds;
    open('পুলিশে ফোন').click();
    policeGameplay.update(599.9);
    if(near().state!=='waiting') throw Error('Early dispatch at '+start);
    const pre=policeGameplay.snapshot().elapsedSeconds-start;
    policeGameplay.update(.11);
    let responding=near().state;
    for(let i=0;i<80&&near().state==='responding';i++)run(.2);
    return {pre,responding,final:near().state,report:near(), officers:residents?.officers?.()};
  };
  restore(106.5,2.12,105.2);
  const refused=arrival();
  if(refused.final!=='questioning')return {refused,errors:'officer failed to arrive',player:s.p.toArray()};
  open('ঘটনাটা বলুন').click();
  const before=near().state;
  open('টাকা দেব না').click();
  const refusal={before,state:near().state,money:s.money};
  run(.4);
  const paid=arrival();
  if(paid.final!=='questioning')return {refusal,paid,errors:'second officer failed to arrive',player:s.p.toArray()};
  open('ঘটনাটা বলুন').click();open('৳200 দিন').click();
  run(8);
  const payment={state:near().state,money:s.money};
  restore(100.3,2.15,85.33);
  const crate=open('জব্দ বাক্স নিয়ে যান');const crateNative={present:crate.present,hidden:crate.hidden};
  crate.click();
  const first=policeGameplay.snapshot().arrests.at(-1)?.state;
  const positionBefore=s.p.toArray();
  for(let i=0;i<180;i++){run(.15);if(policeGameplay.snapshot().arrests.at(-1)?.state==='at-station')break}
  const last=policeGameplay.snapshot().arrests.at(-1);
  return {refused,refusal,paid,payment,crateNative,first,last,positionBefore,positionAfter:s.p.toArray()};
});
const data=await fixtureRun();
console.log(JSON.stringify({data,errors},(k,v)=>k==='officers'?v?.map(o=>({id:o.id,position:o.position,yaw:o.yaw})):v));
assert.equal(errors.length,0);
assert.equal(data.refused.responding,'responding');
assert.equal(data.refusal.state,'declined');
assert.equal(data.refusal.money,500);
assert.equal(data.payment.state,'resolved');
assert.equal(data.payment.money,300);
assert.equal(data.crateNative.hidden,false);
assert.equal(data.first,'pursuing');
assert.equal(data.last.state,'at-station');
assert.ok(Math.hypot(data.positionAfter[0]-data.positionBefore[0],data.positionAfter[2]-data.positionBefore[2])>.45);
const street=await b.newPage({viewport:{width:1280,height:720}});
await street.goto(url.href);
await street.waitForFunction(()=>window.test?.game?.policeGameplay,null,{timeout:120000});
const streetResult=await street.evaluate(()=>{
 const g=test.game,{s,ph,policeGameplay}=g;
 const run=(sec)=>{for(let i=0;i<Math.ceil(sec/.05);i++)g.update(.05,true)};
 s.p.set(104,2.15,101.5);ph.place();run(.5);
 const button=[...document.querySelectorAll('.npc-police-actions button')].find(a=>a.textContent==='জব্দ বাক্স নিয়ে যান');
 const actionVisible=getComputedStyle(button).display!=='none';
 button.click();
 const first=policeGameplay.snapshot().arrests.at(-1);
 const from=s.p.toArray();
 for(let i=0;i<150;i++){run(.5);if(policeGameplay.snapshot().arrests.at(-1)?.state==='at-station')break;}
 const end=policeGameplay.snapshot().arrests.at(-1);
 const to=s.p.toArray();
 return {actionVisible,first,end,from,to,officer:g.residents.officers().find(o=>o.id===end?.officerId)?.position};
});
console.log('street received',JSON.stringify(streetResult));
assert.equal(streetResult.actionVisible,true);
assert.equal(streetResult.first.state,'pursuing');
assert.equal(streetResult.end.state,'at-station');
assert.ok(streetResult.from[2]-streetResult.to[2]>10);
}finally{await b.close()}


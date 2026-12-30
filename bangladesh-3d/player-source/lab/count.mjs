// How lively the bazaar is by the hour, in real frames from a fresh start: node lab/count.mjs . <hour …>
// AT=x,z sets the place, URL another build to compare with.
import {open,browser} from './game.mjs'
const at=(process.env.AT||'-24,101').split(',').map(Number)
const run=async h=>{const page=await open(480,270),r=await page.evaluate(async([h,at])=>{
 const out=[],V=G.ph.village;S.set(h);up(1/30,true);put(...at);const h0=S.second;let ms=0,n=0,stuck=0
 for(let i=1;i<=3600;i++){const a=performance.now();step();ms+=performance.now()-a;n++;if(i%2===0)await new Promise(r=>setTimeout(r,1));if([300,900,1800,2700,3600].includes(i)){
  const l=V.people.filter(p=>!p.hid&&p.px===p.px&&p.dist<60),shop=l.filter(p=>p.leg?.shop&&p.leg.k==='stay'),by={};for(const p of shop)by[p.leg.shop]=(by[p.leg.shop]||0)+1
  const open_=V.stores.filter(b=>Math.hypot(b.matrix.elements[12]-s.p.x,b.matrix.elements[14]-s.p.z)<60).length
  out.push([i/30+'s','ms '+(ms/n).toFixed(1),'folk '+l.length,'at shops '+shop.length,'shops with '+Object.keys(by).length+'/'+open_,'walking '+l.filter(p=>p.leg?.k==='move').length,'pupils '+S.people.filter(p=>p.dist<60&&p.px===p.px&&!p.gone).length,'residents '+G.ph.residents.filter(a=>a.model&&Math.hypot(a.model.position.x-s.p.x,a.model.position.z-s.p.z)<60).length,'ricks '+S.ricks.filter(k=>!k.gone&&k.dist<100).length,'jammed '+G.ph.fares.list.filter(f=>f.v.ai?.blocked>6).length,'made '+G.ph.fares.made,'errors '+G.ph.fares.errors.concat(V.errors).join(),'fares '+G.ph.fares.list.filter(f=>f.on).map(f=>f.id+'@'+Math.round(Math.hypot(f.v.car.body.translation().x-s.p.x,f.v.car.body.translation().z-s.p.z)))].join(' | '))}}
 return {h0,tier:window.terrainQuality.current,out}},[+h,at]);console.log(h,Math.round(r.h0),'tier',r.tier,'\n  '+r.out.join('\n  '));await page.close()}
const l=process.argv.slice(3);while(l.length)await Promise.all(l.splice(0,3).map(run));await browser.close()

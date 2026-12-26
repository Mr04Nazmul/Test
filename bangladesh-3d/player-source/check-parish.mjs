// The day of the people round the mosques: node check-parish.mjs
import {MOSQUES,PRAYERS,SERMON,START,BREAK,now,parish,village,whereIs,friday,weekday} from './player/village/plan.js'
const {hypot}=Math;let bad=0;const ok=(c,m,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',m,x)}
const near=([X,Z])=>({id:'p',x:X,z:Z,stands:[0,1,2,3,4].map(i=>({p:[X+i*2,Z,NaN,0],out:[[X,Z+15]],water:[X,Z-4]})),casts:[{p:[X-10,Z,NaN,0],out:[[X,Z+15]],water:[X,Z-4]}],waters:[0,1,2,3,4].map(i=>({p:[X-20+i*2,Z-5,NaN,0],out:[[X,Z+15]]}))})
for(const m of MOSQUES.slice(0,4)){
 const par=now(parish(m)),women=par.people.filter(a=>a.role==='woman'),pl={ponds:[near(par.homes[1].gate)],baths:new Map(par.homes.map(h=>[h.id,{at:{p:[...h.gate,NaN,0],out:[]}}])),talks:[{p:[...par.homes[0].gate,NaN,0]}],stoops:new Map()}
 for(const day of [0,1,4]){
  const v=now(village(par,pl,day));let gap=0,jump=0,fast=0,clash=0
  for(const [a,l] of v.plan){let t=START;for(const g of l){if(Math.abs(g.t0-t)>.02||g.t1<g.t0)gap++;t=g.t1}if(t<BREAK-.02||t>BREAK+1)gap++;let w=whereIs(l,START+.1);for(let u=START+1;u<BREAK;u++){const q=whereIs(l,u);const d=hypot(q.x-w.x,q.z-w.z);if(d>2.6)jump++;w=q}}
  ok(!gap,m.id+' '+weekday(day)+': every moment of the day is planned',gap);ok(!jump,'nobody jumps',jump)
  const n=v.calls.map(c=>{const at=[...v.plan].filter(([a,l])=>whereIs(l,c.jamaat+15).g.pray===c.id),spots=at.map(([a,l])=>whereIs(l,c.jamaat+15));for(let i=0;i<spots.length;i++)for(let j=0;j<i;j++)if(hypot(spots[i].x-spots[j].x,spots[i].z-spots[j].z)<.6)clash++;ok(!at.some(([a])=>a.role==='woman'),c.id+': no women in the rows');ok(at.every(([a,l])=>whereIs(l,c.jamaat+15).g.dress==='white'),c.id+': all in white');ok(at.some(([a])=>a.role==='imam')&&at.some(([a])=>a.role==='muezzin'),c.id+': imam and muezzin are there');return at.length})
  {let holes=0;for(const c of v.calls){const at=new Set([...v.plan].filter(([a,l])=>l.some(g=>g.pray===c.id)).map(([a])=>c.seats.get(a)?.p)),xs=[...c.seats.values()].filter(s=>s.row===0),got=xs.filter(s=>at.has(s.p)).length;if(got<xs.length)holes+=xs.length-got}ok(!holes,'no gaps in the first row',holes)}
  ok(!clash,'nobody in another\'s place',clash);console.log('   praying',n.join(' '),'friday',v.friday,'anglers',v.anglers)
  const fish=[...v.plan].filter(([,l])=>l.some(g=>g.tool&&g.k==='stay')).length;ok(fish<=v.anglers&&fish>=v.anglers-2&&fish<=5,'never more than five fish',fish);ok([...v.plan].every(([a,l])=>!l.some(g=>g.bathing&&!g.hid)&&(a.role!=='woman'||!l.some(g=>g.wet))),'women bathe out of sight')
  {const who=[...v.plan].flatMap(([a,l])=>l.filter(g=>g.recite).map(g=>[a,g])),ear=[...v.plan].flatMap(([a,l])=>l.filter(g=>g.listens==='quran').map(g=>[a,g])),quiet=v.calls.every(c=>who.every(([,g])=>g.t1<=c.azan||g.t0>=c.jamaat+20));
   ok(who.length>=2&&who.every(([a,g])=>a.role==='imam'&&g.t1-g.t0>60),'the imam reads the Quran',who.map(([,g])=>Math.round(g.t0)+'-'+Math.round(g.t1)).join(' '));ok(quiet,'never during a call or a prayer');ok(ear.every(([a])=>a.role!=='woman')&&who.every(([,g])=>ear.filter(([,e])=>e.t0<g.t1&&e.t1>g.t0).length>1),'and some listen',who.map(([,g])=>ear.filter(([,e])=>e.t0<g.t1&&e.t1>g.t0).length).join(' '))}
  {const PR=/qiyam|takbir|ruku|sujud|tasleem|dua-sit/,out=[...v.plan].flatMap(([a,l])=>l.filter(g=>g.k!=='move'&&(g.pray||PR.test(g.clip))).map(g=>whereIs(l,(g.t0+g.t1)/2))).filter(w=>{const dx=w.x-m.x,dz=w.z-m.z,x=dx*Math.cos(m.a)-dz*Math.sin(m.a),z=dx*Math.sin(m.a)+dz*Math.cos(m.a);return z>(m.big?5.6:1.5)||z<-7.8||Math.abs(x)>9});ok(!out.length,'nobody prays outside the mosque',out.length)}
  if(v.friday)ok(n[0]>n[1],'more on Friday')
 }
}
process.exit(bad?1:0)

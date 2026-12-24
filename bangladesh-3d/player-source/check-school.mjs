// Whole school days without the game: everybody has a home and a seat, sets out,
// arrives, is told off when late, plays, learns and gets home. Run: node check-school.mjs
import fs from 'node:fs'
import {plant,enrol,school,rooms,seats,sites,locate,find,T,at,DAY,clock,SCHOOL} from './player/school/plan.js'
import {roster} from './player/school/roster.js'
const planted=(()=>{const trees=[],plan=JSON.parse(fs.readFileSync('parcels.json')),p=JSON.parse(fs.readFileSync('planting.json'));for(const t of p){const m=plan.moved[t.id];trees.push(m?{...t,x:m[0],z:m[1]}:t)}return trees.concat(plan.trees)})();plant(planted)
const marks=JSON.parse(fs.readFileSync('../village/kit.json')),roll=enrol(roster(150),marks)
let bad=0;const ok=(v,...m)=>{console.log(v?'ok  ':'FAIL',...m);if(!v)bad++}
const count=(l,f)=>l.reduce((o,a)=>(o[f(a)]=(o[f(a)]||0)+1,o),{}),pct=(l,p)=>[...l].sort((a,b)=>a-b)[Math.floor(p*(l.length-1))]
const {people,staff,ricks}=roll
ok(new Set(people.map(a=>a.home.id)).size===150,'150 homes, one each, of',sites.length)
ok(new Set(people.map(a=>a.seat)).size===150&&people.every(a=>a.seat),'150 seats, one each, of',seats.length,'in',rooms.length,'rooms')
ok(new Set([...people,...staff].map(a=>a.home.id)).size===163,'teachers live elsewhere')
console.log('    ways',count(people,a=>a.mode),'distance m',[0,.25,.5,.75,1].map(p=>Math.round(pct(people.map(a=>a.home.far),p))))
const trees=planted
const grid=new Map();for(const t of trees){const k=Math.floor(t.x/4)*1e4+Math.floor(t.z/4);(grid.get(k)||grid.set(k,[]).get(k)).push(t)}
const tree=(x,z)=>{let d=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of grid.get((Math.floor(x/4)+i)*1e4+Math.floor(z/4)+j)||[])d=Math.min(d,Math.hypot(t.x-x,t.z-z));return d}
for(const day of process.argv[2]?[+process.argv[2]]:[0,1,2,3,7]){
 const s=school(roll,day),everyone=[...people,...staff,...ricks]
 let gap=0,jump=0,who='',fast=0
 for(const a of everyone){const L=s.plan.get(a);if(Math.abs(L[0].t0)>1e-6)gap=9;for(let i=1;i<L.length;i++){const g=Math.abs(L[i].t0-L[i-1].t1);if(g>1e-6||L[i].t1<L[i].t0){gap=Math.max(gap,g||1);who=a.id+' '+L[i].k+i}}if(L.at(-1).t1<DAY-1e-6||L.at(-1).k!=='stay'){gap=9;who=a.id+' end '+L.at(-1).t1}}
 ok(!gap,'day',day,'every day is complete, without gaps',who)
 // Nobody ever jumps: fifths of a second through the whole day.
 const place=(a,t,o)=>{const L=s.plan.get(a);const g=L[find(L,t)];let c=null;if(a.rick){const R=s.plan.get(a.rick),q=locate(R[find(R,t)],t,{});c=[q.x-1.2*Math.sin(q.yaw),q.z-1.2*Math.cos(q.yaw),q.y,q.yaw]}locate(g,t,o,c);o.g=g;return o}
 for(const a of everyone){let p=place(a,0,{});for(let t=.2;t<DAY;t+=.2){const q=place(a,t,{}),d=Math.hypot(q.x-p.x,q.z-p.z);const lim=q.g.bed||p.g.bed||q.g.k==='game'||p.g.k==='game'?9:q.g.k==='aboard'?1.5:1.15;if(d>lim&&d>jump){jump=d;who=a.id+' '+a.mode+' '+p.g.k+'>'+q.g.k+' '+p.g.clip+' at '+t.toFixed(1)}p=q}}
 ok(!jump,'nobody jumps',jump.toFixed(2),jump?who:'')
 const seated=a=>s.plan.get(a).find(g=>g.k==='shift'&&g.seat&&g.t0>T.out),dep=people.map(a=>s.plan.get(a).find(g=>g.k!=='stay').t0),arr=people.map(a=>seated(a).t1)
 const late=people.filter((a,i)=>arr[i]>T.bell),h=t=>{const c=clock(t);return Math.floor(c)+':'+String(Math.floor(c%1*60)).padStart(2,'0')}
 ok(late.length===s.late.length&&late.every(a=>s.late.includes(a)&&s.plan.get(a).some(g=>g.scold)),late.length,'late, all of them told off;',150-late.length,'seated before nine')
 console.log('    set out',[0,.1,.5,.9,1].map(p=>h(pct(dep,p))).join(' '),'| seated',[0,.1,.5,.9,1].map(p=>h(pct(arr,p))).join(' '))
 ok(s.late.every(k=>staff.some(a=>s.plan.get(a).some(g=>g.scold===k))),'each by the teacher of the class')
 ok(people.every(a=>{const q=place(a,T.bell+45,{});return q.g.seat}),'all 150 in class at 45 s after the bell')
 ok(people.filter(a=>place(a,T.back+14,{}).g.seat).length>=146,'back after tiffin',people.filter(a=>place(a,T.back,{}).g.seat).length,'at the bell,',people.filter(a=>place(a,T.back+14,{}).g.seat).length,'soon after')
 const t0=people.map(a=>s.plan.get(a).findLast(g=>g.k==='shift'&&g.seat).t1);ok(Math.max(...t0)<T.night,'home by',h(Math.max(...t0)),'half of them by',h(pct(t0,.5)))
 console.log('    tiffin:',s.match?(s.match.girls?'girls':'boys')+' football 12, watching '+[...s.play.values()].filter(v=>v.watch>=0).length:'no match',', chase',s.chase.length,', circles',s.groups.length,', time to play',Math.round(Math.min(...people.map(a=>{const g=s.plan.get(a).find(g=>g.game==='ball'||g.k==='stay'&&g.t0>T.tiffin+2&&!g.seat);return g.t1-g.t0}))),'s at least')
 // How near do they come to each other, and to the trees?
 const where={};let close=0,pairs=0,trunk=[];const P=everyone.map(a=>({a,o:{}}))
 for(let t=0;t<DAY;t+=.5){for(const p of P)place(p.a,t,p.o);const cell=new Map();for(const p of P){if(p.o.g.k==='aboard'||p.o.g.climb||p.o.g.k==='stay'&&t<T.out||p.o.g.game)continue;if(p.o.g.k==='move'&&tree(p.o.x,p.o.z)<(p.a.rider?.68:.42))trunk.push(p.a.id+(p.a.mode||'')+' '+p.o.x.toFixed(1)+','+p.o.z.toFixed(1))
   const k=Math.floor(p.o.x)*1e4+Math.floor(p.o.z),lv=p.o.y>4?1:0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of cell.get(k+i*1e4+j)||[]){if((q.o.y>4?1:0)!==lv)continue;const d=Math.hypot(q.o.x-p.o.x,q.o.z-p.o.z);pairs++;if(d<.28){close++;const n=[p,q].map(v=>(v.a.teacher?'T':v.a.rider?'R':v.a.mode)+':'+v.o.g.k+':'+v.o.g.clip).sort().join(' / ')+(p.o.z<-280?' room':p.o.z<-224?' yard':' road');where[n]=(where[n]||0)+1}}(cell.get(k)||cell.set(k,[]).get(k)).push(p)}}
 console.log('    half seconds two of them are nearer than 28 cm:',close,'of',pairs,'meetings within 1–2 m',day?'':Object.entries(where).sort((a,b)=>b[1]-a[1]).slice(0,14))
 if(!day)console.log(people.filter((a,i)=>arr[i]>T.bell&&!s.late.includes(a)).map(a=>[a.mode,Math.round(a.home.far),a.room.up,Math.round(seated(a).t1-s.plan.get(a).find(g=>g.k!=='stay').t0),s.plan.get(a).find(g=>g.k!=='stay').t0|0].join(' ')))
 const trunks=count(trunk,t=>t);ok(Object.keys(trunks).length===0,'trees in the way',Object.keys(trunks).length,Object.entries(trunks).slice(0,6))
}
// The games: hours of them in fixed steps.
{const {football,chase}=await import('./player/school/play.js');let goals=0,far=0,shots=0,deep=0,still=0,top=0,n=0
 for(let g=1;g<=30;g++){const f=football(g);let t=0;for(;t<100;t+=1/30){f.step(1/30);n++;shots+=f.events.includes('shot');const b=f.ball;if(![b.x,b.y,b.z].every(Number.isFinite)||b.y<.1)deep++;if(b.y>6)deep++;far=Math.max(far,Math.abs(b.x));top=Math.max(top,...f.men.map(m=>m.speed));if(Math.hypot(b.vx,b.vz)<.05&&!f.goal)still++}
  goals+=f.score[0]+f.score[1];f.over=true;for(let i=0;i<480;i++)f.step(1/30);if(f.men.some(m=>Math.hypot(m.x-m.home[0],m.z-m.home[1])>.4))deep+=100}
 ok(!deep&&far<35&&top<4.6,'30 matches: ball stays on the ground and in the school grounds, fastest',top.toFixed(1),'m/s, all back in their places after');ok(goals/30>.5&&goals/30<12&&shots/30>3,'goals a match',(goals/30).toFixed(1),'shots',(shots/30).toFixed(1),'ball at rest',(100*still/n).toFixed(0)+'%')
 let caught=0,out=0;for(let g=1;g<=20;g++){const c=chase(10,g);for(let t=0;t<100;t+=1/30){c.step(1/30);caught+=c.events.length;for(const k of c.kids)if(k.x>33.5||k.x<15.5||k.z<20||k.z>38)out++}}
 ok(!out&&caught/20>3,'catch: tagged',(caught/20).toFixed(1),'times a game, nobody in the fence or on the pitch',out)}
if(bad){console.log(bad+' FAILED');process.exit(1)}

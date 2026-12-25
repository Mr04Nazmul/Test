// The games of the children without the game: does everybody get to play, is
// anybody ever flung about, do the things stay where they belong, and are they
// all in bed at night? Run: node check-games.mjs
import fs from 'node:fs'
import {plant,enrol,school,T,DAY,playgrounds,televisions,find,sites} from './player/school/plan.js'
import {roster} from './player/school/roster.js'
import {pose,things,round_,KINDS} from './player/school/games.js'
const trees=(()=>{const list=[],plan=JSON.parse(fs.readFileSync('parcels.json'));for(const t of JSON.parse(fs.readFileSync('planting.json'))){const m=plan.moved[t.id];list.push(m?{...t,x:m[0],z:m[1]}:t)}return list.concat(plan.trees)})();plant(trees)
const roll=enrol(roster(150),JSON.parse(fs.readFileSync('../village/kit.json')));let bad=0;const ok=(v,...m)=>{console.log(v?'ok  ':'FAIL',...m);if(!v)bad++}
ok(roll.people.every(a=>roll.near.get(a).length),'a playground within reach of every home',playgrounds.length,'places')
const seen=new Set()
for(const day of [0,1,2,3,4,5,6,7,8,9,10,11,12]){
 const t0=performance.now(),s=school(roll,day),ms=performance.now()-t0,out=s.sets.filter(q=>q.out),inn=s.sets.filter(q=>!q.out),count=l=>l.reduce((o,q)=>(o[q.kind]=(o[q.kind]||0)+q.n,o),{})
 for(const q of s.sets)seen.add(q.kind+(q.out?'':' at school'))
 console.log('day',day,ms.toFixed(0)+' ms','| school',JSON.stringify(count(inn)),'| home',JSON.stringify(count(out)))
 ok(s.sets.every(q=>q.to-q.from>20&&q.n>=KINDS[q.kind].min&&q.n<=KINDS[q.kind].max),'every game lasts',Math.min(...s.sets.map(q=>q.to-q.from)).toFixed(0),'to',Math.max(...s.sets.map(q=>q.to-q.from)).toFixed(0),'s',s.sets.filter(q=>!(q.to-q.from>20)).map(q=>q.kind+q.from.toFixed()+'-'+q.to.toFixed()))
 const kids=new Set(out.flatMap(q=>q.kids));ok(kids.size>75,kids.size,'of 150 play outside after school')
 ok(out.every(q=>q.kids.every(a=>s.plan.get(a).filter(l=>l.set).every(l=>l.home||!l.set.out))),'in their own clothes')
 let near=9,which='';for(const q of out)for(let t=q.from;t<q.to&&t<q.from+40;t+=.25)for(let i=0;i<q.n;i++){if(q.edge)break;pose(q,i,t,()=>2,{},1);const o=pose(q,i,t,()=>2,{}),d=Math.min(...trees.filter(k=>Math.abs(k.x-q.at[0])<9&&Math.abs(k.z-q.at[1])<9).map(k=>Math.hypot(k.x-o.x,k.z-o.z)));if(d<near){near=d;which=q.kind+' '+q.at}}
 ok(near>.45,'clear of the trees by',near.toFixed(2),'m',which)
 ok(out.filter(q=>q.kind==='tv').every(q=>televisions.includes(q.p)&&q.spots.every(s=>Math.hypot(s[0]-q.tv[0],s[1]-q.tv[1])<4.2)),'television only at a house that has one,',out.filter(q=>q.kind==='tv').length,'of',televisions.length,'on tonight')
 let crown=99,at='';for(const q of s.sets)if(q.kind==='kite')for(let t=q.from;t<q.to;t+=.5)things(q,t,()=>2,(k,x,y,z,o)=>{if(k!=='kite'&&k!=='line'&&k!=='ribbon')return;for(const w of trees)if(Math.abs(w.x-x)<14&&Math.abs(w.z-z)<14){const d=Math.hypot(w.x-x,w.z-z)-(w.radius||4.5);if(d<crown){crown=d;at=(q.out?'':'school ')+q.at}}},()=>null)
 ok(crown>1&&(s.sets.some(q=>q.kind==='kite')),'kite, line and tail clear of every crown by',crown.toFixed(1),'m',at)
 ok(inn.every(q=>q.kids.every(a=>!s.plan.get(a).find(l=>l.set===q).home)),'in uniform at school')
 ok([...s.plan].filter(([a])=>a.seat).every(([,L])=>L.at(-1).bed&&L.at(-1).t0<DAY-5),'all in bed by',Math.max(...[...s.plan].filter(([a])=>a.seat).map(([,L])=>L.at(-1).t0)).toFixed(0),'of',DAY)
 // Nobody moves faster than a child can, or stands in another.
 let fast=0,who='',close=0,pairs=0,far=0;const o={},ground=set=>(x,z)=>{if(!set.edge)return 2;const [a,b]=set.at,[u,v]=set.edge,L=Math.hypot(u-a,v-b),d=((x-a)*(u-a)+(z-b)*(v-b))/L;return Math.max(-3,Math.min(2,(L-d)*.45))}
 for(const set of s.sets){const g=ground(set),was=[];for(let t=set.from-.5;t<Math.min(set.to+.5,set.from+150);t+=.05){const now=[]
   for(let i=0;i<set.n;i++){pose(set,i,t,g,o);const y=o.y??g(o.x,o.z)+o.h;if(![o.x,o.z,y,o.yaw].every(Number.isFinite)||!o.clip){bad++;who='NaN '+set.kind}const w=was[i];if(w){const v=Math.hypot(o.x-w[0],o.z-w[1],(y-w[2])*.5)/.05;if(v>fast&&round_(set,t).on===round_(set,t-.05).on){fast=v;who=set.kind+' '+o.clip+' '+(t-set.from).toFixed(1)+' of '+round_(set,t).L.toFixed(1)}}now.push([o.x,o.z,y]);was[i]=now[i]}
   for(let i=0;i<set.n;i++)for(let j=0;j<i;j++){pairs++;if(Math.hypot(now[i][0]-now[j][0],now[i][1]-now[j][1],(now[i][2]-now[j][2])*.8)<.3)close++}}
  for(let t=set.from-1;t<set.to;t+=1.7)things(set,t,g,(k,x,y,z)=>{if(![x,y,z].every(Number.isFinite))far=1e9;const d=Math.hypot(x-set.at[0],z-set.at[1]);if(k!=='kite'&&k!=='line'&&k!=='ribbon')far=Math.max(far,d)},(i,side)=>{const p=set.spots[i];return {x:p[0]+.2*Math.sin(p[2]),y:3,z:p[1]+.2*Math.cos(p[2])}})}
 ok(fast<7.2,'fastest',fast.toFixed(1),'m/s',who);ok(close/pairs<.004,'one in another',(100*close/pairs).toFixed(2)+'% of the time');ok(far<17,'things stay with the game, at most',far.toFixed(1),'m away')
}
console.log([...seen].sort().join(', '));ok(Object.keys(KINDS).every(k=>seen.has(k)),'each of the',Object.keys(KINDS).length,'games is played within these days')
if(bad){console.log(bad+' FAILED');process.exit(1)}

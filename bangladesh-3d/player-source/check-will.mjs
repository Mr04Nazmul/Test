// The will of the villagers (player/village/will.js): what each decides by
// himself, and that he comes back to his day afterwards.
//   node check-will.mjs http://localhost:3222/
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {nature,liking,grow,decide} from './player/village/will.js'
// ---- the head alone
const a=nature('main-3','man');assert.deepEqual(a,nature('main-3','man'),'the same man is always the same');assert.notDeepEqual(a,nature('main-4','man'))
assert.equal(liking('x','y',false),liking('y','x',false),'liking is mutual');assert(liking('x','y',true)>liking('x','y',false),'kin is dearer')
const w={nature:a,company:0,thirst:0,tired:0,bored:0,play:0};for(let i=0;i<4000;i++)grow(w,.1,true);assert(w.company>.5&&w.thirst>.5&&w.tired>.5&&w.company<=1,'needs grow and stay within bounds')
assert.equal(decide([{worth:.2}]),null,'a small wish is not worth leaving his work');assert.equal(decide([{worth:.7,n:1},{worth:.9,n:2}]).n,2)
console.log('PASS  who he is, whom he likes, what he lacks')
const url=process.argv[2]||'http://localhost:3222/',b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),page=await b.newPage({viewport:{width:640,height:360}}),errors=[];page.on('pageerror',e=>errors.push(e.stack))
await page.goto(url+'?play&capture&noopening&logic&transport=roadster&motion&drive');await page.waitForFunction(()=>window.test?.game?.school?.ready,null,{timeout:120000})
const r=await page.evaluate(async()=>{
 const {game:G,draw}=test,{s,ph}=G;let T=1290,k=0;const start=(x,z,t)=>{T=t;s.school.set(T);s.p.set(x,2.3,z);ph.place()},v=ph.village
 const step=async(n,f)=>{for(let i=0;i<n;i++){s.school.set(T+=1/30);G.update(1/30,true);if(++k%90===0)draw(k*33);if(k%30===0)await new Promise(r=>setTimeout(r,1));if(f?.(i))return true}return false}
 const out={};start(-110,165,905);await step(300);const W=v.will;let deep=0,far=0,worst=0
 const watch=()=>{for(const p of v.active)if(p.fray?.mind?.will&&p.dist<40){if(!ph.ways.free(p.px,p.pz,p.ground))deep++;worst=Math.max(worst,Math.hypot(p.px-p.o.x,p.pz-p.o.z))}}
 await step(1800,watch);out.done={...W.done};out.deep=deep;out.worst=worst
 // Two who stand together: face to face, an arm's length apart.
 const face=[];await step(1800,()=>{for(const c of W.pairs){const l=c.ring.filter(e=>e.there&&!e.m.over&&e.m.t>6);if(l.length===2&&c.till&&!c.seen&&c.t0>0){c.seen=(c.wait=(c.wait||0)+1)>45;if(c.seen){const [p,q]=l.map(e=>e.o),d=Math.hypot(p.px-q.px,p.pz-q.pz),a=Math.atan2(q.px-p.px,q.pz-p.pz)-p.yaw;face.push([d,Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))])}}}return face.length>2});out.face=face
 // Each wish by itself, for somebody who is free just now.
 const one=async(kind,ready)=>{for(let n=0;n<12;n++){const l=v.people.filter(p=>p.dist<45&&W.free(p));for(const p of l)if(ready(p)){W.think(p);if(p.fray?.mind?.will===kind||p.fray?.tend)return p}await step(60)}return null}
 const back=async p=>{const o=await step(2600,()=>!p.fray);return o&&(p.hid||Math.hypot(p.px-p.o.x,p.pz-p.o.z)<12)}
 const empty=w=>{w.company=w.thirst=w.tired=w.bored=w.play=0;w.log.length=0}
 let p=await one('rest',p=>{const w=W.will(p);if(w.nature.sort!=='man'||p.leg.k!=='move')return false;empty(w);w.tired=1;return true});out.rest=p&&[await step(900,()=>p.clip==='attend'),await back(p)]
 // Children seldom are about between school and home: two others are young for once.
 for(let n=0;n<14&&!out.play;n++){await step(60);const l=v.people.filter(p=>p.dist<45&&W.free(p));for(const a of l){const q=l.find(q=>q!==a&&Math.hypot(q.px-a.px,q.pz-a.pz)<7.5);if(!q)continue;const was=[a,q].map(o=>W.will(o).nature.sort);for(const o of [a,q]){empty(W.will(o));W.will(o).play=1;W.will(o).nature.sort='child'}W.think(a);if(a.fray?.mind?.will==='play'){let run=false,near=9;await step(700,()=>{run||=a.clip==='run'||q.clip==='run';near=Math.min(near,Math.hypot(a.px-q.px,a.pz-q.pz));return !a.fray});out.play=[run,near,await back(a)]}[a,q].forEach((o,i)=>W.will(o).nature.sort=was[i]);if(out.play)break}}
 // He who plays stands about alone: one who likes company comes up to him.
 for(let n=0;n<20&&!out.visit;n++){await step(45);const l=v.people.filter(p=>p.dist<60&&W.free(p)&&W.will(p).nature.sort==='man'&&W.will(p).nature.social>.6);if(!l[0])continue;const p=l[0];s.p.set(p.px+3,p.ground+.05,p.pz);ph.place();await step(200);if(!W.free(p))continue;const e=W.will(p);empty(e);e.nature.social=1;if(Math.hypot(p.px-s.p.x,p.pz-s.p.z)>8)continue;W.think(p);if(p.fray?.mind?.will==='visit'){let d=9;await step(500,()=>{d=Math.min(d,Math.hypot(p.px-s.p.x,p.pz-s.p.z));return !p.fray});out.visit=[d,await back(p)]}}
 out.ms=v.cost.ms;out.errors=v.errors;return out
})
console.log(JSON.stringify(r));assert.deepEqual(errors,[]);assert.equal(r.errors.length,0)
assert(r.done.greet>=4,'neighbours stop for each other');assert(r.done.look+r.done.rest+r.done.join+r.done.help+r.done.tea>0,'not only that');assert(r.deep<6,'nobody stands in a wall: '+r.deep);assert(r.worst<26,'nobody strays far from his day: '+r.worst)
assert(r.face.length&&r.face.every(([d,a])=>d>.6&&d<2&&a<.9),'face to face')
assert(r.rest?.[0]&&r.rest[1],'he sits down when he is tired and goes on afterwards')
assert(r.play?.[0]&&r.play[1]<1.2&&r.play[2],'they run after each other and go back')
assert(!r.visit||r.visit[0]<2.4&&r.visit[1],'he comes up to him and goes again')
console.log('PASS  in the village: greeting, rest, play, and back to work'+(r.visit?'; a visit':''))
await b.close()

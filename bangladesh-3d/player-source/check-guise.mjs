// The many have figures of their own, seen from afar, and the twenty who are new
// have ground under their feet and walk about. node check-guise.mjs http://localhost:8111/
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:320,height:200}}),bad=[]
p.setDefaultTimeout(200000);p.on('pageerror',e=>bad.push(e.message))
await p.goto((process.argv[2]||'http://localhost:8111/')+'?play&capture&noopening&logic&transport=roadster&motion&drive');await p.waitForFunction(()=>window.test?.game?.school?.ready&&test.game.village)
const r=await p.evaluate(async()=>{const G=test.game,S=G.school,s=G.s,all=G.people.residents,wait=n=>new Promise(r=>setTimeout(r,n)),step=n=>{for(let i=0;i<n;i++)G.update(1/30,true)};test.draw=()=>{};S.set(1000)
 const go=(x,z,tx,tz)=>{s.p.set(x,2.4,z);G.ph.place();s.yaw=Math.atan2(tx-x,-(tz-z))},out={folk:[],far:0}
 for(const a of all.filter(a=>/^(19|2\d|3\d)-/.test(a.id))){const o={id:a.id};{const w=G.ph.folk.of(a);o.was=[!!a.inside,a.lacks||a.day?.at,+w.tired.toFixed(2)];
  // Who is worn out or hungry by now has gone home: this is about how they look.
  Object.assign(w,{tired:0,hunger:0,thirst:0});a.lacks=null;if(a.inside){a.inside=false;a.goal=a.path=null;a.day.at='work'}}go(a.x+4,a.z+7,a.x,a.z);for(let i=0;i<60&&!a.model;i++){step(2);await wait(60)}
  o.there=!!a.model;if(a.model){const q=a.model.position.clone();let most=0,low=9;for(let i=0;i<60&&(i<12||most<1.5);i++){step(30);const c=a.model?.position;if(!c)break;most=Math.max(most,Math.hypot(c.x-q.x,c.z-q.z));low=Math.min(low,c.y-Math.max(0,q.y))}o.walked=most;o.y=q.y;o.low=low}out.folk.push(o)}
 // From fifty metres somebody with a name is seen, and as himself.
 const a=all.find(a=>a.id.startsWith('20-'));a.inside=false;go(a.x-50,a.z,a.x,a.z);for(let i=0;i<30&&!out.far;i++){step(3);await wait(150);out.far=S.guise.stand}
 // Who is seen in the bazaar wears many figures, and few share one.
 go(-85,96,-56,104);for(let i=0;i<24;i++){step(10);await wait(120)}const l=[...G.village.people,...S.people,...S.guests].filter(p=>p.guise);out.kinds=new Set(l.map(p=>p.guise)).size;out.errors=[...S.guise.errors,...G.village.errors];out.ready=[...S.guise.looks.values()].filter(l=>l.ready).length;return out})
await b.close();console.log(JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(2):v))
for(const f of r.folk)assert(f.there&&f.walked>1.5&&f.low>-1,JSON.stringify(f))
assert.equal(r.folk.length,20);assert(r.far>0&&r.kinds>=12&&r.ready>=4);assert.deepEqual(r.errors,[]);assert.deepEqual(bad,[]);console.log('guise ok')

// One mind for everybody: does it really decide, in every kind of person there is?
// The same man is taken twice, hungry and full, poor and rich, worn out and fresh,
// and what counts is what his body then does, not what is written down about him.
//   node check-universal.mjs <url> [pure|village|school|bazaar|thana|politics|fares|save]
import {person,live,weigh,means,vigour,confidence,pack,unpack,identify,JOBS,mood,feel,remember,plan} from './player/npc/brain/person.js'
import {house,enter,kinship} from './player/npc/brain/house.js'
import {folk} from './player/npc/brain/index.js'
const url=process.argv[2]||'http://localhost:3240/',only=process.argv[3];let bad=0
const ok=(name,v,info='')=>{if(!v)bad++;console.log((v?'PASS  ':'FAIL  ')+name+(info!==''?'  '+(typeof info==='string'?info:JSON.stringify(info)):''))}
const want=k=>!only||only===k

if(want('pure')){
 const a=person('v1',{job:'farmer'}),b=person('v2',{job:'farmer'});ok('two men are two men',a.who.name+a.who.age+a.money!==b.who.name+b.who.age+b.money&&JSON.stringify(a.nature)!==JSON.stringify(b.nature),[a.who.name,a.who.age,a.money,b.who.name,b.who.age,b.money])
 ok('and the same one tomorrow',JSON.stringify(identify('v1',{job:'farmer'}))===JSON.stringify(a.who))
 for(const j of Object.keys(JOBS)){const w=person('x-'+j,{job:j});if(!(w.who.age>5&&w.who.name&&w.money>=0))ok('trade '+j,false)}ok('every trade has its people',true,Object.keys(JOBS).length)
 const h=house('t'),f=person('f',{job:'farmer',age:44,house:'t'}),m=person('m',{woman:true,job:'housewife',age:38,house:'t'}),k=person('k',{sort:'child',job:'pupil',age:11,house:'t'});for(const w of [f,m,k])enter(h,w)
 ok('a family is one',kinship(h,f,k)==='son'||kinship(h,f,k)==='daughter'||/father/.test(kinship(h,k,f)),[kinship(h,k,f),kinship(h,f,m),kinship(h,f,k)])
 const w=person('q',{job:'labourer',traits:{thrift:.5}});Object.assign(w,{hunger:.9,money:200});const rich=means(w,{price:15,shop:5,home:30,food:3}).path.join('>');w.money=0;const poor=means(w,{price:15,shop:5,home:30,food:3}).path.join('>');const asks=means(w,{price:15,shop:5,giver:3})?.path.join('>'),none=means(w,{price:15,shop:5})
 ok('money changes the plan',rich!==poor&&/buy/.test(rich)&&/home/.test(poor)&&/ask/.test(asks)&&!none,[rich,poor,asks,none]);ok('no money, no tea',weigh(w,'tea',.9,{cost:10})===-1)
 const t=person('q',{job:'labourer'}),v0=vigour(t),c0=confidence(t);t.tired=1;const v1=vigour(t);t.tired=0;feel(t,'hit');const c1=confidence(t);ok('tired he is slow, beaten he is less sure',v1<v0&&c1<c0,[v0,v1,c0,c1].map(x=>+x.toFixed(2)))
 const g=person('q2',{job:'labourer'}),p0=weigh(g,'play',.7);g.sad=.8;ok('sad he does not want to play',weigh(g,'play',.7)<p0-.1)
 let u=0,dy=900;const list=Array.from({length:300},(_,i)=>({a:{i,role:'man',id:'t'+i,look:'05',home:{id:'h'+(i/4|0)}},px:i%20,pz:i/20|0,leg:{k:'stay',clip:'idle'}})),F=folk({time:()=>dy,hour:()=>dy/2727*24,sources:()=>[list]});for(let i=0;i<1200;i++){dy+=1/30;F.tick(1/30)}
 ok('a registry of 300',F.people.size===300&&!F.errors.length,{n:F.people.size,ms:+F.cost.ms.toFixed(3),e:F.errors});const s=JSON.parse(JSON.stringify(F.save())),w1=F.of(list[7]);const G=folk({time:()=>dy,hour:()=>10,saved:s,sources:()=>[list.map(p=>({...p,soul:null}))]}),w2=G.of({...list[7],soul:null})
 {const [x,y]=[list[40],list[41]].map(p=>F.of(p)),o=F.of(list[80]),b=[y.sad,o.sad];F.event('hit',list[40],{who:'player'});ok('what is done to one his family feels, a stranger does not',y.sad>b[0]+.03&&o.sad===b[1]&&F.recall(y,'kin','player')&&F.bond(y,'player').like<0,[+(y.sad-b[0]).toFixed(2),o.sad-b[1]])}
 {let T2=900,l=Array.from({length:60},(_,i)=>({a:{i,role:'man',id:'z'+i,look:'05',home:{id:'y'+(i/4|0)}},px:5,pz:5,leg:{k:'stay',clip:'idle'}})),src=[l];const Z=folk({time:()=>T2%2727,hour:()=>(T2%2727)/2727*24,sources:()=>src});const go=n=>{for(let i=0;i<n;i++){T2+=.5;Z.tick(.5)}};go(20);const m=[...Z.people.values()].map(w=>w.money);src=[];go(5400);const ws=[...Z.people.values()];ok('out of sight they live on: they eat, work and sleep',ws.filter(w=>w.hunger<.8).length>50&&ws.some((w,i)=>w.money!==m[i])&&ws.every(w=>Number.isFinite(w.hunger+w.money+w.joy)&&w.money>=0)&&!Z.errors.length,{fed:ws.filter(w=>w.hunger<.8).length,of:ws.length,errors:Z.errors})}
 ok('kept and taken up again',Math.abs(w1.hunger-w2.hunger)<.02&&w1.money===w2.money&&G.kept===true,[w1.money,w2.money,(JSON.stringify(s).length/1024|0)+' KB'])
 for(const x of [null,undefined,{},{v:99,p:{}},'x',{v:1,p:{t1:null,t2:'z',t3:{}},h:{h1:null}}]){let good=true;try{const Q=folk({time:()=>1,hour:()=>9,saved:x,sources:()=>[list.slice(0,5).map(p=>({...p,soul:null}))]});Q.tick(1);Q.tick(1);const o=Q.of({...list[1],soul:null});good=!Q.errors.length&&Number.isFinite(o.hunger)&&Number.isFinite(o.money)}catch(e){good=String(e)}if(good!==true)ok('a broken save '+JSON.stringify(x),false,String(good))}ok('no save, an old one, a broken one: all begin anew',true)
}

// ---- in the game -------------------------------------------------------------------------
const rest=['village','school','bazaar','thana','politics','fares','save'].filter(want)
if(rest.length){
 const {chromium}=(await import('playwright')).default||await import('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 const open=async(extra='',save=null)=>{
  const page=await browser.newPage({viewport:{width:480,height:270}}),errs=[];page.on('pageerror',e=>errs.push(String(e.stack).slice(0,300)))
  if(save)await page.addInitScript(o=>{if(!localStorage.getItem('put')){for(const [k,v] of Object.entries(o))localStorage.setItem(k,v);localStorage.setItem('put','1')}},save)
  await page.goto(url+'?play&capture&noopening&logic&transport=roadster&motion&drive'+extra);await page.waitForFunction(()=>window.test?.game?.school?.ready,null,{timeout:150000})
  await page.evaluate(()=>{
   const G=test.game,{s,ph}=G,F=ph.folk;Object.assign(window,{G,s,ph,F})
   let T=s.school.now?.()??900
   window.at=(x,z,t,y=2.3)=>{if(t!==undefined){T=t;s.school.set(t)}s.p.set(x,y,z);ph.place()}
   window.run=async(n,f)=>{for(let i=0;i<n;i++){s.health=100;s.school.set(T+=1/30);G.update(1/30,true);if(i%40===0)await new Promise(r=>setTimeout(r,1));const v=f?.(i);if(v)return v}return null}
   // Somebody in an even temper, with everything he needs; then what is changed in him.
   window.make=(w,o={})=>{Object.assign(w,{hunger:.1,thirst:.1,tired:.1,company:.1,bored:.1,play:0,joy:.5,sad:0,anger:0,fear:0,stress:.06,money:100,meal:null,log:[],next:0,habits:{},...o});return w}
   window.calm=(l,o)=>{for(const p of l){const w=F.of(p);if(w)make(w,o)}}
  });return {page,errs,ev:(f,a)=>page.evaluate(f,a),end:async k=>{const e=await page.evaluate(()=>[...F.errors,...(ph.village.errors||[])]);ok(k+': no errors',!e.length&&!errs.length,[...e,...errs].slice(0,2).join('|'));await page.close()}}
 }
 if(rest.includes('village')){
  const g=await open()
  const r=await g.ev(async()=>{
   at(-110,165,905);await run(300);const W=ph.village.will,out={},men=()=>ph.village.people.filter(p=>p.dist<60&&!p.a.room&&W.free(p)&&p.a.role!=='talib'),trial=async(name,o,n,f,pool=men)=>{const l=pool();calm(ph.village.people);for(const p of l){const w=F.of(p);if(!w)throw new Error('nobody in '+JSON.stringify([p.a,p.nature]));make(w,o)}const d0={...F.done};await run(n);const d={};for(const k in F.done)if(F.done[k]!==(d0[k]||0))d[k]=F.done[k]-(d0[k]||0);out[name]={n:l.length,...d,...(f?f(l):{})}}
   await trial('full',{},700);await trial('hungry',{hunger:.95,money:100},900,l=>({money:Math.min(...l.map(p=>F.of(p).money)),fed:l.filter(p=>F.of(p).hunger<.5).length}))
   await trial('broke',{hunger:.95,money:0},500)
   await trial('tired',{tired:.98},500);await trial('merry',{company:.95,joy:.8},500);await trial('afraid',{company:.95,fear:.95},500);await trial('sad child',{sad:.9,play:1},10)
   const a=men()[0],w=F.of(a);make(w,{tired:1,hunger:1});const slow=F.vigour(w);make(w);out.step=[slow,F.vigour(w)];return out
  });console.log(JSON.stringify(r))
  ok('village: full they do not eat, hungry they do',!r.full.eat&&r.hungry.eat>0&&r.hungry.fed>0,[r.full.eat||0,r.hungry.eat,r.hungry.fed])
  ok('village: without money it is another way, or none',(r.broke.pay||0)===0&&(r.broke.endure||0)+(r.broke.eat||0)+(r.broke.share||0)+(r.broke.refuse||0)>0,r.broke)
  ok('village: worn out they sit down',(r.tired.rest||0)>0&&!r.full.rest,r.tired.rest);ok('village: afraid they keep to themselves',(r.merry.greet||0)>(r.afraid.greet||0),[r.merry.greet||0,r.afraid.greet||0]);ok('village: tired and hungry they walk slower',r.step[0]<r.step[1]-.2,r.step);await g.end('village')
 }
 if(rest.includes('school')){
  const g=await open()
  const r=await g.ev(async()=>{
   const O=s.school,own=O.own,out={};let T0=0;for(let t=590;t<670;t+=6){at(106,-207,t);await run(3);const n=O.people.filter(p=>p.leg?.k==='stay'&&!p.leg.seat&&!p.a.teacher&&own.left(p)>60&&!p.leg.shop&&p.dist<70&&O.mind.free(p)).length;if(n>12){T0=t;out.at=[t,n];break}}
   const kids=()=>O.people.filter(p=>!p.a.teacher&&p.leg?.k==='stay'&&!p.leg.seat&&!p.act&&!p.leg.shop&&own.left(p)>28&&p.dist<70),grown=()=>O.people.filter(p=>p.a.teacher&&p.leg?.k==='stay'&&!p.leg.seat&&!p.act&&own.left(p)>28)
   for(const t of [T0]){at(106,-207,t);await run(10)}const sel=O.sellers.find(q=>q.here)||O.sellers[0];out.sellers=O.sellers.filter(q=>q.here).length
   const trial=async(name,l,o,n,others={})=>{at(sel.px+3,sel.pz+7,T0);await run(20);calm(O.people,others);calm(O.sellers);const q=l();for(const p of q){make(F.of(p),o);p.thinks=0}const d0={...own.done},m0=O.sellers.map(x=>F.of(x).money);await run(n);const d={};for(const k in own.done)if(own.done[k]!==d0[k])d[k]=own.done[k]-d0[k];out[name]={n:q.length,...d,earned:O.sellers.reduce((v,x,i)=>v+F.of(x).money-m0[i],0),acts:[...new Set(O.people.map(p=>p.act?.k).filter(Boolean))]}}
   await trial('full',kids,{},420);await trial('hungry',kids,{hunger:.95,money:30},1000);await trial('poor',()=>kids().filter((p,i)=>i%2),{hunger:.95,money:0},1000,{money:120,joy:.8});await trial('tired',kids,{tired:.98},420);await trial('sad',()=>kids().filter((p,i)=>i%3===0),{sad:.9},800);await trial('teachers',grown,{hunger:.95,thirst:.95,money:300},1000)
   // those who sell, and the men with the rickshaws
   const S=async o=>{at(sel.px+3,sel.pz+7,T0);await run(5);calm(O.people);for(const q of O.sellers){make(F.of(q),{money:400,...o});q.thinks=0;q.act=null}const d0={...own.done};await run(90);return {bite:own.done.bite-d0.bite,sit:own.done.sit-d0.sit,call:own.done.call-d0.call}};out.sellFull=await S({});out.sellHungry=await S({hunger:.95});out.sellTired=await S({tired:.99})
   const K=async o=>{at(sel.px+3,sel.pz+7,T0);await run(5);const k=O.ricks.filter(k=>k.clip==='seat'&&k.dist<60);for(const q of k){make(F.of(q),o);q.thinks=0}let off=0;const m0=k.map(q=>F.of(q).money);await run(2700,()=>{off=Math.max(off,k.filter(q=>q.stray).length);return null});for(const q of k)make(F.of(q));const still=k.filter(q=>q.stray).map(q=>q.stray.act?.k+' '+(q.stray.act?.t|0));await run(2600,()=>k.every(q=>!q.stray)||null);return {n:k.length,still,off,left:k.map((q,i)=>m0[i]-F.of(q).money).filter(v=>v>0).length,back:k.filter(q=>!q.stray).length,taken:k.filter(q=>q.taken).length}};out.pullFull=await K({});out.pullHungry=await K({hunger:.97,money:120});out.pullBroke=await K({hunger:.97,money:0});return out
  });console.log(JSON.stringify(r))
  ok('school: a full child buys nothing, a hungry one does and pays',!r.full.snack&&r.hungry.snack>0&&r.hungry.earned>0,[r.full.snack||0,r.hungry.snack,r.hungry.earned]);ok('school: a poor hungry child asks, or goes without',(r.poor.share||0)+(r.poor.without||0)+(r.poor.treat||0)>0,r.poor);ok('school: worn out it sits down',(r.tired.rest||0)>0&&!r.full.rest,r.tired);ok('school: somebody goes to one who is sad',(r.sad.comfort||0)>0&&!r.full.comfort,r.sad)
  ok('school: teachers eat or drink too',(r.teachers.snack||0)+(r.teachers.drink||0)>0,r.teachers);ok('school: sellers eat when hungry, sit when tired, call when fresh',r.sellHungry.bite>0&&!r.sellFull.bite&&r.sellTired.sit>0&&!r.sellFull.sit,[r.sellFull,r.sellHungry,r.sellTired]);ok('school: a hungry puller with money gets down, buys and comes back',r.pullHungry.off>0&&r.pullHungry.left>0&&!r.pullFull.off&&!r.pullBroke.off&&r.pullHungry.back===r.pullHungry.n,[r.pullFull,r.pullHungry,r.pullBroke]);await g.end('school')
 }
 if(rest.includes('bazaar')){
  const g=await open()
  const r=await g.ev(async()=>{
   const out={};at(5,97,1000);await run(500);const near=()=>ph.residents.filter(a=>a.model&&!a.police&&!a.keeper)
   out.res=near().length;const want=async o=>{calm(ph.residents,{money:200,...o});for(const a of ph.residents)a.lacks=null;await run(160);const l=ph.residents.filter(a=>a.day&&a.bx!==undefined&&!a.police);return {n:l.length,home:l.filter(a=>(a.goal||a.day.at)==='home').length,shop:l.filter(a=>(a.goal||a.day.at)==='evening').length,eat:l.filter(a=>a.lacks==='eat').length,rest:l.filter(a=>a.lacks==='rest').length}}
   out.full=await want({});out.hungry=await want({hunger:.97});out.broke=await want({hunger:.97,money:0});calm(ph.residents);await run(200);out.tired=await want({tired:.99});calm(ph.residents)
   const K=async o=>{for(const a of ph.staff.values()){make(F.of(a),{money:500,...o});a.rest=0;a.chore=a.does=null}let did=new Set();await run(420,()=>{for(const a of ph.staff.values()){if(a.does&&a.acting.id===a.does)did.add(a.does);if(a.chore==='rest')did.add('rest');a.serves=9;if(!a.chore&&a.rest>1)a.rest=1}return null});return {n:ph.staff.size,did:[...did]}}
   out.kFull=await K({});out.kHungry=await K({hunger:.97});out.kTired=await K({tired:.99})
   const sh=ph.village.shoppers||[];const buy=async m=>{for(const p of sh){const w=F.of(p);if(w)make(w,{money:m});p.bought=null}for(const a of ph.staff.values()){make(F.of(a),{money:0});a.chore=a.does=null}let n=0;await run(900,()=>{for(const a of ph.staff.values()){a.rest=9;if(a.serves>1)a.serves=1}n=[...ph.staff.values()].reduce((v,a)=>v+F.of(a).money,0);return n>0||null});return {n,buyers:[...ph.staff.keys()].reduce((v,id)=>v+ph.village.buyers(String(id).replace('shop-','')).length,0),ids:[...ph.staff.keys()]}};const d0={...F.done};out.rich=await buy(300);out.poorBuy=await buy(0);out.credit=[(F.done['on credit']||0)-(d0['on credit']||0),(F.done['cannot pay']||0)-(d0['cannot pay']||0)];return out
  });console.log(JSON.stringify(r))
  ok('bazaar: hungry with money to the shops, without it home',r.hungry.shop>r.full.shop&&r.broke.home>r.full.home&&r.broke.shop<=r.full.shop,[r.full,r.hungry,r.broke]);ok('bazaar: worn out they go home',r.tired.rest>0&&!r.full.rest,r.tired)
  ok('shopkeepers: eat when hungry, rest when tired, else work',!r.kFull.did.length&&r.kHungry.did.includes('eat')&&r.kTired.did.includes('rest'),[r.kFull,r.kHungry,r.kTired]);ok('shopkeepers earn what customers pay',r.rich.n>0&&r.poorBuy.n===0,[r.rich,r.poorBuy,r.credit]);await g.end('bazaar')
 }
 if(rest.includes('thana')){
  const g=await open()
  const r=await g.ev(async()=>{
   const out={};at(98,104,1200);await run(500);const q=ph.residents.find(a=>a.id==='guard');out.model=!!q.model
   const t=async o=>{make(F.of(q),{money:300,...o});q.chore=q.does=null;q.round=null;q.pausing=0;let far=0;const did=new Set(),p0=q.body.translation();await run(700,()=>{const p=q.body.translation();far=Math.max(far,Math.hypot(p.x-98.3,p.z-p0.z));if(q.acting?.id)did.add(q.acting.id);if(q.chore)did.add(q.chore);return null});const p=q.body.translation();return {far:+far.toFixed(1),did:[...did],end:Math.hypot(p.x-q.x,p.z-q.z)}}
   out.fresh=await t({});out.bored=await t({bored:1});out.thirsty=await t({thirst:1});out.hungry=await t({hunger:1});out.tired=await t({tired:1});return out
  });console.log(JSON.stringify(r))
  ok('police: fresh he stands his post, bored he makes a round and comes back',r.fresh.did.length===0&&r.bored.far>3&&r.bored.end<1.3,[r.fresh,r.bored]);ok('police: tea, a bite, a rest as he needs it',r.thirsty.did.includes('tea')&&r.hungry.did.includes('eat')&&r.tired.did.includes('rest'),[r.thirsty,r.hungry,r.tired]);await g.end('thana')
 }
 if(rest.includes('politics')){
  const g=await open()
  const r=await g.ev(async()=>{
   at(5,97,200);{let t=200;while(F.hour()<8.05&&t<900)at(5,97,t+=5)}await run(400);const S=ph.politics.S,N=ph.politics.needs,out={n:S.list.length};const t=async(o,who,n=900,till)=>{for(const m of S.list){make(F.of(m),{money:900});m.fed=m.sipped=m.cheered=-1}for(const m of who)make(F.of(m),o);const d0={...N.done},c=new Set();await run(n,()=>{for(const m of who)if(m.goal)c.add(m.goal.id);return till?N.done[till]>(d0[till]||0)+1:null});const d={};for(const k in d0)if(N.done[k]!==d0[k])d[k]=N.done[k]-d0[k];return {who:who.length,goals:[...c],...d,money:who.map(m=>Math.round(F.of(m).money)).slice(0,4)}}
   const chair=S.list.filter(m=>m.id==='motaleb');out.chairHour=F.hour();out.chair=await t({hunger:.99,money:50000},chair,2400,'-');out.chairSeat=[chair[0].seat,chair[0].fsm.state,chair[0].goal?.id,F.of(chair[0]).hunger];at(5,97,1000);await run(400);const vot=S.list.filter(m=>m.voter).slice(0,24),cast=S.list.filter(m=>!m.voter&&!m.inCar);out.full=await t({},vot);out.hungry=await t({hunger:.97,money:80},vot,5000,'eat');out.broke=await t({hunger:.97,money:0},vot,5000,'eat');out.tired=await t({tired:.99},vot,800);out.thirsty=await t({thirst:1,money:200},S.list.filter(m=>m.range<60),900);out.cast=await t({hunger:.97,money:500},cast,5000,'eat');return out
  });console.log(JSON.stringify(r))
  ok('voters: fed they follow the day, hungry they go and eat',!r.full.goals.includes('eat')&&r.hungry.goals.includes('eat')&&r.hungry.eat>0,[r.full,r.hungry]);ok('voters: the poor do not buy',r.broke.money.every(v=>v<16)&&(r.broke.eat||0)+(r.broke.without||0)+(r.broke.share||0)>0,r.broke);ok('voters: the tired rest',r.tired.goals.includes('rest')&&!r.full.goals.includes('rest'),r.tired);ok('chairman and his people eat when they are hungry',r.cast.goals.includes('eat')&&r.cast.eat>0&&(r.chair.goals.includes('eat')||r.chairSeat[3]<.9),[r.cast,r.chair,r.chairSeat]);await g.end('politics')
 }
 if(rest.includes('fares')){
  const g=await open()
  const r=await g.ev(async()=>{
   const out={};at(5,97,1000);const A=ph.fares;await run(1500,()=>A.list.filter(f=>f.id!=='family'&&f.driver).length>1);const drv=()=>A.list.filter(f=>f.id!=='family'&&f.driver);out.n=drv().length;out.ids=drv().map(f=>F.of(f.driver)?.id)
   const t=async(o,rider,n=1500,till)=>{const d0={...A.chores};await run(n,()=>{for(const f of drv()){const w=F.of(f.driver);if(w.mark!==o){make(w,o);w.mark=o}for(const p of [...f.riders,...f.waits||[]]){const q=F.of(p);if(q&&q.mark!==o){make(q,rider);q.mark=o}}}return till?.()||null});const d={};for(const k in d0)if(A.chores[k]!==d0[k])d[k]=A.chores[k]-d0[k];return d}
   out.tired=await t({tired:.97,money:300},{money:200},7000,()=>A.chores.rest>0);{const d0=A.chores.rest;let k=0;for(const f of drv()){const w=F.of(f.driver);make(w,{money:300});const q=A.breather(f);while(!q.next(1).done)k++}out.fresh={rest:A.chores.rest-d0,k}}{const f=drv()[0],w=f&&F.of(f.driver);if(w){make(w,{tired:.82,money:0});w.nature={...w.nature,lazy:.3};const d=A.chores['works on'];for(const _ of A.breather(f));out.poor=A.chores['works on']-d}}const f=drv()[0];if(f){const w=F.of(f.driver);make(w,{tired:1});const a=F.vigour(w);make(w);out.v=[a,F.vigour(w)]}out.all=A.chores;out.done=A.done;out.err=A.errors;return out
  });console.log(JSON.stringify(r))
  ok('drivers: one person each, known again',r.n>0&&r.ids.every(i=>/^hire-/.test(i))&&new Set(r.ids).size===r.ids.length,r.ids);ok('drivers: a tired one rests between fares, a fresh one does not, a penniless one works on',(r.tired.rest||0)>0&&!r.fresh.rest&&r.poor===1,[r.tired,r.fresh,r.poor]);ok('fares are paid from the one purse into the other',r.all.paid>0,r.all);ok('fares: still going',r.done>0&&!r.err.length,r.done);await g.end('fares')
 }
 if(rest.includes('save')){
  const fs=await import('node:fs'),old=process.env.OLDSAVE?JSON.parse(fs.readFileSync(process.env.OLDSAVE)).save:null
  const g=await open('&villageSave',old)
  const a=await g.ev(async()=>{const st=localStorage.getItem('amar.motion.1'),o=st&&JSON.parse(st);at(112,-205,1000);await run(300);const v=[...F.people.values()].find(w=>w.id.startsWith('student')),m=ph.politics.S.list.find(m=>m.voter);make(F.of(m),{hunger:.66,money:77});Object.assign(v,{hunger:.55,money:13,sad:.4});F.remember(v,'helped',{who:'player'});F.relate(v,'player',.3);await run(520);return {now:JSON.parse(localStorage.getItem('amar.motion.1')||'{}').money,had:o&&{folk:!!o.folk,money:o.money,day:o.day},money:s.money,kept:F.kept,n:F.people.size,id:v.id,v:[v.hunger,v.money,v.bonds.get('player')?.like],size:localStorage.getItem('amar.motion.1')?.length,folk:!!JSON.parse(localStorage.getItem('amar.motion.1')||'{}').folk}})
  console.log(JSON.stringify(a));if(old)ok('a game saved before this loads as it was',a.had&&!a.had.folk&&a.had.money===a.now&&a.kept===false&&a.n>300,a.had)
  ok('the game keeps them',a.folk&&a.size<400000,a.size);await g.page.reload();await g.page.waitForFunction(()=>window.test?.game?.school?.ready,null,{timeout:150000})
  const b=await g.ev(async id=>{const F=test.game.ph.folk,G=test.game;let T=1000;for(let i=0;i<60;i++){G.s.school.set(T+=1/30);G.update(1/30,true)}const w=F.people.get(id);return {kept:F.kept,errors:F.errors,v:w&&[w.hunger,w.money,w.bonds.get('player')?.like],mem:w&&F.memories(w).map(e=>e.kind),back:w?.back}},a.id)
  ok('and he who comes back is who he was',b.kept&&b.back&&b.v[1]===a.v[1]&&Math.abs(b.v[0]-a.v[0])<.15&&Math.abs((b.v[2]||0)-a.v[2])<.02,[a.v,b]);ok('save: no errors',!b.errors.length&&!g.errs.length,g.errs.slice(0,2).join('|'))
 }
 await browser.close()
}
console.log(bad?bad+' failed':'all good');process.exit(bad?1:0)

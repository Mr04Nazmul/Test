// One mind for everybody: does it really decide, in every kind of person there is?
// The same man is taken twice, hungry and full, poor and rich, worn out and fresh,
// and what counts is what his body then does, not what is written down about him.
//   node check-universal.mjs <url> [pure|news|rumour|village|school|bazaar|thana|politics|fares|save]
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
 {const [x,y]=[list[40],list[41]].map(p=>F.of(p)),o=F.of(list[80]),b=y.sad;F.event('hit',list[40],{who:'player'});const it=F.happen('hit',{who:'player',whom:list[40],x:list[40].px,z:list[40].pz,seen:()=>false,loud:0});const before=y.sad;F.gossip(x,y);F.gossip(x,o);ok('what is done to one his family feels once he tells them, a stranger hardly',before===b&&y.sad>b+.03&&o.sad<.02&&F.recall(y,'kin','player')&&F.bond(y,'player').like<0,[before-b,+(y.sad-b).toFixed(2),o.sad])}
 {let T2=900,l=Array.from({length:60},(_,i)=>({a:{i,role:'man',id:'z'+i,look:'05',home:{id:'y'+(i/4|0)}},px:5,pz:5,leg:{k:'stay',clip:'idle'}})),src=[l];const Z=folk({time:()=>T2%2727,hour:()=>(T2%2727)/2727*24,sources:()=>src});const go=n=>{for(let i=0;i<n;i++){T2+=.5;Z.tick(.5)}};go(20);const m=[...Z.people.values()].map(w=>w.money);src=[];go(5400);const ws=[...Z.people.values()];ok('out of sight they live on: they eat, work and sleep',ws.filter(w=>w.hunger<.8).length>50&&ws.some((w,i)=>w.money!==m[i])&&ws.every(w=>Number.isFinite(w.hunger+w.money+w.joy)&&w.money>=0)&&!Z.errors.length,{fed:ws.filter(w=>w.hunger<.8).length,of:ws.length,errors:Z.errors})}
 ok('kept and taken up again',Math.abs(w1.hunger-w2.hunger)<.02&&w1.money===w2.money&&G.kept===true,[w1.money,w2.money,(JSON.stringify(s).length/1024|0)+' KB'])
 for(const x of [null,undefined,{},{v:99,p:{}},'x',{v:1,p:{t1:null,t2:'z',t3:{}},h:{h1:null}}]){let good=true;try{const Q=folk({time:()=>1,hour:()=>9,saved:x,sources:()=>[list.slice(0,5).map(p=>({...p,soul:null}))]});Q.tick(1);Q.tick(1);const o=Q.of({...list[1],soul:null});good=!Q.errors.length&&Number.isFinite(o.hunger)&&Number.isFinite(o.money)}catch(e){good=String(e)}if(good!==true)ok('a broken save '+JSON.stringify(x),false,String(good))}ok('no save, an old one, a broken one: all begin anew',true)
}

// ---- news and ties, without the game
if(want('news')){
 const world=(n,f=()=>({}),o={})=>{const list=Array.from({length:n},(_,i)=>({a:{i,role:'man',id:'n'+i,look:'05',home:{id:'nh'+i}},px:i*2,py:0,pz:0,yaw:0,leg:{k:'stay',clip:'idle'},...f(i)}));let t=1200;const F=folk({time:()=>t,hour:()=>t/2727*24,sources:()=>[list],...o});const go=(s,d=.25)=>{for(let k=0;k<s/d;k++){t+=d;if(t>2727)t-=2727;F.tick(d)}};go(1);return {F,list,go,w:i=>F.of(list[i])}}
 const plain=w=>{Object.assign(w.nature,{honest:.8,social:.6,temper:.4,kind:.6,pride:.3,patient:.6});return w}
 {const {F,list,w}=world(8,i=>({px:[0,3,5,7,30,12,9,4][i],yaw:-Math.PI/2+(i===5?Math.PI:0)}),{sight:(p,q,b)=>b.a.i!==2});for(let i=0;i<8;i++)plain(w(i));w(6).doing='sleep'
  const it=F.happen('rob',{who:'player',whom:list[0],x:0,y:0,z:0}),how=i=>F.news.known(w(i),it)?.how||null;ok('who looks that way has seen it',how(1)==='saw'&&how(7)==='saw'&&F.news.known(w(1),it).who==='player',[how(1),how(7)]);ok('behind a wall he only heard a cry and does not know who',how(2)==='heard'&&F.news.known(w(2),it).who===null,how(2));ok('too far off, or asleep: nothing',!how(4)&&!how(6),[how(4),how(6)])
  const q=F.happen('refused',{who:list[1],whom:list[0],x:0,y:0,z:0});ok('without a sound he who turns his back does not notice',!F.news.known(w(5),q),F.news.known(w(5),q)||'-')
  const D=world(3,i=>({px:[0,9,16][i],yaw:-Math.PI/2}),{dark:()=>true});[0,1,2].map(i=>plain(D.w(i)));const e=D.F.happen('hit',{who:'player',whom:D.list[0],x:0,y:0,z:0});ok('by night he cannot tell who it was',D.F.news.known(D.w(1),e)?.who===null&&D.F.news.known(D.w(2),e)?.how==='heard',[D.F.news.known(D.w(1),e)?.how,D.F.news.known(D.w(2),e)?.how])}
 {const {F,list,w}=world(6,i=>({px:i*100}));for(let i=0;i<6;i++)plain(w(i));const it=F.happen('hit',{who:'player',whom:list[0],x:0,z:0}),sure=[1];for(let i=0;i<3;i++){F.gossip(w(i),w(i+1));sure.push(F.news.known(w(i+1),it)?.sure||0)}
  ok('from mouth to mouth it goes on, and is believed less each time',sure.every((v,i)=>!i||v<sure[i-1]&&v>0)&&F.news.known(w(1),it).from==='n0'&&F.news.known(w(2),it).from==='n1',sure.map(v=>+v.toFixed(2)));ok('whom nobody told does not know',!F.news.known(w(5),it))
  ok('he who did it says nothing of it',(()=>{const z=F.happen('quarrel',{who:list[4],whom:list[3],x:400,z:0,seen:()=>false,loud:0});F.gossip(w(4),w(5));return !F.news.known(w(5),z)})())}
 {const {F,list,w}=world(4,i=>({px:i*100}));for(let i=0;i<4;i++)plain(w(i));F.relate(w(1),'player',.45,.4);const it=F.happen('hit',{who:'player',whom:list[0],x:0,z:0});F.gossip(w(0),w(1));F.gossip(w(0),w(2));const a=F.news.known(w(1),it)?.sure||0,b=F.news.known(w(2),it)?.sure||0;ok('who is fond of him believes it less',a<b-.1,[+a.toFixed(2),+b.toFixed(2)])}
 {let r=null;for(let k=0;k<12&&!r;k++){const {F,list,w}=world(5,i=>({px:i*100,a:{i,role:'man',id:'f'+k+'-'+i,look:'05',home:{id:'fh'+k+i}}}));for(let i=0;i<5;i++)plain(w(i));w(1).nature.honest=.05;F.relate(w(1),w(3).id,-.4);const it=F.happen('rob',{who:null,whom:list[0],x:0,z:0,seen:()=>false,loud:0});F.news.known(w(0),it).who=null;F.gossip(w(0),w(1));F.gossip(w(1),w(2));const e=F.news.known(w(2),it);if(e?.who===w(3).id){const before=F.bond(w(2),w(3).id).like,x=F.news.known(w(4),it)||(F.gossip(w(0),w(4)),F.news.known(w(4),it));Object.assign(x,{who:'player',sure:1,how:'saw'});F.relate(w(2),w(4).id,.3);F.gossip(w(4),w(2));r=[before<0,F.news.known(w(2),it).who,F.news.stats]}}
  ok('a liar puts his enemy into it, and one who saw it puts it right',r&&r[0]&&r[1]==='player',r)}
 {const {F,w}=world(3),a=plain(w(0)),b=plain(w(1));ok('at first they are nothing to each other',F.standing(a,b)!=='friend'&&F.standing(a,b)!=='enemy',F.standing(a,b));let n=0;while(F.standing(a,b)!=='friend'&&n<60){F.relate(a,b.id,.03);F.relate(b,a.id,.03);n++}ok('many good hours make a friend',n>2&&n<60,n);F.relate(a,b.id,-.05);ok('one cross word does not end it',F.standing(a,b)==='friend')
  let m=0;const c=plain(w(2));while(F.standing(a,c)!=='enemy'&&m<30){F.relate(a,c.id,-.08);m++}ok('wrongs make an enemy',m>1&&m<30,m);F.ties.mend(a,c,.14);const still=F.standing(a,c);for(let i=0;i<6;i++)F.ties.mend(a,c,.14);ok('one kind word does not end it, many do',F.standing(a,c)!=='enemy',[still,F.standing(a,c)]);F.relate(a,'x',-.1);for(let i=0;i<30;i++)F.ties.fade(a);ok('small things are forgotten',!a.bonds.has('x'))}
 {const {F,w,go}=world(120,i=>({px:(i%12)*9,pz:(i/12|0)*9,a:{i,role:'man',id:'s'+i,look:'05',home:{id:'sh'+(i/4|0)}}}));const it=F.happen('hit',{who:'player',whom:w(0)&&F.people.get('s0').body_||null,x:0,z:0,seen:()=>false,loud:0});F.news.known;const first=F.people.get('s0');(first.knows??=new Map()).set(it.i,{i:it.i,sure:1,how:'own',who:'player',size:1,told:0,from:null});const all=[...F.people.values()],count=()=>all.filter(x=>F.news.known(x,it)).length,c=[];let z=7;const rnd=()=>(z=z*16807%2147483647)/2147483647;for(let r=0;r<6;r++){for(let k=0;k<90;k++){const i=rnd()*120|0,j=Math.min(119,Math.max(0,i+((rnd()*25|0)-12)));if(i!==j)F.met(all[i],all[j])}go(50);c.push(count())}ok('it spreads, slowly, and never to everybody at once',c[0]<40&&c.at(-1)>c[0]&&c.every((v,i)=>!i||v>=c[i-1]-2),c)
  const s=JSON.parse(JSON.stringify(F.save())),G=folk({time:()=>1200,hour:()=>10,saved:s}),x=all.find(x=>x.knows?.size&&x!==first),y=G.of({a:{i:+x.id.slice(1),role:'man',id:x.id,look:'05',home:{id:x.house.id}},px:0,pz:0,leg:{k:'stay'}}),e=G.news.known(y,it.i),g=F.news.known(x,it);ok('what they know is kept with the game',s.v===2&&e&&e.who===g.who&&Math.abs(e.sure-g.sure)<.02&&e.how===g.how,[s.v,e?.who,(JSON.stringify(s).length/1024|0)+' KB'])
  const o={v:1,d:3,p:{s5:[[50,10,10,10,10,50,0,0,0,5,100],77]},h:{}},H=folk({time:()=>1200,hour:()=>10,saved:o}),m=H.of({a:{i:5,role:'man',id:'s5',look:'05',home:{id:'q'}},px:0,pz:0,leg:{k:'stay'}});ok('a save of the first phase is taken up',H.kept&&m.money===77&&m.hunger===.5&&H.day===3)
  for(const n of [null,5,[1],[1,[null,[1,'x'],[2,'hit']]],[NaN,{}]]){let good;try{const Q=folk({time:()=>1,hour:()=>9,saved:{v:2,d:0,n,p:{s5:[[50],7,0,0,0,[[1,2],null,7]]},h:{}}});Q.of({a:{i:5,role:'man',id:'s5',look:'05',home:{id:'q'}},px:0,pz:0,leg:{k:'stay'}});Q.tick(1);Q.save();good=!Q.errors.length}catch(e){good=false;console.log(e)}if(!good)ok('a broken list of news',false,JSON.stringify(n))}
  go(7000,1);ok('after some days nobody speaks of it any more',F.news.list.size===0,F.news.list.size)}
}

// ---- in the game -------------------------------------------------------------------------
const rest=['rumour','village','school','bazaar','thana','politics','fares','save'].filter(want)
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
 if(rest.includes('rumour')){
  const g=await open()
  const r=await g.ev(async()=>{
   const out={},N=F.news,M=ph.memory,clear=()=>{N.list.clear();for(const w of F.people.values())w.knows?.clear();for(const k in M.book)delete M.book[k]},count=(it,f=()=>true)=>[...F.people.values()].filter(w=>f(w)&&N.known(w,it)).length
   const seed=(w,it,who='player')=>{(w.knows??=new Map()).set(it.i,{i:it.i,sure:1,how:'saw',who,size:1,told:0,from:null,at:F.age})},quietly=(k,o)=>N.happen(k,{...o,seen:()=>false,loud:0})
   const spread=async(k,l,n,o={})=>{clear();const a=l()[0];if(!a)return {none:true};const it=quietly('hit',{who:'player',x:s.p.x,z:s.p.z});for(const p of l().slice(0,o.k||1))seed(F.of(p),it);const b=count(it),set=new Set(l().map(p=>F.of(p)?.id));o.before?.();const at=await run(n,i=>i%30===0&&count(it,w=>set.has(w.id))>b+(o.most||0)||null);return out[k]={n:set.size,before:b,after:count(it),own:count(it,w=>set.has(w.id)),soon:!!at}}
   // ---- the village: who saw it, who heard it, who knows nothing
   at(-110,165,905);await run(300);const W=ph.village.will,folk_=()=>ph.village.people.filter(p=>p.px!==undefined&&!p.hid&&Math.hypot(p.px-s.p.x,p.pz-s.p.z)<60);calm(ph.village.people);clear()
   {const v=folk_().sort((a,b)=>Math.hypot(a.px-s.p.x,a.pz-s.p.z)-Math.hypot(b.px-s.p.x,b.pz-s.p.z))[0];s.p.set(v.px+.8,v.py??2.3,v.pz);ph.place();M.wrong('hit',v);const it=[...N.list.values()].find(i=>i.kind==='hit'),res={saw:0,heard:0,none:0,wrong:[],book:0,family:0};const V=s.p.constructor
    for(const p of folk_()){if(p===v)continue;const w=F.of(p),e=N.known(w,it),d=Math.hypot(p.px-s.p.x,p.pz-s.p.z),h=d<1.2?null:ph.cast(new V(p.px,(p.py??s.p.y)+1.45,p.pz),new V((s.p.x-p.px)/d,0,(s.p.z-p.pz)/d),d-.6);res[e?e.how:'none']++;if(e?.how==='saw'&&(h||d>27))res.wrong.push([w.id,'saw through a wall',d]);if(e?.how!=='saw'&&M.book[M.id(p)])res.wrong.push([w.id,'knows it without having seen it',d]);if(e?.how==='heard'&&e.who)res.wrong.push([w.id,'knows who']);if(M.book[M.id(p)])res.book++}
    out.hit=res;const kin=ph.village.people.filter(p=>p!==v&&p.a.home?.id!==undefined&&p.a.home.id===v.a.home?.id&&!N.known(F.of(p),it));res.family=kin.filter(p=>M.bad(p)>0).length;if(kin[0]){const q=kin[0],b=M.bad(q);F.gossip(v,q);out.kin=[b,M.bad(q),F.recall(F.of(q),'kin')?.who]}}
   // ---- from mouth to mouth, by themselves
   clear();calm(ph.village.people,{company:.95,joy:.7});const men=()=>ph.village.people.filter(p=>p.dist<60&&!p.a.room&&W.free(p))
   await spread('village',men,2400,{k:3,most:3});out.cold=ph.village.people.filter(p=>M.bad(p)>0).length
   // the same without anything having happened
   clear();calm(ph.village.people,{company:.95,joy:.7});await run(900);out.nothing=ph.village.people.filter(p=>M.bad(p)>0).length
   // ---- a quarrel, and somebody between them; a hand held out; a cry not far off
   const pairOf=()=>{const l=men().filter(p=>F.of(p).nature.sort==='man');let b=null,m=9;for(const p of l)for(const q of l)if(p!==q){const d=Math.hypot(p.px-q.px,p.pz-q.pz);if(d<m){m=d;b=[p,q]}}return b}
   const ties=async(k,f,n=420)=>{clear();calm(ph.village.people);W.pairs?.clear?.();let d=null;for(let c=0;c<5;c++){await run(160);const q=pairOf();if(!q)continue;const d0={...W.done};f(...q.map(p=>F.of(p)),...q);await run(n);d={};for(const x in W.done)if(W.done[x]!==d0[x])d[x]=W.done[x]-d0[x];if(d[k])break}return d}
   out.angry=await ties('quarrel',(a,b)=>{a.bonds.set(b.id,{like:-.5,trust:-.3});b.bonds.set(a.id,{like:-.5,trust:-.3});a.anger=.9;a.nature.temper=.9;a.nature.calm=.2})
   out.sorry=await ties('mend',(a,b)=>{a.bonds.set(b.id,{like:-.3,trust:-.1});b.bonds.set(a.id,{like:-.3,trust:-.1});for(const w of [a,b]){w.nature.kind=.95;w.nature.patient=.9;w.nature.pride=.1}})
   out.cry=await ties('see',(a,b,p)=>{for(const q of men())F.of(q).nature.curious=.95;N.happen('accident',{x:p.px+9,y:p.py,z:p.pz+9,seen:()=>false})},500)
   {let p=null,t=null;for(let c=0;c<4&&!p;c++){await run(120);const l=men().filter(p=>F.of(p).nature.sort==='man'&&!p.fray);if(l.length>2)p=l}if(p){calm(ph.village.people);const [a,b,c]=p.slice(0,3),d0={...W.done};F.of(c).nature.kind=F.of(c).nature.courage=1;for(const o of [a,b])F.of(c).bonds.set(F.of(o).id,{like:.4,trust:.2});t={n:p.length};t.by=!!c}out.part0=t}
   {await run(200);clear();const v=men().find(p=>!p.fray&&!p.down);if(v){ph.runover.strike(v,{live:true,x:v.px-.5,z:v.pz,ux:1,uz:0,v:5,half:.5});const it=[...N.list.values()].find(i=>i.kind==='accident');out.accident=[!!it,it&&count(it),it?.who??null,ph.village.people.filter(p=>M.bad(p)>0).length]}await run(400)}
   // ---- the school
   for(let t=590;t<670;t+=6){at(106,-207,t);await run(3);if(s.school.people.filter(p=>p.leg?.k==='stay'&&!p.leg.seat&&!p.a.teacher&&p.dist<70&&s.school.mind.free(p)).length>12)break}
   const kids=()=>s.school.people.filter(p=>!p.a.teacher&&p.leg?.k==='stay'&&!p.leg.seat&&p.dist<70);calm(s.school.people,{company:.95,joy:.7});await spread('school',kids,1200,{k:4})
   {const t0=s.school.now?.();calm(s.school.people);clear();const l=kids().filter(p=>s.school.mind.free(p)),d0=s.school.own.done.mend;let n=0;for(const p of l){let q=null,m=7;for(const o of l)if(o!==p){const d=Math.hypot(o.px-p.px,o.pz-p.pz);if(d<m){m=d;q=o}}if(!q)continue;n++;const a=F.of(p),b=F.of(q);a.bonds.set(b.id,{like:-.3,trust:0});Object.assign(a.nature,{kind:.95,patient:.9,pride:.1});p.thinks=0}await run(900,()=>s.school.own.done.mend>d0||null);out.schoolMend=[n,s.school.own.done.mend-d0]}
   // ---- the bazaar: the men who live there, the shopkeepers, the drivers
   at(5,97,1000);await run(500);calm(ph.residents,{company:.9});await spread('residents',()=>{const l=ph.residents.filter(a=>!a.police&&F.of(a));return [...l].sort((a,b)=>!!b.model-!!a.model)},5000,{k:12})
   {clear();const it=quietly('hit',{who:'player',x:5,z:97}),l=ph.residents.filter(a=>a.model&&!a.police);if(l.length>1){const [a,b]=l;F.of(a).doing=F.of(b).doing='talk';seed(F.of(a),it);F.met(a,b);out.two=!!N.known(F.of(b),it)}}
   at(5,97,1000);await run(500);{clear();const it=quietly('rob',{who:'player',x:5,z:97}),keep=[...ph.staff.values()],b=()=>keep.filter(a=>N.known(F.of(a),it)).length;for(const p of ph.village.shoppers||[]){make(F.of(p),{money:300});p.bought=null;seed(F.of(p),it)}for(const a of keep)a.chore=a.does=null;const paid=F.done.pay;await run(4000,()=>{for(const a of ph.staff.values()){a.rest=9;if(a.serves>1)a.serves=1}return b()>0||null});out.keepers=[keep.length,b(),F.done.pay-paid,keep.map(a=>ph.village.buyers(a.b.id).length)]}
   {const a=[...ph.staff.values()][0],l=(ph.village.shoppers||[]).slice(0,2),w=a&&F.of(a),t=[];if(l.length>1){const q=F.of(l[0]);for(const v of [.5,-.55]){w.bonds.set(q.id,{like:v,trust:v/2});w.nature.kind=0;for(const o of F.people.values())if(v>0&&o.who.job!=='shopkeeper'&&o.nature.sort==='man'){w.bonds.set(o.id,{like:.5,trust:.25});if(F.standing(w,o)==='friend'){t.push('friend');break}}else if(v<0){t.push(F.standing(w,q));break}}}out.credit=t}
   {const A=ph.fares;await run(1500,()=>A.list.some(f=>f.id!=='family'&&f.driver)||null);clear();const it=quietly('run',{who:'player',x:5,z:97}),D=()=>A.list.filter(f=>f.id!=='family'&&f.driver),b=()=>D().filter(f=>N.known(F.of(f.driver),it)).length;await run(7000,()=>{for(const f of D())for(const p of [...f.riders,...f.waits||[]]){const q=F.of(p);if(q&&!N.known(q,it)){q.money=Math.max(q.money,200);seed(q,it)}}return b()>0||null});out.drivers=[D().length,b()]}
   // ---- the police, and those of the party and the voters
   at(98,104,1200);await run(400);{clear();const q=ph.residents.find(a=>a.id==='guard'),p=q.body.translation(),f=q.model.rotation.y;const w=F.of(q);let saw=0,back=0;for(const d of [2.5,3.5,4.5,5.5])for(const a of [-.5,0,.5]){const t=(turn,loud)=>{clear();const it=N.happen('hit',{who:'player',x:p.x+Math.sin(f+a+turn)*d,y:q.model.position.y,z:p.z+Math.cos(f+a+turn)*d,loud});return N.known(w,it)?.how==='saw'?1:0};saw+=t(0);if(d>2.6)back+=t(Math.PI,0)}out.guard=[saw,back];make(F.of(q));}
   at(5,97,1000);await run(400);const S=ph.politics.S;for(const m of S.list)make(F.of(m),{company:.95});await spread('politics',()=>S.list.filter(m=>!m.inCar),4000,{k:12});out.stats=N.stats;out.ms=F.cost.ms;out.made=F.ties.made;return out
  });console.log(JSON.stringify(r))
  ok('in the village: those who see it know, those behind walls do not',r.hit.saw>0&&!r.hit.wrong.length&&r.hit.none+r.hit.heard>0,r.hit);ok('the family knows nothing until he tells them',!r.hit.family&&(!r.kin||!r.kin[0]&&r.kin[1]>0&&r.kin[2]==='player'),r.kin)
  ok('the village passes it on, and is cold to him for it',r.village.after>r.village.before&&r.cold>0&&!r.nothing,[r.village,r.cold,r.nothing]);ok('enemies quarrel',r.angry?.quarrel>0,r.angry);ok('he goes to make it up',r.sorry?.mend>0,r.sorry);ok('a cry brings them to see',r.cry?.see>0,r.cry)
  ok('an accident is seen, and he who plays is not blamed for it',r.accident?.[0]&&r.accident[1]>1&&!r.accident[3],r.accident);ok('pupils tell each other',r.school.after>r.school.before,r.school);ok('pupils make it up',r.schoolMend[1]>0,r.schoolMend);ok('residents tell each other',r.two!==false&&r.residents.after>r.residents.before,[r.two,r.residents]);ok('shopkeepers hear it from their customers',r.keepers[1]>0,r.keepers);ok('a shopkeeper has friends and enemies',r.credit[0]==='friend'&&r.credit[1]==='enemy',r.credit);ok('drivers hear it from who rides with them',r.drivers[1]>0,r.drivers);ok('the guard sees what happens before him, not behind his back',r.guard[0]>2&&r.guard[1]===0,r.guard);ok('those of the party and voters talk of it',r.politics.after>r.politics.before,r.politics);await g.end('rumour')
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
  ok('village: without money it is another way, or none',(r.broke.pay||0)-(r.broke['fare paid']||0)===0&&(r.broke.endure||0)+(r.broke.eat||0)+(r.broke.share||0)+(r.broke.refuse||0)>0,r.broke)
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
   const t=async o=>{make(F.of(q),{money:300,...o});q.chore=q.does=null;q.round=null;q.pausing=0;let far=0;const did=new Set(),p0=q.body.translation();await run(700,()=>{const p=q.body.translation();far=Math.max(far,Math.hypot(p.x-98.3,p.z-p0.z));if(q.acting?.id)did.add(q.acting.id);if(q.chore)did.add(q.chore);return null});if(q.chore==='walk')await run(1500,()=>q.chore!=='walk'||null);if(q.chore!=='walk')await run(240);const p=q.body.translation();return {far:+far.toFixed(1),did:[...did],end:Math.hypot(p.x-q.x,p.z-q.z)}}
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

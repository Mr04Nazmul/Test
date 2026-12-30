// Faces in the game: node lab/scenes.mjs <folder> [player folk school village]
import {open,shot,browser,only} from './game.mjs'
const groups={
 // He by himself: what he does and how he looks, with nobody pressing anything.
 async player(page){
  const say=(k,v)=>console.log(k,JSON.stringify(v)),front=n=>page.evaluate(()=>{const V=s.p.constructor,h=G.man.rge.bones.Head.getWorldPosition(new V()),a=s.angle+.25,cam=test.cam;cam.position.set(h.x+Math.sin(a)*.95,h.y+.1,h.z+Math.cos(a)*.95);cam.lookAt(h.x,h.y-.02,h.z);cam.updateMatrixWorld()}).then(()=>shot(page,'p-'+n))
  await page.evaluate(()=>{window.watch=(n,stop)=>{const l=[];for(let i=0;i<n;i++){up(1/30,true);const w=[s.using||(s.meet?'meet':'-'),s.shows?.name].join(':');if(l.at(-1)?.[1]!==w)l.push([+(i/30).toFixed(1),w]);if(stop?.())break}return l};step(20);s.instinct=true})
  say('no button',await page.evaluate(()=>!document.querySelector('[data-k=talk]')))
  say('alone',await page.evaluate(()=>{s.cigs=2;return watch(1500).concat([['cigs',s.cigs]])}))
  say('hungry',await page.evaluate(()=>{s.hunger=80;return watch(300,()=>s.using==='eat').concat([[s.using]],watch(100))}));await front('eat')
  say('moves off',await page.evaluate(()=>{c.input.y=1;const l=watch(50);c.input.y=0;return [l,s.using]}))
  say('thirsty',await page.evaluate(()=>{s.hunger=0;s.thirst=80;return watch(400,()=>s.using==='water').concat(watch(60))}))
  say('beaten',await page.evaluate(()=>{c.input.y=1;watch(40);c.input.y=0;s.health-=25;const l=watch(110);return l}));await front('beaten')
  say('paid',await page.evaluate(()=>{watch(300);s.money=500;watch(2);s.money+=600;return watch(45)}));await front('paid')
  say('robbed',await page.evaluate(()=>{watch(120);s.money-=700;return watch(45)}));await front('robbed')
  say('fight',await page.evaluate(()=>{watch(120);c.act('punch');return watch(200)}))
  const id=await page.evaluate(()=>{const l=G.ph.residents.filter(a=>a.x!==undefined&&!a.aboard&&!a.police&&a.appearance===3);window.A=l[0];put(A.x+1.6,A.z+2.2,(A.y??2)+.5);return A.id})
  for(let k=0;k<20&&!await page.evaluate(()=>{up(1/30,true);return !!A.lip});k++)await page.waitForTimeout(700)
  say('meets '+id,await page.evaluate(()=>{const p=A.model.position;put(p.x+Math.sin(A.model.rotation.y)*1.7,p.z+Math.cos(A.model.rotation.y)*1.7,p.y+.3);s.angle=A.model.rotation.y+Math.PI;G.man.rge.model.rotation.y=s.angle;s.fight=0;const l=watch(240);return [l,A.lip.feeling]}));await front('meets')
  say('hears a joke',await page.evaluate(()=>{watch(60);const now=G.ph.temper.clock;A.talk={who:s,until:now+5};A.tone='funny';A.toned=now+4;return watch(40)}));await front('joke')
  say('others do',await page.evaluate(()=>{const n={};for(let i=0;i<2400;i++){up(1/30,true);for(const a of G.ph.residents)if(a.calls&&a.acting?.id)n[a.id+' '+a.acting.id]=1}return Object.keys(n)}))
  say('near one stops',await page.evaluate(()=>{const p=A.model.position;put(p.x+7,p.z+5,p.y+.5);const l=[];for(let k=0;k<6;k++){A.calls=false;A.acting.stop();for(let i=0;i<60;i++)up(1/30,true);A.breather=0;for(let i=0;i<20;i++)up(1/30,true);l.push([A.acting.id,A.lip?.feeling,A.pause>0])}return l}))
 },
 // Those near by in the village, the keepers and the police: one face each.
 async folk(page){
  const say=['laugh','cry','rage','scream','happy','sad','pain','surprised']
  for(let i=0;i<8;i++){
   const id=await page.evaluate(i=>{const l=G.ph.residents.filter(a=>a.x!==undefined&&!a.aboard&&a.appearance),a=l[Math.floor(i*l.length/8)];window.A=a;put(a.x+1.6,a.z+2.2,(a.y??2)+.5);return a.id},i)
   for(let k=0;k<20&&!await page.evaluate(()=>{step(3);return !!A.lip});k++)await page.waitForTimeout(700)
   console.log(id,JSON.stringify(await page.evaluate(f=>{const a=A,V=s.p.constructor;if(!a.lip)return [!!a.model,a.appearance,a.figure];step(20);a.acting?.stop?.();const was=a.lip.feeling;a.lip.flash(f,9);step(50)
    let h;a.model.traverse(o=>{if(o.isBone&&/Head$/.test(o.name))h=o});const p=h.getWorldPosition(new V()),y=h.getWorldDirection(new V()),g=Math.atan2(y.x,y.z)+.2,cam=test.cam
    cam.position.set(p.x+Math.sin(g)*.8,p.y+.12,p.z+Math.cos(g)*.8);cam.lookAt(p.x,p.y+.08,p.z);cam.updateMatrixWorld();return [a.appearance,was,a.lip.feeling]},say[i])));await shot(page,'f-'+i)}
 },
 async school(page){
  for(const [k,t] of [['class',300],['class2',310],['break',565]]){console.log(JSON.stringify(await page.evaluate(t=>{
    S.set(t);up(1/30,true);step(3);const l=S.people.filter(p=>p.px&&!p.hid),p=l.find(p=>l.filter(q=>Math.hypot(q.px-p.px,q.pz-p.pz)<3).length>4)||l[0]
    put(p.px+Math.sin(p.yaw)*2.2,p.pz+Math.cos(p.yaw)*2.2,p.py+.2);step(40);const P=l.filter(q=>q.dist<8).sort((a,b)=>a.dist-b.dist);P.slice(0,8).forEach((q,i)=>q.mien?.flash(['laugh','cry','rage','surprised','sad','happy','afraid','pain'][i],9));step(30);const n={};for(const q of P)n[q.mien?.feeling]=(n[q.mien?.feeling]||0)+1
    const cam=test.cam;cam.position.set(p.px+Math.sin(p.yaw)*1.6,p.py+1.4,p.pz+Math.cos(p.yaw)*1.6);cam.lookAt(p.px,p.py+1.1,p.pz);cam.updateMatrixWorld();return [P.length,n]},t)));await shot(page,'s-'+k)}
 },
 // Children one after the other, from close by.
 async kids(page){
  const say=['cry','laugh','rage','surprised','happy','sad','scream','pain','cry','laugh','afraid','sleep']
  await page.evaluate(()=>{window.H=new Set();S.set(565);put(105,-200);step(10);S.set(565);up(1/30,true);step(3)});for(let k=0;k<4;k++){await page.evaluate(()=>step(5));await page.waitForTimeout(500)}
  for(let i=0;i<12;i++){console.log(JSON.stringify(await page.evaluate(({i,f})=>{for(const p of S.people)p.wasx=p.px;step(8);let l=S.people.filter(p=>p.px&&!p.hid&&p.a.head&&!p.a.teacher&&!p.snapped&&!p.wet&&p.wasx===p.px&&/idle|talk|chat|watch|stand|attend|laugh/.test(p.clip)&&!p.sat),p=l.find(q=>!H.has(q.a.head))||l[0];if(!p)return ['none',S.people.length,S.people.filter(p=>p.px).length,Object.keys(S.people[0].a),S.people.slice(0,4).map(p=>[p.px,p.hid,p.wet,p.dist])];H.add(p.a.head);p.snapped=1
    put(p.px+Math.sin(p.yaw)*(i<8?1.3:9),p.pz+Math.cos(p.yaw)*(i<8?1.3:9),p.py+.2);step(20);p.mien?.flash(f,9);step(45);const g=p.yaw+(p.look||0)*.8+.15,h=p.a.height*(p.a.scale||1),cam=test.cam;cam.position.set(p.px+Math.sin(g)*.62,p.py+h*.95,p.pz+Math.cos(g)*.62);cam.lookAt(p.px,p.py+h*.92,p.pz);cam.updateMatrixWorld()
    G.man.rge.group.visible=false;return [p.a.head,!!p.a.mirror,p.clip,p.dist,p.mien?.feeling,!!p.near]},{i,f:say[i]})));await shot(page,'k-'+String(i).padStart(2,0))}
 },
 async village(page){
  console.log(await page.evaluate(()=>{S.set(470);const m=G.village.MOSQUES[0];put(m.x+6,m.z+6,3);let n=0;while(!(G.village.people.filter(p=>p.px!==undefined&&!p.hid).length>5)&&n++<4000)up(1/30,true);step(5);return [n,G.village.people.length]}))
  for(let i=0;i<4;i++){console.log(JSON.stringify(await page.evaluate(i=>{
    let l,n=0;const all=G.village.people;do{if(n)up(1/30,true);l=G.village.people.filter(p=>p.px!==undefined&&!p.hid&&!p.snapped&&/^(idle|walk|talk|chat)$/.test(p.clip)&&p.dist<90)}while(!l.length&&n++<900);l.sort((a,b)=>a.dist-b.dist);const p=l[0];if(!p)return ['none',all.length,Object.keys(G.village)]
    for(const q of l.slice(0,3))q.snapped=1;put(p.px+Math.sin(p.yaw)*2,p.pz+Math.cos(p.yaw)*2,p.py+.3);step(30);p.mien?.flash(['laugh','cry','rage','surprised'][i],9);step(30)
    const a=p.yaw+.2,cam=test.cam;cam.position.set(p.px+Math.sin(a)*1.1,p.py+1.65,p.pz+Math.cos(a)*1.1);cam.lookAt(p.px,p.py+1.5,p.pz);cam.updateMatrixWorld();G.man.rge.group.visible=false;return [p.a.look,p.a.role,p.clip,p.dist,p.mien?.feeling]},i)));await shot(page,'v-'+i)}
 },
}
const names=only.length?only:Object.keys(groups)
await Promise.all(names.map(async n=>{const page=await open();try{await groups[n](page)}catch(e){console.log('FAILED',n,e.message.slice(0,600))}await page.close()}))
await browser.close()

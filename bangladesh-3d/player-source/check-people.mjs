// He among the people of the school: nobody can be climbed on or walked into,
// they stop when he stands in their way, three boys pick a quarrel and no more,
// rickshaws give way when run into, and one can be taken.
// node check-people.mjs http://localhost:8111/ [climb|block|crash|take|meek|quarrel]
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const url=process.argv[2]||'http://localhost:8111/',only=process.argv[3]
const groups={
 climb:()=>{at(470);const T=S.people.find(p=>p.a.teacher&&p.px&&p.o.y===p.o.y&&p.leg.k==='stay');put(T.px+.8,T.pz,T.py+.05);step(5);let over=0,inside=0,top=0,who
  for(let i=0;i<900;i++){s.yaw=i/40;go(Math.sin(i*.13),Math.cos(i*.09),i%200>100);if(i%25===0)c.act('jump');step();top=Math.max(top,s.p.y-T.py)
   for(const p of S.people)if(p.px&&Math.abs(p.ground-s.p.y)<1){const d=Math.hypot(p.px-s.p.x,p.pz-s.p.z);if(d<.3)inside++;if(d<.45&&s.p.y-p.ground>.3&&s.ground){over++;(who??=[]).push([p.a.i,p.leg.k,p.leg.clip,d,s.p.y-p.ground])}}}
  return {over,inside,top,who:who?.filter((v,i)=>i%10===0),ok:!over&&inside<20&&top<1.7}},
 block:()=>{at(300);put(105,-232);const st={};let near=9;step(1500,()=>{for(const p of S.people){if(!p.px||p.leg.k==='aboard')continue;const d=Math.hypot(p.px-s.p.x,p.pz-s.p.z);near=Math.min(near,d);if(d<3&&p.stop)st[p.a.i]=(st[p.a.i]||0)+1/30}})
  const most=Math.max(...Object.values(st)),moved=Math.hypot(s.p.x-105,s.p.z+232);return {near,most,moved,lag:Math.max(...S.people.map(p=>p.lag)),ok:near>.45&&most>3&&most<25&&moved<.3}},
 take:()=>{at(200);step(2);const k=S.ricks.find(k=>k.leg.k==='move'&&!k.gone&&k.o.v>1),b=n=>[k.px+n*Math.sin(k.yaw)+1.6*Math.cos(k.yaw),k.pz+n*Math.cos(k.yaw)-1.6*Math.sin(k.yaw),k.py+.1]
  put(...b(3));step(2);S.lanes.stop(k);step(40);const held=k.stop;put(...b(0));step(20);const got=c.life.tasks.list.map(l=>l.id).includes('take')&&S.lanes.take(k);step(330);const on=s.riding,a=s.p.clone();go(0,1);step(180);go(0,0)
  return {held,got,on,rode:s.p.distanceTo(a),puller:S.strays.length,foot:k.rider.onfoot,ok:held&&got&&on&&S.strays.length===1&&s.p.distanceTo(a)>3}},
 // They get out of the way by themselves; here one does not see him.
 crash:()=>{const T=G.ph.transport,runs=[],D=G.ph.danger,see=D.threat;D.threat=()=>null;for(const [i,turn] of [[0,1.571],[1,1.571],[2,3.1416]]){at(200+i);step(2);const all=S.ricks.filter(k=>k.leg.k==='move'&&!k.gone&&!k.taken&&k.o.v>1&&k.leg.t1-S.second>14);for(const k of all){const yaw=k.yaw+turn,f=[Math.sin(yaw),Math.cos(yaw)]
   put(k.px-f[0]*5.5+1.1*f[1],k.pz-f[1]*5.5-1.1*f[0],k.py+.1);step(1);T.deliver('rickshaw',{x:k.px-f[0]*5.5,y:k.py+.04,z:k.pz-f[1]*5.5},yaw);let n=0;while(!(s.riding&&T.ride.metrics.state==='ride')&&n++<260){k.halt=1e9;step()}
   if(!s.riding){k.halt=0;continue} // A fence or a tree stood there.
   const cart=T.cart.body;for(let j=0;j<3;j++){cart.setLinvel({x:f[0]*5,y:0,z:f[1]*5},true);step()}go(0,1);n=0;while(!k.knock&&n++<90)step();go(0,0);if(!k.knock&&Math.hypot(cart.translation().x-k.px,cart.translation().z-k.pz)>1.6&&all.indexOf(k)<all.length-1){k.halt=0;if(s.riding){T.ride.toggle();step(200)}s.fall=0;step(60);continue} // Something else held him up on the way.
   const a=cart.translation(),b=[k.px,k.pz],force=k.knock?.force||0;let rise=0;k.halt=0
   step(75,()=>{rise=Math.max(rise,cart.translation().y-k.py)});const e=cart.translation();runs.push({force,mine:Math.hypot(e.x-a.x,e.z-a.z),his:Math.hypot(k.px-b[0],k.pz-b[1]),rise,riding:s.riding});if(s.riding){T.ride.toggle();step(200)}s.fall=0;step(60);break}}
  D.threat=see;return {runs,ok:runs.length===3&&runs.every(r=>r.force>.5&&r.mine<5&&r.his>.2&&r.rise<.4&&r.riding)}},
 over:()=>{at(200);step(2);const k=S.ricks.filter(k=>k.leg.k==='move'&&!k.gone&&k.o.v>1&&k.rider.leg.k==='aboard'&&k.leg.t1-S.second>14)[1],u=k.rider;put(k.px+5,k.pz,k.py+.1);S.lanes.tip(k,1);let sat=0;step(45);const down=[u.sat,u.py-k.py,Math.hypot(u.px-k.px,u.pz-k.pz)],V=s.p.constructor,M=S.lanes.tilted(k),top=new V(k.px,k.py+1.8,k.pz).applyMatrix4(M),fell=(top.x-k.px)*(u.px-k.px)+(top.z-k.pz)*(u.pz-k.pz);let ridden=0;step(120,()=>{sat=Math.max(sat,u.sat);for(const q of S.ricks)if(q!==k&&!q.gone){const x=u.px-q.px,z=u.pz-q.pz,a=x*Math.sin(q.yaw)+z*Math.cos(q.yaw),b=x*Math.cos(q.yaw)-z*Math.sin(q.yaw);if(Math.abs(b)<.5&&a>-.9&&a<.9)ridden++}});for(let i=0;i<200&&k.over;i++)step();step(20)
  return {down,fell,ridden,sat,up:!k.over,back:u.sat,ok:fell<0&&!ridden&&down[0]<.05&&down[1]<.4&&down[2]>1&&sat<.05&&!k.over&&u.sat===1}},
 // Girls and the women who teach are struck at: they run, not one stands up to him.
 meek:()=>{const lady=p=>p.a.kind==='girl'||!!p.a.teacher&&['02','04'].includes(p.a.look),runs={girl:0,teacher:0},bad=[];let tried=0
  for(const [kind,t] of [['girl',565],['girl',470],['teacher',470],['teacher',565],['teacher',300]]){at(t);step(2);const l=S.people.filter(p=>lady(p)&&!!p.a.teacher===(kind==='teacher')&&p.px===p.px&&S.mind.free(p)&&!p.act&&p.o.y!==p.o.y).slice(0,3)
   for(const p of l){const V=s.p.constructor,free=[[0,-1],[0,1],[1,0],[-1,0]].find(([x,z])=>G.ph.standing({x:p.px+x,y:p.ground,z:p.pz+z})&&!G.ph.cast(new V(p.px,p.py+1.18,p.pz),new V(x,0,z),1.2))||[0,-1];put(p.px+free[0],p.pz+free[1],p.py+.1);step(1);const d=S.mind.ahead(3,-1,q=>q===p);if(!d||p.act)continue;s.angle=Math.atan2(d.x,d.z);if(S.mind.ahead(1.35)?.p!==p)continue;tried++;if(p.a.teacher)step(36,i=>{if(i%9===0&&!p.fray)c.act('punch')});else S.mind.blow('punch');let ran=false;step(150,()=>{const k=p.act?.k;ran||=k==='flee'||!!p.foe?.away;if(p.foe?.angry>0||p.foe?.strike)bad.push([p.a.i,'angry']);for(const q of S.people)if(lady(q)&&['fight','tell','laugh'].includes(q.act?.k))bad.push([q.a.i,q.act.k])});if(ran)runs[kind]++;put(105,-150);step(200)}}
  return {tried,runs,bad:bad.length,what:[...new Set(bad.map(b=>b.join()+' '+S.people.find(q=>q.a.i===b[0]&&lady(q))?.a.look))],ok:runs.girl>0&&runs.teacher>0&&runs.girl+runs.teacher===tried&&!bad.length}},
 quarrel:()=>{at(565);step(2);const f=S.people.filter(p=>p.nature==='fighter'),p=f.find(p=>S.mind.free(p)&&p.o.y!==p.o.y);put(p.px+1.2,p.pz,p.py+.1);step(4);const h=s.health,A=S.mind.begin(p,'fight',{long:14});step(300);const lost=h-s.health
  for(let i=0;i<8;i++){const a=S.mind.ahead(3,-1,q=>q===p);if(a)s.angle=Math.atan2(a.x,a.z);c.act('punch');step(25)}const ran=['flee','back'].includes(p.act?.k)||!p.act
  put(105,-150);step(900);const left=S.people.filter(p=>p.act).length;return {fighters:f.length,girls:f.filter(p=>p.kind!=='boy').length,lost,ran,left,ok:!!A&&f.length===3&&lost>0&&lost<25&&ran&&!left}},
}
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[]
async function measure(name){
 const page=await browser.newPage({viewport:{width:320,height:240}});page.setDefaultTimeout(400000);page.on('pageerror',e=>bad.push(e.message))
 await page.goto(url+'?play&capture&noopening&logic&transport=roadster&motion&drive',{timeout:120000});await page.waitForFunction(()=>window.test?.game?.school?.ready)
 const r=await page.evaluate(code=>{const G=test.game,S=G.school,s=G.s,c=G.c,up=G.update.bind(G);test.draw=()=>{};G.update=()=>{}
  const step=(n=1,f)=>{for(let i=0;i<n;i++){S.set(S.second+1/30);f?.(i);up(1/30,true)}},at=t=>{S.set(t);up(1/30,true)},put=(x,z,y=2.2)=>{s.p.set(x,y,z);G.ph.place()},go=(x,y,run=false)=>Object.assign(c.input,{x,y,run})
  return new Function('G','S','s','c','step','at','put','go','return ('+code+')()')(G,S,s,c,step,at,put,go)},groups[name].toString())
 console.log(name.padEnd(8),JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(2):v));if(!r.ok)bad.push(name);await page.close()
}
await Promise.all((only?[only]:Object.keys(groups)).map(measure));await browser.close();assert.deepEqual(bad,[]);console.log('people ok')

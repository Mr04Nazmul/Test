// What goes through the heads of those who are there when something happens to
// him: the police run after him, lay hands on him, lead him through the village
// and drive off with him. Nobody just stands there. Each one makes up his own
// mind from who he is (a man, a woman, a child; bold or timid), from what he
// remembers of him (memory.js), from what he is doing at the moment and from
// how near it is: he comes to look, accuses him, puts in a word for him, bears
// witness, whispers with his neighbour, keeps his distance, or only looks up from
// his work. He finds himself a place to stand: where there is room, where he sees
// something, not on top of anybody else, not in the way of the police and not
// before a car. When it is over they talk about it for a while and go back to work.
import {Vector3 as V} from 'three'
import {onRoad} from './school/plan.js'
import {register} from './said.js'
const {sin,cos,atan2,hypot,min,max,abs,PI,floor}=Math,any=a=>a[floor(Math.random()*a.length)]
export const TALK={
 angry:['ভালো হইছে স্যার! আমারেও মারছিল এই লোক!','কত কইছিলাম, একদিন ধরা খাবি!','স্যার, এরে আর ছাইড়েন না!','এইবার বুঝবি মারামারি কী জিনিস!','লজ্জা করে না? মানুষের গায়ে হাত তুলস!'],
 relief:['আল্লাহ বাঁচাইছে, লোকটারে ধরছে!','এইবার একটু শান্তিতে চলাফেরা করতে পারমু।','এই লোকটার ডরে আমি ঘর থেইকা বাইর হই নাই!'],
 friend:['স্যার, মানুষটা খারাপ না, একটু দেখেন!','কী হইছে স্যার? ওরে তো আমি চিনি!','চিন্তা কইরেন না ভাই, আমি থানায় আসতেছি।','ও আমার অনেক উপকার করছে স্যার, মাফ কইরা দেন!'],
 witness:['আমি নিজের চোখে দেখছি স্যার, এই লোকই মারছে!','এই লোকটাই স্যার! আমি সাক্ষী দিমু।','কতগুলা মানুষরে মারছে, আমি গুইনা রাখছি স্যার!'],
 curious:['কী হইছে ভাই? পুলিশ কেন?','কারে ধরছে? দেখি দেখি!','পুলিশ ধরছে! ভালো হইছে।','ওরে বাবা, একেবারে হাতকড়া!','এই লোকটা আবার কী করল?','দেখছেন? পুলিশ আইলে আর রক্ষা নাই।'],
 whisper:['চেহারা দেইখা তো ভালো মানুষই মনে হয়!','শুনছি, মেলা মানুষরে মারছে!','আস্তে কথা কন, পুলিশ শুনব!','কইছিলাম না, লোকটার মতিগতি ভালো না!','থানা-পুলিশের ঝামেলায় যাইয়েন না।','জামিন পাইতে মেলা টাকা লাগব।'],
 sad:['আহারে, কার পোলা জানি!','এই বয়সে এই কাম! বাপ-মা কী কইব?','দেইখা খারাপই লাগতেছে।','আল্লাহ হেদায়েত দেক পোলাডারে।'],
 child:['পুলিশ! পুলিশ! ভাইয়ারে ধরছে!','দেখ দেখ, হাতকড়া লাগাইছে!','ভাইয়া কি এখন জেলে যাইব?'],
 step:['সরেন সরেন, পুলিশ আইতেছে!','ওই দেখেন, পুলিশ দৌড়াইতেছে!','ধরেন ধরেন! ওই যে পালাইতেছে!'],
 tell:['স্যার, ওই দিকে গেছে!','ওইখানে লুকাইছে স্যার!'],
 cover:['না স্যার, কাউরে তো দেখি নাই।'],
 after:['নিয়া গেল! থানায় এখন ভালো কইরা বুঝাইব।','চলেন চলেন, তামাশা শেষ, কামে যাই।','আল্লাহ মাফ করুক, কী দিন আইলো!','খারাপ কাম করলে এমনই হয়।','বাড়ি গিয়া সবাইরে কইতে হইব!'],
 shop:['আমার দোকানের সামনে এই কাণ্ড!','কাস্টমার সব ভাগব এইবার!'],
 crowd:['এই, ভিড় কইরেন না! রাস্তা ছাড়েন!'],
}
register(TALK)
// How near each kind comes, and whether he goes along when he is led away.
const PLACE={angry:[2.9,true],friend:[2.7,true],witness:[3.6,true],curious:[3.9,true],whisper:[5.4,false],sad:[5.0,false],relief:[6.6,false],child:[5.2,true],aside:[7,false]}
const CLIP={angry:['scold','watch'],friend:['talk','watch'],witness:['show','watch'],curious:['watch','talk'],whisper:['chat','watch'],sad:['idle','talk'],relief:['talk','idle'],child:['show','watch'],aside:['watch','idle']}
export function brain({s,ph,cam}){
 let clock=0,scene=null,ran=0,spoke=0,ordered=false,informed=-99
 // What has been said is not said again before everything else has been.
 const used=new Map(),pick=l=>{let old=1e9,best=[];for(const x of l){const t=used.get(x)??-1;if(t<old){old=t;best=[x]}else if(t===old)best.push(x)}const x=any(best);used.set(x,clock+.001);return x}
 const L=()=>ph.law?.state,minds=()=>scene?[...scene.minds.values()]:[]
 const seedOf=k=>{let h=7;for(const c of String(k))h=h*31+c.charCodeAt(0)|0;h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296}
 const gap=(x,z)=>hypot(x-s.p.x,z-s.p.z)
 // ---- what is going on ------------------------------------------------------------
 function look(){
  const st=L();if(!st)return
  const kind=s.custody==='held'&&st.stage==='held'&&s.p.z===s.p.z&&!inYard()?'held':s.custody==='ride'?'gone':!s.custody&&st.stage==='chase'?'chase':null
  if(!kind){if(scene&&scene.kind!=='gone'){scene.kind='gone';scene.since=clock}else if(scene&&clock-scene.since>16)scene=null;return}
  if(!scene||kind==='chase'&&scene.kind==='gone'){scene={kind,since:clock,minds:new Map(),back:0};ordered=false}
  if(scene.kind!==kind){scene.kind=kind;scene.since=clock
   // From the chase to the arrest everybody thinks again.
   if(kind==='held')for(const [k,m] of scene.minds)if(!m.live)scene.minds.delete(k);else if(m.role==='aside'||m.role==='look')rethink(m)}
  if(kind==='gone'){const a=st.car?.ai;if(!scene.at)scene.at={x:s.p.x,z:s.p.z};scene.eye=a&&hypot(a.at.x-scene.at.x,a.at.z-scene.at.z)<70?{x:a.at.x,z:a.at.z}:scene.at}
  else{scene.at=null;scene.eye={x:s.p.x,z:s.p.z}}
 }
 const inYard=()=>abs(s.p.x-102)<7.6&&s.p.z>79&&s.p.z<96
 // Where they will take him from here: nobody stands in that way.
 function tail(){const a=L()?.car?.ai;if(!a)return null;return {x:a.at.x-sin(a.at.yaw)*4.4,z:a.at.z-cos(a.at.yaw)*4.4}}
 const off=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=max(0,min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1)));return hypot(px-ax-dx*t,pz-az-dz*t)}
 function inTheWay(x,z){
  const st=L();for(const a of st?.men||[])if(a.model&&!a.aboard){const p=a.body.translation();if(scene.kind==='chase'&&off(x,z,p.x,p.z,s.p.x,s.p.z)<1.8||hypot(p.x-x,p.z-z)<1.3)return true}
  if(scene.kind==='held'){const t=tail();if(t&&off(x,z,s.p.x,s.p.z,t.x,t.z)<1.5)return true;const w=st?.way;if(w)for(const q of w)if(hypot(q.x-x,q.z-z)<1.25)return true}
  return false
 }
 // ---- a place of his own -------------------------------------------------------------
 // Tried round about, beginning on the side he comes from: the best of them.
 const eye=new V(),dir=new V()
 function spot(m,x,y,z){
  const c=scene.eye,from=atan2(x-c.x,z-c.z),r0=PLACE[m.role][0]+scene.back+(m.seed-.5)*.9;let best=null,least=1e9
  for(const r of [r0,r0+1.2,r0+2.6])for(let i=0;i<13;i++){
   const t=from+(i%2?1:-1)*ceilHalf(i)*.34,X=c.x+sin(t)*r,Z=c.z+cos(t)*r
   if(ph.ways&&!ph.ways.free(X,Z,y)||inTheWay(X,Z)||ph.danger.over(X,y,Z,.45))continue
   let near=9;for(const o of scene.minds.values())if(o!==m&&o.live){const q=o.spot||o.pos;if(q)near=min(near,hypot(q.x-X,q.z-Z))}
   if(near<.72)continue
   // He wants to see, and he who looks at the picture wants to see him.
   const l=hypot(c.x-X,c.z-Z)||1;let cost=abs(i)*.16+hypot(X-x,Z-z)*.22+(near<1.1?.5:0)+(onRoad(X,Z)?.7:0)+(r-r0)*.5
    if(blocks(X,Z))cost+=4
   if(cost>=least)continue
   if(ph.cast(eye.set(X,y+1.5,Z),dir.set((c.x-X)/l,0,(c.z-Z)/l),max(.1,l-.7)))cost+=2.5
   if(cost<least){least=cost;best={x:X,z:Z}}
  }
  return best
 }
 // Right before the lens he would hide everything.
 const blocks=(x,z)=>scene.kind==='held'&&off(x,z,cam.position.x,cam.position.z,s.p.x,s.p.z)<.8
 const ceilHalf=i=>floor((i+1)/2)
 // ---- what he makes of it ----------------------------------------------------------------
 function rethink(m){m.role=choose(m);m.spot=null;m.next=0;m.said=0;m.t=-(.2+m.seed*.9)}
 function choose(m){
  const r=m.seed,w=ph.memory?.recall(m.p),bad=ph.memory?.bad(m.p)||0
  if(scene.kind==='chase')return m.sort==='man'&&r>.45?'look':'aside'
  if(m.sort==='child')return 'child'
  if(w?.[0]==='good')return 'friend'
  if(m.sort==='woman')return bad>2?'relief':r<.5?'whisper':'sad'
  if(bad>=4)return 'angry'
  if(bad===2)return r<.6?'witness':'curious'
  return r<.42?'curious':r<.68?'whisper':r<.84?'sad':'look'
 }
 function mind(p,sort,x,y,z,still){
  const id=ph.memory?.id(p)??p,had=scene.minds.get(id);if(had)return had
  const m={p,id,sort,seed:seedOf(id),t:0,live:false,said:0,pos:{x,z},spot:null,next:0,stuck:0};m.role=choose(m);if(still)m.role='look'
  m.t=-(.25+m.seed*.8+gap(x,z)*.05);scene.minds.set(id,m);return m
 }
 // What he does now: go there, or stand like that; nothing when he has had enough.
 function aim(m,x,y,z,dt){
  if(!scene||scene.minds.get(m.id)!==m){m.live=false;return null}
  m.live=true;m.pos.x=x;m.pos.z=z;m.t+=dt;const c=scene.eye,yaw=atan2(c.x-x,c.z-z)
  if(m.t<0)return {yaw,clip:'idle'}
  if(scene.kind==='gone'){
   // They look after the car, then at each other.
   const t=clock-scene.since;if(t>4+m.seed*8){m.live=false;return null}
   const n=t>1.6&&mate(m);return n?{yaw:atan2(n.pos.x-x,n.pos.z-z),clip:t%5<2.6===m.seed<.5?'talk':'idle'}:{yaw,clip:'watch'}
  }
  if(m.role==='look')return clock-scene.since>7+m.seed*5&&scene.kind!=='chase'||gap(x,z)>24?(m.live=false,null):{yaw,clip:'watch'}
  if(scene.kind==='chase'&&gap(x,z)>16){m.live=false;return null}
  const [,along]=PLACE[m.role],far=gap(x,z)
  if((m.next-=dt)<0){
   m.next=.9+m.seed*.7
   const shifts=!m.spot||along&&hypot(m.from.x-c.x,m.from.z-c.z)>2.3||inTheWay(m.spot.x,m.spot.z)||blocks(m.spot.x,m.spot.z)||far<1.9||m.back!==scene.back&&far<PLACE[m.role][0]+.6
   if(shifts&&far<30){const q=spot(m,x,y,z);m.from={...c};m.back=scene.back;if(q){m.spot=q;m.stuck=0}else m.spot??={x,z}}
  }
  if(m.spot){const l=hypot(m.spot.x-x,m.spot.z-z);if(l>(m.there?.7:.3)&&m.stuck<1.6){m.there=false;return {go:true,x:m.spot.x,z:m.spot.z,yaw,pace:l>5||m.role==='aside'||m.role==='child'?2.8:l>1.6?1.9:1.15}}m.there=true}
  const talks=s.voice?.talking(m.p)||s.voice?.talking(m.p.id),[a,b]=CLIP[m.role],beat=(m.t+m.seed*5)%7<2.8
  if(m.role==='whisper'){const n=mate(m);if(n&&(talks||beat))return {yaw:atan2(n.pos.x-x,n.pos.z-z),clip:a}}
  return {yaw,clip:talks||beat?a:b}
 }
 // The one who stands next to him.
 function mate(m){let best=null,d=3.4;for(const o of scene.minds.values())if(o!==m&&o.live){const l=hypot(o.pos.x-m.pos.x,o.pos.z-m.pos.z);if(l<d){d=l;best=o}}return best}
 // ---- the three kinds of people there are ----------------------------------------------------
 // Those of the village, who live by the day's plan.
 const BUSY=/^(cook|dishes|weed|cut|hoe|sow|load|steer|steady|loaded)$/
 function crowd(){
  const v=ph.village;if(!v?.ready)return;let n=minds().filter(m=>m.live&&m.role!=='look').length
  const l=v.people.filter(p=>!p.hid&&!p.down&&p.px===p.px&&p.px!==undefined&&gap(p.px,p.pz)<(scene.kind==='chase'?10:26)&&abs(s.p.y-(p.ground??s.p.y))<1.6).sort((a,b)=>gap(a.px,a.pz)-gap(b.px,b.pz))
  for(const p of l){
   const g=p.leg||{},id=ph.memory?.id(p);if(scene.minds.has(id)||g.pray||g.bed||g.bathing||g.wet||g.recite||g.sermon||g.listens||g.room&&gap(p.px,p.pz)>5)continue
   // On his way to the prayer, at the plough, at the stove, over his meal: a look is all.
   const sort=p.a.student?'child':p.a.role==='woman'?'woman':'man',r=seedOf(id),still=!!g.rig||BUSY.test(g.clip)||g.load||g.room||g.dress==='white'||(g.bench||g.counter)&&r>.5||n>=9
   if(!still&&(v.active?.size||0)>12)continue
   const m=mind(p,sort,p.px,p.ground,p.pz,still)
   if(m.role==='look'){m.live=false;if(!p.fray&&!p.astray)p.heed={t:-.2-m.seed*.8,long:3.5+m.seed*4,salam:false,far:22}}
   else{n++;m.live=true;v.join(p,m)}
  }
 }
 // Those at the school who are free to go.
 function pupils(){
  const o=s.school;if(!o?.ready||scene.kind!=='held')return
  // Those who sell there and those who wait on their rickshaws stay with what is theirs.
  for(const l of [o.sellers,o.ricks])for(const p of l||[])if(p.px===p.px&&!p.act&&!p.taken&&(p.a?.seller?p.here:p.rider)&&gap(p.px,p.pz)<14){const m=mind(p,'man',p.px,p.py,p.pz,true);m.pos.x=p.px;m.pos.z=p.pz;m.t+=.35;m.stays=true}
  let n=minds().filter(m=>m.school&&m.live).length
  for(const p of o.people)if(n<5&&p.px===p.px&&!p.act&&gap(p.px,p.pz)<15&&o.mind.free(p)&&p.leg?.k!=='aboard'&&!scene.minds.has(ph.memory?.id(p))&&abs(s.p.y-(p.ground??p.py??s.p.y))<1.2){
   const m=mind(p,p.a.teacher?['02','04'].includes(p.a.look)?'woman':'man':'child',p.px,p.py,p.pz,false);m.school=true;if(m.role!=='look'&&o.mind.begin(p,'gawk',{m})){m.live=true;n++}}
 }
 // Those with a skeleton of their own; asked by temper.js every step.
 function resident(a,p,range,dt){
  if(!scene||range>(scene.kind==='chase'?11:21)&&!scene.minds.get(a.id)?.live)return null
  const y=p.y-a.h/2;if(abs(y-s.p.y)>1.8)return null
  const t=ph.temper;if(scene.kind==='held'&&a.fearful>t.clock)a.fearful=0
  const m=mind(a,a.meek?'child':t.lady(a)?'woman':'man',p.x,y,p.z,!!a.acting?.id&&a.acting.id!=='phone'&&seedOf(a.id)>.4)
  if(m.over)return null
  const q=aim(m,p.x,y,p.z,dt);if(!q){m.over=true;return null}
  a.wave=0;a.pause=0;if(m.role==='angry'&&!q.go&&q.clip==='scold')a.point=min(.95,(a.point||0)+dt*4)
  if(q.go){const w=t.go(a,p,q.x,q.z,dt,q.pace,.3);if(w){m.stuck=w.go?0:m.stuck+dt;return w}m.stuck=2}
  return {yaw:q.yaw,face:false,go:false,dx:0,dz:0,free:false}
 }
 // ---- what is said, one after the other ------------------------------------------------------------
 const heard=m=>m.school||m.stays||m.p.par||m.p.crowd===undefined&&m.p.a?s.school?.mind?.say(m.p,m.line,3):ph.temper.say(m.p,m.line,3)
 function speak(){
  if(clock-spoke<(scene.kind==='gone'?2.3:2)||s.voice?.talking?.('me'))return
  const l=minds().filter(m=>(m.live||m.role==='look'&&scene.kind==='held')&&(m.t>.2||m.role==='look'&&!m.stays&&clock-scene.since>2)&&gap(m.pos.x,m.pos.z)<(scene.kind==='gone'?1e3:12)&&m.said<(m.role==='look'?1:2)&&!(m.quiet>clock))
  if(!l.length)return
  const rank={angry:0,friend:0,witness:1,child:2,curious:2,whisper:3,sad:3,relief:2,look:4,aside:1},order=l.sort((a,b)=>a.said-b.said||rank[a.role]-rank[b.role]||a.seed-b.seed)
  if(scene.kind==='gone'){if((scene.words||0)>2)return;const m=order.find(m=>m.sort!=='child');if(m){m.line=pick(TALK.after);if(heard(m))scene.words=(scene.words||0)+1;m.said++;spoke=clock}return}
  if(scene.kind==='chase'){if((scene.cries||0)>1||clock-scene.since>25)return;const m=order.find(m=>m.sort!=='child');if(m){m.line=m.sort==='woman'?TALK.step[1]:pick(TALK.step);if(heard(m))scene.cries=(scene.cries||0)+1;m.said++;spoke=clock+3}return}
  const m=order[0],k=TALK[m.role]||TALK[m.sort==='woman'?'sad':'curious'];m.line=pick(k);m.said++;m.quiet=clock+7;if(heard(m))spoke=clock
 }
 // Lost to their eyes, the police ask those who stand about; and he who saw
 // where he went tells them, unless he owes him something.
 function inform(){
  const st=L();if(scene?.kind!=='chase'||!(st.hidden>2.5)||clock-informed<14)return
  for(const p of ph.village?.people||[]){
   if(p.hid||p.down||p.a.role==='woman'||p.a.student||p.px===undefined||p.leg?.pray||p.leg?.bed||p.leg?.room)continue
   const d=gap(p.px,p.pz);if(d>20||d<2.5||!st.men.some(a=>a.model&&!a.fall&&hypot(a.body.translation().x-p.px,a.body.translation().z-p.pz)<11))continue
   if(ph.cast(eye.set(p.px,p.py+1.5,p.pz),dir.set((s.p.x-p.px)/d,0,(s.p.z-p.pz)/d),max(.1,d-.5)))continue
   informed=clock;const good=ph.memory?.recall(p)?.[0]==='good',bad=ph.memory?.bad(p)||0,r=seedOf(p.a.id)
   if(good){s.school.mind.say(p,TALK.cover[0],3);return}
   if(bad<2&&r>.55)return
   if(!p.fray)p.heed={t:0,long:4,salam:false,far:24};s.school.mind.say(p,pick(TALK.tell),3)
   st.last_={x:s.p.x,z:s.p.z};for(const a of st.men)if(a.task?.k==='chase'){a.task.there=false;a.task.seek=0;a.task.goal=null};out.told++;return
  }
 }
 const out={told:0,resident,aim,TALK,get scene(){return scene},spot,
  // The nearest shopkeeper looks up from his counter.
  shop(b){if(scene?.kind!=='held')return null;const e=b.matrix.elements,d=gap(e[12],e[14]);if(d>12||scene.shops?.has(b.id))return null;(scene.shops??=new Set()).add(b.id);return d<9&&scene.shops.size<2?pick(TALK.shop):true},
  tick(dt){
   clock+=dt;look();if(!scene)return
   if((ran-=dt)<0){ran=.35;if(scene.kind!=='gone'){crowd();pupils()}inform()
    // Too close: they are told to stand back, and do.
    if(scene.kind==='held'&&!ordered&&clock-scene.since>4&&minds().filter(m=>m.live&&gap(m.pos.x,m.pos.z)<4.6).length>2){const a=L().men[1]||L().men[0];if(a?.model&&ph.temper.say(a,TALK.crowd[0],2.8)){ordered=true;scene.back=1;spoke=clock+1}}}
   speak()
  }}
 return out
}

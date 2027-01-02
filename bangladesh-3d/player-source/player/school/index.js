import {skinnedLips} from '../lips.js'
import {showPupil} from '../face/mind.js'
// The school in the village: 150 students, 13 teachers and the rickshaw pullers,
// living through the day that plan.js lays out. Everybody has a place at every
// moment; only those near enough are drawn, and only the nearest have a body
// that one can bump into, step aside, brake, and wait when he stands in the way.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {loadCaptures} from '../body/captures.js'
import {homes,info} from '../../structures.js'
import trees from '../../grove.js'
import {roster} from './roster.js'
import {createStudent,colours,crowdHead} from './students.js'
import {library,frame,strike} from './poses.js'
import {crowd} from './crowd.js'
import {guises,guiseFor,shadeFor} from '../guise.js'
import {folkPoses,chores} from '../village/poses.js'
import {moves} from '../body/fight.js'
const blows=Object.fromEntries(Object.entries(moves).filter(([k,m])=>m.clip&&k!=='pound'&&k!=='stomp'))
import {falls} from '../runover.js'
import {boards,paintMany,BOARDS} from '../../transport/plates.js'
import {football,chase,BALL} from './play.js'
import {SELLERS,OPEN} from './sellers.js'
import {pose,round_} from './games.js'
import {toys} from './toys.js'
import {outfit} from './clothes.js'
import {nature,temper} from './nature.js'
import {ownWill} from './own.js'
import {traffic} from './traffic.js'
import {pass} from './pass.js'
import {televisions,enrol,plant,school,locate,find,at,clock,bangla,DAY,T as TIME,SCHOOL} from './plan.js'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,Y=new V(0,1,0),{sin,cos,abs,min,max,hypot,atan2,PI,floor}=Math
const diff=(a,b)=>atan2(sin(a-b),cos(a-b)),FOLDER='./characters/school/'
const SWING=1.75,ADULT=1.67/1.9
const CALLS={
 scold:['এত দেরি কেন? ৯টার আগে আসতে হয় না?','আবার দেরি! কাল থেকে সময়মতো আসবা','ক্লাস শুরু হয়ে গেছে, কোথায় ছিলা এতক্ষণ?','ঘণ্টা কখন পড়ছে, শোনো নাই?'],
 sorry:['সরি স্যার, আর হবে না','স্যার, রিকশা পাই নাই','স্যার, ঘুম থেকে উঠতে দেরি হইছে','স্যার, সাইকেলের চেইন পড়ে গেছিল'],
 girls:['কালকে আমাদের বাসায় আসিস','অঙ্কটা বুঝছিস তুই?','চল, একসাথে বসি','তোর ওড়নাটা সুন্দর রে','আজকে কী টিফিন আনছিস?','আমরা তো এখন বান্ধবী!'],
 boys:['আজকে খেলা দেখবি না?','কালকে ব্যাট নিয়ে আসিস','হোমওয়ার্ক করছিস?','চল, নদীর পাড়ে যাই বিকালে','ধর ধর, ধরতে পারবি না!','কে গোল দিছে রে?'],
 // While they play: once in a while one of them calls something.
 play:{lattu:['দেখ দেখ, আমার লাট্টু ঘুরতেছে!','আমারটা এখনো পড়ে নাই!','এইবার আমার পালা'],marble:['লাগছে! মার্বেল আমার!','এক টিপেই লাগামু','দাগের বাইরে যাইস না'],iching:['ইচিং বিচিং চিচিং ছা, প্রজাপতি উড়ে যা!','আরেকটু উঁচা কর!','পার হইছি! পার হইছি!'],
  hoop:['কার চাকা আগে যায় দেখি!','সর সর, চাকা আইতাছে!'],khol:['আরো জোরে টান!','এইবার আমি বসমু!','শক্ত কইরা ধর!'],kite:['সুতা ছাড়, সুতা ছাড়!','দেখ, ঘুড়ি কত উপরে!','ভোকাট্টা!'],swim:['আয়, একসাথে ঝাঁপ দেই!','পানি কী ঠান্ডা রে!','কে বেশিক্ষণ ডুব দিয়া থাকতে পারে?'],
  boats:['আমার নৌকা আগে যাইব!','কাগজ আরেকটা দে','দেখ, নৌকা ভাসতেছে!'],mango:['পড়ছে! পড়ছে! আম পড়ছে!','লবণ-মরিচ আনছস?','ওই যে, ওই ডালে!'],fire:['ওই যে জোনাকি! ধর ধর!','আস্তে, উইড়া যাইব','আমার বোতলে পাঁচটা!'],tv:['গোল! গোল!','অ্যান্টেনাটা একটু ঘুরা','সর না, দেখা যায় না!']},
 goal:['গোওওওল!','গোল! গোল!'],bell:'ঢং ঢং ঢং! স্কুলের ঘণ্টা পড়ল',tiffin:'টিফিনের ঘণ্টা! সবাই মাঠে',back:'টিফিন শেষ, ক্লাসে ফেরার ঘণ্টা',close:'ছুটি! ছুটি! ছুটি!',
}
const any=a=>a[floor(Math.random()*a.length)]
export function schoolLife({scene,ph,s,cam,tell,now,height,road,sound,tier=1,renderer,residents}){
 const {world,R}=ph,out={ready:false,noise:[],people:[],ricks:[],sellers:[],strays:[],guests:[],mindClock:()=>clockTime,guest(a,kind){const p=Object.assign(person(a,kind),{lib:lib[kind],k:ADULT*(a.role==='woman'?.95:.97+.05*a.phase),half:.27,cloth:new T.Color().setHSL(a.i*.317%1,.32,.8)});p.nature='';dressUp(p);out.guests.push(p);return p},day:0,get second(){return t},bell:'',cost:{},
  // How loud the voices of a full school are at this hour.
  get hum(){return t<TIME.bell-120||t>TIME.close+50?0:t>TIME.tiffin&&t<TIME.back?1:.45}}
 let t=0,last=null,today=null,tomorrow=null,play,roll,lib,draw,parts,tones,base,match=null,tag=null,step=0,clockTime=0,said=0,busy=false,person
 const limits=[{near:7,close:8,far:80},{near:10,close:11,far:140},{near:22,close:16,far:150},{near:30,close:20,far:190},{near:40,close:26,far:230}][tier]
 // Everybody grown has a figure of his own among those of his body.
 const dressUp=p=>{if(p.guise===undefined){p.guise=guiseFor(p.kind,p.a.i);p.shade=shadeFor(p.a.i)}return p}
 // ---- loading, while he already walks about -------------------------------
 async function load(){
  const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder),get=n=>loader.loadAsync(FOLDER+n+'.glb')
  const kids=['boy','girl','b1','b2','b3','b4','b5','b6','g1','g2','g3','g4','g5','g6'],grown=['02','03','04','05','06']
  const pack=await loadCaptures(),[files,old,cyc,shade]=await Promise.all([Promise.all(kids.map(get)),Promise.all(grown.map(n=>get('adult-'+n))),get('cycles'),fetch(FOLDER+'tones.json').then(r=>r.json())])
  while(!info.RoomA)await new Promise(r=>setTimeout(r,120))
  base=Object.fromEntries(kids.map((k,i)=>[k,files[i]]));tones=shade
  plant(trees);const list=roster(150);roll=enrol(list,info);out.roll=roll
  const pause=()=>new Promise(r=>setTimeout(r,0));lib={}
  lib.boy=library(clone(base.boy.scene),pack,{cycle:.8,extra:falls});await pause();lib.girl=library(clone(base.girl.scene),pack,{girl:true,cycle:.8,extra:falls});await pause()
  for(const [i,n] of grown.entries()){lib[n]=library(clone(old[i].scene),pack,{adult:true,cycle:1/ADULT,blows:/3|5|6/.test(n)?blows:null,extra:/3|5|6/.test(n)?h=>({...folkPoses(h),...chores(h),...falls(h)}):h=>({...chores(h),...falls(h)})});await pause()}
  draw=crowd(scene,tier>0);parts={};play=toys(draw);out.toys=play
  const mesh=(g,n)=>{let m;g.scene.traverse(o=>{if(o.isMesh&&o.name===n)m=o});return m}
  const pair=(g,name,k,paint,limit,more)=>['2','3'].map((l,i)=>{const m=mesh(g,name+l);if(paint==='cloth')more={...more,drop:skinnedLips(m)};return draw.batch(m.geometry,m.material.map,k,limit,paint,{...more,face:!i&&k.id?String(+k.id):null,shadow:!i})})
  for(const k of ['boy','girl']){
   parts[k]=pair(base[k],k,lib[k],'skin',80,{wear:true})
   for(const b of ['pack','satchel','sling']){const m=mesh(base[k],b+'2');m.geometry.computeBoundingBox();parts[k+b]=draw.batch(m.geometry,m.material.map,lib[k],60,'dye',{shadow:false});parts[k+b].box=m.geometry.boundingBox}
   for(let i=1;i<7;i++){const id=k[0]+i;parts[id]=['2','3'].map((l,j)=>{const m=mesh(base[id],id+l);return draw.batch(crowdHead(m.geometry,k,lib[k].index,id),m.material.map,lib[k],18,'skin',{low:'.07',high:'.17',shadow:!j,face:j?null:id,drop:new T.Vector3(0,1,0)})})}
  }
  grown.forEach((n,i)=>{lib[n].id=n;parts[n]=pair(old[i],'a',lib[n],'cloth',n==='05'||n==='06'?60:30)})
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.18}),thing=(name,n,sh)=>draw.things(mesh(cyc,name).geometry,paint,n,sh)
  parts.frame=[thing('roadster_frame0',14),thing('roadster_frame1',80,false)];parts.fork=[thing('roadster_fork0',14),thing('roadster_fork1',80,false)];parts.crank=[thing('crank0',26),thing('crank1',130,false)]
  parts.rick=[thing('rickshaw_frame0',8),thing('rickshaw_frame1',50)];parts.plate=draw.things(boards(),paintMany(),50,false);parts.rfork=[thing('rickshaw_fork0',8),thing('rickshaw_fork1',50,false)];parts.wheel=[thing('wheel_src0',44),draw.things(simpleWheel(),paint,320,false)]
  parts.book=draw.things(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.8}),90,false)
  play.make()
  out.ball=new T.Mesh(new T.SphereGeometry(BALL,18,12),new T.MeshStandardMaterial({map:leather(),roughness:.6}));out.ball.castShadow=true;out.ball.visible=false;out.ball.userData.preserve=true;scene.add(out.ball)
  person=(a,kind)=>({a,kind,hint:0,lag:0,side:0,aside:0,held:0,offX:0,offZ:0,easeX:0,easeZ:0,yaw:null,clip:'idle',phase:a.phase??(a.i*.37%1),old:null,fade:1,o:{},v:0,sat:0,roll:0})
  out.people=[...roll.people.map(a=>Object.assign(person(a,a.kind),{lib:lib[a.kind],k:a.scale,tone:colours(a,tones),half:.24})),...roll.staff.map(a=>Object.assign(person(a,a.look),{lib:lib[a.look],k:ADULT,half:.27,cloth:new T.Color().setHSL(a.shade,.22,.78+.16*(a.shade*7%1))}))]
  out.ricks=roll.ricks.map(k=>Object.assign(person(k,k.i%2?'06':'05'),{lib:lib[k.i%2?'06':'05'],k:ADULT,half:.62,cloth:new T.Color().setHSL(k.i*.31%1,.3,.86)}))
  // The sellers stand at their stalls all day; at night they are at home.
  out.sellers=SELLERS.map((v,i)=>{const [x,z]=at(v.x,v.z);return Object.assign(person({i:i*7+3,seller:v,build:1},v.look),{lib:lib[v.look],k:ADULT,half:.27,px:x,pz:z,py:level(x,z),yaw:0,leg:{k:'stay',clip:v.clip},clip:v.clip,cloth:new T.Color().setHSL(v.shade,.25,.8),here:false})})
  parts.snack=draw.things(new T.ConeGeometry(.034,.13,8,1,true).rotateX(PI),new T.MeshStandardMaterial({color:0xe6dcc2,roughness:.9,side:T.DoubleSide}),40,false)
  const by=new Map([...out.people,...out.ricks].map(p=>[p.a,p]));out.of=a=>by.get(a);for(const k of out.ricks){k.rider=by.get(k.a.rider);k.rider.rick=k}
  for(const p of out.people)p.house=homes.find(h=>h.id===p.a.home.id)
  temper(out.people,out.ricks,out.sellers);for(const p of [...out.people,...out.ricks,...out.sellers])if(p.a.teacher||p.a.seller||p.kind==='05'||p.kind==='06')dressUp(p)
  // What the village's own people are made of too.
  if(renderer)out.guise=guises({scene,renderer,lib,adult:Object.fromEntries(grown.map((n,i)=>[n,old[i].scene])),tier,residents,cam,level})
  out.kit={lib,tones,adult:Object.fromEntries(grown.map((n,i)=>[n,old[i].scene])),kids:base}
  t=now();last=t;today=school(roll,out.day);out.today=today;roster2();out.ready=true
 }
 function roster2(){for(const p of [...out.people,...out.ricks]){p.legs=today.plan.get(p.a);p.hint=0;p.lag=0;p.side=p.aside=0;p.wait=0;p.act=null}lanes.reset();match=tag=null;out.match=out.tag=null;out.schedule=window_()}
 // The time between the last one's arrival and the first one's leaving.
 function window_(){const g={};for(const p of out.people)for(const l of p.legs)if(l.game&&!l.set){const w=g[l.game]??={from:0,to:1e9};w.from=max(w.from,l.t0);w.to=min(w.to,l.t1)}return g}
 // ---- heights --------------------------------------------------------------
 const seen=new Map()
 function level(x,z,near){
  if(near){const h=ph.floor({x,y:2.3,z,clone(){return new V(x,2.3,z)}},.6,1.6);if(h)return h.y}
  const k=floor(x*2)*4096+floor(z*2);let y=seen.get(k);if(y===undefined){if(seen.size>30000)seen.clear();y=max(height(x,z),road(x,z));seen.set(k,y)}return y
 }
 // ---- who is there, second by second ---------------------------------------
 const me={x:0,z:0,y:0,vx:0,vz:0,on:false},was=new V(NaN),grid=new Map(),hits=[]
 const mind=nature({out,me,s,ph,cam,level:(x,z)=>level(x,z),now:()=>clockTime,sound}),lanes=traffic({out,me,s,ph,mind,level:(x,z)=>level(x,z),now:()=>clockTime,person:(a,k)=>person(a,k)});out.lanes=lanes;out.mind=mind;const own=out.own=ownWill({out,ph,s,me,now:()=>clockTime,mind,lanes,level:(x,z)=>level(x,z)})
 function carrier(k){const x=k.px??k.o.x,z=k.pz??k.o.z,yaw=k.yaw??k.o.yaw;return [x-1.2*sin(yaw),z-1.2*cos(yaw),(k.o.y===k.o.y?k.o.y:level(x,z))+.81,yaw]}
 function where(p,dt){
  const T1=t-p.lag,i=p.hint=find(p.legs,max(0,T1),p.hint),g=p.legs[i];p.leg=g;p.T=T1
  locate(g,T1,p.o,p.rick&&(g.k==='aboard'||g.climb)?carrier(p.rick):null);return g
 }
 // Those on wheels look where they go (pass.js).
 const about_=[]
 function wheel(p,dt){
  if(p.held>6){p.loose=clockTime+2.5+p.a.i%3;p.held=0}
  const loose=p.loose>clockTime;about_.length=0
  const y=p.ground??me.y,add=(x,z,r,vx=0,vz=0,him=false)=>{if(hypot(x-p.px,z-p.pz)<15)about_.push({x,z,r,vx,vz,him,still:hypot(vx,vz)<.3})}
  const cx=floor(p.px/2),cz=floor(p.pz/2);if(!loose)for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(const q of grid.get((cx+i)*8192+cz+j)||[]){
   if(q===p||q===p.rick||q.rider===p||abs((q.ground??y)-y)>1||q.px!==q.px)continue
   const v=q.stop||q.act?.still||q.leg.k!=='move'?0:q.o.v||0,fx=sin(q.yaw||0),fz=cos(q.yaw||0),big=!!q.rider,wh=q.leg.clip==='ride'
   // A cycle and a rickshaw are longer than they are wide.
   if(wh||big)for(const e of big?[.45,-.35,-1]:[.5,-.4])add(q.px+e*fx,q.pz+e*fz,big?.55:.25,v*fx,v*fz)
   else add(q.px,q.pz,.24,v*fx,v*fz)
  }
  const him=me.on&&abs(me.y-y)<1.2;if(him&&!me.wheels)add(me.x,me.z,me.wide,me.speed>.5?me.vx:0,me.speed>.5?me.vz:0,true)
  const cars=ph.danger.list.filter(c=>abs(c.y-y)<1.6&&hypot(c.x-p.px,c.z-p.pz)<16)
  // What of his stands about and is in no list of vehicles that move.
  for(const o of lanes.things())if(!cars.some(c=>hypot(c.x-o.x,c.z-o.z)<1))add(o.x,o.z,.7)
  const act=pass(p,dt,about_,cars),stop=act.stop||p.halt>clockTime||!!p.bumped;p.bumped=false
  if(act.him&&(act.stop||act.slow<.7)){p.wait+=dt;if(p.wait>.6)mind.blocked(p)}else if(!act.him)p.wait=max(0,p.wait-dt*.5)
  if(stop)p.veer=T.MathUtils.damp(p.veer||0,0,5,dt)
  p.held=stop?p.held+dt:max(0,p.held-dt*2);p.stop=stop
  if(stop)p.lag+=dt;else if(act.slow<1)p.lag+=dt*(1-act.slow);else if(p.lag>0)p.lag=max(0,p.lag-dt*.32)
 }
 // Blocked by him, by another in front, or free to go?
 function heed(p,dt,near){
  const o=p.o,g=p.leg,wheels=g.clip==='ride',fx=sin(o.yaw),fz=cos(o.yaw),tight=o.y===o.y
  // Held up for long, one says sorry and squeezes past.
  // Something big comes: over to the edge of the road, and wait there.
  // Unless he has been told to stop, or has been run into: then he stays.
  if(p.yield&&p.yield.until>clockTime&&!(p.halt>clockTime)){
   const y=p.yield,lim=T.MathUtils.clamp(y.side,-3.4,3.4);if(!y.cross){
    // Wheels do not go sideways: he steers over while they roll.
    const most=(.15+.5*(o.v||0))*dt,d=T.MathUtils.clamp(lim-p.side,-most,most);p.side=p.aside=p.side+d;p.stop=abs(lim-p.side)<.3
    p.veer=T.MathUtils.damp(p.veer||0,p.stop?0:T.MathUtils.clamp(atan2(d/dt,max(o.v||0,.6)),-.55,.55),12,dt);if(p.stop)p.lag+=dt}
   p.way=null
   return
  }
  if(wheels&&near&&g.k==='move'&&g.path)return wheel(p,dt)
  p.way=null
  if(p.veer)p.veer=abs(p.veer)<.004?0:T.MathUtils.damp(p.veer,0,5,dt)
  // Two on cycles in one place would each wait for the other for ever, and all
  // the rest behind them: after a while one simply rides on.
  if(wheels&&p.held>9&&!(p.wait>.2)){p.loose=clockTime+3+p.a.i%4;p.held=0}
  const loose=wheels&&p.loose>clockTime,patient=p.held<(wheels?6:2.2);let stop=p.halt>clockTime||p.bumped,want=0,held=false
  if(near&&g.k==='move'&&o.v>.05){
   const X=o.x+fz*p.side,Z=o.z-fx*p.side,look=wheels?1.6+o.v*.75:1.5
   const see=(x,z,r,same,him)=>{
    const dx=x-X,dz=z-Z,ahead=dx*fx+dz*fz,lat=dx*fz-dz*fx,room=r+p.half
    if(ahead<-.15||ahead>look+r||abs(lat)>room+.12)return
    // Right in front of somebody he stops them; they wait before going round.
    if(him&&me.speed<2.6&&abs(lat)<room*.8){
     const limit=wheels?7:4.5;if(p.wait>limit&&me.speed>.35&&abs(lat)<.35&&ahead<1.3)p.wait=limit-2
     if(p.wait<limit){if(ahead<(wheels?look*.8:r+p.half+.5)){stop=held=true}return}
    }
    // Step to the side with more room, unless walls leave none.
    const go=lat>0?-(room-lat)-.12:room+lat+.12,reach=tight?.32:wheels?him?1.1:.45:him?1.1:.8
    if(abs(p.side+go)<=reach){want=go;if(wheels&&him&&ahead<look*.6)stop=stop||ahead<r+1.15}
    else if(ahead<(wheels?look*.72:r+p.half+.28)){if(same==='queue'||same!==false&&patient)stop=true;else if(!patient)want=T.MathUtils.clamp(go,-reach-p.side,reach-p.side)}
   }
   const cx=floor(o.x/2),cz=floor(o.z/2)
   const wide=wheels?2:1;for(let i=-wide;i<=wide;i++)for(let j=-wide;j<=wide;j++)for(const q of grid.get((cx+i)*8192+cz+j)||[]){
    if(q===p||q===p.rick||q.rider===p||abs((q.ground??0)-(p.ground??0))>1||q.o.yaw===undefined)continue
    const along=fx*sin(q.o.yaw)+fz*cos(q.o.yaw)
    // One lies on the road and its people stand by it: wait until it is up.
    if(wheels&&q.over&&along>.5){const dx=q.px-X,dz=q.pz-Z,f=dx*fx+dz*fz;if(abs(dx*fz-dz*fx)<2.2&&f>.9&&f<5){stop=true;continue}}
    // On wheels one behind the other, never two in one place.
    if(loose&&q.leg.clip==='ride')continue
    if(wheels&&q.leg.clip==='ride'&&along>.5&&q.leg.k==='move'){const big=p.rider||q.rider, dx=q.px-X,dz=q.pz-Z,f=dx*fx+dz*fz;if(abs(dx*fz-dz*fx)<(big?1:.42)&&f<(big?3.2:1.9)&&(f>.4||f>-.4&&q.a.i<p.a.i)){stop=true;continue}}
    see(q.px,q.pz,q.half*(wheels&&q.stop?1.25:.8),wheels&&along>.5&&(q.stop||q.halt>clockTime||q.over)&&(q.leg.clip==='ride')&&((q.px-X)*fx+(q.pz-Z)*fz>.4||q.a.i<p.a.i)?'queue':along>.3&&q.leg.k==='move'&&q.o.v>.05&&(q.o.v<=o.v+.01||q.a.i<p.a.i)&&!wheels?true:false,false)
   }
   const other=want;want=0;if(me.on&&abs(me.y-(tight?o.y:p.ground??me.y))<1.2)see(me.x,me.z,me.wide,true,true)
   if(!want)want=other // he comes first
   if(wheels)for(const o of lanes.things())see(o.x,o.z,.7,true,false)
   if(held){p.wait+=dt;if(p.wait>.9)mind.blocked(p)}else if(hypot(me.x-X,me.z-Z)>3.5)p.wait=0
  }
  p.bumped=false;p.held=stop?p.held+dt:patient?max(0,p.held-dt*2):p.held+dt>(wheels?7.5:4.5)?0:p.held+dt
  p.stop=stop;if(stop)p.lag+=dt;else if(p.lag>0)p.lag=p.dist>90&&p.lag>8?0:max(0,p.lag-dt*(p.dist<45?.32:1))
  const seen=near||p.dist<55
  if(seen&&g.k==='move'&&!wheels){ // never one inside the other, as far as one can tell them apart
   const apart=(x,z,r,k)=>{const dx=p.px-x,dz=p.pz-z,d=hypot(dx,dz);if(d<r&&p.px===p.px){const lat=dx*fz-dz*fx,push=(r-d)*k*dt*(abs(lat)<.02?(p.a.i%2?1:-1):lat>0?1:-1),lim=tight?.36:1;p.side=T.MathUtils.clamp(p.side+push,-lim,lim)}}
   if(me.on&&abs(me.y-(p.ground??me.y))<1.2)apart(me.x,me.z,me.wide+.36,14)
   const cx=floor(p.px/2),cz=floor(p.pz/2);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of grid.get((cx+i)*8192+cz+j)||[])if(q!==p&&!q.rider&&abs((q.ground??0)-(p.ground??0))<1){apart(q.px,q.pz,.42,5);if(q.a.i<p.a.i&&hypot(q.px-p.px,q.pz-p.pz)<.36&&fx*sin(q.yaw)+fz*cos(q.yaw)>.5)p.lag+=dt*.6}
  }
  // Each has his own line to walk on, all to the left, so that those who come
  // and those who go do not walk through each other.
  const line=seen&&g.k==='move'&&!wheels&&g.path?.length>3?max(0,min(1,o.d/1.3,(g.path.length-o.d)/1.3))*(tight?.05+.21*(p.a.i*.618%1):.08+.5*(p.a.i*.618%1)):0
  const aim=stop?p.side:near&&want?p.side+want:line;p.aside=T.MathUtils.damp(p.aside,aim,want?7:2.4,dt);p.side=T.MathUtils.damp(p.side,p.aside,9,dt)
 }
 // ---- the games ------------------------------------------------------------
 function games(dt){
  const w=out.schedule,close=hypot(me.x-SCHOOL.x,me.z-(SCHOOL.z+35))<130
  const live=(w?.from+1.5<t&&t<w.to)
  const start=(q,make)=>q&&q.from+1.5<t&&t<q.to&&close?make():null
  match=match&&w.ball&&t<w.ball.to+30&&t>w.ball.from?match:start(w?.ball,()=>football(out.day*17+3));tag=tag&&w.chase&&t<w.chase.to+30&&t>w.chase.from?tag:start(w?.chase,()=>chase(10,out.day*13+5));out.match=match;out.tag=tag
  if(!match&&!tag){out.ball.visible=false;step=0;return}
  step=min(.12,step+dt);const human=me.on?{x:me.x-SCHOOL.x,z:me.z-SCHOOL.z,vx:me.vx,vz:me.vz,y:me.y-2.05}:null
  while(step>=1/60){
   step-=1/60
   if(match){match.over=t>w.ball.to-13;match.step(1/60,human);for(const e of match.events){if(e==='goal'){out.cheer=clockTime+3;if(hypot(me.x-SCHOOL.x,me.z-SCHOOL.z-44)<45){const [a,b]=match.score;const cry=any(CALLS.goal);s.voice?.say('goal','b',cry,()=>({x:SCHOOL.x,y:3,z:SCHOOL.z+44}));tell(cry+' '+bangla(a)+'–'+bangla(b))}}if(e==='kick'||e==='shot'||e==='post')out.kick=e}}
   if(tag){tag.over=t>w.chase.to-9;tag.step(1/60,human)}
  }
  if(match){const b=match.ball,x=SCHOOL.x+b.x,z=SCHOOL.z+b.z;out.ball.visible=true;const y=level(x,z)+b.y;out.ball.position.set(x,y,z)
   const v=hypot(b.vx,b.vz);if(v>.02)out.ball.quaternion.premultiply(spin.setFromAxisAngle(axis.set(b.vz/v,0,-b.vx/v),v*dt/BALL))}else out.ball.visible=false
 }
 const spin=new Q(),axis=new V(),turnQ=new Q(),tipQ=new Q(),tipX=new V(1,0,0)
 // ---- bodies one can bump into ----------------------------------------------
 const HURT={hit:['উফ! লাগছে!','ও বাবা গো!'],sit:['আহ্‌! এইডা কী করলেন!','উফ! লাগছে!']}
 // As tall as they are, so that nobody can be climbed on. They are where the
 // people are: put there, not flung there.
 const hulls=[],GROUP=0x0010ffff;let stuck=0
 ph.taken=(x,y,z,vehicle)=>!vehicle&&hulls.some(h=>h.of&&abs(h.of.ground-y)<.9&&hypot(h.of.px-x,h.of.pz-z)<.42)
 const solid=d=>d.setCollisionGroups(GROUP).setSolverGroups(0x00100000)
 const capsule=()=>{const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-60,0)),round=world.createCollider(solid(R.ColliderDesc.capsule(.52,.2)),body),long=world.createCollider(solid(R.ColliderDesc.cuboid(.13,.4,.74).setTranslation(0,-.3,0)),body);long.setCollisionGroups(0);body.setEnabled(false);return {body,round,long}}
 const wheeled=p=>p.leg?.cycle==='with'
 // Cycles that stand in the rack or before a house are things one walks round.
 const racks=[],stood=[];let raked=-1
 function parked(){
  if(clockTime-raked<.25)return;raked=clockTime;stood.length=0
  for(const p of out.people){const c=p.leg?.cycle;if(!Array.isArray(c)||c.length!==4)continue;const d=hypot(c[0]-me.x,c[1]-me.z);if(d<6)stood.push([d,c])}
  stood.sort((a,b)=>a[0]-b[0]);const n=min(18,stood.length)
  for(let i=0;i<n;i++){const [d,[x,z,,yaw]]=stood[i]
   const h=racks[i]??=(()=>{const body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0,-60,0));world.createCollider(solid(R.ColliderDesc.cuboid(.15,.45,.70)),body);return {body}})()
   const key=x+'|'+z;if(h.key===key)continue
   // He stands in it already: solid as soon as he has stepped out.
   const dx=me.x-x,dz=me.z-z;if(abs(dx*cos(yaw)-dz*sin(yaw))<.44&&abs(dx*sin(yaw)+dz*cos(yaw))<.98){if(h.key){h.key=null;h.body.setTranslation({x:i*3,y:-60,z:20},false)}continue}
   h.key=key;h.body.setTranslation({x,y:level(x,z)+.47,z},true);h.body.setRotation(turnQ.setFromAxisAngle(Y,yaw),true)}
  for(let i=n;i<racks.length;i++)if(racks[i].key){racks[i].key=null;racks[i].body.setTranslation({x:i*3,y:-60,z:20},false)}
 }
 function bodies(){
  const list=[];if(!(me.wheels&&me.speed>1))for(const p of [...out.people,...out.sellers,...out.strays,...out.guests.filter(p=>p.solid&&p.px===p.px)]){
   if(p.down||p.a.seller&&!p.here||!(p.dist<14)||p.leg?.k==='aboard'&&lanes.off(p)<.9||p.leg?.climb||p.leg?.bed||p.wet||p.thin>clockTime||me.y-p.ground>1.25||p.ground-me.y>.7)continue
   const d=hypot(p.px-me.x,p.pz-me.z);if(d<8)list.push([d,p])
  }
  list.sort((a,b)=>a[0]-b[0]);const n=min(24,list.length)
  for(let i=0;i<n;i++){const p=list[i][1],h=hulls[i]??=capsule(),b=h.body,to={x:p.px,y:p.ground+.76,z:p.pz},was=b.translation()
   if(!b.isEnabled())b.setEnabled(true)
   const w=wheeled(p);if(h.w!==w){h.w=w;h.long.setCollisionGroups(w?GROUP:0)}const wide=p.a.seller?.36:.2;if(h.wide!==wide){h.wide=wide;h.round.setRadius(wide)}
   b.setNextKinematicRotation(turnQ.setFromAxisAngle(Y,p.yaw||0))
   if(h.of!==p||hypot(was.x-to.x,was.z-to.z)>.5||abs(was.y-to.y)>.3)b.setTranslation(to,true);if(h.of&&h.of!==p&&h.of.hull===h.round)h.of.hull=null;h.of=p;p.hull=h.round;b.setNextKinematicTranslation(to)}
  for(let i=n;i<hulls.length;i++)if(hulls[i].of){hulls[i].of=null;hulls[i].body.setTranslation({x:i*2,y:-60,z:9},false);hulls[i].body.setEnabled(false)}
  // Should somebody come to sit where he stands, he makes a step.
  const on=list[0];if(on&&on[0]<.34&&!s.riding&&!s.vault&&!s.fall&&!s.rest&&me.on){if((stuck+=.03)>.3){stuck=0
   seek:for(const r of [.5,.7,.95,1.3,1.7])for(let i=0;i<10;i++){const a=i*.628,q=ph.footing(new V(me.x+r*cos(a),me.y,me.z+r*sin(a)));if(q&&abs(q.y-me.y)<.75){s.p.copy(q);ph.place();break seek}}}}else stuck=0
  // Walked against for a while, one who only stands there makes room.
  const q=list[0]?.[1];if(q&&list[0][0]<.62&&s.meddle&&me.speed<.25&&!q.leg?.seat&&!q.act){q.shovedBy=(q.shovedBy||0)+.017;if(q.shovedBy>.9){q.shovedBy=0;q.thin=clockTime+1.6}}else if(q)q.shovedBy=0
 }
 // ---- doors open for those who live there -----------------------------------
 const opened=new Map();out.opening=f=>opened.set(f,clockTime+1.4)
 function doors(){
  for(const p of out.people){
   if(p.dist>40||p.leg.k!=='move'||!p.house)continue;const f=p.house.floors[0]
   if(hypot(p.px-f.door.x,p.pz-f.door.z)<1.7)opened.set(f,clockTime+1.4)
  }
  for(const [f,until] of opened){if(f.open){opened.delete(f);continue}if(clockTime<until)f.goal=SWING;else{f.goal=0;opened.delete(f)}}
 }
 // ---- drawing ----------------------------------------------------------------
 const figures=new Map(),frustum=new T.Frustum(),view=new M(),ball=new T.Sphere(new V(),1.4),m=new M(),n=new M(),q=new Q(),size=new V(),pos=new V(),f1={},f0={},one=new T.Color(1,1,1),lying=new Q().setFromAxisAngle(new V(1,0,0),-PI/2)
 const QUICK=new Set(['toss','jump','dive','hurl','flick','sink','pick','hoop','pull','shove'])
 function cadence(p,dt){
  const g=p.leg,L=p.lib.clips;let c=g.clip,v=p.stop?0:p.o.v;const act=p.act
  if(p.down){c=p.clip_;v=0}else   if(act){c=act.clip;v=act.v}else if(p.onfoot&&(g.k==='aboard'||g.climb)){c=v>.1?'walk':'idle';v=min(v,1.55)}
  else if(lanes.off(p)>.02){c=p.rick.over.t<3?'cower':'idle';v=0}
  else  if(g.set){const f=p.actor;c=f?f.clip:'idle';v=f?f.speed:0;if(f&&f.phase!==undefined)p.phase=f.phase}
  else if(g.k==='game'){const f=p.actor;if(f){v=f.speed;c=f.kick>.02?'kick':f.joy>0?'cheer':v>1.75?'run':v>.25?'walk':'idle';if(c==='kick')p.phase=1-f.kick/.55}else{c='idle';v=0}}
  else if(g.k==='move'){if(p.stop||v<.12)c=c==='ride'?'ride':'idle';}
  else if(g.k==='shift'){if(g.up)c='idle';if(g.climb<0)c='idle'}
  if(!act&&(p.easeX||p.easeZ)&&g.k==='stay'){c='walk';v=1.1}
  if(c==='watch'&&out.cheer>clockTime+(p.a.i%5)*.15)c='cheer'
  if(c==='wait'||c==='roll')c='seat'
  const talks=p.dist<20&&s.voice?.talking(p);p.lip=talks?s.voice.mouth(p):0;if(talks&&c==='idle')c='talk';c=ph.manner?.(p,c,dt,{hands:!g.pray&&!p.actor})??c;showPupil(p,s,dt)
  if(act?.k==='fray'&&!p.down&&p.fray)return
  if(!L[c])c='idle'
  if(c!==p.clip){p.old={...frame(L[p.clip],p.phase,{})};p.clip=c;p.fade=0;if(c==='walk'||c==='run')p.phase=p.a.i*.17%1;else if(c==='jab'||c==='push'||c==='cheer'||c==='cheersit')p.phase=0;if(!act&&g.set&&p.actor?.phase!==undefined)p.phase=p.actor.phase}
  p.fade=min(1,p.fade+dt/(c==='kick'||c==='jab'||c==='push'||c==='reel'?.1:QUICK.has(c)?.16:.32))
  const x=L[c]
  if(!act&&g.set&&p.actor?.phase!==undefined);else if(x.stride)p.phase+=(g.k==='game'||act?v:v*(p.lag>0&&p.near&&!p.stop?1.32:1))*dt/(x.stride*p.k);else if(c==='ride')p.phase+=v*dt/(p.kind==='05'?3.2:2.6);else if(c!=='kick')p.phase+=dt/x.dur
  if(c==='ride')p.roll+=v*dt
 }
 const far=(p)=>{pos.set(p.px,p.py+.8,p.pz);ball.center.copy(pos);return p.dist<limits.far&&!s.unseen?.has(p)&&!(p.dist<3&&s.veils?.(p.px,p.py,p.pz))&&(p.dist<4||frustum.intersectsSphere(ball))}
 let place=p=>{ // figure to world
  const g=p.leg,sit=p.sat;let y=p.py;if(p.down){q.copy(p.down.q);pos.copy(p.down.pos);const b=p.a.build||1;size.set(p.k*b,p.k,p.k*b);return m.compose(pos,q,size)}
  q.setFromAxisAngle(Y,p.yaw)
  if(g.bed&&!p.easeX&&!p.easeZ){pos.set(p.px+sin(p.yaw)*.62,y+.1,p.pz+cos(p.yaw)*.62);q.multiply(lying);y=pos.y}else pos.set(p.px,y-p.lib.seat*p.k*sit,p.pz)
  const b=p.a.build||1;size.set(p.k*b,p.k,p.k*b);return m.compose(pos,q,size)
 }
 const HAND=new M(),stackSize=new V(.03,.2,.15),bookAt=new M(),cover=new T.Color()
 function paint(p){
  const g=p.leg,L=p.lib;frame(L.clips[p.clip],p.phase,f1);let f=f1
  // In the distance a change of pose is one short glide between two frames.
  if(p.old&&p.fade<1)f={a:p.old.w>.5?p.old.b:p.old.a,b:f1.w>.5?f1.b:f1.a,w:p.fade*p.fade*(3-2*p.fade)}
  f.lip=p.lip||0;f.face=p.pulls;f.look=p.look||0;f.nod=p.nod||0;if(p.vest)return;/* drawn with the villagers' clothes */place(p);const l=out.guise?out.guise.fine(p.dist):p.dist<(tier?26:15)?0:1
  if(p.guise&&out.guise?.put(p.guise,m,f,l,p.shade))return
  if(p.a.teacher||p.a.seller||p.kind==='05'||p.kind==='06'){parts[p.kind][l].put(m,f,p.cloth,one);return}
  parts[p.kind][l].put(m,f,p.tone.skin,black,p.leg.home&&!(p.leg.clip==='change'&&p.act)?outfit(p.a):null);parts[p.a.head][l].put(m,f,p.tone.face,p.tone.hair)
  if(g.carry&&p.dist<70){
   if(p.a.carry!=='books')parts[p.kind+p.a.carry].put(m,f,p.tone.bag,p.tone.mean)
   else{const row=(f.w>.5?f.b:f.a)*L.width*4+L.index[(p.kind==='girl'?'Left':p.a.hand)+'Hand']*12,e=L.pixels;HAND.set(e[row],e[row+1],e[row+2],e[row+3],e[row+4],e[row+5],e[row+6],e[row+7],e[row+8],e[row+9],e[row+10],e[row+11],0,0,0,1)
    const sd=p.kind==='girl'||p.a.hand==='Left'?1:-1;bookAt.makeScale(.2,.014*p.a.books.length+.004,.15).setPosition(sd*(p.kind==='girl'?.62:.64),p.kind==='girl'?1.16:1.2,0);parts.book.put(n.multiplyMatrices(m,HAND).multiply(bookAt),cover.set(p.a.books[0]))}
  }
 }
 const black=new T.Color(0,0,0),CONE=new M()
 // The paper cone in the left hand of one who eats.
 function snack(p){
  // Grown people who eat have their plate elsewhere.
  if(!palm.has(p.kind)||!p.lib.clips.eat)return
  const L=p.lib;frame(L.clips.eat,p.phase,f0);const e=L.pixels,row=(f0.w>.5?f0.b:f0.a)*L.width*4+L.index.LeftHand*12
  HAND.set(e[row],e[row+1],e[row+2],e[row+3],e[row+4],e[row+5],e[row+6],e[row+7],e[row+8],e[row+9],e[row+10],e[row+11],0,0,0,1);grab.copy(palm.get(p.kind)).applyMatrix4(HAND);place(p);CONE.makeTranslation(grab.x,grab.y+.045,grab.z+.02);parts.snack.put(n.multiplyMatrices(m,CONE))
 }
 const grab=new V(),palm=new Map([['boy',new V(.70,1.2,.02)],['girl',new V(.68,1.16,.02)]])
 // Where a hand is in the world: of one who plays, or writes on his slate.
 const palmR=new Map([...palm].map(([k,v])=>[k,new V(-v.x,v.y,v.z)]))
 function handOf(p,side){
  if(!p||!p.shown||p.dist>58||p.px===undefined)return null
  const L=p.lib,e=L.pixels;frame(L.clips[p.clip],p.phase,f0);const col=L.index[side?'RightHand':'LeftHand']*12,A=f0.a*L.width*4+col,B=f0.b*L.width*4+col,w=f0.w,v=i=>e[A+i]+(e[B+i]-e[A+i])*w
  HAND.set(v(0),v(1),v(2),v(3),v(4),v(5),v(6),v(7),v(8),v(9),v(10),v(11),0,0,0,1);place(p);return new V().copy((side?palmR:palm).get(p.kind)).applyMatrix4(HAND).applyMatrix4(m)
 }
 // The things of every game in sight, and what is heard of it.
 const ground=(x,z)=>level(x,z),handIn=(set,i,side)=>{const p=out.of(set.kids[i]);return p.leg?.set===set&&!p.act?handOf(p,side):null}
 function playthings(){
  play.begin(cam,clockTime)
  for(const v of televisions){const d=hypot(v.at[0]-cam.position.x,v.at[1]-cam.position.z);if(d>150)continue;const [x,z,y,yaw]=v.tv;play.put('mast',v.mast[0],v.mast[2],v.mast[1],{yaw})
   if(d<62&&!today.sets.some(q=>q.p===v&&t>=q.from-9&&t<=q.to+4))play.put('tv',x,y,z,{yaw,off:true})}
  for(const set of today.sets){
   if(t<set.from-9||t>set.to+4)continue;const d=hypot(set.at[0]-me.x,set.at[1]-me.z);if(d>limits.far+40)continue
   play.show(set,t,ground,handIn,i=>out.of(set.kids[i]).k,i=>{const p=out.of(set.kids[i]);return !p||p.px!==p.px||p.act?false:{x:p.px,z:p.pz,yaw:p.yaw,v:p.pace||0}})
   if(d>45||t<set.from||t>set.to)continue
   const q=round_(set,t),was=set.heard??t;set.heard=t;if(t-was>1||t<was)continue
   const at={x:set.at[0],y:3,z:set.at[1]}
   if(set.kind==='swim')set.kids.forEach((a,i)=>{const p=out.of(a),wet=p.actor?.y<-.3;if(wet&&!p.under)out.noise.push({id:'splash',at:{x:p.px,y:.3,z:p.pz},gain:.55,near:7,rate:.92+.05*(i%4)});p.under=wet})
   if(d<20&&clockTime-(set.said||-9)>40&&clockTime-said>3&&s.voice?.quiet){s.voice.aired();const p=out.of(set.kids[floor(Math.random()*set.n)]);if(p.dist<16&&!p.act&&!(p.actor?.y<-.5)){const goal=set.kind==='tv'&&q.t>12&&q.t<14.6,line=set.kind==='tv'?goal?CALLS.play.tv[0]:any(CALLS.play.tv.slice(1)):any(CALLS.play[set.kind]);if(mind.say(p,line,2.8)){set.said=said=clockTime}}}
  }
  // The nearest one who practises his letters.
  let one=null;for(const p of out.people)if(p.leg.clip==='slate'&&!p.act&&!p.easeX&&p.dist<30&&(!one||p.dist<one.dist)&&far(p))one=p
  if(one)play.lesson(one.px,one.ground-one.lib.seat*one.k,one.pz,one.yaw,one.k,min(1,(t-one.leg.t0)/34),handOf(one,1))
 }
 // In class the bag stands under the desk.
 function luggage(p){
  if(p.a.teacher||p.a.carry==='books'||p.leg.carry||p.leg.k==='aboard'||p.dist>28||t<TIME.bell-140||t>TIME.close+30||!p.inClass)return
  const a=p.a,b=parts[p.kind+a.carry],x=b.box,mid=a.room.x+(a.seat.x>a.room.x?1.51:-1.51),[X,Z]=at(mid+(a.seat.x>mid?.17:-.17),a.seat.z-.08);frame(p.lib.clips.lie,0,f0)
  q.setFromAxisAngle(Y,PI);size.setScalar(p.k*.95);pos.set((x.min.x+x.max.x)/2,x.min.y,(x.min.z+x.max.z)/2).multiply(size).applyQuaternion(q);pos.set(X-pos.x,a.room.y+.01-pos.y,Z-pos.z);b.put(m.compose(pos,q,size),STILL(p.lib),p.tone.bag,p.tone.mean)
 }
 const STILL=L=>{L.still??={...frame(L.clips.idle,0,{}),w:0};L.still.b=L.still.a;return L.still}
 // A machine is put together from its parts, wheels and crank turned by the way.
 const part=new M(),rot=new M(),FORK=[0,.35,.55],CRANK=[0,.313,-.045],REAR=[0,.35,-.53],SIDE=[[.62,.35,-1.28],[-.62,.35,-1.28]]
 function machine(kind,x,y,z,yaw,scale,way,l,crank,plate,lean){
  if(kind==='cycle'&&l===0&&parts.frame[0].n>=parts.frame[0].limit||kind==='rick'&&l===0&&parts.rick[0].n>=parts.rick[0].limit)l=1
  m.compose(pos.set(x,y,z),q.setFromAxisAngle(Y,yaw),size.setScalar(scale));if(lean)m.premultiply(lean);const roll=way/.35/scale
  const set=(b,o,r=0)=>b.put(part.multiplyMatrices(m,rot.makeRotationX(r).setPosition(...o)))
  if(kind==='cycle'){parts.frame[l].put(m);set(parts.fork[l],FORK);set(parts.wheel[l],REAR,roll)}else{parts.rick[l].put(m);if(plate!==undefined)parts.plate.put(m,cover.setRGB(plate/16,0,0));set(parts.rfork[l],FORK);for(const w of SIDE)set(parts.wheel[l],w,roll)}
  set(parts.wheel[l],FORK,roll);set(parts.crank[l],CRANK,crank)
 }
 const smother=k=>{const c=cam.position,X=c.x-k.px,Z=c.z-k.pz,f=X*sin(k.yaw)+Z*cos(k.yaw)+.55,l=X*cos(k.yaw)-Z*sin(k.yaw);return abs(l)<(k.lost?1.75:1.5)&&abs(f)<(k.lost?2.4:2.1)&&c.y<k.py+2.9&&(k.lost=true)||(k.lost=false)}
 const LAID=new M(),rot2=new M(),rot3=new M(),spin3=new V()
 function cycleOf(p){
  const c=p.leg.cycle;if(!c)return;const scale=.8*p.k;let x,y,z,yaw
  // His cycle lies where he was knocked off it.
  if(c==='with'&&p.down&&p.down.k!=='stand'){const o=p.down.at0;if(hypot(o.x-cam.position.x,o.z-cam.position.z)>limits.far*.8)return;machine('cycle',o.x,o.y+.12,o.z,o.yaw,scale,p.roll,0,.9,undefined,LAID.makeTranslation(o.x,o.y+.12,o.z).multiply(rot2.makeRotationAxis(spin3.set(sin(o.yaw),0,cos(o.yaw)),1.42)).multiply(rot3.makeTranslation(-o.x,-o.y-.12,-o.z)));return}
  if(c==='with'){x=p.px;z=p.pz;yaw=p.yaw}
  else if(c.length===2){const f=p.o.f,u=f*f*(3-2*f),[a,b]=c,w=diff(b[3],a[3]);x=a[0]+(b[0]-a[0])*u;z=a[1]+(b[1]-a[1])*u;yaw=a[3]+w*u}
  else [x,z,,yaw]=c
  const d=hypot(x-cam.position.x,z-cam.position.z);if(d>limits.far*.8)return;y=c==='with'?p.py:level(x,z);ball.center.set(x,y+.5,z);if(!frustum.intersectsSphere(ball))return
  const turn=c==='with'&&p.clip==='ride'?p.phase*2*PI:.9;machine('cycle',x,y,z,yaw,scale,p.roll,d<(tier?11:7)?0:1,turn)
  if(p.leg.carry&&c==='with'&&p.a.carry==='books'&&d<30){m.compose(pos.set(x-sin(yaw)*.62*scale,y+.80*scale,z-cos(yaw)*.62*scale),q.setFromAxisAngle(Y,yaw+PI/2),size.set(.2,.016*p.a.books.length,.15));parts.book.put(m,cover.set(p.a.books[0]))}
 }
 // The nearest have a face and hands of their own.
 function figure(p){
  let g=figures.get(p.a);if(!g){
   if(busy)return false;busy=true
   const c=createStudent(p.a,base,tones,clone);c.joints=p.lib.joints.map(n=>c.bones[n]);const F=new Map(p.lib.fingers);for(const e of c.rest){const v=F.get(e[0].name);if(v){e[1].copy(v);e[0].quaternion.copy(v)}}
   c.model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=tier>0;o.receiveShadow=true;o.userData.preserve=true;o.material.userData.preserve=true}});scene.add(c.model);g={c,used:0};figures.set(p.a,g)
  }
  const c=g.c,ride=p.leg.cycle==='with'||p.leg.k==='aboard'&&p.a.kind==='girl';g.used=clockTime;c.model.visible=true;c.detail(p.dist<3.2&&tier>0?0:1);c.dress(!!p.leg.home);c.carry(!!p.leg.carry&&!(ride&&p.a.carry==='books'))
  if(p.leg.k==='aboard'&&p.a.carry==='books')c.carry(true)
  c.mien(p.pulls);place(p);c.model.position.copy(pos);c.model.quaternion.copy(q);const b=p.a.build
  frame(p.lib.clips[p.clip],p.phase,f1);strike(p.lib,c.joints,c.bones.Hips,f1,p.old,p.fade*p.fade*(3-2*p.fade))
  // All eyes on him.
  p.glance=T.MathUtils.damp(p.glance||0,p.gaze?T.MathUtils.clamp(diff(atan2(me.x-p.px,me.z-p.pz),p.yaw),-1.05,1.05):p.look||0,5,.033)
  if((abs(p.glance)>.02||abs(p.nod||0)>.02)&&c.bones.Head){c.model.updateMatrixWorld(true);const b=c.bones.Head;b.parent.getWorldQuaternion(turnQ);b.quaternion.premultiply(turnQ.clone().invert().multiply(spin.setFromAxisAngle(Y,p.glance*.85)).multiply(turnQ)).multiply(tipQ.setFromAxisAngle(tipX,(p.nod||0)*.85))}
  return true
 }
 const order=[]
 function show(dt){
  cam.updateMatrixWorld();frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));draw.begin();out.guise?.begin(dt);busy=false
  order.length=0;for(const p of out.people){p.shown=p.dist<limits.far;if(!p.shown)continue;if(far(p))order.push(p);if(p.leg.cycle)cycleOf(p);if(p.dist<28)luggage(p)}
  for(const p of out.people)if(!p.shown&&p.leg.cycle)cycleOf(p)
  for(const p of out.sellers)if(p.here&&far(p))order.push(p)
  for(const p of out.strays)if(far(p))order.push(p)
  for(const p of out.guests)if(p.px===p.px&&p.px!==undefined&&far(p))order.push(p)
  order.sort((a,b)=>a.dist-b.dist);let near=0
  for(const p of order)if(p.clip==='eat'&&p.dist<45)snack(p)
  for(const p of order){if(p.rick?.lost&&p.leg?.k==='aboard'&&smother(p.rick))continue;if(!p.a.teacher&&!p.a.seller&&!p.stray&&near<limits.near&&p.dist<limits.close&&figure(p)){near++;continue}paint(p)}
  for(const [a,g] of figures)if(g.used!==clockTime){g.c.model.visible=false;if(figures.size>limits.near+8||clockTime-g.used>25){g.c.dispose();figures.delete(a)}}
  for(const k of out.ricks){
   if(k.dist>limits.far||k.taken)continue;ball.center.set(k.px,k.py+.9,k.pz);ball.radius=2;const vis=frustum.intersectsSphere(ball);ball.radius=1.4;if(!vis)continue
   // The lens is in under the hood, or the hood stands between it and him.
   if(k.lost=!s.visit&&!s.drive&&smother(k))continue
   machine('rick',k.px,k.py,k.pz,k.yaw,1,k.roll,k.dist<(tier?14:8)?0:1,k.clip==='ride'?k.phase*2*PI:.9,k.a.i*7%BOARDS,lanes.tilted(k));if(!k.gone&&!k.stray)paint(k)
  }
  playthings();draw.end();out.guise?.end();out.near=near;out.drawn=order.length
 }
 function simpleWheel(){
  const parts=[],put=(g,c)=>{g=g.toNonIndexed();const n=g.attributes.position.count,k=new T.Color(c),a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);parts.push([g,a])}
  put(new T.TorusGeometry(.332,.019,5,20).rotateY(PI/2),'#15120f');put(new T.TorusGeometry(.306,.009,4,20).rotateY(PI/2),'#9c9c98')
  for(let i=0;i<9;i++)put(new T.BoxGeometry(.004,.61,.004).rotateX(i*PI/9),'#a5a5a0');put(new T.CylinderGeometry(.022,.022,.11,6).rotateZ(PI/2),'#8f8f8a')
  const g=new T.BufferGeometry(),P=[],N=[],C=[];for(const [h,c] of parts){P.push(...h.attributes.position.array);N.push(...h.attributes.normal.array);C.push(...c)}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g
 }
 function leather(){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#ece8dd';x.fillRect(0,0,256,128);x.fillStyle='#22201d';for(let j=0;j<4;j++)for(let i=0;i<6;i++){x.beginPath();const X=i*42.7+(j%2)*21,Y0=16+j*32;for(let k=0;k<5;k++)x.lineTo(X+9*cos(k*1.257),Y0+8*sin(k*1.257));x.fill()}const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m}
 // ---- voices -----------------------------------------------------------------
 function voices(){
  if(clockTime-said<1.6||ph.fray?.tense||s.voice&&!s.voice.quiet)return
  let best=null,d=7;for(const p of out.people)if(p.leg.k==='stay'&&p.leg.clip==='scold'&&p.dist<d){best=p;d=p.dist}
  if(best){if(best.word!==out.day){best.word=out.day;said=clockTime;s.voice?.aired();mind.say(best,any(CALLS.scold),3.2);return}const kid=out.of(best.leg.scold);if(kid.word!==out.day&&kid.leg.scold){kid.word=out.day;said=clockTime;mind.say(kid,any(CALLS.sorry),3)}return}
  if(clockTime-said<13)return
  if(ph.brain?.scene)return
  for(const p of out.sellers)if(p.here&&p.dist<6.5&&clockTime-(p.said||-99)>45){said=p.said=clockTime;s.voice?.aired();mind.say(p,p.a.seller.say,3);return}
  for(const p of out.people)if(p.dist<3.4&&['talk','chat','ground'].includes(p.clip)&&!p.act&&!p.a.teacher){said=clockTime;s.voice?.aired()
   const pal=out.today.news.find(n=>n.includes(p.a));mind.say(p,(pal?'আজকে নতুন '+(p.a.kind==='girl'?'বান্ধবী':'বন্ধু')+' পাইছি!':any(p.a.kind==='girl'?CALLS.girls:CALLS.boys)));return}
 }
 // ---- every frame --------------------------------------------------------------
 const NOWHERE={x:0,z:0}
 function update(dt){
  clockTime+=dt;if(!out.ready)return
  const start=performance.now();t=now();let dawn=false
  // A new day at dawn, or when the hour was set by hand.
  if(t<last-1){dawn=last>DAY-3&&t<3;out.day++;today=tomorrow?.day===out.day?tomorrow:school(roll,out.day);tomorrow=null;out.today=today;roster2()}
  else if(t>DAY-140&&!tomorrow)tomorrow=school(roll,out.day+1)
  const jump=(abs(t-last)>5||t<last)&&!dawn;
  if(!jump)for(const k of ['bell','tiffin','back','close'])if(last<TIME[k]&&t>=TIME[k]){out.bell=k;if(hypot(s.p.x-SCHOOL.x,s.p.z-SCHOOL.z-30)<95){tell(CALLS[k]);if(k==='close')for(const [who,x] of [['b',-9],['g',11]])s.voice?.say('close-'+who,who,CALLS.close,()=>({x:me.x+(SCHOOL.x+x-me.x)*.5,y:me.y+2,z:me.z+(SCHOOL.z+4-me.z)*.5}))}}
  last=t
  if(was.x===was.x&&dt>0){me.vx=T.MathUtils.clamp((s.p.x-was.x)/dt,-9,9);me.vz=T.MathUtils.clamp((s.p.z-was.z)/dt,-9,9)}was.copy(s.p);me.x=s.p.x;me.z=s.p.z;me.y=s.p.y;me.on=!s.boating&&!s.swim;me.wheels=!!(s.riding||ph.police?.driving);me.wide=me.wheels?.8:.3;me.speed=hypot(me.vx,me.vz)
  const eye=cam.position
  games(dt)
  mind.tick(dt);own.tick(dt);lanes.tick(dt);grid.clear();for(const p of out.people)if((p.near||p.dist<58)&&p.leg&&(p.leg.k!=='aboard'||lanes.off(p)>.3)&&!p.leg.bed){const k=floor(p.px/2)*8192+floor(p.pz/2);(grid.get(k)||grid.set(k,[]).get(k)).push(p)}
  for(const p of out.ricks)if(p.near&&!p.taken){const k=floor(p.px/2)*8192+floor(p.pz/2);(grid.get(k)||grid.set(k,[]).get(k)).push(p)}
  // The rickshaws first: their passengers sit where they are.
  for(const p of [...out.ricks,...out.people]){
   if(p.rider){const l=max(p.lag,p.rider.lag);p.lag=l;p.rider.lag=l}
   if(p.act&&(!['flee','shelter','back'].includes(p.act.k)||!p.act.still&&p.o.y===p.o.y))p.lag+=dt;else if(p.act)p.lag=max(0,p.lag-dt);else if(p.onfoot&&p.leg?.k==='aboard')p.lag+=dt*(1-min(1,1.5/max(.1,p.rick.o.v||0)))
   if(p.down){if(jump)ph.runover.free(p);else{p.lag+=dt;const e=ph.runover.drive(p,dt,k=>{const l=p.fray?ph.fray.downed():p.a.teacher||p.stray||p.a.seller?mind.pick(HURT[k]):k==='hit'?'ও মাগো!':'';if(l)mind.say(p,l,2.4)});p.dist=hypot(p.px-eye.x,p.pz-eye.z,p.py+1-eye.y);p.near=true;if(e&&p.fray)ph.fray.up(p);else if(e){p.easeX=p.px-p.o.x;p.easeZ=p.pz-p.o.z;p.offX=p.offZ=p.side=p.shy=0}if(p.dist<limits.far)cadence(p,dt);continue}}
   if(jump){p.act=null;p.easeX=p.easeZ=0;p.lag=0;p.yaw=null;p.fade=1;p.old=null}
   const g=where(p,dt),o=p.o,d0=hypot(o.x-me.x,o.z-me.z);p.near=d0<18
   if(!(p.rick&&(g.k==='aboard'||g.climb))&&!p.act&&!p.taken)heed(p,dt,p.near&&!jump)
   if(p.stop)locate(g,t-p.lag,o,null)
   // The step aside itself takes time, also round corners.
   {const u=cos(o.yaw)*p.side-p.offX,w=-sin(o.yaw)*p.side-p.offZ,l=hypot(u,w),rolls=g.clip==='ride'&&g.k==='move'&&p.near,k=jump||p.dist>90?1:min(1,(rolls?p.stop?0:.45*(o.v||0)*dt+abs(p.side-(p.sideWas??p.side)):(p.yield?.until>clockTime?3.2:2.2)*dt)/(l||1));p.sideWas=p.side;p.offX+=u*k;p.offZ+=w*k}
   let x=o.x+p.offX,z=o.z+p.offZ,yaw=o.yaw+(p.veer||0)
   const acted=!!p.actor;p.actor=g.set?(!(p.dist>limits.far+30)||p.dist===undefined?pose(g.set,g.n,t,ground,p.mime??={},p.k):null):g.k==='game'?(g.game==='ball'?match?.men[g.n]:tag?.kids[g.n]):null
   p.wet=!!g.set&&p.actor?.y!==undefined
   if(p.actor){const a=p.actor,w=g.set?NOWHERE:SCHOOL;x=w.x+a.x;z=w.z+a.z;yaw=a.yaw}
   // Where the day only says "now by the chair", he walks there from the bed.
   if(!jump&&p.px!==undefined&&hypot(p.px-x,p.pz-z)<9&&(acted!==!!p.actor||g.k==='stay'&&p.was!==g&&p.was?.k==='stay')){p.easeX=p.px-x;p.easeZ=p.pz-z}p.was=g
   if(p.easeX||p.easeZ){const l=hypot(p.easeX,p.easeZ),k=max(0,l-1.1*dt)/l;yaw=k&&g.k==='stay'?atan2(-p.easeX,-p.easeZ):yaw;p.easeX*=k;p.easeZ*=k;if(!k)p.easeX=p.easeZ=0;x+=p.easeX;z+=p.easeZ}
   // Busy with him; and never one inside the other.
   if(p.act){const a=mind.drive(p,dt,x,z);x=a.x;z=a.z;yaw=a.yaw}
   else if(!jump&&p.dist<60&&!p.rider&&g.k!=='aboard'&&!g.climb&&!g.bed&&!p.wet&&!p.onfoot&&p.px!==undefined){const c=ph.runover.hit(p.px,p.ground??me.y,p.pz);if(c&&ph.runover.strike(p,c)){p.down.at0={x:p.px,y:p.ground??me.y,z:p.pz,yaw:p.yaw||0};p.act=null;if(c.mine||c.own){out.crash=clockTime;mind.alarm(7,p)}continue}}
   if(p.rider){const w=lanes.carry(p,dt,x,z,yaw);if(w)[x,z,yaw]=w}
   else if(p.near&&me.on&&!(me.wheels&&me.speed>2.1)&&!g.seat&&g.k!=='aboard'&&!g.climb&&!g.bed&&!p.wet&&p.sat<.05&&abs(me.y-(p.ground??me.y))<.7){
    const cyc=wheeled(p),u=cyc?T.MathUtils.clamp((me.x-x)*sin(yaw)+(me.z-z)*cos(yaw),-.72,.80):0
    if(cyc){
     // The nearest point of the machine to him, and out to the side from there.
     const ax=x+u*sin(yaw)-me.x,az=z+u*cos(yaw)-me.z,lat=ax*cos(yaw)-az*sin(yaw),fwd=ax*sin(yaw)+az*cos(yaw),need=me.wheels?.85:.46,d=hypot(ax,az)
     if(d<need&&!me.wheels){if(u>-.3)p.bumped=true;p.shy=T.MathUtils.damp(p.shy||0,0,1.6,dt)}
     else if(d<need&&me.speed>.3){
      const side=abs(lat)>.03?Math.sign(lat):p.side>=0?1:-1,q=Math.sqrt(max(0,need*need-fwd*fwd))-abs(lat)
      p.shy=T.MathUtils.damp(p.shy||0,side*(abs(p.shy||0)+max(0,q)),12,dt);if(abs(lat)<.34&&u>.5)p.bumped=true
     }else p.shy=T.MathUtils.damp(p.shy||0,0,d<1.4?0:1.6,dt)
     if(abs(p.shy)>.004){x+=cos(yaw)*p.shy;z-=sin(yaw)*p.shy}
    }
    const R0=me.wheels?.95:.55,dx=x-me.x,dz=z-me.z,d=hypot(dx,dz);if(!cyc&&d<R0&&(!me.wheels||me.speed>.3)){const n=d>.02?[dx/d,dz/d]:[cos(yaw),-sin(yaw)];x=me.x+n[0]*R0;z=me.z+n[1]*R0;if(p.act){p.act.x=x;p.act.z=z}else if(-n[0]*sin(yaw)-n[1]*cos(yaw)>.6)p.bumped=true}
   }
   if(p.onfoot&&(g.k==='aboard'||g.climb)){const k=p.rick;yaw=k.o.yaw;x=k.o.x-2.6*sin(yaw)+.6*cos(yaw);z=k.o.z-2.6*cos(yaw)-.6*sin(yaw)}
   // Off the seat before it goes over, and up again when it stands on its wheels.
   const off=g.k==='aboard'?lanes.off(p):0;if(off){const e=lanes.beside(p.rick);x+=(e[0]-x)*off;z+=(e[1]-z)*off;yaw=atan2(p.rick.px-x,p.rick.pz-z)}
   // Nobody ever stands inside a car.
   if(g.k!=='aboard'&&!g.climb&&p.dist<110&&!jump&&!g.seat&&!g.bed){
    const w=ph.danger.inside(x+(p.evX||0),p.ground??o.y??me.y,z+(p.evZ||0),p.half>.4?.6:.3)
    if(w&&p.act){p.act.x+=w.x;p.act.z+=w.z;x+=w.x;z+=w.z}
    else if(w){const l=hypot(w.x,w.z),k=min(1,5*dt/l);p.evX=(p.evX||0)+w.x*k;p.evZ=(p.evZ||0)+w.z*k}
    else if(p.evX||p.evZ){const l=hypot(p.evX,p.evZ),k=max(0,l-1.1*dt)/l,q=ph.danger.inside(x+p.evX*k,p.ground??me.y,z+p.evZ*k,p.half>.4?.66:.36);if(!q){p.evX*=k;p.evZ*=k}}
    if(!p.act&&(p.evX||p.evZ)){x+=p.evX;z+=p.evZ}
   }else p.evX=p.evZ=0
   p.dist=hypot(x-eye.x,z-eye.z,((o.y===o.y?o.y:2.1)+1-eye.y));p.px=x;p.pz=z
   p.gaze=0;if(p.near&&!p.act&&d0<4.5&&me.on&&abs(me.y-(p.ground??me.y))<1.2&&!g.bed&&!s.sleep){const w=diff(atan2(me.x-x,me.z-z),yaw);if(abs(w)<2.1)p.gaze=T.MathUtils.clamp(w,-1.05,1.05);if(g.k==='stay'&&!g.seat&&!p.actor&&!p.a.teacher&&d0<3.4)yaw+=p.gaze*.7}
   p.yaw=p.yaw===null||g.k==='aboard'||p.dist>60?yaw:p.yaw+diff(yaw,p.yaw)*(1-Math.exp(-dt*(p.hull?40:g.clip==='ride'?14:10)))
   const y=p.act&&!p.act.still?level(x,z,d0<14):o.y===o.y&&!(p.onfoot&&(g.k==='aboard'||g.climb))?o.y:level(x,z,d0<14&&!g.seat);p.ground=y;p.py=p.py===undefined||jump||p.dist>40||g.seat||g.k==='aboard'?y:T.MathUtils.damp(p.py,y,16,dt)
   // Down on the bench, up on the saddle: by how much of the pose is seated.
   const f=g.k==='shift'?o.f:0;if((p.easeX||p.easeZ)&&g.k==='stay')p.py=level(x,z,d0<14);p.sat=(p.easeX||p.easeZ)&&g.k==='stay'?0:g.k==='aboard'||g.k==='stay'&&g.seat?1:g.k==='shift'?(g.climb>0||g.seat?f*f*(3-2*f):g.up||g.climb<0?1-f:0):0
   // Up from his seat in a fright, or away from it.
   p.up=T.MathUtils.damp(p.up||0,p.act&&!g.climb&&g.k!=='aboard'?1:0,9,dt);if(p.up>.01&&p.sat){if(g.k==='stay'&&g.seat&&p.act?.still!==false){p.py=y-.43*p.up}p.sat*=1-p.up}
   if(!p.act&&g.k==='shift'&&(g.climb||g.seat||g.up)){const seat=g.climb?p.rick.py+.81:g.p[2]>g.q[2]||g.up?g.p[2]:g.q[2],floorY=g.climb?level(x,z):p.a.room&&(g.up?g.q[2]:g.p[2]);p.py=(floorY===floorY?floorY:y)+(seat-floorY)*p.sat}
   if(p.onfoot&&(g.k==='aboard'||g.climb)){p.sat=0;p.py=y}else if(off){p.sat=1-off;p.ground=level(x,z);p.py=p.ground+(p.rick.py+.81-p.ground)*(1-off)+.25*sin(off*PI)}else if(g.k==='aboard')p.py=p.rick.py+.81
   if(p.rider){p.gone=g.early&&t<TIME.out-20||t>TIME.night+40;if(g.clip==='wait'){p.px=x;p.pz=z}}
   // In the air, on the sheath, or in the water: as the game has it.
   if(g.set&&p.actor&&!p.act){if(p.wet)p.ground=p.py=p.actor.y;else if(p.actor.h)p.py=y+p.actor.h}
   if(p.dist<limits.far)cadence(p,dt)
  }
  for(const p of out.sellers){p.dist=hypot(p.px-eye.x,p.pz-eye.z,p.py+1-eye.y);const on=t>OPEN[0]&&t<OPEN[1];if(on!==p.here&&(jump||p.dist>22||p.here===undefined))p.here=on;if(p.act){const a=mind.drive(p,dt,p.px,p.pz);if(p.act)p.yaw=a.yaw}if(p.here&&p.dist<limits.far){p.o.v=0;const d=hypot(me.x-p.px,me.z-p.pz),w=d<3&&p.a.seller.clip!=='ground'?T.MathUtils.clamp(atan2(me.x-p.px,me.z-p.pz),-.6,.6):0;if(!p.act)p.yaw=T.MathUtils.damp(p.yaw,w,4,dt);p.near=d<18;p.ground=p.py;p.shown=true;cadence(p,dt)}}
  for(const p of out.strays){const a=mind.drive(p,dt,p.px,p.pz);p.px=a.x;p.pz=a.z;p.yaw=a.yaw;p.dist=hypot(p.px-eye.x,p.pz-eye.z,p.py+1-eye.y);p.near=true;p.ground=level(p.px,p.pz,true);p.py=T.MathUtils.damp(p.py,p.ground,16,dt);cadence(p,dt)}
  // Those with a fare: village/fares.js says where they are; struck or run over they are as everybody.
  for(const p of out.guests){
   if(p.px===undefined)continue
   if(p.down){const e=ph.runover.drive(p,dt,k=>mind.say(p,mind.pick(HURT[k]),2.4));p.dist=hypot(p.px-eye.x,p.pz-eye.z,p.py+1-eye.y);if(e)p.act=null;cadence(p,dt);continue}
   if(p.act){const a=mind.drive(p,dt,p.px,p.pz);p.px=a.x;p.pz=a.z;p.yaw=a.yaw;p.py=level(p.px,p.pz)}
   p.dist=hypot(p.px-eye.x,p.pz-eye.z,p.py+1-eye.y);p.near=p.dist<18;p.ground=p.sat>.5?p.py-.6:p.py
   if(!p.act&&p.sat<.05&&p.leg.clip!=='ride'&&p.dist<60){const c=ph.runover.hit(p.px,p.py,p.pz);if(c&&(c.mine||c.own)&&ph.runover.strike(p,c)){out.crash=clockTime;mind.alarm(7,p);continue}}
   if(p.dist<limits.far)cadence(p,dt)
  }
  for(const p of out.people)if(p.a.seat){const g=p.leg;p.inClass=g.t0>TIME.bell-1&&!g.carry||g.seat&&!g.carry&&t>TIME.out+30&&t<TIME.close+30}
  // Pullers who wait sit on their own passenger seat.
  for(const k of out.ricks)if(k.clip==='seat')k.resting=true;else k.resting=false
  bodies();if(me.on)parked();if(clockTime-(out.look||0)>.12){out.look=clockTime;doors()}
  show(dt);voices();out.cost.ms=T.MathUtils.lerp(out.cost.ms||0,performance.now()-start,.05)
 }
 const base0=place;place=function(p){if(!p.resting){base0(p);return leaning(p)}q.setFromAxisAngle(Y,p.yaw);pos.set(p.px-1.2*sin(p.yaw),p.py+.81-p.lib.seat*p.k,p.pz-1.2*cos(p.yaw));size.setScalar(p.k);m.compose(pos,q,size);return leaning(p)}
 function leaning(p){const k=p.hull!==undefined&&p.rider?p:p.leg?.k==='aboard'&&!p.onfoot&&!lanes.off(p)?p.rick:null,l=k&&k.tilt?lanes.tilted(k):null;if(l){m.premultiply(l);m.decompose(pos,q,size)}return m}
 // The seller one stands before.
 const vendor=()=>out.ready?out.sellers.find(p=>p.here&&hypot(p.px-s.p.x,p.pz+1.2-s.p.z)<1.75)?.a.seller:null
 Object.assign(out,{vendor,update,load,limits,clock:()=>clock(t)})
 return out
}

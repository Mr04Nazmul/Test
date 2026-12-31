// Rickshaws, autos and CNGs that carry people for money, and the car of the
// rich house. Somebody stands at the edge of the road with a raised hand; one
// stops, they agree on the price, he gets on, is driven, gets off and pays. All
// of it only round the player: further off nobody drives.
import * as T from 'three'
import {byRoad,polyline,sample} from '../school/plan.js'
import {patrol} from '../patrol.js'
import {driving,make,isMotor} from '../../transport/motor/drive.js'
import {running} from '../../transport/running.js'
import {loadModel} from '../../transport/models.js'
import layout from '../../layout.json'
import parcels from '../../parcels.json'
import outer from '../../outskirts.json'
import {glide} from '../between.js'
import {register} from '../said.js'
const V=T.Vector3,Q=T.Quaternion,{sin,cos,hypot,atan2,abs,min,max,PI,random}=Math,pick=a=>a[random()*a.length|0]
export const LINES={
 hail:['ওই খালি? যাইবা?','এই যে ভাই, একটু থামেন!'],
 where:['কই যাইবেন?','আসেন, কই যাইবেন?'],
 bazaar:['বাজারে যামু, কত নিবা?'],clinic:['হাসপাতালের সামনে নামাইয়া দিয়েন'],
 school:['স্কুলের গেটে যাবো, ভাড়া কত?'],mosque:['মসজিদের সামনে নামায়ে দিয়েন'],union:['ইউনিয়ন পরিষদে যাবো, কত নিবেন?'],home:['বাড়ি যামু ভাই, পাড়ার রাস্তায় নামাইয়া দিয়েন'],
 price20:['বিশ ট্যাকা দিয়েন, উঠেন'],price30:['ত্রিশ ট্যাকা দিয়েন'],price40:['চল্লিশ ট্যাকা লাগবো'],
 deal:['আচ্ছা চলেন','ঠিক আছে, একটু তাড়াতাড়ি যাইয়েন'],
 here:['এইখানেই নামমু, থামান','এই সামনে রাখেন ভাই'],
 pay:['এই নেন ভাড়া'],pay20:['এই যে, বিশ ট্যাকা রাখেন'],pay30:['এই যে, ত্রিশ ট্যাকা রাখেন'],pay40:['চল্লিশ ট্যাকা, গুইনা নেন'],
 thanks:['আল্লাহ ভরসা, আসি ভাই','আচ্ছা ভাই, সাবধানে যাইয়েন'],
 ram:['আরে ভাই! আমার গাড়িডা তো ভাইঙ্গা দিলেন!','চোখে দেখেন না? ক্ষতিপূরণ দিব কেডা!'],
 scare:['ও মা গো! কী চালায় রে!','আল্লাহ বাঁচাইছে!'],
 rob:['চোর! চোর! আমার গাড়ি নিয়া গেল!','ওই খাড়া! আমার গাড়ি দে!'],
}
register(LINES)
const PRICE=['price20','price30','price40'],PAID=['pay20','pay30','pay40']
// The places people ride to, by the road before them, and the gate they go in at.
const put=(k,line,b)=>b?.access?[{k,line,at:b.access[1]||b.access[0],gate:b.access[0]}]:[]
const every=[...parcels.sites,...outer.sites],by=(k,line,kinds,list=every)=>list.filter(b=>kinds.includes(b.kind||b.type)).flatMap(b=>put(k,line,b))
const PLACES=[{k:'bazaar',line:'bazaar',at:[-24,100],gate:[-24,95.5]},{k:'bazaar',line:'bazaar',at:[46,100],gate:null},...by('clinic','clinic',['clinic'],layout.buildings),...by('school','school',['secondary','primary'],layout.buildings),...by('mosque','mosque',['mosque'],layout.buildings),...by('mosque','mosque',['masjid']),...by('union','union',['council'],layout.buildings)]
const HOMES=[...by('home','home',['home'],layout.buildings),...by('home','home',['home'])]
// Half its width, its length before and behind; where the driver and those he
// carries sit; how fast it is driven for hire.
const KINDS={
 cng:{w:.7,f:1.4,b:1.45,seats:[[.27,.78,-.76],[-.27,.78,-.76]],drives:[0,.76,.16],speed:9},
 easybike:{w:.68,f:1.34,b:1.32,seats:[[.27,.78,-.9],[-.27,.78,-.9]],drives:[0,.76,.3],speed:7},
 porag:{w:.6,f:1.2,b:1.16,seats:[[.23,.76,-.7],[-.23,.76,-.7]],drives:[0,.76,.13],speed:6.4},
 rickshaw:{w:.62,f:1,b:1.75,seats:[[.2,.81,-1.2],[-.2,.81,-1.2]],drives:null,speed:4.2},
 family:{w:.96,f:2.4,b:3,seats:[[.4,.98,-.2],[.4,.98,-1.0],[-.4,.98,-1.0]],drives:[-.4,.98,-.2],speed:10.5},
}
export function fares({scene,ph,s,cam,school,height,road,night,tier=1}){
 const {world}=ph,list=[],out={list,errors:[],made:0,done:0,log:[],trips:null,board:null,LINES},level=(x,z)=>max(height(x,z),road(x,z)),most=[2,4,5,6,7][tier]
 const say=(p,k)=>p&&school.mind.say(p,Array.isArray(k)?pick(k):pick(LINES[k]),3)
 // A fare is seen being settled; only now and then, close by, is it also heard.
 const deal=(f,p,k,first)=>{if(first){f.heard=!!s.voice?.quiet&&p?.dist<9;if(f.heard)s.voice.aired(8)}return f.heard&&say(p,k)}
 const far=p=>hypot(p.x-s.p.x,p.z-s.p.z),to=new V(),mine=()=>s.riding?ph.transport?.cart?.body:ph.police?.driving?ph.police.seat.car?.car.body:null
 // ---- the people --------------------------------------------------------------
 let n=0
 function someone(kind,role,old){
  const i=old?.i??900+n++*7,p=school.guest({i,build:1,teacher:true,role,phase:old?.phase??random(),look:kind},kind);p.nature=pick(['grumpy','afraid','tough','kindly']);p.sat=0;p.guest=true;p.o.y=NaN // out in the open, free to run
  if(role==='driver')p.stray={guest:true};else p.par={guest:true};p.leg={k:'stay',clip:'idle'};return p
 }
 // Half of the men in a lungi and a shirt of their own, with or without a beard.
 const dress=(p,k=.5)=>{if(random()<k&&p.a.role!=='woman'&&!p.vest)ph.village?.vest?.(p);return p}
 const rider=()=>random()<.35?someone(pick(['02','04']),'woman'):dress(someone(pick(['05','06','03']),'man'))
 const drop=p=>{const i=school.guests.indexOf(p);if(i>=0)school.guests.splice(i,1);if(p.down)ph.runover.free(p)}
 const place=(p,q,yaw,sat,clip)=>{p.px=q.x;p.py=q.y;p.pz=q.z;p.yaw=yaw;p.sat=sat;p.leg.clip=clip;p.leg.seat=sat>.5;p.ground=q.y;p.solid=sat<.05&&clip!=='ride'&&clip!=='drive'}
 // ---- the vehicles ------------------------------------------------------------
 const stock=new Map(),busy=new Set()
 async function vehicle(id){
  const model=await loadModel(id);scene.add(model);model.visible=false
  const cart=(isMotor(id)?driving:running)(world,id,[0,-80-6*stock.size,0],0,ph.surface);glide(cart.body);cart.body.setEnabled(false);cart.stand=0
  const lamps={};model.traverse(o=>{if(o.isMesh&&/^Lamp/.test(o.material.name)){const m=lamps[o.material.name]??=o.material.clone();if(!m.emissive.getHex())m.emissive.copy(m.color);m.emissiveIntensity=0;o.material=m}})
  return {id,car:cart,model,g:model,lamps}
 }
 const car=f=>f.v.car,local=(f,x,y,z)=>new V(x,y,z).applyQuaternion(car(f).body.rotation()).add(car(f).body.translation())
 const yawOf=f=>{const v=to.set(0,0,1).applyQuaternion(car(f).body.rotation());return atan2(v.x,v.z)}
 // Who is in front of it: him, those on foot, whatever else stands or drives.
 // How deep a vehicle that stands so would be in another one: 0 where it is free.
 function deep(ax,az,au,av,w,l,c){
  const dx=c.x-ax,dz=c.z-az;if(dx*dx+dz*dz>(l+c.len+1.4)**2)return 0
  let m=9;for(let i=0;i<4;i++){const X=i===0?au:i===1?av:i===2?c.ux:c.uz,Z=i===0?av:i===1?-au:i===2?c.uz:-c.ux,r=l*abs(au*X+av*Z)+w*abs(av*X-au*Z)+c.len*abs(c.ux*X+c.uz*Z)+c.half*abs(c.uz*X-c.ux*Z)-abs(dx*X+dz*Z);if(r<=0)return 0;m=min(m,r)}
  return m
 }
 // His own is one of them: nobody drives into it, nor through it.
 const others=f=>ph.danger.list.filter(c=>c.who!==f&&c.who!==f.v)
 const clash=f=>at=>{const K=KINDS[f.id],u=sin(at.yaw),w=cos(at.yaw),b=(K.f-K.b)/2;let m=0;for(const c of others(f))if(abs(c.y-at.y)<1.5)m=max(m,deep(at.x+u*b,at.z+w*b,u,w,K.w,(K.f+K.b)/2,c));return m}
 const touch=m=>m>0?m+.13:0
 // Where one lies, from his feet to his head; a resident only as long as he
 // lies: getting up he has his own body again and those parts are gone.
 const stretched=p=>[.1,.6,1.1,1.65].map(u=>new V(0,u*(p.k||1),0).applyQuaternion(p.down.q).add(p.down.pos))
 const limbs=a=>a.fall?.parts?.length&&!a.body.isEnabled()?a.fall.parts.filter((q,i)=>i%3===0).map(q=>q.body.translation()):null
 // Would he fit there, turned so? `moving`: those who walk count as well, or
 // only what stands about. `slip`: out of what he touches already he may go.
 const fits=f=>(x,z,yaw,moving,spare,slip)=>{
  const K=KINDS[f.id],u=sin(yaw),w=cos(yaw),b=(K.f-K.b)/2,y=car(f).body.translation().y,at=f.v.ai?.at,U=at?sin(at.yaw):0,W=at?cos(at.yaw):1
  for(const c of ph.danger.list)if(c.who!==f&&c.who!==f.v&&(moving||c.v<1.2)&&abs(c.y-y)<1.5&&deep(x+u*b,z+w*b,u,w,K.w+spare,(K.f+K.b)/2+spare,c)>(slip&&at?touch(deep(at.x+U*b,at.z+W*b,U,W,K.w+spare,(K.f+K.b)/2+spare,c)):0))return false
  const free=(px,pz,r)=>{const dx=px-x,dz=pz-z;if(dx*dx+dz*dz>16)return true;const g=dx*u+dz*w,l=dx*w-dz*u;return g>K.f+r||g<-K.b-r||abs(l)>K.w+r||!!slip&&!!at&&hypot(at.x+U*b-px,at.z+W*b-pz)<hypot(x+u*b-px,z+w*b-pz)-.05}
  if(!s.custody&&!s.riding&&!free(s.p.x,s.p.z,.3+spare))return false
  for(const a of ph.residents||[])if(a.model&&!a.aboard&&(moving||a.pause>0||a.fall)){const l=limbs(a);if(l){if(l.some(p=>!free(p.x,p.z,.28+spare)))return false;continue}const p=a.body.translation();if(!free(p.x,p.z,.2+spare))return false}
  for(const set of [school.people,school.ricks,school.strays,school.guests])for(const p of set)if(p.dist<100&&p.px===p.px&&!(p.sat>.5&&p.guest)&&p!==f.driver&&p.leg?.k!=='aboard'&&(p.down?stretched(p).some(q=>!free(q.x,q.z,.28+spare)):(moving||p.leg?.k!=='move')&&!free(p.px,p.pz,(p.half>.4?.6:.2)+spare)))return false
  for(const p of ph.village?.people||[])if(p.dist<60&&!p.hid&&p.px===p.px&&!p.leg?.room&&(p.down?stretched(p).some(q=>!free(q.x,q.z,.28+spare)):(moving||p.leg?.k!=='move')&&!free(p.px,p.pz,.2+spare)))return false
  return true
 }
 // One that comes from the side would be where he is going: he who has to waits.
 function crossing(f,at,v){
  const K=KINDS[f.id],u=sin(at.yaw),w=cos(at.yaw),b=(K.f-K.b)/2,go=max(v,2.2)
  for(const c of others(f)){
   if(!c.live||c.v<.7||abs(c.y-at.y)>1.5||hypot(c.x-at.x,c.z-at.z)>26)continue
   const g=(c.x-at.x)*u+(c.z-at.z)*w,along=c.ux*u+c.uz*w;if(g<-K.b||along>.75)continue
   if(!c.police&&list.indexOf(f)<list.indexOf(c.who))continue
   for(let q=.3;q<2.3;q+=.4)if(deep(at.x+u*(b+go*q),at.z+w*(b+go*q),u,w,K.w+.25,(K.f+K.b)/2+.4,{...c,x:c.x+c.ux*c.v*q,z:c.z+c.uz*c.v*q}))return {d:max(.5,(q-.45)*go+1.6),stop:true}
  }
  return null
 }
 function ahead(f){return (at,v,shift,dir=1,near=0)=>{
  let best=null;const K=KINDS[f.id],fx=sin(at.yaw)*dir,fz=cos(at.yaw)*dir,look=near||4+v*1.5
  const test=(x,z,stop,wide=.35)=>{const dx=x-at.x,dz=z-at.z,g=dx*fx+dz*fz,l=(dx*fz-dz*fx)*dir;if(g>.6&&g<look+K.f&&abs(l+shift)<K.w+.12+wide&&(!best||g-K.f<best.d))best={d:g-K.f,stop}}
  // One who lies in the road is as long as he is, and he who fights has no eyes
  // for the road: nobody drives past his elbows.
  const lies=p=>{for(const q of stretched(p))test(q.x,q.z,true,.28)}
  // What he drives counts with its whole length, not as a man of no size.
  const own=ph.danger.list.find(c=>c.own||c.mine);if(own)for(let e=0;e<4;e++){const z=own.len*(e/1.5-1);test(own.x+own.ux*z,own.z+own.uz*z,true,own.half)}else if(!s.custody)test(s.p.x,s.p.z,true,s.fall>0?.9:s.fight>0?1.1:.3)
  for(const a of ph.residents||[])if(a.model&&!a.aboard){const l=limbs(a);if(l){for(const p of l)test(p.x,p.z,true,.28);continue}const p=a.body.translation();test(p.x,p.z,false,a.angry>0?.7:.2)}
  for(const set of [school.people,school.ricks,school.strays,school.guests])for(const p of set)if(p.dist<100&&p.px===p.px&&!(p.sat>.5&&p.guest)&&!(p.leg?.k==='aboard')){if(p.down)lies(p);else test(p.px,p.pz,false,p.half>.4?.6:.22)}
  for(const p of ph.village?.people||[])if(p.dist<60&&!p.hid&&p.px===p.px&&p.px!==undefined&&!p.leg?.room){if(p.down)lies(p);else test(p.px,p.pz,false,.22)}
  for(const g of list)if(g!==f&&g.on){const p=car(g).body.translation();for(const z of [-.8,.8])test(p.x+z*sin(g.yaw||0),p.z+z*cos(g.yaw||0),true,KINDS[g.id].w)}
  for(const a of ph.police?.cars||[])if(!a.away&&a!==f.v){const p=a.g.position,w=to.set(0,0,1).applyQuaternion(a.g.quaternion);for(const z of s.custody?[-7,-4.6,-2,0,1.6]:[-2,0,1.6])test(p.x+z*w.x,p.z+z*w.z,true,.9)}
  for(const u of ph.transport?.all||[])if(u.slot&&!(s.riding&&u.cart===ph.transport.cart)){const p=u.cart.body.translation();if(hypot(p.x-at.x,p.z-at.z)<20){const w=to.set(0,0,1).applyQuaternion(u.cart.body.rotation()),[lo,hi]=/roadster|commuter|naked|sport/.test(u.id)?[-.8,.8]:[-1.7,1.2];for(let e=0;e<4;e++){const z=lo+(hi-lo)*e/3;test(p.x+z*w.x,p.z+z*w.z,true,.38)}}}
  if(dir===1&&!near&&!shift){const c=crossing(f,at,v);if(c&&(!best||c.d<best.d))best=c}
  return best}}
 // ---- where to ----------------------------------------------------------------
 const seen=(x,z)=>{to.set(x-cam.position.x,0,z-cam.position.z);const l=to.length();cam.getWorldDirection(ahead_);return l<9||l<74&&(to.x*ahead_.x+to.z*ahead_.z)/l>.35},ahead_=new V()
 // Down the left side of the road, as one drives here.
 function leftSide(way){return way.map((p,i)=>{const q=way[min(way.length-1,i+1)],o=way[max(0,i-1)],dx=q[0]-o[0],dz=q[1]-o[1],l=hypot(dx,dz)||1,k=min(1.15,max(0,(p[2]||3)/2-1.15));return [p[0]+dz/l*k,p[1]-dx/l*k,p[2]||3]})}
 function route(from,yawFrom){
  for(let i=0;i<7;i++){
   const a=yawFrom??random()*2*PI,A=from||[s.p.x+66*sin(a),s.p.z+66*cos(a)],b=(from?atan2(s.p.x-A[0],s.p.z-A[1]):a+PI)+(random()-.5)*1.5,B=[s.p.x+150*sin(b),s.p.z+150*cos(b)]
   const way=byRoad(A,B);if(!way||way.length<2||way.some(p=>p[2]<2.4))continue
   const pts=leftSide(way),line=polyline(pts.map(p=>[p[0],p[1]]));if(line.length<70)continue
   const o=sample(line,0,{});if(!from&&(far(o)<42||far(o)>96||seen(o.x,o.z)))continue
   let near=1e9,at=0;for(let d=0;d<line.length;d+=3){const l=far(sample(line,d,o));if(l<near){near=l;at=d}}
   if(near>34)continue
   return {pts,line,at,wide:pts[0][2]}
  }
  return null
 }
 // The points between two marks of the way.
 function part(r,a,b){const p=[],o={};sample(r.line,a,o);p.push([o.x,o.z]);for(let i=0;i<r.line.n;i++)if(r.line.s[i]>a+.6&&r.line.s[i]<b-.6)p.push([r.line.x[i],r.line.z[i]]);sample(r.line,b,o);p.push([o.x,o.z]);return p}
 // Off the road on its left, with room to stand.
 function verge(r,d,k=0){const a=sample(r.line,max(0,d-1.2),{}),b=sample(r.line,min(r.line.length,d+1.2),{}),dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz)||1,m=sample(r.line,d,{});for(const o of [1.75,1.5,2.1,1.3]){const x=m.x+dz/l*(o+k),z=m.z-dx/l*(o+k),y=level(x,z);if(y>.3&&!ph.danger.over(x,y,z,.4)&&(far({x,z})>30||ph.standing?.({x,y:y+.05,z})!==false))return {x,z,y,yaw:atan2(-dz,dx),fx:dx/l,fz:dz/l}}return null}
 function stopAt(r,most=32){for(let i=0;i<12;i++){const d=r.at+(random()-.45)*44;if(d<26||d>r.line.length-24)continue;const o=sample(r.line,d,{}),q=sample(r.line,d-7,{}),w=sample(r.line,d+7,{});if(far(o)<5||far(o)>most||list.some(f=>f.stop&&hypot(f.stop.x-o.x,f.stop.z-o.z)<9))continue;const e=atan2(o.x-q.x,o.z-q.z)-atan2(w.x-o.x,w.z-o.z);if(abs(atan2(sin(e),cos(e)))>.3)continue;const v=verge(r,d);if(v)return {d,...v}}return null}
 // ---- one of them, from the time he comes to the time he is gone ------------------
 const until=function*(f,most=1e9){let t=0;while(!f()&&t<most)t+=yield;return t<most},rest=t=>until(()=>false,t)
 function*both(...g){let live=g.map(x=>[x,x.next()]);while(live.some(([,r])=>!r.done)){const dt=yield;live=live.map(([x,r])=>[x,r.done?r:x.next(dt)])}}
 function*go(f,a,b){f.v.ai.follow(part(f.r,a,b),{speed:KINDS[f.id].speed*(.9+.2*random())});yield*until(()=>!f.v.ai?.busy,120);f.d=b}
 // Up to it, on to the seat; or down from it.
 const beside=(f,i)=>{const [x,,z]=KINDS[f.id].seats[i],k=x>0||f.id!=='family'?1:-1,p=local(f,k*(KINDS[f.id].w+.42),0,z+(f.id==='rickshaw'?.35:.1));p.y=level(p.x,p.z);return p}
 function*walk(p,x,z,v=1.35,near=.12){
  let t=0,held=0
  while(t<14){
   const dx=x-p.px,dz=z-p.pz,l=hypot(dx,dz);if(l<near||p.gone)break
   const dt=yield;t+=dt;if(p.act||p.down)continue
   // The player before his feet: he waits a moment, then goes round him.
   const mx=s.p.x-p.px,mz=s.p.z-p.pz,m=hypot(mx,mz),before=m<.95&&!s.riding&&abs(s.p.y-p.py)<1&&(mx*dx+mz*dz)/(m*l||1)>.35;let ux=dx/l,uz=dz/l
   if(before){held+=dt;if(held<.7&&l>.5){p.o.v=0;p.leg.k='stay';place(p,{x:p.px,y:p.py,z:p.pz},p.yaw+turn(atan2(dx,dz)-p.yaw)*min(1,dt*9),0,'idle');continue}
    const g=mx*uz-mz*ux>0?-1:1,a=ux+uz*g*1.5,b=uz-ux*g*1.5,h=hypot(a,b);ux=a/h;uz=b/h}else held=max(0,held-dt*.5)
   const go=min(l,v*dt),q={x:p.px+ux*go,z:p.pz+uz*go};q.y=level(q.x,q.z);p.o.v=v;p.leg.k='move';place(p,q,p.yaw+turn(atan2(ux,uz)-p.yaw)*min(1,dt*9),0,'walk')
  }
  p.o.v=0;p.leg.k='stay';p.leg.clip='idle'}
 const turn=a=>atan2(sin(a),cos(a))
 // He steps up on to its floor, turns and lets himself down on the seat: on his
 // feet till he is inside, and not sitting on the air beside it. `after`: how long
 // he lets the other one go first, a pace behind.
 const smooth=u=>u*u*(3-2*u),mix=(a,b,e)=>a.clone().lerp(b,e)
 const step_=(f,i)=>{const [x,,z]=KINDS[f.id].seats[i],K=KINDS[f.id],k=x>0||f.id!=='family'?1:-1;return local(f,k*min(K.w-.1,.5),K.drives?f.id==='family'?.45:.32:.42,z+(K.drives?.3:.42))}
 function*on(f,p,i,after=0){
  const b=beside(f,i);if(after){const yaw=yawOf(f);yield*walk(p,b.x-.9*sin(yaw),b.z-.9*cos(yaw),1.5,.2);yield*rest(after)}
  yield*walk(p,b.x,b.z,1.5,.15)
  const from=new V(p.px,p.py,p.pz),w=p.yaw,[x,y,z]=KINDS[f.id].seats[i],body=yawOf(f),inward=body+((KINDS[f.id].seats[i][0]>0||f.id!=='family')?-PI/2:PI/2);p.leg.k='stay'
  for(let t=0;t<1.35;){t+=yield;const u=min(1,t/.65),v=min(1,max(0,(t-.6)/.75)),e=smooth(u),g=smooth(v),q=mix(mix(from,step_(f,i),e),local(f,x,y,z),g);q.y+=.1*sin(u*PI);place(p,q,w+turn(inward-w)*e+turn(yawOf(f)-inward)*g,max(0,(g-.25)/.75),g>.45?'seat':'idle');p.solid=false}
  p.seat=i;f.riders.push(p)
 }
 function*off(f,p,after=0){
  if(after)yield*rest(after)
  const i=p.seat;if(i==null||!f.riders.includes(p))return
  const b=beside(f,i),y0=yawOf(f),w=y0+((KINDS[f.id].seats[i][0]>0||f.id!=='family')?PI/2:-PI/2);f.riders.splice(f.riders.indexOf(p),1);p.seat=null;const [x,y,z]=KINDS[f.id].seats[i],from=local(f,x,y,z)
  for(let t=0;t<1.25;){t+=yield;const g=smooth(min(1,t/.7)),u=smooth(min(1,max(0,(t-.65)/.6))),q=mix(mix(from,step_(f,i),g),b,u);place(p,q,y0+turn(w-y0)*g,max(0,1-g*1.3),g<.4?'seat':'idle');p.solid=u>.9}
  // Out of the way of the one who comes after him.
  const o=f.riders.length?-.75:0;if(o)yield*walk(p,b.x+.35*cos(y0)+o*sin(y0),b.z-.35*sin(y0)+o*cos(y0),1.2,.15)
 }
 // Two at one side: he who sits further in goes in first and comes out last.
 const inner=(f,i)=>f.id!=='family'&&KINDS[f.id].seats[i][0]<0
 const allOn=(f,l)=>both(...l.map((p,i)=>on(f,p,i,l.length>1&&!inner(f,i)&&f.id!=='family'?1.5:f.id==='family'?i*.4:0)))
 const allOff=(f,l)=>both(...l.map(p=>off(f,p,l.length>1&&inner(f,p.seat)?1:0)))
 const face=(p,q)=>{if(!p.act&&!p.down)p.yaw=atan2(q.px-p.px,q.pz-p.pz)}
 // Along the edge of the road and away, till nobody sees him any more.
 function stroll(p,r,d,way=1){p.job=(function*(){for(let i=1;i<12;i++){const e=d+way*i*7;if(e<2||e>r.line.length-2)break;const v=verge(r,e,-.2);if(!v)break;yield*walk(p,v.x,v.z,1.25,.4)}for(;;){yield}})();walkers.push(p)}
 const walkers=[]
 // ---- where they want to go, and the way there ------------------------------------
 const isHome=d=>d.k==='home'
 // As the road goes to that place; where it gets too narrow he is let off.
 function plan(from,d){
  let way=byRoad(from,d.at);if(!way||way.length<2)return null
  const n=way.findIndex((p,i)=>i&&p[2]<2.4);if(n>1)way=way.slice(0,n);else if(n===1)return null
  const pts=leftSide(way),line=polyline(pts.map(p=>[p[0],p[1]]));if(line.length<34)return null
  const r={pts,line,at:line.length,wide:3};for(let b=line.length-1.5;b>max(20,line.length-26);b-=2){const v=verge(r,b);if(v)return {r,stop:{d:b,...v}}}
  return null
 }
 // Not round the corner and not to the end of the world, and rather ahead than back.
 function whither(f,home){
  const o=car(f).body.translation(),from=[o.x,o.z],yaw=yawOf(f),l=d=>hypot(d.at[0]-o.x,d.at[1]-o.z)
  let all=home?[home]:[...PLACES.filter(d=>l(d)>75&&l(d)<460),...Array.from({length:4},()=>pick(HOMES)).filter(d=>l(d)>75&&l(d)<340)]
  if(f.id==='family')all=all.filter(d=>home||!isHome(d));if(f.id==='rickshaw')all=all.filter(d=>l(d)<260)
  const near=HOMES.filter(d=>l(d)>75&&l(d)<240);if(!home&&near.length&&f.id!=='family')all.push(pick(near))
  all=all.map(d=>[(cos(atan2(d.at[0]-o.x,d.at[1]-o.z)-yaw)>0?0:.6)+random(),d]).sort((a,b)=>a[0]-b[0])
  for(const [,d] of all.slice(0,5)){const w=plan(from,d);if(w&&w.r.line.length>(home?0:70)&&w.r.line.length<900)return {to:d,...w}}
  return null
 }
 const fee=(f,m)=>f.id==='rickshaw'?m>260?1:0:m>420?2:m>230?1:0
 const clearOf=(f,q,l)=>{const o=car(f).body.translation();return hypot(o.x-q.x,o.z-q.z)<l}
 // To the one who waits: a word about where to and how much, and he gets on.
 function*fetch(f){
  const q=f.stop,w=f.waits;f.dest=null
  yield*both(go(f,f.d||0,q.d),(function*(){yield*until(()=>clearOf(f,q,22),120);w[0].leg.clip='hail';if(f.id!=='family')deal(f,w[0],'hail',true)})())
  yield*rest(.35)
  const p=w[0],trip=whither(f,f.homeward?f.homeward:null),well=!!trip&&w.every(p=>!p.gone&&!p.act&&!p.down);p.leg.clip='idle'
  if(!well){for(const p of w)stroll(p,f.r,q.d);f.waits=null;return}
  face(p,f.driver||p);f.fee=fee(f,trip.r.line.length)
  if(f.id!=='family'){
   deal(f,f.driver,'where');yield*rest(1.5);deal(f,p,trip.to.line);p.leg.clip='talk';yield*rest(2.5);deal(f,f.driver,PRICE[f.fee]);p.leg.clip='idle';yield*rest(1.8);deal(f,p,'deal');yield*rest(.7)
   if(w.some(p=>p.act||p.down)){for(const p of w)stroll(p,f.r,q.d);f.waits=null;return}
  }
  f.waits=null;f.loose=[...w];yield*allOn(f,w);f.loose=null;yield*rest(.5)
  f.dest=trip.to;f.r=trip.r;f.stop=trip.stop;f.d=0;f.fresh=true;f.homeward=null
 }
 // To where they want to go, and not anywhere else.
 function*carry(f){
  if(!f.fresh){const o=car(f).body.translation(),w=f.dest&&plan([o.x,o.z],f.dest)||whither(f);if(!w){f.dest=null;yield*rest(1)}else{f.dest=w.to||f.dest;f.r=w.r;f.stop=w.stop;f.d=0}}
  f.fresh=false;const q=f.stop,all=[...f.riders];if(!q){f.riders=[];all.forEach(drop);return}
  yield*both(go(f,f.d||0,q.d),(function*(){yield*until(()=>clearOf(f,q,11),200);deal(f,all[0],'here',true)})())
  yield*rest(.35);f.loose=all;yield*allOff(f,all);const p=all[0]
  if(f.id==='family'){yield*visit(f,all);f.loose=null;return}
  if(!p.act&&!p.down){face(p,f.driver||p);p.leg.clip='pay';deal(f,p,random()<.5?PAID[f.fee||0]:'pay');yield*rest(1.9);p.leg.clip='idle';deal(f,f.driver,'thanks');yield*rest(.9)}
  f.loose=null;arrive(f,all);out.done++;out.log.push([f.id,f.dest?.k,...q.d?[q.x|0,q.z|0]:[]]);if(out.log.length>20)out.log.shift();f.dest=null;f.stop=null
 }
 // Through the gate he came for, till nobody sees him any more.
 function arrive(f,all){const d=f.dest,r=f.r,e=f.stop.d;all.forEach((p,i)=>{if(!d||hypot(d.at[0]-p.px,d.at[1]-p.pz)>16)return stroll(p,r,e+i*.9);p.job=(function*(){yield*walk(p,d.at[0]+i*.6,d.at[1],1.25,.5);if(d.gate)yield*walk(p,d.gate[0]+i*.5,d.gate[1],1.25,.5);for(;;)yield})();walkers.push(p)})}
 // The family looks to its affairs while the driver waits, and is taken home again.
 function*visit(f,all){
  const d=f.dest,back=all.map(p=>[p.px,p.pz]);if(!d||d===f.home){arrive(f,all);f.dest=null;f.stop=null;f.over=true;return}
  yield*both(...all.map((p,i)=>(function*(){yield*rest(i*.5);yield*walk(p,d.at[0]+(i-1)*.8,d.at[1]+.3*i,1.2,.6);p.leg.clip='talk'})()));yield*rest(16+14*random())
  yield*both(...all.map((p,i)=>(function*(){p.leg.clip='idle';yield*walk(p,...back[i],1.2,.3)})()));yield*allOn(f,all);f.dest=f.home;f.fresh=false
 }
 // Empty: along the road till another one waves to him.
 function look(f){
  const o=car(f).body.translation(),r=route([o.x,o.z]);if(!r)return false
  f.r=r;f.d=0;f.stop=null
  for(let i=0;i<3&&!f.stop;i++){const q=stopAt(r,60);if(q&&!seen(q.x,q.z)&&q.d>30)f.stop=q}
  if(f.stop)wait(f,group(f));return true
 }
 function*life(f){
  for(let i=0;i<60&&!f.over;i++){
   if(f.riders.length)yield*carry(f)
   else if(f.waits)yield*fetch(f)
   else if(f.id==='family'||!look(f))break
   else if(!f.waits)yield*go(f,0,f.r.line.length)
  }
  const o=car(f).body.translation(),r=route([o.x,o.z]);if(r){f.r=r;yield*go(f,0,r.line.length)}
 }
 const group=f=>Array.from({length:f.id==='family'?3:random()<.4?2:1},(_,i)=>f.id==='family'?someone(['06','04','02'][i],i?'woman':'man'):rider())
 function wait(f,g){f.waits=g;g.forEach((p,i)=>{const v=i?verge(f.r,f.stop.d-i*.8)||f.stop:f.stop;place(p,{x:v.x,y:v.y,z:v.z},f.stop.yaw,0,'idle')})}
 // ---- coming and going ----------------------------------------------------------
 // One on the way to a place near him: from out of sight, along the road there.
 function inbound(d){
  for(let i=0;i<6;i++){const a=random()*2*PI,w=plan([s.p.x+72*sin(a),s.p.z+72*cos(a)],d);if(!w)continue;const o=sample(w.r.line,0,{});if(far(o)<42||far(o)>100||seen(o.x,o.z)||w.r.line.length>240)continue;return {to:d,...w}}
  return null
 }
 const trips=[]
 async function appear(id,due){
  // There are two of each about, but only one car of the rich house.
  const key=id==='family'?id:[id,id+'2'].find(k=>!list.some(f=>f.key===k));if(!key||busy.has(key)||list.some(f=>f.key===key))return
  let got=null;const here=[...PLACES,...HOMES].filter(d=>far({x:d.at[0],z:d.at[1]})<48&&(id!=='family'||!isHome(d)))
  if(due){got=inbound(due.to);if(!got)return}else if(here.length&&random()<.45)got=inbound(pick(here))
  const r=got?.r||route();if(!r)return
  let v
  if(id==='family'){if(ph.politics?.owns)return;v=ph.police?.family;if(!v||v.ai||v.taken||ph.police.seat.car===v&&ph.police.seat.state!=='out'||!v.away&&far(v.g.position)<70)return}
  else{busy.add(key);try{v=stock.get(key)||await vehicle(id);stock.set(key,v)}catch(e){out.errors.push(String(e));return}finally{busy.delete(key)}}
  const K=KINDS[id],f={id,key,v,r,on:true,riders:[],waits:null,hit:null,t:0,d:0}
  const o=sample(r.line,0,{}),q=sample(r.line,2,{}),yaw=atan2(q.x-o.x,q.z-o.z)
  if(ph.danger.over(o.x,level(o.x,o.z),o.z,2.4))return
  const m=isMotor(id)?make(id):{front:.55,rear:-1.28}
  v.away=false;v.car.body.setEnabled(true);v.car.running=true;v.ai||patrol(v,ph,{ground:level,ahead:ahead(f),clash:clash(f),fits:fits(f),front:m.front,rear:m.rear}).take();v.ai.put(o.x,o.z,yaw)
  ph.wreck?.wounds.get(v.car)?.mend();if(id!=='family')v.model.visible=true
  f.driver=dress(someone(pick(['05','06']),'driver'),.65)
  f.home=id==='family'?{k:'house',at:v.home,gate:null}:null;f.fee=due?.fee||0
  // They are in it already, on their way to a place near him; or one waits at the roadside.
  if(got){f.dest=got.to;f.stop=got.stop;f.fresh=true;const g=due?due.who.map(w=>{const p=someone(w.look,w.role,w);p.cloth.copy(w.was.cloth);if(w.was.vest)for(const k of ['vest','low','beard','shirt','hand','cap','wears','lib','topi'])p[k]=w.was[k];return p}):group(f);g.forEach((p,i)=>{p.seat=i;f.riders.push(p)});f.fee=due?due.fee:fee(f,150+random()*300)}
  else{f.stop=stopAt(r);if(f.stop&&!seen(f.stop.x,f.stop.z))wait(f,group(f));else f.stop=null}
  ride(f);f.run=life(f);f.run.next();list.push(f);out.made++
 }
 function vanish(f,keep=false){
  const i=list.indexOf(f);if(i>=0)list.splice(i,1);f.on=false
  // Out of his sight they still get to where they are going: he may meet them there.
  if(!keep&&f.riders.length&&f.dest&&f.id!=='family'&&!f.hit){const o=car(f).body.translation();trips.push({id:f.id,to:f.dest,fee:f.fee,due:t+hypot(f.dest.at[0]-o.x,f.dest.at[1]-o.z)*1.25/KINDS[f.id].speed,who:f.riders.map(p=>({i:p.a.i,phase:p.a.phase,look:p.a.look,role:p.a.role,was:p}))});if(trips.length>5)trips.shift()}
  for(const p of [f.driver,...f.riders,...f.waits||[]])if(p&&!keep)drop(p)
  const {v}=f;v.ai?.free();v.car.running=false
  if(f.id==='family'){if(!keep){v.away=true;v.g.visible=false;v.car.body.setTranslation({x:v.home[0],y:-40,z:v.home[1]},false);v.car.body.setEnabled(false)}}
  else{v.model.visible=false;v.car.body.setTranslation({x:0,y:-80-6*list.length,z:0},false);v.car.body.setEnabled(false)}
 }
 // Everybody in it where his seat is.
 function ride(f){
  const K=KINDS[f.id],yaw=f.yaw=yawOf(f),o=car(f).body.translation()
  if(f.driver&&!f.driver.act&&!f.driver.out){if(K.drives)place(f.driver,local(f,...K.drives),yaw,1,'drive');else{place(f.driver,{x:o.x,y:o.y,z:o.z},yaw,0,'ride');f.driver.o.v=abs(f.v.ai?.speed||0)}}
  for(const p of f.riders)if(p.seat!=null)place(p,local(f,...K.seats[p.seat]),yaw,1,'seat')
 }
 // ---- run into by him: from now on it is a thing with weight ------------------------
 const was=new V()
 // How fast his own runs into it where the two touch, or will within a moment.
 function blow(f,b,V0){
  const c=ph.danger.list.find(c=>c.own||c.mine);if(!c)return 0
  const K=KINDS[f.id],at=f.v.ai.at,u=sin(at.yaw),w=cos(at.yaw),k=(K.f-K.b)/2,v=b.linvel(),vx=v.x-V0*u,vz=v.z-V0*w,x=at.x+u*k,z=at.z+w*k,dx=x-c.x,dz=z-c.z,L=(K.f+K.b)/2;if(abs(c.y-at.y)>1.5||hypot(dx,dz)>L+c.len+2)return 0
  let least=9,close=0;for(const [X,Z] of [[u,w],[w,-u],[c.ux,c.uz],[c.uz,-c.ux]]){const m=L*abs(u*X+w*Z)+K.w*abs(w*X-u*Z)+c.len*abs(c.ux*X+c.uz*Z)+c.half*abs(c.uz*X-c.ux*Z)-abs(dx*X+dz*Z),n=(vx*X+vz*Z)*(dx*X+dz*Z<0?-1:1);if(m+max(0,n)*.05+.04<=0)return 0;if(m<least){least=m;close=n}}
  return close
 }
 function struck(f,dt){
  const b=mine(),o=car(f).body.translation()
  if(!f.hit){
   if(!b||!f.v.ai)return
   const V0=f.v.ai.speed,close=blow(f,b,V0)
   // Only a real blow takes the wheel out of his hands: not one who passes close
   // by, and not a nudge. There he just stops.
   if(close>(isMotor(f.id)?3.4:2.6)){f.hit={t:0,over:0,hard:close>7};f.v.ai.free();car(f).body.setLinvel({x:V0*sin(f.yaw),y:0,z:V0*cos(f.yaw)},true);was.set(V0*sin(f.yaw),0,V0*cos(f.yaw));f.last=was.clone()}
   return
  }
  const h=f.hit,c=car(f),v=c.body.linvel();h.t+=dt;c.running=false;c.step(dt,{brake:h.felt?.9:.5})
  // His foot is on the brake, and three wheels are not thrown over by a push.
  if(!h.hard&&h.t<4){const w=to.copy(c.body.angvel()),up=new V(0,1,0).applyQuaternion(c.body.rotation()),yawing=w.dot(up),e=min(1,dt*9);w.multiplyScalar(1-e).addScaledVector(up,yawing*e);const lift=up.clone().cross(new V(0,1,0));w.addScaledVector(lift,min(1,dt*20)*(up.y<.94?3:0));c.body.setAngvel(w,true);if(v.y>.5)c.body.setLinvel({x:v.x,y:.5,z:v.z},true)}
  const jolt=hypot(v.x-f.last.x,v.z-f.last.z);if(jolt>1.4&&!h.felt){h.felt=true;ph.wreck?.blow(c,f.v.g,f.last);say(f.driver,'ram');say(f.riders[0],'scare')}
  f.last.set(v.x,0,v.z)
  const top=to.set(0,1,0).applyQuaternion(c.body.rotation()).y
  if(top<.45){h.over+=dt;if(!h.out){h.out=true;for(const p of [f.driver,...f.riders]){if(!p)continue;const k=p===f.driver?-1:1,q={x:o.x+k*1.7*cos(f.yaw)+.6*random(),z:o.z-k*1.7*sin(f.yaw)+.6*random()};q.y=level(q.x,q.z);p.out=true;if(p.seat!=null)p.kept=p.seat;p.seat=null;p.leg.k='stay';place(p,q,atan2(o.x-q.x,o.z-q.z),0,'cower')}}}
  if(h.over>4.5&&top<.96){const n=new V(0,1,0).applyQuaternion(c.body.rotation()).cross(new V(0,1,0));if(n.lengthSq()<1e-3)n.set(sin(f.yaw),0,cos(f.yaw));c.body.setAngvel(n.normalize().multiplyScalar(1.7),true);c.body.setLinvel({x:v.x*.9,y:max(v.y,.35),z:v.z*.9},true)}
  // It stands on its wheels again: everyone back in, and on.
  const m=b&&b.translation();if(h.t>3.2&&top>.95&&hypot(v.x,v.z)<.35&&(!m||hypot(m.x-o.x,m.z-o.z)>4.4||h.t>14)&&!(b&&hypot(b.linvel().x,b.linvel().z)>2&&hypot(m.x-o.x,m.z-o.z)<7)){
   const {x,z}=o,yaw=yawOf(f);for(const p of [f.driver,...f.riders])if(p?.out){p.out=false;if(p.kept!=null){p.seat=p.kept;p.kept=null}}
   f.hit=null;c.running=true;const K=isMotor(f.id)?make(f.id):{front:.55,rear:-1.28};patrol(f.v,ph,{ground:level,ahead:ahead(f),clash:clash(f),fits:fits(f),front:K.front,rear:K.rear}).take();void x,z,yaw
if(f.waits)for(const p of f.waits)stroll(p,f.r,f.stop.d);f.waits=null;f.stop=null;f.fresh=false;f.d=0;f.run=life(f);f.run.next()
  }
 }
 // ---- his fists on it, or on those who sit in it ------------------------------------
 // Some back off and drive for their lives, some jump down and leave it standing
 // there, and now and then one gets down and hits back.
 const shriek=p=>school.mind.say(p,p.a.role==='woman'?'বাঁচান! বাঁচান!':pick(['ও মাগো!','পালা! পালা!','ভাই, মাইরেন না!']),2.4)
 function scatter(p,r,d,loud){if(p.gone||p.down)return;if(!walkers.includes(p))stroll(p,r,min(r.line.length-4,max(4,d)));if(p.act)return;const a=school.mind.flee(p,null);if(a)a.shock=.2+.4*random();if(loud)shriek(p)}
 // Those who were just getting on or off stand beside it.
 function strand(f){const l=(f.loose||[]).filter(p=>!f.riders.includes(p)&&!walkers.includes(p));f.loose=null;for(const p of l){if(p.sat>.05){const q={x:p.px,z:p.pz};q.y=level(q.x,q.z);place(p,q,p.yaw,0,'idle')}p.seat=null}return l}
 // What stands within reach of his arm: a passenger on foot, or a vehicle.
 function mark(reach=1.35,cone=.3){
  let best=null;const fx=sin(s.angle),fz=cos(s.angle)
  const test=(x,z,what,far_=reach)=>{const dx=x-s.p.x,dz=z-s.p.z,d=hypot(dx,dz)||.01;if(d<far_&&(dx*fx+dz*fz)/d>cone&&(!best||d<best.d))best={...what,d,x:dx/d,z:dz/d}}
  for(const p of school.guests)if(p.px===p.px&&!p.down&&p.sat<.05&&p.leg?.clip!=='ride'&&abs(p.py-s.p.y)<1)test(p.px,p.pz,{p})
  for(const f of list){
   const o=car(f).body.translation(),K=KINDS[f.id];if(abs(o.y-s.p.y)>1.4||far(o)>5)continue
   const c=cos(f.yaw||0),n=sin(f.yaw||0),dx=s.p.x-o.x,dz=s.p.z-o.z,l=min(K.w,max(-K.w,dx*c-dz*n)),g=min(K.f,max(-K.b,dx*n+dz*c))
   test(o.x+l*c+g*n,o.z-l*n+g*c,{f},reach-.25)
  }
  const k=school.lanes?.reachable(reach-.25);if(k)test(k.x,k.z,{k:k.k})
  return best
 }
 function strike(name,turned){
  const m=mark(1.5)||turned&&mark(1.5,-.5);if(!m)return false
  ph.law?.other('blow',name==='shove'?.4:1)
  if(m.k)return school.lanes.attacked(m.k)
  if(m.p){
   const p=m.p,f=list.find(f=>f.waits?.includes(p)||f.loose?.includes(p)||f.driver===p)
   if(!p.act){ph.memory?.wrong('hit',p);school.mind.begin(p,'reel',{dx:m.x,dz:m.z,push:name==='shove'?.8:1,next:()=>school.mind.flee(p,null)});shriek(p)}
   if(f&&f.driver!==p)startle(f);return true
  }
  startle(m.f);return true
 }
 function startle(f){
  if(f.hit){if(f.driver&&!(f.cried>t)){f.cried=t+3;shriek(f.driver)}return}
  if(!f.v.ai||!f.driver||f.driver.out||f.fear>t-1.4)return
  const again=!!f.fear;f.fear=t;f.stopped=0
  const group=[...f.waits||[],...strand(f)],d=f.stop?.d??f.d??0;f.waits=null;group.forEach((p,i)=>scatter(p,f.r,d+i,i<1))
  f.v.ai.stop();ph.memory?.wrong('hit',f.driver)
  const n=f.driver.nature,u=random(),how=again?(n==='tough'&&u<.4?'fight':'leave'):n==='tough'&&u<.6?'fight':n==='afraid'?u<.75?'leave':'drive':u<.75?'drive':'leave'
  f.run=how==='drive'?escape(f):quit(f,how);out.fled=(out.fled||0)+1;(out.how??={})[how]=(out.how[how]||0)+1
 }
 // He is out of his seat before one can count to three, and gone.
 // One sees him jump down, and those he carried too.
 function*quit(f,how){
  if(how!=='fight')shriek(f.driver);yield*rest(how==='fight'?.35:.5)
  const o=car(f).body.translation(),side=f.side=((s.p.x-o.x)*cos(f.yaw)-(s.p.z-o.z)*sin(f.yaw))>0?-1:1,all=[f.driver,...f.riders].filter(Boolean)
  const jumps=all.map((p,i)=>{const from={x:p.px,y:p.py,z:p.pz,yaw:p.yaw,sat:p.sat},k=!i&&how==='fight'?-side:side;out_(f,p,k);if(i>1){p.px-=(i-1)*.7*sin(f.yaw);p.pz-=(i-1)*.7*cos(f.yaw)}p.out=true;return [p,from,{x:p.px,y:p.py,z:p.pz,yaw:p.yaw}]})
  for(let t=0;t<.55;){for(const [p,a,b] of jumps){const u=min(1,t/.55),e=smooth(u);place(p,{x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*u*u+.22*sin(u*PI),z:a.z+(b.z-a.z)*e},a.yaw+turn(b.yaw-a.yaw)*e,max(0,a.sat*(1-e*1.8)),e<.4&&a.sat>.5?'seat':'idle');p.solid=false}t+=yield}
  for(const [p,,b] of jumps)place(p,b,b.yaw,0,'idle')
  f.quit=how;for(;;)yield
 }
 function leaveIt(f,how){
  const o=car(f).body.translation(),{r,yaw}=f,at={x:o.x,y:o.y+.03,z:o.z},rich=f.id==='family',bent=ph.wreck?.wounds.get(f.v.car)?.save(),d=max(4,f.d||r.at)
  if(!rich){f.v.ai?.free();car(f).body.setEnabled(false);if(!ph.transport?.deliver?.(f.id,at,yaw,bent,true)){f.driver.out=false;f.riders.forEach((q,i)=>{q.out=false;q.seat=i});car(f).body.setEnabled(true);patrol(f.v,ph,{ground:level,ahead:ahead(f),clash:clash(f),fits:fits(f),front:isMotor(f.id)?make(f.id).front:.55,rear:isMotor(f.id)?make(f.id).rear:-1.28}).take();f.run=escape(f);return false}}
  const p=f.driver;for(const q of [p,...f.riders])q.out=false
  f.riders.forEach((q,i)=>scatter(q,r,d+i,i<1))
  drop(p);const thing={stray:p,taken:true,nature:p.nature,car:true,px:p.px,pz:p.pz,yaw};p.stray=thing;p.guest=false;p.born=school.mindClock();p.act={k:'idle',t:0,x:p.px,z:p.pz,yaw:p.yaw,v:0,clip:'idle',still:false};school.strays.push(p)
  if(how==='fight'){school.mind.say(p,pick(['আয় দেখি!','আজকে তোর খবর আছে!','বেশি বাড়ছস!']));const a=ph.fray?.enlist(p)&&ph.fray.actor(p);if(a){a.brave=true;a.angry=10}}
  else{const a=school.mind.flee(p,null);if(a)a.shock=.12}
  f.driver=null;f.riders=[];f.waits=null;vanish(f,rich)
  if(rich){f.v.car.running=true;f.v.car.body.setLinvel({x:0,y:0,z:0},true)}
  return true
 }
 // The way that takes him furthest from here soonest.
 function away(f){
  const o=car(f).body.translation(),from=[o.x,o.z],a=atan2(o.x-s.p.x,o.z-s.p.z);let best=null,most=-1e9
  for(let i=0;i<9;i++){
   const b=i<2?f.yaw+(i?PI:0):a+(random()-.5)*(i<6?1.8:4),way=byRoad(from,[o.x+150*sin(b),o.z+150*cos(b)]);if(!way||way.length<2||way.some(p=>p[2]<2.4))continue
   const pts=leftSide(way),line=polyline(pts.map(p=>[p[0],p[1]]));if(line.length<55)continue
   const q=sample(line,14,{}),w=sample(line,45,{}),k=far(q)*1.5+far(w)+(cos(atan2(q.x-o.x,q.z-o.z)-f.yaw)>0?7:0);if(k>most){most=k;best={pts,line,at:line.length/2,wide:3}}
  }
  return best
 }
 function*giveUp(f){
  const all=[...f.riders];f.v.ai.stop();yield*rest(.6)
  if(all.length){f.loose=all;yield*allOff(f,all);f.loose=null;all.forEach((p,i)=>stroll(p,f.r,min(f.r.line.length-4,max(4,r0(f)+i))))}
  f.dest=null;f.stop=null;f.fresh=false
  const r=away(f);if(r){f.r=r;f.d=0;f.v.ai.blocked=0;f.v.ai.follow(part(r,0,r.line.length),{speed:KINDS[f.id].speed*.8});yield*until(()=>!f.v.ai?.busy,120)}
  f.gaveUp=false;yield*life(f)
 }
 // Where on his way he stands.
 function r0(f){const o=car(f).body.translation(),q={};let b=1e9,at=0;for(let d=0;d<f.r.line.length;d+=2){sample(f.r.line,d,q);const l=hypot(q.x-o.x,q.z-o.z);if(l<b){b=l;at=d}}return at}
 function*escape(f){
  if(f.riders[0])shriek(f.riders[0]);shriek(f.driver);yield*rest(.3)
  for(let i=0;i<4;i++){
   const o=car(f).body.translation(),dx=s.p.x-o.x,dz=s.p.z-o.z,g=dx*sin(f.yaw)+dz*cos(f.yaw),l=abs(dx*cos(f.yaw)-dz*sin(f.yaw)),K=KINDS[f.id]
   if(g>0&&g<K.f+7&&l<K.w+1.3){f.v.ai.back(i?4:7,4.4);yield*until(()=>!f.v.ai?.busy,7)}
   const r=away(f);if(!r)break
   f.r=r;f.stop=null;f.fresh=false;f.dest=null;f.v.ai.blocked=0
   f.v.ai.follow(part(r,0,r.line.length),{speed:K.speed*1.45})
   yield*until(()=>!f.v.ai?.busy||f.v.ai.blocked>1.3&&far(car(f).body.translation())<6||f.v.ai.blocked>7,90)
   if(far(car(f).body.translation())>26){if(!f.v.ai?.busy)return;yield*until(()=>!f.v.ai?.busy,60);return}
  }
  yield*quit(f,'leave')
 }
 // ---- taken from him ---------------------------------------------------------------
 const DELIVER=new Set(['cng','easybike','porag','rickshaw'])
 function out_(f,p,k){const o=car(f).body.translation(),w=KINDS[f.id].w+.6,z=p===f.driver?.3:-.7,q={x:o.x+k*w*cos(f.yaw)+z*sin(f.yaw),z:o.z-k*w*sin(f.yaw)+z*cos(f.yaw)};q.y=level(q.x,q.z);p.seat=null;p.leg.k='stay';place(p,q,atan2(s.p.x-q.x,s.p.z-q.z),0,'idle')}
 function angry(f,k){
  const p=f.driver;if(!p)return;drop(p);const thing={stray:p,taken:true,nature:p.nature,car:true};p.stray=thing;p.guest=false;p.born=school.mindClock();p.act={k:'idle',t:0,x:p.px,z:p.pz,yaw:p.yaw,v:0,clip:'idle',still:false};school.strays.push(p)
  school.mind.begin(p,'reel',{dx:k*cos(f.yaw),dz:-k*sin(f.yaw),push:.9,next:()=>school.mind.rob(thing,p)})
 }
 function rob(f){
  const o=car(f).body.translation(),side=((s.p.x-o.x)*cos(f.yaw)-(s.p.z-o.z)*sin(f.yaw))>0?-1:1,at={x:o.x,y:o.y+.03,z:o.z},yaw=f.yaw,bent=ph.wreck?.wounds.get(f.v.car)?.save()
  if(!ph.transport?.deliver)return false
  const {r}=f;f.v.ai?.free();car(f).body.setEnabled(false);if(!ph.transport.deliver(f.id,at,yaw,bent)){car(f).body.setEnabled(true);return false}
  out_(f,f.driver,side);for(const p of [...f.riders]){out_(f,p,side);say(p,'scare');stroll(p,r,min(r.line.length-4,max(4,f.d||r.at)))}
  angry(f,side);f.driver=null;f.riders=[];if(f.waits)for(const p of f.waits)stroll(p,r,f.stop.d);f.waits=null;vanish(f);return true
 }
 const able=()=>!s.riding&&!s.boating&&!s.pushing&&!s.swim&&!s.fall&&!s.carry&&s.ground&&!s.rest&&!s.vault&&!s.custody&&!ph.police?.driving
 const close=()=>able()?list.filter(f=>DELIVER.has(f.id)&&!f.hit&&(f.v.ai?.speed??9)<3.2).map(f=>[far(car(f).body.translation()),f]).filter(a=>a[0]<2.7).sort((a,b)=>a[0]-b[0])[0]:null
 const board={on:false,going:false,far:9,get door(){return near_?.id!=='rickshaw'},go(){const c=close();return c?rob(c[1]):false}};let near_=null
 out.board=board;out.mark=mark;out.strike=strike;out.startle=startle
 // The rich man's car driven off by him.
 const his=a=>list.find(f=>f.v===a)
 out.halted=a=>{const f=his(a);return !!f&&!f.hit&&!f.waits&&f.v.ai?.speed<2.6}
 out.yields=a=>{const f=his(a),{r}=f;out_(f,f.driver,-1);for(const p of [...f.riders]){out_(f,p,1);p.px+=random()*.8-.4;say(p,'scare');stroll(p,r,min(r.line.length-4,max(4,f.d||r.at)))}angry(f,-1);f.driver=null;f.riders=[];vanish(f,true);a.car.running=true;a.car.body.setLinvel({x:0,y:0,z:0},true)}
 out.robbed=a=>{ph.law?.other('rob',4);a.taken=true}
 // ---- every frame ----------------------------------------------------------------
 let next=6,t=0
 function update(dt){
  if(!school.ready||!(dt>0))return
  t+=dt
  const on=!s.visit&&!s.sleep&&!s.custody&&s.p.y>-1&&!s.boating
  for(let i=trips.length;i--;){const q=trips[i];if(t<q.due-9)continue;trips.splice(i,1);if(t<q.due+25&&on&&far({x:q.to.at[0],z:q.to.at[1]})<70)appear(q.id,q).catch(e=>out.errors.push(String(e)))}
  if((next-=dt)<0){next=1.6+random()*2;if(on&&!out.off&&list.length<(night()?2:most)&&list.filter(f=>f.v.ai?.blocked>2&&far(car(f).body.translation())<50).length<2){const all=['cng','easybike','porag','rickshaw','rickshaw',...(ph.politics?.owns?[]:['family'])],free=all.filter(id=>!list.some(f=>f.id===id)),ids=free.length>1?free:all.filter(id=>id!=='family');appear(out.want||pick(ids)).catch(e=>out.errors.push(String(e)))}}
  for(const f of [...list]){
   const o=car(f).body.translation()
   if(far(o)>(f.riders.length?122:104)||!Number.isFinite(o.x)){vanish(f);continue}
   f.t+=dt;struck(f,dt)
   if(!f.hit&&f.v.ai){f.v.ai.tick(dt);const over=f.run.next(dt).done;if(f.quit){const how=f.quit;f.quit=null;if(leaveIt(f,how))continue}if(over&&(far(o)>50||f.over||!f.v.ai.busy&&!seen(o.x,o.z))){vanish(f);continue}}
   // The road is shut and stays shut: those who ride get down and go on on foot,
   // and he turns round and looks for work the other way.
   if(!f.hit&&!f.gaveUp&&f.v.ai?.blocked>14&&f.id!=='family'&&!f.waits&&!f.loose&&!f.fear){f.gaveUp=true;f.run=giveUp(f);f.run.next();out.turned=(out.turned||0)+1}
   // Held up for long by something that does not move: he turns off, unseen.
   if(f.v.ai?.blocked>12&&!seen(o.x,o.z)){vanish(f);continue}
   ride(f)
  }
  for(const p of [...walkers]){if(p.act||p.down)continue;p.job.next(dt);if(p.dist>58||p.dist>26&&!seen(p.px,p.pz)){p.gone=true;walkers.splice(walkers.indexOf(p),1);drop(p)}}
  const c=close();near_=c?.[1]||null;board.on=!!c;board.far=c?c[0]:9
 }
 function paint(){
  const dark=night()
  for(const f of list){if(f.id==='family'){f.v.head=dark;continue}f.v.car.sync(f.v.model);const L=f.v.lamps,set=(n,k)=>{if(L[n])L[n].emissiveIntensity=L[n].userData.broken?0:k};set('LampHead',dark?3.5:0);set('LampBrake',(f.v.ai?.speed??0)<.5?2.4:dark?.6:0)}
 }
 // For the engine that is heard: the nearest that runs.
 const heard=()=>{const own=ph.politics?.heard?.(34);let b=null,d=own?.d??34;for(const f of list){const l=far(car(f).body.translation());if(l<d&&isMotor(f.id)&&!f.hit){d=l;b=f}}return b?{kind:b.id,at:car(b).body.translation(),speed:abs(b.v.ai?.speed||0),d}:own||null}
 // Eyes for others who drive here, and a machine for them.
 out.sense=f=>({ahead:ahead(f),clash:clash(f),fits:fits(f)});out.vehicle=vehicle;out.leftSide=leftSide;out.kinds=KINDS
 return Object.assign(out,{update,paint,heard,appear,vanish,rob,KINDS})
}

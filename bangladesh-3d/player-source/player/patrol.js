// A police car with somebody at the wheel who knows the roads: along the way it
// is given, slower in the bends and for whoever is in front, and it can turn
// round where it stands. It is moved, not pushed; the player's own driving is
// the business of running.js.
import * as T from 'three'
import {showing} from './between.js'
import {polyline,sample,byRoad,onRoad,smooth} from './school/plan.js'
const V=T.Vector3,Q=T.Quaternion,{floor,ceil,sin,cos,hypot,atan2,abs,min,max,PI,sqrt,tan}=Math,clamp=T.MathUtils.clamp
const diff=(a,b)=>atan2(sin(a-b),cos(a-b)),LOCK=.62
export const YARD={x:102,z:87,gate:96}
// `front` and `rear`: where its axles are.
export function patrol(a,ph,{ground,ahead,front:A=1.34,rear:B=-1.75,around=null,clash=null,fits=null}){
 const BASE=A-B
 const {world,R}=ph,body=a.car.body,at={x:0,y:0,z:0,yaw:0,pitch:0},q=new Q(),e=new T.Euler(0,0,0,'YXZ')
 let on=false,line=null,s=0,v=0,steer=0,turns=null,limit=13,wait=0,off=0,then=null,bed=[],spin=0,trail=null,plan=null,joins=null,shut=false,retreat=null,jams=0,stood=0,pause=0,aside=0,passing=0,dodge=null,think=0,tries=0,backed=false,held=0
 const level=(x,z)=>abs(x-YARD.x)<7.6&&z>82&&z<YARD.gate+.1?2.056:ground(x,z)
 function take(){
  if(on)return;on=true;a.ai=api
  const p=body.translation(),f=new V(0,0,1).applyQuaternion(q.copy(body.rotation()));at.x=p.x;at.z=p.z;at.y=p.y;at.yaw=atan2(f.x,f.z)
  body.setEnabled(true);body.setBodyType(R.RigidBodyType.KinematicPositionBased,true);v=0;steer=0
 }
 function free(){
  if(!on)return;on=false;a.ai=null;ramp(false);halt()
  body.setBodyType(R.RigidBodyType.Dynamic,true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true)
 }
 function put(x,z,yaw){at.x=x;at.z=z;at.yaw=yaw;at.y=level(x,z);halt();v=0;steer=0;move(1/60);body.setTranslation(at,true);body.setRotation(q,true)}
 function move(dt){
  const fx=sin(at.yaw),fz=cos(at.yaw),front=level(at.x+fx*A,at.z+fz*A),back=level(at.x+fx*B,at.z+fz*B),k=min(1,dt*9)
  at.y+=(back+(front-back)*(-B/BASE)-at.y)*k;at.pitch+=(atan2(back-front,BASE)-at.pitch)*k
  q.setFromEuler(e.set(at.pitch,at.yaw,0));body.setNextKinematicTranslation({x:at.x,y:at.y,z:at.z});body.setNextKinematicRotation(q)
 }
 const halt=()=>{line=turns=retreat=trail=joins=null;stood=pause=aside=passing=tries=0;dodge=null;shut=false;if(plan){plan.dead=true;plan=null}}
 // `points` as [x, z]; ends standing at the last of them.
 function follow(points,{speed=13,done=null,straight=false}={}){
  halt();jams=0
  line=polyline(straight?points:smooth(points));s=0;limit=speed;then=done;wait=0
  // Where on it the car is by now.
  let best=1e9;for(let d=0;d<min(25,line.length);d+=.5){const o=sample(line,d,{}),l=hypot(o.x-at.x,o.z-at.z);if(l<best){best=l;s=d}}
  const o=sample(line,min(line.length,s+4),{}),to=atan2(o.x-at.x,o.z-at.z),back=abs(diff(to,at.yaw))>1.75
  if(!around||inYard(at.x,at.z)){if(back)about(to);else if(around)arrive();return}
  // Where it stands and where it has to go in the end there may be walls and
  // hedges close by. There it is worked out how a real car would do it.
  const h=sample(line,s,{}),beyond=hypot(h.x-at.x,h.z-at.z)>.9||abs(diff(headingAt(s),at.yaw))>.4
  if(back||beyond||!clearLine(s,min(line.length,s+16),true))return manage(at,s,()=>{if(back){shut=true;about(to)}})
  arrive()
 }
 const inYard=(x,z)=>abs(x-YARD.x)<8.2&&z>78&&z<YARD.gate+5
 const headingAt=d=>{const a=sample(line,max(0,d-.6),{}),b=sample(line,min(line.length,d+.6),{});return atan2(b.x-a.x,b.z-a.z)}
 // Free along the line? `lead`: the car gets onto it from where it is.
 function clearLine(a,b,lead=false){for(let d=a;d<=b;d+=.7){const p=sample(line,d,{}),w=lead?max(0,1-(d-a)/6):0;if(inYard(p.x,p.z))return true;const x=p.x+(at.x-sample(line,a,{}).x)*w,z=p.z+(at.z-sample(line,a,{}).z)*w,y=headingAt(d);if(!ph.ways.room(x,z,y+diff(at.yaw,y)*w))return false}return true}
 // From `pose` onto the line again somewhere past `d`, or as near its end as it gets.
 function manage(pose,d,otherwise,ending=false,past=d+1.5,again=false){
  const l=line,from={x:pose.x,z:pose.z,yaw:pose.yaw},all=[];for(let e=past;e<=min(l.length,past+46);e+=.75){const p=sample(l,e,{}),yaw=headingAt(e);all.push([p.x,p.z,yaw,e,inYard(p.x,p.z)||ph.ways.room(p.x,p.z,yaw)])}
  // Best where the road is free for a while from there on.
  let goals=[];for(const n of [20,8,1])if(!goals.length)goals=all.filter((g,i)=>g[4]&&all.slice(i,i+n).every(q=>q[4]))
  const end=sample(l,l.length,{}),last=l.length-d<46
  let hit=null
  const goal=(x,z,yaw)=>{for(const g of goals)if(hypot(x-g[0],z-g[1])<.5&&abs(diff(yaw,g[2]))<.22){hit=g[3];return true}if(ending&&last&&hypot(x-end.x,z-end.z)<3.6){hit=l.length;return true}return false}
  const near=(x,z)=>{let b=ending&&last?max(0,hypot(x-end.x,z-end.z)-3.6):1e9;for(const g of goals)b=min(b,hypot(x-g[0],z-g[1]));return b}
  const job=ph.ways.run(ph.ways.steer(from,goal,{more:around(from),guess:near,most:again?75:48,limit:again?26000:9000}));job.found=way=>{
   if(line!==l)return
   // Nothing near by: looked for farther off, once.
   if(!way&&!ending&&!again)return manage(pose,d,otherwise,false,past,true)
   if(!way)return otherwise?.()
   if(!way.length){s=max(s,min(hit,l.length));return}
   const u=ending?d:null;trail={way,i:0,to:hit,at:u,lag:null,pause:0}
   if(u!==null){joins=trail;trail=null}else start()
  };if(ending)job.later=true;plan=job
 }
 // The last stretch leaves the road: what of it would go through something is driven another way.
 function arrive(){
  const seek=(a,b)=>{for(let d=a;d<b;d+=.7){const p=sample(line,d,{});if(inYard(p.x,p.z))return -1;if(!ph.ways.room(p.x,p.z,headingAt(d)))return d}return -1}
  // The first stretch as well, as long as it is close to where it stood.
  const tail=max(s,line.length-60);let d=seek(s+1,min(tail,s+45)),first=d>=0;if(!first)d=seek(tail,line.length)
  if(d<0)return
  const e=max(s,d-7);const p=sample(line,e,{});let free=e;while(free<d&&!ph.ways.room(p.x,p.z,headingAt(e)))free+=1
  const L=line,cut=()=>{if(line===L&&!first)joins={cut:max(s,d-1)}}
  manage({x:p.x,z:p.z,yaw:headingAt(e)},e,cut,true,d+.7)
 }
 function start(){const w=trail.way[0];trail.lag=[at.x-w[0],at.z-w[1],diff(at.yaw,w[2])];trail.i=0;v=0}
 // Along what was worked out, exactly, and not over anybody who is in the way.
 function manoeuvre(dt){
  const t=trail,w=t.way,i=min(w.length-1,floor(t.i)),dir=w[i][3];let j=i;while(j<w.length-1&&w[j+1][3]===dir)j++
  const left=max(0,(j-t.i)*.15),there=!!ahead(at,v,0,dir,4.2)
  // Somebody who does not move out of the way is waited for, but not for ever.
  t.wait=there?(t.wait||0)+dt:max(0,(t.wait||0)-dt*.5);const shut=there&&t.wait<7
  const lock=clamp(Math.atan(BASE*w[i][4]),-LOCK,LOCK);steer+=clamp(lock-steer,-2.8*dt,2.8*dt)
  // It stands while the wheels are turned over.
  const over=abs(lock-steer)>.3&&abs(v)<.5,want=shut||over?0:min(4.2,sqrt(2*2.6*left)+.35),go=abs(v)+clamp(want-abs(v),-9*dt,3.4*dt);v=go*dir
  t.i+=go*dt/.15;spin=v*dt;for(const q of a.car.axles){const r=q.r||.35;q.spin+=spin/r;q.y=r}
  const k=min(w.length-1,floor(t.i)),n=w[min(w.length-1,k+1)],f=clamp(t.i-k,0,1),o=w[k],b=max(0,1-t.i/16),e=b*b*(3-2*b)
  if(k!==i&&w[k][3]!==dir){v=0;t.i=k}
  at.x=o[0]+(n[0]-o[0])*f+t.lag[0]*e;at.z=o[1]+(n[1]-o[1])*f+t.lag[1]*e;at.yaw=o[2]+diff(n[2],o[2])*f+t.lag[2]*e
  if(t.i>=w.length-1){trail=null;const back=dir<0;if(back)v=0
   if(t.only){const f=then;then=null;v=0;f?.()}
   else if(line){s=max(s,t.to);if(line.length-s<.5){line=null;v=0;const f=then;then=null;f?.()}else arrive()}}
 }
 // To drive a way that was worked out already.
 function play(way,done=null){halt();then=done;if(!way.length){then=null;done?.();return}trail={way,i:0,only:true,lag:null};start()}
 const cutAt=d=>polyline(Array.from({length:max(2,ceil(d/.8)+1)},(_,i,)=>{const o=sample(line,min(d,i*.8),{});return [o.x,o.z]}))
 // Room to go past somebody on the right?
 // Room for his wheels beside the lane (to the left, or by so much to the right), for a little way on.
 const edge=(k=-1.6)=>{for(let d=0;d<7;d+=1.4){const p=sample(line,min(line.length,s+d),{}),h=headingAt(min(line.length,s+d)),x=p.x-cos(h)*k,z=p.z+sin(h)*k;if(!ph.ways.free(x,z,level(x,z)))return false}return true}
 const beside=()=>{if(!around)return true;for(let d=2;d<16;d+=2){const p=sample(line,min(line.length,s+d),{}),h=headingAt(min(line.length,s+d));if(!ph.ways.room(p.x-cos(h)*1.9,p.z+sin(h)*1.9,h))return false}return true}
 // His own way past whatever stands before him. A few ways round are tried in the
 // mind, to the right and to the left, swinging out sooner or later: each is
 // driven through with the whole length of the vehicle, past people, vehicles,
 // walls and ditches. The one that leaves the lane least is taken, or none.
 const pose=(d,from,to,swing)=>{const u=clamp((d-.4)/swing,0,1),k=from+(to-from)*u*u*(3-2*u),e=min(line.length,s+d),p=sample(line,e,{}),h=headingAt(e),turn=d<.4+swing?atan2((to-from)*6*u*(1-u)/swing,1):0;return {x:p.x-cos(h)*k,z:p.z+sin(h)*k,yaw:h-turn,k}}
 const drift=()=>{const p=sample(line,s,{}),h=headingAt(s);return -(at.x-p.x)*cos(h)+(at.z-p.z)*sin(h)}
 const wheels=(q,wide)=>{for(const n of [-1,1])for(const m of [A*.8,B*.8]){const x=q.x+cos(q.yaw)*wide*n+sin(q.yaw)*m,z=q.z-sin(q.yaw)*wide*n+cos(q.yaw)*m;if(!ph.ways.free(x,z,level(x,z)))return false}return true}
 // Room behind him?
 const clear=d=>fits(at.x-sin(at.yaw)*d,at.z-cos(at.yaw)*d,at.yaw,true,.02,true)
 function past(){
  const from=drift(),far=min(line.length-s,12);let best=null,cost=1e9
  for(const to of [0,-.7,.7,-1.3,1.3,1.9,-1.9,2.5,-2.5,3.1,3.7]){
   for(const swing of [3.4,5.2,7.5]){
    const c=abs(to)+abs(to-from)*.35+(dodge?abs(to-dodge.to)*.5:0)+(to<0?.15:0)+swing*.02;if(c>=cost)continue
    let ok=true;for(let d=.8;d<=far&&ok;d+=.8){const q=pose(d,from,to,swing);ok=fits(q.x,q.z,q.yaw,false,.12,d<3)&&(abs(q.k)<.35||wheels(q,.62))}
    if(ok){cost=c;best={to,swing,from,s0:s}}
   }}
  return best
 }
 // Straight back, away from what is before it, as far as there is room.
 function back(far,speed=4){halt();then=null;retreat={left:far,speed,t:0}}
 // Forwards, back and forwards again, to face the other way.
 function about(yaw){turns={yaw,k:1,n:0,left:.95};v=0}
 function drive(o,want,dt){
  const acc=want>v?5.4:11;v+=clamp(want-v,-acc*dt,acc*dt)
  steer+=clamp(clamp(o,-LOCK,LOCK)-steer,-2.8*dt,2.8*dt)
  at.yaw+=v*tan(steer)/BASE*dt
  // It runs on its rear axle.
  const rx=at.x-sin(at.yaw)*0,rz=at.z-cos(at.yaw)*0;at.x=rx+sin(at.yaw)*v*dt;at.z=rz+cos(at.yaw)*v*dt;spin=v*dt
  for(const w of a.car.axles){const r=w.r||.35;w.spin+=spin/r;w.y=r}
 }
 // Nothing that stands there is driven through: not a fence, not a wall, not a
 // tree. Before it touches it stops, and another way is looked for from there.
 const seen={x:0,z:0,yaw:0,i:0}
 function solid(){
  if(!around||inYard(at.x,at.z)||at.x===seen.x&&at.z===seen.z&&at.yaw===seen.yaw)return false
  if(ph.ways.room(at.x,at.z,at.yaw)||!ph.ways.room(seen.x,seen.z,seen.yaw))return false
  // A road that is itself no wider than this is driven all the same.
  if(line&&onRoad(at.x,at.z)){const p=sample(line,s,{});if(!ph.ways.room(p.x,p.z,headingAt(s)))return false}
  return true
 }
 function jam(){
  if(trail){
   // Exactly along what was worked out, if it is only the last bit of play that is in the way.
   const w=trail.way[min(trail.way.length-1,floor(trail.i))];if(hypot(w[0]-seen.x,w[1]-seen.z)<.8&&ph.ways.room(w[0],w[1],w[2])){at.x=w[0];at.z=w[1];at.yaw=w[2];trail.lag=[0,0,0];return}
  }
  at.x=seen.x;at.z=seen.z;at.yaw=seen.yaw;v=0
  if(turns){turns.k*=-1;turns.n++;turns.left=1;return}
  if(retreat){retreat=null;return}
  if(line&&++jams<4){const give=()=>{halt();then=null;shut=true};trail=joins=null;return manage(at,s,give)}
  halt();then=null;shut=true
 }
 function tick(dt){
  if(!on)return
  seen.x=at.x;seen.z=at.z;seen.yaw=at.yaw
  if(plan?.done){const p=plan;plan=null;p.found(p.way)}
  if(trail)manoeuvre(dt)
  // It is still being thought about: it stands, or rolls on if it is not there yet.
  else if(plan&&!plan.later)drive(steer,0,dt)
  else if(retreat){
   const shut=fits?!clear(.35+abs(v)*.35):ahead(at,abs(v),0,-1,2.2+abs(v)*.5);retreat.t+=dt;backed=!!fits
   const o={x:at.x+sin(at.yaw)*(B-1.4),z:at.z+cos(at.yaw)*(B-1.4)},sunk=abs(level(o.x,o.z)-at.y)>.45||(fits?clash({x:at.x-sin(at.yaw)*.9,y:at.y,z:at.z-cos(at.yaw)*.9,yaw:at.yaw})>clash(at)+.15:ph.danger?.over?.(o.x,at.y,o.z,.9))
   if(shut||sunk||retreat.left<=0||retreat.t>6){drive(0,0,dt);if(abs(v)<.15){v=0;retreat=null}}
   else{const u=v,turned=!!fits&&abs(steer)>.1;drive(fits?0:.12*retreat.speed/4,turned?0:max(-retreat.speed,u-3.6*dt),dt);retreat.left-=abs(v)*dt}
  }else if(turns){
   const d=diff(turns.yaw,at.yaw)
   if(abs(d)<.5||turns.n>7){turns=null}
   else{
    turns.side??=d>0?1:-1;turns.left-=abs(v*tan(steer)/BASE)*dt
    // Not over anybody who is still in the way of its nose or its tail.
    const shut=ahead(at,v,0,turns.k,4.2)&&(turns.wait=(turns.wait||0)+dt)<7
    if(shut)drive(steer,0,dt);else drive(turns.side*turns.k*LOCK,abs(steer-turns.side*turns.k*LOCK)>.25&&abs(v)>.4?0:3.6*turns.k,dt)
    if(turns.left<0){turns.k*=-1;turns.n++;turns.left=1.0}
   }
  }else if(line){
   const fresh=!!around&&s-(line.from??=s)<18,narrow=!!around&&(fresh||line.length-s<45)&&!inYard(at.x,at.z)&&!inYard(line.x[line.n-1],line.z[line.n-1]),look=narrow?1.9+v*.22:2.6+v*.42;let gap=1e9,near=s
   // One who has backed off begins again from where he is now.
   if(backed){backed=false;s=max(0,s-7);near=s;for(let d=s;d<min(line.length,s+8);d+=.25){const o=sample(line,d,{}),l=hypot(o.x-at.x,o.z-at.z);if(l<gap){gap=l;near=d}}s=near}
   for(let d=max(0,s-1);d<min(line.length,s+3+v*.2);d+=.25){const o=sample(line,d,{}),l=hypot(o.x-at.x,o.z-at.z);if(l<gap){gap=l;near=d}}
   s=max(s,near)
   if(joins){const j=joins;if(j.cut!==undefined){if(s>=j.cut-4){line=cutAt(j.cut);joins=null}}else if(s>=j.at-.35){trail=j;joins=null;const keep=v;start();v=j.way[0][3]>0?keep:0;move(dt);return}}
   const stop=joins?joins.at??joins.cut:plan?.later?max(s,line.length-60):line.length,left=min(line.length,stop+(joins?.way?joins.way[0][3]>0?1.2:.2:0))-s,o=sample(line,min(line.length,s+look),{}),far=sample(line,min(line.length,s+look+v*1.1),{}),here=sample(line,s,{})
   // Round whoever is slower, on the right of him, if there is nobody there.
   let block=ahead(at,v,0)
   if(fits&&(think-=dt)<0){
    think=.3
    if(dodge||block&&wait>.7&&abs(v)<2.5){
     const w=past();if(w){if(!dodge||w.to!==dodge.to||abs(v)<.2)dodge=w;tries=0;if(!w.to&&abs(drift())<.25&&!block)dodge=null}
     else{dodge=null;tries+=.3
      // No room to swing out: a little back, and then he looks again.
      if(tries>1.2&&abs(v)<.2&&clear(.7)){tries=-1-Math.random()*2;stood=0;retreat={left:2.4+Math.random()*2,t:0,speed:1.8}}}
    }
   }
   if(dodge){
    // On his way round only what comes right before him counts.
    const d0=s-dodge.s0;block=null
    for(let d=.8;d<1.7+abs(v)*.9;d+=.5){const u=clamp((d0+d-.4)/dodge.swing,0,1),k=dodge.from+(dodge.to-dodge.from)*u*u*(3-2*u),e=min(line.length,s+d),p=sample(line,e,{}),h=headingAt(e);const X=p.x-cos(h)*k,Z=p.z+sin(h)*k,W=h-(u<1?atan2((dodge.to-dodge.from)*6*u*(1-u)/dodge.swing,1):0);if(!fits(X,Z,W,false,.04,true)){block={d:d+1.6,stop:true};break}
     // Those on foot are given time to step aside, and then passed at a crawl.
     if(wait<2.5&&!fits(X,Z,W,true,.04,true)){block={d:d+1.6,stop:true};break}}
   }
   const room=!dodge&&block&&!block.stop&&block.d<14?!ahead(at,v,1.9)&&beside():false
   api.dodging=!!dodge
   // Round one that stands there and does not go on, too, when nobody comes.
   if(clash&&!dodge){
    if(passing>0)passing-=dt*(abs(v)>.4?1:.4)
    else if(block?.stop&&wait>3&&abs(v)<.2&&!ahead(at,v,1.9,1,9)&&edge(2.7)){passing=5.5;wait=0}
    // Nose to nose with another one: back a little, and by on the left.
    else if(block?.stop&&wait>6&&abs(v)<.2&&block.d<3.2){wait=-2-Math.random()*3;pause=1.6+Math.random();aside=9;stood=0;retreat={left:3.4,t:0,speed:1.8}}
   }
   aside=max(0,aside-dt);off+=clamp((room||passing>0?1.9:aside>0&&edge()?-.8:block&&off>0?off:0)-off,-1.6*dt,1.6*dt)
   if(dodge){const u=clamp((s-dodge.s0+look-.4)/dodge.swing,0,1);off=dodge.from+(dodge.to-dodge.from)*u*u*(3-2*u);passing=0}
   const h=o.yaw??atan2(o.x-here.x,o.z-here.z),tx=o.x-cos(h)*off,tz=o.z+sin(h)*off
   const ang=diff(atan2(tx-at.x,tz-at.z),at.yaw),bend=abs(diff(atan2(far.x-o.x,far.z-o.z),at.yaw))
   let want=min(narrow?min(limit,max(5.5,min(fresh?7:99,(line.length-s)*.32))):limit,sqrt(2*5.2*max(0,left-.1))+.25,bend>.12?max(3.4,limit*(1-bend*.8)):limit)
   if(dodge)want=min(want,wait>2.5?1.1:3.2)
   if(pause>0){pause-=dt;want=0}
   if(block){
    wait+=dt;const gapTo=block.d-(block.stop?2.1:1.2)
    if(passing>0&&off<1.7&&block.stop)want=min(want,1.6)
    else if(!room||block.stop)want=min(want,gapTo<=.2?0:sqrt(2*4*gapTo));else want=min(want,6.5,sqrt(2*4*max(0,gapTo))+max(0,off-1)*3)
    // Those who do not get out of the way are passed at a crawl.
    if(!block.stop&&(gapTo>.2?wait>3:wait>9))want=max(want,gapTo>.2?1.7:.8)
   }else wait=max(0,wait-dt*2)
   api.blocked=wait
   drive(atan2(2*BASE*sin(ang),max(1.5,hypot(tx-at.x,tz-at.z))),want,dt)
   // Cutting a corner it does not go through the hedge: there it keeps to the line.
   if(narrow&&off<.1&&!ph.ways.room(at.x,at.z,at.yaw)){const h=headingAt(s);if(ph.ways.room(here.x,here.z,h)){const k=min(1,dt*7);at.x+=(here.x-at.x)*k;at.z+=(here.z-at.z)*k;at.yaw+=diff(h,at.yaw)*k}}
   if(!joins&&!plan&&(left<.35||left<1.2&&v<.3&&!block||fits&&v<.3&&(left<1.6&&wait>.8||left<7&&wait>2.5))){line=null;v=0;const f=then;then=null;f?.()}
  }else drive(steer*.9,0,dt)
  if(solid())jam()
  // Nor into another vehicle. Two that stand before each other: one backs off
  // a little and lets the other one by.
  if(clash&&(at.x!==seen.x||at.z!==seen.z||at.yaw!==seen.yaw)){
   // Two that have touched already may brush along each other to get free.
   held=line&&abs(v)<.12?held+dt:max(0,held-dt)
   const c=clash(at);if(c>.02&&c>clash(seen)+.0005&&!(fits&&c<.3&&(retreat||held>4))){at.x=seen.x;at.z=seen.z;at.yaw=seen.yaw;v=0;stood+=dt;if(stood>1.5+limit*.2&&line&&!retreat&&!trail&&!turns){stood=0;pause=2.6;aside=8;retreat={left:2.6,t:0,speed:1.8}}}
   else stood=max(0,stood-dt*.5)
   // Turning round between others: as far as it goes, then the other way.
   if(turns&&fits&&stood>.5){stood=0;turns.k*=-1;turns.n++;turns.left=1}
   if(retreat&&fits&&stood>.4&&retreat.t>.4){stood=0;retreat=null}
  }
  move(dt)
 }
 // For getting in and out at the back: its floor, the benches and the two steps
 // as things to stand on, instead of the shape the driving uses.
 function ramp(open){
  for(const c of bed)world.removeCollider(c,true);bed=[]
  for(let i=0;i<body.numColliders();i++)body.collider(i).setEnabled(!open)
  if(!open)return
  const add=(w,h,d,x,y,z)=>bed.push(world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(...local(x,y,z).toArray()).setRotation(q)))
  add(1.60,.07,1.52,0,.70,-2.19);add(1.72,1.3,.06,0,1.35,-1.44);add(1.8,1.1,3.95,0,.95,.55)
  for(const k of [1,-1]){add(.31,.37,1.38,k*.555,.92,-2.18);add(.06,.7,1.5,k*.87,1.05,-2.2);add(.15,.6,.1,k*.83,.92,-2.96)}
  // The two steps are walked up as one slope, a little below their edges.
  const rise=.735,run=1.26,k=atan2(rise,run),l=hypot(rise,run)/2,mid=local(0,rise/2-.04*cos(k),-2.94-run/2+.04*sin(k))
  bed.push(world.createCollider(R.ColliderDesc.cuboid(.42,.04,l).setTranslation(mid.x,mid.y,mid.z).setRotation(q.clone().multiply(new Q().setFromAxisAngle(new V(1,0,0),-k)))))
 }
 const glass=new Q(),now=()=>showing()&&on?glass.copy(body.rotation()):q
 const local=(x,y,z)=>new V(x,y,z).applyQuaternion(now()).add(showing()&&on?body.translation():at)
 const api={at,take,play,free,put,follow,back,about,tick,ramp,local,level,blocked:0,get q(){return now()},get on(){return on},get speed(){return v},get steer(){return steer},get busy(){return !!(line||turns||trail||plan||retreat)},get left(){return line?line.length-s:0},get shut(){return shut},get turning(){return !!(turns||trail||plan&&!plan.later)},stop(){halt();then=null},byRoad}
 return api
}

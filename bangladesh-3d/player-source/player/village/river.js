// The river has its people: boatmen who row up and down with somebody aboard,
// two men in a boat with the cast net, others with a rod, in a boat or on the
// bank. By day; at night the boats lie empty. Those on the bank are villagers
// like the others (`fishers`): they come from home in the morning and go back at
// dusk, and index.js moves them. Those in the boats are moved here. The boats at the jetty and close
// to the bank are left for him.
import * as T from 'three'
import {river as course,bank} from '../../world.js'
import {surface} from '../water-motion.js'
import {T as TIME,DAY} from '../school/clock.js'
import {byRoad,polyline} from '../school/plan.js'
import {START,BREAK} from './plan.js'
import {nearest} from './fields.js'
import {frame} from '../school/poses.js'
const {sin,cos,atan2,hypot,min,max,abs,PI,random}=Math,V=T.Vector3,Q=T.Quaternion,diff=(a,b)=>atan2(sin(a-b),cos(a-b))
// Which boat of the fleet, what is done in it, and where: the middle of the
// river is 0, its right bank positive.
const CREWS=[
 {b:1,row:[140,29,3.6],speed:.95,ride:true},{b:4,row:[50,27,-3.6],speed:.8,ride:true},
 {b:2,at:[128,10.6],yaw:.12,does:'net'},{b:3,at:[74,10.2],yaw:PI-.2,does:'net'},
 {b:5,at:[133,-10.6],yaw:.1,does:'rod'},{b:6,at:[52,-10.6],yaw:PI+.15,does:'rod'},
]
// On the bank: which side, how far along, and with what.
const BANK=[[-1,79.5,'rod'],[-1,109.5,'rod'],[-1,116,'net'],[1,121,'rod'],[1,86,'net']]
const deck=z=>.205+.68*(z/4.6)**4
export function riverFolk({ph,s,cam,person,level,night,talk:told,splash}){
 const {R}=ph,crews=[],people=[];let clock=0,spoke=-20;const fishers=[]
 let n=0
 const man=(home='river',par={people:[]})=>{const k=n++,f=x=>{const v=sin((k+3)*x)*43758.5453;return v-Math.floor(v)},p=person({i:70000+k*5+(k%3),id:'river-'+k,phase:f(12.9),shade:f(37.7),own:f(78.2),pious:0,pace:1,home:{id:home},role:'man',look:['05','06','03','06','05'][k%5],lungi:true,coat:'#fff',shirt:['#7f9cab','#b9a27c','#8d6f63','#93a06f','#c4bda9','#6f7f96','#a5705a'][k%7]},par)
  if(k%5<2||f(5.1)<.4)p.hat=true
  p.river=true;if(home==='river'){p.hid=true;p.afloat=true;people.push(p)}return p}
 for(const c of CREWS)crews.push({...c,on:false,t:random()*20,v:0,turn:0,men:c.row?[{p:man(),z:-3.05,clip:'row',oar:true},...(c.ride?[{p:man(),z:2.55,clip:'mat-knee'}]:[])]:c.does==='net'?[{p:man(),z:2.35,net:true,t:random()*14},{p:man(),z:-2.7,clip:'mat'}]:[{p:man(),z:2.5,rod:true},...(c.b%2?[{p:man(),z:-2.6,rod:true,side:-1}]:[])]})
 // ---- on the bank -----------------------------------------------------------------
 const dry=(z,side)=>{let w=0;while(w<40&&bank(course(z)+side*w,z)<1.05)w+=.1;return course(z)+side*w}
 for(const [side,z,tool] of BANK){
  const x=dry(z,side),yaw=-side*PI/2,at=[x,z,NaN,yaw],water=[x-side*(tool==='net'?5.2:4.6),z],k=fishers.length
  // Home by the road: away from the water first, then along it.
  const from=[x+side*9,z],road=[from[0]+side*16,z<100?96:104];let way=null
  for(const h of nearest({access:[null,road]})){const w=byRoad(road,h.gate);if(w&&w.reduce((s,p,i)=>i?s+hypot(p[0]-w[i-1][0],p[1]-w[i-1][1]):0,0)<600){way={id:h.id,pts:[from,...w.map(p=>[p[0],p[1]]),h.gate,h.door]};break}}
  const p=man(way?.id||'none',ph.nobody);p.lodger=p.worker=true;p.spot=at;const days=new Map()
  const make=day=>{
   const legs=[],v=1.2+.03*k;let t=START,here=at,seed=(day*13+k*7)%17;const push=g=>{legs.push({dress:'day',river:true,...g});t=g.t1},stay=(d,clip,o={})=>{if(d>.05)push({k:'stay',t0:t,t1:t+d,clip,p:here,...o})}
   const pts=[at,...(way?.pts||[from,road,[road[0]+side*45,road[1]]])],there=polyline(pts.map(p=>[p[0],p[1],NaN])),back=polyline([...pts].reverse().map(p=>[p[0],p[1],NaN])),d=there.length/v+.45
   // At his work until `until`; now and then he sits on the grass for a while.
   const toil=until=>{let since=t-60*(seed%3)
    while(until-t>40){
     if(t-since>300){stay(24+seed,'ground');since=t}
     else if(tool==='rod')stay(min(until-t-4,60+seed*2),'angle',{tool,water})
     else{stay(3.4,'net-hold',{tool,water});stay(1.7,'net-throw',{tool,water,cut:true});stay(7,'net-pull',{tool,water});stay(4+seed%5,'net-hold',{tool,water})}
    }
    stay(until-t,tool==='rod'?'angle':'net-hold',{tool,water})}
   toil(TIME.dusk-110+k*13);push({k:'move',t0:t,t1:t+d,clip:'walk',path:there,ramp:.35,v,tool});here=[...pts.at(-1),NaN,0]
   stay(DAY+90+k*15-t,'idle',{hid:true});push({k:'move',t0:t,t1:t+d,clip:'walk',path:back,ramp:.35,v,tool});here=at;toil(BREAK);return legs}
  p.daily=d=>{let l=days.get(d);if(!l){if(days.size>2)days.clear();days.set(d,l=make(d))}return l};fishers.push(p)
 }
 // The weeds are trodden down where they stand and out over the water.
 const open=fishers.flatMap(p=>{const [x,z,,a]=p.spot;return [[x,z,1.5],[x+sin(a)*1.6,z,1.2],[x+sin(a)*3,z,1.1],[x-sin(a)*1.6,z,.9]]})
 const near=()=>fishers.filter(p=>hypot(p.spot[0]-s.p.x,p.spot[1]-s.p.z)<210||p.px!==undefined&&!p.hid&&p.dist<90)
 const boats=()=>ph.boats?.fleet
 function crew(c,b,on){
  c.on=on;b.crew=on;for(const m of c.men)m.p.hid=!on
  if(on){
   const z=c.row?c.row[0]:c.at[0],x=course(z)+(c.row?c.row[2]:c.at[1]);b.body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
   c.x=x;c.z=z;c.a=c.row?atan2(course(z+1)-course(z),1)+(c.row[2]>0?0:PI):c.yaw+atan2(course(z+1)-course(z),1);c.way=c.row&&c.row[2]>0?1:-1;b.body.setTranslation({x,y:0,z},true)
  }else{b.body.setBodyType(R.RigidBodyType.Dynamic,true);b.anchor=true;b.body.sleep()}
 }
 // Along his side of the river to the end of his stretch, round, and back on the other side.
 function row(c,dt){
  const [z0,l,o]=c.row;if((c.z-z0)*c.way>l)c.way*=-1
  const z=c.z+c.way*7,x=course(z)+abs(o)*c.way,dx=x-c.x,dz=z-c.z,off=diff(atan2(dx,dz),c.a)
  // Not into him who swims there or comes along in a boat of his own.
  const fx=sin(c.a),fz=cos(c.a);let shut=false;const see=(px,pz,r)=>{const u=px-c.x,v=pz-c.z,f=u*fx+v*fz,q=abs(u*fz-v*fx);if(f>0&&f<9+r&&q<2+r)shut=true}
  // Nor with a stranger standing in the boat: he lets it lie until he has gone.
  const u0=s.p.x-c.x,w0=s.p.z-c.z,aboard=!s.boating&&s.p.y<2.2&&abs(u0*fx+w0*fz)<4.8&&abs(u0*fz-w0*fx)<1.3;if(aboard){shut=true;c.v*=1-min(1,dt*6);c.turn*=1-min(1,dt*6)}
  if(s.p.y<1.1)see(s.p.x,s.p.z,s.boating?1.5:0);for(const b of boats())if(b.crew===false||!b.crew){const p=b.body.translation();if(hypot(p.x-c.x,p.z-c.z)<18)see(p.x,p.z,1)}
  const arm=ph.folk?.of(c.men[0].p),speed=c.speed*(arm?ph.folk.vigour(arm):1);c.v+=(shut?0:speed*max(.16,cos(off)))*min(1,dt*.9)-c.v*min(1,dt*.9);c.turn+=((shut?0:T.MathUtils.clamp(off*.8,-.34,.34))-c.turn)*min(1,dt*1.4);c.a+=c.turn*dt
  // The boat goes on in little pushes, with the strokes.
  const m=c.men[0].p,push=1+.28*sin(m.phase*2*PI);c.x+=fx*c.v*push*dt;c.z+=fz*c.v*push*dt
 }
 function pose(p,clip,dt){
  const L=p.lib.clips;if(!L[clip])clip='idle'
  if(clip!==p.clip){p.old={...frame(L[p.clip]||L.idle,p.phase,{})};p.fade=0;p.pace=clip==='net-throw'||p.clip==='net-throw'?.22:.5;p.clip=clip;p.phase=clip==='net-throw'?0:p.a.phase}
  p.fade=min(1,p.fade+dt/(p.pace||.4));p.phase+=dt/L[clip].dur;if(clip==='net-throw')p.phase=min(p.phase,.999)
 }
 // The net: gathered up, thrown, drawn in, looked through, and again.
 function net(m,dt,wait){m.t+=dt;const T0=m.t%17;const c=T0<4.2?'net-hold':T0<5.9?'net-throw':T0<12.6?'net-pull':'net-hold';if(c==='net-pull'&&m.was!=='net-pull'&&m.p.dist<45)splash(...m.p.leg.water,.7);m.was=c;return c}
 const q=new Q(),e=new T.Euler(0,0,0,'YXZ'),at=new V()
 function put(m,x,y,z,yaw,dt,water){
  const p=m.p;p.px=x;p.py=p.ground=y;p.pz=z;p.yaw??=yaw;p.dist=hypot(x-cam.position.x,y+1-cam.position.y,z-cam.position.z);p.near=p.dist<18
  if(p.dist>210)return
  const g=p.leg;g.water=water;g.tool=m.net?'net':m.rod?'rod':m.oar?'oar':undefined;g.clip=m.net?net(m,dt):m.rod?'angle':m.clip
  // He who comes close, in a boat, swimming or aboard, is looked at and spoken to.
  const d=hypot(x-s.p.x,z-s.p.z),h=p.heed;let clip=g.clip
  if(h){h.t+=dt;if(h.t>h.long||d>9){p.heed=null;p.heeds=clock+40}}
  else if(clock>(p.heeds??0)&&d<(s.boating||s.swim?6.5:2.6)&&abs(s.p.y-y)<2.6&&!s.sleep){p.heed={t:0,long:5.5};if(clock-spoke>6){spoke=clock;told(p)}}
  if(p.hurt){p.hurt.t+=dt;clip=p.hurt.t<.62?p.hurt.clip:p.hurt.t<4.5?m.rod||!m.net&&!m.oar?'f-sore':'scold':clip;if(p.hurt.t>4.5){p.hurt=null;const a=p.foe;if(a){a.angry=a.stun=0;a.knock=a.strike=a.tell=a.combo=null}}}
  if(p.heed||p.hurt){const a=diff(atan2(s.p.x-x,s.p.z-z),yaw),side=a>.5?'-l':a<-.5?'-r':''
   if(p.hurt||clip==='mat'||clip==='mat-knee'){if(!p.hurt)clip='ground';yaw+=a}
   else if(p.lib.clips[clip+'-look'])clip+='-look'+side}
  p.yaw+=diff(yaw,p.yaw)*(1-Math.exp(-dt*8));if(p.yaw!==p.yaw)p.yaw=yaw
  pose(p,clip,dt);const talk=p.dist<18&&s.voice?.talking(p);p.lip=talk?s.voice.mouth(p):0
 }
 function update(dt){
  clock+=dt;const fleet=boats();if(!fleet||fleet.length<7)return
  const dark=night()
  for(const c of crews){
   const b=fleet[c.b],o=b.body.translation(),d=hypot((c.x??o.x)-s.p.x,(c.z??o.z)-s.p.z)
   if(c.on===dark&&(d>70||c.x===undefined&&!dark&&d>12)&&!(s.boating&&hypot(o.x-s.p.x,o.z-s.p.z)<4))crew(c,b,!dark)
   if(!c.on)continue
   if(c.row)row(c,dt)
   if(d>230)continue
   const f=[sin(c.a),cos(c.a)],h=k=>surface(c.x+f[0]*k,c.z+f[1]*k,s.t),fore=h(2.6),aft=h(-2.6),y=(fore+aft)/2+.012*sin(clock*1.1+c.b)
   q.setFromEuler(e.set(-atan2(fore-aft,5.2)*.8,c.a,.018*sin(clock*1.3+c.b*2)));b.body.setNextKinematicTranslation({x:c.x,y,z:c.z});b.body.setNextKinematicRotation(q)
   for(const m of c.men){
    const side=m.side||1;at.set(0,deck(m.z),m.z).applyQuaternion(q);let yaw=c.a,water
    if(m.net||m.rod){yaw=c.a+side*PI/2;const far=m.net?5:4.4;water=[c.x+at.x+far*sin(yaw),c.z+at.z+far*cos(yaw)]}else if(m.clip==='mat')yaw=c.a+.5;else if(m.clip==='mat-knee')yaw=c.a+PI-.35
    put(m,c.x+at.x,y+at.y,c.z+at.z,yaw,dt,water)
   }
  }
 }
 return {people,crews,fishers,near,open,update,hurt(p,clip){p.hurt={t:0,clip}}}
}

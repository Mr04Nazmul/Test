import {MathUtils as M} from 'three'
import {weather,hour} from '../sky'
import {wind} from '../wind'
import {time,river,bank,height} from '../world'
import trees from '../grove'
import {places} from './places'
// What the village sounds like where he stands: birds wherever he goes by day,
// crickets and frogs at night, and each place and thing its own.
const {hypot,min,max,abs,random,sin,cos,floor,PI}=Math
const far=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const near=(d,full,none)=>1-M.smoothstep(d,full,none)
const any=a=>a[Math.floor(random()*a.length)]
const vary=k=>1-k+2*k*random()
// name: how loud. The place decides how often each is heard.
const loud={koel:.8,doel:.75,dove:.8,bulbul:.65,sparrow:.45,crow:.55}
const flocks={
 bazaar:['crow','crow','sparrow','sparrow','sparrow','doel','bulbul','koel'],
 homes:['doel','doel','sparrow','sparrow','bulbul','dove','crow','koel'],
 trees:['koel','koel','doel','doel','bulbul','bulbul','dove','dove','crow'],
 open:['doel','bulbul','dove','crow','koel']}
export function soundscape(s,c,ph,cam){
 const w=c.a.world,{homes,spots}=places(c.life.stalls),heard=new Set(),next=new Map()
 let around=[],look=0,bird=.6,second=0,beast=4,duck=5,frog=2,owl=12,dog=20,cock=3,storm=6,sip=0
 let wet=false,stroke=0,arm=0,oar=false
 const above=(x,z,y)=>({x,z,y:max(0,height(x,z))+y})
 function sing(place,pause){
  // From a tree close by; where there is none, from some way off.
  const a=random()*PI*2,r=18+random()*20,t=around.length&&random()<.85?any(around):{x:s.p.x+r*cos(a),z:s.p.z+r*sin(a)}
  const name=any(flocks[place])
  if(w.once(name,{at:above(t.x,t.z,5),gain:loud[name]*vary(.2),rate:vary(.06),near:11}))return pause*vary(.45)
  return .5
 }
 return dt=>{
  w.hear(cam)
  if(!w.ready||!(dt>0))return
  const p=s.p,t=s.t,dark=c.life.night(),rain=weather==='Rain',at=hour()*1200
  const dawn=weather==='Sunrise'||weather==='Cycle'&&at>900&&at<1060
  if(t>=look){
   look=t+2
   around=trees.filter(a=>{const d=far(a,p);return d>5&&d<38})
  }
  const market=near(hypot(max(0,-26-p.x,p.x-62),max(0,abs(p.z-100)-9)),4,46)
  const home=homes.reduce((d,b)=>min(d,far(b,p)),1e9)
  const place=market>.5?'bazaar':home<45?'homes':around.length>5?'trees':'open'

  // Birds, everywhere.
  w.bed('birds',dark?0:rain?.12:(dawn?.8:.55)-.2*market)
  if(!dark&&t>=bird)bird=t+sing(place,rain?9:dawn?1.8:3.2)
  // One answers another now and then.
  if(!dark&&!rain&&t>=second)second=t+sing(place,dawn?4:8)
  if(!dark&&t>=cock){
   const b=homes.filter(b=>{const d=far(b,p);return d>14&&d<120})
   if(b.length){const h=any(b);w.once('rooster',{at:above(h.x+9,h.z+9,1),gain:.6,rate:vary(.06),near:9})}
   cock=t+(dawn?9:38)*vary(.4)
  }
  // Night.
  const shore=bank(p.x,p.z)
  w.bed('night',dark&&!rain?.42:0)
  if((dark||rain)&&t>=frog){
   if(shore<45){const a=random()*PI*2;w.once('frog',{at:{x:p.x+16*cos(a),y:0,z:p.z+16*sin(a)},gain:.55*near(shore,12,45),rate:vary(.12),near:8})}
   frog=t+5*vary(.5)
  }
  if(dark&&t>=owl){if(around.length)w.once('owl',{at:above(any(around).x,any(around).z,6),gain:.45,rate:vary(.05),near:9});owl=t+34*vary(.4)}
  if(dark&&t>=dog){const a=random()*PI*2;w.once('dog',{at:{x:p.x+60*cos(a),y:2,z:p.z+60*sin(a)},gain:.7,rate:vary(.08),near:9});dog=t+36*vary(.5)}

  // What he is on, or in, or pushing.
  const seat=ph.police?.seat,car=seat?.driving?seat.car:null,k=abs(car?.car.speed||0)
  const cart=!car&&(s.riding||s.pushing)?ph.transport:null,v=abs(cart?.cart?.speed||0),go=min(1,v/3.5)

  // Sky.
  w.bed('rain',rain?.8:0)
  w.bed('wind',(rain?.2:.03)+wind.strength*(.3+.2*min(1,around.length/8))+.1*min(1,v/6))
  if(rain&&t>=storm)storm=t+(w.once(any(['thunder1','thunder2']),{gain:.75*vary(.3),rate:vary(.08)})?26*vary(.5):.5)

  // Water: the river is heard, a pond hardly.
  const stream=abs(p.x-river(p.z))-20
  w.bed('river',max(.55*near(stream,0,38),.12*near(shore,0,9)))
  if(s.swim!==wet){if(wet=s.swim)w.once('splash',{gain:.6})}
  if(s.swim){const n=Math.floor(s.phase*2);if(n!==stroke&&s.speed>.3&&t>=arm){stroke=n;arm=t+.8;w.once('swim',{gain:.55,rate:vary(.1)})}}
  const pull=!!s.boating&&s.rowWet>.45
  if(pull!==oar&&(oar=pull))w.once('paddle',{gain:.6,rate:vary(.08)})

  // Bazaar and tea stalls.
  w.bed('bazaar',dark?0:.34*market*(rain?.45:1))

  // Every place its own, from where it stands. Of each kind the nearest counts,
  // and work goes on by fits and starts.
  const kinds=new Map()
  for(const q of spots){
   if(q.box){q.x=M.clamp(p.x,q.box[0],q.box[2]);q.z=M.clamp(p.z,q.box[1],q.box[3])}
   const d=far(q,p)
   if(d<q.none&&!(kinds.get(q.name)?.d<=d))kinds.set(q.name,{q,d})
  }
  for(const name of heard)if(!kinds.has(name)){w.bed(name,0);heard.delete(name)}
  for(const [name,{q,d}] of kinds){
   // The school bell rings when the lesson changes, not by itself.
   if(name==='schoolbell'){if(s.school?.bell){s.school.bell='';w.once(name,{at:{x:q.x,y:3,z:q.z},gain:q.gain*1.5,near:q.full})}continue}
   const on=dark&&!q.night?0:q.gain*near(d,q.full,q.none)*(rain&&q.open?.25:1)*(name==='secondary'?s.school?.ready?s.school.hum:1:1)
   if(q.every){
    if(!next.has(name))next.set(name,t+1.5)
    if(on>.02&&t>=next.get(name)){const ok=w.once(name,{at:{x:q.x,y:3,z:q.z},gain:q.gain,rate:vary(.03),near:q.full});next.set(name,t+(ok?q.every*vary(.4):.4))}
   }else{
    const busy=q.steady?1:.3+.7*M.smoothstep(sin(t*.33+q.x*1.7+q.z),-.55,.1)
    heard.add(name);w.bed(name,on*busy,1,q)
   }
  }

  if(s.school?.kick){const at=s.school.ball.position;if(far(at,p)<40)w.once('soil'+(1+floor(random()*5)),{at,gain:s.school.kick==='shot'?1:.6,rate:.75,near:8});s.school.kick=''}
  // Animals near enough to be seen.
  if(t>=beast){
   const a=c.life.herd.animals.filter(a=>a.body?.o.visible&&far(a,p)<(a.fly?90:36))
   if(a.length&&!rain){
    const b=any(a),young=b.size<.7
    const [name,gain,rate]=({cow:['cow'+(1+Math.floor(random()*2)),.7,young?1.25:1],cattle:['cow'+(1+Math.floor(random()*2)),.7,.94],goat:['goat'+(1+Math.floor(random()*2)),.6,young?1.2:1],hen:['hen'+(1+Math.floor(random()*2)),.55,young?1.5:1],dog:['dog',.55,1],crow:['crow',.6,1]})[b.kind]
    w.once(name,{at:b.body.o.position,gain:gain*(dark?.5:1),rate:rate*vary(.05),near:6})
   }
   beast=t+(dark?18:5.5)*vary(.45)
  }
  if(t>=duck){
   const d=c.life.ducks.filter(d=>d.mesh.visible&&far(d.mesh.position,p)<45)
   if(d.length&&!dark){const b=any(d);w.once('duck',{at:b.mesh.position,gain:.5,rate:(b.i<2?1:1.5)*vary(.06),near:6})}
   duck=t+6*vary(.5)
  }

  // Wheels.
  w.bed('chain',cart&&s.riding?(cart?.id==='roadster'?.5:.28)*go:0,.72+.13*v)
  w.bed('cart',cart&&cart.id!=='roadster'?.6*go:0,.75+.12*v)
  if(s.bell){s.bell=false;w.once('bell',{gain:.8,rate:vary(.02)})}
  w.bed('engine',car?.32+min(.25,k*.02):0,.85+min(1.1,k*.055))
  w.bed('siren',car?.siren?.38:0)

  // Tea and water are drunk with a sip now and then.
  if(s.using==='tea'||s.using==='water'){if(!sip)sip=t+1.6;else if(t>=sip){w.once('sip',{gain:.5,rate:vary(.06)});sip=t+4}}
  else sip=0
 }
}

// What the people of the village do when he raises his hand against one of them.
// They are drawn in crowds and live by the day's plan; whoever is struck, comes
// to help or runs away leaves it for that long. He then has the same head as
// those who stand there with a skeleton of their own (brawl.js, temper.js): he
// feels the blow, puts his fists up, strikes back, calls the others, falls, gets
// up, has had enough or runs - and walks back to what he was doing.
import {showPupil} from '../face/mind.js'
import * as T from 'three'
import {frame} from '../school/poses.js'
import {moves} from '../body/fight.js'
const {sin,cos,abs,min,max,hypot,atan2}=Math,V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,Y=new V(0,1,0),ONE=new V(1,1,1)
const diff=(a,b)=>atan2(sin(a-b),cos(a-b)),pick=a=>a[Math.floor(Math.random()*a.length)]
import {FRAY} from '../words.js'
export {FRAY}
export function fray({out,s,ph,me,cam,level,now,speak}){
 const active=new Set(),mind=()=>ph.temper,brawl=()=>ph.people.brawl,m=new M(),b=new M(),q=new Q(),v=new V(),k3=new V()
 const kid=p=>folk(p)?!!p.a.student:!p.a.teacher&&!p.a.seller&&!p.stray,woman=p=>folk(p)?p.a.role==='woman':!!p.a.teacher&&['02','04'].includes(p.a.look),folk=p=>!!p.par,busy=p=>!!(p.leg?.pray||p.leg?.bed||p.leg?.bathing||p.leg?.wet||p.leg?.recite||p.leg?.sermon)
 // At the school those who have come of age: teachers, sellers, pullers on their feet.
 const school=()=>{const o=s.school;return o?.ready?[...o.people.filter(p=>p.a.teacher&&p.leg?.k!=='aboard'&&!p.leg?.climb&&!p.wet),...o.sellers.filter(p=>p.here),...o.strays]:[]}
 const bold=p=>folk(p)?p.a.own>=.4:p.a.seller?p.a.i*7%5>1:p.a.teacher?p.nature==='strict':p.nature!=='afraid'&&p.nature!=='kindly'
 const there=p=>p.px===p.px&&p.px!==undefined&&!p.hid&&!p.leg?.bed&&abs(me.y-(p.ground??me.y))<1.1
 // ---- one of the crowd, in the shape in which brawl.js and temper.js know people --------
 function actor(p){
  if(p.foe)return p.foe
  const pos={x:0,y:0,z:0},at=new V(),none=()=>{}
  const a=p.foe={crowd:p,id:p.a.id??'s'+p.a.i,i:p.a.i,name:'',h:1.9*p.k,appearance:woman(p)?2:p.a.look==='03'&&p.beard?.w>.35&&p.a.shade%.3>.15?3:5,meek:kid(p),get brave(){if(p.dared!==undefined)return p.dared;if(woman(p)||kid(p))return false;const w=ph.folk?.of(p);if(p.heart===undefined||!(this.angry>0||this.beaten||p.down||w?.health<.97))p.heart=w?ph.folk.confidence(w):.5;return bold(p)?p.heart>.3:p.heart>.74},set brave(v){p.dared=v},
   voice:!folk(p)?p.a.seller?'se':p.a.teacher?woman(p)?'tf':'tm':'rk':woman(p)?'w':kid(p)?'b':p.a.i%2?'m1':'m2',stun:0,guard:0,out:false,
   model:{get position(){return at.set(p.px,p.py??p.ground,p.pz)},rotation:{get y(){return p.yaw||0}}},
   body:{translation(){pos.x=p.px;pos.y=(p.ground??p.py)+a.h/2;pos.z=p.pz;return pos}},
   collider:{get handle(){return p.hull?.handle??-1},collisionGroups:()=>0,setCollisionGroups:none},
   flinch:{hit(dir,move){react(p,dir,move)}},
   get fall(){return p.down?lying(p):null},
   rig:{bones:Object.fromEntries(['Head','Spine','Spine1','Spine2','Neck'].map(n=>[n,{getWorldPosition:to=>joint(p,n,to)}])),live:(n,to)=>to.applyAxisAngle(Y,p.yaw||0)},
  }
  return a
 }
 // Where a joint of his is at the moment, from the picture his pose is drawn by.
 function joint(p,name,to){
  const L=p.lib||out.lib['05'],f=frame(L.clips[p.clip]||L.clips.idle,p.phase||0,k3f),e=L.pixels,r=(f.w>.5?f.b:f.a)*L.width*4+L.index[name]*12
  b.set(e[r],e[r+1],e[r+2],e[r+3],e[r+4],e[r+5],e[r+6],e[r+7],e[r+8],e[r+9],e[r+10],e[r+11],0,0,0,1)
  if(p.down){v.copy(p.down.pos);q.copy(p.down.q)}else{v.set(p.px,p.py??p.ground,p.pz);q.setFromAxisAngle(Y,p.yaw||0)}
  return to.copy(L.rest[name]).applyMatrix4(b).applyMatrix4(m.compose(v,q,k3.copy(ONE).multiplyScalar(p.k)))
 }
 const k3f={}
 function lying(p){
  const d=p.down,part=u=>({part:'',body:{translation(){const w=new V(0,u*p.k,0).applyQuaternion(d.q).add(d.pos);return w},linvel:()=>({x:0,y:0,z:0}),setLinvel(){}}})
  return p.lies??={get rising(){return !(p.down&&(p.down.k==='fly'||p.down.k==='lie'))},parts:[],get done(){return !p.down}},p.lies.parts=[part(.95),part(1.1),part(1.38)],p.lies
 }
 // The part of him that was hit shows it.
 function react(p,dir,move){
  // In a boat there is nowhere to go: he holds what hurts and shouts at him.
  if(p.afloat){out.river.hurt(p,['belly','ribs','chest'].includes(move.aim)?'f-belly':'f-face');if(now()-(p.cried||-9)>4){p.cried=now();mind().say(actor(p),pick(FRAY.downed),2.4)}return}
  const f=enlist(p);f.hit={clip:['belly','ribs','chest'].includes(move.aim)?'f-belly':'f-face',t:0,soft:!!move.soft};p.phase=0;p.clip=p.clip===f.hit.clip?'f-sore':p.clip
 }
 // From now on he acts by himself.
 function enlist(p){
  if(p.afloat)return {t:0,nav:{}}
  if(!p.fray){p.fray={t:0,x:p.px,z:p.pz,calm:0,nav:{}};active.add(p);p.heed=null;p.dread=0;p.stranger=null;actor(p).nav={};p.act=folk(p)?null:{k:'fray',t:0,x:p.px,z:p.pz,yaw:p.yaw||0,v:0,clip:p.clip,still:false}}
  p.fray.calm=0;p.fray.home=false;return p.fray
 }
 function release(p,o){
  active.delete(p);p.fray=null;const a=p.foe;if(a){a.angry=a.guard=a.stun=0;a.strike=a.tell=a.combo=a.knock=a.away=a.quarrel=null;a.flee=false;a.riled=0}
  if(!folk(p)){
   if(p.a.seller){p.act=null;if(hypot(p.px-o.x,p.pz-o.z)<2||p.dist>30){p.px=o.x;p.pz=o.z}}
   else if(p.stray&&!p.stray.taken)s.school.mount(p.stray)
   else p.act={k:p.stray?'idle':'back',t:0,x:p.px,z:p.pz,yaw:p.yaw||0,v:0,clip:'idle',still:false}
   return
  }
  const dx=p.px-o.x,dz=p.pz-o.z;p.astray=hypot(dx,dz)<9?[dx,dz]:null;p.side=0;p.evX=p.evZ=0
 }
 // ---- falling, by fist or foot ------------------------------------------------------
 function fell(a,dir,name,gone){
  const p=a.crowd;if(p.afloat){react(p,dir,moves[name]);a.stun=0;a.vital=60;a.out=false;a.daze=0;return}enlist(p).hit=null;const hard=['kick','front','round','shove'].includes(name)?2.1:1.35
  p.py=p.ground
  if(!ph.runover.strike(p,{x:p.px-dir.x*.5,z:p.pz-dir.z*.5,ux:dir.x,uz:dir.z,v:hard,half:.5}))return
  if(gone)f_care={p,at:now()+2.2}
  p.down.blow=true;p.down.rest=a.daze=gone?6+Math.random()*4:1.3+Math.random()*.8
 }
 function jolt(a){const p=a.crowd,d=p.down;if(!d)return;d.t=max(0,min(d.t,d.rest)-.5);a.vital=max(-20,(a.vital??100)-7);if(a.vital<=0&&!a.out){a.out=true;d.rest=6;f_care={p,at:now()+2.2}}if(d.body){const w=d.body.linvel();d.body.setLinvel({x:w.x+(Math.random()-.5)*.7,y:.55,z:w.z+(Math.random()-.5)*.7},true)}}
 // On his feet again: he has had enough, or goes on.
 function up(p){const a=actor(p);brawl().up(a);p.fray.calm=0;if(a.flee&&!kid(p)&&!woman(p)&&d_(p)<8)line(a,'enough')}
 const d_=p=>hypot(p.px-me.x,p.pz-me.z)
 // ---- who is there --------------------------------------------------------------------
 const around=r=>[...out.people,...school(),...(r<5&&out.river?out.river.people:[])].filter(p=>there(p)&&hypot(p.px-me.x,p.pz-me.z)<r)
 // Those his fists can reach. A child is never struck.
 let cache=[],stamp=-1
 function near(){if(stamp===s.t&&s.t!==undefined)return cache;stamp=s.t;cache=me.on&&out.ready?around(4.2).filter(p=>!kid(p)&&!p.leg?.wet&&!p.leg?.bathing).map(actor):[];return cache}
 const all=()=>[...active].filter(p=>!p.hid).map(actor)
 // Who may come and help.
 const mates=r=>around(r).filter(p=>!p.afloat&&(folk(p)||!p.a.teacher)&&!p.a.seller&&!kid(p)&&!woman(p)&&!busy(p)&&!p.down&&(!p.leg?.room||hypot(p.px-me.x,p.pz-me.z)<4.5)).map(actor)
 const sees=p=>{const dx=p.px-me.x,dz=p.pz-me.z,l=hypot(dx,dz)||1;return l<2||!ph.cast(new V(me.x,me.y+1.45,me.z),new V(dx/l,0,dz/l),l-.5)}
 let scare=-99,stopped=-99,f_care=null,sung=-99
 const line=(a,k)=>mind().say(a,pick(woman(a.crowd)?FRAY.woman[k]:FRAY[k]),2.8)
 // A blow has fallen. Children and women run, one comes between, the timid go.
 let rung=-99
 function alarm(victim){
  scare=now();let loud=0
  if(now()-rung>2.5&&s.school?.ready&&s.school.people.some(p=>p.dist<30&&hypot(p.px-me.x,p.pz-me.z)<9)){rung=now();s.school.mind.alarm(9,victim?.crowd||null)}
  for(const p of around(14).sort((x,y)=>hypot(x.px-me.x,x.pz-me.z)-hypot(y.px-me.x,y.pz-me.z))){
   const a=actor(p),d=hypot(p.px-me.x,p.pz-me.z)
   if(p.afloat||a===victim||busy(p)||p.down||a.away||a.angry>0||a.quarrel||active.size>15||!folk(p)||p.leg?.room&&d>5||!sees(p))continue
   if(kid(p)||woman(p)){enlist(p);const cries=loud++<2;mind().flee(a,cries&&(kid(p)||d<5)?undefined:null);if(cries&&!a.meek&&d>=5)line(a,'help');a.away.shock=.25+.6*Math.random();continue}
   if(p.fray&&!p.fray.mind?.will&&!p.fray.will)continue
   if(p.fray){p.fray.mind=null;p.fray.will=false;p.fray.tend=null}
   if(!victim){if(d<4){enlist(p);mind().scold(a,[pick(FRAY.stop)])}continue}
   if(a.brave){if(now()-stopped>7){stopped=now();enlist(p);a.calls_=true;mind().scold(a,[pick(FRAY.stop),pick(FRAY.stop)])}else if(d<9){enlist(p);p.fray.watch=6+Math.random()*4}}
   else if(d<6.5||Math.random()<.5){a.wantsCall=true;enlist(p);mind().flee(a,loud++<2?undefined:null);a.away.shock=.2+.5*Math.random()}
   else{enlist(p);p.fray.watch=5+Math.random()*4}
  }
 }
 // ---- one step of him -------------------------------------------------------------------
 function walls(p,x,z){return mind().walk.clear({x:p.px,y:p.ground,z:p.pz},x,z,null)}
 // A bench, a table, the edge of a trough: one could step up there, but it falls off again
 // on both sides, and nobody walks over it as over a stair.
 function perch(p,x,z){const h=level(x,z,p.ground);if(h-p.ground<.3)return false;for(const [a,b] of [[1,0],[0,1],[.7,.7],[.7,-.7]])if(level(x+a*.62,z+b*.62,h)<h-.25&&level(x-a*.62,z-b*.62,h)<h-.25)return true;return false}
 function drive(p,dt,o){
  const f=p.fray,a=actor(p),d=hypot(p.px-me.x,p.pz-me.z),t=a.body.translation();f.t+=dt;if(folk(p)){p.lag+=dt;p.hid=false}p.near=true
  if(p.dist>(f.mind?.will==='deed'?210:75)&&!(d<40)){release(p,o);p.astray=null;return false}
  // About his own affairs he is no safer before the wheels than on his way.
  if((f.mind?.will||f.will)&&folk(p)){const c=ph.runover.hit(p.px,p.ground,p.pz);if(c&&ph.runover.strike(p,c)){f.mind=null;if(c.mine||c.own)ph.temper?.alarm(null);return true}}
  if(f.hit){f.hit.t+=dt;if(f.hit.t>(f.hit.soft?.28:.62))f.hit=null}
  a.blocked=f.blocked||0;if(a.angry>0)f.raged=true
  let mood=brawl().tick(a,t,d||.01,dt)
  if(!mood&&!f.home)mood=a.away||a.quarrel||a.fearful>mind().clock&&d<4?mind().tick(a,t,d||.01,dt):null
  // Somebody lies there: he goes to him, squats down beside him and helps him up.
  if(!mood&&f.tend){
   const w=f.tend,l=hypot(w.px-p.px,w.pz-p.pz);if(!w.down||w.down.k==='stand'||a.angry>0||(f.tended=(f.tended||0)+dt)>26)f.tend=null
   else{f.calm=0;f.home=false;const g=l>1.05&&mind().walk.toward(f.nav,{x:p.px,y:p.ground,z:p.pz},w.px,w.pz,dt,{stop:1});mood=g&&!g.waiting?{face:false,go:true,dx:g.x,dz:g.z,pace:min(3.1,1+l)}:{yaw:atan2(w.px-p.px,w.pz-p.pz),go:false,low:l<1.5};if(mood.low&&!f.cared){f.cared=true;line(a,'care')}}
  }
  // Out on his own affairs he keeps an eye on the road, and is quicker than on his way.
  if(!mood&&f.will&&folk(p)){const w=ph.danger.threat(p.px,p.ground,p.pz,f.jumps||0,.6);f.jumps=w?w.k:0;if(w)mood={face:false,go:true,dx:w.x,dz:w.z,pace:3.2}}
  // Something is going on: what he does about it he has thought out himself.
  if(!mood&&f.mind){
   const q=f.home?null:(f.mind.aim||ph.brain.aim)(f.mind,p.px,p.ground,p.pz,dt)
   if(!q)f.mind=null
   else{f.calm=0;const g=q.go&&mind().walk.toward(f.nav,{x:p.px,y:p.ground,z:p.pz},q.x,q.z,dt,{stop:.25});if(q.go&&(!g||g.waiting)||f.blocked>.8)f.mind.stuck+=dt
    mood=g&&!g.waiting?{face:false,go:true,dx:g.x,dz:g.z,pace:min(q.pace,.5+g.l*2)}:{yaw:q.yaw,go:false,clip:q.go?'idle':q.clip}}
  }
  if(!mood&&f.watch>0&&!f.home){f.watch-=dt;f.calm=0;mood={face:true,go:false}}
  let clip='idle',sp=0,yaw=p.yaw,x=p.px,z=p.pz
  if(!mood&&!f.hit){
   // It is over. For a moment he looks round, then he goes back to his work.
   f.calm+=dt;const l=hypot(o.x-p.px,o.z-p.pz)
   if(f.calm>(f.wait??=f.will?.25:1.2+Math.random()*2)){
    f.home=true;if(l<.7||f.calm>70||p.leg?.hid){release(p,o);return false}
    const g=mind().walk.toward(f.nav,{x:p.px,y:p.ground,z:p.pz},o.x,o.z,dt,{stop:.6,y:o.y===o.y?o.y:undefined})
    if(!g){release(p,o);return false}
    if(!g.waiting)mood={face:false,go:true,dx:g.x,dz:g.z,pace:a.beaten?.85:1.15}
    else mood={face:false,go:false}
   }else mood={face:d<9&&!f.will,go:false}
  }
  if(f.raged&&!(a.angry>0)&&!a.beaten&&!a.knock){f.raged=false;if(now()-sung>8&&d<14&&(s.fall||s.beat>0||d>5)){sung=now();s.fight=0;line(a,'won')}}
  if(mood){
   if(mood.push){const u=mood.push.x*dt,w=mood.push.z*dt;const l=hypot(u,w)||1;if(walls(p,x+u+u/l*.3,z+w+w/l*.3)){x+=u;z+=w}}
   else if(mood.go){
    const l=hypot(mood.dx,mood.dz)||1,pace=mood.pace??1.3,ux=mood.dx/l,uz=mood.dz/l;let go=null
    for(const turn of [0,.7,-.7,1.3,-1.3]){const c=cos(turn),n=sin(turn),q_=ux*c+uz*n,w=uz*c-ux*n;if(walls(p,x+q_*.32,z+w*.32)&&!perch(p,x+q_*.3,z+w*.3)){go=[q_,w];break}}
    if(go){x+=go[0]*pace*dt;z+=go[1]*pace*dt;sp=pace;f.blocked=0;if(!mood.face)yaw=atan2(go[0],go[1])}else f.blocked=(f.blocked||0)+dt
   }
   if(mood.yaw!==undefined)yaw=mood.yaw;else if(mood.face)yaw=atan2(me.x-x,me.z-z)
  }
  // Nobody stands in anybody.
  for(const r of active)if(r!==p&&!r.down){const dx=x-r.px,dz=z-r.pz,l=hypot(dx,dz);if(l<.62&&l>.01){const e=(.62-l)*min(1,6*dt)/l;if(walls(p,x+dx*e*3,z+dz*e*3)){x+=dx*e;z+=dz*e}}}
  if(me.on&&!s.fall){const dx=x-me.x,dz=z-me.z,l=hypot(dx,dz);if(l<.5&&l>.01){const X=me.x+dx/l*.5,Z=me.z+dz/l*.5;if(walls(p,X+dx/l*.2,Z+dz/l*.2)){x=X;z=Z}}}
  const h=level(x,z,p.ground);if(abs(h-p.ground)<.62){p.px=x;p.pz=z;p.ground=h}
  p.py=T.MathUtils.damp(p.py??p.ground,p.ground,14,dt);p.yaw+=diff(yaw,p.yaw||0)*(1-Math.exp(-dt*(a.strike||a.tell?14:9)))
  p.dist=hypot(p.px-cam.position.x,p.pz-cam.position.z,p.py+1-cam.position.y)
  // ---- how it looks
  const L=(folk(p)&&!p.guest?p.lib=out.lib[p.day||'03']:p.lib).clips,man=!!L['f-guard'];let phase=null
  if(a.strike&&man){const q=moves[a.strike.move];clip='f-'+a.strike.move;phase=min(.999,a.strike.time/(q.to-q.from))}
  else if(f.hit){clip=f.hit.clip;phase=min(.999,f.hit.t/L[clip].dur)}
  else if(a.knock)clip=man&&a.knock.block?'f-guard':'f-sore'
  else if(sp>1.9)clip='run'
  else if((a.guard>.35||a.tell)&&man)clip=sp>.25?'f-step':'f-guard'
  else if(sp>.12)clip='walk'
  else if(a.away)clip=a.away.k==='run'&&a.away.t<(a.away.shock||0)||a.away.k==='hide'&&a.away.t<3.4&&d<14?'cower':a.away.rings&&!a.away.called?'talk':'idle'
  else if(mood?.low)clip='attend'
  else if(mood?.clip)clip=mood.clip
  else if(a.quarrel)clip=a.calls_?'f-stop':'scold'
  else if(a.sore>0)clip='f-sore'
  else if(a.fearful>mind().clock&&d<4)clip='cower'
  if(!a.quarrel)a.calls_=false
  const talk=p.dist<18&&s.voice?.talking(p);p.lip=talk?s.voice.mouth(p):0;clip=ph.manner?.(p,clip,dt)??clip;showPupil(p,s,dt)
  if(p.drawn!==p.lib){p.old=null;p.fade=1;p.drawn=p.lib}
  if(!L[clip])clip='idle'
  if(clip!==p.clip||a.strike&&f.blow!==a.strike){p.old={...frame(L[p.clip]||L.idle,p.phase,{})};p.fade=0;p.pace=/^f-(?!guard|step|sore|stop)/.test(clip)?.085:.2;p.clip=clip;p.phase=0;f.blow=a.strike}
  p.fade=min(1,p.fade+dt/(p.pace||.2))
  if(phase!==null)p.phase=phase
  else if(L[clip].stride){const back=mood?.face&&mood.go&&(mood.dx*sin(p.yaw)+mood.dz*cos(p.yaw))<0;p.phase+=(back?-1:1)*sp*dt/(L[clip].stride*p.k)}
  else p.phase+=dt/L[clip].dur
  if(folk(p)){p.sand=p.sand==='rack'?'rack':'foot';p.low_=0}
  return true
 }
 // One of the school, called by school/nature.js: where he belongs is his stall,
 // his rickshaw, or where the timetable has him.
 const cry=()=>pick(FRAY.downed)
 function guest(p,a,dt,X,Z){
  const f=p.fray;if(!f){a.k=p.stray?'idle':'back';return}
  if(p.down){if(ph.runover.drive(p,dt,()=>mind().say(actor(p),cry(),2)))up(p)}
  else{const k=p.stray;drive(p,dt,p.a.seller?{x:f.x,z:f.z,y:NaN}:k?{x:k.px+1.1*cos(k.yaw),z:k.pz-1.1*sin(k.yaw),y:NaN}:{x:X,z:Z,y:p.o.y})}
  if(p.act===a){a.x=p.px;a.z=p.pz;a.yaw=p.yaw;a.clip=p.clip}else if(p.act){p.act.x=p.px;p.act.z=p.pz}
 }
 // A puller who waits on his rickshaw gets down when he is attacked.
 function rouse(){
  const o=s.school;if(!o?.ready||!me.on)return
  const k=o.ricks.filter(k=>k.clip==='seat'&&!k.stray&&!k.taken&&!k.over&&abs(k.py-me.y)<1&&hypot(k.px-1.2*sin(k.yaw)-me.x,k.pz-1.2*cos(k.yaw)-me.z)<1.9)[0]
  if(k){const p=o.unseat(k);enlist(p).watch=.6;stamp=-1}
 }
 // He swings his fists about and hits nobody: that alone is enough to be afraid of.
 let was=null
 function tick(){
  const k=s.strike||null;if(k&&k!==was&&!s.custody&&now()-scare>4&&around(6).some(p=>!busy(p)&&!p.fray))alarm(null);was=k
  // While somebody lies there or they are still at it, those who sit by do not
  // go back to their books.
  if(now()-rung>1.8&&now()-scare<20)for(const p of active)if(!folk(p)&&(p.down||p.foe?.angry>0)&&d_(p)<9){scare=max(scare,now()-8);if(s.school?.ready){rung=now();s.school.mind.alarm(9,p)};break}
  if(f_care&&now()>f_care.at){
   const w=f_care.p,c=w.down&&around(18).filter(p=>p!==w&&!kid(p)&&!busy(p)&&!p.down&&!p.leg?.room&&!(p.foe?.angry>0)&&!p.foe?.away&&!p.fray?.tend).sort((x,y)=>hypot(x.px-w.px,x.pz-w.pz)-hypot(y.px-w.px,y.pz-w.pz))[0]
   if(!w.down||now()>f_care.at+8)f_care=null;else if(c&&hypot(c.px-w.px,c.pz-w.pz)<13){const f=enlist(c);f.tend=w;f.tended=0;f.cared=false;f.watch=0;f_care=null}
  }
  for(const p of active)if(p.px===undefined||!folk(p)&&!p.down&&p.act?.k!=='fray'){active.delete(p);p.fray=null}
 }
 ph.fray={guest,rouse,up,downed:cry,near,all,mates,alarm,enlist,fell,jolt,actor,get tense(){return s.fight>0||now()-scare<14},active}
 // He leaves what he is doing and goes where his own head tells him.
 function join(p,m){const f=enlist(p),a=actor(p);a.fearful=0;a.away=a.quarrel=null;f.watch=0;f.tend=null;f.mind=m;f.will=!!m.will;if(f.will)f.wait=.25}
 return {join,drive,up,tick,enlist,release,active,FRAY}
}

// Heads, eyes and hands of everybody who stands near: where he looks, for how long, and
// what he does with his hands. What he feels and wants is asked of brain/express.js.
//   clip=manner(p,clip,dt,{speaks})  for the many; sets p.look, p.nod, p.eyeing
//   manner.bones(a,dt)               for those with a figure of their own
import {mien,gesture,draws,carriage,shy,LONG} from '../npc/brain/express.js'
const {hypot,atan2,sin,cos,min,max,abs,exp,random}=Math,turn=a=>atan2(sin(a),cos(a)),hold=(x,a,b)=>min(b,max(a,x))
const STILL=/sujud|jalsa|qiyam|ruku|dua|mat|itidal|takbir|tasleem|rise|lie|bed|sleep|wudu|pour|scrub|tilawat|azan|khutba|dive|swim|slide|fly|cheer|jump|hoop|dance|f-(?!guard|step|stop|sore)|down|reel|sink/
// Bent over his work he does not look round, or only a little.
const BUSY=/hoe|weed|cut|sow|cook|dishes|linen|basket|quilt|book|write|slate|eat|meal|row|net|angle|crank|stack|sweep|load|steer|pull|shove|attend|cower|shrink/
const FREE=/^(talk|chat|idle)$/,REACH=30
export function manners({ph,s,me,now}){
 const F=()=>ph.folk,stats={chosen:0,rays:0,seen:{},hands:{}}
 const soulOf=b=>F()?.of(b)||null
 // Somebody or something he turns his eyes to, for a while.
 function choose(m,w,b,x,y,z,yaw,o){
  const f=F(),l=[],t=now();stats.chosen++
  const put=(kind,X,Z,v,e={})=>{const a=turn(atan2(X-x,Z-z)-yaw),d=hypot(X-x,Z-z);if(v<=0||abs(a)>(kind==='event'?2.2:1.75)||d<.35)return;l.push({kind,x:X,z:Z,d,a,v:v*(abs(a)>1.15?.45:1),...e})}
  const ev=w.eyes;if(ev&&t<ev.till)put('event',ev.x,ev.z,draws(w,{kind:'event'}))
  const q=o.mate;if(q){const p=f.where(q);if(p)put('mate',p.x,p.z,draws(w,{kind:'mate',speaks:!o.speaks}),{of:q,h:tall(q)})}
  if(me.on&&!s.sleep){const d=hypot(s.p.x-x,s.p.z-z);if(d<8&&abs(s.p.y-y)<3)put('player',s.p.x,s.p.z,draws(w,{kind:'player',d,like:.42+(f.bond(w,'player').like||0),odd:(s.fight>0||s.fall?1.2:0)+(s.speed>4.5?.5:0)+(s.shows?.age<2?.3:0),times:m.met||0}),{h:1.55})}
  if(!o.busy)for(const e of f.around(x,z,6))if(e.b!==b&&e.b!==q){const p=f.where(e.b);if(!p||abs((p.y??y)-y)>2)continue;const like=f.like(w,e.w);put('person',p.x,p.z,draws(w,{kind:'person',d:e.d,like,odd:e.w.doing==='walk'?.18:0,times:m.last===e.w.id?1.5:0}),{of:e.b,id:e.w.id,h:tall(e.b)})}
  for(const c of ph.danger?.list||[])if(c.live&&c.v>1.5){const d=hypot(c.x-x,c.z-z);if(d<16)put('vehicle',c.x,c.z,draws(w,{kind:'vehicle',d,v:c.v}),{of:c,h:1.1})}
  let best=null,v=(o.mate?.28:.42)*random();for(const e of l){const k=e.v*(.55+.9*random());if(k>v){v=k;best=e}}
  // Not through a wall.
  if(best&&best.d>2.2&&f.sight){stats.rays++;if(!f.sight({x,y,z},best))best=null}
  if(best){stats.seen[best.kind]=(stats.seen[best.kind]||0)+1;if(best.kind==='player')m.met=min(3,(m.met||0)+1);if(best.id)m.last=best.id}
  m.at=best;m.next=best?(best.kind==='event'?1.6+1.6*random():best.kind==='mate'?1.6+2.6*random():best.kind==='vehicle'?.7+random():.8+1.8*random()):.7+2*random()
  // Nobody at all: his eyes go over the country.
  if(!best){m.far=random()<.5?0:(random()-.5)*1.1;m.low=(random()-.35)*.12}
 }
 const tall=b=>1.55*(b.k!==undefined&&b.k<1?b.k:b.h?b.h/1.75:1)
 const place=e=>{const q=e.of;if(!q)return e;const p=q.ux!==undefined?q:F().where(q);return p||e}
 function aim(m,w,b,x,y,z,yaw,dt,o){
  // What happens takes his eyes at once, or nearly.
  if(w.eyes&&m.ev!==w.eyes){m.ev=w.eyes;m.next=min(m.next,.08+.3*random())}
  if((m.next-=dt)<0)choose(m,w,b,x,y,z,yaw,o)
  let to=m.far||0,nod=m.low||0;const e=m.at;m.seen=null
  if(e){const p=e.kind==='player'?s.p:place(e),d=max(.5,hypot(p.x-x,p.z-z)),a=turn(atan2(p.x-x,p.z-z)-yaw)
   if(abs(a)>1.9||d>40){m.at=null;m.next=min(m.next,.2)}else{to=a;nod=-Math.atan(((e.h??1.3)-1.55*(o.k||1))/d);m.seen=p
    // One who is shy looks down when he is looked at.
    if(e.kind==='player'&&shy(w)>.45||e.kind==='mate'&&shy(w)>.7)nod+=.16*shy(w)}}
  nod+=carriage(w);if(o.listens&&m.nods>0){m.nods-=dt;nod+=.13*max(0,sin(m.nods*9))}else if(o.listens&&random()<dt*.35)m.nods=.7+.7*random()
  if(o.speaks)nod+=.03*sin(now()*5.3+(b.a?.i||b.i||0));if(o.busy){to*=.45;nod=hold(nod,-.05,.1)}
  // Quickly to what startles him, slowly else. The eyes go the rest of the way.
  const k=1-exp(-dt*(e?.kind==='event'||e?.kind==='vehicle'?9:4.6))
  m.look=(m.look||0)+hold((hold(to*.86,-1.02,1.02)-(m.look||0))*k,-6*dt,6*dt);m.nod=(m.nod||0)+(hold(nod,-.30,.38)-(m.nod||0))*k
 }
 const rest=(m,dt)=>{const k=exp(-dt*6);m.look=(m.look||0)*k;m.nod=(m.nod||0)*k;if(abs(m.look)<.004)m.look=0;if(abs(m.nod)<.004)m.nod=0;m.at=m.seen=null;m.next=min(m.next??0,.5)}
 const who={speaks:false,listens:false,mate:null,busy:false,k:1}
 function state(w,b,c,does,mate){
  const t=now(),ev=w.eyes&&t<w.eyes.till?w.eyes:null;who.mate=mate||null;const v=mate&&soulOf(mate)
  return {does,seen:ev&&{kind:ev.kind,age:t-ev.t},mate:v,like:v?F().like(w,v):.5,speaks:who.speaks,topic:w.told&&t-w.told.t<14?w.told.kind:null,secret:w.told&&t-w.told.t<14&&!!w.told.who}
 }
 const out=(p,c,dt,o={})=>{
  const m=p.man??={next:random(),look:0,nod:0,g:null,until:0,was:[],base:''};p.look=m.look;p.nod=m.nod;p.eyeing=null
  if(!F()||!(p.dist<REACH)||p.hid||p.px===undefined){m.look=m.nod=p.look=p.nod=0;m.mien=null;return c}
  const g=p.leg||{},mind=p.fray?.mind,down=p.down||p.fall,still=down||g.pray||g.bed||STILL.test(c)||p.act?.k==='fray'||g.k==='aboard'
  const w=still?null:soulOf(p);if(!w){rest(m,dt);m.mien=null;p.look=m.look;p.nod=m.nod;return c}
  const free=FREE.test(c),mate=mind?.mate||p.act?.mate||null
  who.speaks=mind?.mate?!!mind.says:c==='talk';who.listens=mate?!who.speaks:c==='chat';who.busy=BUSY.test(c);who.k=p.k||1
  const q=state(w,p,c,w.deed?w.deed.kind:mind?.will||null,mate)
  // ---- the hands
  const bare=!g.tool&&!g.cup&&!g.plate&&!g.load&&!g.carry&&!p.snack&&!(p.cover&&!p.dried)&&!p.hat_&&!g.lesson
  let clip=c
  if(free&&bare&&o.hands!==false){const t=now(),base=(mate?(who.speaks?'s':'l'):c);if(t>m.until||m.base!==base){m.base=base;const speaks=mate?who.speaks:c==='talk'?true:c==='chat'?false:null;let k=gesture(w,{...q,speaks,grown:p.a?.kind===undefined||!/boy|girl/.test(p.a.kind),hot:o.hot||0},m.was);if(!p.lib?.clips[k])k=c;m.was.unshift(m.g=k);m.was.length=min(3,m.was.length);const [a,b]=LONG[k]||[2,4];m.until=t+a+(b-a)*random();stats.hands[k]=(stats.hands[k]||0)+1}clip=m.g||c}
  else m.until=0
  aim(m,w,p,p.px,p.py??0,p.pz,p.yaw||0,dt,who);p.look=m.look;p.nod=m.nod;p.eyeing=m.seen;if(p.dist<16)m.mien=mien(w,q);return clip
 }
 // Residents, traders and police have bones: the head is turned after the pose is set.
 out.bones=(a,dt)=>{
  const m=a.man??={next:random(),look:0,nod:0,until:0,was:[]},p=a.model.position,d=hypot(p.x-s.p.x,p.z-s.p.z);if(!F()||d>REACH||!a.rig?.bones?.Head){m.look=m.nod=0;return}
  const id=a.acting?.id,still=a.fall||a.knock||a.strike||a.away||a.cower>.05||a.devout?.busy||a.devout?.w>.05||a.meet||a.quarrel||a.angry>0||a.point>.05||/sleep|lie|pray|phone/.test(id||''),w=still?null:soulOf(a);if(!w){rest(m,dt);m.mien=null;a.sign=null}
  else{
   const mate=a.talk?.who&&a.talk.who!==s?a.talk.who:null;who.speaks=!!s.voice?.talking(a.id);who.listens=!!mate&&!who.speaks;who.busy=!!id;who.k=(a.h||1.75)/1.75
   const q=state(w,a,'',w.deed?w.deed.kind:a.stir?.k,mate);const t=now(),base=w.deed?'d'+a.signs:mate?(who.speaks?'s':'l'):'a'
   if(t>m.until||m.base!==base){m.base=base;let k=w.deed?a.signs||null:gesture(w,{...q,speaks:mate?who.speaks:null},m.was);m.was.unshift(m.g=k);m.was.length=min(3,m.was.length);const [b,c]=LONG[k]||[2,4];m.until=w.deed?t+.2:t+b+(c-b)*random();if(k)stats.hands[k]=(stats.hands[k]||0)+1}a.sign=m.g
   aim(m,w,a,p.x,p.y,p.z,a.model.rotation.y,dt,who);m.mien=mien(w,q)
  }
  if(!m.look&&!m.nod)return;const {Head:h,Neck:n}=a.rig.bones;if(n){n.rotateY(m.look*.35);h.rotateY(m.look*.6)}else h.rotateY(m.look*.9);h.rotateX(m.nod*.8)
 }
 out.stats=stats;return out
}

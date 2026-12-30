// What people say is heard and never written over their heads. Every line was recorded with the
// feeling it is said in, once for each kind of voice; here it comes from the
// mouth of whoever says it and moves along with him.
import book from './voices.json'
const {hypot,min,max,sin}=Math
// Whose voice stands in where a line was not recorded in one's own.
const LIKE={m1:['m2','rk'],m2:['m1','rk'],rk:['m1','m2'],se:['m2','m1'],tm:['m1'],tf:['w'],w:['tf'],b:['g'],g:['b'],pl:['m1'],me:[]}
const seed=k=>{let h=7;for(const c of String(k))h=(h*31+c.charCodeAt(0))|0;return ((h>>>0)%1000)/1000}
export function voices(s,world){
 const speaking=new Map(),recent=new Map();let clock=0,health=null,hurt=-9,first=0,seen=false
 const ahead=Object.entries(book).flatMap(([c,l])=>Object.values(l).filter(v=>v[3]).map(v=>c+v[0]))
 const file=(c,line)=>{for(const k of [c,...LIKE[c]||[]]){const v=book[k]?.[line];if(v)return [k+v[0],v[1],v[2]]}return null}
 // Gives how long it takes, or 0 if nothing is to be heard. `at()` is where he is now.
 const lips=new Map()
 // The mouth moves with the words.
 const mouth=who=>{const l=lips.get(who);if(!l)return 0;if(clock>l.to){lips.delete(who);return 0}
  const v=speaking.get(who);if(v?.stop?.open)return v.stop.open();if(v&&!v.dumb&&clock-l.from<1)return 0
  const t=(clock-l.from)*9.5+l.k;return max(0,sin(t)*.55+sin(t*1.73)*.35+.12)}
 function say(who,c,line,at,rate=1){
  const f=file(c,line);if(!f||!world.ready)return 0
  const p=at();const d=hypot(p.x-s.p.x,p.y-s.p.y,p.z-s.p.z);if(!(d<30))return 0
  // Not a choir: the same words once in a while, and no more than five at a time.
  if(clock-(recent.get(c+line)??-9)<1.2)return 0
  const own=speaking.get(who)
  if(!own&&speaking.size>=5){let far=null;for(const [k,v] of speaking)if(!far||v.d>far[1].d)far=[k,v];if(far[1].d<=d)return 0;far[1].stop();speaking.delete(far[0])}
  own?.stop();recent.set(c+line,clock)
  const r=rate*(.965+.07*seed(who)),v={line,at,d,dumb:false,stop:null,until:clock+f[1]/r+1.2};speaking.set(who,v);lips.set(who,{from:clock,to:clock+f[1]/r+1,k:seed(who)*7})
  v.stop=world.speak(f[0],{at,gain:f[2],rate:r,done(){if(speaking.get(who)===v)speaking.delete(who)}})
  return f[1]/r
 }
 const me=()=>{const l=['উফ!','আহ্!','উহ্! মাগো!'].filter(x=>book.me?.[x]);if(l.length)say('me','me',l[Math.random()*l.length|0],()=>({x:s.p.x,y:s.p.y+1.5,z:s.p.z}))}
 // What people say just for the sake of it shares one long pause, wherever it
 // comes from. An answer, a warning or a cry does not wait for it.
 let air=12
 return {get quiet(){return clock>=air},aired(long=0){air=clock+long+45+Math.random()*45},say,me,mouth,talking:who=>{const l=lips.get(who);return !!l&&clock<l.to},file,get clock(){return clock},get speaking(){return speaking},tick(dt){
  clock+=dt
  for(const [k,v] of speaking){if(clock>v.until){v.stop();speaking.delete(k);continue}const p=v.at();v.d=hypot(p.x-s.p.x,p.z-s.p.z);world.follow(v.stop,p)}
  // A blow or a fall takes his own breath away.
  if(health!==null&&health-s.health>1.3&&clock-hurt>1.1&&!s.visit){hurt=clock;me()}health=s.health
  // Cries of fear come without warning: they are fetched beforehand, one by one.
  if(world.ready&&ahead.length&&(first+=dt)>.12){first=0;if(seen||clock>4){seen=true;world.fetch(ahead.shift())}}
 }}
}

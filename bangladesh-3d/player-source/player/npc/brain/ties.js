// Friends and enemies. They are not given: what has been between two people makes
// them so, little by little, and little by little it can be mended. Who has become a
// friend stays one through a small quarrel, and an enmity does not end with one
// kind word either.
import {bond,relate,clamp} from './person.js'
import {kinship} from './house.js'
const {abs}=Math
export const FRIEND=.78,FOE=.2
export function ties({like,opinion,note,tell}){
 const out={made:{friend:0,enemy:0,peace:0,parted:0}}
 // kin, friend, enemy, known, stranger: what the one is to the other just now.
 out.standing=(a,b)=>{
  const id=typeof b==='string'?b:b.id,o=typeof b==='string'?null:b;if(a.m&&o?.m){const k=a.m.recognise(o.m);return k==='family'?'kin':k==='friend'||k==='enemy'?k:'known'}
  const own=bond(a,id),l=o?like(a,o):opinion(a,id),T=a.ties??=new Map(),was=T.get(id);let k=null
  if(was==='friend')k=l>.6&&own.like>-.02?'friend':null;else if(l>=FRIEND&&own.like>=.10&&own.trust>=.03)k='friend'
  if(was==='enemy')k=own.like<-.08&&l<.4?'enemy':null;else if(own.like<=-.16&&l<=(id==='player'?.28:FOE+.1))k='enemy'
  if(k!==(was||null)){if(k)T.set(id,k);else T.delete(id);if(T.size>14)T.delete(T.keys().next().value);const e=k||(was==='enemy'?'peace':'parted');out.made[e]++;note(e==='friend'?'friends':e==='enemy'?'enemies':e,a);tell('tie',{a,b:id,was:was||null,now:k})}
  if(o&&a.house&&a.house===o.house)return k==='enemy'?'estranged':'kin'
  return k||(own.like||own.trust?'known':'stranger')
 }
 // A day goes by: small things are forgotten, great ones slowly.
 out.fade=w=>{if(w.m)return;for(const [id,b] of w.bonds){const k=abs(b.like)<.12?.86:.965;b.like*=k;b.trust*=k;if(abs(b.like)+abs(b.trust)<.012)w.bonds.delete(id)}}
 // One holds out his hand; whether the other takes it depends on how he is made.
 out.accept=(a,b)=>clamp(.25+.45*b.nature.kind+.3*b.nature.patient-.45*b.anger-.3*b.nature.pride+.25*(b.joy-.5)+.3*(like(b,a)-.3))>.4
 out.mend=(a,b,v=.14)=>{for(const [x,y] of [[a,b],[b,a]]){relate(x,y.id,v);x.anger*=.5;x.stress*=.85}note('made up',a)}
 return out
}
export const kin=(a,b)=>a.house===b.house?kinship(a.house,a,b):null

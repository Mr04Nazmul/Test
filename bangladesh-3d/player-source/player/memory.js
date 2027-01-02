// Everybody has a head of his own and keeps in it what he saw this man do: that
// he struck him, drove over him, pushed him, walked into his room, took his
// rickshaw, or did it to somebody else before his eyes; that he was good to him,
// too. It is saved with the game, fades slowly, and is made good again sooner by
// a greeting. What each does about it, when they meet again, is told by
// temper.js, school/nature.js and village/index.js.
import {RECALL} from './recall.js'
const {hypot,abs,max,min,floor}=Math,pick=a=>a[floor(Math.random()*a.length)]
// How long it lasts, in seconds of play, and what weighs more than what.
const LASTS={run:4200,hit:4200,rob:4200,kin:2400,home:1500,seen:1500,push:420,good:3600},WEIGHT={run:6,hit:6,rob:5,kin:4,home:3,seen:2,push:1,good:0}
export function memory(s,ph){
 const book=s.minds&&typeof s.minds==='object'&&!Array.isArray(s.minds)?s.minds:{};s.minds=book;s.lived=+s.lived||0
 for(const [k,v] of Object.entries(book))if(!Array.isArray(v)||!(v[0] in LASTS)||!Number.isFinite(v[2]))delete book[k]
 const id=p=>p?.a?p.a.id??'s'+p.a.i:p?.id??null
 const live=k=>{const m=book[k];if(!m)return null;if(s.lived-m[2]>LASTS[m[0]]||s.lived<m[2]-5){delete book[k];return null}return m}
 function keep(k,kind){
  if(k===null||k===undefined||k==='me')return
  const m=live(k),same=m&&m[0]===kind
  // A lesser thing does not wipe out a worse one, it only keeps it fresh.
  if(m&&!same&&WEIGHT[m[0]]>WEIGHT[kind]){if(kind!=='good')m[2]=max(m[2],s.lived-LASTS[m[0]]*.5);else m[1]--;if(m[1]<=0)delete book[k];return}
  book[k]=[kind,same?min(9,m[1]+1):1,floor(s.lived)]
  const all=Object.keys(book);if(all.length>260)delete book[all.reduce((a,b)=>WEIGHT[book[a][0]]*2000+book[a][2]<WEIGHT[book[b][0]]*2000+book[b][2]?a:b)]
 }
 // Who stands near enough and is awake, has seen it.
 const near=[]
 function around(r){
  near.length=0;const add=(p,x,y,z)=>{if(abs(y-s.p.y)<2.5&&hypot(x-s.p.x,z-s.p.z)<r)near.push(p)}
  for(const a of ph.residents||[])if(a.model&&!a.fall){const q=a.model.position;add(a,q.x,q.y,q.z)}
  for(const l of [ph.village?.people,s.school?.people,s.school?.sellers])for(const p of l||[])if(p.px===p.px&&p.px!==undefined&&!p.hid&&!p.leg?.bed&&!p.leg?.pray&&!(p.a.seller&&p.here===false))add(p,p.px,p.py??s.p.y,p.pz)
  return near
 }
 function wrong(kind,who){
  const v=id(who);if(v!==null)keep(v,kind)
  const F=ph.folk;F?.event(kind,who,{who:'player',x:s.p.x,z:s.p.z})
  if(kind==='home')F?.happen(kind,{who:'player',whom:who,x:s.p.x,y:s.p.y,z:s.p.z})
  if(kind==='push'||kind==='home')return
  // Who has seen it knows him from now on; who was behind a wall has only heard
  // a cry, and his family knows nothing until somebody tells them (npc/brain/news.js).
  const at=F?.happen(kind,{who:'player',whom:who,x:s.p.x,y:s.p.y,z:s.p.z})
  for(const p of around(12))if(p!==who&&(!F||at&&F.news.sawIt(at,p))){if(!p.police)keep(id(p),'seen');F?.event('seen',p,{who:'player',x:s.p.x,z:s.p.z})}
 }
 // It was told him: he believes it, but it does not stay as long as what he saw.
 function told(k,kind,sure){
  const m=live(k),F=ph.folk,w=F?.people.get(k)
  if(kind==='sorry'){if(m&&(m[0]==='seen'||m[0]==='kin'))delete book[k];return}
  if(!['hit','run','rob'].includes(kind)||sure<.34||!w||F.standing(w,'player')==='friend')return
  const mine=w.knows&&[...w.knows.values()].some(e=>e.kin&&e.who==='player'&&e.how==='told'&&F.news.list.get(e.i)?.kind===kind&&F.people.get(F.news.list.get(e.i).whom)?.house===w.house);if(!m||m[0]==='good'&&mine){keep(k,mine?'kin':'seen');const n=book[k];if(n&&n[0]!=='good')n[2]-=LASTS[n[0]]*.45}
 }
 // A neighbour has told him.
 const heard=p=>{const k=id(p);if(!live(k))keep(k,'seen')}
 const recall=p=>live(id(p))
 // He greets him or puts it right: what was, weighs less.
 function amends(p){
  ph.folk?.event('good',p,{who:'player'});const k=id(p),m=live(k);if(!m||m[0]==='good'){keep(k,'good');return null}
  m[1]-=WEIGHT[m[0]]>4?.6:1;if(m[1]<=.01){delete book[k];ph.folk?.happen('sorry',{who:'player',whom:p,x:s.p.x,y:s.p.y,z:s.p.z})}else m[2]-=LASTS[m[0]]*.3
  return m[0]
 }
 // The words for it, or null. `sort`: bold, timid, woman, child.
 function word(p,sort){
  const m=recall(p);if(!m)return null
  const L=RECALL[sort]||RECALL.bold,k=m[0]
  if(k==='good')return sort==='child'?null:pick(sort==='woman'?RECALL.woman.good:RECALL.good)
  // Just out of the cell: that is what they talk of who only heard of it.
  if(s.freed!==undefined&&s.lived-s.freed<400&&WEIGHT[k]<5&&(RECALL[sort]?.jail)&&Math.random()<.6)return pick(RECALL[sort].jail)
  return pick(L[k]||(sort==='timid'?RECALL.timid.seen:sort==='child'?L[k==='rob'?'seen':'hit']:sort==='woman'?RECALL.woman.hit:RECALL.bold.seen))
 }
 const bad=p=>{const m=recall(p);return m&&m[0]!=='good'?WEIGHT[m[0]]:0}
 const age=p=>{const m=recall(p);return m?s.lived-m[2]:1e9}
 return {heard,told,id,age,wrong,keep,recall,amends,word,bad,book,sorry:sort=>pick(sort==='woman'?RECALL.woman.sorry:RECALL.sorry),tick(dt){s.lived+=dt}}
}

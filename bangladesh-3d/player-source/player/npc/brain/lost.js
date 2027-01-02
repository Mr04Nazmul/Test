// At dusk a child has strayed too far and does not find home again. Who misses it goes
// out to look, asks the neighbours, and each tells only what he has really seen. A
// kind one helps to search. Whoever finds the child takes it along; he who plays can
// do so too: it follows him when he has spoken to it. Nobody is told by any sign.
import {feel,relate,remember} from './person.js'
const {hypot,sin,cos,atan2,min}=Math,far=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function lost(F,{ph,s,say}){
 const M=F.missions,D=F.deeds,who=id=>F.people.get(id),at=id=>{const w=who(id);return w&&D.place(w)},sees=(a,b,r=17)=>{const d=far(a,b);return d<r&&(d<2.5||F.sight({x:a.x,y:a.y??s.p.y,z:a.z},b))}
 const Y=(x,z)=>ph.level?.(x,z)??s.p.y,free=(x,z)=>ph.ways.free(x,z,Y(x,z))&&!ph.onRoad?.(x,z)
 const spot=(x,z,a,b)=>{for(let i=0;i<26;i++){const u=Math.random()*6.283,r=a+(b-a)*Math.random(),X=x+r*sin(u),Z=z+r*cos(u);if(free(X,Z))return {x:X,z:Z}}return null}
 const me=()=>({x:s.p.x,z:s.p.z,y:s.p.y}),able=b=>b&&(b.par||b.a?.room)&&b.px===b.px&&b.px!==undefined&&!b.hid&&!b.down&&!b.leg?.bed&&!b.leg?.room&&!b.leg?.pray
 const stop=q=>{for(const k of ['kid','mum','aid'])who(q.data[k])?.deed?.stop('over')}
 const stray=q=>D.give(who(q.data.kid),{kind:'lost',worth:.95,till:900,patience:90,steps:[{to:q.data.spot,pace:1.7,stop:1,skip:true},...Array.from({length:60},(_,i)=>i%3===2?{to:()=>q.data['_g'+i]??=spot(q.data.spot.x,q.data.spot.z,1.5,4.5)||q.data.spot,pace:1,skip:true,most:9}:{do:i%3?'worry':'idle',for:7+i%4})]})
 const near=(w,r)=>{const p=D.place(w);return p?F.around(p.x,p.z,r,(v,b)=>v!==w&&v.sort!=='child'&&!v.deed&&(b.par||b.traits)&&!b.hid&&!b.inside):[]}
 // She asks the next one; he points where he saw it, or shakes his head.
 function seek(q){
  const d=q.data,w=who(d.mum);if(!w||w.deed)return;const p=D.place(w);if(!p)return
  const e=near(w,42).find(e=>!(d.asked||=[]).includes(e.w.id))
  const look={do:'ponder',for:2.6},call={do:w.sort==='woman'?'worry':'hail',for:2.4}
  if(d.hint){const h=d.hint;d.hint=null;D.give(w,{kind:'search',worth:.96,till:150,steps:[{to:h,pace:2.3,stop:1,skip:true},call,look]});return}
  if(e&&d.asked.length<6){d.asked.push(e.w.id);D.give(w,{kind:'search',worth:.96,till:120,steps:[{to:e.w,pace:2.1,skip:true},{meet:e.w,for:4,clip:'plead'},{call:()=>answer(q,w,e.w)},look]});return}
  const c=spot(d.home.x,d.home.z,10,min(70,20+12*(d.tries=(d.tries||0)+1)));if(c)D.give(w,{kind:'search',worth:.96,till:150,steps:[{to:c,pace:2.1,stop:1,skip:true},call,look]})
 }
 function answer(q,w,v){
  const d=q.data,o=d.saw?.[v.id];relate(w,v.id,.03)
  if(o){d.hint={x:o.x,z:o.z};F.note('has seen the child',v);D.give(v,{kind:'help',worth:.8,till:12,steps:[{do:'point',for:2.6,at:d.hint}]});feel(w,'comfort',.5);return}
  F.note('has not seen the child',v);const r=d.aid?null:F.ask(v,{kind:'search',from:w});D.give(v,{kind:'help',worth:.8,till:12,steps:[{do:r?.yes?'heart':'refuse',for:1.8,at:w}]})
  // One with a heart does not leave it at that.
  if(r?.yes){d.aid=v.id;relate(w,v.id,.08)}
 }
 function helps(q){const d=q.data,v=who(d.aid);if(!v||v.deed)return;if((d.rounds=(d.rounds||0)+1)>6){d.aid=null;return}const c=spot(d.home.x,d.home.z,15,65);if(c)D.give(v,{kind:'search',worth:.85,till:130,steps:[{to:c,pace:1.9,stop:1,skip:true},{do:'ponder',for:2.5}]})}
 const mine=(q,by)=>{const d=q.data;d.by=by;who(d.kid)?.deed?.stop('found');D.give(who(d.kid),{kind:'follow',worth:.97,till:500,patience:60,steps:[{follow:by==='player'?'player':by,until:()=>d.met,most:400,lose:34,stop:1.3}]});if(by==='player'){relate(who(d.kid),'player',.12);F.event('helped',who(d.kid),{who:'player',k:.5})}M.stage(q.id,'brought')}
 function witness(q,dt){const d=q.data;if((q.look=(q.look||0)-dt)>0)return;q.look=1.5;const k=at(d.kid);if(!k)return;let n=0;for(const e of F.around(k.x,k.z,20,v=>v.id!==d.kid&&v.id!==d.mum&&v.sort!=='child'&&v.doing!=='sleep'))if(n++<5&&e.w.at&&sees(e.w.at,k,20))(d.saw??={})[e.w.id]={x:+k.x.toFixed(1),z:+k.z.toFixed(1)}}
 // She has it before her eyes: she runs to it.
 function found(q){const d=q.data,m=at(d.mum),k=at(d.kid);if(m&&k&&sees(m,k)){M.stage(q.id,'found');return true}return false}
 function helper(q){const d=q.data,a=d.aid&&at(d.aid),k=at(d.kid);if(a&&k&&sees(a,k,13)){who(d.aid).deed?.stop('found');const v=who(d.aid);mine(q,v.id);D.give(v,{kind:'help',worth:.9,till:220,steps:[{to:k,pace:2.2,skip:true},{meet:who(d.kid),for:2.5,clip:'soothe'},{to:()=>at(d.mum)||d.home,pace:1.35,stop:2.2,most:160}]});return true}return false}
 const late=q=>M.end(q.id,'late')
 // What it is to the two, and what he who brought it is to them from now on. Once only.
 function glad(q){
  const d=q.data,w=who(d.mum),k=who(d.kid),by=d.by||null;if(d.glad||!w||!k)return;d.glad=true;w.fear*=.2;w.stress*=.35;w.sad*=.2;feel(w,'good',1.1);feel(k,'comfort',1);relate(k,w.id,.05)
  if(by){F.event('helped',w,{who:by,k:.9});relate(w,by,.22);const p=at(d.mum)||d.home;F.happen('brought',{who:by,whom:k,x:p.x,y:null,z:p.z})}
 }
 const embrace=q=>{const d=q.data,w=who(d.mum),k=who(d.kid),by=d.by||null;return D.give(w,{kind:'search',worth:.97,till:60,steps:[...(d.glad?[]:[{to:k,pace:3,stop:.8,most:20,skip:true},{call:()=>glad(q)},{do:'soothe',for:4.5,at:k},...(by?[{do:'heart',for:3.2,at:by}]:[])]),{to:d.home,pace:1.25,stop:2,most:40,skip:true},{call:()=>{d.home_=true;M.end(q.id,by==='player'?'player':by?'helped':'mother')}}]})}
 M.register('lost child',{chance:.75,
  auto(){
   const h=F.hour()%24;if(h<16.6||h>19.6||ph.sky?.raining()||ph.brain?.scene)return null
   for(const e of F.queue){if(e.d>110)return null
    const b=e.b,w=e.w;if(w.sort!=='child'||!able(b)||b.fray||w.deed||w.who.age>12||e.d<16)continue
    const f=F.queue.filter(o=>o.w!==w&&able(o.b)&&!o.b.fray&&!o.w.deed&&/mother|father|aunt|uncle|sister|brother/.test(F.kin(w,o.w)||'')&&o.w.who.age>=18).sort((a,b)=>(a.w.sort==='woman'?0:1)-(b.w.sort==='woman'?0:1))[0];if(!f)continue
    const m=F.where(f.b),c=spot(m.x,m.z,34,58);if(!c)continue;return {kid:w.id,mum:f.w.id,home:{x:m.x,z:m.z},spot:c}}
   return null},
  begin:d=>!!who(d.kid)&&!!who(d.mum),
  // Of a saved one the people may have gone home meanwhile: then it came back by itself.
  resume:q=>{const d=q.data;return who(d.kid)&&who(d.mum)&&at(d.kid)&&at(d.mum)?true:false},
  stages:{
   away:{enter(q){const k=who(q.data.kid);F.note('strays',k);stray(q)},most:400,
    tick(q,dt){witness(q,dt);const d=q.data,k=at(d.kid);if(!who(d.kid)?.deed&&q.t>3)stray(q);const m=at(d.mum),l=k&&m?far(k,m):0;if(q.t>12&&l>24&&!(k&&m&&sees(m,k,24)))M.stage(q.id,'search');else if(q.t>150)M.end(q.id,'home')}},
   search:{most:420,late,enter(q){const d=q.data,w=who(d.mum),k=who(d.kid);F.note('misses the child',w);feel(w,'kin',.55);w.anger*=.5;remember(w,'kin',{who:k.id});feel(k,'hungry',1);k.fear=min(1,k.fear+.3);if(!k.deed)stray(q)},
    tick(q,dt){const d=q.data,w=who(d.mum),k=who(d.kid);if(!w||!k)return M.end(q.id,'gone');witness(q,dt);w.stress=min(1,w.stress+dt*.002);k.sad=min(.8,k.sad+dt*.002);if((q.eye=(q.eye||0)-dt)<0){q.eye=.5;if(found(q)||helper(q))return
      // He who plays has gone up to it and speaks with it.
      const p=at(d.kid),b=D.body(k);if(p&&b&&!s.riding&&far(p,s.p)<2.1&&(ph.attention.spoken(p.x,p.z,b.py??s.p.y)||ph.attention.hello?.()||(q.by=(q.by||0)+.5)>2.5))return mine(q,'player');if(p&&far(p,s.p)>2.6)q.by=0}
     if(!k.deed)stray(q);seek(q);helps(q)}},
   brought:{most:420,late,tick(q,dt){const d=q.data,w=who(d.mum),k=who(d.kid);if(!w||!k)return M.end(q.id,'gone');if((q.eye=(q.eye||0)-dt)>0)return;q.eye=.4;if(found(q))return
     // It has lost him again, or he has left it standing there.
     if(!k.deed){d.spot=at(d.kid)||d.spot;if(d.by!=='player')d.aid=null;M.stage(q.id,'search');return}seek(q)}},
   found:{most:60,late:q=>M.end(q.id,q.data.by==='player'?'player':q.data.by?'helped':'mother'),enter(q){
     const d=q.data,w=who(d.mum),k=who(d.kid),by=d.by==='player'?'player':d.by||null;d.met=true;w.deed?.stop('found');k.deed?.stop('found');if(d.aid&&d.aid!==by)who(d.aid)?.deed?.stop('found')
     D.give(k,{kind:'lost',worth:.97,till:60,steps:[{to:w,pace:2.6,stop:1,most:20,skip:true},{do:'plead',for:5,at:w},{follow:w.id,until:()=>d.home_,most:45,lose:60}]})
     embrace(q)},
    // Something has held her up: she comes all the same.
    tick(q){const d=q.data;if(q.t>2&&!who(d.mum)?.deed)d.glad&&q.t>8?M.end(q.id,d.by==='player'?'player':d.by?'helped':'mother'):embrace(q)}},
  },
  ended(q,r){stop(q);if(q.data.met)glad(q);const k=who(q.data.kid),w=who(q.data.mum);if(k){k.fear*=.4;k.sad*=.4}if(r==='late'&&w)feel(w,'comfort',.6);F.note('child '+r,w)}
 })
}

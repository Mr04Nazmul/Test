// The chairman, his household, Karim's people, the officers and the voters have a
// schedule and the schemes of the election. What they lack and feel weighs in
// with that: a hungry one goes to eat, a worn out one sits down, a poor one does
// not leave his work, and somebody kind goes over to one who is sad. A mission
// has the first word: its tasks stand above these, and nobody is called from them.
const {hypot,max}=Math
export function needs({S,ph,P,hour}){
 const F=ph.folk,done={eat:0,tea:0,rest:0,share:0,without:0,comfort:0},of=m=>F.of(m);if(!F)return {done}
 const bad=m=>m.inCar||m.fsm.state==='sleeping'||m.has?.('react')||m.seat!=null&&m.fsm.state==='working'
 const count=(k,m)=>{done[k]++;F.note(k,of(m))}
 const stall=m=>{const q=P.at('teastall',m);return {...q,d:hypot(q.x-m.x,q.z-m.z)}},lodge=m=>m.home&&{x:m.home[0],z:m.home[1],y:m.home[2],d:hypot(m.home[0]-m.x,m.home[1]-m.z)}
 const open=()=>hour()>6&&hour()<21.5,FOOD=15,TEA=10
 const friend=m=>{let b=null,l=.3;for(const o of S.list)if(o!==m&&!o.gone&&!o.frozen&&!o.inCar&&hypot(o.x-m.x,o.z-m.z)<12&&(o.doing()?.pri??0)<2){const v=F.like(o,m);if(v>l&&F.gives(o,m,FOOD)){l=v;b=o}}return b}
 // He thinks the way out first: bought at the stall, at home, or asked for.
 function way(m){const w=of(m),shop=open()?stall(m):null,home=lodge(m),from=w.money<FOOD&&shop?friend(m):null,r=F.means(w,{price:FOOD,shop:shop&&shop.d,home:home&&home.d,food:w.house.pantry+w.house.purse,giver:from&&hypot(from.x-m.x,from.z-m.z)});return r&&{...r,shop,home,from}}
 const L={
  eat:{id:'eat',score:m=>{const w=of(m);if(m.dining)return .98;if(w.hunger<.62||bad(m)||w.meal!==null)return -1;if((m.fed||-1)>F.age)return -1;return F.weigh(w,'eat',.12+.74*w.hunger)},task:m=>{
   const c=way(m),w=of(m);if(!c){m.fed=F.age+60;F.feel(w,'hungry',.5);count('without',m);return null}
   return {key:'eat',*run(){
    F.aim(w,'eat',w.hunger,c.path.join('>'));let paid=false
    for(const k of c.path){
     if(k==='shop')yield*S.go(m,c.shop,{pace:1.2*F.vigour(w)})
     if(k==='home')yield*S.go(m,c.home,{pace:1.2*F.vigour(w)})
     if(k==='ask'){yield*S.go(m,()=>c.from,{pace:1.2,stop:1.1,most:14});m.face=Math.atan2(c.from.x-m.x,c.from.z-m.z);m.clip='talk';yield*S.wait(3);m.clip='idle';if(!F.share(c.from,m,FOOD)){m.fed=F.age+60;return}count('share',c.from)}
     if(k==='buy'){if(!F.pay(w,null,FOOD,'food')){m.fed=F.age+60;return}paid=true;m.clip='pay';yield*S.wait(1.4)}
    }
    const part=paid?1:F.serve(w);m.dining=true;try{yield*S.stay(m,{time:14,clip:'eat',state:'seated'})}finally{m.dining=false}F.eat(w,part);m.fed=F.age+90;count('eat',m)}}}},
  tea:{id:'tea',score:m=>{const w=of(m);if(m.sipping)return .97;if(w.thirst<.72||bad(m)||m.sort==='child'||!open()||(m.sipped||-1)>F.age)return -1;const q=stall(m);return q.d>55?-1:F.weigh(w,'tea',.84*w.thirst-q.d*.003,{cost:TEA})},task:m=>({key:'tea',*run(){const w=of(m);F.aim(w,'tea',w.thirst);m.sipped=F.age+200;yield*S.go(m,stall(m),{pace:1.15*F.vigour(w)});if(!F.pay(w,null,TEA,'tea'))return;m.sipping=true;try{yield*S.stay(m,{time:12,clip:'eat',state:'seated'})}finally{m.sipping=false}w.thirst=0;w.stress*=.7;count('tea',m)}})},
  comfort:{id:'comfort',score:m=>{const w=of(m);if(w.nature.kind<.5||bad(m)||(m.cheered||-1)>F.age||m.lod>1)return -1;let b=0;m.sorry=null;S.grid.near(m.x,m.z,9,o=>{if(o===m||o.gone||o.frozen||o.lod>1||(o.doing()?.pri??0)>1)return;const v=of(o);if(v.sad>.3){const x=.3+.45*w.nature.kind+.35*v.sad+.25*F.like(m,o);if(x>b){b=x;m.sorry=o}}});return m.sorry?F.weigh(w,'comfort',b):-1},task:m=>{const o=m.sorry;m.cheered=F.age+150;if(!o)return null;return {key:'comfort',*run(){yield*S.go(m,()=>o,{pace:1.3,stop:1.3,most:12});if(S.chat(m,o,8)){F.met(m,o);count('comfort',m)}}}}},
 }
 // What two of them say to each other is news for the one brain as well, and what
 // the cast does in the open the village sees. Of the schemes of a mission nobody
 // learns in this way: those are told by the mission itself.
 const chat=S.chat;S.chat=(a,b,t)=>{const r=chat(a,b,t);if(r)F.gossip(of(a),of(b));return r}
 const TOLD={fight:'fight',argument:'quarrel'};S.on('*',e=>{const k=TOLD[e.kind];if(k&&e.who&&e.who!=='player'&&!e.quiet)F.happen(k,{who:S.of(e.who),whom:e.whom&&S.of(e.whom),x:e.x,z:e.z})})
 S.wishes.push(L.eat,L.tea,L.comfort)
 // What was there already now asks how he is as well.
 const by=id=>S.wishes.find(w=>w.id===id),day=by('routine'),rest=by('rest'),d0=day.score,r0=rest.score,t0=rest.task
 day.score=m=>{const w=of(m),s=S.slot(m);return d0(m)+(w.money<60&&s&&!/sleep|rest|loiter|visit/.test(s.what)?.10:0)}
 rest.score=m=>{const w=of(m);return max(r0(m),w.tired>.78&&!bad(m)?F.weigh(w,'rest',.28+.45*w.tired+.1*w.nature.lazy):0)}
 rest.task=m=>{const t=t0(m);return {...t,*run(){const w=of(m);F.aim(w,'rest',w.tired);yield*t.run();w.tired*=.5;count('rest',m)}}}
 return {done,way,L}
}

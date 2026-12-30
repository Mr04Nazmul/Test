// When it comes to blows between them. Nobody bleeds and nobody dies: they push,
// strike, ward off, step back, stumble, go down, get up again and have enough.
import {impact} from '../impact.js'
import * as T from 'three'
const {hypot,atan2,sin,cos,random,min,max}=Math
export function fights({G,S,B,out}){
 const {ph,s}=G,look=(m,o)=>atan2(o.x-m.x,o.z-m.z),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),F={blows:0,falls:0,blocks:0,dodges:0,yields:0,arrests:0}
 // He is thrown down: his own body falls if he has one, else that of the crowd.
 const down=(m,ux,uz)=>{F.falls++;const a=B.actor(m),p=B.lo.get(m);if(a&&!a.fall)try{impact(a,ph.world,new T.Vector3(ux,.12,uz).multiplyScalar(1.7),'ko')}catch(e){console.warn(e)}else if(p)ph.runover.strike(p,{x:m.x-ux,z:m.z-uz,ux,uz,v:2.2,half:.4});m.dazed=S.hour?4:4;S.emit('injured',{who:null,whom:m.id,x:m.x,z:m.z,loud:14})}
 const isDown=m=>!!B.actor(m)?.fall||!!B.lo.get(m)?.down
 const out_=m=>m.health<.32||m.fear>.82||m.fsm.state==='arrested'||m.gone||m.inside||m.inCar
 function*fight(m,foe,e){
  let t=0,rest=.4*random();m.fsm.to('fighting');foe.anger=min(1,foe.anger+.3);if(!foe.has('fight')&&!foe.voter&&!foe.roles.has('police')&&!out_(foe))foe.order({name:'fight',pri:7,run:()=>fight(foe,m,e)})
  try{while(t<40&&!F.stop){
   if(out_(m)){F.yields++;m.anger=.1;m.clip='surrender';yield*S.wait(.8);m.clip=null;m.feel({fear:.3});yield*S.go(m,S.away(m,foe,22),{pace:2.6,state:'fleeing',most:12});return}
   if(out_(foe)||dist(m,foe)>28){const n=S.list.filter(o=>o!==m&&!o.inside&&!o.gone&&!o.voter&&o.party&&o.party!==m.party&&!out_(o)&&dist(o,m)<26).sort((a,b)=>dist(a,m)-dist(b,m))[0];if(!n||m.anger<.25)return;foe=n;continue}
   if(isDown(m)){t+=yield;continue}
   if(isDown(foe)){m.anger=max(0,m.anger-.10);m.want=null;m.face=look(m,foe);m.clip='angry';const w=.6+random();yield*S.wait(w);t+=w;continue}
   const d=dist(m,foe);m.face=look(m,foe)
   if(d>1.05){const v=min(2.7,.8+d*.8);m.want={x:(foe.x-m.x)/d*v,z:(foe.z-m.z)/d*v,p:foe,free:true};t+=yield;continue}
   if(d<.62)m.want={x:-(foe.x-m.x)/d*.8,z:-(foe.z-m.z)/d*.8};else m.want=null
   rest-=yield;t+=.03;if(rest>0)continue
   // The blow, and what the other one makes of it.
   m.clip='jab';m.blow=.42;yield*S.wait(.20);F.blows++;const skill=foe.traits.courage*.35+foe.stamina*.25-(foe.clip==='sore'?.4:0),r=random(),ux=sin(m.face),uz=cos(m.face)
   if(dist(m,foe)<1.35){if(r<skill*.55){foe.clip='block';foe.shield=.4;F.blocks++;m.stamina=max(0,m.stamina-.03)}else if(r<skill){foe.want={x:-ux*2.4+uz*1.2,z:-uz*2.4-ux*1.2};F.dodges++}else{const k=.055+.05*m.traits.aggression;foe.health=max(.2,foe.health-k);foe.clip='sore';foe.want={x:ux*1.5,z:uz*1.5};foe.feel({fear:.10*(1.2-foe.traits.courage),anger:.12});G.c.a?.world?.once?.('hit'+(1+random()*3|0),{at:{x:foe.x,y:foe.y+1.3,z:foe.z},gain:.5,rate:.95+.1*random()});if(foe.health<.55&&random()<.38+m.traits.aggression*.2)down(foe,ux,uz);foe.remember('struck',{who:m.id,weight:.9,good:-1});foe.relate(m.id,{like:-.25,trust:-.2})}}
   m.stamina=max(0,m.stamina-.05);yield*S.wait(.28);m.clip='block';rest=.35+.9*random()+(1-m.stamina)*.8;t+=.5
  }}finally{m.clip=null;m.want=null;m.face=undefined;m.fsm.to('idle')}
 }
 // The police part them: the one that is worse is taken along.
 function*police(o,p,done){
  yield*S.go(o,p,{pace:3.1,stop:4,most:40});let t=0
  while(t<70){const l=S.list.filter(m=>m.has('fight')&&!m.inside&&dist(m,p)<30).sort((a,b)=>dist(a,o)-dist(b,o)),m=l[0];if(!m){const w=S.list.find(m=>m.wanted&&!m.inside&&!m.held&&dist(m,o)<40);if(w){yield*arrest(o,w);continue}break}
   yield*S.go(o,()=>({x:m.x+sin(look(m,o))*1.1,z:m.z+cos(look(m,o))*1.1,y:m.y}),{pace:3.1,stop:.7,most:10});o.clip='stop';o.face=look(o,m);out.shoutLine?.(o,'v8');m.drop('fight');m.feel({fear:.35});yield*S.wait(1.6);o.clip=null;t+=6;if(m.traits.aggression>.62&&!m.held)yield*arrest(o,m)}
  done?.()
 }
 function*arrest(o,m){
  if(m.held)return;m.held=true;F.arrests++;m.fsm.to('arrested');m.order({name:'arrested',pri:9,*run(){m.fsm.to('arrested');m.clip='surrender';m.face=look(m,o);while(!m.taken){m.fsm.to('arrested');if(m.led){const d=dist(m,o);m.want=d>1.0?{x:(o.x-m.x)/d*1.6,z:(o.z-m.z)/d*1.6,p:o,free:true}:null;m.clip=null}yield}m.inside=true;m.clip=null;yield*S.wait(m.sentence||260);m.inside=false;m.held=m.taken=m.led=m.wanted=false;m.x=102;m.z=98;m.health=1;m.anger=.2;m.fsm.to('idle')}})
  yield*S.go(o,()=>({x:m.x+sin(look(m,o))*.8,z:m.z+cos(look(m,o))*.8,y:m.y}),{pace:2.4,stop:.4,most:9});o.clip='help';yield*S.wait(1.3);o.clip=null;m.led=true;m.remember('arrested',{who:o.id,weight:1,good:-1});yield*S.go(o,{x:102,z:97.5,y:2},{pace:1.5,stop:1.2,most:90});m.taken=true
 }
 return Object.assign(F,{fight,police,arrest,down,isDown,stop:false})
}

// Nobody says the same thing over and over. Lines that mean the same stand
// together in a group; who has just used one, or hears it from his neighbour,
// takes another of them, and where none is left he keeps quiet. Cries of pain
// and fear and an answer to a salam are never swallowed.
import {fits} from './sense.js'
const {max}=Math,group=new Map(),CRY=/উফ|আহ্|উহ্|ও মা|মাগো|বাবা গো|বাঁচান|মাইরেন|পালা|ওয়ালাইকুম|আসসালাম|স্লামালিকুম|হ্যালো/
// Any nesting of lists and objects: each list of lines is a group.
export function register(x){
 if(Array.isArray(x)&&x.every(l=>typeof l==='string')){for(const l of x)if(!group.has(l))group.set(l,x)}
 else if(x&&typeof x==='object')for(const v of Object.values(x))register(v)
}
export function sayings(clock,voiced){
 const own=new Map(),any=new Map(),last=new Map()
 const mine=who=>own.get(who)||own.set(who,new Map()).get(who)
 const old=(who,l,t,a,b)=>t-(mine(who).get(l)??-1e9)<a||t-(any.get(l)??-1e9)<b
 function choose(who,kind,line){
  const t=clock(),cry=CRY.test(line);let l=line
  if(old(who,line,t,cry?45:240,cry?8:25)){
   let best=null,age=1e9
   for(const x of group.get(line)||[]){if(x===line||!fits(x)||!voiced(kind,x)||old(who,x,t,cry?20:240,cry?4:25))continue;const w=max(mine(who).get(x)??-1e9,any.get(x)??-1e9)+Math.random();if(w<age){age=w;best=x}}
   if(best)l=best;else if(!cry&&kind!=='pl'&&kind!=='me')return null
   else if(old(who,line,t,3,1.2))return null
  }
  return l
 }
 // Only what was really heard counts.
 function done(who,l){const t=clock(),m=mine(who);m.set(l,t);any.set(l,t);last.set(who,l);if(own.size>400)own.delete(own.keys().next().value)}
 return {choose,done,last:who=>last.get(who)}
}

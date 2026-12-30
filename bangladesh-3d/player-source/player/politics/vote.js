// What somebody votes. It is his own affair: where he has always stood, what he
// has heard, taken and lived through, whom of the two he thinks better of.
const {exp,random}=Math
// From -1, Karim for sure, to 1, the chairman for sure.
export function mindOf(m,E={}){
 let v=m.lean;const mo=m.opinion('motaleb'),ka=m.opinion('karim');v+=.7*(mo-ka)
 if(m.bought)v+=.25-.35*m.traits.honesty;const b=m.recall('bribe','motaleb');if(b&&b.good<0)v-=.45
 if(m.party==='tal')v+=1.4*m.loyalty;if(m.party==='ana')v-=1.4*m.loyalty
 if(E.told)v-=.12*m.traits.honesty*(E.ev||0);if(E.reported)v-=.05*(E.ev||0)
 return v
}
export const chance=(m,E)=>1/(1+exp(-4.2*mindOf(m,E)))
// Nobody knows beforehand, not even he: behind the cloth the hand may still change.
export const choice=(m,E,r=random)=>r()<.015?'none':r()<chance(m,E)?'tal':'ana'
// Whether he goes at all.
export const wish=(m,E,r=random)=>m.party||r()<.74+.16*Math.min(1,Math.abs(mindOf(m,E)))+.05*(m.stirred||0)
export const tally=t=>({tal:t.tal||0,ana:t.ana||0,none:t.none||0})

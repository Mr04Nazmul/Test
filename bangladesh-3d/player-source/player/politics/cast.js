// From what is written about somebody to one who lives here.
export function join(S,spec,P){
 const last=spec.schedule?.at(-1)?.at;let home=spec.home&&[spec.home[0],spec.home[1],spec.home[2]]
 if(!home){const p=P.at(!last||last==='sleep'||last==='gatekeeper'||last==='garage'?'servant':last,spec);home=[p.x,p.z,p.y]}
 const m=S.add({...spec,home,schedule:spec.schedule||[{from:0,what:'live',at:null}],roles:spec.roles||[]})
 m.star=spec.star||0;m.voter=!!spec.voter;m.lean=spec.lean??(spec.party==='tal'?.9:spec.party==='ana'?-.9:0);m.poor=spec.poor??.3;m.house=spec.house;m.y=home[2]
 return m
}

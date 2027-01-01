// A house and those who live in it: who they are to each other, one purse, and
// what there is to eat. Who earns brings it home; from the purse the food is
// bought in the morning and the children get their pocket money. Where there is
// nothing in the purse the plates stay half empty, and that is felt by all.
import {hash,clamp,feel,remember,relate} from './person.js'
const {min,max,abs,round}=Math
export const MEAL=12
export function house(id){
 const q=k=>hash(id+'~'+k)
 // Not everybody who lives there is ever seen: what those bring in, by the day.
 return {id,of:new Map(),purse:round(40+900*q('p')**2),pantry:2+round(8*q('f')),income:round(60+420*q('i')**1.5),day:-1,kin:null}
}
export function enter(h,w){if(h.of.get(w.id)===w)return;h.of.set(w.id,w);h.kin=null}
// The two grown people who go best together are man and wife; who is a good deal
// younger than they are is their child, who is a good deal older a parent.
function family(h){
 const l=[...h.of.values()].sort((a,b)=>a.id<b.id?-1:1),grown=l.filter(w=>w.who.age>=18);let pair=null,d=1e9
 for(const a of grown)if(!a.who.woman)for(const b of grown)if(b.who.woman){const gap=a.who.age-b.who.age,v=abs(gap-5)+(a.who.age<24||b.who.age<20?30:0);if(gap>-4&&gap<19&&v<d){d=v;pair=[a,b]}}
 const head=pair?.[0]||grown.filter(w=>!w.who.woman).sort((a,b)=>b.who.age-a.who.age)[0]||grown[0]||null,mid=pair?(pair[0].who.age+pair[1].who.age)/2:head?.who.age??40,rank=new Map()
 for(const w of l)rank.set(w.id,pair?.includes(w)||w===head?0:w.who.age<=mid-17?1:w.who.age>=mid+16?-1:0)
 return {pair:pair?.map(w=>w.id)||null,head:head?.id||null,rank}
}
const SAY={'-1':['mother','father'],'1':['daughter','son'],'0':['sister','brother']}
// What b is to a: 'wife', 'father', 'son', 'sister', 'grandmother' … or null.
export function kinship(h,a,b){
 if(!h||a===b||!h.of.has(a.id)||!h.of.has(b.id))return null
 const f=h.kin??=family(h),both=f.pair&&f.pair.includes(a.id)&&f.pair.includes(b.id);if(both)return b.who.woman?'wife':'husband'
 const d=f.rank.get(b.id)-f.rank.get(a.id),i=b.who.woman?0:1
 if(abs(d)===2)return d<0?['grandmother','grandfather'][i]:['granddaughter','grandson'][i]
 // An uncle of the children is the brother of their father.
 if(d===-1&&f.rank.get(a.id)===1&&!(f.pair?.includes(b.id)||b.id===f.head))return ['aunt','uncle'][i]
 if(d===1&&f.rank.get(b.id)===1&&!(f.pair?.includes(a.id)||a.id===f.head))return ['niece','nephew'][i]
 return SAY[d][i]
}
// How near the two are by blood, added to what they are to each other otherwise.
export const closeness=k=>!k?0:/wife|husband|mother|father$|son$|daughter$/.test(k)&&!/grand/.test(k)?.55:/sister|brother/.test(k)?.42:.38
// What he has earned he brings home, but for what he needs himself.
export function bring(h,w){if(w.sort==='child')return 0;const keep=35+110*(1-w.nature.thrift),v=max(0,round((w.money-keep)*(.45+.4*w.nature.kind)*(w.money>5000?.02:1)));w.money-=v;h.purse+=v;return v}
// Every morning: food for the day, and something for the children.
export function provide(h,day){
 if(h.day===day)return;h.day=day;h.purse+=h.income
 const n=max(2,h.of.size),want=max(0,n*3+2-h.pantry),can=min(want,Math.floor(h.purse/MEAL));h.pantry+=can;h.purse-=can*MEAL
 for(const w of h.of.values())if(w.sort==='child'&&w.money<25&&h.purse>60){const v=min(20,5+round(h.purse*.03));w.money+=v;h.purse-=v}
 h.purse=min(h.purse,60000);if(can<want*.5)for(const w of h.of.values())if(w.sort!=='child')feel(w,'hungry',.5)
}
// He sits down to eat at home. 1: enough for him; less: not enough for all.
export function serve(h,w){const v=h.pantry>=1?1:h.purse>=MEAL?(h.purse-=MEAL,h.pantry++,1):.35;h.pantry=max(0,h.pantry-(v<1?0:1));return v}
// Something was done to one of them: the others hear of it, and how it goes to
// their hearts depends on who he is to them.
export function tidings(h,w,kind,who,k=1){for(const o of h.of.values())if(o!==w){const c=closeness(kinship(h,o,w));feel(o,kind,k*(.4+c));remember(o,kind,{who:who??null});if(who)relate(o,who,-.25*(.4+c))}}
export const packed=h=>[round(h.purse),round(h.pantry),h.day]
export function unpacked(h,o){if(!Array.isArray(o)||!Number.isFinite(o[0]))return false;h.purse=clamp(o[0],0,60000);h.pantry=clamp(Number.isFinite(o[1])?o[1]:4,0,60);h.day=Number.isFinite(o[2])?o[2]:-1;return true}

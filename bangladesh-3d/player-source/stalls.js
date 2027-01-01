// Where people stand all day nothing grows: in front of and behind every stall at
// the school gate, and where somebody has spread his mat.
import {SELLERS} from './player/school/sellers.js'
import {at} from './player/school/plan.js'
import spots from './transport/motor/spots.json' with {type:'json'}
const {floor,hypot,max}=Math,all=SELLERS.map(v=>at(v.x,v.z))
// The stall itself, he who sells behind it and those who buy before it, and the way between two.
export function stall(x,z,pad=0){
 for(const [a,b] of all){const dx=(x-a)/(2.3+pad),dz=(z-b-.7)/(2.5+pad);if(dx*dx+dz*dz<1)return true}
 return false
}
// Mats come and go with the day; what was cleared for one stays clear.
const mats=new Map();let count=0
export const matsSoFar=()=>count
export function laid(x,z){
 const k=floor(x/8)*4096+floor(z/8),l=mats.get(k)||mats.set(k,[]).get(k);if(l.some(p=>hypot(p[0]-x,p[1]-z)<.3))return false
 l.push([x,z]);count++;return true
}
export function onMat(x,z,r){
 for(let i=floor((x-r)/8);i<=floor((x+r)/8);i++)for(let j=floor((z-r)/8);j<=floor((z+r)/8);j++)for(const p of mats.get(i*4096+j)||[])if(hypot(p[0]-x,p[1]-z)<r)return true
 return false
}

// Whatever is built or laid without a plot of its own in the plan: the police
// station, the farmers' yards, the forecourt of the manor, a hut on a hill, and
// every place where a vehicle stands. Nothing may be sown there, neither grass
// nor bush nor tree: clearance() in nature.js asks here for everything that grows.
const SIDE=16,floors=new Map(),{abs,cos,sin}=Math
export function pave(x,z,w,d,a=0,round=false){
 const o={x,z,w:w/2,d:d/2,c:cos(a),s:sin(a),round},r=round?w/2:hypot(w,d)/2
 for(let i=floor((x-r)/SIDE);i<=floor((x+r)/SIDE);i++)for(let j=floor((z-r)/SIDE);j<=floor((z+r)/SIDE);j++){const k=i*4096+j;(floors.get(k)||floors.set(k,[]).get(k)).push(o)}
}
export function paved(x,z){
 const l=floors.get(floor(x/SIDE)*4096+floor(z/SIDE));if(l)for(const o of l){const a=x-o.x,b=z-o.z;if(o.round?a*a+b*b<o.w*o.w:abs(a*o.c-b*o.s)<o.w&&abs(a*o.s+b*o.c)<o.d)return true}
 return false
}
const box=(x0,z0,x1,z1)=>pave((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0)
box(93.3,77.3,110.3,96.9);box(98.6,96.5,105.4,104)        // the police station, and the way in from the road
box(85.5,-223,132,-216.5)                                  // before the manor
box(994.9,-1305.1,1004.6,-1295.4);box(1010.9,-1068.2,1014.1,-1066.8)
box(-1.6,-4,1.2,2.6)
for(const [x0,z0,x1,z1] of [[263.5,-212.6,272,-205.9],[306.5,-212.6,314.6,-205.9],[276,325,284.6,330.6],[317,325,323.6,330.6],[244,-1243.6,253.6,-1237],[293.5,-1243.6,302.6,-1237]])box(x0,z0,x1,z1)
for(const [kind,,x,z] of spots)pave(x,z,/cng|easybike|family|porag/.test(kind)?4.2:2.7,0,0,true)

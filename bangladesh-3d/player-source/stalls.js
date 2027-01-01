// Where people stand all day nothing grows: in front of and behind every stall at
// the school gate, and where somebody has spread his mat.
import {SELLERS} from './player/school/sellers.js'
import {at} from './player/school/plan.js'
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

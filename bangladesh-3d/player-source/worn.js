// Where the children play every day no grass grows: how trodden the ground is,
// 0 to 1, by the same places the day of the school sends them to.
import places from './playgrounds.json' with {type:'json'}
const {hypot,floor,max,min,abs}=Math,cells=new Map(),fade=(d,a,b)=>max(0,min(1,(b-d)/(b-a)))
for(const p of places){
 const R=p.edge?hypot(p.edge[0]-p.at[0],p.edge[1]-p.at[1])+4.5:(p.r||3)+1.6
 for(let i=floor((p.at[0]-R)/8);i<=floor((p.at[0]+R)/8);i++)for(let j=floor((p.at[1]-R)/8);j<=floor((p.at[1]+R)/8);j++){const k=i+'/'+j;(cells.get(k)||cells.set(k,[]).get(k)).push(p)}
}
export function worn(x,z){
 let w=0;for(const p of cells.get(floor(x/8)+'/'+floor(z/8))||[]){
  const dx=x-p.at[0],dz=z-p.at[1]
  if(p.edge){const u=p.edge[0]-p.at[0],v=p.edge[1]-p.at[1],L=hypot(u,v),s=(dx*u+dz*v)/L,l=abs(dx*v-dz*u)/L;w=max(w,fade(l,2.3,3.3)*fade(max(-s-.6,s-L-3),0,1))}
  else w=max(w,p.kind==='wide'?fade(hypot(dx,dz),p.r-.1,p.r+1.3):fade(hypot(dx,dz),2.9,4.2))
 }
 return w
}
export const barren=(x,z)=>worn(x,z)>.55+.45*Math.sin(x*37.1+z*91.7)

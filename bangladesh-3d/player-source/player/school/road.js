// How high the surface of a road lies where no collision shapes are loaded.
import layout from '../../layout.json'
import alignments from '../../alignments.json'
const cells=new Map(),{floor,min,max,hypot}=Math
for(const r of layout.roads){const p=alignments[r.id]||r.points,y=2.081+r.width*.008-.01;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],s={x:a[0],z:a[1],dx:b[0]-a[0],dz:b[1]-a[1],w:r.width/2,y};s.l=s.dx**2+s.dz**2||1
 const w=s.w+1;for(let x=floor((min(a[0],b[0])-w)/16);x<=floor((max(a[0],b[0])+w)/16);x++)for(let z=floor((min(a[1],b[1])-w)/16);z<=floor((max(a[1],b[1])+w)/16);z++){const k=x*4096+z;(cells.get(k)||cells.set(k,[]).get(k)).push(s)}}}
export function roadLevel(x,z){let y=-9;for(const s of cells.get(floor(x/16)*4096+floor(z/16))||[]){const t=max(0,min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.l));if(hypot(x-s.x-s.dx*t,z-s.z-s.dz*t)<s.w)y=max(y,s.y)}return y}

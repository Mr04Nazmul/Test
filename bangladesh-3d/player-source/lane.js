// A road out in the country, laid along the points of outskirts.json with the same
// cross-section as the roads of the village (delta_roads.py): a slightly rounded
// surface and two shoulders that go down into the ground.
import * as T from 'three'
const {sin,cos,abs,max,hypot}=Math,PIECE=16
export function lane(scene,r,mat,index){
 const p=r.points,w=r.width,top=2.081+w*.008+index*.0002,rows=[]
 let dist=0
 for(let j=0;j<p.length;j++){
  const a=p[max(0,j-1)],b=p[Math.min(p.length-1,j+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,sx=-(b[1]-a[1])/l,sz=(b[0]-a[0])/l
  // Three rows to a step, so that a bend stays round.
  const n=j<p.length-1?3:1
  for(let k=0;k<n;k++){
   const q=p[j+1]||p[j],t=k/n,c=p[j+2]||q,l2=hypot(c[0]-p[j][0],c[1]-p[j][1])||1
   const ux=sx+(-(c[1]-p[j][1])/l2-sx)*t,uz=sz+((c[0]-p[j][0])/l2-sz)*t,m=hypot(ux,uz)||1
   rows.push([p[j][0]+(q[0]-p[j][0])*t,p[j][1]+(q[1]-p[j][1])*t,ux/m,uz/m,dist+hypot(q[0]-p[j][0],q[1]-p[j][1])*t])
  }
  if(p[j+1])dist+=hypot(p[j+1][0]-p[j][0],p[j+1][1]-p[j][1])
 }
 for(let s=0;s<rows.length-1;s+=PIECE){
  const part=rows.slice(s,s+PIECE+1),pos=[],uv=[],side=[],nor=[],idx=[]
  part.forEach(([x,z,ux,uz,d],j)=>{
   for(let i=0;i<9;i++){
    const u=i/4-1,out=max(0,(abs(u)-.75)*4),e=w*u*.5+out*.22*(u>0?1:-1)
    const y=out?1.925:top-.017*u*u+.009*sin(d*1.12+u)*cos(d*.39)-(i===2||i===6?.009:0)
    pos.push(x+ux*e,y,z+uz*e);uv.push(i*w/24,d/3);side.push(u);nor.push(ux*u*.12,1,uz*u*.12)
    if(i&&j){const k=j*9+i;idx.push(k-10,k-1,k,k-10,k,k-9)}
   }
  })
  // Whichever way the row runs, the surface has to look up.
  const v=k=>pos.slice(k*3,k*3+3),[a,b,c]=[v(idx[0]),v(idx[1]),v(idx[2])]
  if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]]
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['verge',side,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.setIndex(idx);g.normalizeNormals()
  const o=new T.Mesh(g,mat);o.name='road';o.userData.siteID=r.id;o.userData.preserve=true;o.receiveShadow=true;scene.add(o)
 }
}

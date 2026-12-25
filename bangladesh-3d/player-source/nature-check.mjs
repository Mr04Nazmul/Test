import {rise} from './nature.js'
import layout from './layout.json' with {type:'json'}
import {sites,roads,bridges,fields} from './land.js'

let checked=0,peak=0
function test(x,z,id){
 checked++
 if(rise(x,z)>.01)throw Error(JSON.stringify({id,x,z,height:rise(x,z)}))
}
for(let b of [...sites,...layout.buildings]){
 const a=b.a??b.rotation*Math.PI/180,w=b.w??b.width,d=b.d??b.depth
 for(let i=-w/2;i<=w/2;i++)for(let j=-d/2;j<=d/2;j++)test(b.x+i*Math.cos(a)+j*Math.sin(a),b.z-i*Math.sin(a)+j*Math.cos(a),b.id)
}
for(let r of [...roads,...bridges,...layout.buildings.map(b=>({points:b.access,width:2})),...sites.map(b=>({points:b.access,width:2}))]){
 for(let i=1;i<r.points.length;i++){
  const [x,z]=r.points[i-1],dx=r.points[i][0]-x,dz=r.points[i][1]-z,n=Math.hypot(dx,dz)
  for(let j=0;j<=n;j+=.5)for(let d of [0,-.5*r.width,.5*r.width])test(x+(j*dx+d*dz)/n,z+(j*dz-d*dx)/n,r.id)
 }
}
for(let [x,z,u,v] of fields)for(let a=x;a<u;a++)for(let b=z;b<v;b++)test(a,b,'field')
for(let i=-1000;i<=1000;i+=2)for(let j=-1000;j<-350;j+=2)peak=Math.max(peak,rise(i,j))
console.log({checked,peak})

// The clothes for prayer: panjabi, lungi and tupi, which the old man wears
// already. Everybody else gets them by putting his own head on that body; so
// there is no other model to be loaded for it.
import * as T from 'three'
import {skinnedLips} from '../lips.js'
import {headLips} from '../school/students.js'
const V=T.Vector3,{max,min,hypot,abs}=Math
const find=(scene,name)=>{let m;scene.traverse(o=>{if(o.isMesh&&o.name===name)m=o});return m}
const bare=n=>n.replace(/^mixamorig[:_]?/,'')
// Where a bone sits, as the points of the mesh are measured.
function joint(mesh,name){const i=mesh.skeleton.bones.findIndex(b=>bare(b.name)===name),m=mesh.skeleton.boneInverses[i].clone().multiply(mesh.bindMatrix).invert();return new V().setFromMatrixPosition(m)}
function strong(g,i){let w=-1,b=0;for(let k=0;k<4;k++){const x=g.attributes.skinWeight.getComponent(i,k);if(x>w){w=x;b=g.attributes.skinIndex.getComponent(i,k)}}return b}
const HEAD=['Head','HeadTop_End','headfront'],top=(index,b)=>HEAD.some(n=>index[n]===b)
// Only the triangles for which `keep` holds.
function part(g,keep){
 const ix=g.index,out=[];for(let i=0;i<ix.count;i+=3){const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];if(keep(t))out.push(...t)}
 const n=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))n.setAttribute(k,a);n.setIndex(out);return n
}
const headless=(g,index)=>part(g,t=>!t.every(i=>top(index,strong(g,i))))
// Somebody's head, moved over to the neck of the one who lends his clothes.
function transplant(mesh,skin,body,index,scale){
 const g=mesh.geometry,own={};skin.skeleton.bones.forEach((b,i)=>{own[bare(b.name)]=i})
 const has=g.attributes.skinIndex&&g.attributes.skinWeight,from=joint(skin,'Head'),to=joint(body,'Head'),neck=joint(body,'Neck')
 const src=has?part(g,t=>t.some(i=>[...HEAD,'Neck'].some(n=>own[n]===strong(g,i)))):g
 // Only the points in use, with the bones of the new body.
 const used=new Map(),I=[],P=[],N=[],U=[],B=[],W=[],L=[],lip=g.attributes.lip,v=new V(),ix=src.index,low=neck.y-.03,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv
 for(let i=0;i<ix.count;i++){const j=ix.getX(i);if(!used.has(j)){used.set(j,used.size)
   v.fromBufferAttribute(p,j).sub(from).multiplyScalar(scale).add(to);const w=T.MathUtils.smoothstep(v.y,low,to.y+.03)
   P.push(v.x,v.y,v.z);N.push(n.getX(j),n.getY(j),n.getZ(j));U.push(u.getX(j),u.getY(j));if(lip)L.push(lip.getX(j),lip.getY(j),lip.getZ(j),0);B.push(index.Head,index.Neck,0,0);W.push(w,1-w,0,0)}I.push(used.get(j))}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('uv',new T.Float32BufferAttribute(U,2));o.setAttribute('skinIndex',new T.Uint16BufferAttribute(B,4));o.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));if(lip)o.setAttribute('lip',new T.Float32BufferAttribute(L,4));o.setIndex(I);return o
}
// How far each point of a face belongs to the beard: from ear to ear below the
// mouth, as measured from the crown and the tip of the nose.
function chin(g){
 const p=g.attributes.position,out=new Float32Array(p.count),v=new V(),used=[...new Set(g.index.array)];let y=-9,z=-9,x=0,tip=0;for(const i of used)y=max(y,p.getY(i));for(const i of used){v.fromBufferAttribute(p,i);if(v.y>y-.27&&v.y<y-.09&&v.z>z){z=v.z;x=v.x;tip=v.y}}
 const mouth=tip-.040,S=T.MathUtils.smoothstep;for(const i of used){v.fromBufferAttribute(p,i);const dx=abs(v.x-x),side=S(dx,.022,.05),top=mouth-.012+.055*side*side;out[i]=S(v.z,z-.125,z-.085)*(1-S(v.y,top-.012,top+.012))*S(v.y,mouth-.085,mouth-.055)}
 g.setAttribute('chin',new T.BufferAttribute(out,1))
}
// A knitted cap that fits this head.
function tupi(g,at,index){
 const p=g.attributes.position,v=new V();let y=-9;for(let i=0;i<p.count;i++)y=max(y,p.getY(i))
 const rim=y-.082;let x0=9,x1=-9,z0=9,z1=-9;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.y<rim-.012||v.y>y-.03)continue;x0=min(x0,v.x);x1=max(x1,v.x);z0=min(z0,v.z);z1=max(z1,v.z)}
 const rx=(x1-x0)/2+.006,rz=(z1-z0)/2+.006,cx=(x0+x1)/2,cz=(z0+z1)/2,P=[],I=[],B=[],W=[],U=[],n=20
 const rows=[[1.0,.010],[1.004,.028],[.995,.046],[.955,.062],[.85,.078],[.62,.089],[.3,.094],[0,.095]]
 rows.forEach(([r,h],j)=>{for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,z=cz+Math.sin(a)*rz*r;P.push(cx+Math.cos(a)*rx*r,rim+h+(z-cz)*.10,z);U.push(i/n,j/7);B.push(index.Head,0,0,0);W.push(1,0,0,0)}})
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,b,a+1,b,b+1,a+1)}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('uv',new T.Float32BufferAttribute(U,2));o.setAttribute('skinIndex',new T.Uint16BufferAttribute(B,4));o.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));o.setIndex(I);o.computeVertexNormals();return o
}
let knit=null
function wool(){if(knit)return knit;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);x.fillStyle='#b9b9b4';for(let j=0;j<8;j++)for(let i=0;i<8;i++)if((i+j)%2){x.beginPath();x.arc(i*8+4,j*8+4,2,0,7);x.fill()}
 knit=new T.CanvasTexture(c);knit.wrapS=knit.wrapT=T.RepeatWrapping;knit.repeat.set(9,3);knit.colorSpace=T.SRGBColorSpace;return knit}
// `heads`: {name: {scene, mesh, lod, skin, scale}}. Gives what draws one of them.
export function wardrobe(draw,lender,lib,heads,limit){
 const body=['a2','a3'].map(n=>find(lender,n)),index=lib.index,white=new T.Color(1,1,1)
 const coat=body.map((m,i)=>draw.batch(headless(m.geometry,index),m.material.map,lib,limit,'outfit',{shadow:!i,own:'lungi',bare:['LeftFoot','LeftToeBase','LeftToe_End','RightFoot','RightToeBase','RightToe_End'].map(n=>index[n])}))
 const step={}
 const wear={};for(const [n,h] of Object.entries(heads)){
  // One metre upwards on each head, for the jaw.
  const own=n==='03',down=['2','3'].map((l,i)=>{if(i)return null;const m=find(h.scene,h.mesh+l);if(h.kid){headLips(m.geometry,'boy');return new V(0,h.scale||1,0)}return skinnedLips(m)?.multiplyScalar(own?1:h.scale||1)})
  const geo=['2','3'].map((l,i)=>{const m=find(h.scene,h.mesh+l);return own?part(body[i].geometry,t=>t.some(j=>top(index,strong(body[i].geometry,j)))):transplant(m,h.skin||m,body[i],index,h.scale||1)});if(!h.kid)geo.forEach(chin)
  wear[n]={head:geo.map((g,i)=>{const m=find(h.scene,h.mesh+['2','3'][i]);return draw.batch(g,m.material.map,lib,h.limit||limit,h.kid?'skin':'outfit',{shadow:!i,...(down[i]?{drop:down[i],face:h.kid?n:String(+n)}:{}),...(h.kid?{low:'.07',high:'.17'}:{own:'beard'})})}),cap:draw.batch(tupi(own?part(body[0].geometry,t=>t.every(j=>top(index,strong(body[0].geometry,j)))):geo[0],0,index),wool(),lib,h.limit||limit,'knit',{shadow:false})}
 }
 return {put(name,m,f,l,{cloth,skin,cap,face,hair,bare,low,beard}){const w=wear[name];step.a=f.a;step.b=f.b;step.w=f.w;step.lip=bare?1:0;coat[l].put(m,step,cloth,skin,low);w.head[l].put(m,f,face||white,hair||white,beard);if(cap)w.cap.put(m,f,cap,white)}}
}

// Putting things together: many parts of one material become one mesh, each part
// may be solid, and everything is given in the measures of the place it stands at.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,Y=new V(0,1,0),{sin,cos,max,PI}=Math
const picture=(w,h,f,repeat)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
export {picture}
let kinds
// A few materials for all of it: shared, coloured by the part.
export function matter(){
 if(kinds)return kinds
 const noise=(a,b,n)=>(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=b(i);g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3)}}
 const wall=picture(256,256,noise('#fff',()=>`rgba(${Math.random()<.5?'60,50,40':'255,255,255'},${.02+.05*Math.random()})`,5200),true)
 const tile=picture(256,256,(g,w,h)=>{noise('#fff',()=>`rgba(90,80,70,${.03*Math.random()})`,3000)(g,w,h);g.strokeStyle='rgba(120,112,104,.55)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke()}},true)
 const weave=picture(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=2)for(let j=0;j<h;j+=2){g.fillStyle=`rgba(0,0,0,${((i+j)%4?.05:.13)+Math.random()*.05})`;g.fillRect(i,j,2,2)}},true)
 const grain=picture(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<170;i++){g.strokeStyle=`rgba(40,20,5,${.05+.13*Math.random()})`;g.lineWidth=.5+Math.random()*2;const y=Math.random()*h;g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=16)g.lineTo(x,y+3*sin(x*.03+i));g.stroke()}},true)
 const m=(o)=>new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.85,...o})
 return kinds={wall:m({map:wall,roughness:.92}),tile:m({map:tile,roughness:.38}),cloth:m({map:weave,roughness:.95}),wood:m({map:grain,roughness:.52}),plain:m({roughness:.6}),metal:m({roughness:.36,metalness:.75}),shine:m({roughness:.16}),glass:m({roughness:.08,transparent:true,opacity:.38,depthWrite:false}),glow:new T.MeshStandardMaterial({color:0xfff1cf,emissive:0xffe2a8,emissiveIntensity:0,roughness:.4})}
}
const SCALE={wall:.45,tile:.42,cloth:1.6,wood:.9,plain:1,metal:1,shine:1,glass:1,glow:1}
// `at`: [x, z, turn, height] in the world.
export function site([X,Z,A=0,H=2],solids){
 const parts={},c=cos(A),s=sin(A),world=(x,z,y=0)=>new V(X+x*c+z*s,H+y,Z-x*s+z*c),local=(x,z)=>[(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c],turn=new Q().setFromAxisAngle(Y,A),col=new T.Color(),tall=new M()
 const o={world,local,a:A,parts,
  geometry(kind,g,color=0xffffff,m){
   g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv1');g.deleteAttribute('uv2')
   if(m)g.applyMatrix4(m);const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2),k=new Float32Array(p.count*3),f=SCALE[kind]||1;col.set(color)
   // Wrapped as it lies in the world, whatever the size of the part.
   for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));let a,b;if(y>x&&y>z){a=p.getX(i);b=p.getZ(i)}else if(x>z){a=p.getZ(i);b=p.getY(i)}else{a=p.getX(i);b=p.getY(i)}u[i*2]=a*f;u[i*2+1]=b*f;k[i*3]=col.r;k[i*3+1]=col.g;k[i*3+2]=col.b}
   g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(k,3));(parts[kind]??=[]).push(g);return g
  },
  // Middle of the foot at x, y, z.
  box(kind,x,y,z,w,h,d,color,{yaw=0,round=0,solid=true,tilt=0,type='concrete',far=true,roll=0}={}){
   const g=round?new RoundedBoxGeometry(w,h,d,2,Math.min(round,w/2.01,h/2.01,d/2.01)):new T.BoxGeometry(w,h,d),q=new Q().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ'))
   o.geometry(kind,g,color,tall.compose(new V(x,y+h/2,z),q,new V(1,1,1)))
   if(solid)solids.push({pos:world(x,z,y+h/2),size:new V(w,h,d),q:turn.clone().multiply(q),type})
  },
  tube(kind,x,y,z,r,h,color,{r2=r,n=12,yaw=0,tilt=0,roll=0,solid=false}={}){o.geometry(kind,new T.CylinderGeometry(r2,r,h,n),color,tall.compose(new V(x,y+h/2,z),new Q().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ')),new V(1,1,1)));if(solid)solids.push({pos:world(x,z,y+h/2),size:new V(r*1.8,h,r*1.8),q:turn.clone(),type:'concrete'})},
  solid(x,y,z,w,h,d,type='concrete'){solids.push({pos:world(x,z,y+h/2),size:new V(w,h,d),q:turn.clone(),type})},
  // From one corner to another, with openings [from, to, sill, top].
  wall(kind,x0,z0,x1,z1,{y=0,h=3,w=.16,color=0xffffff,open=[]}={}){
   const l=Math.hypot(x1-x0,z1-z0),yaw=Math.atan2(-(z1-z0),x1-x0),at=(a,b,s,t)=>{if(b-a<.01||t-s<.01)return;const m=(a+b)/2/l;o.box(kind,x0+(x1-x0)*m,y+s,z0+(z1-z0)*m,b-a,t-s,w,color,{yaw})};let d=0
   for(const [a,b,s,t] of [...open].sort((p,q)=>p[0]-q[0])){at(d,a,0,h);at(a,b,0,s);at(a,b,t,h);d=b}at(d,l,0,h)
  },
  // The finished thing, one mesh to a material.
  done(name,{shadow=true}={}){const g=new T.Group();g.name=name;g.position.set(X,H,Z);g.rotation.y=A;const K=matter();for(const [k,l] of Object.entries(parts)){const m=new T.Mesh(mergeGeometries(l),K[k]);m.name=name+'/'+k;m.castShadow=shadow&&!/glass|glow/.test(k);m.receiveShadow=true;m.userData.preserve=true;g.add(m)}g.updateMatrixWorld(true);return g},
 }
 return o
}
// ---- writing --------------------------------------------------------------------
let face;export const font=()=>face??=(async()=>{try{const f=new FontFace('Bangla','url(./politics/bangla.woff2)');await f.load();document.fonts.add(f)}catch(e){console.warn('No lettering',e)}})()
export const letters=(g,text,x,y,size,color,most,align='center',stroke)=>{g.font=`700 ${size}px Bangla,'Hind Siliguri','Noto Sans Bengali',sans-serif`;let w=g.measureText(text).width;if(most&&w>most){size*=most/w;g.font=`700 ${size}px Bangla,'Hind Siliguri','Noto Sans Bengali',sans-serif`}g.textAlign=align;g.textBaseline='middle';if(stroke){g.strokeStyle=stroke;g.lineWidth=size*.14;g.lineJoin='round';g.strokeText(text,x,y)}g.fillStyle=color;g.fillText(text,x,y);return size}

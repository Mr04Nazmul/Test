// The lighter bodies of the five grown ones (a2, a3), drawn from the full ones
// (village-NN.glb) with the face left whole. The full ones
// are made of loose pieces that only lie close together, so thinning them out opens
// gaps through which the dark of the back of the head shows: node people-tools/far.mjs 02 04 …
import fs from 'fs'
import {MeshoptSimplifier as S,MeshoptEncoder as E} from 'meshoptimizer'
await S.ready;await E.ready
const at=new URL('../public/characters/',import.meta.url),read=f=>{const b=fs.readFileSync(new URL(f,at)),n=b.readUInt32LE(12);return {j:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
for(const id of process.argv.slice(2)){
 const src=read(`village-${id}.glb`),far=read(`school/adult-${id}.glb`),names=g=>g.j.skins[0].joints.map(i=>g.j.nodes[i].name).join()
 if(names(src)!==names(far))throw Error('other bones '+id)
 const p=src.j.meshes[0].primitives[0],get=(i,C,k)=>{const a=src.j.accessors[i],v=src.j.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0);return new C(src.bin.buffer.slice(src.bin.byteOffset+o,src.bin.byteOffset+o+a.count*k*C.BYTES_PER_ELEMENT))}
 const A=p.attributes,P=get(A.POSITION,Float32Array,3),N=get(A.NORMAL,Float32Array,3),U=get(A.TEXCOORD_0,Float32Array,2),J=get(A.JOINTS_0,Uint8Array,4),W=get(A.WEIGHTS_0,Float32Array,4),I=new Uint32Array(get(p.indices,Uint16Array,1)),n=P.length/3
 // Points that lie on one another are made to do so to the last bit, with one
 // normal and the same bones, so that nothing can come apart there.
 const seen=new Map(),twin=new Uint32Array(n);for(let i=0;i<n;i++){const k=[0,1,2].map(c=>Math.round(P[i*3+c]*2e4)).join();const o=seen.get(k)??i;seen.set(k,o);twin[i]=o;for(let c=0;c<3;c++)P[i*3+c]=P[o*3+c];for(let c=0;c<4;c++){J[i*4+c]=J[o*4+c];W[i*4+c]=W[o*4+c]}}
 const attrs=new Float32Array(n*5);for(let i=0;i<n;i++){attrs.set(N.subarray(i*3,i*3+3),i*5);attrs.set(U.subarray(i*2,i*2+2),i*5+3)}
 // Corners that agree in all things are one corner.
 const same=new Map(),R=I.map(i=>{const k=twin[i]+','+U[i*2].toFixed(5)+','+U[i*2+1].toFixed(5);if(!same.has(k))same.set(k,i);return same.get(k)}).filter((x,i,a)=>{const t=i-i%3;return a[t]!==a[t+1]&&a[t+1]!==a[t+2]&&a[t]!==a[t+2]})
 const views=[],accs=[],keep=new Set(far.j.meshes.flatMap(m=>m.primitives.flatMap(q=>[...Object.values(q.attributes),q.indices]))),put=(o,count,stride,mode,acc,target)=>{const d=E.encodeGltfBuffer(new Uint8Array(o.buffer,o.byteOffset,o.byteLength),count,stride,mode);views.push({d,raw:o.byteLength,count,stride,mode,target});accs.push(acc);return accs.length-1}
 // The face: what belongs to the head, below the crown and towards the front.
 const bones=src.j.skins[0].joints.map(i=>/Head|head/.test(src.j.nodes[i].name)),isHead=i=>{let b=0;for(let c=1;c<4;c++)if(W[i*4+c]>W[i*4+b])b=c;return bones[J[i*4+b]]};let top=-9,nose=-9;for(let i=0;i<n;i++){top=Math.max(top,P[i*3+1]);if(isHead(i))nose=Math.max(nose,P[i*3+2])}
 const front=i=>isHead(i)&&P[i*3+1]>top-.30&&P[i*3+2]>nose-.13,F=[],B=[];for(let t=0;t<R.length;t+=3){const l=[R[t],R[t+1],R[t+2]];(l.some(front)?F:B).push(...l)}
 // The rim of every piece reaches a little way under its neighbour, which closes
 // what gap there is between them.
 const spread=parts=>{const Q=P.slice();for(const [ix,by] of parts){const edge=new Map(),V=(a,b)=>[0,1,2].map(c=>P[a*3+c]-P[b*3+c]),X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],L=a=>Math.hypot(...a)||1
  for(let t=0;t<ix.length;t+=3)for(let c=0;c<3;c++){const a=twin[ix[t+c]],b=twin[ix[t+(c+1)%3]],k=a<b?a+'_'+b:b+'_'+a;edge.set(k,edge.has(k)?null:[a,b,twin[ix[t+(c+2)%3]]])}
  const go=new Map();for(const e of edge.values()){if(!e)continue;const [a,b,o]=e,u=V(b,a),n=X(u,V(o,a));let d=X(u,n);const l=L(d);d=d.map(x=>x/l);if(d[0]*V(o,a)[0]+d[1]*V(o,a)[1]+d[2]*V(o,a)[2]>0)d=d.map(x=>-x);for(const q of [a,b]){const g=go.get(q)||go.set(q,[0,0,0]).get(q);for(let c=0;c<3;c++)g[c]+=d[c]}}
  for(const i of new Set(ix)){const g=go.get(twin[i]);if(!g)continue;const l=L(g);if(l>.2)for(let c=0;c<3;c++)Q[i*3+c]=P[i*3+c]+g[c]/l*by}}return Q}
 const meshes=[]
 for(const [name,most] of [['a2',5900],['a3',2100]]){
  const near=name==='a2',weigh=near?[.06,.06,.06,.6,.6]:[.03,.03,.03,.2,.2],face=near?F:S.simplifyWithAttributes(new Uint32Array(F),P,3,attrs,5,weigh,null,Math.floor(F.length/6)*3,.004,['ErrorAbsolute'])[0],[rest,err]=S.simplifyWithAttributes(new Uint32Array(B),P,3,attrs,5,weigh,null,most*3,1,[]),ix=[...face,...rest]
  const Q=spread([[face,near?.0014:.0026],[rest,near?.0016:.0045]])
  const [map,count]=E.reorderMesh(new Uint32Array(ix),true,true),I2=new Uint16Array(ix.length);for(let i=0;i<ix.length;i++)I2[i]=map[ix[i]]
  const p2=new Float32Array(count*3),n2=new Int16Array(count*4),u2=new Uint16Array(count*2),j2=new Uint8Array(count*4),w2=new Uint8Array(count*4),lo=[9,9,9],hi=[-9,-9,-9]
  for(let i=0;i<n;i++){const o=map[i];if(o===0xffffffff)continue;for(let c=0;c<3;c++){const v=Q[i*3+c];p2[o*3+c]=v;lo[c]=Math.min(lo[c],p2[o*3+c]);hi[c]=Math.max(hi[c],p2[o*3+c]);n2[o*4+c]=Math.round(N[i*3+c]*32767)}
   u2[o*2]=Math.round(Math.min(1,Math.max(0,U[i*2]))*65535);u2[o*2+1]=Math.round(Math.min(1,Math.max(0,U[i*2+1]))*65535)
   const w=[0,1,2,3].map(c=>W[i*4+c]),s=w.reduce((a,b)=>a+b)||1,q=w.map(x=>Math.round(x/s*255));q[q.indexOf(Math.max(...q))]+=255-q.reduce((a,b)=>a+b);for(let c=0;c<4;c++){j2[o*4+c]=q[c]?J[i*4+c]:0;w2[o*4+c]=q[c]}}
  const v=(o,s,a)=>put(o,count,s,'ATTRIBUTES',{count,...a},34962)
  const at_={POSITION:v(p2,12,{componentType:5126,type:'VEC3',min:lo,max:hi}),NORMAL:v(n2,8,{componentType:5122,type:'VEC3',normalized:true}),TEXCOORD_0:v(u2,4,{componentType:5123,type:'VEC2',normalized:true}),JOINTS_0:v(j2,4,{componentType:5121,type:'VEC4'}),WEIGHTS_0:v(w2,4,{componentType:5121,type:'VEC4',normalized:true})}
  const indices=put(I2,I2.length,2,'TRIANGLES',{count:I2.length,componentType:5123,type:'SCALAR'},34963);meshes.push({name,at_,indices});console.log(id,name,'triangles',ix.length/3,'points',count,'face',face.length/3,'error',err.toFixed(4))
 }
 // Everything else in the file stays as it was.
 const j=far.j,bin=[];let size=0,raw=0;const chunk=d=>{const o=size;bin.push(Buffer.from(d));size+=d.length;const pad=(4-size%4)%4;if(pad){bin.push(Buffer.alloc(pad));size+=pad}return o}
 const oldA=j.accessors,oldV=j.bufferViews,used=[],vmap=new Map(),move=i=>{if(vmap.has(i))return vmap.get(i);const v=structuredClone(oldV[i]),m=v.extensions?.EXT_meshopt_compression;if(m){m.byteOffset=chunk(far.bin.subarray(m.byteOffset||0,(m.byteOffset||0)+m.byteLength));v.byteOffset=raw;raw+=v.byteLength+(4-v.byteLength%4)%4}else v.byteOffset=chunk(far.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));used.push(v);vmap.set(i,used.length-1);return used.length-1}
 const amap=new Map(),newA=[];oldA.forEach((a,i)=>{if(keep.has(i))return;amap.set(i,newA.length);newA.push({...a,bufferView:a.bufferView===undefined?undefined:move(a.bufferView)})})
 for(const im of j.images)im.bufferView=move(im.bufferView)
 const base=newA.length;views.forEach((v,k)=>{used.push({buffer:1,byteOffset:raw,byteLength:v.raw,target:v.target,...(v.mode==='ATTRIBUTES'?{byteStride:v.stride}:{}),extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:chunk(v.d),byteLength:v.d.length,mode:v.mode,byteStride:v.stride,count:v.count}}});raw+=v.raw+(4-v.raw%4)%4;newA.push({...accs[k],bufferView:used.length-1})})
 for(const m of j.meshes){const q=meshes.find(x=>x.name===m.name);m.primitives[0].attributes=Object.fromEntries(Object.entries(q.at_).map(([k,i])=>[k,base+i]));m.primitives[0].indices=base+q.indices}
 for(const s of j.skins)if(s.inverseBindMatrices!==undefined)s.inverseBindMatrices=amap.get(s.inverseBindMatrices)
 for(const a of j.animations||[])for(const s of a.samplers){s.input=amap.get(s.input);s.output=amap.get(s.output)}
 j.accessors=newA;j.bufferViews=used;j.buffers=[{byteLength:size},{byteLength:raw,extensions:{EXT_meshopt_compression:{fallback:true}}}]
 let t=Buffer.from(JSON.stringify(j));t=Buffer.concat([t,Buffer.alloc((4-t.length%4)%4,32)]);const h=Buffer.alloc(20),b=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+t.length+size,8);h.writeUInt32LE(t.length,12);h.write('JSON',16);b.writeUInt32LE(size);b.write('BIN\0',4)
 fs.writeFileSync(new URL(`school/adult-${id}.glb`,at),Buffer.concat([h,t,b,...bin]));console.log(id,'file',28+t.length+size)
}

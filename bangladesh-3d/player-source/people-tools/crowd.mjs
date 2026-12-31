// The figures of characters/gram once more, light enough for a crowd: body, head and
// hat in one mesh with one picture, twice over (n2 near, n3 far). They have the very
// joints of the grown ones of the school, so those lend them all their movements.
// Needs sharp and ktx2-encoder: NODE_PATH=… node people-tools/crowd.mjs [moyna liton …]
import fs from 'fs'
import {createRequire} from 'module'
import {pathToFileURL} from 'url'
import {MeshoptSimplifier as S,MeshoptEncoder as E,MeshoptDecoder as D} from 'meshoptimizer'
const tool=createRequire(pathToFileURL((process.env.TOOLS||process.cwd())+'/x.js')),sharp=tool('sharp'),{encodeToKTX2}=await import(pathToFileURL((process.env.TOOLS||process.cwd())+'/node_modules/ktx2-encoder/dist/node/index.js'))
await S.ready;await E.ready;await D.ready
export const WHO=['moyna','moriom','harun','kader','hujur','shefali','nasima','amina','rokeya','liton','babul','nahid','shop4','shop3','jamal','rubel','jobbar','kabir','shop1','mitu','jhuma','poly','kashem','idris','sathi','rubina','lipi','kohinur','asma','polash','rony','bashir','monir','nitai','tareq','foyez','arif','sentu','rasel']
const at=new URL('../../characters/',import.meta.url),W=1280,H=768,PLACE={body:[0,0,768],Head:[768,0,512],Wear:[768,512,256],plain:[1024,512,256]}
fs.mkdirSync(new URL('crowd/',at),{recursive:true})
function read(f){
 const b=fs.readFileSync(f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),cut=(o,l)=>new Uint8Array(bin.subarray(o||0,(o||0)+l))
 const C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},K={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},M={5120:127,5121:255,5122:32767,5123:65535}
 const view=i=>{const v=j.bufferViews[i],m=v.extensions?.EXT_meshopt_compression;if(!m)return [cut(v.byteOffset,v.byteLength),v.byteStride];const o=new Uint8Array(m.count*m.byteStride);D.decodeGltfBuffer(o,m.count,m.byteStride,cut(m.byteOffset,m.byteLength),m.mode,m.filter);return [o,m.byteStride]}
 return {j,image:i=>{const v=j.bufferViews[j.images[i].bufferView];return Buffer.from(cut(v.byteOffset,v.byteLength))},get(i){const a=j.accessors[i],[d,s]=view(a.bufferView),k=K[a.type],T=C[a.componentType],z=k*T.BYTES_PER_ELEMENT,st=s||z,o=new Float32Array(a.count*k),q=d.slice(a.byteOffset||0);for(let n=0;n<a.count;n++){const t=new T(q.buffer.slice(n*st,n*st+z));for(let c=0;c<k;c++)o[n*k+c]=a.normalized?Math.max(-1,t[c]/M[a.componentType]):t[c]}return o}}
}
// Made with the arms held out: as they hang, which they nearly always do, the heads of
// the sleeves would stand up like cushions. They are let in beforehand. And the dark
// spot that all in a sari have on one shoulder gets the colour of what is round it.
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function shoulders(q,g,id,{data,info},uv){
 const skin=g.j.skins[0],name=skin.joints.map(i=>g.j.nodes[i].name.replace(/^mixamorig[:_]?/,'')),ib=g.get(skin.inverseBindMatrices),at=n=>{const m=ib.subarray(name.indexOf(n)*16),R=[0,1,2].map(r=>[m[r],m[4+r],m[8+r]]),t=[m[12],m[13],m[14]],s=R[0][0]**2+R[0][1]**2+R[0][2]**2;return [0,1,2].map(c=>-(R[0][c]*t[0]+R[1][c]*t[1]+R[2][c]*t[2])/s)}
 const n=q.P.length/3,P=q.P.slice()
 for(const side of ['Left','Right']){
  const a=at(side+'Arm'),b=at(side+'ForeArm'),d=b.map((v,c)=>v-a[c]),l=Math.hypot(...d);d.forEach((v,c)=>{d[c]=v/l})
  const arm=name.indexOf(side+'Arm'),collar=name.indexOf(side+'Shoulder')
  for(let i=0;i<n;i++){
   let w=0;for(let c=0;c<4;c++){const j=q.J[i*4+c],k=q.W[i*4+c];w+=j===arm?k:j===collar?k*.8:0}if(w<.04)continue
   const v=[0,1,2].map(c=>P[i*3+c]-a[c]),t=v.reduce((s,x,c)=>s+x*d[c],0),r=v.map((x,c)=>x-t*d[c]),len=Math.hypot(...r)||1,up=Math.max(0,r[1]/len),u=t/l
   const by=smooth(w,.04,.55)*Math.exp(-(((u-.10)/.30)**2)*2)*(.006+.040*up);for(let c=0;c<3;c++)q.P[i*3+c]=P[i*3+c]-r[c]/len*by
  }
 }
 // And the shoulders slope a little from the neck outwards.
 {const top=at('LeftArm')[1],wide=Math.abs(at('LeftArm')[0]);for(let i=0;i<n;i++){let w=0;for(let c=0;c<4;c++)if(/Shoulder|Spine|Neck/.test(name[q.J[i*4+c]]))w+=q.W[i*4+c];q.P[i*3+1]-=.042*w*smooth(Math.abs(P[i*3]),wide*.36,wide*1.05)*smooth(P[i*3+1],top-.07,top+.07)}}
 if(!['shefali','nasima','amina','rokeya','sathi','rubina','lipi','kohinur','asma'].includes(id))return
 const top=at('LeftArm')[1],pixel=t=>{let x=0,y=0;for(let c=0;c<3;c++){x+=uv[q.I[t+c]*2]/3;y+=uv[q.I[t+c]*2+1]/3}const o=(Math.min(info.height-1,y*info.height|0)*info.width+Math.min(info.width-1,x*info.width|0))*3;return (data[o]*.3+data[o+1]*.59+data[o+2]*.11)/255}
 const mid=t=>[0,1,2].map(c=>(P[q.I[t]*3+c]+P[q.I[t+1]*3+c]+P[q.I[t+2]*3+c])/3),near=[];for(let t=0;t<q.I.length;t+=3){const m=mid(t);if(m[1]>top-.06&&Math.abs(m[0])>.07&&Math.abs(m[0])<.30)near.push([t,m,pixel(t),m[0]>0])}
 let done=0;for(const right of [true,false]){
  const l=near.filter(e=>e[3]===right),light=l.map(e=>e[2]).sort((a,b)=>a-b)[l.length>>1]||0,bad=l.filter(e=>e[2]<light*.55),good=l.filter(e=>e[2]>light*.8&&e[2]<light*1.3);if(!good.length||bad.length>l.length*.25)continue
  const U=[...q.U],PP=[...q.P],N=[...q.N],J=[...q.J],W=[...q.W];for(const [t,m] of bad){let best=good[0],far=9;for(const e of good){const k=Math.hypot(...e[1].map((v,c)=>v-m[c]));if(k<far){far=k;best=e}}const x=[0,1].map(c=>(q.U[q.I[best[0]]*2+c]+q.U[q.I[best[0]+1]*2+c]+q.U[q.I[best[0]+2]*2+c])/3)
   for(let c=0;c<3;c++){const i=q.I[t+c],k=PP.length/3;PP.push(...q.P.subarray(i*3,i*3+3));N.push(...q.N.subarray(i*3,i*3+3));J.push(...q.J.subarray(i*4,i*4+4));W.push(...q.W.subarray(i*4,i*4+4));U.push(...x);q.I[t+c]=k}done++}
  Object.assign(q,{U:new Float32Array(U),P:new Float32Array(PP),N:new Float32Array(N),J:new Float32Array(J),W:new Float32Array(W)})
 }
 console.log(id,'spots',done)
}
const list=process.argv.slice(2);for(const id of list.length?list:WHO){
 const g=read(new URL(`gram/${id}.glb`,at)),mats=g.j.materials,tex=m=>m.pbrMetallicRoughness.baseColorTexture?.index,layers=[],parts=[]
 for(const p of g.j.meshes.flatMap(m=>m.primitives)){
  const m=mats[p.material],t=tex(m),where=m.name==='Head'?'Head':m.name==='Wear'?t===undefined?'plain':'Wear':'body',[x,y,s]=PLACE[where]
  const src=t===undefined?null:g.j.textures[t].extensions?.EXT_texture_webp?.source??g.j.textures[t].source
  if(src===null){const c=(m.pbrMetallicRoughness.baseColorFactor||[1,1,1]).slice(0,3).map(v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)));layers.push({input:{create:{width:s,height:s,channels:3,background:{r:c[0],g:c[1],b:c[2]}}},raw:undefined,left:x,top:y})}
  else layers.push({input:await sharp(g.image(src)).removeAlpha().resize(s,s,{kernel:'lanczos3'}).png().toBuffer(),left:x,top:y})
  const A=p.attributes,U=g.get(A.TEXCOORD_0);let lo=9,hi=-9;for(const u of U){lo=Math.min(lo,u);hi=Math.max(hi,u)}if(where!=='plain'&&(lo<-.01||hi>1.01))throw Error(id+' '+where+' uv '+lo+' '+hi)
  for(let i=0;i<U.length;i+=2){const u=where==='plain'?.5:Math.min(1,Math.max(0,U[i])),v=where==='plain'?.5:Math.min(1,Math.max(0,U[i+1]));U[i]=(x+1+u*(s-2))/W;U[i+1]=(y+1+v*(s-2))/H}
  const q={where,P:g.get(A.POSITION),N:g.get(A.NORMAL),U,J:g.get(A.JOINTS_0),W:g.get(A.WEIGHTS_0),I:new Uint32Array(g.get(p.indices))};if(where==='body')shoulders(q,g,id,await sharp(g.image(src)).removeAlpha().raw().toBuffer({resolveWithObject:true}),g.get(A.TEXCOORD_0));parts.push(q)
 }
 for(const l of layers)if(l.raw===undefined)delete l.raw
 const kept=process.env.GEOMETRY&&fs.existsSync(new URL(`crowd/${id}.ktx2`,at)) // only the meshes again
 const flat=await sharp({create:{width:W,height:H,channels:3,background:'#5a4636'}}).composite(layers).removeAlpha().png().toBuffer()
 const ktx=kept?fs.readFileSync(new URL(`crowd/${id}.ktx2`,at)):await encodeToKTX2(new Uint8Array(flat),{isUASTC:false,generateMipmap:true,qualityLevel:255,compressionLevel:3,isPerceptual:true,isSetKTX2SRGBTransferFunc:true,imageDecoder:async b=>{const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data:new Uint8Array(data),width:info.width,height:info.height}}})
 fs.writeFileSync(new URL(`crowd/${id}.ktx2`,at),ktx);if(process.env.LOOK)fs.writeFileSync(process.env.LOOK+'/'+id+'.png',flat)
 // ---- the two meshes
 const chunks=[],views=[],accessors=[],meshes=[];let size=0,raw=0
 const put=(o,count,stride,mode,acc)=>{const d=E.encodeGltfBuffer(new Uint8Array(o.buffer,o.byteOffset,o.byteLength),count,stride,mode);views.push({buffer:1,byteOffset:raw,byteLength:o.byteLength,...(mode==='ATTRIBUTES'?{byteStride:stride,target:34962}:{target:34963}),extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:size,byteLength:d.length,mode,byteStride:stride,count}}});const pad=(4-d.length%4)%4;chunks.push(Buffer.from(d),Buffer.alloc(pad));size+=d.length+pad;raw+=o.byteLength+(4-o.byteLength%4)%4;accessors.push({bufferView:views.length-1,...acc});return accessors.length-1}
 for(const [name,most] of [['n2',{body:4300,Head:2300,Wear:900,plain:300}],['n3',{body:1500,Head:650,Wear:330,plain:90}]]){
  const V=[],ix=[]
  for(const q of parts){
   const n=q.P.length/3,F=new Float32Array(n*5);for(let i=0;i<n;i++){F.set(q.N.subarray(i*3,i*3+3),i*5);F[i*5+3]=q.U[i*2];F[i*5+4]=q.U[i*2+1]}
   const near=name==='n2',[I]=S.simplifyWithAttributes(q.I,q.P,3,F,5,near?[.05,.05,.05,.5,.5]:[.03,.03,.03,.2,.2],null,most[q.where]*3,1,[]),map=new Map()
   for(const i of I){if(!map.has(i)){map.set(i,V.length);V.push([q,i])}ix.push(map.get(i))}
  }
  const [order,count]=E.reorderMesh(new Uint32Array(ix),true,true),I=new Uint16Array(ix.map(i=>order[i])),P=new Float32Array(count*3),N=new Int16Array(count*4),U=new Uint16Array(count*2),J=new Uint8Array(count*4),B=new Uint8Array(count*4),lo=[9,9,9],hi=[-9,-9,-9]
  V.forEach(([q,i],k)=>{const o=order[k];for(let c=0;c<3;c++){P[o*3+c]=q.P[i*3+c];lo[c]=Math.min(lo[c],P[o*3+c]);hi[c]=Math.max(hi[c],P[o*3+c]);N[o*4+c]=Math.round(q.N[i*3+c]*32767)}for(let c=0;c<2;c++)U[o*2+c]=Math.round(q.U[i*2+c]*65535)
   const w=[0,1,2,3].map(c=>q.W[i*4+c]),s=w.reduce((a,b)=>a+b)||1,b=w.map(x=>Math.round(x/s*255));b[b.indexOf(Math.max(...b))]+=255-b.reduce((a,c)=>a+c);for(let c=0;c<4;c++){J[o*4+c]=b[c]?q.J[i*4+c]:0;B[o*4+c]=b[c]}})
  const a=(o,s,x)=>put(o,count,s,'ATTRIBUTES',{count,...x})
  meshes.push({name,primitives:[{attributes:{POSITION:a(P,12,{componentType:5126,type:'VEC3',min:lo,max:hi}),NORMAL:a(N,8,{componentType:5122,type:'VEC3',normalized:true}),TEXCOORD_0:a(U,4,{componentType:5123,type:'VEC2',normalized:true}),JOINTS_0:a(J,4,{componentType:5121,type:'VEC4'}),WEIGHTS_0:a(B,4,{componentType:5121,type:'VEC4',normalized:true})},indices:put(I,I.length,2,'TRIANGLES',{count:I.length,componentType:5123,type:'SCALAR'})}]})
  console.log(id,name,'triangles',I.length/3,'points',count)
 }
 const j={asset:{version:'2.0'},extensionsUsed:['EXT_meshopt_compression','KHR_mesh_quantization'],extensionsRequired:['EXT_meshopt_compression','KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0,1]}],nodes:meshes.map((m,i)=>({name:m.name,mesh:i})),meshes,accessors,bufferViews:views,buffers:[{byteLength:size},{byteLength:raw,extensions:{EXT_meshopt_compression:{fallback:true}}}]}
 let t=Buffer.from(JSON.stringify(j));t=Buffer.concat([t,Buffer.alloc((4-t.length%4)%4,32)]);const h=Buffer.alloc(20),b=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+t.length+size,8);h.writeUInt32LE(t.length,12);h.write('JSON',16);b.writeUInt32LE(size);b.write('BIN\0',4)
 fs.writeFileSync(new URL(`crowd/${id}.glb`,at),Buffer.concat([h,t,b,...chunks]));console.log(id,'glb',28+t.length+size,'ktx2',ktx.length)
}

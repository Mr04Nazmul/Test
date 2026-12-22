// UNFINISHED, not used by the game: hanging lungi, panjabi and gamcha for the villagers.
// Open: colours do not match the scan everywhere, legs show through the panjabi wearer's lungi.
// Loose clothing of the villagers: lungi, panjabi and gamcha. The scanned
// figures are welded together from pieces, which come apart when pulled. So
// each garment is laid out once as one unbroken sheet with the colours and
// folds of the scan, and that sheet is what hangs, trails and swings.
import * as T from 'three'
const V=T.Vector3,M4=T.Matrix4,{clamp,lerp}=T.MathUtils
const H=1.7 // Heights below are for a figure of 1.7 m.
const wardrobe={
  1:{tubes:[{ys:[.85,.735,.62,.505,.385,.27,.15],from:.10,ankle:.285}],
    flaps:[{x:[-.24,.0],ys:[1.29,1.23,1.17,1.11,1.05,.985]}],red:(r,g,b)=>b>.8*g&&r>1.12*g&&r>70,shirt:(r,g,b)=>b<.68*g&&r>110},
  3:{tubes:[{ys:[.93,.815,.70,.585,.47,.37,.27,.165],from:.12,ankle:.19,show:.50,colour:.445},{ys:[.93,.815,.70,.585,.462],from:.462,over:0}]},
  5:{flaps:[{x:[.03,.205],ys:[1.29,1.23,1.17,1.11,1.05,.985]},{x:[-.175,-.03],ys:[1.29,1.23,1.17,1.11,1.05,.985]}],red:(r,g,b)=>r>1.12*b&&r>95,shirt:(r,g,b)=>b>r*1.04&&b>60}
}
const COLS=16

// Uniform cubic weights through the control points.
const spline=t=>[(-t+2*t*t-t*t*t)/2,(2-5*t*t+3*t*t*t)/2,(t+4*t*t-3*t*t*t)/2,(-t*t+t*t*t)/2]

export function createDress(model,appearance){
  const plan=wardrobe[appearance]
  let mesh;model.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
  if(!plan||!mesh)return null
  const old=mesh.geometry,skeleton=mesh.skeleton,count=old.attributes.position.count
  const names=skeleton.bones.map(b=>b.name.replace(/^mixamorig[:_]?/,''))
  const id=n=>names.indexOf(n)
  // Positions at rest, in metres of the standard figure.
  const rest=[],v=new V();let low=1e9,high=-1e9
  for(let i=0;i<count;i++){const p=new V().fromBufferAttribute(old.attributes.position,i).applyMatrix4(mesh.bindMatrix);rest.push(p);low=Math.min(low,p.y);high=Math.max(high,p.y)}
  const k=H/(high-low),std=p=>new V(p.x*k,(p.y-low)*k,p.z*k),raw=p=>new V(p.x/k,p.y/k+low,p.z/k)
  const P=rest.map(std),joint=n=>std(v.setFromMatrixPosition(new M4().copy(skeleton.boneInverses[id(n)]).invert()))
  const {skinIndex:si,skinWeight:sw}=old.attributes
  const cloth=new Uint8Array(count) // vertices that a sheet replaces
  const sheets=[]
  // Skin, gamcha and shirt are told apart by colour.
  const N=1024,cv=document.createElement('canvas');cv.width=cv.height=N
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(mesh.material.map.image,0,0,N,N)
  const px=ctx.getImageData(0,0,N,N).data
  // Sheen of the scanned material at each vertex.
  const sheen=image=>{if(!image)return null;ctx.drawImage(image,0,0,N,N);return ctx.getImageData(0,0,N,N).data}
  const gloss=sheen(mesh.material.roughnessMap?.image)
  const red=new Uint8Array(count),shirt=new Uint8Array(count),skinny=new Uint8Array(count)
  {
    const uv=old.attributes.uv
    for(let i=0;i<count;i++){
      const o=4*(clamp(Math.floor(uv.getY(i)*N),0,N-1)*N+clamp(Math.floor(uv.getX(i)*N),0,N-1)),c=[px[o],px[o+1],px[o+2]]
      skinny[i]=+(c[0]>1.3*c[2]&&c[0]>1.1*c[1]&&c[0]>55)
      if(plan.red){red[i]=+plan.red(...c);shirt[i]=+plan.shirt(...c)}
    }
  }

  // Lay the scan out flat: colour and depth of the outermost surface.
  const uvs=old.attributes.uv,source=old.index.array
  function raster({w,h,wrap,y0,y1,u,depth,take,reject}){
    const gg=[0,0,1e-6]
    const deep=new Float32Array(w*h).fill(-9),rgb=new Uint8ClampedArray(w*h*4)
    const row=y=>(y0-y)/(y0-y1)*(h-1)
    for(let f=0;f<source.length;f+=3){
      const t=[source[f],source[f+1],source[f+2]];if(!take(...t))continue
      const x=t.map(i=>u(P[i])*w),y=t.map(i=>row(P[i].y)),z=t.map(i=>depth(P[i]))
      if(wrap){const m=Math.max(...x);for(let j=0;j<3;j++)if(m-x[j]>w/2)x[j]+=w}
      const area=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);if(Math.abs(area)<1e-6)continue
      for(let j=Math.max(0,Math.ceil(Math.min(...y)-.5));j<=Math.min(h-1,Math.floor(Math.max(...y)+.5));j++)
        for(let i=Math.ceil(Math.min(...x)-.5);i<=Math.floor(Math.max(...x)+.5);i++){
          const b=((i-x[0])*(y[2]-y[0])-(x[2]-x[0])*(j-y[0]))/area,c=((x[1]-x[0])*(j-y[0])-(i-x[0])*(y[1]-y[0]))/area,a=1-b-c
          if(a<-.02||b<-.02||c<-.02)continue
          if(!wrap&&(i<0||i>=w))continue
          const o=j*w+(i%w+w)%w,d=a*z[0]+b*z[1]+c*z[2];if(d<=deep[o])continue
          deep[o]=d
          const U=clamp(Math.floor((a*uvs.getX(t[0])+b*uvs.getX(t[1])+c*uvs.getX(t[2]))*N),0,N-1),W=clamp(Math.floor((a*uvs.getY(t[0])+b*uvs.getY(t[1])+c*uvs.getY(t[2]))*N),0,N-1),s=4*(W*N+U)
          if(reject?.(px[s],px[s+1],px[s+2])){if(reject.hole)rgb[4*o+3]=0;continue}
          rgb[4*o]=px[s];rgb[4*o+1]=px[s+1];rgb[4*o+2]=px[s+2];rgb[4*o+3]=255
          if(gloss){gg[0]+=gloss[s+1]/255;gg[1]+=gloss[s+2]/255;gg[2]++}
        }
    }
    return {gloss:gloss?[gg[0]/gg[2],gg[1]/gg[2]]:[1,1],w,h,rgb,deep,y0,y1,
      // Mean depth within a radius in metres, or null where nothing was found.
      depthAt(U,Y,r){
        const cy=row(Y),n=Math.max(1,Math.round(r/(y0-y1)*h));if(cy<-n||cy>h-1+n)return null
        let sum=0,all=0
        for(let j=Math.max(0,Math.round(cy)-n);j<=Math.min(h-1,Math.round(cy)+n);j++)for(let q=-n;q<=n;q++){
          let i=Math.round(U*w)+q;if(wrap)i=(i%w+w)%w;else if(i<0||i>=w)continue
          const d=deep[j*w+i];if(d>-9){sum+=d;all++}
        }
        return all?sum/all:null
      },
      // Spread colours into gaps. Returns what was really covered.
      fill(){
        const seen=new Uint8Array(w*h);let edge=[]
        for(let o=0;o<w*h;o++)if(rgb[4*o+3]){seen[o]=1;edge.push(o)}
        const known=seen.slice()
        while(edge.length){const next=[];for(const o of edge){const i=o%w,j=(o-i)/w
          for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){let x=i+a;const y=j+b;if(wrap)x=(x+w)%w;if(x<0||x>=w||y<0||y>=h)continue
            const q=y*w+x;if(seen[q])continue;seen[q]=1;for(let c=0;c<3;c++)rgb[4*q+c]=rgb[4*o+c];rgb[4*q+3]=255;next.push(q)}}edge=next}
        return known
      }}
  }

  // Average place and bone weights of the cloth around a point.
  function gather(p,list,spread){
    const near=[];for(const i of list){const d=P[i].distanceToSquared(p);near.push([d,i])}
    near.sort((a,b)=>a[0]-b[0]);const at=new V(),w={};let sum=0
    for(const [d,i] of near.slice(0,14)){
      const g=Math.exp(-(d-near[0][0])/(spread*spread))
      sum+=g;at.addScaledVector(rest[i],g)
      for(let j=0;j<4;j++){const b=si.getComponent(i,j);w[b]=(w[b]||0)+g*sw.getComponent(i,j)}
    }
    const top=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,5),all=top.reduce((n,e)=>n+e[1],0)
    return {bind:at.divideScalar(sum),pull:top.map(([b,x])=>[+b,x/all])}
  }
  const legs=['Left','Right'].map(s=>['UpLeg','Leg','Foot'].map(n=>joint(s+n)))
  const nearLeg=p=>Math.min(...legs.map(([,a,b])=>{const t=clamp((p.y-a.y)/(b.y-a.y),0,1.4);return Math.hypot(p.x-lerp(a.x,b.x,t),p.z-lerp(a.z,b.z,t))}))
  function sheet(ys,cols,closed,extra){
    const s={ys,cols,rows:ys.length,closed,nodes:[],...extra};sheets.push(s);return s
  }
  for(const t of plan.tubes||[]){
    const hem=t.ys.at(-1),top=t.ys[0],s=sheet(t.ys,COLS,true,{over:t.over,show:t.show||top}),list=[]
    for(let i=0;i<count;i++){
      const p=P[i]
      if(p.y>top+.03||p.y<t.from||Math.abs(p.x)>.26||shirt[i])continue
      if(p.y<(t.ankle||0)&&nearLeg(p)<(skinny[i]?.062:.036))continue // ankles
      list.push(i);if(p.y<=top)cloth[i]=1
    }
    const ring=list.filter(i=>Math.abs(P[i].y-(top+hem)/2)<.2)
    const cx=ring.reduce((n,i)=>n+P[i].x,0)/ring.length,cz=ring.reduce((n,i)=>n+P[i].z,0)/ring.length
    const angle=p=>(Math.atan2(p.x-cx,p.z-cz)/(2*Math.PI)+1)%1*COLS
    // Outermost surface by angle and height.
    s.map=raster({w:512,h:320,wrap:true,y0:t.colour||top+.012,y1:hem,
      u:p=>angle(p)/COLS,depth:p=>Math.hypot(p.x-cx,p.z-cz),
      reject:plan.shirt,take:(a,b,c)=>[a,b,c].every(i=>!shirt[i]&&P[i].y>hem-.03&&P[i].y<top+.05&&Math.abs(P[i].x)<.26&&!(P[i].y<(t.ankle||0)&&nearLeg(P[i])<(skinny[i]?.062:.036)))})
    for(const y of t.ys)for(let c=0;c<COLS;c++){
      const a=c/COLS*2*Math.PI,node=gather(new V(cx+.19*Math.sin(a),y,cz+.145*Math.cos(a)),list,.03)
      const q=std(node.bind),r=(s.map.depthAt(c/COLS,y,.024)??Math.hypot(q.x-cx,q.z-cz)-(t.colour?.012:0))-(plan.shirt&&y>.8?.014:0)
      node.bind.copy(raw(new V(cx+r*Math.sin(a),y,cz+r*Math.cos(a))));s.nodes.push(node)
    }
    s.place=(u,y)=>{const a=u*2*Math.PI,r=s.map.depthAt(u,y,.006);return r==null?null:raw(new V(cx+r*Math.sin(a),y,cz+r*Math.cos(a)))}
  }
  const layer=new Int32Array(count).fill(-1) // flap of each gamcha vertex
  for(const f of plan.flaps||[]){
    const top=f.ys[0],hem=f.ys.at(-1),inside=[]
    for(let i=0;i<count;i++){const p=P[i];if(p.x>f.x[0]&&p.x<f.x[1]&&p.y<top+.03&&p.y>hem-.09&&p.z>-.02)inside.push(i)}
    // Stripes of other colours belong to the cloth around them.
    const cell=new Map(),key=(p,a=0,b=0)=>Math.round(p.x/.012)+a+','+(Math.round(p.y/.012)+b)
    for(const i of inside){const c=cell.get(key(P[i]))||[0,0];c[red[i]]++;cell.set(key(P[i]),c)}
    let list=inside.filter(i=>{let r=0,n=0;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const c=cell.get(key(P[i],a,b));if(c){r+=c[1];n+=c[0]+c[1]}}return red[i]&&r/n>.35||r/n>.52})
    // Only the one connected piece of cloth.
    const spot=i=>key(P[i]),open=new Set(list.map(spot)),groups=[]
    while(open.size){
      const group=new Set(),todo=[open.values().next().value];open.delete(todo[0])
      while(todo.length){const q=todo.pop();group.add(q);const [x,y]=q.split(',').map(Number);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const w=(x+a)+','+(y+b);if(open.delete(w))todo.push(w)}}
      groups.push(group)
    }
    const main=groups.sort((a,b)=>b.size-a.size)[0];list=list.filter(i=>main?.has(spot(i)))
    if(list.length<60)continue
    const s=sheet(f.ys,4,false,{show:top}),edge=f.ys.map(y=>{const xs=list.filter(i=>Math.abs(P[i].y-y)<.022).map(i=>P[i].x).sort((a,b)=>a-b);return [xs[Math.floor(xs.length*.03)],xs[Math.floor(xs.length*.97)]]})
    if(edge.some(e=>!(e[1]-e[0]>.02))){sheets.pop();continue}
    const sides=y=>{let r=0;while(r<s.rows-2&&y<f.ys[r+1])r++;const u=clamp((f.ys[r]-y)/(f.ys[r]-f.ys[r+1]),0,1);return [lerp(edge[r][0],edge[r+1][0],u)-.006,lerp(edge[r][1],edge[r+1][1],u)+.006]}
    const part=new Set(list)
    s.map=raster({w:160,h:320,wrap:false,y0:top+.012,y1:hem-.03,u:p=>{const [a,b]=sides(p.y);return (p.x-a)/(b-a)},depth:p=>p.z,reject:plan.shirt,take:(a,b,c)=>part.has(a)&&part.has(b)&&part.has(c)})
    s.fringe=.03
    f.ys.forEach((y,r)=>{for(let c=0;c<4;c++){
      const [a,b]=sides(y),x=lerp(a,b,c/3),node=gather(new V(x,y,.15),list,.015)
      node.bind.copy(raw(new V(x,y,s.map.depthAt(c/3,y,.02)??std(node.bind).z)));s.nodes.push(node)
    }})
    s.place=(u,y)=>{const z=s.map.depthAt(u,y,.006);return z==null?null:raw(new V(lerp(...sides(y),u),y,z))}
    for(const i of list)if(P[i].y<=top)layer[i]=sheets.length-1
  }
  if(!sheets.length)return null

  // Neighbouring grid points are tied together.
  const at=(s,r,c)=>s.closed?r*s.cols+(c+s.cols)%s.cols:r*s.cols+clamp(c,0,s.cols-1)
  const a=new V(),b=new V(),n=new V()
  function outward(s,r,c,out){
    a.copy(s.nodes[at(s,r,c+1)].goal).sub(s.nodes[at(s,r,c-1)].goal)
    b.copy(s.nodes[Math.max(0,r-1)*s.cols+c].goal).sub(s.nodes[Math.min(s.rows-1,r+1)*s.cols+c].goal)
    return out.crossVectors(a,b).normalize()
  }
  for(const s of sheets){
    s.nodes.forEach((node,i)=>{node.r=Math.floor(i/s.cols);node.c=i%s.cols;node.x=new V();node.old=new V();node.goal=new V();node.out=new V()})
    s.links=[]
    const link=(p,q,kind)=>s.links.push([s.nodes[p],s.nodes[q],s.nodes[p].bind.distanceTo(s.nodes[q].bind),kind])
    for(let r=1;r<s.rows;r++)for(let c=0;c<s.cols;c++){
      const i=r*s.cols+c
      link(i-s.cols,i,0)
      if(r>1)link(i-2*s.cols,i,2)
      if(s.closed||c<s.cols-1){link(i,at(s,r,c+1),1);link(at(s,r-1,c+1),i,3);link(i-s.cols,at(s,r,c+1),3)}
    }
  }

  // Take the replaced parts out of the scan.
  const attrs={};for(const [name,x] of Object.entries(old.attributes)){
    const A=name==='skinIndex'?Uint16Array:Float32Array,out=new Array(count*x.itemSize)
    for(let i=0;i<count;i++)for(let j=0;j<x.itemSize;j++)out[i*x.itemSize+j]=x.getComponent(i,j)
    attrs[name]={A,out,size:x.itemSize}
  }
  let total=count
  const copy=i=>{for(const t of Object.values(attrs))for(let j=0;j<t.size;j++)t.out.push(t.out[i*t.size+j]);return total++}
  const index=[]
  if(plan.flaps){
    // Where the gamcha lay, the shirt shows its own colour.
    const plain=[]
    for(let i=0;i<count;i++)if(layer[i]<0&&shirt[i]&&P[i].z>.04&&P[i].y>.93&&P[i].y<1.33&&Math.abs(P[i].x)<.2)plain.push(i)
    const uv=uvs
    for(let f=0;f<source.length;f+=3){
      const tri=[source[f],source[f+1],source[f+2]],hits=tri.filter(i=>layer[i]>=0).length
      // The upper edge stays joined to the cloth round the neck.
      if(!hits||hits<3&&tri.some(i=>layer[i]<0&&(red[i]||P[i].y>plan.flaps[0].ys[0]-.004))){index.push(...tri);continue}
      const mid=P[tri[0]].clone().add(P[tri[1]]).add(P[tri[2]]).divideScalar(3)
      let best=plain[0],d=1e9
      for(const i of plain){const q=P[i].distanceToSquared(mid);if(q<d){d=q;best=i}}
      index.push(...tri.map(i=>{const j=copy(i);attrs.uv.out[2*j]=uv.getX(best);attrs.uv.out[2*j+1]=uv.getY(best);return j}))
    }
  }else index.push(...source)
  if(plan.tubes){
    let w=0;const top=plan.tubes[0].ys[0]
    for(let f=0;f<index.length;f+=3){
      const t=[index[f],index[f+1],index[f+2]]
      if(t.every(i=>i<count&&P[i].y<=top)){
        if(t.some(i=>cloth[i]))continue
        // Threads of the old hem between the ankles.
        if(t.some(i=>P[i].y>.115&&!skinny[i])||P[t[0]].x*P[t[1]].x<0||P[t[1]].x*P[t[2]].x<0||t.some(i=>P[i].y>.10&&nearLeg(P[i])>.06))continue
      }
      for(const i of t)index[w++]=i
    }
    index.length=w
    // Calves to be seen when the hem lifts.
    const back=mesh.bindMatrix.clone().invert(),unscale=q=>raw(q).applyMatrix4(back)
    for(const [n,side] of ['Left','Right'].entries()){
      const [,knee,foot]=legs[n],bone=id(side+'Leg')
      // Skin from the back of the ankle.
      let skin=-1,best=1e9
      for(let i=0;i<count;i++)if(!cloth[i]&&skinny[i]){const d=Math.abs(P[i].y-foot.y-.012)+Math.abs(P[i].x-foot.x)*.5+Math.abs(P[i].z-foot.z+.035);if(d<best){best=d;skin=i}}
      const rings=[[.10,.036],[.25,.041],[.40,.047],[.56,.046],[.62,.012]],rows=[]
      for(const [t,r] of rings){
        const o=knee.clone().lerp(foot,1-t);o.y=lerp(foot.y,knee.y,t);const ids=[]
        for(let c=0;c<=10;c++){
          const a=c/10*2*Math.PI,x=Math.sin(a),z=Math.cos(a),j=copy(skin)
          const q=unscale(new V(o.x+x*r,o.y,o.z+z*r*1.05-(t>.3&&t<.95?.010:0))),nn=new V(x,0,z).transformDirection(back)
          for(let e=0;e<3;e++){attrs.position.out[3*j+e]=q.getComponent(e);attrs.normal.out[3*j+e]=nn.getComponent(e)}
          attrs.skinIndex.out.splice(4*j,4,bone,0,0,0);attrs.skinWeight.out.splice(4*j,4,1,0,0,0)
          if(attrs.flesh)attrs.flesh.out.splice(3*j,3,0,0,0)
          ids.push(j)
        }
        rows.push(ids)
      }
      for(let r=0;r<rows.length-1;r++)for(let c=0;c<10;c++){const [a,b,d,e]=[rows[r][c],rows[r][c+1],rows[r+1][c],rows[r+1][c+1]];index.push(a,b,e,a,e,d)}
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,t] of Object.entries(attrs))g.setAttribute(name,new T.BufferAttribute(new t.A(t.out),t.size))
  g.setIndex(index);g.boundingSphere=old.boundingSphere;g.boundingBox=old.boundingBox
  mesh.geometry=g;old.dispose()

  // One mesh per sheet, its points kept in world space.
  for(const s of sheets){
    const hem=s.ys.at(-1),y0=Math.min(s.show,s.ys[0])+(s.show<s.ys[0]?0:.010),y1=hem-(s.fringe||0)
    const nu=s.closed?72:12,nv=Math.max(8,Math.round((y0-y1)/.022)),size=(nu+1)*(nv+1)
    const known=s.map.fill(),{w,h,rgb}=s.map
    if(!s.closed)for(let j=0;j<h;j++){ // ragged outline of the gamcha, without holes
      let l=0,r=w-1;while(l<w&&!known[j*w+l])l++;while(r>=0&&!known[j*w+r])r--
      const y=s.map.y0+(s.map.y1-s.map.y0)*j/(h-1)
      for(let i=0;i<w;i++)rgb[4*(j*w+i)+3]=y>hem+.012?255:i>=l&&i<=r?255:0
    }
    const sheetCanvas=document.createElement('canvas');sheetCanvas.width=w;sheetCanvas.height=h
    sheetCanvas.getContext('2d').putImageData(new ImageData(rgb,w,h),0,0)
    const map=new T.CanvasTexture(sheetCanvas);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;map.wrapS=s.closed?T.RepeatWrapping:T.ClampToEdgeWrapping
    const base=mesh.material,material=new T.MeshStandardMaterial({map,color:base.color,roughness:s.map.gloss[0]*base.roughness,metalness:s.map.gloss[1]*base.metalness,envMapIntensity:base.envMapIntensity,emissive:base.emissive,emissiveIntensity:base.emissiveIntensity,emissiveMap:base.emissiveMap?map:null,side:T.DoubleSide,alphaTest:s.closed?0:.5})
    const position=new Float32Array(size*3),normal=new Float32Array(size*3),uv=new Float32Array(size*2),order=[]
    const from=new Uint16Array(size*16),share=new Float32Array(size*16),fold=new Float32Array(size)
    const q=new V(),spot=new V()
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const o=j*(nu+1)+i,y=lerp(y0,y1,j/nv),U=i/nu
      uv[2*o]=s.closed?U+.5/w:clamp(U,.5/w,1-.5/w);uv[2*o+1]=clamp((s.map.y0-y)/(s.map.y0-s.map.y1),.5/h,1-.5/h)
      let r=0;while(r<s.rows-2&&y<s.ys[r+1])r++
      const cu=U*(s.closed?s.cols:s.cols-1),c=Math.min(Math.floor(cu),s.closed?s.cols:s.cols-2),wu=spline(cu-c),t=(s.ys[r]-y)/(s.ys[r]-s.ys[r+1])
      // Straight on beyond the first and last row.
      const wv=t<0||t>1?[0,1-t,t,0]:spline(t),sum=new Map()
      const add=(R,C,x)=>{const g=at(s,R,C);sum.set(g,(sum.get(g)||0)+x)}
      const col=(R,x)=>{for(let e=0;e<4;e++){const C=c-1+e
        if(s.closed||C>=0&&C<s.cols)add(R,C,x*wu[e]);else if(C<0){add(R,0,2*x*wu[e]);add(R,1,-x*wu[e])}else{add(R,s.cols-1,2*x*wu[e]);add(R,s.cols-2,-x*wu[e])}}}
      for(let d=0;d<4;d++){const R=r-1+d,x=wv[d];if(!x)continue
        if(R<0){col(0,2*x);col(1,-x)}else if(R>=s.rows){col(s.rows-1,2*x);col(s.rows-2,-x)}else col(R,x)}
      ;[...sum].slice(0,16).forEach(([g,x],e)=>{from[16*o+e]=g;share[16*o+e]=x})
      // Folds of the scan, measured from the smooth sheet.
      q.set(0,0,0);for(const [g,x] of sum)q.addScaledVector(s.nodes[g].bind,x)
      const real=s.place(U,y)
      if(real){spot.copy(q).sub(s.closed?s.nodes[at(s,r,0)].bind.clone().lerp(s.nodes[at(s,r,8)].bind,.5).setY(q.y):q.clone().setZ(q.z-1)).setY(0).normalize();fold[o]=s.closed?clamp(real.sub(q).dot(spot)*k,-.018,.03):clamp(real.sub(q).dot(spot)*k,-.008,.012)}
      if(!s.closed||s.over!==undefined)fold[o]+=.003
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=j*(nu+1)+i,d=o+nu+1;order.push(o,d,o+1,o+1,d,d+1)}
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('normal',new T.BufferAttribute(normal,3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(order)
    const skin=new T.Mesh(g,material);skin.name='garment';skin.frustumCulled=false;skin.castShadow=skin.receiveShadow=true
    skin.matrixAutoUpdate=skin.matrixWorldAutoUpdate=false
    model.add(skin)
    const line=(o,l,r,u,d,f)=>{ // normal from the four neighbours
      const ax=position[3*r]-position[3*l],ay=position[3*r+1]-position[3*l+1],az=position[3*r+2]-position[3*l+2]
      const bx=position[3*u]-position[3*d],by=position[3*u+1]-position[3*d+1],bz=position[3*u+2]-position[3*d+2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,m=1/(Math.hypot(x,y,z)||1);f[3*o]=x*m;f[3*o+1]=y*m;f[3*o+2]=z*m
    }
    const normals=()=>{for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const o=j*(nu+1)+i
      line(o,s.closed&&!i?o+nu-1:i?o-1:o,s.closed&&i===nu?o-nu+1:i<nu?o+1:o,j?o-nu-1:o,j<nv?o+nu+1:o,normal)}}
    s.draw=unit=>{
      for(let o=0;o<size;o++){let x=0,y=0,z=0;for(let e=16*o;e<16*o+16;e++){const w=share[e];if(!w)continue;const p=s.nodes[from[e]].x;x+=p.x*w;y+=p.y*w;z+=p.z*w}
        position[3*o]=x;position[3*o+1]=y;position[3*o+2]=z}
      normals()
      for(let o=0;o<size;o++)for(let e=0;e<3;e++)position[3*o+e]+=normal[3*o+e]*fold[o]*unit/k
      normals()
      g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
    }
  }

  // ---- motion
  const limb=['Left','Right'].map(s=>['UpLeg','Leg','Foot'].map(n=>skeleton.bones[id(s+n)]))
  const turn=skeleton.bones.map(()=>new M4()),used=new Set(sheets.flatMap(s=>s.nodes.flatMap(q=>q.pull.map(e=>e[0]))))
  const p=new V(),d=new V(),e=new V(),points=limb.map(l=>l.map(()=>new V()))
  const radius=[.080,.058,.046]
  let live=false,time=Math.random()*20,left=0,unit=1
  function targets(){
    for(const i of used)turn[i].multiplyMatrices(skeleton.bones[i].matrixWorld,skeleton.boneInverses[i])
    unit=turn[id('Hips')].getMaxScaleOnAxis()
    points.forEach((l,i)=>l.forEach((q,j)=>q.setFromMatrixPosition(limb[i][j].matrixWorld)))
    for(const s of sheets){
      for(const q of s.nodes){q.goal.set(0,0,0);for(const [i,w] of q.pull)q.goal.addScaledVector(p.copy(q.bind).applyMatrix4(turn[i]),w)}
      for(let r=0;r<s.rows;r++){
        // Outward direction of every point.
        const row=s.nodes.slice(r*s.cols,(r+1)*s.cols)
        if(s.closed){const mid=row.reduce((x,q)=>x.add(q.goal),new V()).divideScalar(s.cols);for(const q of row)q.out.copy(q.goal).sub(mid).normalize()}
        else for(const q of row)outward(s,q.r,q.c,q.out)
      }
    }
  }
  const reset=()=>{for(const s of sheets)for(const q of s.nodes){q.x.copy(q.goal);q.old.copy(q.goal)}}
  function collide(s,q){
    if(!s.closed){ // stay in front of the chest
      const off=d.copy(q.x).sub(q.goal).dot(q.out)
      if(off<0)q.x.addScaledVector(q.out,-off)
      return
    }
    // Cloth cannot pass through the wearer: it may hang away from where the
    // body carries it, and only a little closer.
    d.copy(q.x).sub(q.goal);const inward=-d.dot(q.out)-.035*unit/k
    if(inward>0)q.x.addScaledVector(q.out,inward)
    d.copy(q.x).sub(q.goal);const far=d.length()/(.20*unit/k);if(far>1)q.x.copy(q.goal).addScaledVector(d,1/far)
    for(const l of points)for(let j=0;j<2;j++){
      const A=l[j],B=l[j+1];e.copy(B).sub(A)
      const t=clamp(d.copy(q.x).sub(A).dot(e)/e.lengthSq(),0,1.12)
      const r=(lerp(radius[j],radius[j+1],Math.min(1,t))+(s.over!==undefined?.028:.017))*unit/k
      const long=e.length(),slope=q.out.dot(e)/long,flat=Math.sqrt(1-slope*slope)
      if(flat<.25)continue
      // How far outwards until the point is clear of this part of the leg.
      const tt=d.copy(q.x).sub(A).dot(e)/e.lengthSq();d.addScaledVector(e,-tt)
      const along=d.dot(q.out)/flat,aside=Math.sqrt(Math.max(0,d.lengthSq()-along*along))
      if(aside<r){
        const need=(Math.sqrt(r*r-aside*aside)-along)/flat,end=tt+need*slope/long
        if(need>0&&end>-.05&&end<1.15)q.x.addScaledVector(q.out,Math.min(need,.3))
      }
    }
    if(s.over!==undefined){ // panjabi over lungi
      const under=sheets[s.over].nodes[q.r*s.cols+q.c],gap=d.copy(q.x).sub(under.x).dot(q.out)
      if(gap<0)q.x.addScaledVector(q.out,-gap)
    }
  }
  function step(dt,floor,wind){
    time+=dt
    for(const s of sheets){
      const g=-9.81*dt*dt,keep=s.closed?.965:.975
      for(const q of s.nodes){
        if(!q.r){q.old.copy(q.x);q.x.copy(q.goal);continue}
        p.copy(q.x).sub(q.old).clampLength(0,.12).multiplyScalar(keep);q.old.copy(q.x)
        const puff=wind*(Math.sin(time*2.1+q.c*.8+q.r*.5)+.5*Math.sin(time*5.3-q.c*1.3))*dt*dt
        q.x.add(p);q.x.y+=g;q.x.addScaledVector(q.out,puff)
        // Seams and folds hold the upper part near the body.
        q.x.lerp(q.goal,s.closed?[1,.30,.10,.045][Math.min(3,q.r)]:[1,.25,.05,.02][Math.min(3,q.r)])
      }
      for(let it=0;it<6;it++){
        for(const [A,B,l,kind] of s.links){
          const want=l*unit;d.copy(B.x).sub(A.x);const len=d.length()||1e-6
          let f=0
          if(kind===0)f=len>want?.9:len<want*.9?.3:0
          // The overlap of a lungi opens when the legs need room.
          else if(kind===1)f=s.closed?(len>want*1.45?.8:len>want?.10:len<want*.72?.3:0):.5
          else if(kind===2)f=len<want*.9?.25:0
          else f=len>want*1.25?.2:len<want*.8?.12:0
          if(!f)continue
          const goal=kind===0&&len<want?want*.9:kind===1&&s.closed?(len>want*1.45?want*1.45:len<want?want*.72:want):kind===2?want*.9:kind===3?(len>want?want*1.25:want*.8):want
          const push=(len-goal)/len*f
          if(A.r)A.x.addScaledVector(d,push*.5);else B.x.addScaledVector(d,-push*.5)
          B.x.addScaledVector(d,-push*.5)
        }
        for(const q of s.nodes)if(q.r)collide(s,q)
      }
      for(const q of s.nodes){
        if(q.x.y<floor+.012){q.x.y=floor+.012;q.old.lerp(q.x,.5)}
      }
    }
  }
  return {
    sheets,
    settle(){live=false},
    // Call after the pose of this frame is complete.
    update(dt,floor=-1e9,wind=.5){
      model.updateMatrixWorld(true)
      targets()
      const hip=sheets[0].nodes[0]
      if(!live||hip.x.distanceTo(hip.goal)>.5||!Number.isFinite(sheets[0].nodes.at(-1).x.x)){reset();live=true}
      left=Math.min(left+dt,.05)
      while(left>1/60-1e-4){step(1/60,floor,wind);left-=1/60}
      for(const s of sheets)s.draw(unit)
    }
  }
}

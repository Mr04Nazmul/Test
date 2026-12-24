// Runs in the page: puts the player's skin where the graphics card puts it (the
// same rule as player/rge/volume.js) and says how far neighbouring points are
// pulled apart, how deep any of them is behind a wall and how low the lowest is.
export function drawnSkin(){
 const {man}=test.game,V=test.game.s.p.constructor;let kit
 const find=()=>{let mesh;(man.rge.group.visible?man.rge.model:man.root).traverse(o=>{if(!mesh&&o.isSkinnedMesh&&o.geometry.attributes.centre)mesh=o});return mesh}
 const prepare=mesh=>{
  const a=mesh.geometry.attributes,n=a.position.count,ix=mesh.geometry.index,edges=new Map()
  for(let i=0;i<ix.count;i+=3)for(const [x,y] of [[0,1],[1,2],[2,0]]){const p=ix.getX(i+x),q=ix.getX(i+y);edges.set(Math.min(p,q)*1e5+Math.max(p,q),[p,q])}
  const E=[...edges.values()],P=a.position.array
  return {mesh,n,a,E,L:E.map(([p,q])=>Math.hypot(P[3*p]-P[3*q],P[3*p+1]-P[3*q+1],P[3*p+2]-P[3*q+2])),X:new Float64Array(3*n),above:mesh.skeleton.bones.map(b=>mesh.skeleton.bones.indexOf(b.parent))}
 }
 // How far neighbours are pulled apart, and what lies deepest.
 const result=({skeleton,E,L,X,size,deep,low,part})=>{
  let stretch=0,torn=0
  E.forEach(([p,q],e)=>{const d=Math.hypot(X[3*p]-X[3*q],X[3*p+1]-X[3*q+1],X[3*p+2]-X[3*q+2])-L[e]*size;if(d>stretch)stretch=d;if(d>.012&&d>L[e]*size)torn++})
  return {stretch,torn,deep,low,part:part<0?'':skeleton.bones[part].name.replace(/^mixamorig[:_]?/,'')}
 }
 // A body without prepared centres: ordinary skinning, mixed with rigid motions
 // where `flesh.z` says so (volume.js).
 const plain=wall=>{
  let mesh;(man.rge.group.visible?man.rge.model:man.root).traverse(o=>{if(!mesh&&o.isSkinnedMesh&&o.geometry.attributes.flesh&&!o.geometry.attributes._hair)mesh=o})
  if(kit?.mesh!==mesh){kit=prepare(mesh);const p=new V();kit.at=new Float64Array(3*kit.n);for(let v=0;v<kit.n;v++)p.fromBufferAttribute(kit.a.position,v).applyMatrix4(mesh.bindMatrix).toArray(kit.at,3*v)}
  const {n,a,E,L,X,at}=kit,{skeleton}=mesh;mesh.updateWorldMatrix(true,true);skeleton.update()
  const B=skeleton.boneMatrices,size=Math.hypot(B[0],B[1],B[2]),N=skeleton.bones.length,Q=new Float64Array(8*N),m=mesh.matrixWorld.clone(),r=m.clone(),q=man.root.quaternion.clone()
  // Turn and move of each bone as a dual quaternion (the move counted twice).
  for(let b=0;b<N;b++){r.extractRotation(m.fromArray(B,16*b));q.setFromRotationMatrix(r).normalize();const {x,y,z,w}=q,[t,u,v]=[B[16*b+12],B[16*b+13],B[16*b+14]]
   Q.set([x,y,z,w,t*w+u*z-v*y,u*w+v*x-t*z,v*w+t*y-u*x,-t*x-u*y-v*z],8*b)}
  let deep=0,part=-1,low=1e9;const S=new Float64Array(8)
  for(let v=0;v<n;v++){
   const px=at[3*v],py=at[3*v+1],pz=at[3*v+2];let x=0,y=0,z=0,most=0,own=0;S.fill(0);const first=8*a.skinIndex.getX(v)
   for(let l=0;l<4;l++){
    const g=a.skinWeight.getComponent(v,l);if(!g)continue
    const b=a.skinIndex.getComponent(v,l),o=16*b,k=8*b,t=Q[k]*Q[first]+Q[k+1]*Q[first+1]+Q[k+2]*Q[first+2]+Q[k+3]*Q[first+3]<0?-g:g
    x+=g*(B[o]*px+B[o+4]*py+B[o+8]*pz+B[o+12]);y+=g*(B[o+1]*px+B[o+5]*py+B[o+9]*pz+B[o+13]);z+=g*(B[o+2]*px+B[o+6]*py+B[o+10]*pz+B[o+14])
    for(let c=0;c<8;c++)S[c]+=t*Q[k+c];if(g>most){most=g;own=b}
   }
   const f=a.flesh.getZ(v)
   if(f){
    const u=Math.hypot(S[0],S[1],S[2],S[3]),[i,j,k,w,I,J,K,W]=S.map(c=>c/u),ax=size*px,ay=size*py,az=size*pz
    const tx=2*(j*az-k*ay),ty=2*(k*ax-i*az),tz=2*(i*ay-j*ax)
    // The dual part times the turn undone.
    const mx=-W*i+I*w-J*k+K*j,my=-W*j+J*w-K*i+I*k,mz=-W*k+K*w-I*j+J*i
    x+=f*(ax+w*tx+j*tz-k*ty+mx-x);y+=f*(ay+w*ty+k*tx-i*tz+my-y);z+=f*(az+w*tz+i*ty-j*tx+mz-z)
   }
   X[3*v]=x;X[3*v+1]=y;X[3*v+2]=z
   if(y<low)low=y
   if(wall){const d=wall.n.x*(x-wall.p.x)+wall.n.z*(z-wall.p.z);if(-d>deep&&-d<.5){deep=-d;part=own}}
  }
  return result({skeleton,E,L,X,size,deep,low,part})
 }
 return function(wall){
  const mesh=find()
  if(!mesh)return plain(wall)
  if(kit?.mesh!==mesh)kit=prepare(mesh)
  const {n,a,E,L,X,above}=kit,{skeleton,userData}=mesh;mesh.updateWorldMatrix(true,true);skeleton.update();userData.creases.measure()
  const B=skeleton.boneMatrices,D=userData.creases.data,size=Math.hypot(B[0],B[1],B[2]),Q=new Float64Array(4*above.length),m=mesh.matrixWorld.clone(),r=m.clone(),q=man.root.quaternion.clone()
  above.forEach((u,b)=>{r.extractRotation(m.fromArray(B,16*b));q.setFromRotationMatrix(r).normalize();const s=u>=0&&q.x*Q[4*u]+q.y*Q[4*u+1]+q.z*Q[4*u+2]+q.w*Q[4*u+3]<0?-1:1;Q.set([s*q.x,s*q.y,s*q.z,s*q.w],4*b)})
  let deep=0,part=-1,low=1e9
  for(let v=0;v<n;v++){
   const four=1-a.more.getZ(v)-a.more.getW(v),cx=a.centre.getX(v),cy=a.centre.getY(v),cz=a.centre.getZ(v);let x=0,y=0,z=0,i=0,j=0,k=0,w=0,most=0,own=0
   for(let l=0;l<6;l++){
    const b=l<4?a.skinIndex.getComponent(v,l):a.more.getComponent(v,l-4),g=l<4?a.skinWeight.getComponent(v,l)*four:a.more.getComponent(v,l-2),o=16*b
    x+=g*(B[o]*cx+B[o+4]*cy+B[o+8]*cz+B[o+12]);y+=g*(B[o+1]*cx+B[o+5]*cy+B[o+9]*cz+B[o+13]);z+=g*(B[o+2]*cx+B[o+6]*cy+B[o+10]*cz+B[o+14])
    i+=g*Q[4*b];j+=g*Q[4*b+1];k+=g*Q[4*b+2];w+=g*Q[4*b+3];if(g>most){most=g;own=b}
   }
   const u=Math.hypot(i,j,k,w),px=a.position.getX(v)-cx,py=a.position.getY(v)-cy,pz=a.position.getZ(v)-cz;i/=u;j/=u;k/=u;w/=u
   const tx=2*(j*pz-k*py),ty=2*(k*px-i*pz),tz=2*(i*py-j*px)
   x+=size*(px+w*tx+j*tz-k*ty);y+=size*(py+w*ty+k*tx-i*tz);z+=size*(pz+w*tz+i*ty-j*tx)
   const h=12*a.halves.getX(v),dx=x-D[h],dy=y-D[h+1],dz=z-D[h+2],past=dx*D[h+4]+dy*D[h+5]+dz*D[h+6],e=Math.min(1,Math.max(0,(dx*D[h+8]+dy*D[h+9]+dz*D[h+10])/.03)),up=a.halves.getZ(v)
   const f=(up*Math.max(0,-past)-(1-up)*Math.max(0,past))*a.halves.getY(v)*D[h+3]*e*e*(3-2*e)
   X[3*v]=x+f*D[h+4];X[3*v+1]=y+f*D[h+5];X[3*v+2]=z+f*D[h+6]
   if(X[3*v+1]<low)low=X[3*v+1]
   if(wall){const d=wall.n.x*(X[3*v]-wall.p.x)+wall.n.z*(X[3*v+2]-wall.p.z);if(-d>deep&&-d<.5){deep=-d;part=own}}
  }
  return result({skeleton,E,L,X,size,deep,low,part})
 }
}

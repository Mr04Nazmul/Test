// The police wear a uniform: deep blue shirt, dark trousers, belt, boots, a
// badge and a peaked cap, over the figures the village has.
import * as T from 'three'
const V=T.Vector3
// What of a body is under the shirt, whatever colour his own was: the trunk, the
// shoulders and the arms as far as the elbow.
function shirtOf(mesh){
 const {skinIndex:at,skinWeight:w}=mesh.geometry.attributes,n=at.count,out=new Float32Array(n),names=mesh.skeleton.bones.map(b=>b.name),p=new V(),a=new V(),b=new V()
 const on=names.map(n=>/Spine|Shoulder|Hips/.test(n)||/(Left|Right)Arm$/.test(n)?1:0),fore=names.map(n=>/ForeArm$/.test(n))
 const ends=mesh.skeleton.bones.map((o,i)=>fore[i]?[o.getWorldPosition(new V()),o.children.find(c=>/Hand$/.test(c.name))?.getWorldPosition(new V())]:null)
 for(let i=0;i<n;i++){
  let k=0
  for(let j=0;j<4;j++){
   const q=at.getComponent(i,j),x=w.getComponent(i,j);if(!x)continue
   if(on[q])k+=x
   else if(ends[q]?.[1]){mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);a.copy(ends[q][0]);b.copy(ends[q][1]).sub(a);if(p.sub(a).dot(b)/b.lengthSq()<.1)k+=x}
  }
  out[i]=k
 }
 return out
}
export function uniform(model,h,appearance,rank=0,whole=false){
 model.updateMatrixWorld(true)
 let chin=.87;const v=new V(),scarf=appearance===5&&!whole,worn=[]
 {const b=model.getObjectByName('mixamorigHead')||model.getObjectByName('mixamorig:Head');if(b)chin=b.getWorldPosition(new V()).y/h}
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const n=mesh.geometry.attributes.position.count,where=new Float32Array(n*3)
  for(let i=0;i<n;i++){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);where[i*3]=v.x/h;where[i*3+1]=v.y/h;where[i*3+2]=v.z/h}
  mesh.geometry=mesh.geometry.clone();mesh.geometry.setAttribute('where',new T.BufferAttribute(where,3))
  if(whole)mesh.geometry.setAttribute('wear',new T.BufferAttribute(shirtOf(mesh),1))
  mesh.material=mesh.material.clone();worn.push(mesh)
 })
 // The muscles have their say in the same material, and come first.
 const paint=()=>worn.forEach(mesh=>{
  const m=mesh.material,before=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m)
  m.customProgramCacheKey=()=>'uniform'+scarf+whole+chin.toFixed(4)+(key?.()||'')
  m.onBeforeCompile=(s,r)=>{
   before?.call(m,s,r)
   s.vertexShader='attribute vec3 where;varying vec3 vWhere;'+(whole?'attribute float wear;varying float vWear;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWhere=where;'+(whole?'vWear=wear;':''))
   s.fragmentShader='varying vec3 vWhere;'+(whole?'varying float vWear;':'')+'\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 c=diffuseColor.rgb;float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/max(hi,.001),l=dot(c,vec3(.3,.59,.11));
    float x=abs(vWhere.x),y=vWhere.y,trunk=1.-smoothstep(.115,.13,x);
    // Skin is warm: more red than blue. The shirt is not, but for the scarf of one of them.
    float cloth=1.-smoothstep(.50,.62,(c.r-c.b)/max(hi,.001));
    ${scarf?'cloth=max(cloth,trunk*(1.-smoothstep(.835,.85,y)));':''}
    float shirt=smoothstep(.515,.525,y)*(1.-smoothstep(.865,.88,y))*max(cloth,trunk*(1.-smoothstep(.80,.82,y)));
    ${whole?'shirt=max(shirt*step(.12,vWear),smoothstep(.515,.525,y)*smoothstep(.46,.54,vWear));':''}
    // A dark beard is no cloth: over the throat the shirt ends sooner.
    ${whole?'':'//'} if(vWear<.5)
    shirt*=1.-step(.02,vWhere.z)*(1.-smoothstep(.045,.06,x))*smoothstep(${(chin-.022).toFixed(4)},${(chin-.012).toFixed(4)},y);
    float legs=1.-smoothstep(.515,.525,y);legs*=1.-smoothstep(.17,.2,x);
    ${whole?'if(y<.52)shirt=0.;else legs=0.;if(y<.52&&x<.17)legs=1.;else if(y<.526)shirt=step(.4,vWear);':''}
    float fold=clamp(l*1.5,.35,1.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.085,.20)*(.55+fold*.75),shirt);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.026,.052)*(.8+l*2.2),legs);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.011,.011),(1.-smoothstep(.055,.062,y)));
    // Buttons down the front and the shoulder boards.
    float front=step(0.,vWhere.z)*(1.-smoothstep(.0035,.005,x))*step(.53,y)*step(y,.80)*step(.62,fract(y*22.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.50,.22),front*.9);}`)
  }
 })
 const mat=(color,rough=.6,metal=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,side:T.DoubleSide}),navy=mat(0x0d1830,.8),black=mat(0x0c0d10,.35,.1),brass=mat(0xd2ab4c,.3,.75),red=mat(0xa3202a,.6)
 const bone=n=>model.getObjectByName('mixamorig'+n)||model.getObjectByName('mixamorig:'+n)
 const fix=(o,b)=>{o.traverse(m=>{if(m.isMesh)m.castShadow=true});model.add(o);o.updateMatrixWorld(true);bone(b)?.attach(o)}
 // How wide the figure is at some height, front and back, so things lie on it.
 function girth(y0,y1,wide=.2){let a=9,b=-9,l=9,r=-9;model.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const w=mesh.geometry.attributes.where;for(let i=0;i<w.count;i+=2){const y=w.getY(i);if(y<y0||y>y1||Math.abs(w.getX(i))>wide)continue;a=Math.min(a,w.getZ(i));b=Math.max(b,w.getZ(i));l=Math.min(l,w.getX(i));r=Math.max(r,w.getX(i))}});return {z:(a+b)/2*h,d:(b-a)/2*h,x:(l+r)/2*h,w:(r-l)/2*h,front:b*h}}
 const skull=girth(.945,.965),belly=girth(.545,.56,.14),chest=girth(.72,.75,.1)
 {const cap=new T.Group(),rx=skull.w+.012,rz=skull.d+.014,k=rx/rz
  const lathe=(p,m)=>{const o=new T.Mesh(new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x*rz,y)),32),m);cap.add(o);return o}
  lathe([[1.02,0],[1.03,.042]],black);lathe([[1.03,.042],[1.10,.058],[1.32,.088],[1.34,.096],[1.22,.106],[.6,.112],[0,.113]],navy);lathe([[1.335,.089],[1.35,.0935],[1.335,.098]],red)
  // The peak, over the eyes.
  const peak=new T.Shape(),n=20;for(let i=0;i<=n;i++){const a=-1.12+2.24*i/n,x=Math.sin(a)*1.03*rz,y=Math.cos(a)*1.03*rz;i?peak.lineTo(x,y):peak.moveTo(x,y)}
  for(let i=n;i>=0;i--){const a=-1.12+2.24*i/n,r=1.03*rz+.058*Math.cos(a*1.35)**1;peak.lineTo(Math.sin(a)*Math.max(r,1.03*rz),Math.cos(a)*Math.max(r,1.03*rz))}
  const p=new T.Mesh(new T.ExtrudeGeometry(peak,{depth:.004,bevelEnabled:false}),black);p.rotation.set(Math.PI/2-.0,0,0);p.position.y=.006;const tip=new T.Group();tip.add(p);tip.position.z=0;tip.rotation.x=.16;tip.position.y=.012;cap.add(tip)
  const badge=new T.Mesh(new T.SphereGeometry(.018,14,10),brass);badge.scale.set(1,1.25,.35);badge.position.set(0,.058,1.13*rz);cap.add(badge)
  cap.scale.x=k;cap.position.set(skull.x,.945*h,skull.z);cap.rotation.x=-.06;fix(cap,'Head')}
 {const belt=new T.Group(),ring=new T.Mesh(new T.CylinderGeometry(1,1,.042,36,1,true),black);ring.scale.set(belly.w+.008,1,belly.d+.018);ring.position.z=-.008;belt.add(ring)
  const buckle=new T.Mesh(new T.BoxGeometry(.05,.036,.008),brass);buckle.position.z=belly.d+.010;belt.add(buckle)
  const pouch=new T.Mesh(new T.BoxGeometry(.035,.15,.065),black);pouch.position.set(-belly.w-.016,-.055,0);belt.add(pouch)
  const set=new T.Mesh(new T.BoxGeometry(.03,.10,.045),black);set.position.set(belly.w+.014,-.02,0);belt.add(set)
  belt.position.set(belly.x,.547*h,belly.z);fix(belt,'Hips')}
 {const tag=new T.Mesh(new T.BoxGeometry(.062,.015,.004),brass);tag.position.set(-.075,.738*h,chest.front-.006);fix(tag,'Spine2')
  const star=new T.Mesh(new T.CylinderGeometry(.018,.018,.005,8),brass);star.rotation.x=Math.PI/2;star.position.set(.075,.742*h,chest.front-.006);fix(star,'Spine2')}
 // Stripes or stars on the shoulders.
 for(const k of [1,-1]){const b=bone((k>0?'Left':'Right')+'Arm')?.getWorldPosition(new V());if(!b)continue
  const o=new T.Mesh(new T.BoxGeometry(.085,.008,.045),navy);o.position.set(b.x-k*.035,b.y+.062*h/1.67,b.z);o.rotation.z=-k*.22;for(let i=0;i<1+rank;i++){const d=new T.Mesh(new T.BoxGeometry(.012,.006,.03),brass);d.position.set((i-.5*rank)*.022,.006,0);o.add(d)}
  fix(o,'Spine2')}
 return paint
}

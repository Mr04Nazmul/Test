// 150 school students from twelve heads and two uniforms. Each student also gets a
// seeded face shape, skin tone, hair tone, height and build. The uniform never changes.
import * as T from 'three'

import {SLIDERS} from './roster.js'
import {chart,plate,hold,free,facedMaterial} from '../lips.js'
import {CUT,GARB,outfit} from './clothes.js'
// Face landmarks in metres, measured on each base model in its bind pose.
const px=(s,top,o)=>Object.fromEntries(Object.entries(o).map(([k,[x,y]])=>[k,[x*s,top-y*s]]))
const FACE={
  boy:{s:.000325,front:.03,...px(.000325,1.5,{eye:[98,405],brow:[95,355],nose:[0,495],mouth:[0,580],chin:[0,690],jaw:[170,610],cheek:[130,510],ear:[240,455],neck:[0,745],hair:[0,130]})},
  girl:{s:.0003163,front:.05,...px(.0003163,1.4133,{eye:[95,355],brow:[95,292],nose:[0,435],mouth:[0,528],chin:[0,630],jaw:[150,560],cheek:[130,455],ear:[230,415],neck:[0,690],hair:[0,90]})},
}
// Skin tone multipliers keep every head within a natural local range.
const TONE={b1:[.68,1.02],b2:[1.1,1.9],b3:[1.15,2.1],b4:[.62,.88],b5:[.8,1.35],b6:[.78,1.25],g1:[.62,.98],g2:[1.1,2],g3:[.95,1.6],g4:[.62,.88],g5:[.75,1.25],g6:[.72,1.2]}
// Pale source heads are warmed as well as deepened.
const WARM={b4:[1.05,.82,.62],g4:[1.05,.82,.66],b1:[1.05,.95,.84],b6:[1.1,.93,.78],g1:[1.05,.95,.85]}
// Height where the skin of the head hands over to the skin of the body.
const SEAM={boy:1.254,girl:1.192}
const bell=(v,w)=>Math.exp(-(v*v)/(w*w))
const ramp=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}

// Moves one bind-pose position by slider values between -1 and 1.
function shape(p,m,f){
  const {s}=f,x=p.x,y=p.y,z=p.z,ax=Math.abs(x),side=Math.tanh(x/(35*s))
  const up=ramp(f.neck[1],f.chin[1]+40*s,y)
  if(!up)return p
  const front=ramp(f.front-.03,f.front+.03,z)*up
  const near=(q,w,h)=>bell(ax-q[0],w*s)*bell(y-q[1],h*s)
  let dx=0,dy=0,dz=0,g
  dx+=x*.075*m.face*up
  dx+=x*.13*m.jaw*bell(y-f.jaw[1],80*s)*up
  g=near(f.chin,130,75)*front;dy-=20*s*m.chin*g;dz+=7*s*m.chin*g
  g=near(f.cheek,75,75)*front;dx+=side*11*s*m.cheek*g;dz+=9*s*m.cheek*g
  g=near(f.nose,60,42)*front;dx+=x*.26*m.noseWidth*g
  g=near(f.nose,42,65)*front;dz+=13*s*m.noseLength*g;dy-=7*s*m.noseLength*g
  g=near(f.eye,58,42)*front;dx+=side*(ax-f.eye[0])*.09*m.eyeSize*g;dy+=(y-f.eye[1])*.16*m.eyeSize*g
  g=near(f.eye,75,75)*front;dx+=side*8*s*m.eyeGap*g
  g=near(f.brow,100,30)*front;dy+=10*s*m.brow*g
  g=near(f.mouth,85,32)*front;dy+=(y-f.mouth[1])*.34*m.lips*g;dz+=4*s*m.lips*g
  g=near(f.mouth,110,42)*front;dx+=x*.16*m.mouth*g
  g=near(f.ear,45,80)*up*(1-front);dx+=side*13*s*m.ears*g
  g=ramp(f.brow[1]+40*s,f.hair[1]+60*s,y);dy+=20*s*m.hair*g;dx+=x*.05*m.hair*g
  p.set(x+dx,y+dy,z+dz)
  // Younger, smaller children have slightly larger heads.
  p.x+=p.x*m.head*up;p.z+=p.z*m.head*up;p.y+=(p.y-f.neck[1])*m.head*up
  return p
}

function tint(material,o){
  const m=material.clone()
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{skinTone:{value:o.skin},hairTone:{value:o.hair},neckTone:{value:o.neck},seam:{value:new T.Vector2(o.seam,o.part)}})
    s.vertexShader='varying vec3 vBind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBind=position;')
    if(o.wear){s.uniforms.wearA=o.wear.one;s.uniforms.wearB=o.wear.two;s.vertexShader='uniform vec4 wearB;\n'+CUT+s.vertexShader.replace('vBind=position;','vBind=position;transformed=cut(transformed,wearB.w);')}
    s.fragmentShader=(o.wear?'#define WEAR\n#define wearP vBind\nuniform vec4 wearA,wearB;\n':'')+'uniform vec3 skinTone,hairTone,neckTone;uniform vec2 seam;varying vec3 vBind;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      ${GARB}
      {vec3 k=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float top=max(k.r,max(k.g,k.b)),sat=(k.r-k.b)/top;
       float skin=(seam.y>0.?smoothstep(.07,.17,sat):smoothstep(.22,.36,sat))*smoothstep(.13,.24,k.r)*(1.-garb);
       float dark=(1.-smoothstep(.16,.26,top))*(1.-skin),rise=vBind.y-seam.x;
       bool neck=abs(vBind.x)<.075&&abs(rise)<.075;
       // Both skins stop at one clean line and share one colour beside it.
       if(neck&&skin>.35&&rise*seam.y<-.0015)discard;
       diffuseColor.rgb*=mix(vec3(1.),skinTone,skin);diffuseColor.rgb+=hairTone*dark;
       if(neck)diffuseColor.rgb=mix(diffuseColor.rgb,neckTone,skin*(1.-smoothstep(.004,seam.y>0.?.022:.05,abs(rise))));}`)
  }
  m.customProgramCacheKey=()=>'student-skin'+!!o.wear
  if(o.face)facedMaterial(m,o.face.id,o.face.picture,o.face.own,new T.Vector3(0,1,0))
  return m
}

// Heads arrive unskinned. They follow the head, neck and upper spine by height.
function weigh(p,f,joints,index,weight,i){
  const head=ramp(f.neck[1]+.004,f.chin[1]+.01,p.y),chest=1-ramp(f.neck[1]-.05,f.neck[1]-.012,p.y)
  index.set([joints.Head,joints.Neck,joints.Spine2,0],i*4);weight.set([head,(1-head)*(1-chest),(1-head)*chest,0],i*4)
}

// Where on the face each point is; the pictures in characters/faces are measured from there.
export const headLips=(g,kind)=>{if(!g.attributes.lip)chart(g,(i,v)=>{v.fromBufferAttribute(g.attributes.position,i);v.y-=FACE[kind].mouth[1]-.06},(i,v)=>v.fromBufferAttribute(g.attributes.normal,i))}

function mould(geometry,a,joints){
  const g=new T.BufferGeometry(),p=geometry.attributes.position,n=geometry.attributes.normal,count=p.count,out=new Float32Array(count*3),v=new T.Vector3()
  const m={...a.face,head:(1.5-a.height)*.32},f=FACE[a.kind],index=new Uint16Array(count*4),weight=new Float32Array(count*4),nor=new Float32Array(count*3),flip=a.mirror?-1:1
  for(let i=0;i<count;i++){
    v.fromBufferAttribute(p,i);v.x*=flip;shape(v,m,f).toArray(out,i*3);weigh(v,f,joints,index,weight,i)
    nor[i*3]=n.getX(i)*flip;nor[i*3+1]=n.getY(i);nor[i*3+2]=n.getZ(i)
  }
  g.setAttribute('position',new T.BufferAttribute(out,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',geometry.attributes.uv)
  g.setAttribute('skinIndex',new T.BufferAttribute(index,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  headLips(geometry,a.kind);const l=geometry.attributes.lip.array.slice();if(a.mirror)for(let i=0;i<count;i++)l[i*4]*=-1;g.setAttribute('lip',new T.BufferAttribute(l,4))
  if(a.mirror){const q=geometry.index.array.slice();for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+2];q[i+2]=t}g.setIndex(new T.BufferAttribute(q,1))}else g.setIndex(geometry.index)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.75,0),1.2)
  return g
}

// base: {boy, girl, b1…g6} of loaded GLTFs. tones: models/tones.json.
// Bags are dyed: the weave and shading stay, the colour is the child's own.
function dye(material,color,mean){
  const m=material.clone(),c={value:new T.Color(color)}
  m.onBeforeCompile=s=>{
    s.uniforms.dye=c;s.uniforms.dyeMean={value:mean}
    s.fragmentShader='uniform vec3 dye;uniform float dyeMean;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      diffuseColor.rgb=dye*clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/dyeMean,.25,1.9);`)
  }
  m.customProgramCacheKey=()=>'student-dye'
  return m
}

// A small stack of books in bind-pose space, spine down in the curled fingers.
function stack(a,at,edge,hug){
  const s=a.hand==='Left'?1:-1,pos=[],nor=[],col=[],c=new T.Color(),g=new T.BufferGeometry()
  const box=(x0,x1,y0,y1,z0,z1,color)=>{
    const b=new T.BoxGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed().translate(s*(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
    c.set(color);pos.push(...b.attributes.position.array);nor.push(...b.attributes.normal.array);for(let i=0;i<36;i++)col.push(c.r,c.g,c.b);b.dispose()
  }
  let y=at.y-.017
  a.books.forEach((color,i)=>{
    const h=[.225,.205,.19][i],w=[.165,.152,.14][i],t=[.015,.011,.013][i],e=edge,z=at.z,k=.0016
    box(e-h+.004,e-.003,y-t+k,y-k,z-w/2+.004,z+w/2-.003,'#efe6cf')
    box(e-h,e,y-k,y,z-w/2,z+w/2,color);box(e-h,e,y-t,y-t+k,z-w/2,z+w/2,color);box(e-h,e,y-t,y,z-w/2,z-w/2+k,color)
    for(const f of [y+.0003,y-t-.0003])box(e-h*.8,e-h*.55,f-.0002,f+.0002,z-w*.27,z+w*.27,'#f6f1e2')
    y-=t+.0008
  })
  // Hugged books stand upright: turn the stack a quarter under the palm.
  if(hug)for(const q of [pos,nor])for(let i=0;i<q.length;i+=3){
    const o=q===pos,x=q[i]-(o?s*(edge-.11):0),z=q[i+2]-(o?at.z:0);q[i]=-z*s+(o?s*(edge-.045):0);q[i+2]=x*s+(o?at.z+.01:0)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  return g
}
const PAPER=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})

export function createStudent(a,base,tones,clone){
  const body=clone(base[a.kind].scene),model=new T.Group(),bodies=[],source=[],f=base[a.head].scene
  const bags=[],spare=[]
  body.traverse(o=>{if(!o.isSkinnedMesh)return;const n=+o.name.at(-1),part=o.name.slice(0,-1);if(part===a.kind)bodies[n]=o;else if(part===a.carry)bags[n]=o;else spare.push(o)})
  spare.forEach(o=>o.removeFromParent())
 ;f.traverse(o=>{if(o.isMesh)source[+o.name.at(-1)]=o})
  const k=a.height/(a.kind==='boy'?1.5:1.46);body.scale.set(k*a.build,k,k*a.build);model.add(body);model.name=a.id
  const [lo,hi]=TONE[a.head],t=lo+(hi-lo)*a.tone,w=WARM[a.head]||[1,1,1]
  const tone=new T.Color(t*w[0]*(1+.04*a.warm),t*w[1],t*w[2]*(1-.06*a.warm)),own=tone.toArray()
  // Arms and feet take the colour of this child's own face.
  const skin=new T.Color(...[0,1,2].map(i=>own[i]*tones[a.head][i]/tones[a.kind][i]))
  const neck=new T.Color(...[0,1,2].map(i=>own[i]*tones[a.head][i]*.86)),seam=SEAM[a.kind]
  const hair=new T.Color(.012,.006,.003).multiplyScalar(a.hair*a.hair*2.2),none=new T.Color(0,0,0)
  const wear={one:{value:new T.Vector4(0,0,0,0)},two:{value:new T.Vector4(0,0,0,0)}},drawn={faceA:{value:new T.Vector4()},faceB:{value:new T.Vector4()},faceC:{value:new T.Vector2()}},picture=hold(plate(a.head)),cloth=tint(bodies[0].material,{wear,skin,hair:none,neck,seam,part:-1}),face=tint(source[0].material,{skin:tone,hair:a.head==='g6'?none:hair,neck,seam,part:1,face:{id:a.head,picture,own:drawn}})
  const skeleton=bodies[0].skeleton,bind=bodies[0].bindMatrix,joints={}
  skeleton.bones.forEach((b,i)=>{joints[b.name.replace(/^mixamorig[:_]?/,'')]=i})
  const heads=bodies.map(b=>{const h=new T.SkinnedMesh(undefined,face);h.bind(skeleton,bind);b.parent.add(h);h.visible=b.visible=false;b.material=cloth;return h})
  if(bags.length){const m=dye(bags[0].material,a.color,a.carry==='sling'?(a.kind==='boy'?.42:.045):.62);bags.forEach(b=>{b.material=m;b.visible=false})}
  let books=null;const hands={full:false}
  if(a.carry==='books'){
    const inv=n=>skeleton.boneInverses[joints[a.hand+n]],spot=n=>new T.Matrix4().copy(inv(n)).invert(),p=n=>new T.Vector3().setFromMatrixPosition(spot(n)),s=a.hand==='Left'?1:-1
    const turn=n=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(spot(n))),bone=n=>skeleton.bones[joints[a.hand+n]],hug=a.kind==='girl'
    // A held bone keeps its pose whatever clip or motion capture is playing.
    const hold=(n,q)=>{const b=bone(n);if(!b)return;q=q.clone();b.updateMatrix=function(){if(hands.full)this.quaternion.copy(q);T.Object3D.prototype.updateMatrix.call(this)}}
    books=new T.Mesh(stack(a,p('HandMiddle1'),Math.abs(p('HandMiddle2').x)+.006,hug),PAPER)
    books.matrixAutoUpdate=false;books.matrix.copy(inv('Hand'));bone('Hand').add(books)
    for(const f of ['Index','Middle','Ring','Pinky'])(hug?[.1,.16,.2]:[.12,1.45,a.books.length>1?.5:1]).forEach((angle,i)=>{
      const n='Hand'+f+(i+1),b=bone(n);if(!b)return
      const axis=new T.Vector3(0,0,1).applyQuaternion(turn(n).invert()).normalize()
      hold(n,b.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,-s*angle)))
    })
    if(hug){
      // Turn from the T-pose so the arm runs along `to` with the palm side facing `palm`.
      const aim=(to,palm)=>{const x=new T.Vector3(...to).normalize(),y=new T.Vector3(...palm).negate();y.addScaledVector(x,-y.dot(x)).normalize();const X=x.clone().multiplyScalar(s);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,y,new T.Vector3().crossVectors(X,y)))}
      const thick=.014*(a.books.length-1)
      const pose={Shoulder:new T.Quaternion(),Arm:aim([s*.34,-.92,.3+thick*2],[-s,-.3,0]),ForeArm:aim([-s*.62,.42,.66+thick*3],[-s*.4,0,-1]),Hand:aim([-s*.93,.34,-.05],[0,.05,-1])}
      hold('Shoulder',bone('Shoulder').quaternion)
      let above=pose.Shoulder.clone().multiply(turn('Shoulder'))
      for(const n of ['Arm','ForeArm','Hand']){const q=pose[n].clone().multiply(turn(n));hold(n,above.clone().invert().multiply(q));above=q}
    }
  }
  let level=-1
  function detail(n){
    if(n===level)return
    if(level>=0){bodies[level].visible=heads[level].visible=false;if(bags[level])bags[level].visible=false}
    // The full head is only kept while someone stands close by.
    if(level===0){heads[0].geometry.dispose();heads[0].geometry=new T.BufferGeometry();heads[0].ready=false}
    if(!heads[n].ready){heads[n].geometry=mould(source[n].geometry,a,joints);heads[n].ready=true}
    bodies[n].visible=heads[n].visible=true;if(bags[n])bags[n].visible=hands.full;level=n
  }
  detail(1)
  // Books and bag are only carried on the way; in class they lie by the bench.
  function carry(on){if(on===hands.full)return;hands.full=on;if(books)books.visible=on;if(bags[level])bags[level].visible=on;if(!on)for(const [b,q] of rest)b.quaternion.copy(q)}
  const rest=skeleton.bones.filter(b=>/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(b.name)).map(b=>[b,b.quaternion.clone()])
  if(books)books.visible=false
  const bones=Object.fromEntries(skeleton.bones.map(b=>[b.name.replace(/^mixamorig[:_]?/,''),b]))
  function dispose(){free(picture);model.removeFromParent();for(const h of heads)h.geometry.dispose();books?.geometry.dispose();for(const m of [cloth,face,bags[0]?.material])m?.dispose();skeleton.dispose()}
  let home=false;function dress(on){if(on===home)return;home=on;const o=outfit(a);wear.one.value.fromArray(on?o.one:o.off);wear.two.value.fromArray(on?o.two:o.off)}
  // `pulls` as they come from face/feel.js.
  const mien=e=>{if(e){drawn.faceA.value.copy(e.A);drawn.faceB.value.copy(e.B);drawn.faceC.value.copy(e.C);if(a.mirror)drawn.faceC.value.x*=-1}else{drawn.faceA.value.set(0,0,0,0);drawn.faceB.value.set(0,0,0,0);drawn.faceC.value.set(0,0)}}
  return {...a,mien,dress,model,body,bones,rest,carry,dispose,meshes:[...bodies,...heads,...bags,...(books?[books]:[])],detail,get level(){return level}}
}

// The colours of one child, for the figures drawn in the distance.
export function colours(a,tones){
  const [lo,hi]=TONE[a.head],t=lo+(hi-lo)*a.tone,w=WARM[a.head]||[1,1,1],tone=new T.Color(t*w[0]*(1+.04*a.warm),t*w[1],t*w[2]*(1-.06*a.warm)),own=tone.toArray()
  return {face:tone,skin:new T.Color(...[0,1,2].map(i=>own[i]*tones[a.head][i]/tones[a.kind][i])),hair:a.head==='g6'?new T.Color(0,0,0):new T.Color(.012,.006,.003).multiplyScalar(a.hair*a.hair*2.2),bag:a.color&&new T.Color(a.color),mean:new T.Color(a.carry==='sling'?(a.kind==='boy'?.42:.045):.62,0,0)}
}
// A head for the crowd: as it came, following the same bones.
export function crowdHead(geometry,kind,index,id){
  const g=geometry.clone(),p=g.attributes.position,I=new Uint16Array(p.count*4),W=new Float32Array(p.count*4),v=new T.Vector3();for(let i=0;i<p.count;i++)weigh(v.fromBufferAttribute(p,i),FACE[kind],index,I,W,i)
  g.setAttribute('skinIndex',new T.BufferAttribute(I,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4))
  headLips(g,kind);return g
}

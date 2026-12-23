import {BufferAttribute,MathUtils,Matrix4,Quaternion,ShaderChunk,Vector3 as V} from 'three'

// Calf against thigh, forearm against upper arm. Bones fold as if there were
// nothing around them; flesh stops at flesh and flattens. Both sides of a fold
// are held at the plane that halves it, so that the fold is one clean crease and
// neither limb comes out through the other.
const FOLDS=['Left','Right'].flatMap(s=>[[s+'Arm',s+'ForeArm',s+'Hand'],[s+'UpLeg',s+'Leg',s+'Foot']])
function creases(mesh){
  const g=mesh.geometry,{bones}=mesh.skeleton,names=bones.map(b=>b.name.replace(/^mixamorig[:_]?/,''))
  const at=FOLDS.map(f=>f.map(n=>names.indexOf(n)))
  if(at.flat().includes(-1))return
  if(!g.attributes.halves){
    // Which fold a point belongs to, how much, and how far it is on the upper side.
    const {skinIndex:I,skinWeight:W,more}=g.attributes,n=I.count,out=new Float32Array(3*n)
    const place=new Map();FOLDS.forEach((f,k)=>f.forEach((name,j)=>{place.set(names.indexOf(name),[k,j])}))
    names.forEach((name,i)=>{const m=name.match(/^(Left|Right)Hand./);if(m)place.set(i,[m[1]==='Left'?0:2,2])})
    for(let i=0;i<n;i++){
      const up=[0,0,0,0],low=[0,0,0,0],four=1-more.getZ(i)-more.getW(i)
      const add=(b,w)=>{const p=place.get(b);if(p)(p[1]?low:up)[p[0]]+=w}
      for(let j=0;j<4;j++)add(I.getComponent(i,j),W.getComponent(i,j)*four)
      for(let j=0;j<2;j++)add(more.getComponent(i,j),more.getComponent(i,j+2))
      let k=0;for(let j=1;j<4;j++)if(up[j]+low[j]>up[k]+low[k])k=j
      const all=up[k]+low[k]
      out.set([k,MathUtils.smoothstep(all,.45,.8),all?up[k]/all:0],3*i)
    }
    g.setAttribute('halves',new BufferAttribute(out,3))
  }
  const data=new Float32Array(48),P=bones=>bones.map(b=>new V().setFromMatrixPosition(b.matrixWorld))
  const measure=()=>at.forEach((ids,k)=>{
    const [a,b,c]=P(ids.map(i=>bones[i])),u=a.sub(b).normalize(),f=c.sub(b).normalize()
    const much=MathUtils.smoothstep(-u.dot(f),-.75,.1)
    b.toArray(data,12*k);data[12*k+3]=1-much
    u.clone().sub(f).normalize().toArray(data,12*k+4);u.add(f).normalize().toArray(data,12*k+8)
  })
  mesh.userData.creases={data,measure}
  return {data,measure}
}

// Skin the whole body with dual quaternions. Averaging rotated positions, as
// ordinary skinning does, pinches a bent joint flat like folded paper. Mixing
// the rigid motions keeps the flesh around it.
// The player's body comes with a centre of rotation for every point instead (see
// bake-joints.mjs): it turns by the mixed rotation about a centre that is moved
// by ordinary skinning. One smooth rule for the whole body, so there is no line
// where two rules meet and nothing can crack, pinch or swell.
// Bone matrices include the common model scale, so normalize before extraction.
export function bodyVolume(mesh){
  const skeleton=mesh.skeleton,n=skeleton.bones.length
  const rotations=new Float32Array(n*4)
  const m=new Matrix4(),q=new Quaternion(),p=new Quaternion()
  const centred=!!mesh.geometry.attributes.centre
  const above=skeleton.bones.map(b=>skeleton.bones.indexOf(b.parent))
  const crease=centred&&creases(mesh)
  const before=mesh.onBeforeRender
  let frame=-1
  mesh.onBeforeRender=function(renderer,...args){
    before.call(this,renderer,...args)
    if(renderer.info.render.frame===frame)return
    frame=renderer.info.render.frame
    // The renderer skips the bone texture in a frame after one that drew the
    // figure's shadow. Turns of now with places of then pull the limbs apart.
    skeleton.update()
    crease&&crease.measure()
    for(let i=0;i<n;i++){
      m.multiplyMatrices(skeleton.bones[i].matrixWorld,skeleton.boneInverses[i])
      m.extractRotation(m)
      q.setFromRotationMatrix(m).normalize()
      // q and -q are the same turn. Keep each bone on the side of its parent, or
      // the mixture would go the long way round at some points and not at others.
      if(centred&&above[i]>=0&&q.dot(p.fromArray(rotations,4*above[i]))<0)q.set(-q.x,-q.y,-q.z,-q.w)
      q.toArray(rotations,4*i)
    }
  }
  if(centred)return shader=>{
    shader.uniforms.boneTurn={value:rotations}
    shader.uniforms.crease={value:crease?crease.data:new Float32Array(48)}
    shader.vertexShader=`
      attribute vec3 centre;
      attribute vec3 halves;
      uniform vec4 crease[12];
      attribute vec4 more;
      uniform vec4 boneTurn[${n}];
      vec3 rotateQ(vec4 q,vec3 p){
        return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
      }
    `+shader.vertexShader.replace('#include <skinbase_vertex>',`
      #include <skinbase_vertex>
      vec4 mixQ=boneTurn[int(skinIndex.x)]*skinWeight.x+boneTurn[int(skinIndex.y)]*skinWeight.y
        +boneTurn[int(skinIndex.z)]*skinWeight.z+boneTurn[int(skinIndex.w)]*skinWeight.w;
      float four=1.-more.z-more.w;
      mixQ=mixQ*four+boneTurn[int(more.x)]*more.z+boneTurn[int(more.y)]*more.w;
      vec4 qr=mixQ/max(length(mixQ),.00001);
      vec4 middle=bindMatrix*vec4(centre,1.);
    `).replace('#include <skinnormal_vertex>',`
      objectNormal=mat3(bindMatrixInverse)*rotateQ(qr,mat3(bindMatrix)*objectNormal);
    `).replace('#include <skinning_vertex>',`
      vec4 skinVertex=bindMatrix*vec4(transformed,1.);
      vec4 carried=boneMatX*middle*skinWeight.x+boneMatY*middle*skinWeight.y
        +boneMatZ*middle*skinWeight.z+boneMatW*middle*skinWeight.w;
      carried=carried*four+getBoneMatrix(more.x)*middle*more.z+getBoneMatrix(more.y)*middle*more.w;
      vec3 placed=carried.xyz+rotateQ(qr,skinVertex.xyz-middle.xyz)*length(boneMatX[0].xyz);
      int bent=3*int(halves.x+.5);
      vec3 off=placed-crease[bent].xyz;
      float past=dot(off,crease[bent+1].xyz);
      placed+=crease[bent+1].xyz*(halves.z*max(0.,-past)-(1.-halves.z)*max(0.,past))
        *halves.y*crease[bent].w*smoothstep(0.,.03,dot(off,crease[bent+2].xyz));
      transformed=(bindMatrixInverse*vec4(placed,1.)).xyz;
    `)
    // In the corner of a crease the skin doubles over. Which way it is wound
    // says nothing there; what counts is whether its outside faces the eye.
    // Without this such spots are lit from within, as black as holes.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ?','gl_FrontFacing||dot(vNormal,vViewPosition)>0. ?'))
  }
  return shader=>{
    shader.uniforms.boneTurn={value:rotations}
    shader.vertexShader=`
      uniform vec4 boneTurn[${n}];
      vec4 productQ(vec4 a,vec4 b){
        return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));
      }
      vec3 rotateQ(vec4 q,vec3 p){
        return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
      }
      vec4 matchQ(vec4 q,vec4 refQ){return dot(q,refQ)<0.?-q:q;}
    `+shader.vertexShader.replace('#include <skinbase_vertex>',`
      #include <skinbase_vertex>
      vec4 a=boneTurn[int(skinIndex.x)];
      vec4 b=matchQ(boneTurn[int(skinIndex.y)],a)*skinWeight.y;
      vec4 c=matchQ(boneTurn[int(skinIndex.z)],a)*skinWeight.z;
      vec4 d=matchQ(boneTurn[int(skinIndex.w)],a)*skinWeight.w;
      a*=skinWeight.x;
      vec4 sumQ=a+b+c+d;
      float normQ=max(length(sumQ),.00001);
      vec4 qr=sumQ/normQ;
      vec4 dual=(productQ(vec4(boneMatX[3].xyz,0.),a)+productQ(vec4(boneMatY[3].xyz,0.),b)
        +productQ(vec4(boneMatZ[3].xyz,0.),c)+productQ(vec4(boneMatW[3].xyz,0.),d))/normQ;
      vec3 offsetDQ=productQ(dual,vec4(-qr.xyz,qr.w)).xyz;
    `).replace('#include <skinnormal_vertex>',`
      vec3 bindN=mat3(bindMatrix)*objectNormal;
      #include <skinnormal_vertex>
      objectNormal=mix(objectNormal,mat3(bindMatrixInverse)*rotateQ(qr,bindN)*length(boneMatX[0].xyz),flesh.z);
    `).replace('#include <skinning_vertex>',`
      #include <skinning_vertex>
      vec3 rigid=rotateQ(qr,skinVertex.xyz*length(boneMatX[0].xyz))+offsetDQ;
      transformed=mix(transformed,(bindMatrixInverse*vec4(rigid,1.)).xyz,flesh.z);
    `)
  }
}

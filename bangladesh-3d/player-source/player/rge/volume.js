import {Matrix4,Quaternion} from 'three'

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
  const before=mesh.onBeforeRender
  let frame=-1
  mesh.onBeforeRender=function(renderer,...args){
    before.call(this,renderer,...args)
    if(renderer.info.render.frame===frame)return
    frame=renderer.info.render.frame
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
    shader.vertexShader=`
      attribute vec3 centre;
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
      transformed=(bindMatrixInverse*vec4(placed,1.)).xyz;
    `)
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

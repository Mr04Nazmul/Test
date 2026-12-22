import {Matrix4,Quaternion} from 'three'

// Skin the whole body with dual quaternions. Averaging rotated positions, as
// ordinary skinning does, pinches a bent joint flat like folded paper. Mixing
// the rigid motions keeps the flesh around it.
// Bone matrices include the common model scale, so normalize before extraction.
export function bodyVolume(mesh){
  const skeleton=mesh.skeleton,n=skeleton.bones.length
  const rotations=new Float32Array(n*4)
  const m=new Matrix4(),q=new Quaternion()
  const before=mesh.onBeforeRender
  let frame=-1
  mesh.onBeforeRender=function(renderer,...args){
    before.call(this,renderer,...args)
    if(renderer.info.render.frame===frame)return
    frame=renderer.info.render.frame
    for(let i=0;i<n;i++){
      m.multiplyMatrices(skeleton.bones[i].matrixWorld,skeleton.boneInverses[i])
      m.extractRotation(m)
      q.setFromRotationMatrix(m).normalize().toArray(rotations,4*i)
    }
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

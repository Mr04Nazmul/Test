import {Matrix4,Quaternion} from 'three'

// Mix rigid transforms instead of averaging rotated positions around the elbow.
// Bone matrices include the common model scale, so normalize before extraction.
export function armVolume(mesh){
  const skeleton=mesh.skeleton,n=skeleton.bones.length
  const rotations=new Float32Array(n*4)
  const m=new Matrix4(),q=new Quaternion()
  const before=mesh.onBeforeRender
  mesh.onBeforeRender=function(...args){
    before.apply(this,args)
    for(let i=0;i<n;i++){
      m.multiplyMatrices(skeleton.bones[i].matrixWorld,skeleton.boneInverses[i])
      m.extractRotation(m)
      q.setFromRotationMatrix(m).normalize().toArray(rotations,4*i)
    }
  }
  return shader=>{
    shader.uniforms.armRot={value:rotations}
    shader.vertexShader=`
      uniform vec4 armRot[${n}];
      vec4 productQ(vec4 a,vec4 b){
        return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));
      }
      vec3 rotateQ(vec4 q,vec3 p){
        return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
      }
      vec4 matchQ(vec4 q,vec4 refQ){return dot(q,refQ)<0.?-q:q;}
    `+shader.vertexShader.replace('#include <skinbase_vertex>',`
      #include <skinbase_vertex>
      float preserve=smoothstep(.185,.285,abs(position.x))*smoothstep(1.17,1.24,position.y);
      vec4 qr=vec4(0.,0.,0.,1.);
      vec3 offsetDQ=vec3(0.);
      if(preserve>0.){
        vec4 a=armRot[int(skinIndex.x)];
        vec4 b=matchQ(armRot[int(skinIndex.y)],a)*skinWeight.y;
        vec4 c=matchQ(armRot[int(skinIndex.z)],a)*skinWeight.z;
        vec4 d=matchQ(armRot[int(skinIndex.w)],a)*skinWeight.w;
        a*=skinWeight.x;
        vec4 sumQ=a+b+c+d;
        float normQ=max(length(sumQ),.00001);
        qr=sumQ/normQ;
        vec4 dual=(productQ(vec4(boneMatX[3].xyz,0.),a)+productQ(vec4(boneMatY[3].xyz,0.),b)
          +productQ(vec4(boneMatZ[3].xyz,0.),c)+productQ(vec4(boneMatW[3].xyz,0.),d))/normQ;
        offsetDQ=productQ(dual,vec4(-qr.xyz,qr.w)).xyz;
      }
    `).replace('#include <skinnormal_vertex>',`
      vec3 bindN=mat3(bindMatrix)*objectNormal;
      #include <skinnormal_vertex>
      if(preserve>0.)objectNormal=mix(objectNormal,mat3(bindMatrixInverse)*rotateQ(qr,bindN)*length(boneMatX[0].xyz),preserve);
    `).replace('#include <skinning_vertex>',`
      #include <skinning_vertex>
      if(preserve>0.){
        vec3 rigid=rotateQ(qr,skinVertex.xyz*length(boneMatX[0].xyz))+offsetDQ;
        transformed=mix(transformed,(bindMatrixInverse*vec4(rigid,1.)).xyz,preserve);
      }
    `)
  }
}

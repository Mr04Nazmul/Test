// Muscle and soft tissue over the bones. Working muscles swell, and the
// heavier parts lag behind and shake when the body lands or changes speed.
import {bodyVolume} from '../rge/volume.js'
import {Vector3 as V,Quaternion as Q,Matrix4,BufferAttribute,MathUtils as M} from 'three'
// [name, bone, tip, centre along the bone, spread, front(+)/back(-)/all(0), swell in metres]
const table=['Left','Right'].flatMap(s=>[
  [s+'Biceps',s+'Arm',s+'ForeArm',.56,.27,1,.0075],
  [s+'Forearm',s+'ForeArm',s+'Hand',.27,.25,0,.0035],
  [s+'Quad',s+'UpLeg',s+'Leg',.46,.36,1,.0075],
  [s+'Ham',s+'UpLeg',s+'Leg',.52,.32,-1,.0060],
  [s+'Calf',s+'Leg',s+'Foot',.27,.23,-1,.0080],
  [s+'Glute',s+'UpLeg',s+'Leg',.02,.28,-1,.0100],
  // The sleeve head of a lowered arm falls in against the shoulder.
  [s+'Sleeve',s+'Arm',s+'ForeArm',.17,.30,0,.020]
]).concat([['Belly','Spine','Spine1',.35,1.1,1,.0085],['Chest','Spine2','Neck',.15,.8,1,.0045]])
const index=Object.fromEntries(table.map(([n],i)=>[n,i])),clamp=M.clamp

function weigh(mesh,names,sleeves=true){
  const g=mesh.geometry
  if(g.attributes.flesh)return
  const n=g.attributes.position.count,out=new Float32Array(n*3),p=new V()
  const {position,skinIndex,skinWeight}=g.attributes
  const bind=Object.fromEntries(names.map((name,i)=>[name,new V().setFromMatrixPosition(new Matrix4().copy(mesh.skeleton.boneInverses[i]).invert())]))
  const list=table.map(([part,bone,tip,mid,spread,face,size])=>{
    const a=bind[bone],b=bind[tip];if(!a||!b||!sleeves&&part.endsWith('Sleeve'))return null
    const d=b.clone().sub(a),l=d.length()
    // Around an arm the front is where the elbow folds to, in a T-pose.
    return {id:names.indexOf(bone),a,d:d.normalize(),l,mid,spread,face,size,up:Math.abs(d.x)>.7}
  })
  for(let i=0;i<n;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix)
    // Around the shoulder joint rigid mixing puffs the sleeve up, so there the
    // surface keeps ordinary skinning.
    let arm=0,trunk=0
    for(let j=0;j<4;j++){
      const name=names[skinIndex.getComponent(i,j)],w=skinWeight.getComponent(i,j)
      if(/^(Left|Right)Arm$/.test(name))arm+=w
      else if(/Shoulder|Spine|Neck|Head|Hips/.test(name))trunk+=w
    }
    // A skirt or shawl hangs between limbs that turn apart. Rigid mixing has no
    // sensible middle there and would tear the cloth.
    const share={}
    for(let j=0;j<4;j++){
      const m=names[skinIndex.getComponent(i,j)].match(/^(Left|Right)(Arm|ForeArm|Hand|UpLeg|Leg|Foot)/)
      if(m){const key=m[1]+(/Leg|Foot/.test(m[2])?'Leg':'Arm');share[key]=(share[key]||0)+skinWeight.getComponent(i,j)}
    }
    const second=Object.values(share).sort((a,b)=>b-a)[1]||0
    out[3*i+2]=(1-M.smoothstep(Math.min(arm,trunk),0,.06))*(1-M.smoothstep(second,0,.05))
    let best=0
    list.forEach((m,k)=>{
      if(!m)return
      let w=0
      for(let j=0;j<4;j++)if(skinIndex.getComponent(i,j)===m.id)w+=skinWeight.getComponent(i,j)
      if(table[k][0].endsWith('Glute'))w=1
      const sleeve=table[k][0].endsWith('Sleeve')
      if(sleeve)w=M.smoothstep(w,.05,.5)
      if(w<.05)return
      const q=p.clone().sub(m.a),t=q.dot(m.d)/m.l,r=q.addScaledVector(m.d,-t*m.l),len=r.length()
      if(table[k][0].endsWith('Glute')&&len>.17)return
      const side=sleeve?clamp(.25+.75*r.y/Math.max(len,.01),0,1):m.face?clamp(.35+m.face*r.z/Math.max(len,.01),0,1):1
      const amount=w*side*Math.exp(-(((t-m.mid)/m.spread)**2)*2)*m.size
      if(amount>best){best=amount;out[3*i]=k;out[3*i+1]=amount}
    })
  }
  g.setAttribute('flesh',new BufferAttribute(out,3))
}

const world=b=>b.getWorldPosition(new V())
export function createFlesh(model){
  const bones={},level=new Float32Array(table.length)
  model.traverse(b=>{if(b.isBone)bones[b.name.replace(/^mixamorig[:_]?/,'')]=b})
  const bend=(a,b,c)=>world(b).sub(world(a)).angleTo(world(c).sub(world(b)))
  // Springs: trunk and each leg.
  const springs=[0,1,2].map(()=>({p:null,v:new V(),x:0,s:0}))
  const watch=[bones.Hips,bones.LeftLeg,bones.RightLeg]
  let calf=[0,0]
  return {
    level,
    // Patch one material's shader.
    shader(mesh,sleeves){
      weigh(mesh,mesh.skeleton.bones.map(b=>b.name.replace(/^mixamorig[:_]?/,'')),sleeves)
      return shader=>{
        shader.uniforms.flesh_level={value:level}
        shader.vertexShader=`attribute vec3 flesh;uniform float flesh_level[${table.length}];\n`+shader.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*flesh.y*flesh_level[int(flesh.x+.5)];')
      }
    },
    update(dt){
      if(!(dt>0))return
      springs.forEach((s,i)=>{
        const p=world(watch[i])
        if(!s.p||p.distanceTo(s.p)>1){s.p=p;s.v.set(0,0,0);return}
        const v=p.clone().sub(s.p).divideScalar(dt),kick=clamp((v.y-s.v.y)/dt,-60,60)
        s.p=p;s.v.lerp(v,.5)
        // About 5 Hz, dying away within three swings.
        s.s+=dt*(-kick*3.4-1000*s.x-13*s.s);s.x=clamp(s.x+s.s*dt,-.9,.9)
      })
      for(const [i,side] of ['Left','Right'].entries()){
        const elbow=bend(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'])
        const knee=bend(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'])
        const hip=bend(bones.Hips,bones[side+'UpLeg'],bones[side+'Leg'])
        const ankle=bend(bones[side+'Leg'],bones[side+'Foot'],bones[side+'ToeBase'])
        // 0 with the arm out sideways, 1 hanging down.
        const arm=world(bones[side+'ForeArm']).sub(world(bones[side+'Arm'])).normalize()
        const spine=world(bones.Neck).sub(world(bones.Spine2)).normalize()
        level[index[side+'Sleeve']]=-M.smoothstep(-arm.dot(spine),.15,.9)
        const load=M.smoothstep(knee,.25,1.6),leg=springs[i+1].x
        calf[i]=M.damp(calf[i],M.smoothstep(1.25-ankle,.0,.55),18,dt)
        level[index[side+'Biceps']]=M.smoothstep(elbow,.35,2.1)
        level[index[side+'Forearm']]=.6*M.smoothstep(elbow,.4,1.9)
        level[index[side+'Quad']]=.75*load+.55*leg
        level[index[side+'Ham']]=.8*load+.5*leg
        level[index[side+'Calf']]=.7*calf[i]+.35*load+.7*leg
        level[index[side+'Glute']]=.45*(1-M.smoothstep(Math.abs(hip-Math.PI*.9),0,1.2))+.7*springs[0].x
      }
      level[index.Belly]=.9*springs[0].x;level[index.Chest]=.7*springs[0].x
    }
  }
}

// Villagers keep their own materials.
// `whole`: sewn in one piece, so that the sleeves can fall in too.
export function softBody(model,whole=false){
  const flesh=createFlesh(model)
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||Array.isArray(mesh.material))return
    const volume=bodyVolume(mesh),muscle=flesh.shader(mesh,whole),bones=mesh.skeleton.bones.length
    mesh.material=mesh.material.clone()
    mesh.material.customProgramCacheKey=()=>'soft'+bones
    mesh.material.onBeforeCompile=shader=>{muscle(shader);volume(shader)}
  })
  return flesh
}

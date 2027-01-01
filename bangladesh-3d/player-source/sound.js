// A shader that one machine accepts another may refuse; then what it paints is
// simply not there. So each is asked whether it holds, and what is refused gets a
// plain coat instead: duller, but the ground stays under his feet.
//
// Some are made in several kinds, of which not all are ever used (leaves that do not
// stand in rows, say). Only who has not one that holds, and is to be seen, is helped.
const asked=new WeakSet(),bad=new Set()
let again=0
export const refused=[]
export function sound(renderer,scene){
  const gl=renderer.getContext()
  if(gl.isContextLost())return
  for(const p of renderer.info.programs){
    if(asked.has(p)||!p.program)continue
    asked.add(p)
    if(gl.getProgramParameter(p.program,gl.LINK_STATUS)===false){bad.add(p);again=6}
  }
  if(!bad.size||again--<=0)return
  const done=new Set()
  scene.traverseVisible(o=>{
    if(o.isInstancedMesh&&!o.count)return
    for(const m of [].concat(o.material||[])){
      if(done.has(m))continue
      done.add(m)
      const now=renderer.properties.get(m),all=[...(now.programs?.values()||[])],p=now.currentProgram
      if(!p||!bad.has(p)||all.some(p=>!bad.has(p)))continue
      const why=[p.vertexShader,p.fragmentShader].map(s=>gl.getShaderInfoLog(s)||'').join(' ').trim()||gl.getProgramInfoLog(p.program)||'?'
      refused.push((o.name||m.name||m.type)+': '+why.replace(/\s+/g,' ').slice(0,140));console.warn('Shader refused',refused.at(-1))
      if(m.isShaderMaterial)continue
      m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'plain';if(o.name==='ground')m.vertexColors=false
      m.needsUpdate=true
    }
  })
}

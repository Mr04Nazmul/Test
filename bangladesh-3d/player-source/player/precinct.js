import {precinctOrigin,precinctSlabs} from './precinctFootprint.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const navy=0x122849,forest=0x13503e,rubber=0x171c21,chrome=0x9fa9ae,cream=0xe7e0ca
const mats=new Map()
function paint(color){
 if(typeof color!=='number')return color
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:color===chrome?.26:.64,metalness:color===chrome?.72:.05}))
 return mats.get(color)
}
function mesh(g,geo,m,x,y,z){
 const o=new T.Mesh(geo,paint(m));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o
}
export function box(g,m,x,y,z,w,h,d,r=0){
 return mesh(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
function batch(g){
 const groups=new Map()
 for(const o of [...g.children]){
  if(!o.isMesh||o.material.map||o.userData.live)continue
  o.updateMatrix()
  const a=groups.get(o.material)||[]
  a.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix))
  groups.set(o.material,a);o.removeFromParent()
 }
 for(const [m,a] of groups)mesh(g,mergeGeometries(a),m,0,0,0)
}
export function sign(g,text,x,y,z,w,h,angle=0){
 const c=document.createElement('canvas');c.width=768;c.height=192
 const a=c.getContext('2d');a.fillStyle='#122e58';a.fillRect(0,0,768,192)
 a.strokeStyle='#ebcd82';a.lineWidth=6;a.strokeRect(6,6,756,180)
 a.fillStyle='white';a.font='bold 112px sans-serif';a.textAlign='center';a.fillText(text,384,133,712)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z).rotation.y=angle
}
export function station(scene,world){
 const {x:ox,y:oy,z:oz}=precinctOrigin
 const g=new T.Group();scene.add(g);g.position.set(ox,oy,oz)
 const yard=paint(0xb39c82).clone()
 yard.map=new T.TextureLoader().load('./market/brickc.jpg')
 yard.map.colorSpace=T.SRGBColorSpace
 yard.map.wrapS=yard.map.wrapT=T.RepeatWrapping;yard.map.repeat.set(2.6,2.2);yard.map.anisotropy=8
 const plaster=paint(cream).clone()
 plaster.map=new T.TextureLoader().load('./worn_mossy_plasterwall_diff.jpg');plaster.map.colorSpace=T.SRGBColorSpace
 plaster.map.wrapS=T.RepeatWrapping;plaster.map.repeat.set(3,1)
 const wall=(x,z,w,d,h=3.25,m=plaster,y=h/2)=>{
  box(g,m,x,y,z,w,h,d)
  world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(ox+x,oy+y,oz+z))
 }
 precinctSlabs.forEach(({x,z,w,d,h,y},i)=>wall(x,z,w,d,h,i?0xbab6a5:yard,y))
 // Low mesh-and-collider ramps overlap each slab lip. This lets the
 // kinematic player climb both thresholds without repositioning.
 const ramp=(m,inner,outer,top,bottom)=>{
  const length=outer-inner, angle=Math.atan2(top-bottom,length), thick=.12
  const z=(inner+outer)/2, y=(top+bottom)/2-thick*Math.cos(angle)/2
  const o=box(g,m,0,y,z,3.2,thick,Math.hypot(length,top-bottom))
  o.rotation.x=angle
  world.createCollider(R.ColliderDesc.cuboid(1.6,thick/2,Math.hypot(length,top-bottom)/2)
   .setTranslation(ox,oy+y,oz+z).setRotation(o.quaternion))
 }
 // The plateau starts outside the slab edge by more than the capsule radius.
 // Otherwise the capsule contacts the vertical slab face before reaching the crest.
 wall(0,8.98,3.2,.70,.12,yard,.015)
 ramp(yard,9.33,10.42,.075,-.075)
 wall(0,-1.03,3.2,.64,.12,0xbab6a5,.085)
 ramp(0xbab6a5,-.71,.17,.145,.043)
 wall(0,-7.9,14,.2);wall(0,-4.5,14,7.8,.22,cream,3.3)
 for(const side of [-1,1]){
  wall(side*6.9,-4.5,.2,7);wall(side*2.85,-5.6,.15,4.5)
  wall(side*4.8,-1.1,4.4,.18,1)
  wall(side*4.8,-1.1,4.4,.18,.68,cream,2.91)
  for(let j=-7;j<=7;j++)wall(side*4.8+j*.27,-1.1,.031,.05,1.6,navy,1.79)
  wall(side*2.34,-1,.24,.32)
  wall(side*7.55,0,.18,18,1.32)
  wall(side*5.15,9,5,.22,1.35)
  wall(side*2.72,9,.42,.43,2.25,cream)
  for(let j=0;j<3;j++)box(g,cream,side*(3.4+j*1.5),.065,5,.08,.025,5)
 }
 wall(0,-9,15,.2,1.35)
 wall(0,-3.8,3.6,.72,1,0x624333)
 box(g,0x9d714d,0,1.04,-3.8,3.8,.11,.86,.04)
 sign(g,'অভ্যর্থনা',0,.7,-3.425,1.35,.35)
 wall(-4.7,-6,2,.85,.89,0x654a33)
 for(const x of [-4.7,0]){
  wall(x,-7,.58,.55,.55,navy);wall(x,-7.25,.58,.09,1.08,navy)
  box(g,0x303a40,x,1.31,x?-6:-3.84,.65,.42,.08,.03)
  box(g,rubber,x,1.07,x?-6:-3.84,.09,.25,.09)
 }
 const slide=new T.Group();g.add(slide)
 for(let i=3;i<9;i++)box(slide,navy,2.98+i*.235,1.575,-3.37,.034,3.15,.06)
 for(const y of [.16,1.2,2.95])box(slide,navy,4.27,y,-3.37,1.42,.06,.07)
 const lock=world.createCollider(R.ColliderDesc.cuboid(.71,1.57,.045).setTranslation(106.27,3.575,83.63))
 for(let i=0;i<17;i++)if(i<3||i>=9)wall(2.98+i*.235,-3.37,.034,.06,3.15,0x323739)
 wall(5.99,-6,.8,3,.56,0x99998f)
 sign(g,'হাজত',4.96,2.35,-3.29,1.4,.37)
 sign(g,'থানা • আমার গ্রাম',0,3.38,-.25,5.1,1.04)
 for(const side of [-1,1]){
  box(g,navy,side*4.83,.25,-.99,4.38,.25,.05)
  box(g,cream,side*4.83,2.69,-.77,4.68,.11,.95)
  box(g,0x174138,side*4.83,1.8,-1.19,4.33,.073,.09)
  box(g,navy,side*2.72,2.29,9,.57,.12,.61)
  box(g,cream,side*2.72,2.44,9,.28,.24,.28,.06)
  for(let i=0;i<8;i++)box(g,cream,side*7.52,.84,8.5-i*2.35,.33,1.7,.36)
 }
 box(g,navy,0,3.44,-4.4,14.25,.113,8.03)
 const gates=[]
 for(const side of [-1,1]){
  const gate=new T.Group();g.add(gate);gate.position.set(side*2.5,0,9)
  for(let i=0;i<12;i++)box(gate,forest,-side*(i+.5)*.206,.91,0,.043,1.66,.052)
  for(const y of [.25,1.55])box(gate,forest,-side*1.23,y,0,2.46,.095,.09)
  batch(gate)
  const collider=world.createCollider(R.ColliderDesc.cuboid(1.23,.82,.06))
  gates.push({gate,collider,side})
 }
 batch(g)
 return (a,opened=false)=>{
  slide.position.x=opened?1.43:0
  lock.setEnabled(!opened)
  for(const {gate,collider,side} of gates){
   gate.rotation.y=-side*a
   collider.setRotation(gate.quaternion)
   collider.setTranslation(gate.localToWorld(new T.Vector3(-side*1.23,.91,0)))
  }
 }
}
export function vehicle(scene,van,kit){
 const g=new T.Group(),doors=[],wheels=[],lights={}
 // A soft chassis contact shadow complements the directional shadow map.
 const ao=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  vertexShader:'varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;void main(){
    vec2 a=abs(st);
    float tyres=length((a-vec2(.594,.468))*vec2(1.,1.9));
    float shade=(1.-smoothstep(.45,1.,a.x))*(1.-smoothstep(.56,1.,a.y));
    gl_FragColor=vec4(.013,.009,.016,.52*shade+.38*(1.-smoothstep(.07,.23,tyres)));
  }`
 })
 const patch=mesh(g,new T.PlaneGeometry(2.92,5.72),ao,0,.037,0)
 patch.userData.live=true;patch.castShadow=false;patch.rotation.x=-Math.PI/2
 scene.add(g)
 const glass=new T.MeshStandardMaterial({color:0x668698,transparent:true,opacity:.35,depthWrite:false})
 function lamp(key,color,x,y,z,w,h,d){
  const m=lights[key]??=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0})
  box(g,m,x,y,z,w,h,d,.025);return m
 }
 // Longitudinal body sections, with separate sill, shoulder and bonnet creases.
 const lacquer=new T.MeshPhysicalMaterial({color:0x1f6544,metalness:.18,roughness:.31,clearcoat:.8,clearcoatRoughness:.19,side:T.DoubleSide})
 const blue=lacquer.clone();blue.color.setHex(0x1b366b)
 const bright=new T.MeshStandardMaterial({color:0xd9dfe2,roughness:.22,metalness:.75,side:T.DoubleSide})
 const canvas=new T.MeshStandardMaterial({color:0x172723,roughness:.92,side:T.DoubleSide})
 const dark=0x10171b
 const bezel=new T.MeshStandardMaterial({color:0x06090c,metalness:.21,roughness:.89,side:T.DoubleSide})
 const cover=new T.MeshPhysicalMaterial({color:0xcce1ee,roughness:.085,clearcoat:1,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide})
 const projector=new T.MeshPhysicalMaterial({color:0x334963,metalness:.73,roughness:.095,clearcoat:.94})
 // Road dust is tied to body coordinates and concentrated near the sills.
 for(const finish of [blue,lacquer]){
  finish.roughness=.23
  finish.clearcoatRoughness=.12
  finish.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 panelPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelPoint=position;')
   shader.fragmentShader='varying vec3 panelPoint;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 p=vec2(panelPoint.x+panelPoint.z,panelPoint.y);
    vec3 q=fract(vec3(floor(p*230.).xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    float grit=fract((q.x+q.y)*q.z);
    float low=(1.-smoothstep(.35,.94,p.y))*smoothstep(.01,.21,p.y);
    float dust=low*(.11+.48*step(.90,grit)+.072*sin(p.x*18.+3.*sin(p.y*19.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.171,.086),dust);
    roughnessFactor+=.51*dust;`)
  }
 }
 function surface(parent,m,n,k,sample){
  const geo=new T.PlaneGeometry(1,1,n,k),p=geo.attributes.position
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++)p.setXYZ(j*(n+1)+i,...sample(i/n,j/k,i,j))
  geo.computeVertexNormals();return mesh(parent,geo,m,0,0,0)
 }
 function bar(parent,m,points,r){
  const pts=points.map(a=>new T.Vector3(...a))
  const path=new T.CatmullRomCurve3(pts)
  return mesh(parent,new T.TubeGeometry(path,Math.max(2,pts.length*3),r,8,false),m,0,0,0)
 }
 function lens(parent,m,x,y,z,r,d){
  const o=mesh(parent,new T.CylinderGeometry(r,r,d,24),m,x,y,z);o.rotation.x=Math.PI/2
 }
 const half=z=>.928-.128*Math.pow(Math.abs(z)/2.31,10)
 const base=z=>.435+Math.sqrt(Math.max(0,.415**2-(Math.abs(z)-1.34)**2))
 const crown=z=>1.185+.103*Math.cos((z-.38)*1.02)-.057*Math.max(0,z-1.76)
 const sections=[[-2.28,-1.76],[-1.76,-.92],[-.92,-.50],[.87,.92],[.92,1.76],[1.76,2.28]]
 box(g,dark,0,.53,0,1.29,.24,4.37,.09)
 box(g,blue,0,.435,0,1.75,.14,1.81,.059)
 box(g,rubber,0,.96,-1.72,1.69,.12,1.13)
 box(g,blue,0,.765,-2.22,1.65,.64,.145,.052)
 box(g,blue,0,.726,2.212,1.71,.575,.165,.076)
 const shell=kit.getObjectByName('Coachwork').clone()
 shell.traverse(o=>{
  if(o.material?.name==='Evergreen')o.material=lacquer
  if(o.material?.name==='Marine')o.material=blue
 })
 g.add(shell)
 box(g,lacquer,0,1.176,.892,1.748,.168,.33,.048)
 // A bowed laminated windscreen, black gasket and pressed roof.
 glass.side=T.DoubleSide;glass.opacity=.56;glass.roughness=.065;glass.metalness=.38;glass.envMapIntensity=1.65
 surface(g,glass,20,6,(u,v)=>{
  const t=u*2-1
  return [t*(.844-.102*v),1.256+.59*v,1.02-.472*v+.069*(1-t*t)]
 })
 box(g,lacquer,0,1.881,-.235,1.575,.115,1.615,.056)
 box(g,rubber,0,1.147,.663,1.69,.238,.512,.084)
 box(g,glass,0,1.545,-.999,1.55,.57,.04)
 box(g,forest,0,1.17,-1.002,1.7,.22,.052)
 box(g,0x17212a,0,1.97,.025,1.315,.075,.26,.03)
 for(const side of [-1,1]){
  bar(g,dark,[[side*.06,1.297,1.095],[side*.362,1.316,1.081],[side*.694,1.348,1.002]],.011)
  bar(g,lacquer,[[side*.863,1.227,1.012],[side*.82,1.52,.795],[side*.742,1.851,.55]],.052)
  bar(g,lacquer,[[side*.864,1.193,-1],[side*.758,1.844,-1]],.064)
  box(g,0x30383d,side*.401,.958,-.162,.601,.194,.596,.09)
  box(g,0x242932,side*.401,1.227,-.421,.585,.69,.179,.086).rotation.x=-.14
  box(g,rubber,side*.401,1.642,-.465,.328,.227,.169,.078)
  box(g,chrome,side*.941,.399,.03,.141,.052,1.62,.022)
  for(let i=0;i<15;i++)box(g,dark,side*.954,.43,-.65+i*.093,.119,.012,.038)
  const door=new T.Group();door.position.set(side*.913,0,.87);g.add(door)
  function skin(parent,a,b,x0,z0){
   const n=Math.max(3,Math.ceil((b-a)*32))
   const pos=(z,y)=>[side*(half(z)+.024*Math.sin((y-.49)*5.2)-.11*Math.max(0,y-1.07))-x0,y,z-z0]
   surface(parent,blue,n,5,(u,v)=>{
    const z=a+(b-a)*u
    return pos(z,base(z)*(1-v)+v*1.024)
   })
   surface(parent,lacquer,n,4,(u,v)=>{
    const z=a+(b-a)*u
    return pos(z,1.024+(crown(z)-1.024)*v)
   })
   for(let j=0;j<34;j++)for(let row=0;row<2;row++){
    const first=-2.21+j*.13+row*.065,last=first+.065
    if(last<=a||first>=b)continue
    surface(parent,bright,2,1,(u,v)=>{
      const t=pos(Math.max(first,a)+(Math.min(last,b)-Math.max(first,a))*u,.883+.067*(row+v))
      t[0]+=.004*side;return t
    })
   }
  }
  for(const [a,b] of sections)skin(g,a,b,0,0)
  skin(door,-.495,.866,door.position.x,.87)
  surface(door,glass,6,3,(u,v)=>[side*(-.042-.107*v),1.26+.558*v,-1.31+u*(1.328-.373*v)])
  bar(door,dark,[[side*.028,.47,-1.352],[side*.04,.8,-1.352],[side*-.014,1.254,-1.352]],.006)
  bar(door,dark,[[side*.028,.47,0],[side*.04,.8,0],[side*-.014,1.254,0]],.006)
  bar(door,chrome,[[side*-.008,1.262,-1.32],[side*-.008,1.262,.003]],.009)
  bar(door,lacquer,[[side*-.037,1.22,-1.35],[side*-.156,1.828,-1.35],[side*-.156,1.828,-1.27]],.036)
  box(door,chrome,side*.035,1.161,-1.181,.035,.044,.193,.016)
  box(door,dark,side*.081,1.327,-.12,.238,.055,.084,.025)
  box(door,forest,side*.206,1.414,-.128,.226,.163,.136,.064)
  box(door,bright,side*.206,1.416,-.196,.183,.117,.018,.008)
  sign(door,'পুলিশ',side*.042,1.14,-.643,.708,.197,side*Math.PI/2)
  batch(door);doors.push({door,side})
  surface(g,glass,4,3,(u,v)=>[side*(.864-.105*v),1.267+.547*v,-.953+u*.413])
  for(const z of [-1.34,1.34]){
   surface(g,paint(rubber),30,2,(u,v)=>[side*(.61+.339*v),.399+.399*Math.sin(Math.PI*u),z+.399*Math.cos(Math.PI*u)])
   box(g,dark,side*.84,.318,z-.423,.276,.298,.023)
  }
  for(let i=0;i<8;i++)box(g,bright,side*(.095+i*.071),2.044,.139,.008,.091,.006)
  box(g,rubber,side*.53,1.982,.031,.06,.086,.292,.018)
  box(g,chrome,side*.885,1.232,-1.653,.065,.034,1.14)
  box(g,dark,side*.894,1.781,-1.644,.033,.116,1.25,.016)
  box(g,chrome,side*.53,1.949,-.316,.042,.047,1.27,.019)
  for(let j=0;j<2;j++)box(g,rubber,side*.53,1.928,-.825+j*1.004,.086,.056,.132,.012)
  lamp('brake',0xff281c,side*.75,.924,-2.303,.161,.317,.053)
  for(const z of [-2.303,2.298])lamp('blink'+side,0xff9000,side*.768,.913,z,.112,.065,.04)
  lamp('bar'+side,side===1?0xff172b:0x086afa,side*.337,2.044,.025,.608,.118,.219)
  // Wrap each light around the front corner. Follow the same section
  // for the gasket, reflector, outer polycarbonate and running light.
  const optic=(u,v,lift=0)=>{
   const x=.404+.49*u+.056*(1-v)*(1-u)
   return [side*x,.881+.083*u*u+v*(.193-.032*u),2.322-.244*u**3+.025*Math.sin(Math.PI*v)+lift]
  }
  surface(g,bezel,16,6,(u,v)=>optic(u,v))
  surface(g,bright,16,5,(u,v)=>optic(.027+.946*u,.065+.87*v,.006))
  const bulb=lights.head??=new T.MeshStandardMaterial({color:0xbacbd5,emissive:0xffedcb,metalness:.61,roughness:.16})
  for(let j=0;j<2;j++){
   const u=.229+j*.34
   const [x,y,z]=optic(u,.49,.012)
   const aim=side*Math.atan(1.3*u*u)
   const drum=new T.Group();drum.position.set(x,y,z);drum.rotation.y=aim;g.add(drum)
   lens(drum,dark,0,0,0,.071,.015)
   mesh(drum,new T.TorusGeometry(.057,.009,8,24),bright,0,0,.014)
   lens(drum,bulb,0,0,.014,.048,.016)
   mesh(drum,new T.SphereGeometry(.037,16,9),projector,0,0,.017).scale.z=.49
   batch(drum)
  }
  surface(g,cover,16,6,(u,v)=>optic(u,v,.053))
  bar(g,bulb,Array.from({length:12},(_,i)=>optic(.08+i*.079,.15+.51*(i/11)**6,.045)),.009)
  for(let j=0;j<7;j++)bar(g,bright,[optic(.77+j*.03,.31,.027),optic(.77+j*.03,.85,.027)],.004)
  surface(g,lacquer,18,5,(u,v)=>{
   const [x,y,z]=optic(u,1)
   return [x,y+(crown(2.285)+.017-y)*v,z-.054*v]
  })
  surface(g,blue,18,5,(u,v)=>{
   const [x,y,z]=optic(u,0)
   return [x,.638+(y-.638)*v,z-.035*(1-v)]
  })
  box(g,bezel,side*.708,.589,2.328,.275,.186,.057,.028)
  bar(g,bright,[[side*.577,.68,2.364],[side*.832,.677,2.361],[side*.827,.52,2.361],[side*.615,.505,2.36]],.011)
  lens(g,bright,side*.706,.598,2.358,.06,.026)
  lens(g,lights.head,side*.706,.598,2.375,.041,.018)
  bar(g,bright,[[side*.51,.417,2.383],[side*.51,.66,2.436],[side*.479,1.096,2.428],[side*.417,1.153,2.415],[side*.29,1.157,2.41]],.034)
  for(const z of [-1.34,1.34]){
   const wheel=new T.Group();g.add(wheel);wheel.position.set(side*.86,.35,z)
   const hub=kit.getObjectByName('Wheel').clone()
   hub.rotation.y=side<0?Math.PI:0
   wheel.add(hub)
   wheels.push({wheel,z,side})
  }
 }
 box(g,blue,0,.588,2.232,1.837,.323,.221,.096)
 box(g,dark,0,.546,2.351,.802,.11,.025,.012)
 const grille=(u,v,z=0)=>[(2*u-1)*(.353+.093*v),.69+.394*v,2.33+.035*Math.sin(u*Math.PI)+z]
 surface(g,bezel,14,6,((u,v)=>grille(u,v)))
 for(let j=0;j<8;j++)for(let i=0;i<16;i++){
  const [x,y,z]=grille((i+.25+.5*(j%2))/16,(j+.52)/8,.004)
  mesh(g,new T.RingGeometry(.021,.025,6),0x374047,x,y,z)
 }
 for(const side of [-1,1]){
   bar(g,bright,[[side*.445,1.079,2.348],[side*.406,.902,2.369],[side*.35,.692,2.355],[side*.285,.679,2.356]],.019)
 }
 for(const h of [.503,.745,1.155])bar(g,bright,[[-.42,h,2.42],[0,h,2.446],[.42,h,2.42]],.022)
 for(const h of [.92,1.066])bar(g,chrome,[[-.413,h,2.355],[0,h,2.379],[.413,h,2.355]],.015)
 mesh(g,new T.TorusGeometry(.054,.008,6,24),bright,0,.937,2.397).scale.x=1.41
 lens(g,navy,0,.937,2.388,.052,.014)
 sign(g,'থানা ০১',0,.625,2.477,.48,.125)
 box(g,dark,0,.542,-2.255,1.67,.146,.123,.047)
 box(g,chrome,0,.49,-2.302,1.822,.091,.138,.045)
 if(van)box(g,lacquer,0,1.534,-1.664,1.757,.791,1.299,.124)
 else{
  for(const z of [-1.077,-1.665,-2.209])bar(g,chrome,[[-.88,1.145,z],[-.854,1.72,z],[-.731,1.897,z],[0,1.936,z],[.731,1.897,z],[.854,1.72,z],[.88,1.145,z]],.024)
  surface(g,canvas,24,18,(u,v)=>{
    const t=2*u-1
    return [.884*t,1.955-.204*t**8-.027*Math.sin(v*2*Math.PI)**2+.007*Math.sin(31*u+9*v),-1.015-1.266*v]
  })
  for(const side of [-1,1])bar(g,chrome,[[side*.876,1.386,-1.046],[side*.876,1.386,-2.244]],.017)
  box(g,lacquer,0,1.106,-2.224,1.633,.201,.122,.038)
 }
 sign(g,'পুলিশ',0,1.122,-2.326,.841,.176,Math.PI)
 for(const side of [-1,1]){
  box(g,chrome,side*.48,.691,-2.301,.114,.067,.034,.013)
  box(g,dark,side*.819,.249,-1.811,.261,.296,.027,.009)
  box(g,cream,side*.75,.952,-2.334,.142,.048,.018,.008)
  box(g,chrome,side*.49,1.12,-2.299,.175,.034,.022,.008)
 }
 box(g,dark,0,1.272,-2.32,.29,.053,.032,.015)
 const beams=[]
 for(const x of [-.68,.68]){
  const l=new T.SpotLight(0xffefcb,0,26,.43,.55)
  l.position.set(x,1.05,2.4);l.target.position.set(x,.25,11);g.add(l,l.target);beams.push(l)
 }
 batch(g)
 return {g,doors,wheels,lights,beams}
}

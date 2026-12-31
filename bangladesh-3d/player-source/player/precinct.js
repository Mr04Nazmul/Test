import {shared} from '../lean.js'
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
 const g=new T.Group();scene.add(g);g.position.set(102,2,87)
 const yard=paint(0xb39c82).clone()
 yard.map=shared(new T.TextureLoader().load('./market/brickc.jpg'),'./market/brickc.jpg');yard.map.wrapS=yard.map.wrapT=T.RepeatWrapping;yard.map.anisotropy=4
 yard.map.colorSpace=T.SRGBColorSpace
 yard.map.wrapS=yard.map.wrapT=T.RepeatWrapping;yard.map.repeat.set(2.6,2.2);yard.map.anisotropy=8
 const plaster=paint(cream).clone()
 plaster.map=new T.TextureLoader().load('./worn_mossy_plasterwall_diff.jpg');plaster.map.colorSpace=T.SRGBColorSpace
 plaster.map.wrapS=plaster.map.wrapT=T.RepeatWrapping;plaster.map.anisotropy=8;plaster.color.setHex(0xfffaf0)
 // The picture is as large on every wall as it is in the world, never drawn out.
 const true_=(o,w,h,d)=>{const uv=o.geometry.attributes.uv,m=2.6;for(let i=0;i<uv.count;i++){const f=i>>2,[a,b]=f<2?[d,h]:f<4?[w,d]:[w,h];uv.setXY(i,uv.getX(i)*a/m,uv.getY(i)*b/m)}}
 const wall=(x,z,w,d,h=3.25,m=plaster,y=h/2)=>{
  const o=box(g,m,x,y,z,w,h,d);if(m===plaster)true_(o,w,h,d)
  world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(102+x,2+y,87+z))
 }
 wall(0,4,15,10.1,.082,yard,.015)
 wall(0,-4.5,14,7,.13,0xbab6a5,.06)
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
 // The counter is no step: a body of its own, so that nobody climbs on it, and
 // it stands high enough that nobody jumps onto it either.
 box(g,0x624333,0,.5,-3.8,3.6,1,.72)
 {const b=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(102,2,83.2));b.userData={fixture:true}
  world.createCollider(R.ColliderDesc.cuboid(1.9,.9,.43).setTranslation(0,.9,0),b)}
 box(g,0x9d714d,0,1.04,-3.8,3.8,.11,.86,.04)
 sign(g,'অভ্যর্থনা',0,.7,-3.425,1.35,.35)
 wall(-4.7,-6,2,.85,.89,0x654a33)
 for(const x of [-4.7,0]){
  const z=x?-7:-4.85
  wall(x,z,.58,.55,.47,navy);wall(x,z-.25,.58,.09,1.02,navy)
  box(g,0x303a40,x,1.31,x?-6:-3.84,.65,.42,.08,.03)
  box(g,rubber,x,1.07,x?-6:-3.84,.09,.25,.09)
 }
 // The cell: a grille from floor to ceiling, and in it a door that swings and
 // locks. Three of its bars, i 3 to 5, only begin above that door.
 const iron=0x323739
 for(let i=0;i<17;i++){const x=2.98+i*.235;if(i<3||i>5)wall(x,-3.37,.034,.06,3.15,iron);else box(g,iron,x,2.68,-3.37,.034,1.02,.06)}
 for(const y of [.9,1.75]){box(g,iron,3.2,y,-3.37,.5,.05,.05);box(g,iron,5.57,y,-3.37,2.42,.05,.05)}
 box(g,iron,4.86,2.17,-3.37,3.84,.07,.075)
 world.createCollider(R.ColliderDesc.cuboid(.6,.5,.04).setTranslation(102+3.92,2+2.7,87-3.37))
 // What there is inside: a bunk with a thin mattress, water, a corner to wash.
 wall(6.36,-5.65,.84,2.1,.42,0x99998f)
 box(g,0x6d7f8f,6.36,.462,-5.65,.78,.085,2.0,.035);box(g,0xd8d2c0,6.36,.545,-6.42,.52,.10,.32,.045)
 box(g,0x6b2f2a,6.36,.535,-4.95,.66,.065,.42,.03);box(g,0x7d3a33,6.36,.585,-4.95,.60,.045,.38,.02)
 wall(3.55,-6.55,1.25,.09,.95,0x9a9a8e);box(g,0xb9bcb4,3.5,.15,-7.25,.62,.10,.5,.04);box(g,rubber,3.5,.206,-7.25,.18,.01,.3)
 {const bucket=mesh(g,new T.CylinderGeometry(.15,.115,.27,20,1,true),0x2d62a8,4.0,.26,-7.45);bucket.material=bucket.material.clone();bucket.material.side=T.DoubleSide
  const pot=mesh(g,new T.LatheGeometry([[0,0],[.10,.01],[.19,.10],[.205,.19],[.17,.29],[.09,.345],[.085,.38],[.115,.40]].map(p=>new T.Vector2(...p)),24),0xa4532f,4.95,.125,-7.45);pot.material=pot.material.clone();pot.material.side=T.DoubleSide
  mesh(g,new T.CylinderGeometry(.115,.115,.014,20),0x8d4427,4.95,.53,-7.45);mesh(g,new T.CylinderGeometry(.036,.030,.09,14),0xbfc6c9,4.95,.585,-7.45)}
 // Daylight through a barred opening under the ceiling.
 {const day=new T.MeshBasicMaterial({color:0xcfe0ea});const w=mesh(g,new T.PlaneGeometry(1.0,.5),day,5.0,2.55,-7.79);w.castShadow=false
  box(g,cream,5.0,2.27,-7.76,1.12,.06,.10);box(g,cream,5.0,2.83,-7.76,1.12,.06,.10);for(const x of [4.47,5.53])box(g,cream,x,2.55,-7.76,.06,.6,.10);for(let i=0;i<7;i++)box(g,iron,4.61+i*.13,2.55,-7.74,.022,.52,.022)}
 for(const [x,z] of [[4.9,-5.4],[0,-3],[-4.6,-4]]){box(g,rubber,x,3.13,z,.10,.10,.10);const bulb=mesh(g,new T.SphereGeometry(.055,14,10),new T.MeshStandardMaterial({color:0xfff1c8,emissive:0xffd98a,emissiveIntensity:1.6}),x,3.04,z);bulb.castShadow=false}
 // Days counted on the wall by those before him.
 {const c=document.createElement('canvas');c.width=512;c.height=256;const a=c.getContext('2d');a.strokeStyle='#4a4136';a.lineWidth=5;a.lineCap='round'
  for(let r=0;r<3;r++)for(let k=0;k<5-r;k++){const x=30+k*92+r*9,y=22+r*62;for(let j=0;j<4;j++){a.beginPath();a.moveTo(x+j*15,y+(j%2)*3);a.lineTo(x+j*15+3,y+40);a.stroke()}a.beginPath();a.moveTo(x-9,y+34);a.lineTo(x+56,y+7);a.stroke()}
  a.fillStyle='#4a4136';a.font='600 44px sans-serif';a.fillText('মা, আমি ভালো আছি',40,240)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const o=mesh(g,new T.PlaneGeometry(1.5,.75),new T.MeshStandardMaterial({map,transparent:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2}),6.785,1.62,-4.4);o.rotation.y=-Math.PI/2;o.castShadow=false}
 // The office: a board with those looked for, shelves of files, a bench to wait on.
 box(g,0x7a5230,-1.9,1.75,-7.77,1.7,1.1,.05);sign(g,'ওয়ান্টেড',-1.9,2.17,-7.735,.9,.2)
 for(let i=0;i<6;i++){box(g,0xece4cf,-2.5+(i%3)*.6,i<3?1.83:1.45,-7.738,.3,.34,.006);box(g,[0x5a4a3c,0x3f4a55,0x6a5644][i%3],-2.5+(i%3)*.6,i<3?1.86:1.48,-7.733,.17,.19,.006)}
 wall(1.75,-7.6,1.5,.36,1.75,0x4d5b57);for(let k=0;k<3;k++)for(let j=0;j<9;j++)box(g,[0x8a2f2a,0x2f5a7d,0xb48a3a,0x4d6b45][(j*3+k)%4],1.13+j*.155,.42+k*.52,-7.40,.10,.34,.03)
 wall(-2.2,-2.45,.42,1.7,.44,0x7d5835)
 // The flag over the yard.
 box(g,0xd9dcdd,-6.6,2.9,7.6,.055,5.7,.055,.02);box(g,cream,-6.6,.14,7.6,.55,.24,.55,.05)
 {const c=document.createElement('canvas');c.width=320;c.height=192;const a=c.getContext('2d');a.fillStyle='#006a4e';a.fillRect(0,0,320,192);a.fillStyle='#f42a41';a.beginPath();a.arc(144,96,64,0,7);a.fill()
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const geo=new T.PlaneGeometry(1.5,.9,14,2),p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.07*Math.sin((p.getX(i)+.75)*4.2)*(p.getX(i)+.75));geo.computeVertexNormals()
  mesh(g,geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.9}),-5.83,5.2,7.6)}
 const cage=new T.Group();g.add(cage);cage.position.set(3.45,0,-3.37)
 for(let i=0;i<5;i++)box(cage,iron,.045+i*.2125,1.11,0,.032,2.02,.05)
 for(const y of [.13,.9,1.75,2.09])box(cage,iron,.47,y,0,.90,.055,.055)
 box(cage,0x9a7d33,.86,1.12,.035,.10,.15,.06,.012);box(cage,0xb7bcbe,.86,1.215,.05,.055,.075,.018,.006);batch(cage)
 const bolt=world.createCollider(R.ColliderDesc.cuboid(.46,1.03,.035))
 sign(g,'হাজত',4.96,2.35,-3.29,1.4,.37)
 sign(g,'থানা • রূপনগর',0,3.38,-.25,5.1,1.04)
 for(const side of [-1,1]){
  box(g,navy,side*4.83,.25,-.99,4.38,.25,.05)
  box(g,cream,side*4.83,2.69,-.77,4.68,.11,.95)
  box(g,0x174138,side*4.83,1.8,-1.19,4.33,.073,.09)
  box(g,navy,side*2.72,2.29,9,.57,.12,.61)
  box(g,cream,side*2.72,2.44,9,.28,.24,.28,.06)
  for(let i=0;i<8;i++)box(g,cream,side*7.52,.84,8.5-i*2.35,.33,1.7,.36)
 }
 box(g,navy,0,3.44,-4.4,14.25,.113,8.03)
 // The gate: two steel leaves on wheels. They run on a rail along the inside of
 // the wall and draw back behind it, so that nothing swings into the yard.
 const steel=0x16305c,gold=0xc9a24a,TRACK=8.69,REST=2.47,LEAF=2.63,gates=[]
 box(g,0x55595a,0,.072,TRACK,10.5,.022,.15);box(g,chrome,0,.09,TRACK,10.5,.03,.022)
 for(const side of [-1,1]){
  const gate=new T.Group(),wheels=[],at=x=>side*x;g.add(gate);gate.position.set(0,.105,TRACK)
  // Frame, sheet below, bars above.
  for(const x of [.05,LEAF/2,LEAF-.05])box(gate,steel,at(x),.90,0,.075,1.56,.065,.008)
  for(const y of [.15,.84,1.64])box(gate,steel,at(LEAF/2),y,0,LEAF-.02,.075,.058,.008)
  for(const x of [LEAF*.25+.012,LEAF*.75-.012]){
   box(gate,0x122a52,at(x),.495,0,LEAF/2-.09,.63,.014)
   for(const z of [-1,1])box(gate,0x1b3b6e,at(x),.495,z*.012,LEAF/2-.36,.38,.014,.006)
  }
  for(let i=0;i<14;i++){const x=.05+(i+.5)*(LEAF-.1)/14;if(Math.abs(x-LEAF/2)<.05)continue
   box(gate,steel,at(x),1.27,0,.022,.84,.022)
   const tip=mesh(gate,new T.ConeGeometry(.024,.095,4),gold,at(x),1.735,0);tip.rotation.y=Math.PI/4}
  box(gate,steel,at(LEAF/2),1.24,0,LEAF-.1,.026,.03)
  // The handle at the meeting edge, both sides.
  for(const z of [-1,1]){box(gate,chrome,at(.05),1.08,z*.075,.026,.26,.022,.008);for(const y of [.98,1.18])box(gate,chrome,at(.05),y,z*.052,.022,.022,.04)}
  batch(gate)
  for(const x of [.42,LEAF-.42]){const w=new T.Group();w.position.set(at(x),.055,0);gate.add(w)
   const o=mesh(w,new T.CylinderGeometry(.055,.055,.036,18),0x2b2f33,0,0,0);o.rotation.x=Math.PI/2
   for(const a of [0,Math.PI/2])box(w,chrome,0,0,0,.078,.014,.044).rotation.z=a
   batch(w);wheels.push(w)}
  // What holds it upright: a pair of rollers on the pillar, at the middle rail.
  for(const y of [.86,1.03])box(g,chrome,side*2.62,y,8.757,.07,.05,.06,.012)
  // Only what closes the way in is solid; along the wall there is room for it.
  const collider=world.createCollider(R.ColliderDesc.cuboid(1.25,.87,.045))
  world.createCollider(R.ColliderDesc.cuboid(1.32,.675,.1125).setTranslation(102+side*3.83,2.675,87+8.7775))
  gates.push({gate,wheels,collider,side})
 }
 batch(g)
 // `k`: how far it stands open, 0 to 1.
 const swing=k=>{
  const l=k*REST,half=(2.51-l)/2
  for(const {gate,wheels,collider,side} of gates){
   gate.position.x=side*l;for(const w of wheels)w.rotation.z=-side*l/.055
   collider.setEnabled(half>.03);collider.setHalfExtents({x:Math.max(.03,half),y:.87,z:.045})
   collider.setTranslation({x:102+side*(l+half),y:2.95,z:87+TRACK})
  }
 }
 swing.leaf=k=>[k*REST,k*REST+LEAF,87+TRACK]
 // The cell door, opened outwards by `a`.
 swing.cell=a=>{cage.rotation.y=-a;cage.updateMatrixWorld(true);bolt.setRotation(cage.quaternion);bolt.setTranslation(cage.localToWorld(new T.Vector3(.47,1.06,0)))}
 swing.cell(0)
 return swing
}
// Radius of the steering wheel.
export const HELM=.175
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
  // Low enough for a grown man to sit under the roof with his feet on the pedals.
  box(g,0x30383d,side*.401,.838,-.162,.601,.194,.596,.09)
  box(g,0x242932,side*.401,1.107,-.421,.585,.69,.179,.086).rotation.x=-.14
  box(g,rubber,side*.401,1.542,-.465,.328,.227,.169,.078)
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
  bar(door,dark,[[side*-.02,1.08,-.84],[side*-.085,1.08,-.81],[side*-.085,1.08,-.55],[side*-.02,1.08,-.52]],.011)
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
 // What the driver holds and treads on. The rim turns on its own column.
 const helm=new T.Group();helm.position.set(-.401,1.29,.235);helm.rotation.x=-.98
 helm.rotation.order='YXZ';g.add(helm)
 const rim=new T.Group();helm.add(rim)
 mesh(rim,new T.TorusGeometry(HELM,.0125,10,40),bezel,0,0,0).rotation.x=Math.PI/2
 for(const a of [Math.PI/2,Math.PI*7/6,Math.PI*11/6]){
  const spoke=box(rim,bright,Math.cos(a)*HELM*.52,-.004,-Math.sin(a)*HELM*.52,HELM*.96,.007,.021,.003);spoke.rotation.y=a
 }
 mesh(rim,new T.CylinderGeometry(.036,.041,.026,24),bezel,0,0,0)
 mesh(helm,new T.CylinderGeometry(.021,.024,.31,12),dark,0,-.16,0)
 batch(rim)
 for(const [x,y] of [[-.505,.735],[-.415,.745],[-.305,.745]])box(g,rubber,x,y,.545,.062,.085,.02,.006).rotation.x=-.5
 batch(g)
 return {g,doors,wheels,lights,rim}
}

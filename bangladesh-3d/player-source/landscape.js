import { shadowOf } from './efficiency.js'
import {clearView,lift} from './sight.js'
import {airUniforms,airCode,airFrond} from './wind.js'
import { press, presses, aside, wader } from "./real.js";
import {grasses} from "./delta.js"
import {pasture} from './player/habitat.js'
import {clearance} from './nature.js'
import everyTree from './grove.js'
const grove=everyTree.filter(t=>!t.outer)
import * as T from "three";
import layout from "./layout.json";
import { fields, ponds } from "./land.js";
import { pinna, plant } from "./nursery.js";
import { earth, plank, moss } from "./market.js";
const { sin, cos, PI } = Math;
const plants = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
});
const batches = [],
  patches = [];
export function gardens(ctx, kit) {
  const {
    scene,
    put,
    rod,
    box,
    parent,
    grid,
    plain,
    flush,
    time,
    straw,
    bank,
    wood,
  } = ctx;
  const { rail, prop, board } = kit;
  const mat = plants;
  mat.onBeforeCompile = (s) => {
    airUniforms(s);
    s.uniforms.pressed = press;
    s.uniforms.wader = wader;
    s.vertexShader =
      presses + airCode +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + airFrond(.2,.012) + aside,
      );
    clearView(s);
  };
  // The body of a field as seen from afar. Close by the plants themselves stand
  // there: it sinks away under them, or it would hide his legs like a blanket.
  const mass = mat.clone();
  mass.onBeforeCompile = (s) => {
    mat.onBeforeCompile(s);
    s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#ifdef USE_INSTANCING
      {vec3 at=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;transformed.y*=smoothstep(13.,30.,distance(at.xz,cameraPosition.xz));}
      #endif
      #include <project_vertex>`);
  };
  mass.customProgramCacheKey = () => "field from afar";
  const leaves = grid(4, 7, (u, v) => [
    (u - 0.5) * Math.pow(sin(PI * v), 0.74),
    v * 0.54 - 0.84 * v * v + 0.16 * Math.abs(u - 0.5) * sin(v * PI),
    v,
    u,
    v,
    0.78 + v * 0.27,
  ]);
  const pin = pinna(),
    petal = new T.SphereGeometry(1, 9, 6);
  function spray(x, y, z, size, n = 11) {
    for (let i = 0; i < n; i++)
      put(
        leaves,
        mat,
        i % 2 ? 0x518333 : 0x749339,
        x,
        y,
        z,
        size * 0.35,
        size,
        size,
        sin(i + x) * 0.59,
        i * 2.4 + z,
        cos(i) * 0.31,
      );
  }
  function palm(x, z, h) {
    const seed=sin(x*13+z*7+h),date=seed<-.48,areca=seed>.42
    const kind=date?'Date':areca?'Areca':'Coconut'
    const radius=date?.235:areca?.088:.151
    const lean=areca?.28:date?.46:1.16
    h+=3 // tall ones: the fronds stand clear over the roofs
    const p=t=>[x+lean*seed*t*t,1.97+h*t,z+.24*sin(t*3+seed)*t]
    for(let i=0;i<24;i++){
      const t=i/24
      rail(p(t),p((i+1)/24),radius*(1+.85*(1-t)**6+.05*sin(i*4)),areca&&i>20?0x749247:i%2?0xbfae94:0xab9577,wood)
    }
    const n=date?29:areca?13:20
    for(let i=0;i<n;i++){
      const length=.9+.12*sin(i*4.1+h)
      put(grasses[kind+(i%2)]||pin,mat,i%4?0x53752f:0x819945,...p(1),
        length,length,length, -1.12+1.87*i/n, i*2.4+x,.14*sin(i))
    }
  }
  function banana(x, z, j) {
    const h = 2.3 + 0.38 * sin(j);
    rail([x, 1.96, z], [x + 0.17, h + 2, z], 0.216, 0x9eaa57, plank);
    for (let k = 0; k < 13; k++)
      put(
        grasses["Banana"+(k%2)]||leaves,
        mat,
        k % 3 ? 0x62952c : 0x87a333,
        x + 0.17,
        h + 2,
        z,
        0.48,
        1.74,
        1.57,
        -1.21 + 0.14 * k,
        k * 2.4 + j,
        0.22 * sin(k),
      );
  }
  const finish = (start, d) => {
    flush();
    for (let o of scene.children.slice(start)) {
      o.userData.garden = d;
      batches.push(o);
    }
  };
  // Orchard details share the same placements and disappear beyond leaf detail range.
  const produce = grid(14,12,(u,v)=>{
    const a=u*2*PI,r=sin(v*PI)**.68*(1.12-.23*v)
    return [r*cos(a)+.18*v*v,2*v-1,r*sin(a),u,v,.56+.44*v]
  })
  for(const [index,t] of grove.entries()){
    if(t.group!=='orchard'&&!(t.group==='woodland'&&index%9===0&&t.height>8))continue
    const first=scene.children.length
    const y=ctx.height(t.x,t.z)
    parent.makeRotationY(t.rotation).setPosition(t.x,y,t.z)
    if(t.group==='orchard'){
      const jack=index%3===1
      for(let j=0;j<(jack?3:7);j++){
        const a=j*2.4+index,h=t.height*(.32+.076*cos(j*8))+lift(t.height/9.5),r=jack?.22:t.radius*(.28+.12*sin(a))
        const x=r*cos(a),z=r*sin(a),size=jack?.131:.049
        rail([0,h+.44,0],[x,h+.1,z],jack?.053:.033,0x624a2b,wood)
        rail([x,h+.1,z],[x,h-.06,z],.014,0x65662a,plain)
        put(produce,plain,jack?0x838331:j%2?0x9ea937:0xa4ad42,x,h-size*1.45,z,size,size*1.64,size*.87,.19,a,.17)
        if(!jack)for(let f=0;f<6;f++)put(leaves,mat,0x48752a,x,h+.1,z,.069,.43,.28,-.12+f*.075,a+f,0)
      }
    }
    parent.identity()
    finish(first,43)
  }
  for(let [x,z] of [[-62,-126],[219,67],[283,127],[-79,-425],[49,-407],[-53,-102],[200,140]]){
    const start=scene.children.length,free=clearance(x,z)
    for(let k=0;k<15;k++){
      const a=k*2.4,u=x+1.25*cos(a),v=z+1.25*sin(a),h=6.3+1.8*cos(k*7+x)+.9*sin(z)
      if(!free(u,v)||bank(u,v)<5)continue
      const y=ctx.height(u,v)
      const pos=t=>[u+(1.6+.62*cos(x+k))*t*t*cos(a),y+h*t,v+(1.6+.62*cos(x+k))*t*t*sin(a)]
      for(let i=0;i<12;i++){
        rail(pos(i/12),pos((i+1)/12),.079-i*.003,i%2?0x838545:0x737b34,plain)
        if(i>3)for(let j=0;j<7;j++)put(leaves,mat,j%2?0x6f962b:0x4a7028,...pos(i/12),.05,.56,.58,-.39+.18*j,a+j*.94+i+z,.3)
      }
    }
    finish(start,70)
  }
  // Damp understory, grouped by cell for independent distance culling.
  const under=new Map()
  function patch(x,z,seed){
    const k=Math.floor(x/28)+':'+Math.floor(z/28)
    if(!under.has(k))under.set(k,[])
    under.get(k).push([x,z,seed])
  }
  grove.forEach(({x,z},i)=>{if(i%6===1)patch(x,z,i)})
  for(let [x,z,w,d] of layout.ponds)for(let i=0;i<10;i++)patch(x+(w+5)*cos(i*2.4),z+(d+5)*sin(i*2.4),i)
  for(let z=-486;z<493;z+=20){
    const x=266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*Math.max(0,z-180)
    for(let side of [-1,1])patch(x+side*(25+3*cos(.026*z)+1.5*sin(z*.064)),z,z+500)
  }
  for(let cluster of under.values()){
    const start=scene.children.length
    for(let [x,z,i] of cluster){
      const free=clearance(x,z)
      for(let j=0;j<2;j++){
        let u=x+2.5*cos(j*2.4+i),v=z+1.91*sin(j*2.4+i)
        if(Math.abs(u)>498||Math.abs(v)>498||!free(u,v)||bank(u,v)<1.25)continue
        const h=ctx.height(u,v)
        if(j===0)plant(put,time,'fern',u,h-.025,v,.52+.15*sin(i),i)
        else spray(u,h-.02,v,.47+.22*cos(i*2+j),9)
      }
    }
    finish(start,46)
  }
  for(let [x,z] of [[-56,-138],[-53,-105],[220,78],[218,109],[269,70],[266,88],[283,118],[-4,-189],[52,-126]]){
    const first=scene.children.length,free=clearance(x,z)
    if(free(x,z)&&bank(x,z)>5){
      palm(x,z,8+1.2*cos(z))
      for(let i=0;i<4;i++){
        const u=x+2*cos(i*2.4),v=z+2*sin(i*2.4)
        if(free(u,v)&&bank(u,v)>5)banana(u,v,i)
      }
    }
    finish(first,145)
  }
  for (let [i, b] of layout.buildings
    .filter((b) => b.type === "home")
    .entries()) {
    const mark = scene.children.length;
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 0, b.z);
    palm(-6.06, -0.91, 8.52 + sin(i) * 1.4);
    for (let k = 0; k < 3; k++)
      banana(5.66 + 0.64 * cos(2 * k), -1.88 + 0.69 * sin(2 * k), i + k);
    finish(mark, 244);
    const first = scene.children.length;
    for (let s of [-1, 1]) {
      for (let j = 0; j < 17; j++) {
        let x = s * (2.01 + j * 0.286),
          z = 7.3 + 0.32 * sin(j * 0.22);
        rail(
          [x, 1.97, z],
          [x + 0.05 * sin(j), 3.04 + 0.11 * cos(j * 7), z],
          0.063,
        );
        if (j < 16)
          for (let y of [2.31, 2.84])
            rail(
              [x, y, z],
              [x + s * 0.286, y, 7.3 + 0.32 * sin((j + 1) * 0.22)],
              0.053,
            );
        if (j % 2 === 0) spray(x, 2.21, z + 0.37, 0.61);
      }
      for (let j = 0; j < 11; j++) {
        let x = s * (4.75 + 0.2 * sin(j)),
          z = 2.4 + j * 0.37;
        rail([x, 1.97, z], [x, 2.82, z], 0.021, 0x425731, plain);
        spray(x, 2.53, z, 0.63);
        if (j % 2 === 0)
          for (let k = 0; k < 6; k++)
            put(
              leaves,
              mat,
              i % 2 ? 0xe62327 : 0xeaa539,
              x,
              2.85,
              z,
              0.108,
              0.13,
              0.136,
              -0.44,
              (k * PI) / 3,
            );
      }
    }
    prop("bucket", 5.1, 2.15, 4.85, 0.41);
    box(moss, 0xe8e1c7, 5.69, 2.051, 4.66, 1.84, 0.19, 1.93);
    const green = 0x16604e;
    rail([5.82, 2.11, 4.5], [5.82, 3.27, 4.5], 0.159, green, plain);
    rail([5.82, 2.94, 4.5], [5.46, 2.94, 4.5], 0.093, green, plain);
    rail([5.46, 2.84, 4.5], [5.46, 2.96, 4.5], 0.075, green, plain);
    rail([5.82, 3.23, 4.5], [6.46, 2.83, 4.5], 0.06, green, plain);
    for (let j = 0; j < 14; j++)
      rail(
        [-5.2 + (j % 4) * 0.19, 2.11 + Math.floor(j / 4) * 0.16, 3.3],
        [
          -5.13 + (j % 4) * 0.19,
          2.09 + Math.floor(j / 4) * 0.16,
          4.56 + 0.21 * sin(j),
        ],
        0.19,
      );
    for (let x of [-3, 3]) rail([x, 2, -5.4], [x, 4.13, -5.4], 0.074);
    rail([-3, 4, -5.4], [3, 4, -5.4], 0.012);
    for (let x of [-2.26, -1.37, 1.54])
      put(
        leaves,
        plain,
        x > 0 ? 0x8a3742 : 0xd8ba74,
        x,
        3.91,
        -5.4,
        0.92,
        1.15,
        1.26,
        PI * 0.52,
      );
    parent.identity();
    finish(first, 71);
  }
  const bazaarStart = scene.children.length;
  for (let b of layout.buildings.filter((b) => b.id.startsWith("shop-"))) {
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 0, b.z);
    for (let s of [-1, 1]) {
      for (let k = 0; k < 5; k++) spray(3.64 * s, 2.21, -2 + k * 1.41, 0.56, 9);
      if (s === 1) prop("fern", 3.45, 1.98, 3.41, 1.03);
    }
    const shopIndex = Number(b.id.slice(-2));
    // Keep the shade trees between adjacent roofs. Crown starts above the cable.
    if ([0, 2, 4, 7, 10, 12, 15].includes(shopIndex))
      palm(4.87, 1.45, 11.8 + 1.6 * cos(shopIndex));
    if ([1, 3, 5, 8, 9, 11, 14, 16].includes(shopIndex))
      banana(4.84, 4.18, shopIndex);
    for (let k = 0; k < 9; k++)
      spray(4.6 + 0.2 * cos(k), 2.22, 4.8 - k * 0.68, 0.71, 9);
    parent.identity();
  }
  for (let x of [-30, -10, 10, 30, 50, 70]) {
    let z = 94.98;
    rail([x, 1.98, z], [x, 10.3, z], 0.23, 0xc8c8be, moss);
    rail([x, 9.2, z], [x, 9.73, z + 1.61], 0.082, 0x66584d);
    box(plain, 0xe9dec9, x, 9.65, z + 1.71, 0.34, 0.14, 0.73);
    if (x < 70)
      for (let j = 0; j < 14; j++)
        for (let k of [0, 0.45]) {
          let p = (n) => [
            x + (n * 20) / 14,
            10.12 - k - 0.68 * sin((PI * n) / 14),
            z,
          ];
          rail(p(j), p(j + 1), 0.029, 0x211d19, plain);
        }
  }
  finish(bazaarStart, 172);
  // Palm beds, bamboo clumps and irrigated paddy bunds
  for (let b of layout.buildings.slice(0, 3)) {
    const j = scene.children.length;
    parent.makeRotationY((b.rotation * PI) / 180).setPosition(b.x, 0, b.z);
    for (let s of [-1, 1])
      for (let z of [-0.29, -0.08, 0.21])
        palm(s * (b.width / 2 - 4.3), z * b.depth, 10.26 + s);
    parent.identity();
    finish(j, 290);
  }
  const reed = grid(2, 5, (u, v) => [
    (u - 0.5) * 0.065 * (1 - v * 0.93),
    v - 0.29 * v * v,
    v * v * 0.31,
    u,
    v,
    0.53 + 0.63 * v,
  ]);
  const wet=new T.MeshStandardMaterial({color:0x475849,roughness:.43,metalness:0,normalMap:earth.normalMap,normalScale:new T.Vector2(.08,.08),side:T.DoubleSide})
  wet.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=mix(diffuseColor.rgb*1.4,outgoingLight*vec3(.64,.85,.78),.24);
      #include <opaque_fragment>`)
  }
  const bed=grid(9,12,(u,v)=>[u-.5,.004*sin(7*u+5*v),v-.5,u*2,v*3,.91])
  // A persistent lower canopy keeps the patch silhouette when blade batches sleep.
  const crop=grid(24,36,(u,v,i,j)=>{
    const rim=Math.min(1,i,j,24-i,36-j)
    const fleck=sin(i*23.7+j*12.6)+.45*cos(i*4.9-j*13.5)
    return [u-.5,rim*(.91+.09*fleck+.066*sin(v*12+u*6)),v-.5,u,v,.47+rim*(.44+.13*fleck)]
  })
  const berm=grid(8,32,(u,v)=>{
    const edge=2*u-1,ripple=sin(23*v)+.43*cos(57*v)
    return [edge*(.43+.04*ripple)+.061*sin(13*v),.155*(1-edge**2)+.018*ripple,v-.5,u*.36,5*v,.74+.21*cos(edge*PI)]
  })
  const turf=earth.clone()
  turf.vertexColors=true
  turf.emissive.set(0x3d4118)
  berm.userData.bund=true
  turf.displacementScale=.012
  turf.displacementBias=0
  for (let [i, [a, b, c, d]] of fields.entries()) {
    const m = scene.children.length, far = i >= layout.fields.length;
    for (let x = a; x < c; x += 11)
      for(let z=b;z<d;z+=18){
        const len=Math.min(18,d-z),span=Math.min(11,c-x)
        put(berm,turf,0xc6ce79,x,2.017,z+len/2,1,1,len)
        put(berm,turf,0xc3c574,x+span/2,2.012,z,1,.96,span,0,PI/2)
        if((x-a)%33===0)put(bed,wet,0xb5b99b,x+.53,2.068,z+len/2,.47,1,len-.75)
        for(let j=0;j<len*1.5;j++){
          const t=(j+.5)/1.5
          put(grasses.Short||reed,mat,j%5?0x77983e:0xb2a557,x+.24*sin(7*j),2.116,z+t,1.5,.65+.28*cos(j),1.3,0,j*2.4)
        }
      }
    finish(m, far ? 330 : 2400);
    for(const piece of scene.children.slice(m)){
      if(piece.geometry===grasses.Short)piece.userData.garden=38
    }
    for (let x = a + 1; x < c - 0.8; x += 11)
      for (let z = b + 1; z < d - 1; z += 18) {
        if(pasture.some(([u,v])=>Math.abs(u-x-4.5)<.1&&Math.abs(v-z-8)<.1))continue;
        const phase=(i*3+(x-a-1)/11+2*(z-b-1)/18)%7
        const width=Math.min(c-x,10.45),depth=Math.min(d-z,17.45)
        const mustard=phase===2,garden=phase===4
        const flood=phase===1
        const mud=phase===5
        const ripe=phase===3||phase===6||phase===0
        const tone=[0xb99a45,0x88ac57,0x839732,0xc8923a,0x90a640,0xa57a43,0xc49a42][phase]
        const baseCount=scene.children.length
                put(bed,flood?wet:turf,flood?0x878c73:mud?0xd4ac80:ripe?0xa88a4e:0x98bc4d,x-.7+width/2,2.062,z-.7+depth/2,width,1,depth)
        if(!flood && !mud){
          const tint=mustard?0xd3b12a:garden?0x618837:ripe?0xa87a2e:0x6c9238
          put(crop,mass,tint,x-.26+width*.46,2.05,z-.25+depth*.48,width*.92,garden?.19:mustard?.6:ripe?.69:.55,depth*.96)
        }
        // Out in the country a whole field is a few draws, not two to every bed.
        if(!far)finish(baseCount,2400)
        patches.push({
          x,
          z,
          create() {
            const first = scene.children.length;
            for (let k = 0; k < 21 && x + k * 0.46 < c - 0.5; k++)
              for (let j = 0; j < 35 && z + j * 0.48 < d - 0.4; j++) {
                const X = x + k * 0.46 + 0.077 * sin(j * 2+k*4.74),
                  Z = z + j * 0.48 + 0.081 * cos(k+j*8.2),
                  h = 0.88 + 0.09 * sin(X * 23 + Z)+.09*cos(X*.76+Z*1.45);
                const size=(mud?.16:flood?.38:ripe?1.14:1.04)*h
                const twist=j*2.36+k*.92
                if(garden||mustard){
                  put(grasses.Brassica||leaves,mat,garden?0x6b943e:0x809b32,X,2.05,Z,.89,h*1.3,.89,0,twist)
                  if(mustard)put(grasses.Mustard,mat,0xffcf27,X,2.052,Z,1,h,1,0,twist)
                  continue
                }
                const spread=flood?.82:1.56
                put(grasses.Dhan||reed,mat,tone,X,2.045,Z,spread,size,spread,0,twist)
                if(ripe && grasses.Grain && (j+2*k)%2===0)
                  put(grasses.Grain,mat,0xe0a044,X,2.045,Z,1.14,size,1.14,0,twist)
              }
            flush();
            return scene.children.slice(first);
          },
        });
      }
    if (far) finish(m, 330);
  }
  for (let [i, [x, z, w, h]] of ponds.entries()) {
    const start = scene.children.length;
    for (let k = 0; k < 260; k++) {
      let u = x + w * (0.57 * cos(k * 2.4) + 0.22 * cos(k * 0.27)),
        v = z + h * (0.58 * sin(k * 2.4) + 0.22 * cos(k * 0.13));
      if (bank(u, v) > -1) continue;
      const l = 0.16 + 0.05 * cos(k);
      put(
        petal,
        plain,
        k % 2 ? 0x56783a : 0x718c42,
        u,
        0.042,
        v,
        l,
        0.016,
        l * 0.87,
      );
      if (k % 12 === 0)
        for (let n = 0; n < 8; n++)
          put(
            leaves,
            mat,
            0xffc4d2,
            u,
            0.058,
            v,
            0.074,
            0.142,
            0.119,
            -0.85,
            n * 0.79,
          );
    }
    finish(start, 75);
  }
}
const size = new T.Matrix4(), box = new T.Box3();
function tall(o) {
  if (!o.isInstancedMesh || !o.count) return 9;
  o.geometry.boundingBox || o.geometry.computeBoundingBox();
  o.getMatrixAt(0, size);
  box.copy(o.geometry.boundingBox).applyMatrix4(size);
  const h = box.max.y - box.min.y;
  // Flat things throw no shadow either.
  if (h < 0.3) o.castShadow = false;
  return h;
}
export function gardenVisibility(cam, q) {
  let p = cam.position;
  for (let t of patches) {
    const d = Math.hypot(p.x - t.x - 5, p.z - t.z - 8, p.y - 3);
    const range = [17, 22, 28, 35, 48][q];
    if (d < range && !t.parts) t.parts = t.create();
    if (t.parts && d > range + 12) {
      for (let mesh of t.parts) {
        mesh.removeFromParent();
        mesh.dispose();
      }
      t.parts = null;
    }
  }
  for (let o of batches) {
    let b = o.boundingSphere;
    // From high above the fields show by their beds alone.
    if (p.y > 350 && (o.userData.garden !== 330 || (o.sown ??= o.geometry.index?.count > 1500 || o.geometry.boundingSphere?.radius < .5))) { o.visible = false; continue; }
    let far = o.userData.garden * [0.55, 0.72, 1, 1.16, 1.45][q] + (o.userData.garden === 330 ? p.y * 3 : 0);
    // A bed of earth or young rice three hundred metres off is less than a line.
    if (q < 2) far = Math.min(far, Math.max(p.y * 9, (o.userData.tall ??= tall(o)) * 85 + 60));
    o.visible = p.distanceToSquared(b.center) < (b.radius + far) ** 2;
    if (o.visible) shadowOf(o, p.distanceTo(b.center) - b.radius, q);
  }
}

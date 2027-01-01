import {narikel,kochugach,bichuti,fuljhar,agacha,kolarong,kolagach} from './flora.js'
import {clearView,HAZE} from './sight.js'
import {shadowOf} from './efficiency.js'
import {airUniforms,airCode,airFrond} from './wind.js'
import trees,{yards} from "./grove.js"
import {banks,showBanks} from './riparian.js'
import {plants,canopy} from './botany.js'
import {rise,meadow,farGrass,tea,clearance} from './nature.js'
import {verges,streamVerges} from './flora.js'
import {worn} from './worn.js'
import {stall} from './stalls.js'
import {districts,streamDistricts} from './districts.js'
import {measured} from "./film.js";import {mireCode} from './mire.js';import {grain as cloudy} from './real.js';import {civic} from "./civic.js";import {vendors} from "./vendors.js";import {manageMarket} from "./market.js";
import {prepareForest,streamForest} from "./forest.js";
import layout from './layout.json'
import {ponds,LIMIT,OLD,roads,line,fields,sites as plots} from './land.js'
import {teaGarden,streamTea} from './tea.js'
import {teaHouse,streamHouse} from './teahouse.js'
import {addNetwork} from './network.js'
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import {grey,handOver,shared} from "./lean.js"
const compressed = [];
export async function startTextures(renderer) {
  const manager = T.DefaultLoadingManager;
  manager.itemStart("village materials");
  const basis = new KTX2Loader(new T.LoadingManager())
    .setTranscoderPath("./basis/")
    .setWorkerLimit(2)
    .detectSupport(renderer);
  try {
    await Promise.all(
      compressed.map(async ([m, n]) => {
        try {
          const t = await basis.loadAsync("./" + n + "_diff.ktx2");
          t.colorSpace = T.SRGBColorSpace;
          t.wrapS = t.wrapT = T.RepeatWrapping;
          t.anisotropy = 4;
          t.repeat.y = -1;
          t.offset.y = 1;
          m.map = handOver(t);
        } catch {
          m.map = tex(n + "_diff.jpg", true);
        }
      }),
    );
  } finally {
    straw.map.colorSpace = T.NoColorSpace;
    reeds.map = straw.map;
    basis.dispose();
    manager.itemEnd("village materials");
  }
}
import { plant, pinna } from "./nursery.js";
import * as T from "three";
export const scene = new T.Scene(),
  V = T.Vector3,
  time = { value: 0 },
  loader = new T.TextureLoader();
let seed = 147;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { sin, cos, abs, min, max, PI } = Math,
  R = (a, b) => a + (b - a) * rand(),
  tau = PI * 2;
function tex(name, color = false) {
  let t = loader.load("./" + name);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = T.SRGBColorSpace;
  return shared(t, name);
}
function surface(n) {
  let get = (b) => tex(n + "_" + b + ".jpg", b == "diff");
  let compress = ![
    "bamboo_wall_03",
    "rusty_corrugated_iron",
    "plastered_wall_02",
  ].includes(n);
  const m = new T.MeshStandardMaterial({
    map: compress ? null : get("diff"),
    roughnessMap: grey(get("rough"), T.RGFormat),
    aoMap: grey(get("ao"), T.RedFormat),
    normalMap: get("nor_gl"),
    side: T.DoubleSide,
  });
  if (compress) compressed.push([m, n]);
  return m;
}
const [grass, soil, roof, straw, wood, wall, bark] = [
  "leafy_grass",
  "dirt_floor",
  "rusty_corrugated_iron",
  "thatch_roof_angled",
  "wood_planks_dirt",
  "plastered_wall_02",
  "bark_brown_01",
].map(surface);
// The land is under short grass, from a scan of real turf.
grass.map=tex("ghash.jpg",true);grass.normalMap=tex("ghash_nor.jpg");{const k=compressed.findIndex(([m])=>m===grass);compressed.splice(k,1)}
// Trodden earth is silt; where little grass stands, weeds creep over it.
soil.map=tex("mati.jpg",true);soil.normalMap=tex("mati_nor.jpg");{const k=compressed.findIndex(([m])=>m===soil);compressed.splice(k,1)}
const lota=tex("lota.jpg",true);
roof.map.repeat.set(1.2, 1);
roof.map.colorSpace = T.NoColorSpace;

const plain = new T.MeshStandardMaterial({ side: T.DoubleSide }),
  dark = new T.MeshBasicMaterial({ color: 0x1d1511 }),
  glow = new T.MeshBasicMaterial({ color: 0xffb456 });
const blade=null,palm=null,crown=null;
const boxG = measured(new T.BoxGeometry()),
  plane = new T.PlaneGeometry(),
  rodG = new T.CylinderGeometry(0.42, 0.5, 1, 8),
  bucket = new Map(),
  tmp = new T.Object3D(),
  up = new V(0, 1, 0);
let parent = new T.Matrix4();
function put(g, m, c, x, y, z, w, h, d, a = 0, b = 0, f = 0) {
  tmp.position.set(x, y, z);
  tmp.scale.set(w, h, d);
  if (a instanceof T.Quaternion) tmp.quaternion.copy(a);
  else tmp.rotation.set(a, b, f, "YXZ");
  tmp.updateMatrix();
  if (!bucket.has(g)) bucket.set(g, new Map());
  let set = bucket.get(g);
  if (!set.has(m)) set.set(m, []);
  set.get(m).push([tmp.matrix.clone().premultiply(parent), new T.Color(c)]);
}
function flush() {
  for (let [g, set] of bucket)
    for (let [m, instances] of set) {
      // Keep large vegetation batches spatially local so both shadow and view
      // frustums can reject whole groves before vertex processing.
      let cells = new Map();
      for (let item of instances) {
        let e = item[0].elements,
          span = m === blade ? 16 : 44;
        let key =
          instances.length > 120 || (instances.length > 3 && g.attributes.position.count > 160)
            ? Math.floor(e[12] / span) * 4096 + Math.floor(e[14] / span)
            : 0;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(item);
      }
      for (let arr of cells.values()) {
        let o = new T.InstancedMesh(g, m, arr.length);
        arr.forEach(([mat, c], i) => {
          o.setMatrixAt(i, mat);
          o.setColorAt(i, c);
        });
        o.castShadow = m !== blade;
        o.receiveShadow = true;
        if (m === palm || m === crown || m.userData.wind)
          o.customDepthMaterial = new T.MeshDepthMaterial({
            depthPacking: T.RGBADepthPacking,
            map: m.map,
            alphaTest: m.userData.wind ? 0.24 : 0.45,
            side: T.DoubleSide,
          });
        o.computeBoundingSphere();
        scene.add(o);
      }
    }
  bucket.clear();
}
const box = (m, c, ...args) => put(boxG, m, c, ...args);
function rod(A, B, w, c = 0x986d45, m = bark) {
  let p = A.clone().lerp(B, 0.5);
  put(
    rodG,
    m,
    c,
    ...p,
    w,
    A.distanceTo(B),
    w,
    new T.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize()),
  );
}

export const river=z=>266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*max(0,z-180)
const width=z=>18+3*cos(.026*z)+1.5*sin(z*.064)
// By squares: which ponds can matter at a place is found out once for each.
const NONE=[],pondsAt=new Map()
for(const p of ponds){const [cx,cz,w,h]=p;for(let i=Math.floor((cx-2*w)/64);i<=Math.floor((cx+2*w)/64);i++)for(let j=Math.floor((cz-2*h)/64);j<=Math.floor((cz+2*h)/64);j++){const k=i*4096+j;(pondsAt.get(k)||pondsAt.set(k,[]).get(k)).push(p)}}
export function bank(x,z){
 let d=abs(x-river(z))-width(z)
 for(let [cx,cz,w,h] of pondsAt.get(Math.floor(x/64)*4096+Math.floor(z/64))||NONE){
  let u=(x-cx)/w,v=(z-cz)/h
  if(abs(u)>2||abs(v)>2)continue
  const a=Math.atan2(v,u)
  d=min(d,(Math.hypot(u,v)-1-.067*sin(3*a)-.042*sin(7*a+cx))*min(w,h))
 }
 return d
}
export function height(x,z){
 const d=bank(x,z)
 return max(-4,min(2+rise(x,z)+.023*sin(x*.77)*sin(z*.41)+.021*cos(x*.41+z*.25),d*.46+.07*sin(x*1.25-z*.96)))
}
function field(x, z) {
  let u = (x + sin(z * 0.04) * 3 + 3000) / 32,
    v = (z + 4 * sin(x * 0.03) + 3000) / 48;
  return [
    abs(u - Math.round(u)) < 0.025 || abs(v - Math.round(v)) < 0.02,
    0.5 +
      0.5 * sin(sin(Math.floor(u) * 43.23 + Math.floor(v) * 63.15) * 386.16),
  ];
}
const shadeField=handOver(canopy())
// The school yards where football is played (the posts stand in civic.js): worn to the
// earth before the goals and in the middle, a track along the edge, what is left of the
// chalk. x: how worn, y: chalk.
const pitches=layout.buildings.filter(b=>b.type==='secondary'||b.type==='primary').map(b=>{const high=b.type==='secondary',a=b.rotation*PI/180;return{x:b.x,z:b.z,c:Math.cos(a),s:Math.sin(a),half:high?15:9,at:high?18:13}})
const yardCode=()=>`vec2 yard(vec2 p,sampler2D g){vec2 o=vec2(0.);vec2 q;float n=texture2D(g,p*.061).r,m=texture2D(g,p*.27).g;${pitches.map(y=>`
 q=p-vec2(${y.x.toFixed(3)},${y.z.toFixed(3)});q=vec2(q.x*${y.c.toFixed(5)}-q.y*${y.s.toFixed(5)},q.x*${y.s.toFixed(5)}+q.y*${y.c.toFixed(5)}-${y.at.toFixed(1)});
 if(abs(q.x)<${(y.half+7).toFixed(1)}&&abs(q.y)<17.){float X=abs(q.x)-${y.half.toFixed(1)},e=length(vec2((X+1.6)/3.4,q.y/4.2)),mid=length(q/vec2(5.5,4.));
  float run=1.-smoothstep(.3,1.3,abs(abs(q.y)-10.6+1.2*(n-.5)));
  o.x=max(o.x,max(max(1.-smoothstep(.45,1.15,e+.8*(n-.5)),.85*(1.-smoothstep(.3,1.1,mid+.9*(n-.5)))),.6*run*smoothstep(.35,.6,n+.2*m)));
  float side=min(abs(X),abs(abs(q.y)-9.)),in1=step(X,.06)*step(abs(q.y),9.06);side=min(side,abs(length(q)-2.6));side=min(side,abs(q.x));
  o.y=max(o.y,in1*(1.-smoothstep(.035,.075,side))*smoothstep(.40,.62,m*.6+n*.5));}`).join('')}
 return o;}
`
grass.vertexColors = true;
grass.onBeforeCompile = (s) => {
  s.vertexShader='varying vec3 land;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nland=position;')
  s.uniforms.canopyAO={value:shadeField}
  s.uniforms.dirtN={value:soil.normalMap};s.uniforms.mudN={value:mud.normalMap}
  s.uniforms.lota={value:lota};s.uniforms.mudR={value:mud.roughnessMap}
  s.uniforms.grainMap={value:cloudy.value}
  s.uniforms.bed = { value: mud.map };
  s.uniforms.dirt = { value: soil.map };
  s.fragmentShader =
    yardCode()+"varying vec3 land;uniform sampler2D grainMap;float gateGround(vec2 p){p=abs(p-vec2(108.,-218.5))-vec2(25.,3.4);return 1.-smoothstep(-1.5,2.2,max(p.x,p.y));}"+mireCode+"uniform sampler2D canopyAO;uniform sampler2D dirtN,mudN,lota,mudR;uniform sampler2D bed;uniform sampler2D dirt;\n" +
    s.fragmentShader
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )','mix(mix(texture2D(normalMap,vMapUv),texture2D(dirtN,vMapUv*1.3),max(vColor.r,1.-thick)),texture2D(mudN,vMapUv*1.6),1.-smoothstep(.15,.68,vColor.b))')+'\nnormal=normalize(mix(mix(normal,mudTilt(land.xz,grainMap,.085),mud),mat3(viewMatrix)[1],water*.97));')
      .replace('#include <roughnessmap_fragment>', T.ShaderChunk.roughnessmap_fragment.replace('texture2D( roughnessMap, vRoughnessMapUv )','mix(mix(texture2D(roughnessMap,vMapUv),vec4(.93),vColor.r),texture2D(mudR,vMapUv*1.6)*.58,1.-smoothstep(.15,.68,vColor.b))')+'\nroughnessFactor=mix(mix(roughnessFactor,.74,mud),.08,water);').replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectSpecular*=mix(mix(1.,.62,mud),.33,water);')
      .replace(
        "#include <map_fragment>",
        "diffuseColor *= mix(mix(texture2D(map,vMapUv),texture2D(dirt,vMapUv),vColor.r),texture2D(bed,vMapUv*1.6),1.-smoothstep(.15,.68,vColor.b));",
      )
      .replace(
        "#include <color_fragment>",
        `diffuseColor.rgb=mix(vec3(.052,.085,.082),diffuseColor.rgb,exp(min(0.,land.y)*3.2));vec2 cell=vMapUv+1.3*sin(vMapUv.yx*.17)+.26*cos(vMapUv.yx*.34);cell/=vec2(6.4,9.6);vec2 fieldId=floor(cell);float farm=fract(sin(dot(fieldId,vec2(32.72,17.13)))*1423.67);float seed=mix(vColor.g,farm,smoothstep(18.,130.,cameraPosition.y));vec2 rim=abs(fract(cell)-.5);float ridge=smoothstep(.466,.49,max(rim.x,rim.y));diffuseColor.rgb*=mix(vec3(.32+seed*.14,.51+.19*seed,.271),vec3(.91,.84,.63),vColor.r)*vColor.b*(1.-ridge*.36);float ao=texture2D(canopyAO,land.xz*${(.5/LIMIT).toFixed(6)}+.5).r;float clayEdge=texture2D(dirt,land.xz*.061).r;float soilPatch=smoothstep(.31,.62,clayEdge+.09*sin(land.x*.64+land.z*.97));diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(dirt,land.xz*.37).rgb*vec3(.62,.6,.38),.32*soilPatch);diffuseColor.rgb*=vec3(.80,.90,.74);float speckle=.5+.24*sin(land.x*1.7+cos(land.z*1.2))+.26*cos(land.z*2.5+sin(land.x*.9));diffuseColor.rgb*=1.-.78*ao;diffuseColor.rgb*=mix(vec3(.54,.72,.51),vec3(1.,1.13,.96),speckle);float aerial=smoothstep(220.,850.,cameraPosition.y);float cover=sin(cell.x*.7+cos(cell.y*.63))+cos(cell.y*.85+sin(cell.x*.54))+sin(cell.y*.31+cell.x*.23);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.42,.86,.69),vec3(.116,.37,.255),smoothstep(-1.1,1.6,cover)),aerial);diffuseColor.rgb=mix(vec3(.062,.15,.165),diffuseColor.rgb,exp(min(0.,land.y+.12)*2.4));`+`
  float wide=texture2D(grainMap,land.xz*.0117).r,patchy=texture2D(grainMap,land.zx*.047+.4).g;
  vec3 lawn=mix(texture2D(map,land.xz*.41).rgb,texture2D(map,mat2(.8,.6,-.6,.8)*land.xz*.107).rgb,.42);
  lawn*=mix(vec3(.66,.66,.50),vec3(.98,.86,.58),clamp(.5+1.5*(wide-.5)+.7*(patchy-.5),0.,1.))*(1.-.62*ao)*(.35+.65*vColor.b);
  vec2 turn=mat2(.8,.6,-.6,.8)*land.xz;vec3 weed=mix(texture2D(lota,land.xz*.29).rgb,texture2D(lota,turn*.17+.3).rgb,smoothstep(.35,.65,texture2D(grainMap,land.xz*.021+.7).r))*(.62+.42*patchy)*(1.-.55*ao)*(.35+.65*vColor.b);
  float wild=.5+.27*sin(land.x*.41+1.7*sin(land.z*.23))+.23*sin(land.z*.67-land.x*.19+sin(land.x*.9)); // as nature.js sows the tufts
  float thick=smoothstep(.26,.56,wild+.55*(patchy-.5)+2.4*(dot(lawn,vec3(.33))-.10));lawn*=vec3(.74,.80,.66);vec3 loam=mix(texture2D(dirt,land.xz*.37).rgb,texture2D(dirt,turn*.12).rgb,.4)*vec3(.86,.80,.70)*(.62+.6*patchy)*(1.-.5*ao);weed=mix(loam,weed*vec3(1.1,.94,.70),.62*smoothstep(.38,.60,patchy));
  lawn=mix(weed,lawn,thick*.86);lawn=mix(vec3(dot(lawn,vec3(.35,.55,.10))),lawn,.74);
  diffuseColor.rgb=mix(lawn*exp(min(0.,land.y-.6)*1.4),diffuseColor.rgb,max(smoothstep(.45,.85,vColor.r),aerial*.55));
  vec2 lie=mudLie(land.xz,grainMap);float dryLand=smoothstep(.9,1.6,land.y),low=1.-aerial;
  // Bare, trodden earth shows through the grass everywhere, more of it in the shade.
  vec3 clod=texture2D(dirt,land.xz*.43).rgb;float blade=dot(lawn,vec3(.3,.6,.1));
  float bare=smoothstep(.60,.68,texture2D(grainMap,land.xz*.043+.1).r*.62+lie.x*.30+.35*ao+.22*vColor.r+.42*gateGround(land.xz)-1.1*(blade-.09)+.25*(clod.g-.3))*dryLand;
  diffuseColor.rgb=mix(diffuseColor.rgb,clod*vec3(.86,.79,.69)*(.55+.75*lie.x)*(1.-.45*ao),bare*.88*low*(1.-.75*thick));
  vec2 play=yard(land.xz,grainMap);diffuseColor.rgb=mix(diffuseColor.rgb,clod*vec3(.90,.80,.67)*(.62+.6*lie.x),play.x*.9*low);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.39,.34),play.y*.55*low);
  float mud=mireAt(land.xz)*dryLand*low*smoothstep(.30,.46,lie.x*.5+.5*texture2D(grainMap,land.zx*.09).g+.1),water=smoothstep(.55,.95,mud)*lie.y;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.076,.043)*(.30+1.1*lie.x)*(.45+2.1*clod.g),mud*.9);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.100,.071,.042),water*.85);`,
      );
};
function terrain(x, z, size, n, depth = size) {
  let g = new T.PlaneGeometry(
      size,
      depth,
      size === 300 ? 270 : n,
      depth === 300 ? 270 : depth === 175 ? (abs(z) < 300 ? 126 : 84) : n,
    )
      .rotateX(-PI / 2)
      .translate(x, 0, z),
    p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    let X = p.getX(i),
      Z = p.getZ(i),
      h = height(X, Z),
      d = bank(X, Z),
      [edge, t] = field(X, Z);

let dirt=1-T.MathUtils.smoothstep(d+.39*sin(X*1.1+Z*.8),1.2,4.05); if(edge)dirt=max(dirt,.39); if(X>-36&&X<81&&Z>85&&Z<115)dirt=.68
    p.setY(i, h);
    g.attributes.uv.setXY(i, X / 5, Z / 5);
    colors.push(
      dirt,
      t,
      (edge ? 0.67 : 1) * R(.89, 1.04) * min(1, max(0.26, h)),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const weave=g.index.array;g.index.array=weaves[weave.length+weave.constructor.name]??=weave;
  let o = new T.Mesh(g, grass);
  o.name = "ground";
  if(size===100&&depth===100&&n%4===0)o.userData.side=n;
  o.receiveShadow = true;
  scene.add(o);
}
// The land outside: coarser where it is flat, as fine as the old by the water.
// Every piece has a hem hanging down, so no gap shows between two finenesses.
// The outermost ring only carries the view on; he cannot walk on to it.
// Pieces of one fineness are woven alike: the weave is kept once.
const weaves={},outer={}
function outskirts(){
 let state=9241
 const r=()=>(state=state*16807%2147483647)/2147483647
 for(let x=50-LIMIT-100;x<LIMIT+100;x+=100)for(let z=50-LIMIT-100;z<LIMIT+100;z+=100){
  if(abs(x)<OLD&&abs(z)<OLD)continue
  const rim=abs(x)>LIMIT||abs(z)>LIMIT
  let wet=false,high=false
  for(let i=-50;i<=50;i+=10)for(let j=-50;j<=50;j+=10){if(bank(x+i,z+j)<9)wet=true;if(rise(x+i,z+j)>0)high=true}
  const n=rim?(wet?25:12):wet?(max(abs(x),abs(z))>1000?56:80):high?40:25,m=n+1,pos=[],uv=[],rgb=[],nor=[],idx=[],e=.6
  const vertex=(i,j,drop)=>{
   const X=x-50+100*i/n,Z=z-50+100*j/n,h=height(X,Z),d=bank(X,Z),[edge,t]=field(X,Z)
   let dirt=1-T.MathUtils.smoothstep(d+.39*sin(X*1.1+Z*.8),1.2,4.05);if(edge)dirt=max(dirt,.39)
   pos.push(X,h-drop,Z);uv.push(X/5,Z/5);rgb.push(dirt,t,(tea(X,Z)?.62:edge?.67:1)*(.89+.15*r())*min(1,max(.26,h)))
   const a=height(X-e,Z)-height(X+e,Z),b=height(X,Z-e)-height(X,Z+e),l=Math.hypot(a,2*e,b);nor.push(a/l,2*e/l,b/l)
  }
  for(let j=0;j<m;j++)for(let i=0;i<m;i++)vertex(i,j,0)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*m+i;idx.push(k,k+m,k+1,k+1,k+m,k+m+1)}
  const hem=[];for(let i=0;i<n;i++)hem.push([i,0]);for(let j=0;j<n;j++)hem.push([n,j]);for(let i=n;i>0;i--)hem.push([i,n]);for(let j=n;j>0;j--)hem.push([0,j])
  const base=m*m;for(const [i,j] of hem)vertex(i,j,.35)
  hem.forEach(([i,j],k)=>{const next=(k+1)%hem.length,[u,v]=hem[next],a=j*m+i,b=v*m+u;idx.push(a,b,base+k,b,base+next,base+k)})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  // A byte each is enough for these two, there is a lot of land.
  const bytes=(a,Kind,top)=>{const n=a.length/3,out=new Kind(n*4);for(let i=0;i<n;i++)for(let k=0;k<3;k++)out[i*4+k]=Math.round(max(-1,min(1,a[i*3+k]))*top);return out}
  g.setAttribute('normal',new T.BufferAttribute(bytes(nor,Int8Array,127),4,true));g.setAttribute('color',new T.BufferAttribute(bytes(rgb,Uint8Array,255).map((v,i)=>i%4===3?255:v),4,true))
  g.setIndex(new T.BufferAttribute(outer[n]??=new Uint16Array(idx),1))
  const o=new T.Mesh(g,grass);o.name=rim?'horizon':'ground';if(!rim&&n%4===0)o.userData.side=n;o.receiveShadow=true;scene.add(o)
 }
}
export const [clay, weave, poles, rust, stain, mud] = [
  "clay_plaster",
  "bamboo_wall",
  "bamboo_wall_03",
  "rusty_metal_sheet",
  "worn_mossy_plasterwall",
  "brown_mud",
].map(surface);
for (const m of [clay, weave, stain, rust]) m.vertexColors = false;
const reeds = straw.clone();
reeds.vertexColors = true;
function grid(n, m, sample) {
  let g = new T.PlaneGeometry(1, 1, n, m),
    p = g.attributes.position,
    colors = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      let k = j * (n + 1) + i,
        [x, y, z, u, v, ao] = sample(i / n, j / m, i, j);
      p.setXYZ(k, x, y, z);
      g.attributes.uv.setXY(k, u, v);
      colors.push(ao, ao * 0.97, ao * 0.89);
    }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

plants(time);prepareForest(scene,time);let kit;import {makeKit} from './village.js'
import {settle,streamStructures} from './structures.js'
import {malpatra,streamMalpatra} from './malpatra.js'
import {gram,streamGram} from './gram.js'
export const smoke=[]
import {gardens,gardenVisibility} from './landscape.js'
const fixed=[]
export function build(){
 for(let x=-450;x<=450;x+=100)for(let z=-450;z<=450;z+=100)terrain(x,z,100,80)
 outskirts()
 addNetwork(scene,{grid,put,box,rod,plain,wall,soil,flush})
}
// Where the kans grass stands: in long drifts at the edge of the river.
function kashBank(){
 const out=[],free=(x,z)=>clearance(x,z)(x,z)&&!worn(x,z)
 for(let z=4-LIMIT;z<LIMIT-4;z+=1.15)for(const e of [-1,1]){
  if(sin(z*.031+e*1.9)+.7*sin(z*.083+e)<.35)continue
  for(let k=0;k<2;k++){const a=sin(z*127.1+k*311.7+e*74.7)*43758.5453,l=a-Math.floor(a),x=river(z)+e*(width(z)+.4+l*4.6),Z=z+(l*7%1-.5)*1.6,d=bank(x,Z);if(d>.25&&d<6&&free(x,Z)&&!fields.some(([a,b,c,g])=>x>a-1&&x<c+1&&Z>b-1&&Z<g+1))out.push([x,height(x,Z),Z])}
 }
 // Rafts of water hyacinth by the bank and in the corners of the ponds.
 const raft=(x,z)=>{const d=bank(x,z),a=sin(x*127.1+z*311.7)*43758.5453,l=a-Math.floor(a);if(d<-.7&&d>-3.1-2.2*sin(x*.21+z*.17)&&!(abs(z-88)<12&&x>200&&x<290)&&!worn(x,z))out.push([x+l*.5,.03,z+(l*13%1)*.5,1])}
 for(let z=4-LIMIT;z<LIMIT-4;z+=.62)for(const e of [-1,1]){if(sin(z*.047+e*2.6)+.6*sin(z*.13+e*.7)<.62)continue;for(let k=.5;k<5;k+=.62)raft(river(z)+e*(width(z)-k),z)}
 for(const [cx,cz,w,h] of ponds)for(let a=(cx*.37)%6.28,n=0;n<1.5;n+=.62/max(w,h),a+=.62/max(w,h))for(let k=.6;k<4.6;k+=.62)raft(cx+(w-k)*Math.cos(a),cz+(h-k)*sin(a))
 return out
}
export function expand(){
 kit=makeKit({scene,put,rod,box,parent,grid,plain,flush,time,straw,bamboo:weave,clay})
 layout.buildings.filter(b=>b.type==='home').forEach(b=>kit.path(b))
 flush();const ctx={scene,plant,time,put,rod,box,parent,flush,grid,wood,soil,dark,plain,poles,straw,bank,height};civic(ctx,kit);vendors(ctx,kit)
 for(let o of scene.children){
  if(o.name==="surface"||o.name==="atmosphere"||o.name.startsWith("stand/")||o.isGroup)continue
  if(!o.isMesh)continue
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
  let b=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere
  const span=o.geometry.boundingSphere.radius
  const trim=o.isInstancedMesh && span<.8 && o.geometry.attributes.position.count>100
  let size=span,fine=0
  if(o.isInstancedMesh){o.getMatrixAt(0,sized);size*=sized.getMaxScaleOnAxis();fine=(o.geometry.index||o.geometry.attributes.position).count/3}
  fixed.push({o,b,trim,size,fine,side:o.userData.side,full:o.geometry})
 }
 banks(scene,height,bank,river,time);gardens(ctx,kit);teaGarden(scene,height,time);teaHouse(scene,height,{soil,straw,poles,weave,time})
 settle(scene);malpatra(scene);districts(scene,{ponds,bank,height,trees,bark,time,plain,soil,clay,weave,dark,straw})
 gram(scene,{bank,height})
 // Where customers walk from the road to a shop, no grass stands (districts.js lays that path).
 const doors=new Map(),cell=(x,z)=>Math.floor(x/24)*4096+Math.floor(z/24)
 for(const s of plots)if(s.kind==='shop'){const [x,z]=s.access[1],l=Math.hypot(x-s.x,z-s.z)||1,p=[s.x,s.z,(x-s.x)/l,(z-s.z)/l,l];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=cell(s.x+i*24,s.z+j*24);(doors.get(k)||doors.set(k,[]).get(k)).push(p)}}
 const walked=(x,z)=>doors.get(cell(x,z))?.some(([a,b,u,w,l])=>{const t=(x-a)*u+(z-b)*w;return t>0&&t<l&&Math.abs((x-a)*w-(z-b)*u)<3.3})
 verges(scene,[...roads],line,(x,z)=>walked(x,z)||stall(x,z)||bank(x,z)<2.2||worn(x,z)>.1||fields.some(([a,b,c,d])=>x>a-.6&&x<c+.6&&z>b-.6&&z<d+.6)||!clearance(x,z)(x,z)?null:height(x,z),kashBank(),(x,z)=>bank(x,z)<13||yards.some(y=>Math.hypot(x-y.x,z-y.z)<14.5),ponds,(x,z)=>worn(x,z)>.1||stall(x,z)||walked(x,z)||!clearance(x,z)(x,z)?null:height(x,z))
 flush()
 // Thousands of these stand where they are for ever: nobody need ask each of
 // them in every frame whether it has moved.
 for(const o of scene.children)if(o.isInstancedMesh&&!o.children.length){o.updateMatrixWorld(true);o.matrixAutoUpdate=false;o.updateMatrixWorld=still}
}
const still=()=>{}
const sized=new T.Matrix4()
function rough(g,n,s=4){
 const m=n+1,idx=[],o=new T.BufferGeometry()
 for(const k of Object.keys(g.attributes))o.setAttribute(k,g.attributes[k])
 for(let j=0;j<n;j+=s)for(let i=0;i<n;i+=s){
  const k=j*m+i,d=s*m,l=!i,r=i+s===n,t=!j,b=j+s===n
  if(!l&&!r&&!t&&!b){idx.push(k,k+d,k+s,k+s,k+d,k+d+s);continue}
  // At its rim every row stays, or a gap would show against the next piece.
  const round=[];for(let q=0;q<s;q+=l?1:s)round.push(k+q*m);for(let q=0;q<s;q+=b?1:s)round.push(k+d+q);for(let q=0;q<s;q+=r?1:s)round.push(k+d+s-q*m);for(let q=0;q<s;q+=t?1:s)round.push(k+s-q)
  const from=round.indexOf(l?(t?k+d+s:k+s):r?(b?k:k+d):t?k+d:k);for(let q=1;q<round.length-1;q++)idx.push(round[from],round[(from+q)%round.length],round[(from+q+1)%round.length])
 }
 // With the hem as it is.
 const rest=g.index.array;for(let i=n*n*6;i<rest.length;i++)idx.push(rest[i])
 o.setIndex(idx);o.boundingSphere=g.boundingSphere;return o
}
// What depends on where he is, not on where he looks, is asked by turns: one
// matter in each frame. After a jump all of it at once.
const here=new T.Vector3(1e9,0,0);let turn=0,graded=-1
export function stream(cam,q,grade=q){
 const all=here.distanceToSquared(cam.position)>16||graded!==q;turn=(turn+1)%5
 if(all||!turn){here.copy(cam.position);graded=q}
 meadow(scene,cam,q,time,height,bank,grade);farGrass(scene,cam,q,height,bank);streamDistricts(cam,q);streamForest(cam,q);streamTea(cam,q);streamStructures(cam,q,scene);streamMalpatra(cam,q)
 if(all||turn===1){showBanks(cam.position,q);streamHouse(cam,q);manageMarket(cam,q)}
 if(all||turn===2){gardenVisibility(cam,q);streamGram(cam,q,night);streamVerges(cam,q)}
 if(!all&&turn!==3)return
 const pos=cam.position,range=Math.max(pos.y*3.6,[102,195,280,360,440][q])
 for(const tile of fixed){
  const {o,b,trim}=tile
  const distance=pos.distanceTo(b.center)-b.radius
  const continuous=o.name==="ground" || o.name==="road" || o.name==="horizon"
  o.visible=distance<(o.name==='road'?Math.max(HAZE[q],range):continuous?Math.max(300,range):o.userData.detail?32:trim?65+16*q:range)
  // From high above, only what would still be seen as more than a speck.
  if(o.visible)shadowOf(o,distance,q)
  if(pos.y>350&&!continuous&&o.isInstancedMesh&&(tile.size*420<distance||tile.fine>300))o.visible=false
  // Fine ground far away is drawn with a quarter of its rows. What he walks on
  // is another matter: that is the full one, whatever is drawn.
  if(tile.side&&o.visible){
   const was=o.geometry===tile.full?0:o.geometry===tile.half?1:2,least=[[60,150],[60,150],[90,220],[160,300],[220,380]][q]
   const level=distance>least[1]-(was>1?12:0)?2:distance>least[0]-(was>0?12:0)?1:0
   const want=level===2?tile.rough??=rough(tile.full,tile.side):level?tile.half??=rough(tile.full,tile.side,2):tile.full
   if(want!==o.geometry)o.geometry=want // the corners are the same, only the weave changes
  }
  // Keep collision arrays on CPU. Release GPU buffers outside a hysteresis band.
  if(o.name==='ground'){
   if(o.visible)tile.resident=true
   else if(tile.resident&&distance>range+140){for(const g of [tile.full,tile.half,tile.rough])g?.dispose();tile.resident=false}
  }
 }
}
export const flotilla = [];
function boat(offset, cover) {
  let group = new T.Group();
  let g = new T.PlaneGeometry(1, 1, 14, 40),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let u = p.getX(i) * 2,
      v = p.getY(i) * 2;
    p.setXYZ(
      i,
      u * (1 - v * v) * 0.99,
      -0.32 + 0.83 * u ** 4 + 0.68 * v ** 4,
      v * 4.6,
    );
  }
  g.computeVertexNormals();
  let hull = new T.Mesh(g, wood.clone());
  hull.material.color.set(0x6b4330);
  hull.castShadow = true;
  group.add(hull);
  for (let i = -19; i <= 19; i++) {
    let v = i / 20;
    box(
      wood,
      0xac784a,
      0,
      0.17 + 0.68 * v ** 4,
      v * 4.6,
      1.62 * (1 - v * v),
      0.057,
      0.21,
    );
    for (let side of [-1, 1])
      rod(
        new V(side * 0.99 * (1 - v * v), 0.51 + 0.68 * v ** 4, v * 4.6),
        new V(
          side * 0.99 * (1 - (v + 0.05) ** 2),
          0.51 + 0.68 * (v + 0.05) ** 4,
          (v + 0.05) * 4.6,
        ),
        0.075,
        0xab7953,
      );
  }
  if (cover) {
    let canopy = new T.CylinderGeometry(
      0.91,
      0.91,
      3.2,
      28,
      1,
      true,
      -PI / 2,
      PI,
    );
    put(canopy, straw, 0xfad195, 0, 0.51, 0.4, 1, 1, 1, -PI / 2);
    for (let j = 0; j < 6; j++)
      put(
        new T.TorusGeometry(0.92, 0.028, 6, 24, PI),
        wood,
        0x996745,
        0,
        0.51,
        -1.2 + j * 0.64,
        1,
        1,
        1,
      );
  }
  let start = scene.children.length;
  flush();
  group.add(...scene.children.slice(start));
  scene.add(group);
  flotilla.push({ group, offset });
}

export function life(){boat(-12,true);boat(-48,false);boat(153,true);ghat()}
export function move(t) {
  if(launches[0]?.group.userData.physics)return
  for (const {group,x,z,angle,speed} of launches){ const dist=2.1*sin(t*.24+z)*speed; group.position.set(x+dist*sin(angle),.05+.033*sin(t*1.9+z),z+dist*cos(angle)); group.rotation.set(.015*cos(t*2+x),angle+.013*sin(t),.023*sin(t*2+z)) }
  for (let { group, offset } of flotilla) {
    let z = offset + Math.sin(t * 0.023) * 8,
      x = river(z) - width(z) + 6 + 0.8 * sin(z * 0.13);
    group.position.set(x, 0.034 * sin(t + offset), z);
    group.rotation.set(
      0.012 * sin(t),
      Math.atan(
        river(z + 0.5) -
          river(z - 0.5) +
          0.39 * cos(0.13 * z) +
          0.28 * sin(0.07 * z),
      ),
      0.024 * cos(t * 1.3),
    );
  }
}

let night = false;
export function lamps(on) {
  night = on;
  dark.color.set(on ? 0xffaf54 : 0x1d1511);
}

// Jetty and riparian plants follow the same bank profile as the terrain.
export const launches=[]
function ghat(){
 const bamboo=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true})
 bamboo.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airFrond(.5,.04).replaceAll('uv.y','position.z'));clearView(s)}
 const frond=pinna()
 const leaf=grid(3,6,(u,v)=>[(u-.5)*Math.sin(v*PI)**.67,v*.48-.78*v*v,v,u,v,.72+v*.4])
 let state=514
 const r=()=>((state=state*16807%2147483647)/2147483647)
 parent.identity()
 const lip=(z,s)=>river(z)+s*width(z)
 for(let s of [-1,1]){
  for(let z=24;z<184;z+=9+r()*10){
   if(Math.abs(z-100)<6||s<0&&((z>78&&z<94)||(z>114&&z<137)))continue
   const x=lip(z,s)+s*(5.4+r()*3),h=10+6*r(),tilt=-s*(.28+r()*1.4)
   const pt=t=>new V(x+tilt*t*t,1.91+t*h,z+.33*t)
   for(let j=0;j<9;j++)rod(pt(j/9),pt((j+1)/9),.34-j*.017,j%2?0xa7895c:0x8f815f,bark)
   for(let j=0;j<17;j++)put(narikel,kolarong,j>15?0xa88a5c:[0x7f9160,0x6d8452,0x929c66][j%3],...pt(1),3.3,3.2,3.3,-.94+j*.09,j*2.4+z)
   if(z<70||z>151)continue
   for(let k=0;k<2;k++){
    let x2=x+s*(1+r()*4),z2=z+r()*2.4,h2=1.6+r()*1.46
    rod(new V(x2,1.93,z2),new V(x2,h2+2,z2),.22,0xb6a857,wood)
    for(const [g,tint,pitch,turn,long,wide] of kolagach(z))put(g,kolarong,tint,x2,2+h2,z2,wide*1.1,long*1.1,long*1.1,pitch,turn)
   }
  }
  for(let j=0;j<580;j++){
   let z=52+r()*110,x=lip(z,s)+s*(.63+4.9*r()),y=height(x,z)
   if(Math.abs(z-100)<4||s<0&&Math.abs(z-88)<2)continue
   {const k=.5+.6*r();put(j%7===0?kochugach:j%3?bichuti:fuljhar,agacha,[0xcfd8b0,0xb4c298,0xe0dcb8][j%3],x,y-.06,z,k*1.15,k,k*1.15,0,j*1.25)}
  }
 }
 // Coir ropes between the floating hull and the jetty.
 if(!new URLSearchParams(location.search).has("transport"))for(let side of [-1,1])rod(new V(240.32,1.01,88+side*1.14),new V(241.93,.64,88+side*3.76),.039,0xc8ab76,wood)
 flush()
 for(let [x,z,cover,angle,speed] of [[241.94,88,true,0,0],[245,115,true,.31,1.81],[259,128,false,-.5,-.83],[251,80,false,-.33,1.65],[255,66,true,.15,.65],[258,111,true,-.12,.3],[248,140,false,.4,.67]]){
  const group=flotilla[cover?0:1].group.clone(true)
  scene.add(group);launches.push({group,x,z,angle,speed})
 }
}

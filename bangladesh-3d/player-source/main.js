import './player/english.js';import {sound,refused} from './sound.js';import { lost,phone,chip,lighten,awake,tight,settled,packing} from "./lean.js";
import { wholes } from "./transport/whole.js";
import {second,asset} from './cast.js'
import './film.js'
import {economy,tiny,slimShadows,asSeen,onlyNear,bringBack,fewerShadows,mine,walkOnlyShown} from './efficiency.js'
import {HAZE,sun as sunAt} from './sight.js'
const params=new URLSearchParams(location.search)
const transport=params.has('transport')
const eco=params.has('eco')
const hd=transport&&params.has('hd')
import { portrait } from "./portrait.js";
import { registry } from "./village.js";
import { renderPlan } from "./plan.js";
import { limit, onRoad } from "./bounds.js";
import * as T from "three";
import {
  scene,
  startTextures,
  build,
  time,
  V,
  life,
  move,
  expand,
  stream,
  bank,
  height,
} from "./world.js";
import {takeTurns, sunlight, climate, climates, weather, dawn } from "./sky.js";
import {
  createElement,
  Sunset,
  Sunrise,
  Sun,
  CloudFog,
  CloudRain,
  Moon,
  SlidersHorizontal,
  Maximize,
  Minimize,
  CircleHelp,
  ChevronDown,
  MapPin,
  Navigation,
  Scan,
  Orbit,
  Footprints,
  Map,
  Clapperboard,
  Globe,
  Mountain,
  Activity,
  RotateCcw,
} from "lucide";
import { animate } from "./motion.js";
import { blow, wind, hold } from "./wind.js";
import { fly } from "./flag.js";
const $ = (s) => document.querySelector(s),
  survey = location.search.includes("survey"),
  capture = survey || location.search.includes("capture");
let renderer = new T.WebGLRenderer({
  antialias: !eco,
  preserveDrawingBuffer: capture,
});
chip(renderer);
startTextures(renderer);
const canvas = renderer.domElement;
document.body.append(canvas);
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(!$('#loading')){const node=document.createElement('div');node.id='loading';document.body.append(node)}
 window.startupError()
})
renderer.toneMapping = T.CustomToneMapping;
renderer.shadowMap.enabled = true;slimShadows(renderer);
// Asking the driver for its shader log makes it wait for every single one.
renderer.debug.checkShaderErrors = capture;
renderer.shadowMap.type = T.PCFSoftShadowMap;
// Where a figure is, for sorting: from some of its points. All of them, each bent
// by its bones, stopped the game for a moment whenever somebody came into view.
T.SkinnedMesh.prototype.computeBoundingSphere = function () {
  const n = this.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / 160)), v = new T.Vector3(), box = new T.Box3();
  for (let i = 0; i < n; i += step) box.expandByPoint(this.getVertexPosition(i, v));
  this.boundingSphere ??= new T.Sphere(); box.getBoundingSphere(this.boundingSphere); this.boundingSphere.radius *= 1.1;
};
// A phone reads the shadows four times for every point of the picture, not sixteen.
if (matchMedia("(pointer:coarse)").matches) {
  const key = "shadowmap_pars_fragment", code = T.ShaderChunk[key],
    from = code.indexOf("shadow = (", code.indexOf("defined( SHADOWMAP_TYPE_PCF_SOFT )")), to = code.indexOf("( 1.0 / 9.0 );", from);
  if (from > 0 && to > 0) T.ShaderChunk[key] = code.slice(0, from) + `vec2 g = smoothstep( 0.0, 1.0, f );
      shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ), g.x ),
        mix( texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), g.x ), g.y );` + code.slice(to + 14);
}
let cam = new T.PerspectiveCamera(53, innerWidth / innerHeight, 0.08, 14000);
cam.rotation.order = "YXZ";
const cameras = {
  Free: [[196, 19, 130], [249, 2, 97], Navigation],
  Drone: [[74, 130, 270], [6, 0, 28], Scan],
  Orbit: [[183, 20, 112], [249, 0, 100], Orbit],
  Walk: [[203, 4, 100], [260, 4, 100], Footprints],
  Map: [[0, 590, 0.001], [0, 0, 0], Map],
  Cinema: [[227, 12, 127], [253, 0, 100], Clapperboard],
  World: [[0, 2920, 0.001], [0, 0, 0], Globe],
};
import layout from "./layout.json";
import extension from "./parcels.json";
import { outer } from "./land.js";
const places = Object.fromEntries(
  layout.zones.map(([n, x, z]) => [
    n,
    [
      [x, 46, z + 43],
      [x, 1, z],
    ],
  ]),
);
const homes = layout.buildings.filter((b) => b.type === "home");
let previous;
const inspect = portrait(scene, cam, homes[0], time, leavePreview, resize);
function openPreview(name = "Face") {
  close();
  previous = { p: cam.position.clone(), r: cam.quaternion.clone() };
  transition = null;
  speed = 0;
  return inspect.start(q, name);
}
function leavePreview() {
  if (!inspect.active) return;
  inspect.stop();
  cam.position.copy(previous.p);
  cam.quaternion.copy(previous.r);
}
function localView(b, a, t) {
  return [a, t].map((p) =>
    new V(...p)
      .applyAxisAngle(new V(0, 1, 0), (b.rotation * Math.PI) / 180)
      .add(new V(b.x, 2, b.z))
      .toArray(),
  );
}
Object.assign(places, {
  "Home interior": localView(
    homes[0],
    [0.08, 1.48, 0.98],
    [-0.72, 1.12, -2.48],
  ),
  "Family home": localView(homes[0], [3.7, 2, 9.7], [0, 1.45, 2.5]),
});
for (let i = 0; i < 6; i++)
  places["Neighbourhood " + (i + 1)] = localView(
    homes[6 * i],
    [8, 10, 18],
    [0, 2, 1],
  );
Object.assign(places, {
  Mosque: localView(layout.buildings[0], [9, 6.6, 40], [0, 10, 3]),
  "Prayer hall": localView(layout.buildings[0], [0.15, 2.19, 4.92], [0, 2, -6]),
  "Secondary school": [
    [99, 7, -252],
    [105, 6, -291],
  ],
  "Primary school": [
    [369, 6, 70],
    [366, 5, 34],
  ],
  Classroom: [
    [107, 4.13, -289.53],
    [108, 3.8, -295],
  ],
  Clinic: [
    [-353, 4.43, -44],
    [-352, 4.5, -28],
  ],
  "Union office": [
    [-55, 4.4, -332],
    [-55, 4.22, -347],
  ],
  "Grocery shop": [
    [-23.19, 3.66, 90.32],
    [-24.65, 3.34, 86.9],
  ],
  "Market lane": [
    [-29, 3.89, 97.35],
    [-17, 3.83, 94.4],
  ],
  Shopfront: [
    [-22, 3.71, 96.5],
    [-24, 3.6, 89],
  ],
  Bridge: [
    [220, 5, 99],
    [278, 4, 101],
  ],
  Pond: [
    [143, 8, 300],
    [137, 2, 243],
  ],
});
Object.assign(places, {
  "Rice fields": [
    [105, 3.51, 393],
    [83, 3.69, 404],
  ],
  "Fruit orchards": [
    [-329, 4, -322],
    [-323, 4, -353],
  ],
  "River bend": [
    [213, 6.5, 144],
    [269, 3, 101],
  ],
  Courtyard: localView(homes[0], [-2.2, 1.78, 8.3], [3, 1.52, 3]),
  "Village aerial": [
    [45, 122, 222],
    [11, 2, 75],
  ],
  "Walk home": localView(homes[0], [0, 2, 5], [0, 1.5, -2]),
});
function plotView(kind,index,eye,target){
  const lot=extension.sites.filter(p=>p.kind===kind)[index]
  return localView({...lot,rotation:lot.a*180/Math.PI},eye,target)
}
Object.assign(places,{
  "ধানের আল":[[101,3.28,392],[111,2.56,405]],
  "মাঠের বাঁক":[[46,3.64,401],[60,2.55,374]],
  "পুকুরপাড়":[[-49,3.8,-126],[-17,0,-129]],
  "ছায়াঘেরা পথ":plotView("home",3,[-2,2,12],[21,1.7,9]),
  "বাড়ির চাল":plotView("home",8,[3,5,14],[0,2,0]),
  "গাছঘেরা পাড়া":plotView("home",2,[-16,23,32],[0,1,-3]),
  "নদীর সেতু":[[224,8,130],[249,3,99]],
  "নতুন পাড়া":plotView("home",1,[3,3.2,13],[0,1.9,0]),
  "বাজার":plotView("shop",2,[-4,2,8],[1,1.7,2]),
  "নতুন বাড়ি":plotView("home",1,[0,1.6,.11],[1,1.2,-3.5]),
  "সরিষা ক্ষেত":plotView("farm",2,[6,5,18],[0,0,0]),
  "মাদ্রাসা":plotView("madrasa",0,[5,4,15],[0,2,0]),
  "সিএনজি স্ট্যান্ড":plotView("bus",0,[7,3,11],[0,2,0]),
  "রিকশা স্ট্যান্ড":plotView("stand",0,[4,3,9],[0,1,0]),
  "ঘাট":[[219,6,82],[231,1,88]]
})
for(const [name,x,z] of outer.zones)places[name]=[[x,46,z+43],[x,1,z]]
const quality = ["Low", "Medium", "High", "Ultra", "Cinematic Maximum"],
  icons = [Sunset, Sun, Sunrise, CloudFog, CloudRain, Moon, CloudRain, Sun];
let q = eco ? 0 : hd ? 2 : matchMedia('(pointer:coarse)').matches || innerWidth < 700 ? 1 : 2,
  mode,
  transition,
  focus = new V(),
  speed = 0,
  keys = {},
  touches = {},
  fps = 0,
  ratio = 1,
  flight = 0;
let shownWide = 0, shownHigh = 0;
function resize() {
  shownWide = innerWidth; shownHigh = innerHeight;
  renderer.setPixelRatio(
    transport ? Math.min(devicePixelRatio,eco?1:hd?2.5:1.6,Math.sqrt((hd?2400000:[...(phone?[800000,1100000,1400000]:[900000,1650000,1650000]),1650000,1650000].map(n=>Math.min(n,[1650000,1250000,950000][tight]))[q])/(innerWidth*innerHeight)))*ratio : Math.min(devicePixelRatio, [0.75, 1, 1.25, 1.6, 2][q]) * ratio,
  );
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 72 : 53;
  cam.updateProjectionMatrix();
}
try{const v=localStorage.getItem('amar.nature.quality');if(!eco&&v&&/^[0-4]$/.test(v))q=+v}catch{}
window.terrainQuality={quality,get current(){return q},get load(){return load},set(i){
 if(!quality[i])return
 q=i;ratio=1;resize();try{localStorage.setItem('amar.nature.quality',i)}catch{}
}}
window.onresize = resize;
resize();
const icon = (i, size = 19) =>
  createElement(i, { width: size, height: size, "stroke-width": 1.75 })
    .outerHTML;
function button(el, title, html, action, active = false) {
  let b = document.createElement("button");
  b.title = title;
  b.setAttribute("aria-label", title);
  b.innerHTML = html;
  b.onclick = action;
  b.classList.toggle("active", active);
  $(el).append(b);
  return b;
}
const panel = $("aside");
if (location.search.includes("village") && !new URLSearchParams(location.search).has("play") && !capture) {
  button("header", "Play Amar Gram", "▶ Play", () => location.assign(eco ? "?play&eco" : "?play")).id = "playVillage";
}
function close() {
  panel.hidden = true;
  document
    .querySelectorAll("#tools button")
    .forEach((b) => (b.ariaExpanded = "false"));
}
function menu(title, content) {
  return (e) => {
    let open = e.currentTarget.ariaExpanded === "true";
    close();
    if (open) return;
    e.currentTarget.ariaExpanded = "true";
    panel.hidden = false;
    panel.innerHTML = "<strong>" + title + "</strong>";
    content();
  };
}
function weatherLabel() {
  return (
    icon(icons[Object.keys(climates).indexOf(weather)], 21) +
    "<span>" +
    weather +
    "</span>" +
    icon(ChevronDown, 14)
  );
}
const weatherButton = button(
  "#tools",
  "Time and weather",
  weatherLabel(),
  menu("Time & weather", () => {
    Object.keys(climates).forEach((n, i) =>
      button(
        "aside",
        n,
        icon(icons[i]) + n,
        () => {
          climate(n);
          weatherButton.innerHTML = weatherLabel();
          close();
        },
        weather === n,
      ),
    );
  }),
);
button(
  "#tools",
  "Places",
  icon(MapPin),
  menu("Places", () => {
    button(
      "aside",
      "Character Preview",
      "Character Preview",
      () => openPreview(),
      true,
    );
    button("aside","Character 2","Character 2 · Preview",()=>location.assign("?character&actor=2"));
    button("aside","Play Character 2","Play · Character 2",()=>location.assign("?play&actor=2"));
    button("aside","Play Amar Gram" ,"▶ Play Amar Gram",()=>location.assign("?play"));
    for (let place of Object.keys(places))
      button("aside", place, place, () => select(place));
  }),
);
button(
  "#tools",
  "Graphics settings",
  icon(SlidersHorizontal),
  menu("Graphics quality", () => {
    quality.forEach((n, i) =>
      button(
        "aside",
        n,
        n,
        () => {
          q = i;
          ratio = 1;
          resize();
          close();
        },
        q === i,
      ),
    );
    panel.insertAdjacentHTML(
      "beforeend",
      "<p>WebGL2 · Adaptive resolution</p>",
    );
  }),
);
button(
  "#tools",
  "Controls",
  icon(CircleHelp),
  menu("Explore the delta", () => {
    panel.insertAdjacentHTML(
      "beforeend",
      "<p>Drag to look around<br>Right drag to pan<br>Scroll to travel<br>W A S D to move<br>Q / E to descend or climb<br>Shift to accelerate<br>R to return home</p><p>On touchscreens, drag to look, pinch to travel and slide two fingers to pan.</p>",
    );
    button("aside", "Return home", icon(RotateCcw) + "Return home", () =>
      select("Free"),
    );
  }),
);
button("#tools", "Fullscreen", icon(Maximize), async (e) => {
  if (!document.fullscreenEnabled) {
    document.body.classList.toggle("minimal");
    return;
  }
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
});
document.onfullscreenchange = () =>
  ($("#tools button:last-child").innerHTML = icon(
    document.fullscreenElement ? Minimize : Maximize,
  ));
for (let [name, [, , i]] of Object.entries(cameras))
  button("nav", name, icon(i, 22) + name, () => select(name));
$("#readout").innerHTML =
  "<div>" +
  icon(Mountain, 16) +
  "<span></span></div><div>" +
  icon(Activity, 16) +
  "<span></span></div>";
function select(name, instant = false) {
  leavePreview();
  close();
  mode = name;
  flight = 0;
  speed = 0;
  let [p, target] = places[name] || cameras[name],
    dest = new V(...p);
  if (name === "World") dest.y = cam.aspect < 1 ? 2320 / cam.aspect : 2920;
  if (places[name]) {
    mode = "Free";
  }
  focus.set(...target);
  let end = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().lookAt(dest, focus, new V(0, 1, 0)),
  );
  transition = {
    from: cam.position.clone(),
    to: dest,
    start: cam.quaternion.clone(),
    end,
    t: 0,
  };
  if (instant) {
    cam.position.copy(dest);
    cam.quaternion.copy(end);
    transition = null;
  }
  for (let b of $("nav").children)
    b.classList.toggle("active", b.title === mode);
}
const visit=new URLSearchParams(location.search)
select(survey ? "World" : Object.hasOwn(places,visit.get("place")) ? visit.get("place") : visit.has("village") ? "Village aerial" : "Home interior", true)
if(Object.hasOwn(climates,visit.get("sky")))climate(visit.get("sky"))
function interrupt() {
  transition = null;
  if (mode === "Cinema") {
    mode = "Free";
    for (let b of $("nav").children)
      b.classList.toggle("active", b.title === mode);
  }
}
function pan(x, y) {
  let k = Math.max(5, cam.position.y) / innerHeight;
  cam.translateX(-x * k);
  cam.translateY(y * k);
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  close();
  if (!inspect.active) interrupt();
  canvas.setPointerCapture(e.pointerId);
  touches[e.pointerId] = [e.clientX, e.clientY];
};
canvas.onpointerup = canvas.onpointercancel = (e) =>
  delete touches[e.pointerId];
canvas.onpointermove = (e) => {
  let p = touches[e.pointerId];
  if (!p) return;
  let x = e.clientX - p[0],
    y = e.clientY - p[1],
    other = Object.values(touches).find((v) => v !== p);
  if (other) {
    let delta =
      Math.hypot(e.clientX - other[0], e.clientY - other[1]) -
      Math.hypot(p[0] - other[0], p[1] - other[1]);
    if (inspect.active) {
      inspect.zoom(-delta * 0.007);
      p[0] = e.clientX;
      p[1] = e.clientY;
      return;
    }
    speed += delta * 0.012;
    pan(x * 0.5, y * 0.5);
  } else if (inspect.active) inspect.rotate(x, y);
  else if (e.buttons === 2 || mode === "Map" || mode === "World") pan(x, y);
  else if (mode === "Orbit") {
    let s = new T.Spherical().setFromVector3(cam.position.clone().sub(focus));
    s.theta -= x * 0.005;
    s.phi = Math.max(0.02, Math.min(1.67, s.phi - y * 0.005));
    cam.position.setFromSpherical(s).add(focus);
    cam.lookAt(focus);
  } else {
    cam.rotation.y -= x * 0.004;
    cam.rotation.x = T.MathUtils.clamp(cam.rotation.x - y * 0.004, -1.57, 1.57);
  }
  p[0] = e.clientX;
  p[1] = e.clientY;
};
canvas.onwheel = (e) => {
  if (inspect.active) return inspect.zoom(Math.sign(e.deltaY) * 0.108);
  interrupt();
  speed -= Math.sign(e.deltaY) * 0.16;
};
onkeydown = (e) => {
  keys[e.code] = true;
  if (e.code === "KeyR") select("Free");
  if (e.code === "Escape") {
    close();
    leavePreview();
  }
  if (e.code === "KeyH") document.body.classList.toggle("minimal");
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  keys = {};
  touches = {};
};
function navigate(dt) {
  let p = cam.position,
    k = (c) => (keys["Key" + c] ? 1 : 0);
  let x = k("D") - k("A"),
    z = k("S") - k("W"),
    y = k("E") - k("Q");
  if (x || z || y) interrupt();
  if (transition) {
    let a = transition;
    a.t = Math.min(1, a.t + dt * 0.81);
    let u = a.t * a.t * (3 - 2 * a.t);
    p.lerpVectors(a.from, a.to, u);
    cam.quaternion.slerpQuaternions(a.start, a.end, u);
    if (a.t === 1) transition = null;
  } else if (mode === "Cinema") {
    flight += dt * 0.12;
    p.set(
      224 + 12 * Math.sin(flight),
      4 + 2 * Math.sin(flight * 0.7),
      134 + 10 * Math.sin(flight * 0.65),
    );
    cam.lookAt(255, 3, 100);
  } else {
    let rate = dt * Math.max(4, p.y * 0.74) * (keys.ShiftLeft ? 4 : 1);
    cam.translateX(rate * x);
    p.y += rate * y;
    if (mode === "Drone" || mode === "Walk")
      p.addScaledVector(
        new V(Math.sin(cam.rotation.y), 0, Math.cos(cam.rotation.y)),
        z * rate,
      );
    else if (mode === "Map" || mode === "World") cam.translateY(-z * rate);
    else cam.translateZ(z * rate);
    let zoom = speed * (1 - Math.exp(-dt * 10));
    cam.translateZ(-zoom * Math.max(4, p.y));
    speed -= zoom;
  }
  let floor = Math.max(onRoad(p.x, p.z) ? 2.11 : 0, height(p.x, p.z));
  if (mode === "Walk" && !transition) p.y = floor + 1.67;
  p.y = T.MathUtils.clamp(p.y, floor + 0.48, 24000);
  p.x = T.MathUtils.clamp(p.x, -limit, limit);
  p.z = T.MathUtils.clamp(p.z, -limit, limit);
  cam.near = Math.max(0.055, p.y * 0.001);
  cam.far = Math.max(14000, p.y * 2);
  cam.updateProjectionMatrix();
}
let game,opening;const playing=new URLSearchParams(location.search).has("play");
// The shaders that throw the shadows are not among those: one of each kind throws
// its shadow once, still under the cover.
function shadeOnce(renderer,scene,cam){
  const kinds=new globalThis.Map(),off=[]
  scene.traverse(o=>{
    if(!o.isMesh||!o.castShadow)return
    const m=[].concat(o.material)[0],d=o.customDepthMaterial,k=[d?d.customProgramCacheKey()+d.onBeforeCompile+d.alphaTest+!!d.map+!!d.alphaMap:'',m.side,m.shadowSide,!!m.alphaTest,!!m.map&&!!m.alphaTest,!!m.alphaMap,!!m.displacementMap,o.isSkinnedMesh?1:0,o.isInstancedMesh?1:0,o.isBatchedMesh?1:0,!!o.geometry.morphAttributes.position].join()
    if(kinds.has(k)){o.castShadow=false;off.push(o);return}
    const up=[];for(let q=o;q;q=q.parent)up.push(q)
    kinds.set(k,{o,up:up.map(q=>[q,q.visible]),mask:o.layers.mask,cull:o.frustumCulled,n:o.isInstancedMesh?o.count:0})
  })
  const from=scene.children.map(o=>[o,o.visible]),target=new T.WebGLRenderTarget(4,4)
  try{
    // Nothing else is drawn, and the picture is four points wide.
    for(const [o] of from)if(!o.isLight)o.visible=false
    for(const e of kinds.values()){for(const [q] of e.up)q.visible=true;e.o.layers.enable(0);e.o.frustumCulled=false;if(e.o.isInstancedMesh)e.o.count=Math.min(1,e.o.instanceMatrix.count)}
    renderer.shadowMap.needsUpdate=true;const box=cam.clone();box.position.set(0,-500,0);box.lookAt(0,-900,0);box.far=1;box.updateProjectionMatrix();renderer.setRenderTarget(target);renderer.render(scene,box)
  }catch(e){console.warn(e)}finally{
    renderer.setRenderTarget(null);target.dispose();renderer.shadowMap.needsUpdate=true
    for(const e of kinds.values()){for(const [q,v] of e.up)q.visible=v;e.o.layers.mask=e.mask;e.o.frustumCulled=e.cull;if(e.o.isInstancedMesh)e.o.count=e.n}
    for(const [o,v] of from)o.visible=v
    for(const o of off)o.castShadow=true
  }
}
const phonePortrait=matchMedia("(pointer:coarse) and (orientation:portrait) and (max-width: 900px)")
let last = 0,
  frames = 0,
  sample = 0,
  // How hard the machine finds it: 0 easy; with each step up fewer distant things and
  // shadows less often, until it goes well, whatever quality was chosen.
  load = tight,
  strain = 0,
  // How long it must go well before a step is taken back; longer each time that failed.
  calm = .34,
  // Fewer pixels are tried when it is slow; where that wins nothing, for it is the
  // reckoning that takes the time, the picture is given back its sharpness.
  trial = null,
  firm = 0,
  // A phone that spares its battery shows thirty pictures a second and not one more,
  // however easy they are. Evenly thirty is as good as it gets there: it is no
  // reason to draw less, and there may well be room for more.
  evenly = 0,
  raised = 0,
  roof = 1,
  roofTill = 0;
let pendingResize = false;
let lastDisplay=0,displayFrames=0
document.addEventListener('visibilitychange',()=>{lastDisplay=displayFrames=0})
function sampleDisplay(ms){
 if(!lastDisplay){lastDisplay=ms;return}
 displayFrames++
 const span=ms-lastDisplay
 if(span<1000)return
 const stats=document.querySelector('#game .stats')
 if(stats)stats.textContent=(1000*displayFrames/span).toFixed(1)+' FPS · '+canvas.width+'×'+canvas.height+(tight?' · Lite '+tight:'')+' · '+quality[q]+(load?' −'+load:'')+(lost.empty?' · pictures '+lost.empty+'/'+lost.plain:'')+(refused.length?' · '+refused[0]:'')
 displayFrames=0;lastDisplay=ms
}
// A fault in one step must not leave a frozen picture. Most pass with the step;
// after one inside the physics nothing moves again, so the game goes on from its
// last save (every four seconds), though never twice within half a minute.
let faults=0
function advance(dt){
  try{game.update(dt,!!opening?.holding);faults=0}catch(e){
    console.error(e)
    if(!(e instanceof WebAssembly.RuntimeError)&&++faults<60)return
    try{
      if(Date.now()-(+sessionStorage.getItem('rupnagar-restart')||0)<30000)return
      sessionStorage.setItem('rupnagar-restart',Date.now())
    }catch{return}
    location.reload()
  }
}
function draw(ms) {
  if(phonePortrait.matches&&playing&&!capture){last=ms;lastDisplay=displayFrames=0;requestAnimationFrame(draw);return}
  if (pendingResize || shownWide !== innerWidth || shownHigh !== innerHeight) { resize(); pendingResize = false; }
  let dt = T.MathUtils.clamp((ms - last) * 0.001, 0, 0.15);
  if (ms - last > 30 && ms - last < 37) evenly++;
  last = ms;
  time.value += dt;
  blow(dt, weather === 'Rain');
  fly(dt, cam);
  if(game){advance(dt);if(opening){opening.update(dt);if(!opening.active)opening=null}}else if (inspect.active) inspect.update(dt);
  else navigate(dt);
  if (inspect.active && inspect.inside) renderer.render(inspect.target, cam);
  else {
    move(time.value);
    animate(time.value, cam);
    const now = Math.max(0, q - load);
    sunlight(cam, now);
    stream(cam, now, q);
    if(playing){asSeen(cam,canvas.height,now>1&&!phone?1:now&&!load?.55:.3);tiny(scene,cam,innerHeight,time.value);wholes(cam,now>1&&!phone?30:q<1||load>1?6:load?8:11);game?.ph.transport?.afar?.tick(cam,game.s.p,now)}
    if(eco&&!hd)economy(scene)
    takeTurns(renderer, phone ? Math.min(now, 1) : now, q < 1 ? Math.max(1, load) : load);
    if (survey) renderPlan(renderer, scene);
    else {
      if (playing) onlyNear(cam, HAZE[now] * (load > q + 1 ? .7 : 1));
      if (playing && (renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate)) fewerShadows(cam, sunAt.value, now > 1 && !phone ? Infinity : load > 1 ? 26 : 38);
      renderer.render(scene, cam);
      bringBack();
    }
  }
  $("#loading")?.remove();
  $("#needle").style.transform = "rotate(" + cam.rotation.y + "rad)";
  $("#readout span").textContent = Math.round(cam.position.y) + " m";
  if(transport&&!capture)sampleDisplay(ms)
  frames++;
  if (!capture && ms - sample > 1300 && frames > 1) {
    if(playing)sound(renderer,scene);
    fps = (frames * 1000) / (ms - sample);
    const capped = fps > 28.6 && fps < 31.5 && evenly > frames * .8, slow = fps < 30 && !capped;
    frames = evenly = 0;
    sample = ms;
    if (!capture) {
      if (ms > roofTill) roof = 1;
      let r = T.MathUtils.clamp(
        ratio + (slow ? -0.1 : fps > 54 || capped ? 0.05 : 0),
        transport?(hd&&load<2?1:phone?(load>1?.7:.78):load>1?.55:load?.66:.75):.55,
        1,
      );
      if (r > ratio) { r = Math.max(ratio, Math.min(r, roof)); if (r > ratio) raised = ms; }
      // What was given last was too much: not again for a while.
      else if (slow && ms - raised < 4500) { roof = Math.max(.7, ratio - .05); roofTill = ms + 120000; raised = 0; }
      if (trial) {
        if (++trial.n < 2) r = ratio;
        else { if (fps < trial.fps * 1.1) { r = trial.ratio; firm = ms + 60000; } trial = null; }
      } else if (r < ratio) {
        if (ms < firm) r = ratio;
        else trial = { ratio, fps, n: 0 };
      }
      strain = T.MathUtils.clamp(strain + (fps < 18 ? 2 : slow && fps < 28 ? 1 : fps > 50 || capped ? -calm : 0), 0, 4);
      if (strain >= 2 && load < q + 2) { load++; strain = 1; if (load > 1) calm = Math.max(.04, calm * .7); }
      else if (load && strain <= 0) { load--; strain = 1; }
      if (r !== ratio) {
        ratio = r;
        pendingResize = true;
      }
    }
  }
  $("#readout div:last-child span").textContent = fps
    ? fps.toFixed(fps < 10 ? 1 : 0) + " FPS"
    : "— FPS";
  window.framesDone = (window.framesDone || 0) + 1;
  if (!capture) requestAnimationFrame(draw);
}
T.DefaultLoadingManager.onProgress = (url, n, total) => {
  if ($("#loading"))
    $("#loading").textContent =
      "Loading the delta · " + Math.round((n / total) * 100) + "%";
};
const early=playing?import('./warm.js'):null;early?.catch(()=>{});
T.DefaultLoadingManager.onLoad = async () => {
 T.DefaultLoadingManager.onLoad=undefined;performance.mark('1 fetched');
 // A breath, so that these requests are out before the building begins.
 if(playing)try{(await early).warm();await new Promise(r=>setTimeout(r,40))}catch{}
  build();
  life();
  expand();
  performance.mark('2 built');
  if(playing){
    try{game=await (await import('./player/index')).start({scene,cam,canvas,bank,renderer});mine(game.man.root);walkOnlyShown(scene);lighten(scene);if(!capture)awake()}
    catch(e){console.error(e);window.startupError();return}
    // All shaders now, side by side, while the cover is up: not one by one in the
    // middle of the game whenever something new comes into sight.
    let covered=true;performance.mark('3 peopled')
    try{move(time.value);animate(time.value,cam);sunlight(cam,q);stream(cam,q);await Promise.race([Promise.all([renderer.compileAsync(scene,cam).then(()=>{if(!covered)return;shadeOnce(renderer,scene,cam)}),settled()]),new Promise(r=>setTimeout(r,packing()?30000:9000))])}catch(e){console.warn(e)}
    covered=false;performance.mark('4 shaders')
    // The village first, then the game. Test pages go straight in.
    if(params.has('opening')||!capture&&!params.has('noopening')){
      try{opening=(await import('./player/opening')).opening({cam,game,dawn,stream:view=>stream(view,q)})}
      catch(e){console.warn('Opening skipped',e);document.body.classList.remove('opening');dawn.hold=false}
    }
  }else if (new URLSearchParams(location.search).has("character")) openPreview(second?"Front":"Face");
  if (capture)
    window.test = {packing,world:async()=>({...await import('./nature.js'),...await import('./world.js'),...await import('./land.js'),trees:(await import('./grove.js')).default}),
      load: async id=>(await import("./transport/models")).loadModel(id),
      game,inspect,
      get opening(){return opening},
      openPreview,
      leavePreview,
      scene,
      Raycaster: T.Raycaster,
      registry,
      homes,
      stream,
      wind,hold,
      draw,
      cam,
      renderer,
      select,
      climate: (n) => {
        climate(n);
        weatherButton.innerHTML = weatherLabel();
      },
    };
  sample = last = performance.now();
  if(!(capture&&location.search.includes("logic")))requestAnimationFrame(draw);
};

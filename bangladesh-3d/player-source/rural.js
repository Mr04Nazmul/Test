import {khosha} from './purono.js'
import {airUniforms,airCode} from './wind.js'
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const kit = {};
if (typeof document !== "undefined")
  new GLTFLoader().load(
    "./rural-kit.glb",
    ({ scene }) => {
      scene.traverse((o) => {
        if (o.isMesh) kit[o.name] = o.geometry;
      });
      kit.Baluster?.translate(0, -0.325, 0).scale(1 / 0.06, 1 / 0.65, 1 / 0.06);
      kit.Shutter?.scale(1 / 0.09, 1 / 1.4, 1 / 0.53);
      kit.Bansh?.translate(0, -1.29, 0).scale(10, 1 / 2.58, 10);
    },
    undefined,
    () => console.warn("Rural mesh fallback"),
  );

// Galvanized sheets nailed upright: ribs 76 mm apart, an overlap every 0.8 m,
// a row of nails, rust creeping up from the ground and down from the nails.
const corrugated = `
 float run=vMapUv.x*1.7, fine=1.-smoothstep(.12,.5,fwidth(run/.076));
 float rib=sin(run*82.67);
 float grey=dot(diffuseColor.rgb,vec3(.3,.59,.11));
 vec3 zinc=vColor*(.50+.55*patchiness);
 float seam=smoothstep(.985,1.,abs(fract(run/.8)*2.-1.));
 float rust=smoothstep(.50,.78,texture2D(map,coord*.33+.21).r*1.15+.42*(1.-smoothstep(1.9,3.,facade.y))+.18*seam);
 diffuseColor.rgb=mix(zinc,vec3(.25,.115,.055)*(.6+.9*grey),clamp(rust,0.,.85));
 diffuseColor.rgb*=(1.+.36*rib*fine)*(1.-.4*seam);`;
// Repeat the masonry finish at a constant physical scale, including on reveals.
// Paint that has blistered and come off in the rains, dark runs from the top, moss at the foot.
const aged=`
 {vec2 on=vec2(coord.x*.72,coord.y);vec3 k=texture2D(khosha,on/2.7).rgb;float run=texture2D(khosha,vec2(coord.x*.31,coord.y*.019)).g;
 diffuseColor.rgb*=(.74+.9*dot(k,vec3(.33)))*(1.-.30*smoothstep(.27,.12,run));}`,
 peeled=`
 {vec2 on=vec2(coord.x*.72,coord.y);vec3 k=texture2D(khosha,on/2.7).rgb,far=texture2D(khosha,on*.071+.37).rgb;
 float lum=dot(k,vec3(.33)),up=facade.y-2.,run=texture2D(khosha,vec2(coord.x*.31,coord.y*.019)).g;
 vec3 was=diffuseColor.rgb;
 float bald=smoothstep(.15,.34,abs(lum-.27)+.16*(1.-far.r)-.03*max(up,0.)),open=smoothstep(.17,.08,far.g+.035*max(up,0.))*smoothstep(.035,.10,k.r-k.b*1.12);
 vec3 c=was*(.72+.85*lum);c=mix(c,vec3(.40,.375,.33)*(.45+1.3*lum),bald*.8);c=mix(c,k*vec3(1.3,1.1,1.),open);
 c*=1.-.40*smoothstep(.28,.12,run);
 float foot=1.-smoothstep(.0,.30+.55*k.r+.5*far.r,up);c=mix(c,vec3(.105,.12,.05)*(.5+1.6*lum),foot*.62*step(-.3,up));
 diffuseColor.rgb=c;}`;
export function worn(material, size, ribs, paint) {
  const m = material.clone();
  m.userData.preserve = true;
  m.customProgramCacheKey = () => "masonry" + size + !!ribs + !!paint;
  m.onBeforeCompile = (s) => {
    if (!ribs) s.uniforms.khosha = { value: khosha() };
    s.vertexShader =
      "varying vec3 facade;\n" +
      s.vertexShader.replace(
        "#include <uv_vertex>",
        `
 #include <uv_vertex>
 facade=(instanceMatrix*vec4(position,1.)).xyz;
 vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 metres=abs(normal.z)>.5?span.xy:abs(normal.x)>.5?span.zy:span.xz;
 vec2 tiled=uv*metres/${size.toFixed(2)};
 vMapUv=tiled;
 vNormalMapUv=tiled;
 vRoughnessMapUv=tiled;
 vAoMapUv=tiled;
 vMetalnessMapUv=tiled;
 vDisplacementMapUv=tiled;`,
      );
    s.fragmentShader =
      "varying vec3 facade;\n" + (ribs ? "" : "uniform sampler2D khosha;\n") +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 vec2 coord=vec2(facade.x+facade.z,facade.y);
 float patchiness=texture2D(map,coord*.19).g;
 float stain=1.-smoothstep(2.05,2.45+.48*patchiness,facade.y);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.51,.32),stain)*(.81+.37*patchiness);` + (ribs ? corrugated : paint ? peeled : aged),
      );
  };
  return m;
}
// Whoever walks through the washing: where he is, and which way he came.
// When the sky draws over the women take the washing in, one piece after the other.
export const taken={value:0};
export const passer={value:new T.Vector4(0,-99,0,0)},passing={value:new T.Vector2(1,0)};
export function brush(x,y,z,dx,dz){
  passer.value.set(x,y,z,1);
  const l=Math.hypot(dx,dz);if(l<.004)return;
  const w=passing.value;w.x+=(dx/l-w.x)*.2;w.y+=(dz/l-w.y)*.2;
}
export function gamcha(time) {
  const g = new T.PlaneGeometry(0.9, 1, 30, 12),
    p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = 0.5 - p.getY(i);
    p.setXYZ(
      i,
      u * (0.94 + 0.06 * v),
      -v - 0.045 * Math.cos(u * 5),
      0.05 * Math.sin(u * 25 + v) * (0.34 + v) + 0.04 * v,
    );
    const stripe = Math.abs(u) > 0.37 || v > 0.83;
    colors.push(...(stripe ? [0.34, 0.31, 0.28] : [1, 1, 1]));
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const m = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    airUniforms(s);
    s.uniforms.taken=taken;s.uniforms.passer=passer;s.uniforms.passing=passing;
    s.vertexShader =
      airCode + "uniform float taken;uniform vec4 passer;uniform vec2 passing;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 // Pegged at the top; it swings out before the wind, and across the line only.
 {vec3 w=airIn(airPush(instanceMatrix[3].xz+position.x*.5,.62,.05,3.));float h=position.y*position.y;transformed.z+=w.z*h;transformed.x+=w.x*h*.18;transformed.y+=min(.45,.8*abs(w.z)*abs(w.z)+.12*abs(w.z))*h;}
 // It lies against him and is carried along, instead of hanging through him.
 {vec3 P=(instanceMatrix*vec4(position,1.)).xyz;vec2 n=normalize(instanceMatrix[2].xz),t=vec2(n.y,-n.x),d=P.xz-passer.xz;
  float side=dot(passing,n)<0.?-1.:1.,u=dot(d,t),low=P.y-passer.y,wide=low>1.42?.17:.31,body=wide*sqrt(max(0.,1.-u*u/(.2+wide*wide*1.6)));
  float push=body-side*dot(d,n),past=-side*dot(d,n);
  float k=smoothstep(0.,.17,-position.y*length(instanceMatrix[1].xyz))*step(low,1.95)*step(-.6,low)*(1.-smoothstep(.40,.62,past));
  if(push>0.&&body>0.)transformed.z+=side*push*k/length(instanceMatrix[2].xyz);}
 {float one=.84*fract(sin(dot(floor(instanceMatrix[3].xz*2.),vec2(12.99,78.23)))*43758.5),off=smoothstep(one,one+.15,taken);transformed*=1.-off;}`,
      );
  };
  return { g, m };
}

// Blend only the rendered shoulder. Preserve the walkable collision slab.
export function yard(src) {
  const m = src.clone();
  m.userData.preserve = true;
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 localEdge; varying vec2 groundXZ;\n" +
      s.vertexShader.replace(
        "#include <uv_vertex>",
        `
  #include <uv_vertex>
  groundXZ=(instanceMatrix*vec4(position,1.)).xz;
  localEdge=position.xz;
  vMapUv=groundXZ*.32;
  vNormalMapUv=vMapUv;
  vAoMapUv=vMapUv;
  vRoughnessMapUv=vMapUv;`,
      );
    s.fragmentShader =
      "varying vec2 localEdge; varying vec2 groundXZ;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
  #include <map_fragment>
  vec3 fine=texture2D(map,groundXZ*1.4).rgb;
  float mask=abs(localEdge.x)+.075*(fine.r-.26)+.024*sin(groundXZ.x*3.+groundXZ.y*2.)+.03*sin(groundXZ.x*.9-groundXZ.y*1.3)*sin(groundXZ.y*.8+groundXZ.x*.4);
  // The edge frays: bays metres wide, and crumbs where earth and grass meet.
  float bay=texture2D(map,groundXZ*.043+.3).r,crumb=texture2D(map,groundXZ*.61).g;mask+=.34*clamp(bay-.13,0.,.30)+.05*sin(groundXZ.x*1.3+groundXZ.y*.7);float endwise=abs(localEdge.y)+.20*clamp(bay-.13,0.,.30);
  if(mask+.26*(crumb-.22)>.462 || endwise+.12*(crumb-.22)>.49 || localEdge.y>.455+.07*fine.r+.02*sin(groundXZ.x*2.1-groundXZ.y*1.7))discard;
  float trail=abs(abs(localEdge.x+.017*sin(groundXZ.y+groundXZ.x))-.245);
  diffuseColor.rgb*=vec3(.90,.90,.86)*(.74+fine.g*.75+.16*smoothstep(.012,.064,trail));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.14,.07),.69*smoothstep(.36,.50,mask)*.6);`,
      );
  };
  return m;
}

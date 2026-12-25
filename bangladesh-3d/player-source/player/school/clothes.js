// What they wear at home: the boys a striped or plain jersey and old shorts, the
// girls a cotton frock with dots or flowers. It is cut from the school uniform by
// the graphics card: other cloth, and the trousers end above the knee.
import * as T from 'three'
const share=(i,k)=>{const x=Math.sin(i*91.7+k*47.3)*43758.5453;return x-Math.floor(x)}
const JERSEY=[['#c0282d',1],['#1f7d5c',1],['#5f9cc9',0],['#d99a2b',1],['#2d4c8f',1],['#e6dfcb',0],['#8a2f4f',0],['#3f8f86',1],['#b8562c',0],['#51606b',1]]
const SHORTS=['#232c4a','#4a3a2a','#2f4637','#3a3a40','#6b5a3c','#1f3a5a']
const FROCK=[['#c5262e','#eee6d6',2],['#e2bf45','#23654f',0],['#2f7f8a','#efe3c4',2],['#d5608a','#f1ece0',2],['#7a4aa0','#e8ddc0',2],['#e27a35','#3a4c7a',0],['#3f8d4a','#f0ead8',2],['#ddd6c4','#a8323c',0]]
const known=new Map()
export function outfit(a){
 let o=known.get(a.id);if(o)return o
 const r=share(a.i,1),q=share(a.i,2),c=v=>new T.Color(v).toArray()
 if(a.kind==='boy'){const [col,p]=JERSEY[Math.floor(r*JERSEY.length)];o={one:[...c(col),p],two:[...c(SHORTS[Math.floor(q*SHORTS.length)]),1],off:[0,0,0,0]}}
 else{const [col,leg,p]=FROCK[Math.floor(r*FROCK.length)];o={one:[...c(col),p],two:[...c(leg),2],off:[0,0,0,0]}}
 known.set(a.id,o);return o
}
// `one`: colour of the shirt and its pattern (0 plain, 1 stripes, 2 dots).
// `two`: colour of what is below, and 1 for a boy, 2 for a girl, 0 for the uniform.
export const CUT=`vec3 cut(vec3 p,float who){if(who>.5&&who<1.5&&p.y<.45){float t=smoothstep(.445,.425,p.y)*smoothstep(.055,.10,p.y);vec2 c=vec2(sign(p.x)*mix(.079,.088,smoothstep(.1,.4,p.y)),mix(-.034,-.004,smoothstep(.1,.42,p.y)));p.xz=mix(p.xz,c+(p.xz-c)*mix(.58,.66,smoothstep(.1,.42,p.y)),t);}return p;}
`
export const GARB=`float garb=0.;
#ifdef WEAR
if(wearB.w>.5&&wearP.y>.072){vec3 g=pow(max(diffuseColor.rgb,vec3(.0001)),vec3(.4545));float hi=max(g.r,max(g.g,g.b)),bare=smoothstep(.22,.34,(g.r-g.b)/hi)*smoothstep(.2,.3,g.r);
 if(bare<.5){float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),dark=1.-smoothstep(.34,.46,hi);garb=1.;
  bool boy=wearB.w<1.5;vec3 top=wearA.rgb;float side=abs(wearP.x);
  if(wearA.w>1.5){vec2 d=fract(vec2(wearP.x*19.+.5*floor(wearP.y*19.),wearP.y*19.))-.5;float w=fwidth(wearP.y*19.);top=mix(top,vec3(.86,.82,.72),(1.-smoothstep(.17-w,.17+w,length(d)))*(1.-smoothstep(.3,.8,w)));}
  else if(wearA.w>.5){float s=(side>.158?side:wearP.y)*13.,w=fwidth(s)+.02,f=abs(fract(s)-.5);top=mix(top,vec3(.84,.81,.73),mix(smoothstep(.25-w,.25+w,f),.5,smoothstep(.35,.9,w)));}
  vec3 lit=top*clamp(l/.42,.42,1.3),low=wearB.rgb*(.72+.28*clamp(l/.012,.3,1.6));
  if(boy){if(wearP.y<.436&&dark>.5){lit=vec3(.37,.166,.084)*(.86+.14*clamp(l/.012,.3,1.5));garb=0.;}else if(dark>.5)lit=low;}
  else if(dark>.5)lit=wearP.y>.47?mix(wearA.rgb*.8,wearB.rgb,.35)*(.72+.28*clamp(l/.012,.3,1.6)):low;
  diffuseColor.rgb=lit;}}
#endif
`

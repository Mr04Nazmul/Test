// A face that moves. The figures have no bones or shapes in the face: eyes, brows
// and lips are only painted on. So a flat picture of each face, seen from the
// front (characters/faces), is drawn over the skin again with everything in it
// moved: lids that come down, brows, corners of the mouth, a jaw, tears.
// Where nothing moves the skin of the model stays as it is.
import * as T from 'three'
import MARKS from './marks.json'
// Places are in metres of a grown person of 1.7, aside of and above the head joint.
// marks.json has for each face: an eye (middle, half width, slant), its lids
// (up, down), its brow (inner end, outer end), the same for the other eye, the
// mouth (middle, half width, slant), and rise of the lip line, upper lip, lower
// lip and nostrils from there.
export const marks=id=>MARKS[id]?.map(v=>new T.Vector4(...v))
const plates=new Map(),loader=new T.TextureLoader()
const EMPTY=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1);EMPTY.needsUpdate=true
// {value} of the picture; `on` turns to 1 once it is there. It is fetched when the
// first one holds it, and freed when nobody does any more.
export function plate(id){let p=plates.get(id);if(!p){p={map:{value:EMPTY},on:{value:0},users:0,id};plates.set(id,p)}return p}
export function hold(p){
 if(!p.users++){const own=p.asked={};loader.load('./characters/faces/'+p.id+'.webp',t=>{if(p.asked!==own){t.dispose();return}t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;p.map.value=t;p.on.value=1},undefined,()=>{})}
 return p
}
export function free(p){if(!p||--p.users>0)return;p.asked=null;p.on.value=0;if(p.map.value!==EMPTY){p.map.value.dispose();p.map.value=EMPTY}}
// Per vertex: aside, above, how much it is the front of the face, and a place to spare.
// `at(i,v)` gives the vertex and `to(i,v)` its normal, upright in metres, looking along +z.
export function chart(g,at,to){
 const n=g.attributes.position.count,out=new Float32Array(n*4),v=new T.Vector3(),S=T.MathUtils.smoothstep;let front=-9
 for(let i=0;i<n;i++){at(i,v);if(Math.abs(v.x)<.02&&v.y>.03&&v.y<.075)front=Math.max(front,v.z)}
 if(front>-8)for(let i=0;i<n;i++){
  at(i,v);const x=v.x,y=v.y,z=v.z;to(i,v)
  out[i*4]=x;out[i*4+1]=y;out[i*4+2]=S(z,front-.085,front-.055)*S(v.z,.08,.42)*(1-S(Math.abs(x),.066,.079))*S(y,-.05,-.02)*(1-S(y,.15,.165))
 }
 g.setAttribute('lip',new T.BufferAttribute(out,4));return front>-8
}
// One face: faceA = lids (below 0 wide open), lower lids, inner brows, outer brows.
// faceB = corners of the mouth, jaw, teeth, tears. faceC = gaze aside, gaze up.
export const JAW=`uniform vec4 fm[8];
float jawAt(vec2 m,float w,float o){float t=m.x/w;return o*.018*smoothstep(.0015,-.0015,m.y)*mix(pow(max(0.,1.-t*t),.72),1.-smoothstep(.026,.068,abs(m.x)),smoothstep(0.,-.022,m.y))*smoothstep(-.085,-.052,m.y);}
vec2 fromLips(vec2 p){vec2 m=p-fm[6].xy;m.y-=fm[6].w*m.x;float t=m.x/fm[6].z;m.y-=fm[7].x*max(0.,1.-t*t);return m;}
`
export const FACE=JAW+`uniform sampler2D facePlate;uniform float faceOn,faceTime;float faceWet=0.,faceIn=0.;vec3 faceInk=vec3(0.);
float bump(float x,float w){x/=w;return exp(-x*x);}
vec3 faceOver(vec3 skin,vec2 p,float mask,vec4 A,vec4 B,vec2 C){
 float stir=max(max(max(abs(A.x),abs(A.y)),max(abs(A.z),abs(A.w))),max(max(abs(B.x),abs(B.y)),max(max(B.z,B.w),length(C)*3.)));
 mask*=faceOn*smoothstep(.0,.03,stir);if(mask<.004)return skin;
 vec2 dx=dFdx(p),dy=dFdy(p),q=p;float shade=1.;vec3 tone=vec3(1.),paint=vec3(0.);float cover=0.,wet=0.;
 // ---- mouth: the corners first, then the jaw
 float up=max(B.x,0.),down=max(-B.x,0.),w=fm[6].z;vec2 c=fm[6].xy;
 float ax=abs(p.x-c.x),side=clamp((p.x-c.x)/(.7*w),-1.,1.);
 vec2 corner=vec2(side*(.0062*up+.0012*down),.0074*up-.0062*down);
 {float e=w+.005*up,g=ax<e?ax*ax/(e*e):bump(ax-e,.017);q-=corner*g*bump(p.y-c.y-corner.y*g,.017);}
 // Cheeks go up with a smile and with eyes pressed shut.
 q.y-=(.0042*up+.0026*A.y)*bump(ax-.040,.020)*bump(p.y-c.y-.030,.017);
 // Lips pressed forward for an O.
 float o=B.y,round_=clamp(o*1.4-up*2.-B.z,0.,1.);q.x+=side*round_*.20*w*bump(ax/w-.85,.7)*bump(p.y-c.y+.004,.016);
 vec2 m=fromLips(q);float t=m.x/(w*.96),arch=pow(max(0.,1.-t*t),.72),lift=B.z*(.0026+.0016*up)*sqrt(arch)+o*.0022*arch,low=(o*.018+B.z*.0030)*arch;
 if(m.y>lift)q.y-=lift*(1.-smoothstep(0.,.016,m.y-lift));
 else if(m.y<-low){vec2 r=m;for(int i=0;i<3;i++)r.y=m.y+jawAt(r-vec2(0.,.0016),w*.96,o)+B.z*.0030*arch*smoothstep(-.03,0.,r.y);r.y=min(r.y,-.0001);q.y+=r.y-m.y;}
 else if(lift+low>.0004){
  q.y+=(m.y>(lift-low)*.5?.0007:-.0007)-m.y;float gap=lift+low,d=lift-m.y,edge=smoothstep(0.,.0011,d)*smoothstep(0.,.0011,gap-d),k=abs(t);
  paint=mix(vec3(.075,.016,.013),vec3(.018,.004,.004),smoothstep(.0,.6,o));
  // The tongue, and the teeth: above always, below when they are bared.
  float tongue=smoothstep(.25,.6,o)*smoothstep(.0055,.0,abs(gap-d-.0015)-.002)*bump(t,.62);paint=mix(paint,vec3(.30,.075,.065),tongue*.85);
  float x=abs(m.x),long_=min(.0078,.0038+.0042*B.z)*(1.-.35*k*k)*(1.-.05*step(.5,fract(x/.0152))),gapx=abs(fract(x/(.0076-.03*x))-.5)*2.;
  vec3 tooth=vec3(.46,.385,.285)*(1.-.70*k*k)*(.80+.20*smoothstep(1.,.80,gapx))*(.42+.58*smoothstep(0.,.0042,d));
  float above=smoothstep(long_,long_-.0009,d)*smoothstep(.99,.80,k)*max(smoothstep(.02,.5,B.z),.55*smoothstep(.2,.5,o)*(1.-round_));paint=mix(paint,tooth,above);
  float under=smoothstep(.55,.95,B.z)*smoothstep(.0052,.0042,gap-d)*smoothstep(.85,.62,k)*(1.-above);paint=mix(paint,tooth*.72,under);
  cover=edge*smoothstep(.0004,.0016,gap);
 }
 // The fold from the nose to the corner of the mouth, and the dimple.
 {vec2 n=vec2(.0175,c.y+fm[7].w-.001),e=vec2(w+.0125+.004*up,c.y-.004+corner.y),f=vec2(ax,p.y),l=e-n;float u=clamp(dot(f-n,l)/dot(l,l),0.,1.),d=length(f-n-l*u-vec2(.0035*sin(u*3.14),0.)),s=max(up,max(.8*B.z,.6*down));
  shade*=1.-.36*s*bump(d,.0026)*smoothstep(0.,.18,u)*smoothstep(1.,.75,u);shade*=1.+.10*s*bump(length(f-n-l*u-vec2(.0085,.002)),.007);shade*=1.-.25*up*bump(length(f-vec2(w+.0065,c.y+corner.y)),.003);
  shade*=1.-.20*down*bump(length(f-vec2(w+.004,c.y-.0125)),.005);}
 // ---- eyes and brows
 for(int i=0;i<2;i++){
  vec4 e=fm[i*3],h=fm[i*3+1],b=fm[i*3+2];float s=i==0?-1.:1.;if((p.x-(fm[0].x+fm[3].x)*.5)*s<-.004)continue;
  // The brow: from its inner to its outer end.
  float along=(p.x-b.x)/(b.z-b.x),u=clamp(along,0.,1.),line=mix(b.y,b.w,u)+.003*sin(u*3.14);
  float rise=mix(A.z,A.w,smoothstep(.05,.8,along))*.0066,tug=min(A.z,0.)*.0030*(1.-smoothstep(.0,.7,along))*s;
  float y=q.y,ey=e.y+(q.x-e.x)*e.w,over=max((line-ey)-h.x,.004),far=smoothstep(1.55,1.05,along)*smoothstep(-.55,-.1,along);
  rise=max(rise,-.6*over);float reach=y>line+rise?1.-smoothstep(.006,.034,y-line-rise):clamp((y-ey-h.x)/(over+rise),0.,1.);
  q.y-=rise*reach*far;q.x-=tug*bump(y-line-rise,.012)*far;
  // Wrinkles over raised brows, and the two between knitted ones.
  float high=max(A.w,A.z*.8);if(high>0.){float v=(p.y-line-rise-.011)/.0068;shade*=1.-.22*high*far*smoothstep(-.4,.2,v)*smoothstep(3.3,2.2,v)*pow(.5+.5*cos((v+.25*sin(p.x*60.))*6.283),4.)*smoothstep(.06,.03,abs(p.x));}
  if(i==0==(p.x<(fm[0].x+fm[3].x)*.5)){float mid=p.x-(b.x+fm[(1-i)*3+2].x)*.5,k=max(-A.z,.45*max(0.,A.z-max(A.w,0.)));shade*=1.-.42*k*bump(abs(mid)-.0052,.0016)*bump(p.y-b.y-.002,.0085);shade*=1.-.12*k*bump(mid,.009)*bump(p.y-b.y,.011);}
  // The lids. What is between them is the eye; they carry their lashes along.
  vec2 z=q-e.xy;z.y-=e.w*z.x;float r=z.x/(e.z*1.04),bow=1.-r*r;
  if(bow>-.9){
   float B0=max(bow,0.),top=h.x*B0,bot=-h.y*B0,shut=clamp(A.x,-.9,1.),sq=clamp(A.y,0.,1.);
   float rest=mix(bot,top,.10),lower=mix(bot,rest,sq*.9),upper=shut>0.?mix(top,lower,shut):top+B0*.0034*-shut;lower-=B0*.0012*max(0.,-shut);
   float roof=max(over*.72,.0035)+top,floor_=bot-.0095,Y=z.y,fade=smoothstep(-.9,-.1,bow);
   if(Y>=upper){if(Y<roof)Y=mix(z.y,top+(Y-upper)*(roof-top)/max(roof-upper,.0005),fade);}
   else if(Y<=lower){if(Y>floor_)Y=mix(z.y,bot-(lower-Y)*(bot-floor_)/max(lower-floor_,.0005),fade);}
   else{
    if(shut<0.)Y=mix(bot,top,(Y-lower)/max(upper-lower,.0002));
    // The eyeball turns under the lids.
    float hold=smoothstep(0.,.5,bow);q.x-=C.x*.0046*hold;Y-=C.y*.0022*hold;
    wet=max(wet,B.w*.7);tone*=mix(vec3(1.),vec3(1.05,.80,.76),B.w*.75);
    shade*=1.-.45*max(shut,0.)*smoothstep(.0035,0.,upper-z.y);
   }
   q.y+=Y-z.y;
   // Shut, only the line of the lashes is left, and a fold above it.
   if(shut>.3&&bow>0.){float k=smoothstep(.3,1.,shut);shade*=1.-.72*k*bump(z.y-upper+.0002,.00095)*smoothstep(0.,.25,bow);shade*=1.-.16*k*bump(z.y-mix(upper,roof,.62),.0011)*smoothstep(0.,.4,bow);shade*=1.+.07*k*bump(z.y-mix(upper,roof,.30),.0022)*bow;}
   // Crow's feet and the bag under a laughing eye.
   if(sq>.15){float a=z.x*s-e.z;shade*=1.-.24*sq*smoothstep(.001,.004,a)*smoothstep(.015,.007,a)*pow(.5+.5*cos(z.y/(.0024+.16*max(a,0.))*3.6),5.)*bump(z.y,.008);shade*=1.-.20*sq*bump(z.y-lower+.0062,.0013)*smoothstep(-.4,.5,bow);}
  }
  // ---- tears: a brim that fills, then drops that run down the cheek
  if(B.w>.02){
   float v=p.y-e.y,T_=B.w;tone=mix(tone,tone*vec3(1.05,.86,.84),T_*bump(length((p-e.xy-vec2(0.,-.004))*vec2(.8,1.2)),.016)*.8);
   if(bow>0.){float brim=bump(z.y-mix(-h.y*bow,h.x*bow*.1,A.y)-.0004,.0008)*T_;wet=max(wet,brim);shade*=1.+.5*brim;}
   for(int j=0;j<2;j++){
    float f=float(j),start=(f<.5?-.30:.38)*e.z*s,gone=-v-h.y,X=z.x-start-s*(.0016*sin(gone*85.+f*2.)+gone*(f<.5?.03:.17)),run=smoothstep(.25+.25*f,.55+.25*f,T_);
    if(run>0.&&gone>-.001&&gone<.088){
     float speed=.021+.008*f+.004*s,phase=fract(faceTime*speed/.095+f*.47+s*.13),head=phase*.095,trail=smoothstep(-.001,.003,gone)*smoothstep(.088,.055,gone);
     float path=bump(X,.0010+.0005*sin(gone*140.+f))*trail*run*(.35+.65*smoothstep(-.045,0.,gone-head)*step(gone,head)),drop=smoothstep(1.,.45,length(vec2(X,(gone-head)*(gone<head?.42:1.))/.0031))*run*trail;
     wet=max(wet,max(path,drop));shade*=1.-.20*path*(1.-drop)+.55*bump(X+.0005,.0006)*path;shade*=1.+drop*(1.1*smoothstep(-.0016,.0012,(head-gone)+X*.6)-.28);
    }
   }
  }
 }
 // A red nose and cheeks for one who weeps or rages.
 float heat=max(B.w*.8,max(-A.z,0.)*.55);tone*=mix(vec3(1.),vec3(1.09,.90,.87),heat*max(bump(length(vec2(p.x,(p.y-c.y-fm[7].w-.006))),.014),bump(length(vec2(ax-.040,p.y-c.y-.030)),.017)));
 vec2 uv=vec2(q.x/.16+.5,q.y/.16);float moved=smoothstep(.00008,.0009,length(q-p));
 vec3 drawn=mix(skin,textureGrad(facePlate,uv,dx/.16,dy/.16).rgb,moved);
 drawn=mix(drawn*shade*tone,paint,cover);faceWet=wet*mask*(1.-cover);faceIn=cover*mask;faceInk=paint;return mix(skin,drawn,mask);
}
`
// Teeth and tongue are laid on last: the shade of somebody's skin is not theirs.
export const WETS='#include <roughnessmap_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,faceInk,faceIn);roughnessFactor=mix(mix(roughnessFactor,.07,faceWet),.75,faceIn);'
// The stretched skin before the teeth has no say in how they are lit.
export const FLAT='#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vViewPosition),faceIn));'
export const time={value:0}
export const faceUniforms=(s,id,p,m=marks(id))=>Object.assign(s.uniforms,{fm:{value:m},facePlate:p.map,faceOn:p.on,faceTime:time})

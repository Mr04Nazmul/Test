// Where the earth stays wet: mud (kada) in the lanes, in yards and at the edge
// of the fields, with water standing in its hollows. The same sum decides what
// is drawn there, where nothing grows, and what a foot sounds like.
const {sin}=Math
export const mire=(x,z)=>{const s=sin(x*.113+1.7*sin(z*.071))+sin(z*.137+1.3*sin(x*.053+2))+.45*sin((x+z)*.31+sin(z*.19));return Math.max(0,Math.min(1,(s-1.93)/.3))}
export const mireCode=`
float mireAt(vec2 p){float s=sin(p.x*.113+1.7*sin(p.y*.071))+sin(p.y*.137+1.3*sin(p.x*.053+2.))+.45*sin((p.x+p.y)*.31+sin(p.y*.19));return clamp((s-1.93)/.3,0.,1.);}
// How the mud lies: trodden and pushed up in lumps. x: height, y: water in it.
vec2 mudLie(vec2 p,sampler2D g){float a=texture2D(g,p*.31).r,b=texture2D(g,p*1.13+.3).g,c=texture2D(g,p*3.7).b;float h=.55*a+.32*b+.13*c;return vec2(h,1.-smoothstep(.355,.40,.85*a+.15*b));}
// The lumps as they lie in the world, tilted by \`k\`; seen from afar they even out.
float mudHigh(vec2 p,sampler2D g,float l){return .55*textureLod(g,p*.31,l).r+.32*textureLod(g,p*1.13+.3,l+1.87).g+.13*textureLod(g,p*3.7,l+3.58).b;}
vec3 mudTilt(vec2 p,sampler2D g,float k){k*=1.-smoothstep(7.,24.,length(cameraPosition.xz-p));if(k<=0.)return mat3(viewMatrix)[1];const float e=.035;float l=max(0.,log2(length(cameraPosition.xz-p)*float(textureSize(g,0).x)*.31/700.)),h=mudHigh(p,g,l);return normalize(mat3(viewMatrix)*vec3((h-mudHigh(p+vec2(e,0.),g,l))/e*k,1.,(h-mudHigh(p+vec2(0.,e),g,l))/e*k));}
`

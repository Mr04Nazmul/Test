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
vec3 mudTilt(vec2 p,sampler2D g,float k){const float e=.035;float h=mudLie(p,g).x;k*=1.-smoothstep(7.,24.,length(cameraPosition.xz-p));return normalize(mat3(viewMatrix)*vec3((h-mudLie(p+vec2(e,0.),g).x)/e*k,1.,(h-mudLie(p+vec2(0.,e),g).x)/e*k));}
`

// The painted boards at the back of every rickshaw: words on the hood, a
// picture on the tin below. Sixteen of them on one sheet, four by four.
import * as T from 'three'
export const BOARDS=16
let map,plain
const sheet=()=>{if(!map){map=new T.TextureLoader().load('./market/rickshaw-art.jpg');map.colorSpace=T.SRGBColorSpace;map.anisotropy=8}return map}
// Seen from behind, in the rickshaw's own measure; both just off its bodywork.
export function boards(n=0){
 const p=[],uv=[],index=[],normal=[]
 const quad=(w,y0,y1,z0,z1,v0,v1)=>{ // slightly bowed, like tin
  const o=p.length/3;for(let i=0;i<=6;i++){const u=i/6,x=w*(.5-u),b=-.018*Math.sin(Math.PI*u);for(const [y,z,v] of [[y0,z0,v0],[y1,z1,v1]]){p.push(x,y,z+b);normal.push((u-.5)*.25,0,-1);uv.push((u*.992+.004+n%4)/4,1-(Math.floor(n/4)+v)/4)}
   if(i<6)index.push(o+i*2,o+i*2+2,o+i*2+1,o+i*2+1,o+i*2+2,o+i*2+3)}}
 quad(.94,1.03,1.56,-1.585,-1.585,.562,.004);quad(.94,.44,.86,-1.565,-1.565,.996,.578)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);return g
}
export const paint=()=>plain??=new T.MeshStandardMaterial({map:sheet(),roughness:.42,metalness:.12,side:T.DoubleSide})
// For many at once: the red of the instance's colour says which board it carries.
export function paintMany(){
 const m=new T.MeshStandardMaterial({map:sheet(),roughness:.42,metalness:.12,side:T.DoubleSide})
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n{float n=floor(instanceColor.r*16.+.5);vMapUv+=vec2(mod(n,4.),-floor(n/4.))/4.;vColor=vec3(1.);}')}
 return m
}
let next=5
export const board=()=>{const o=new T.Mesh(boards(next=(next+7)%BOARDS),paint());o.name='Painted boards';o.castShadow=false;o.receiveShadow=true;return o}

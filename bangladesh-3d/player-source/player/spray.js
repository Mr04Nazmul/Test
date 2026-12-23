// Drops thrown up by arms, legs and oars. One small batch, drawn only while
// something is in the air.
import * as T from 'three'
import {ripple} from '../real.js'
import {time} from '../world.js'
const MOST=70
export function spray(scene){
 const g=new T.IcosahedronGeometry(.0062,1),m=new T.MeshStandardMaterial({color:0xcfe0dc,roughness:.12,transparent:true,opacity:.5})
 const o=new T.InstancedMesh(g,m,MOST),q=[],tmp=new T.Object3D()
 o.frustumCulled=false;o.count=0;o.visible=false;o.layers.set(1);o.renderOrder=2;scene.add(o)
 return {
  // p: where, n: how many, up and out: metres a second, dir: extra push
  burst(p,n,up=1.6,out=.8,dir){
   for(let i=0;i<n&&q.length<MOST;i++){
    const a=Math.random()*6.283,r=out*(.3+Math.random()*.9)
    q.push({x:p.x+.06*Math.cos(a),y:.02,z:p.z+.06*Math.sin(a),u:r*Math.cos(a)+(dir?.x||0),v:up*(.35+Math.random()*.8),w:r*Math.sin(a)+(dir?.z||0),s:.5+Math.random()*1.1})
   }
  },
  drip(p){if(q.length<MOST)q.push({x:p.x,y:p.y,z:p.z,u:0,v:-.1,w:0,s:.7})},
  update(dt){
   for(let i=q.length;i--;){
    const d=q[i];d.v-=9.8*dt;d.x+=d.u*dt;d.y+=d.v*dt;d.z+=d.w*dt
    if(d.y<0&&d.v<0){if(Math.random()<.10)ripple(d.x,d.z,time.value,.13);q.splice(i,1)}
   }
   o.count=q.length;o.visible=q.length>0
   if(!q.length)return
   q.forEach((d,i)=>{tmp.position.set(d.x,d.y,d.z);tmp.scale.set(d.s,d.s*(1+Math.min(1.6,Math.abs(d.v)*.5)),d.s);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix)})
   o.instanceMatrix.needsUpdate=true
  }
 }
}

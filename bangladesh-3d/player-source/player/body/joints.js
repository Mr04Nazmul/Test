// The body as prepared by bake-joints.mjs: evened-out holds of the bones and,
// for every point, the centre it turns about.
import {BufferAttribute,Matrix4,Vector3} from 'three'
import file from './joints.bin?url'

let pack
export const loadJoints=()=>pack??=fetch(file).then(r=>{if(!r.ok)throw Error('joints '+r.status);return r.arrayBuffer()}).then(b=>new DataView(b))
// Only for the model it was made from; any other keeps the holds it came with.
export function fitJoints(root,data){
  const places=data.getUint32(0,true),count=data.getUint32(4,true)
  root.traverse(mesh=>{
    const g=mesh.geometry
    if(!mesh.isSkinnedMesh||g.attributes.position.count!==count||g.attributes.centre)return
    const at=g.attributes.position,first=new Map()
    const place=new Int32Array(count),normal=g.attributes.normal
    const ids=new Uint8Array(count*4),holds=new Float32Array(count*4),centre=new Float32Array(count*3),more=new Float32Array(count*4)
    for(let i=0;i<count;i++){
      const key=`${Math.round(at.getX(i)*5e3)},${Math.round(at.getY(i)*5e3)},${Math.round(at.getZ(i)*5e3)}`
      let n=first.get(key)
      if(n===undefined)first.set(key,n=first.size)
      if(n>=places)throw Error('joints.bin was made for another model')
      place[i]=n
      const o=8+n*24
      let sum=0,all=0
      for(let k=0;k<4;k++){ids[4*i+k]=data.getUint8(o+k);sum+=holds[4*i+k]=data.getUint16(o+6+2*k,true)}
      for(let k=0;k<4;k++)holds[4*i+k]/=sum
      // Two more bones, and what part of the whole they hold. The first four are
      // whole by themselves, which is all the shadows go by.
      all=sum
      for(let k=0;k<2;k++){more[4*i+k]=data.getUint8(o+4+k);all+=more[4*i+2+k]=data.getUint16(o+14+2*k,true)}
      for(let k=2;k<4;k++)more[4*i+k]/=all
      for(let k=0;k<3;k++)centre[3*i+k]=data.getInt16(o+18+2*k,true)/15000
    }
    // The mended sleeves.
    const mend=new Map(),from=8+places*24,much=data.getUint32(from,true)
    for(let i=0,o=from+4;i<much;i++,o+=18)mend.set(data.getUint32(o,true),o+4)
    const xyz=new Float32Array(count*3),n=new Float32Array(count*3)
    for(let i=0;i<count;i++){
      const o=mend.get(place[i])
      for(let k=0;k<3;k++){xyz[3*i+k]=at.getComponent(i,k);n[3*i+k]=normal.getComponent(i,k)}
      if(o===undefined)continue
      const w=data.getUint16(o+12,true)/65535
      let l=0
      for(let k=0;k<3;k++){
        xyz[3*i+k]=data.getInt16(o+2*k,true)/15000
        n[3*i+k]+=(data.getInt16(o+6+2*k,true)/32767-n[3*i+k])*w;l+=n[3*i+k]**2
      }
      l=Math.sqrt(l)||1;for(let k=0;k<3;k++)n[3*i+k]/=l
    }
    g.setAttribute('position',new BufferAttribute(xyz,3))
    g.setAttribute('normal',new BufferAttribute(n,3))
    g.setAttribute('skinIndex',new BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new BufferAttribute(holds,4))
    g.setAttribute('centre',new BufferAttribute(centre,3))
    g.setAttribute('more',new BufferAttribute(more,4))
    // The joints of the fingers, where the hand folds. The turns stay as they are.
    let o=from+4+much*18
    const {bones,boneInverses}=mesh.skeleton,bound=boneInverses.map(m=>m.clone().invert())
    for(let n=data.getUint32(o,true),k=o+4;n--;k+=16)
      bound[data.getUint32(k,true)].setPosition(data.getFloat32(k+4,true),data.getFloat32(k+8,true),data.getFloat32(k+12,true))
    bones.forEach((b,i)=>{
      const up=bones.indexOf(b.parent)
      if(up<0||!/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(b.name))return
      b.position.copy(new Vector3().setFromMatrixPosition(new Matrix4().copy(bound[up]).invert().multiply(bound[i])))
      boneInverses[i].copy(bound[i]).invert()
    })
  })
}

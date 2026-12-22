// Bone physics. Shoulders, arms, back and head are masses on springs: they are
// thrown by the real acceleration of the joint they hang from, so the shock of
// every heel strike runs up the body and dies away.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
const {clamp}=M

// frequency in Hz, damping ratio, length to the centre of mass, largest swing
const PARTS={
  shoulder:{hz:4.2,zeta:.32,reach:.15,most:.085},
  back:{hz:3.4,zeta:.4,reach:.42,most:.05},
  arm:{hz:2.3,zeta:.45,reach:.62,most:.10},
  fore:{hz:3.2,zeta:.4,reach:.42,most:.13},
  head:{hz:3.8,zeta:.5,reach:.34,most:.035}
}
const pos=b=>b.getWorldPosition(new V())

export function createBones(model,bones){
  // Each spring keeps two angles: nodding forward (x) and tipping sideways (z).
  const make=(bone,from,kind,side=0)=>({bone,from,side,...PARTS[kind],kind,p:null,v:new V(),a:new V(),x:0,z:0,vx:0,vz:0})
  const list=[make(bones.Spine2,bones.Spine,'back')]
  for(const [s,g] of [['Left',1],['Right',-1]])list.push(make(bones[s+'Shoulder'],bones.Spine2,'shoulder',g),
    make(bones[s+'Arm'],bones[s+'Arm'],'arm',g),make(bones[s+'ForeArm'],bones[s+'ForeArm'],'fore',g))
  list.push(make(bones.Head,bones.Neck,'head'))
  const turn=new Q(),parent=new Q(),face=new Q(),right=new V(),ahead=new V(),d=new V()
  const reset=()=>list.forEach(s=>{s.p=null;s.x=s.z=s.vx=s.vz=0;s.a.set(0,0,0)})
  return {
    list,reset,
    update(dt,weight){
      if(!(dt>0))return
      model.updateMatrixWorld(true)
      model.getWorldQuaternion(face);right.set(1,0,0).applyQuaternion(face);ahead.set(0,0,1).applyQuaternion(face)
      for(const s of list){
        const p=pos(s.from)
        // A jump of the whole body from one place to another throws nothing.
        if(!s.p||p.distanceTo(s.p)>.5){s.p=p;s.v.set(0,0,0);s.a.set(0,0,0);s.first=true;continue}
        d.copy(p).sub(s.p).divideScalar(dt);s.p=p
        if(s.first){s.first=false;s.v.copy(d);continue}
        const k=1-Math.exp(-70*dt)
        s.a.lerp(d.clone().sub(s.v).divideScalar(dt).clampLength(0,45),k);s.v.copy(d)
        const w=2*Math.PI*s.hz,rub=2*s.zeta*w
        let fx=0,fz=0
        if(s.kind==='shoulder')fz=.5*s.a.y/s.reach*s.side // drops as the chest is pushed up
        else if(s.kind==='back')fx=(s.a.y*.35-s.a.dot(ahead)*.4)/s.reach
        else if(s.kind==='head'){fx=(s.a.y*.25-s.a.dot(ahead)*.3)/s.reach;fz=s.a.dot(right)*.4/s.reach}
        // A hanging arm is a pendulum: it stays behind when its joint speeds up.
        else{fx=s.a.dot(ahead)/s.reach;fz=-s.a.dot(right)/s.reach}
        s.vx+=dt*(fx-w*w*s.x-rub*s.vx);s.vz+=dt*(fz-w*w*s.z-rub*s.vz)
        s.x+=dt*s.vx;s.z+=dt*s.vz
        // Joints stiffen towards the end of their play.
        if(Math.abs(s.x)>s.most){s.x=clamp(s.x,-s.most,s.most);s.vx*=.4}
        if(Math.abs(s.z)>s.most){s.z=clamp(s.z,-s.most,s.most);s.vz*=.4}
      }
      if(weight<.01)return
      for(const s of list){
        if(!s.x&&!s.z)continue
        turn.setFromAxisAngle(right,s.x*weight).multiply(parent.setFromAxisAngle(ahead,-s.z*weight))
        s.bone.parent.getWorldQuaternion(parent)
        s.bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
        s.bone.updateWorldMatrix(false,true)
      }
    }
  }
}

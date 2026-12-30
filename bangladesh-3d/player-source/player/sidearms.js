// The rifle of him who stands guard at the station, carried the way a sentry
// does: across the body in both hands with the muzzle down and away, on a sling
// round the shoulders. It stays in front of him: when he greets somebody the left
// hand keeps it, and when he needs both it hangs there on the sling.
// It is for show; nobody is shot at. The pistols of the others stay in the holster.
import * as T from 'three'
import {loadModel} from '../transport/models.js'
import {createHand,grip,lay} from './body/grip.js'
import {pos,rot,reach} from './body/reach.js'
const V=T.Vector3,Q=T.Quaternion,ss=T.MathUtils.smoothstep
const SIZE=.435,SEGS=44
// On the model, in its own units: the muzzle looks along -x, the sights along +y.
const AT={grip:[.335,-.045,0],fore:[-.30,.155,0],front:[-.44,.13,0],rear:[.876,-.023,0]}
export function sentry(scene){
 let gun=null,asked=false,strap=null,held=[1,1],hands=null,whose=null,shown=0
 const m=new T.Matrix4()
 function ready(){
  if(asked)return;asked=true
  loadModel('rifle').then(g=>{g.scale.setScalar(SIZE);g.visible=false;scene.add(g);gun=g}).catch(e=>console.warn('No rifle',e))
  const geo=new T.BufferGeometry(),idx=[];geo.setAttribute('position',new T.BufferAttribute(new Float32Array((SEGS+1)*6),3).setUsage(T.DynamicDrawUsage));geo.setAttribute('normal',new T.BufferAttribute(new Float32Array((SEGS+1)*6),3).setUsage(T.DynamicDrawUsage))
  for(let i=0;i<SEGS;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}geo.setIndex(idx)
  strap=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x4a4630,roughness:.95,side:T.DoubleSide}));strap.frustumCulled=false;strap.castShadow=true;strap.visible=false;scene.add(strap)
 }
 const hide=()=>{if(gun)gun.visible=false;if(strap)strap.visible=false;shown=0}
 // Each frame, after he has been posed. `me`: from where it is seen.
 function paint(who,me,dt){
  const B=who?.rig?.bones;if(!who?.model||!B?.Spine2||!B.RightHandIndex1||!who.model.visible||who.fall||who.aboard||who.model.position.distanceToSquared(me)>45*45)return hide()
  ready();if(!gun)return
  if(whose!==who.rig){whose=who.rig;hands={Left:createHand(B,'Left'),Right:createHand(B,'Right')}}
  const fights=who.angry>0||who.strike||who.guard>.05||who.stun>5,busy=[fights||who.meet||who.acting?.id,fights]
  held=held.map((h,i)=>shown?T.MathUtils.clamp(h+(busy[i]?-dt/.3:dt/.7),0,1):busy[i]?0:1);shown=1
  who.model.updateWorldMatrix(true,true)
  // To his left, up along the trunk, and out in front of him.
  const l=pos(B.LeftArm),r=pos(B.RightArm),mid=l.clone().add(r).multiplyScalar(.5),L=l.sub(r).normalize()
  const U=mid.clone().sub(pos(B.Hips)).normalize(),F=L.clone().cross(U).normalize();U.crossVectors(F,L)
  const from=(o,a,b,c)=>o.clone().addScaledVector(L,a).addScaledVector(U,b).addScaledVector(F,c)
  const turned=(x,y)=>new Q().setFromRotationMatrix(m.makeBasis(x,y,x.clone().cross(y)))
  // Left alone it sinks a little and the muzzle with it.
  const w=ss(Math.max(...held),0,1),x=from(new V(),-.80+.22*(1-w),.58+.16*(1-w),-.12).normalize(),y=U.clone().multiplyScalar(.75).addScaledVector(L,.55).projectOnPlane(x).normalize()
  gun.quaternion.copy(turned(x,y));gun.position.copy(from(mid,-.03,-.33-.03*(1-w),.25-.015*(1-w)))
  gun.visible=true;gun.updateMatrixWorld(true)
  const on=k=>gun.localToWorld(new V(...AT[k]))
  const K=held.map(h=>ss(h,0,1))
  if(K[0]+K[1]>.001){
   const muzzle=new V(-1,0,0).applyQuaternion(gun.quaternion),top=new V(0,1,0).applyQuaternion(gun.quaternion),side=new V(0,0,1).applyQuaternion(gun.quaternion)
   const R=lay('Right',top.clone().addScaledVector(muzzle,.28),side,{toward:muzzle}),G=lay('Left',muzzle,top.clone().addScaledVector(side,-.25),{toward:side.clone().negate()})
   for(const [s,h,p,pole] of [['Right',R,on('grip'),from(new V(),-.75,-.75,-.55)],['Left',G,on('fore'),from(new V(),.85,-.8,-.25)]]){
    const k=K[s==='Right'?0:1];if(k<=.001)continue
    const g=grip(p,h.fingers,h.palm,k,1,{is:'rod',r:s==='Right'?.019:.024,axis:h.axis}),hand=hands[s],to=hand.turn(g),fore=B[s+'ForeArm']
    reach(B[s+'Arm'],fore,hand.hand,pos(hand.hand).lerp(hand.wrist(g,to),k),pole)
    fore.updateMatrixWorld(true);hand.hand.quaternion.slerp(rot(fore).invert().multiply(to),k);hand.hand.updateMatrixWorld(true);hand.take(g,k)
   }
  }
  // The sling, from the one end of it round him to the other.
  const across=[from(mid,.12,-.17,.20),from(mid,.115,-.02,.165),from(mid,.105,.10,.07),from(mid,.10,.115,-.03),from(mid,.085,.03,-.135),from(mid,.0,-.13,-.19),from(mid,-.13,-.28,-.165),from(mid,-.21,-.33,-.03)]
  const curve=new T.CatmullRomCurve3([on('front'),...across,on('rear')],false,'centripetal'),P=strap.geometry.attributes.position,N=strap.geometry.attributes.normal
  for(let i=0;i<=SEGS;i++){
   const p=curve.getPoint(i/SEGS),t=curve.getTangent(i/SEGS),n=p.clone().sub(from(mid,0,-.1,0)).projectOnPlane(t).normalize(),b=t.cross(n).multiplyScalar(.016)
   P.setXYZ(i*2,p.x+b.x,p.y+b.y,p.z+b.z);P.setXYZ(i*2+1,p.x-b.x,p.y-b.y,p.z-b.z);N.setXYZ(i*2,n.x,n.y,n.z);N.setXYZ(i*2+1,n.x,n.y,n.z)
  }
  P.needsUpdate=N.needsUpdate=true;strap.visible=true
 }
 return {paint}
}

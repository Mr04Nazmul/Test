// The rifle of him who stands guard at the station, carried the way a sentry
// does: across the body in both hands with the muzzle down and away, on a sling
// round the shoulders. When he needs his hands it hangs from his right shoulder.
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
 let gun=null,asked=false,strap=null,held=1,hands=null,whose=null,shown=0
 const m=new T.Matrix4(),q=new Q()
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
  const busy=who.angry>0||who.strike||who.guard>.05||who.stun>5||who.meet||who.acting?.id
  held=shown++?T.MathUtils.clamp(held+(busy?-dt/.35:dt/.8),0,1):busy?0:1
  who.model.updateWorldMatrix(true,true)
  // To his left, up along the trunk, and out in front of him.
  const l=pos(B.LeftArm),r=pos(B.RightArm),mid=l.clone().add(r).multiplyScalar(.5),L=l.sub(r).normalize()
  const U=mid.clone().sub(pos(B.Hips)).normalize(),F=L.clone().cross(U).normalize();U.crossVectors(F,L)
  const from=(o,a,b,c)=>o.clone().addScaledVector(L,a).addScaledVector(U,b).addScaledVector(F,c)
  const turned=(x,y)=>new Q().setFromRotationMatrix(m.makeBasis(x,y,x.clone().cross(y)))
  const w=ss(held,0,1),out=dir=>dir.normalize()
  // In his hands, and on the shoulder.
  const x=out(from(new V(),-.80,.58,-.12)),y=U.clone().multiplyScalar(.75).addScaledVector(L,.55).projectOnPlane(x).normalize()
  gun.quaternion.copy(turned(U.clone().negate(),F.clone())).slerp(q.copy(turned(x,y)),w)
  gun.position.copy(from(r,.02,-.16,-.15)).lerp(from(mid,-.03,-.33,.25),w).addScaledVector(F,.10*Math.sin(Math.PI*w))
  gun.visible=true;gun.updateMatrixWorld(true)
  const on=k=>gun.localToWorld(new V(...AT[k]))
  const k=ss(held,.55,1)
  if(k>.001){
   const muzzle=new V(-1,0,0).applyQuaternion(gun.quaternion),top=new V(0,1,0).applyQuaternion(gun.quaternion),side=new V(0,0,1).applyQuaternion(gun.quaternion)
   const R=lay('Right',top.clone().addScaledVector(muzzle,.28),side,{toward:muzzle}),G=lay('Left',muzzle,top.clone().addScaledVector(side,-.25),{toward:side.clone().negate()})
   for(const [s,h,p,pole] of [['Right',R,on('grip'),from(new V(),-.75,-.75,-.55)],['Left',G,on('fore'),from(new V(),.85,-.8,-.25)]]){
    const g=grip(p,h.fingers,h.palm,k,1,{is:'rod',r:s==='Right'?.019:.024,axis:h.axis}),hand=hands[s],to=hand.turn(g),fore=B[s+'ForeArm']
    reach(B[s+'Arm'],fore,hand.hand,pos(hand.hand).lerp(hand.wrist(g,to),k),pole)
    fore.updateMatrixWorld(true);hand.hand.quaternion.slerp(rot(fore).invert().multiply(to),k);hand.hand.updateMatrixWorld(true);hand.take(g,k)
   }
  }
  // The sling, from the one end of it round him to the other.
  const across=[from(mid,.12,-.17,.20),from(mid,.115,-.02,.165),from(mid,.105,.10,.07),from(mid,.10,.115,-.03),from(mid,.085,.03,-.135),from(mid,.0,-.13,-.19),from(mid,-.13,-.28,-.165),from(mid,-.21,-.33,-.03)]
  const loop=[from(r,.03,.06,-.15),from(r,.03,.115,-.06),from(r,.035,.115,.03),from(r,.04,.05,.12),from(r,.04,-.06,.155),from(r,.03,-.17,.13),from(r,.0,-.24,.03),from(r,.0,-.27,-.10)]
  const curve=new T.CatmullRomCurve3([on('front'),...across.map((a,i)=>loop[i].lerp(a,w)),on('rear')],false,'centripetal'),P=strap.geometry.attributes.position,N=strap.geometry.attributes.normal
  for(let i=0;i<=SEGS;i++){
   const p=curve.getPoint(i/SEGS),t=curve.getTangent(i/SEGS),n=p.clone().sub(from(mid,0,-.1,0)).projectOnPlane(t).normalize(),b=t.cross(n).multiplyScalar(.016)
   P.setXYZ(i*2,p.x+b.x,p.y+b.y,p.z+b.z);P.setXYZ(i*2+1,p.x-b.x,p.y-b.y,p.z-b.z);N.setXYZ(i*2,n.x,n.y,n.z);N.setXYZ(i*2+1,n.x,n.y,n.z)
  }
  P.needsUpdate=N.needsUpdate=true;strap.visible=true
 }
 return {paint,get held(){return held},set held(v){held=v}}
}

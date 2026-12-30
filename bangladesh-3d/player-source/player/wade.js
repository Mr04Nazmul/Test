// Policemen in the water: wading in as deep as they can stand, then swimming.
import * as T from 'three'
import {reach,pos,rot,setRot} from './body/reach.js'
import {surface} from './water-motion.js'
const V=T.Vector3,Q=T.Quaternion,{sin,cos,PI,min,max,abs,hypot}=Math,{clamp,damp}=T.MathUtils
const bump=(t,a,b)=>sin(PI*clamp((t-a)/(b-a),0,1))**2
export const SWIM=1.85
export function wading(ph,s,bank,splash){
 const wet=(x,y,z)=>y<-.3&&bank(x,z)<0
 // Down to the bed, past everybody who is in the water.
 const ray=new ph.R.Ray({x:0,y:.12,z:0},{x:0,y:-1,z:0}),F=ph.R.QueryFilterFlags
 function bed(x,z){ray.origin.x=x;ray.origin.z=z;const h=ph.world.castRay(ray,8,true,F.EXCLUDE_SENSORS|F.ONLY_FIXED);return h?max(0,h.timeOfImpact-.12):null}
 // How fast he rises or sinks when the water carries him, or null on his feet.
 function buoy(a,p,dt){
  const y=p.y-a.h/2
  if(!wet(p.x,y,p.z)){a.afloat=false;a.wet=false;if(y>.3)a.shore={x:p.x,z:p.z};return null}
  if(!a.wet){a.wet=true;splash(hypot(p.x-s.p.x,p.z-s.p.z))}
  const f=bed(p.x,p.z);a.depth=f??a.depth??2
  a.afloat=a.depth>(a.afloat?.98:1.15)
  if(!a.afloat)return null
  a.stroke=((a.stroke||0)+dt*(.40+.24*hypot(a.vx,a.vz)))%1;a.vy=0
  return clamp((surface(p.x,p.z,s.t)-1.05+.06*bump(a.stroke,.08,.56)-y)*5,-1.4,2.2)*dt
 }
 // Breast stroke: the arms pull, then the legs kick, then he glides. Hardly
 // moving he treads water, more upright.
 function pose(a,dt){
  const w=a.swum=damp(a.swum||0,a.afloat?1:0,7,dt);if(w<.01||!a.rig)return
  const b=a.rig.bones,m=a.model,q=m.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),v=hypot(a.vx,a.vz)
  a.flat=damp(a.flat??.4,clamp(v/1.2,.32,1),3,dt)
  const t=a.stroke||0,lift=bump(t,.08,.56),pitch=w*(1.18*a.flat-.13*lift)
  setRot(b.Hips,new Q().setFromAxisAngle(l(1,0,0),pitch).multiply(rot(b.Hips)))
  b.Neck.rotateX(-pitch*.34);b.Head.rotateX(-pitch*.40);m.updateMatrixWorld(true)
  m.position.y+=w*(surface(m.position.x,m.position.z,s.t)+.13+.07*lift-pos(b.Head).y);m.updateMatrixWorld(true)
  const spread=sin(PI*clamp(t/.53,0,1)),fold=bump(t,.19,.72),kick=bump(t,.4,.83),along=new V(0,cos(pitch),sin(pitch)).applyQuaternion(q),chest=pos(b.Spine2),hip=pos(b.Hips)
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const hand=chest.clone().addScaledVector(along,.66-.62*spread**2).add(l(k*(.10+.50*spread),-.10-.16*spread,.06))
   const foot=hip.clone().addScaledVector(along,-.88+.46*fold).add(l(k*(.10+.14*fold+.26*kick),-.04-.12*fold,0))
   reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],hand,l(k,-.5,-.3),w)
   reach(b[side+'UpLeg'],b[side+'Leg'],b[side+'Foot'],foot,l(k*.8,-1,.25),w)
  }
  m.updateMatrixWorld(true)
 }
 return {wet,buoy,pose}
}

// What the scenes of the mission are made of: words spoken by somebody, the way
// of the player through a film, the camera.
import * as T from 'three'
import said from './said.json'
import book from '../voices.json'
const V=T.Vector3,{sin,cos,atan2,hypot,min,max,PI,exp}=Math
book.e=Object.fromEntries(Object.entries(said).map(([k,[,l,d]])=>[l,['-'+k,d||3,1.15]]))
export {said}
export function stagecraft({G,S,B,U}){
 const {s,cam,ph,c,man}=G,out={on:false},eye=new V(),look=new V(),d=new V();let shot=null,fresh=false,went=null
 // Somebody says one of the recorded lines; below it is what he said.
 out.say=function*(m,id,{name=true,pause=.35,clip='talk',quiet}={}){const [,line,t]=said[id];if(m){m.silent=0;s.voice?.say(B.actor(m)?.id??B.lo.get(m)??m,'e',line,()=>B.at(m),1);if(clip)m.clip=clip}if(!quiet)U.say(name===true?m?.nick||m?.name:name,line,(t||3)+pause);yield*S.wait((t||3)+pause);if(m&&clip)m.clip=null}
 out.shout=(m,id,caption=true)=>{const [,line,t]=said[id];const v=s.voice?.say(B.actor(m)?.id??B.lo.get(m)??m,'e',line,()=>B.at(m),1);if(caption&&hypot(m.x-s.p.x,m.z-s.p.z)<16)U.say(m.nick||m.name,line,t||3);return t||3}
 // From a loudspeaker: carries far, and is the fainter the further off.
 out.loud=(id,at,gain=2.6)=>{const [,line,t]=said[id];const stop=c.a.world?.speak?.('e-'+id,{at,gain,rate:1,late:6});return {t:t||8,line,stop,follow(){stop&&c.a.world?.follow?.(stop,at())}}}
 const face=p=>PI-atan2(p.x-s.p.x,p.z-s.p.z)
 out.begin=()=>{out.on=true;s.meet={go:new V(),face:null,visit:true};s.first=false;s.strafe=false;went=s.pitch;U.reel(true);c.input.x=c.input.y=0}
 out.end=()=>{out.on=false;s.meet=null;shot=null;U.reel(false);s.yaw=PI-s.angle;s.pitch=.2}
 // He walks there himself; if something bars the way he is there at the next cut.
 out.walk=function*(l,pace=1.5){s.meet.face=null /* he looks where he goes, not at whom he spoke to last */;for(const p of l){let stuck=0,t=0,last=1e9;for(;;){const dx=p.x-s.p.x,dz=p.z-s.p.z,l=hypot(dx,dz);if(l<.3)break;s.meet.go.set(dx/l*pace,0,dz/l*pace);const dt=yield;t+=dt;stuck=l>last-.3*pace*dt?stuck+dt:0;last=min(last,l);if(stuck>1.6||t>14){s.p.set(p.x,p.y+.05,p.z);ph.place();break}}}s.meet.go.set(0,0,0)}
 out.turn=function*(p,most=1.2){s.meet.go.set(0,0,0);s.meet.face=atan2(p.x-s.p.x,p.z-s.p.z);yield*S.wait(most)}
 out.cut=(e,l,{fov=38,drift=[0,0,0],follow}={})=>{shot={e:new V(e.x,e.y,e.z),l:l.clone?l.clone():new V(l.x,l.y,l.z),fov,drift,follow,t:0};fresh=true}
 out.film=dt=>{
  if(!out.on||!shot)return false;shot.t+=dt;if(shot.follow){const p=shot.follow();fresh?look.set(p.x,p.y,p.z):look.lerp(d.set(p.x,p.y,p.z),1-exp(-dt*5))}else look.copy(shot.l)
  eye.copy(shot.e).addScaledVector(d.set(...shot.drift),min(8,shot.t));const l=d.copy(eye).sub(look).length();d.divideScalar(l);const hit=ph.cast(look,d,l,undefined);if(hit&&hit.timeOfImpact>.5)eye.copy(look).addScaledVector(d,max(.6,hit.timeOfImpact-.15))
  fresh=false;cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(look);cam.near=.06;cam.fov=shot.fov*(cam.aspect<1?1.35:1);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);man.root.visible=true;man.syncAppearance?.(s,0);return true}
 return out
}

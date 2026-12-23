// What he has with him while he walks about: shopping, and the fishing rod.
// Small things are held upright in front of him, the rest goes in a string bag
// that hangs from the hand and swings a little.
import * as T from 'three'
import {pos} from './reach.js'
import {lay} from './grip.js'
const V=T.Vector3,Q=T.Quaternion,{damp,clamp}=T.MathUtils,Y=new V(0,1,0)
const CORD={is:'rod',r:.0085,along:-.004}

// Size of a thing in its own frame, and the way to hold it.
export function handling(item){
  if(item.userData.handling)return item.userData.handling
  item.updateWorldMatrix(true,true)
  const own=item.matrixWorld.clone().invert(),box=new T.Box3(),m=new T.Matrix4()
  item.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(own,o.matrixWorld)))})
  let size=box.getSize(new V()),mid=box.getCenter(new V()),wide=Math.max(size.x,size.z),thin=Math.min(size.x,size.z)
  if(wide<.09&&(wide<thin*1.4&&size.y>.1||thin<.05)){
    // Held by its body, not by what sticks out of it.
    let most=0;const body=new T.Box3(),d=new V()
    item.traverse(o=>{if(!o.isMesh)return;const b=o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(own,o.matrixWorld)),n=b.getSize(d).x*d.y*d.z;if(n>most){most=n;body.copy(b)}})
    size=body.getSize(size);mid=body.getCenter(mid);wide=Math.max(size.x,size.z);thin=Math.min(size.x,size.z)
  }
  let way
  if(wide<.09&&wide<thin*1.4&&size.y>.1)way={kind:'front',solid:{is:'rod',r:wide*(size.y>.5?.485:.45),h:size.y/2},at:[mid.x,size.y>.5?.34:mid.y-size.y*.08,mid.z]}
  else if(thin<.05&&wide<.09)way={kind:'front',flat:size.x>size.z,solid:{is:'box',x:wide/2,y:size.y/2,z:thin/2,e:.002,thumb:size.y<.13?'round':'side',along:.008},at:mid.toArray()}
  else way={kind:'bag',at:[mid.x,box.max.y,mid.z]}
  Object.assign(way,{size,mid,wide,thin,box})
  // The same for the figure that takes things without a bag.
  item.userData.held??=way.solid?{...way.solid,at:way.at}:{is:'rod',r:.0085,at:[mid.x,box.max.y+.03,mid.z]}
  return item.userData.handling=way
}

let net
function netting(){
  if(net)return net
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d');g.strokeStyle='#b8935a';g.lineWidth=7
  for(const [a,b] of [[0,64],[64,0]])for(const d of [-64,0,64]){g.beginPath();g.moveTo(a+d,0);g.lineTo(b+d,64);g.stroke()}
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return net=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.12,side:T.DoubleSide,roughness:.9,depthWrite:false})
}
const twine=new T.MeshStandardMaterial({color:0xa07c46,roughness:.9})
// The bag round a thing `long` by `deep` by `high`, its handle at the origin.
function stringBag(long,deep,high,drop){
  const g=new T.Group(),rows=[],n=28
  const row=(y,a,b,p)=>rows.push([y,a,b,p])
  row(-drop*.42,.030,.007,2);row(-drop*.8,long*.34,deep*.30,2.2);row(-drop-high*.04,long*.5+.010,deep*.5+.010,3)
  row(-drop-high*.5,long*.5+.014,deep*.5+.014,3.4);row(-drop-high*.97,long*.5+.008,deep*.5+.008,3);row(-drop-high-.010,long*.36,deep*.34,2.4);row(-drop-high-.012,.001,.001,2)
  const P=[],U=[],I=[];let run=0
  rows.forEach(([y,a,b,p],r)=>{
    if(r)run+=Math.hypot(y-rows[r-1][0],(a-rows[r-1][1]+b-rows[r-1][2])/2)
    for(let i=0;i<=n;i++){
      const t=i/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t)
      P.push(b*Math.sign(s)*Math.abs(s)**(2/p),y,a*Math.sign(c)*Math.abs(c)**(2/p));U.push(i/n*Math.max(6,Math.round((long+deep)*2/.030)),run/.030)
      if(r&&i<n){const k=r*(n+1)+i,l=k-n-1;I.push(l,k,l+1,l+1,k,k+1)}
    }
  })
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals()
  const bag=new T.Mesh(geo,netting());bag.castShadow=true;g.add(bag)
  // Two handles run together over the fingers.
  const e=.047,path=new T.CatmullRomCurve3([new V(0,-drop*.46,.022),new V(0,-drop*.18,e),new V(0,-.002,e-.008),new V(0,0,.02),new V(0,0,-.02),new V(0,-.002,-e+.008),new V(0,-drop*.18,-e),new V(0,-drop*.46,-.022)])
  const loop=new T.Mesh(new T.TubeGeometry(path,36,.0075,8),twine);loop.castShadow=true;g.add(loop)
  return g
}

export function createBearing(rig,acting,model,holder){
  const {bones}=rig,size=rig.leg/.8,group=new T.Group();holder.add(group)
  const dir=(x,y,z)=>new V(x,y,z).normalize().applyQuaternion(model.getWorldQuaternion(new Q()))
  const off=(x,y,z)=>new V(x,y,z).multiplyScalar(size).applyQuaternion(model.getWorldQuaternion(new Q()))
  let item=null,way=null,bag=null,w=0,rod=0,grips={},last=null,speed=new V()
  const tilt=new V(),rate=new V()
  function change(next){
    if(item===next)return
    if(bag){bag.removeFromParent();bag.children.forEach(o=>o.geometry.dispose());bag=null}
    item=next;way=item&&handling(item);w=0;tilt.set(0,0,0);rate.set(0,0,0);last=null
    if(way?.kind==='bag'){
      way.drop=way.size.y>.45?.075:.125
      bag=stringBag(way.wide,way.thin,way.size.y,way.drop);group.add(bag)
    }
  }
  const shoulder=()=>pos(bones.RightArm)
  return {
    get weight(){return w},get rod(){return rod},grips,
    // Arms and fingers, before the body settles.
    update(dt,{thing=null,cast=null,busy=false,quick=0}){
      grips=this.grips={}
      change(thing)
      // Casting: both hands on the rod. He faces the water by himself (controller.js).
      rod=damp(rod,cast&&!busy?1:0,7,dt);if(rod<.004)rod=0
      if(cast&&rod){
        const axis=cast.dir.clone().multiplyScalar(2.27).add(new V(0,.60+(cast.pull||0),0)).normalize()
        const right=pos(bones.Hips).add(off(-.075,.12,.175)),left=right.clone().addScaledVector(axis,.21)
        cast.butt=right.clone().addScaledVector(axis,-.15);cast.axis=axis
        for(const [side,point,palm,r,pole] of [['Right',right,dir(.80,.45,-.1),.0133,[-.7,-.8,-.6]],['Left',left,dir(-.62,.78,0),.0118,[.75,-1,-.1]]]){
          const lies=lay(side,axis,palm,{tilt:side==='Right'?.38:.25})
          const g={point,...lies,w:rod,solid:{is:'rod',r,axis:lies.axis}}
          acting.place(side,g,rod,pole);acting.hands[side].take(g,rod);grips[side]=g
        }
      }
      if(!item)return
      w=damp(w,busy?0:quick>2.6&&way.kind==='front'?.55:1,busy?14:6,dt)
      let g
      if(way.kind==='front'){
        const up=dir(.05,1,.10),lies=lay('Right',up,dir(.93,0,-.36),{tilt:.10}),z=lies.palm,x=lies.axis.clone().cross(z)
        g={point:pos(bones.Spine2).add(off(-.185,-.235,.275)),...lies,solid:{...way.solid,turn:new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,lies.axis,z))}}
        acting.place('Right',g,w,[-.62,-1,-.35])
      }else{
        // A loaded arm hangs nearly straight and swings less.
        const from=shoulder(),own=pos(bones.RightHand).sub(from),ahead=dir(0,0,1),out=dir(-1,0,0),long=from.distanceTo(pos(bones.RightForeArm))+pos(bones.RightForeArm).distanceTo(pos(bones.RightHand))
        const centre=pos(bones.Hips).sub(from).dot(out),side=Math.max(own.dot(out)*.6,centre+.185*size+way.thin/2)+0,swing=own.dot(ahead)*.38
        const fall=Math.sqrt(Math.max(.01,(long*.985)**2-side*side-swing*swing))
        const wrist=from.clone().addScaledVector(out,side).addScaledVector(ahead,swing).addScaledVector(Y,-fall)
        const lies=lay('Right',ahead,out.clone().negate())
        g={point:wrist,...lies,solid:{...CORD,axis:lies.axis}}
        const h=acting.hands.Right,q=h.turn(g);g.point=wrist.clone().multiplyScalar(2).sub(h.wrist(g,q))
        acting.place('Right',g,w,[-.35,-.2,-1])
      }
      acting.hands.Right.take(g,1);grips.Right=g
    },
    // The thing itself, once the hand is where it stays this frame.
    seat(dt,visible=true){
      if(!item)return
      if(item.parent!==group)group.add(item)
      group.visible=visible;item.visible=visible
      const at=grips.Right&&acting.hands.Right.seat(grips.Right);if(!at)return
      group.updateWorldMatrix(true,false)
      const back=group.getWorldQuaternion(new Q()).invert(),set=(o,p,q)=>{o.position.copy(group.worldToLocal(p.clone()));o.quaternion.copy(back).multiply(q)}
      if(way.kind==='front'){
        const q=at.q.clone();if(way.solid.is==='box'&&!way.flat)q.multiply(new Q().setFromAxisAngle(Y,Math.PI/2))
        return set(item,at.p.clone().sub(new V(...way.at).applyQuaternion(q)),q)
      }
      // The bag lags behind the hand like any hanging weight.
      if(last&&dt>1e-4){
        const v=at.p.clone().sub(last).divideScalar(dt),a=v.clone().sub(speed).divideScalar(dt).clampLength(0,14);speed.copy(v)
        const long=.10+way.drop+way.size.y*.5
        for(let n=0;n<2;n++)for(const k of ['x','z']){rate[k]+=(-9.8/long*tilt[k]-3.2*rate[k]-a[k]/long)*dt/2;tilt[k]=clamp(tilt[k]+rate[k]*dt/2,-.42,.42)}
      }else speed.set(0,0,0)
      last=at.p.clone()
      const hang=new V(tilt.x,-1,tilt.z).normalize(),ahead=dir(0,0,1)
      const q=new Q().setFromUnitVectors(new V(0,-1,0),hang).multiply(new Q().setFromAxisAngle(Y,Math.atan2(ahead.x,ahead.z)))
      set(bag,at.p,q)
      const turned=q.clone();if(way.size.x>way.size.z)turned.multiply(new Q().setFromAxisAngle(Y,Math.PI/2))
      set(item,at.p.clone().addScaledVector(hang,way.drop).sub(new V(...way.at).applyQuaternion(turned)),turned)
    }
  }
}

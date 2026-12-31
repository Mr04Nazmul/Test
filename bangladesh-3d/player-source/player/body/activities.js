// Eating by hand, tea, water, the phone and greeting people. The body moves
// as recorded; the hands are then led to the mouth, plate, ear or other hand.
import * as T from 'three'
import {reach,pos,rot,setRot} from './reach.js'
import {createHand,lay} from './grip.js'
import {createAnatomy} from './anatomy.js'
const V=T.Vector3,Q=T.Quaternion,{smootherstep:ease,smoothstep:step,clamp,lerp}=T.MathUtils
const Y=new V(0,1,0)
const bell=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))

// The things as the hand feels them, in metres (see grip.js).
const CUP={is:'cup',r0:.021,r1:.027,h:.0405},GLASS={is:'cup',r0:.026,r1:.033,h:.056}
const PHONE={is:'box',x:.0365,y:.076,z:.0048,e:.003,along:.012,aside:.002,thumb:'side'}
function mesh(geometry,color,rough=.5,metal=0,more={}){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,...more}))
  m.castShadow=true;return m
}
const lathe=(points,n=28)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
const make={
  // Steel plate of rice with a little lentil curry and a green chilli.
  plate(){
    const g=new T.Group()
    g.add(mesh(lathe([[0,.002],[.085,.002],[.098,.010],[.113,.019],[.118,.020],[.116,.016],[.100,.006],[.086,-.001],[0,-.001]],36),0xc9cdd0,.28,.85))
    const heap=new T.IcosahedronGeometry(1,4),p=heap.attributes.position,v=new V()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i)
      const grain=.05*Math.sin(v.x*41+v.z*17)*Math.sin(v.z*37-v.x*11)+.03*Math.sin(v.x*83+v.y*61)
      v.multiplyScalar(1+grain);p.setXYZ(i,v.x*.066,Math.max(0,v.y)*.031+.003,v.z*.060)
    }
    heap.computeVertexNormals()
    const rice=mesh(heap,0xf4efe0,.85);rice.position.x=-.018;g.add(rice);g.rice=rice
    const dal=mesh(new T.SphereGeometry(1,20,8),0xc98a22,.35);dal.scale.set(.034,.007,.040);dal.position.set(.060,.006,.004);g.add(dal)
    const chilli=mesh(new T.CapsuleGeometry(.0032,.036,3,8),0x3d7a26,.4);chilli.rotation.set(1.5,0,.7);chilli.position.set(.030,.012,.062);g.add(chilli)
    return g
  },
  bite(){return mesh(new T.IcosahedronGeometry(.0105,2),0xf4efe0,.85)},
  // Small stall glass of milk tea.
  tea(){
    const g=new T.Group()
    g.add(mesh(lathe([[0,-.041],[.021,-.041],[.022,-.038],[.027,.040],[.0255,.040],[.0205,-.034],[0,-.034]]),0xeaf4f4,.08,0,{transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}))
    g.add(mesh(lathe([[0,-.034],[.0203,-.034],[.0245,.022],[0,.022]]),0xa9693a,.4))
    return g
  },
  water(){
    const g=new T.Group()
    g.add(mesh(lathe([[0,-.056],[.026,-.056],[.027,-.052],[.033,.056],[.0315,.056],[.0255,-.049],[0,-.049]]),0xc5cace,.25,.88,{side:T.DoubleSide}))
    g.add(mesh(lathe([[0,.030],[.0300,.030]]),0xbfdde6,.05,0,{transparent:true,opacity:.7}))
    return g
  },
  // A cigarette along y from the filter up, one metre of it scaled to length.
  cig(){
    const g=new T.Group(),stick=new T.Group();g.add(stick);g.stick=stick
    const filter=mesh(new T.CylinderGeometry(.0039,.0039,.022,10),0xc98b45,.8);filter.position.y=.011
    const paper=mesh(new T.CylinderGeometry(.0039,.0039,1,10).translate(0,.5,0),0xf6f3ea,.8);paper.position.y=.022;stick.paper=paper
    const ash=mesh(new T.CylinderGeometry(.0034,.0037,.007,10),0x8b8882,.95),ember=new T.Mesh(new T.CylinderGeometry(.0040,.0040,.0032,10),new T.MeshBasicMaterial({color:0xff5a1c,toneMapped:false}))
    stick.ash=ash;stick.ember=ember;stick.add(filter,paper,ash,ember);return g
  },
  scissors(){
    const g=new T.Group();g.blades=[-1,1].map(s=>{
      const b=new T.Group(),steel=mesh(new T.ConeGeometry(.0055,.095,6).scale(1,1,.3).translate(0,.0675,0),0xc9ced2,.25,.9),loop=mesh(new T.TorusGeometry(.0115,.0022,6,16).translate(-s*.012,-.022,0),0x23282b,.4,.5),arm=mesh(new T.CylinderGeometry(.002,.0025,.035,6).translate(-s*.004,.004,0),0xc9ced2,.25,.9)
      b.add(steel,loop,arm);g.add(b);return b});return g
  },
  comb(){
    const g=new T.Group();g.add(mesh(new T.BoxGeometry(.010,.15,.003).translate(0,.045,0),0x14171a,.5));for(let i=0;i<20;i++)g.add(mesh(new T.BoxGeometry(.018,.0016,.002).translate(.013,-.02+i*.0068,0),0x14171a,.5));return g
  },
  kettle(){
    const g=new T.Group(),steel={side:T.DoubleSide},at=-.285
    g.add(mesh(lathe([[0,0],[.10,0],[.13,.025],[.135,.08],[.115,.135],[.075,.16],[.05,.18],[.012,.186],[.012,.2],[.02,.21],[0,.22]].map(([x,y])=>[x,y+at]),22),0xb9bdbb,.34,.8,steel))
    const tube=(p,r,c)=>g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([x,y])=>new V(0,y+at,x))),16,r,8),c,.4,.6))
    tube([[.115,.06],[.165,.085],[.19,.13],[.215,.165]],.014,0xb9bdbb);tube([[-.075,.15],[-.085,.22],[-.05,.275],[0,.29],[.05,.275],[.085,.22],[.075,.15]],.007,0x2b2622)
    const tea=mesh(new T.CylinderGeometry(.0045,.003,1,8).translate(0,-.5,0),0xa9693a,.3);tea.castShadow=false;g.add(tea);g.stream=tea
    return g
  },
  phone(){
    const g=new T.Group(),s=new T.Shape(),w=.0365,h=.076,r=.009
    s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)
    const body=mesh(new T.ExtrudeGeometry(s,{depth:.006,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2}).translate(0,0,-.003),0x1c2733,.35,.3)
    const glass=mesh(new T.PlaneGeometry(.067,.144),0x0a0d12,.08);glass.position.z=.0045
    const lens=mesh(new T.CircleGeometry(.0052,14),0x05070a,.05);lens.rotation.y=Math.PI;lens.position.set(-.020,.058,-.0046)
    g.add(body,glass,lens);return g
  }
}
// clip, length used, props. `loop` repeats a middle part until told to stop.
const plans={
  eat:{clip:'Eat',from:.3,to:13.6,props:['plate','bite']},
  tea:{clip:'Sip',from:.2,to:7.9,idle:'Left',props:['tea']},
  water:{clip:'Sip',from:.2,to:5.2,idle:'Left',props:['water']},
  phone:{clip:'Call',from:0,to:6.7,idle:'Left',mirror:true,trunk:.35,loop:[1.7,5.2],props:['phone']},
  handshake:{clip:'Shake',from:0,to:2.05,then:'heart',props:[]},
  heart:{from:0,to:1.35,props:[]},
  salam:{from:0,to:2.3,props:[]},
  smoke:{from:0,to:47,props:['cig']},trim:{from:0,to:1e6},
  // Shopkeeping: what one hands over and the other takes, and work at the counter.
  give:{from:0,to:1.5},take:{from:0,to:1.35},carry:{from:0,to:1e6},
  pour:{from:0,to:4.6},work:{from:0,to:1e6},fetch:{from:0,to:1.7},
  // A burden on the head, and the water jar on the hip.
  load:{from:0,to:1e6},jar:{from:0,to:1e6}
}
// Seconds between two draws on a cigarette, and how it goes within them.
const DRAW=6.4

export function createActivities(rig,model,holder){
  const {bones}=rig,hands={Left:createHand(bones,'Left'),Right:createHand(bones,'Right')}
  const pose=[],props={},folds=createAnatomy(rig)
  // Things that always lie in the hand the same way: turned as the hand feels them.
  const {Left:l0,Right:r0}=hands,shake=.61,along=Y.clone().multiplyScalar(Math.cos(shake)).addScaledVector(r0.thumb,Math.sin(shake))
  const PLATE={is:'rod',r:.094,h:.008,along:.030,aside:0,thumb:'side',frame:new Q().setFromUnitVectors(Y,l0.palm)}
  const BITE={is:'rod',r:.0095,h:.026,along:.024,lift:.062,thumb:'pinch',frame:new Q().setFromUnitVectors(Y,r0.thumb)}
  const PALM={is:'box',x:.040,y:.09,z:.0135,e:.012,along:-.030,aside:0,frame:new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(along.clone().cross(r0.palm),along,r0.palm))}
  const SMOKE={is:'rod',r:.0052,h:.02,along:.026,lift:.066,thumb:'pinch',frame:new Q().setFromUnitVectors(Y,r0.thumb)}
  const size=rig.leg/.8 // Figures are of different heights.
  let now=null,held=0,free=null
  const dir=(x,y,z)=>new V(x,y,z).normalize().applyQuaternion(model.getWorldQuaternion(new Q()))
  // The way he faces, coming round to it from `turn` as far as `e` says.
  const facing=(turn,e)=>{const f=dir(0,0,1),y=Math.atan2(f.x,f.z);return turn===undefined?y:turn+Math.atan2(Math.sin(y-turn),Math.cos(y-turn))*e}
  const off=(x,y,z)=>new V(x,y,z).multiplyScalar(size).applyQuaternion(model.getWorldQuaternion(new Q()))
  // A point on the head, following its tilt.
  const onHead=(x,y,z)=>new V(x,y,z).multiplyScalar(size).applyQuaternion(headTurn()).add(pos(bones.Head))
  const headTurn=()=>{const q=new Q();const f=rig.live('Head',new V(0,0,1)),u=rig.live('Head',Y.clone());return q.setFromRotationMatrix(new T.Matrix4().makeBasis(u.clone().cross(f),u,f))}
  const mouth=()=>onHead(0,.047,.124),ear=s=>onHead(s*.094,.086,.004)
  function place(side,g,w,pole){
    if(w<=.001)return
    const h=hands[side],q=h.turn(g);placeAt(side,h.wrist(g,q),q,w,pole)
  }
  // The wrist to `goal`, the hand turned to `q`.
  function placeAt(side,goal,q,w,pole){
    if(w<=.001)return
    const h=hands[side],s=side==='Left'?1:-1
    // The hand travels close to the body, and the elbow moves over with it.
    const arm=bones[side+'Arm'],fore=bones[side+'ForeArm'],from=pos(h.hand),shoulder=pos(arm)
    const line=from.clone().sub(shoulder).normalize(),bend=pos(fore).sub(shoulder).projectOnPlane(line)
    const aside=dir(...(pole||[s*.7,-1,-.15])).lerp(bend.lengthSq()>1e-6?bend.normalize():dir(0,0,-1),1-w)
    reach(arm,fore,h.hand,from.lerp(goal,w).addScaledVector(dir(0,0,1),.07*size*Math.sin(Math.PI*w)),aside)
    // Turned against the forearm, not against the world: the wrist stays
    // within its range all the way there and back.
    fore.updateMatrixWorld(true)
    h.hand.quaternion.slerp(rot(fore).invert().multiply(q),w)
    h.hand.updateMatrixWorld(true)
  }
  // Something with an upper end, held round its middle: `up` is where that end
  // points, `palm` where the hand faces. Returns the grip.
  function clasp(side,point,up,palm,solid,w,pole,{tilt=0,shut=w}={}){
    const l=lay(side,up,palm,{tilt}),p=l.palm,x=l.axis.clone().cross(p)
    const g={point,...l,solid:{...solid,turn:new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,l.axis,p))}}
    place(side,g,w,pole);hands[side].take(g,shut);hands[side].hand.updateMatrixWorld(true)
    return g
  }
  const laid=new Map(),grips={},taken={}
  // A prop goes with the hand that has it, also after the body has settled.
  const rest=(o,side,g)=>{laid.set(o,[side,g]);taken[side]=g;lean(o,hands[side].seat(g))}
  const lean=(o,at,q)=>{if(!at)return;o.position.copy(holder.worldToLocal(at.p.clone()));o.quaternion.copy(holder.getWorldQuaternion(new Q()).invert().multiply(at.q));if(q)o.quaternion.multiply(q)}
  function prop(name){
    if(!props[name]){props[name]=make[name]();holder.add(props[name])}
    props[name].visible=true
    return props[name]
  }
  const put=(o,p,x,y)=>{ // world point, local x hint, local y axis
    const z=x.clone().cross(y).normalize(),m=new T.Matrix4().makeBasis(y.clone().cross(z).normalize(),y.clone().normalize(),z)
    o.position.copy(holder.worldToLocal(p.clone()))
    o.quaternion.copy(holder.getWorldQuaternion(new Q()).invert().multiply(new Q().setFromRotationMatrix(m)))
  }
  const g=(point,fingers,palm)=>({point,fingers,palm})
  const mixed=(a,b,w)=>g(a.point.clone().lerp(b.point,w),a.fingers.clone().lerp(b.fingers,w).normalize(),a.palm.clone().lerp(b.palm,w).normalize())
  const chestPoint=(x,y,z)=>dir(x,y,z).multiplyScalar(Math.hypot(x,y,z)*size).add(pos(bones.Spine2))

  const act={
    eat(t,w){
      const n=now,plate=prop('plate'),bite=prop('bite')
      const dish=chestPoint(.045,-.055,.285),up=dir(0,1,-.06)
      const under={...g(dish,dir(-.62,-.04,.72),dir(0,1,0)),solid:PLATE}
      place('Left',under,w,[.8,-1,.1])
      hands.Left.take(under,w);hands.Left.hand.updateMatrixWorld(true)
      // Mix a mouthful, lift it, push it in with the thumb, chew, begin again.
      const beat=[1.5,4.5,7.4,10.2].map(k=>t-k),k=beat.filter(x=>x>=0).pop()??-1
      const u=k<0?0:bell(k,.25,.95,1.25,1.95),stir=k<0?1:1-bell(k,-.1,.15,1.9,2.2)
      const low={...g(dish.clone().add(off(-.018+.014*Math.sin(t*5.2),.034+.006*Math.sin(t*10.4),.012*Math.cos(t*5.2))),dir(.42,-.86,.20),dir(.55,.20,-.65))}
      const top=g(mouth(),dir(.62,.30,-.60),dir(.20,.80,.55))
      const mid={...mixed(low,top,u),solid:BITE};mid.point.addScaledVector(dir(-.2,0,1),.05*Math.sin(Math.PI*u))
      place('Right',mid,w,[-.8,-1,-.05])
      // The tips open and gather the rice, then hold the mouthful together.
      hands.Right.take(mid,w*(1-.035*stir*(.5+.5*Math.sin(t*5.2))));hands.Right.hand.updateMatrixWorld(true)
      bite.visible=w>.6&&k>.2&&k<1.12
      rest(bite,'Right',mid)
      // Jaw and head work slightly between bites.
      bones.Head.rotateX((.10*(1-u)+.018*Math.sin(t*8.5)*(1-u))*w)
      rest(plate,'Left',under)
      plate.rice.scale.setScalar(lerp(1,.55,clamp(t/plans.eat.to,0,1)))
    },
    sip(name,t,w){
      const n=now,cup=prop(name),big=name==='water'
      const high=(pos(bones.RightHand).y-pos(bones.Head).y)/rig.leg
      const beat=big?bell(t,.9,1.7,3.9,4.6):Math.max(bell(t,1.0,1.8,2.2,2.7),bell(t,2.9,3.5,4.1,4.6),bell(t,5.2,5.8,6.4,6.9))
      const u=beat,lips=mouth()
      const low=g(chestPoint(-.045,-.10,.275+.01*high),dir(.60,.34,.72),dir(.74,-.05,-.62))
      const tilt=u*(big?.95:.62),rim=(big?.050:.036)
      const cupUp=dir(0,Math.cos(tilt),-Math.sin(tilt))
      const top=g(lips.clone().add(dir(-.05,-.10,.99).multiplyScalar(big?.030:.024)).addScaledVector(cupUp,-rim),dir(.70,.36,.55),dir(.62,-.08,-.78))
      const way=mixed(low,top,u)
      rest(cup,'Right',clasp('Right',way.point,cupUp,way.palm,big?GLASS:CUP,w,[lerp(-.38,-.62,u),-1,-.05]))
      bones.Head.rotateX(-(big?.22:.08)*u*w)
    },
    tea(t,w){act.sip('tea',t,w)},
    water(t,w){act.sip('water',t,w)},
    phone(t,w){
      const phone=prop('phone')
      bones.Head.rotateZ(-.02*w)
      bones.Head.updateMatrixWorld(true)
      const long=dir(.06,.86,-.70),e=ear(-1),out=dir(-1,.06,.08)
      const at=e.clone().addScaledVector(out,.012).addScaledVector(long,-.070).addScaledVector(dir(0,0,-1),.036)
      const g=clasp('Right',at,long,out.clone().negate(),PHONE,w,[-.6,-1,.75],{tilt:1.05})
      rest(phone,'Right',g)
    },
    handshake(t,w){
      const c=now.meet.clasp.clone(),k=t
      // Two or three pumps that die away.
      c.y+=.030*Math.sin((k-.62)*14)*bell(k,.55,.75,1.25,1.75)
      const palm=dir(.985,.05,-.17)
      // The other hand lies obliquely in this one: fingers round its edge.
      const ahead=dir(.17,-.30,.94),given={...g(c.addScaledVector(palm,.013),ahead,palm),solid:PALM}
      place('Right',given,w*bell(k,0,.62,1.6,2.05),[-.5,-1,-.35])
      grips.Right={...given,w:w*bell(k,.5,.75,1.35,1.55)}
      hands.Right.take(given,w*(.55+.45*step(k,.5,.75)*(1-step(k,1.5,1.75))))
      bones.Head.rotateX(.10*bell(k,.4,.8,1.2,1.7))
    },
    // The palm comes to the chest after shaking hands.
    heart(t){
      const w=bell(t,0,.42,.8,1.35)
      place('Right',g(chestPoint(.035,.045,.150),dir(.88,.40,.10),dir(.10,.02,-1)),w,[-1,-.55,.1])
      hands.Right.close(.10,w)
      bones.Head.rotateX(.13*w);bones.Spine2.rotateX(.05*w)
    },
    // Between the first two fingers, up to the lips, a slow draw, down again, and
    // the smoke let out after it. Standing the arm hangs, seated it lies on the thigh.
    smoke(t,w){
      const cig=prop('cig'),k=t%DRAW,u=bell(k,.35,1.35,2.35,3.3),h=hands.Right,stick=cig.stick,left=lerp(.058,.012,clamp(t/44,0,1))
      const hip=pos(bones.RightUpLeg),knee=pos(bones.RightLeg),sits=1-clamp((hip.y-knee.y)/(.26*size),0,1)
      bones.Head.rotateX((-.03*u-.10*bell(k,3.3,3.7,4.6,5.2))*w);bones.Head.updateMatrixWorld(true)
      h.shape({Index:.16,Middle:.20,Ring:.42,Pinky:.50,Thumb:.30},w,{Index:.05,Middle:-.05})
      // Directions of the fingers and the palm: hanging, on the thigh, at the lips.
      const mix=(a,b,c)=>dir(...a).lerp(dir(...b),sits).lerp(dir(...c),u).normalize()
      const f=mix([.10,-.86,.50],[.30,-.30,.90],[.70,.68,.22]),p=mix([.55,-.10,-.82],[.42,-.90,-.10],[.28,-.10,-.95])
      const q=h.turn(g(null,f,p)),lit=p.clone().projectOnPlane(f).normalize().negate()
      // The filter reaches through to the side of the palm, the lit end is outside.
      const lips=onHead(-.010,.043,.118),hang=pos(bones.RightArm).add(off(-.075,-.60+.006*Math.sin(t*.8),.10)),lap=knee.clone().lerp(hip,.22).add(off(-.01,.125,0))
      const goal=hang.lerp(lap,sits).lerp(lips.clone().addScaledVector(lit,.020),u).addScaledVector(dir(-.3,0,1),.07*size*Math.sin(Math.PI*u))
      const held=h.between().sub(pos(h.hand)).applyQuaternion(rot(h.hand).invert())
      placeAt('Right',goal.sub(held.applyQuaternion(q)),q,w,[lerp(-.35,-.80,u),lerp(-.3,-1,u),lerp(-1,-.1,u)])
      free=()=>{ // It goes with the fingers, also after the body has settled.
        const out=h.palm.clone().negate().applyQuaternion(rot(h.hand)).normalize(),at=h.between()
        cig.position.copy(holder.worldToLocal(at));cig.quaternion.copy(holder.getWorldQuaternion(new Q()).invert().multiply(new Q().setFromUnitVectors(Y,out)));cig.updateWorldMatrix(true,true)
      }
      free();stick.quaternion.identity();stick.position.set(0,-.020,0)
      stick.paper.scale.y=left;stick.ash.position.y=.022+left+.0045;stick.ember.position.y=.022+left
      const pull=bell(k,1.4,1.6,2.1,2.35);stick.ember.material.color.setRGB(1.1+2.2*pull,.22+.5*pull,.06)
      now.puff={tip:stick.localToWorld(new V(0,.022+left+.008,0)),mouth:mouth().add(off(0,-.004,.02)),ahead:headTurn(),pull,breath:w>.6?bell(k,3.25,3.5,4.6,5.2):0,lit:w>.3}
    },
    // Scissors and comb at someone's hair, going slowly round it.
    trim(t,w){
      if(now.meet.until&&t>now.meet.until&&!now.out)now.out=1e-6
      const head=now.meet.scalp().add(new V(0,.10*size,0)),me=pos(bones.Spine2),to=head.clone().sub(me).setY(0).normalize(),side=new V(to.z,0,-to.x)
      const cut=prop('scissors'),comb=prop('comb'),go=.5*Math.sin(t*.55),snip=.5+.5*Math.sin(t*13)*(Math.sin(t*1.7)>-.5?1:0)
      for(const [name,s,o] of [['Right',-1,cut],['Left',1,comb]]){
        const a=go*s*.6+s*.95,round=to.clone().multiplyScalar(-Math.cos(a)).addScaledVector(side,Math.sin(a)),h=hands[name]
        const tip=head.clone().addScaledVector(round,.105+.012*Math.sin(t*2.1+s)).add(new V(0,.035*Math.sin(t*.9+s),0))
        const point=to.clone().addScaledVector(side,-s*.45).add(new V(0,.12,0)).normalize(),palm=side.clone().multiplyScalar(-s).add(new V(0,-.55,0)).projectOnPlane(point).normalize()
        h.shape({Index:.42,Middle:.48,Ring:.58,Pinky:.62,Thumb:.55},w)
        const q=h.turn(g(null,point,palm)),held=h.between().sub(pos(h.hand)).applyQuaternion(rot(h.hand).invert())
        const mid=tip.clone().addScaledVector(point,-.115);placeAt(name,mid.clone().sub(held.applyQuaternion(q)),q,w,[s*.9,-.8,-.1])
        const at=h.between(),y=tip.clone().sub(at).normalize(),z=palm.clone().projectOnPlane(y).normalize(),x=y.clone().cross(z)
        o.position.copy(holder.worldToLocal(at));o.quaternion.copy(holder.getWorldQuaternion(new Q()).invert().multiply(new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))));o.visible=w>.5
      }
      cut.blades.forEach((b,i)=>b.rotation.z=(i?1:-1)*(.05+.16*snip))
      bones.Head.rotateX(.16*w);bones.Spine2.rotateX(.05*w)
    },
    // `with.point` is where the hands meet; `with.thing` what goes across.
    hold(low,high,u,w){
      const m=now.meet,cup=m.cup?prop(m.cup):m.cig?prop('cig'):null
      const way=mixed(low,high,u)
      if(m.cig){const at={...way,solid:SMOKE};place('Right',at,w,[-.6,-1,-.1]);hands.Right.take(at,w);hands.Right.hand.updateMatrixWorld(true);rest(cup,'Right',at);cup.stick.quaternion.setFromUnitVectors(Y,new V(0,.3,1).normalize());cup.stick.position.set(0,0,0);cup.stick.paper.scale.y=.058;cup.stick.ash.position.y=.08;cup.stick.ember.position.y=.05;return cup}
      const thing=cup||m.thing,shape=m.cup?(m.cup==='water'?GLASS:CUP):{is:'cup',r0:m.r||.026,r1:m.r||.026,h:.05}
      const hold=clasp('Right',way.point,Y.clone(),way.palm,shape,w,[-.6,-1,-.1])
      if(!thing)return null
      if(!cup&&thing.parent!==holder)holder.add(thing)
      thing.visible=true;rest(thing,'Right',hold);return thing
    },
    give(t,w){
      const u=bell(t,.05,.6,1.0,1.45),low=g(chestPoint(-.10,-.12,.25),dir(.35,.25,.9),dir(.80,-.05,-.60)),high=g(now.meet.point.clone(),dir(.15,.15,.98),dir(.95,-.1,-.3))
      const o=act.hold(low,high,u,w);if(o&&t>.78)o.visible=false
      bones.Spine2.rotateX(.10*u*w);bones.Head.rotateX(.08*u*w)
    },
    take(t,w){
      const u=bell(t,.05,.6,.85,1.35),low=g(chestPoint(-.045,-.10,.275),dir(.60,.34,.72),dir(.74,-.05,-.62)),high=g(now.meet.point.clone(),dir(-.1,.15,.98),dir(.95,-.1,-.3))
      const o=act.hold(low,high,u,w);if(o&&t<.78)o.visible=false
      bones.Head.rotateX(.10*u*w)
    },
    carry(t,w){
      act.hold(g(chestPoint(-.10,-.12,.26),dir(.35,.25,.9),dir(.80,-.05,-.60)),g(chestPoint(-.10,-.12,.26),dir(.35,.25,.9),dir(.8,-.05,-.6)),0,w)
    },
    load(t,w){act.bear(t,w,onHead(0,.215,.012),()=>place('Right',g(onHead(-.215,.262,.03),dir(.10,.93,.10),dir(1,.05,0)),w,[-1,-.2,.25]))},
    jar(t,w){
      const hip=pos(bones.LeftUpLeg).add(off(.150,.03,.05)),arm=hip.clone().add(off(.135,.175,.07))
      act.bear(t,w,hip,()=>place('Left',g(arm,dir(-.35,-.50,.79),dir(-.93,.05,-.35)),w,[1,-.35,-.75]));bones.Spine1.rotateZ(-.05*w)
    },
    // Up from the ground to where it is borne, and down again; he bends down to it.
    bear(t,w,at,arm){
      const m=now.meet,o=m?.thing,lays=m?.to&&o;if(lays&&!now.out)m.down+=now.dt
      const low=lays?m.to:m?.from,u=lays?1-clamp(m.down/m.span,0,1):now.out?1:clamp((t-.25)/.75,0,1),e=u*u*(3-2*u)
      if(lays)bones.Spine.rotateX(.75*Math.sin(Math.PI*clamp(1-.75*u,0,1)));else if(!now.out&&t<1)bones.Spine.rotateX(.75*Math.sin(Math.PI*clamp(t/1,0,1)))
      if(t>.45||!low)arm();if(!o)return
      if(o.parent!==holder)holder.add(o);o.visible=true
      const p=low?low.clone().lerp(at,e).addScaledVector(dir(0,0,1),.24*Math.sin(Math.PI*e)):at
      o.position.copy(holder.worldToLocal(p));o.scale.setScalar(1/holder.getWorldScale(new V()).x);o.quaternion.copy(holder.getWorldQuaternion(new Q())).invert().multiply(new Q().setFromAxisAngle(Y,facing(m?.turn,lays?1:e)))
    },
    // The kettle in one hand, the glass in the other, tea in a long thread.
    pour(t,w){
      const kettle=prop('kettle'),glass=prop('tea'),u=bell(t,.7,1.5,3.2,3.9),run=bell(t,1.35,1.6,3.05,3.2),pull=.10*bell(t,1.6,2.2,2.6,3.0)
      const at=now.meet.point.clone()
      rest(glass,'Left',clasp('Left',at,Y.clone(),dir(-.75,-.05,-.66),CUP,w,[.5,-1,-.1]))
      const spout=at.clone().add(new V(0,.075+pull,0)),tip=.55*u,ahead=dir(.96,0,.18),turn=new Q().setFromAxisAngle(dir(1,0,0),0)
      // Kettle frame: z along the spout, y up, tipped towards the glass.
      const z=ahead.clone().multiplyScalar(Math.cos(tip)).addScaledVector(Y,-Math.sin(tip)),x=Y.clone().cross(ahead).normalize(),y=z.clone().cross(x)
      const grip=spout.clone().addScaledVector(z,-.225).addScaledVector(y,.12)
      grip.lerp(at.clone().add(off(-.24,.17,0)),1-u)
      const hold={...g(grip,dir(.30,-.15,.94),dir(.05,-1,0)),solid:{is:'rod',r:.0085,axis:z.clone(),along:-.004}}
      place('Right',hold,w,[-.8,-.7,-.2]);hands.Right.take(hold,w)
      kettle.position.copy(holder.worldToLocal(grip.clone()))
      kettle.quaternion.copy(holder.getWorldQuaternion(turn).invert().multiply(new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))))
      kettle.updateWorldMatrix(true,true)
      const from=kettle.localToWorld(new V(0,-.12,.218)),long=Math.max(.01,from.y-at.y+.02)
      kettle.stream.visible=run>.1;kettle.stream.position.copy(kettle.worldToLocal(from.clone()));kettle.stream.quaternion.copy(kettle.getWorldQuaternion(new Q()).invert());kettle.stream.scale.set(1,long,1)
      glass.children[1].scale.y=Math.max(.05,ease(t,1.4,3.1));glass.children[1].position.y=-.034*(1-glass.children[1].scale.y)
      bones.Head.rotateX(.22*w);bones.Spine2.rotateX(.08*w)
    },
    // Both hands busy at a place on the counter: weighing, wrapping, cutting.
    work(t,w){
      if(now.meet.until&&t>now.meet.until&&!now.out)now.out=1e-6
      const p=now.meet.point,s=now.meet.pace||1
      for(const [side,k] of [['Left',1],['Right',-1]]){
        const b=t*3.1*s+(k>0?0:1.7),at=p.clone().add(off(k*(.085+.03*Math.sin(b*.7)),.045+.025*Math.sin(b),.03*Math.cos(b*.9)))
        const way=g(at,dir(-k*.35,-.45,.82),dir(-k*.75,-.55,-.2));place(side,way,w,[k*.8,-1,-.1]);hands[side].close(.35+.2*Math.sin(b),w)
      }
      bones.Head.rotateX(.25*w);bones.Spine2.rotateX(.06*w)
    },
    // From a shelf into the hand.
    fetch(t,w){
      const u=bell(t,.1,.75,1.0,1.65),low=g(chestPoint(-.10,-.12,.26),dir(.35,.25,.9),dir(.80,-.05,-.60)),high=g(now.meet.shelf||chestPoint(-.12,.12,.48),dir(.1,.25,.96),dir(.9,-.2,-.35))
      const o=act.hold(low,high,u,w);if(o)o.visible=t>.85
      bones.Head.rotateX(-.05*u*w)
    },
    // Hand raised towards the brow with a small bow of the head.
    salam(t){
      const w=bell(t,0,.62,1.35,2.2)
      place('Right',g(onHead(-.128,.125,.132),dir(.86,.33,-.34),dir(.12,-.74,-.64)),w,[-1,-.55,.1])
      hands.Right.close(.10,w)
      bones.Head.rotateX(.17*w);bones.Neck.rotateX(.06*w);bones.Spine2.rotateX(.05*w)
    }
  }
  function hide(){free=null;laid.clear();for(const p of Object.values(props))p.visible=false;now?.meet?.thing?.removeFromParent()}
  function start(id,meet=null){
    if(!plans[id])return false
    const on=id==='give'&&now?.id==='carry'?.55:0
    hide();now={id,plan:plans[id],t:plans[id].from,age:on,out:0,meet,dt:1/60};return true
  }
  // Sitting on a bench the hands lie on the thighs, a little above the knees.
  function lap(w){
    for(const [side,s] of [['Left',1],['Right',-1]]){
      const hip=pos(bones[side+'UpLeg']),knee=pos(bones[side+'Leg']),along=knee.clone().sub(hip).normalize()
      const lies={...g(hip.lerp(knee,.72).addScaledVector(dir(s*.10,1,0),.004*size),along.clone().multiplyScalar(.9).addScaledVector(dir(-s,0,0),.34),dir(1,0,0).cross(along).normalize()),
        solid:{is:'rod',r:.070*size,axis:along,along:.004,aside:0,thumb:'side'}}
      place(side,lies,w,[s*.85,-.45,-.55]);hands[side].take(lies,w)
    }
  }
  return {hands,lap,place,grips,taken,
    seat(){if(now)free?.();if(now)for(const [o,[side,g]] of laid)if(o.visible)lean(o,hands[side].seat(g))},
    get puff(){return now?.puff},get time(){return now?.t||0},
    get id(){return now?.id||null},get weight(){return held},get leaving(){return !!now?.out},
    get progress(){return now?clamp((now.t-now.plan.from)/(now.plan.to-now.plan.from),0,1):0},
    start,
    stop(){if(now&&!now.out)now.out=1e-6},
    cancel(){now=null;held=0;hide()},
    // still: 1 while standing or sitting, 0 at a walk. Returns the id finished.
    update(dt,still=1){
      grips.Left=grips.Right=taken.Left=taken.Right=null
      if(!now){held=0;return null}
      const n=now,p=n.plan;n.dt=dt;n.age+=dt
      n.t+=dt
      if(p.loop&&!n.out&&n.t>p.loop[1]-.6){
        // Turn round inside the calm middle of the recording.
        n.swing=(n.swing||0)+dt;n.t=p.loop[1]-.6
      }
      // What he has just been given stays in the hand.
      if(n.t>=p.to-.55&&!n.out&&!n.meet?.then)n.out=1e-6
      if(n.out)n.out+=dt
      const w=ease(n.age,0,.55)*(1-ease(n.out,0,.55));held=w
      if(p.clip){
        const span=p.loop?p.loop[1]-p.loop[0]-.6:0
        const at=n.swing?p.loop[0]+span*(.5+.5*Math.cos(n.swing/span*Math.PI)):n.t
        rig.sample(p.clip,at,pose,p.mirror)
        rig.joints.forEach((b,i)=>{if(rig.upper[i])b.quaternion.slerp(pose[i],w*(p.idle&&rig.names[i].includes(p.idle)?.2:/Arm|Hand|Shoulder/.test(rig.names[i])?1:still*(p.trunk??1))*(n.meet?.7:1))})
      }
      model.updateMatrixWorld(true)
      act[n.id](n.t,w)
      folds.update(w)
      if(n.out>=.55||n.t>=p.to){
        const id=n.id
        hide();now=null;held=0
        const then=p.then||n.meet?.then
        if(then){start(then);if(!p.then)now.age=n.out?.4:.55}
        return id
      }
      return null
    }
  }
}

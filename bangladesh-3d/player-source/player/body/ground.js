// The ground is as hard as a wall. Recorded sitting down, getting up and falling
// was done on another floor by a man of another build: here a foot, a knee or a
// hand would go some way into the road. Whatever comes lower than its flesh
// allows is held up, and the joint above it folds a little more instead.
import {Vector3 as V,Quaternion as Q,MathUtils as M} from 'three'
import {R} from '../rge/physics.js'
import {pos,rot,setRot,reach,folded} from './reach.js'
const UP=new V(0,1,0),{clamp,smoothstep}=M
// Half the thickness of what lies on the ground there.
const HIP=.112,KNEE=.066,ELBOW=.046,WRIST=.03,PALM=.024,TIP=.012,LIFT=.24

export function createGround({rig,bones,model,actor,world,soles}){
  const sides=['Left','Right'],feet=[0,0],knees=[0,0],hands=[0,0],elbows=[0,0],flats=[0,0],walls=[0,0]
  let hip=0,on=0
  const flags=R.QueryFilterFlags.ONLY_FIXED|R.QueryFilterFlags.EXCLUDE_SENSORS
  // Height of the ground under a point; none if the point is beside or inside
  // something taller, which is a wall and not a floor.
  // Whether that was something standing there, not the bare ground; the top of
  // such a thing if it is what holds a foot up.
  let thing=false,edge=null
  function under(p){
    const hit=world.castRay(new R.Ray({x:p.x,y:p.y+LIFT,z:p.z},{x:0,y:-1,z:0}),.8,true,flags,undefined,undefined,actor.body)
    thing=!!hit&&hit.collider.shape.type!==R.ShapeType.TriMesh&&hit.collider.shape.type!==R.ShapeType.HeightField
    return hit&&hit.timeOfImpact>.001?p.y+LIFT-hit.timeOfImpact:null
  }
  const deep=(p,r)=>{const y=under(p);return y===null?0:Math.max(0,y+r-p.y)}
  // Up at once, down again gently.
  const ease=(have,want,dt)=>have+(want-have)*(1-Math.exp(-(want>have?150:10)*dt))
  function sunk(i,F){
    let low=0;edge=null
    const feel=(p,r)=>{const d=deep(p,r);if(d>low){low=d;edge=thing?p.y-r+d:null}}
    for(const p of soles(i))feel(p,.004)
    // The ankle rides over its own bone when the foot lies on its side.
    feel(F,.05)
    return low
  }
  // Squatting on his heels a leg can fold no further: then it is the hips that
  // come up with the foot, or the knee would go through his chest.
  function crowded(i,w){
    const [A,K,F]=['UpLeg','Leg','Foot'].map(n=>pos(bones[sides[i]+n])),least=folded(A.distanceTo(K),K.distanceTo(F))+.012
    F.y+=sunk(i,F)*w
    const flat=Math.hypot(F.x-A.x,F.z-A.z)
    return flat<least&&A.y>F.y-.05?Math.max(0,Math.sqrt(least*least-flat*flat)-(A.y-F.y)):0
  }
  // Something low standing beside him is a floor for his foot only as far as the
  // leg has room to fold: a foot is not put up on it right beside the hip.
  const NEAR=.42
  function held(i,F,A){
    const need=sunk(i,F),top=edge
    if(need<.05||top===null)return need
    const H=pos(bones.Hips);let level=top
    // The floor is the lowest thing close around him: he may hang over the edge himself.
    for(const [x,z] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]]){const y=under(new V(H.x+x,H.y,H.z+z));if(y!==null)level=Math.min(level,y)}
    const above=Math.min(need,top-level)
    if(above<.05)return need
    const flat=Math.hypot(F.x-A.x,F.z-A.z),down=A.y-F.y-need+above,near=Math.min(NEAR,Math.hypot(flat,A.y-F.y))
    return flat>=near?need:need-above+Math.min(above,Math.max(.05,down-Math.sqrt(near*near-flat*flat)))
  }
  function leg(i,dt,w){
    const [a,b,c]=['UpLeg','Leg','Foot'].map(n=>bones[sides[i]+n])
    let q=rot(c);const F=pos(c)
    feet[i]=ease(feet[i],held(i,F,pos(a))*w,dt)
    const goal=F.clone();goal.y+=feet[i]
    // A leg that is nearly straight folds the way its knee points.
    const bow=pos(b).sub(pos(a)).addScaledVector(rig.live(sides[i]+'UpLeg',new V(0,0,1)).normalize(),.08)
    if(feet[i]>1e-4){reach(a,b,c,goal,bow);a.updateMatrixWorld(true);setRot(c,q.slerp(rot(c),.4));c.updateMatrixWorld(true)}
    // The knee goes round the line from hip to ankle until it lies on the ground
    // and not in it; if that is not enough the foot comes in.
    const A=pos(a),K=pos(b),need=deep(K,KNEE)
    let turn=0
    if(need>.001||knees[i]){
      const line=pos(c).sub(A).normalize(),out=K.clone().sub(A).projectOnPlane(line),h=out.length()
      if(h>.04){
        const side=line.clone().cross(out).normalize(),rise=side.y*h,now=out.y
        if(need>.001){
          // Whichever way round is shorter.
          const top=Math.hypot(rise,now),want=clamp((now+need)/Math.max(top,.001),-1,1),phase=Math.atan2(rise,now)
          const spread=Math.acos(want),x=[phase-spread,phase+spread].map(v=>Math.atan2(Math.sin(v),Math.cos(v))).sort((p,q)=>Math.abs(p)-Math.abs(q))[0]
          turn=clamp(x,-.5,.5)
        }
        knees[i]=Math.abs(turn)>Math.abs(knees[i])?ease2(knees[i],turn,46,dt):ease2(knees[i],turn,10,dt)
        if(Math.abs(knees[i])<1e-3&&!turn)knees[i]=0
        if(knees[i]){
          q=rot(c);reach(a,b,c,pos(c),out.applyAxisAngle(line,knees[i]*w));a.updateMatrixWorld(true);setRot(c,q.slerp(rot(c),.6));c.updateMatrixWorld(true)
        }
      }else knees[i]=ease2(knees[i],0,10,dt)
    }
  }
  const ease2=(have,want,k,dt)=>have+(want-have)*(1-Math.exp(-k*dt))
  function arm(i,dt,w){
    const [a,b,c]=['Arm','ForeArm','Hand'].map(n=>bones[sides[i]+n]),W=pos(c)
    let q=rot(c)
    const ahead=UP.clone().applyQuaternion(q),tip=W.clone().addScaledVector(ahead,.165),y=under(tip)
    // First the hand lies down flat, as far as a wrist bends.
    let flat=0
    if(y!==null&&tip.y<y+TIP){
      const from=Math.asin(clamp(ahead.y,-1,1)),to=Math.asin(clamp((y+TIP-W.y)/.165,-1,1))
      flat=clamp(to-from,0,.75)
    }
    flats[i]=ease2(flats[i],flat*w,flat*w>flats[i]?150:10,dt)
    if(flats[i]>1e-3){
      const about=ahead.clone().cross(UP)
      if(about.lengthSq()>1e-4){q=new Q().setFromAxisAngle(about.normalize(),flats[i]).multiply(q);setRot(c,q);c.updateMatrixWorld(true)}
    }
    const now=UP.clone().applyQuaternion(q)
    const low=Math.max(deep(W,WRIST),deep(W.clone().addScaledVector(now,.075),PALM),deep(W.clone().addScaledVector(now,.165),TIP))
    hands[i]=ease(hands[i],low*w,dt)
    // Lying flat the fingers reach further: not into the wall beside him.
    const wall=world.castRay(new R.Ray({x:W.x-now.x*.06,y:W.y+hands[i]+.02,z:W.z-now.z*.06},{x:now.x,y:0,z:now.z}),.245,true,flags,undefined,undefined,actor.body)
    walls[i]=ease(walls[i],wall&&wall.timeOfImpact>.001?(.245-wall.timeOfImpact)*w:0,dt)
    const goal=W.clone().addScaledVector(now,-walls[i]);goal.y=W.y+hands[i]
    const bow=pos(b).sub(pos(a)),e=deep(pos(b),ELBOW)
    elbows[i]=ease(elbows[i],e*w,dt)
    if(hands[i]<1e-4&&elbows[i]<1e-4&&walls[i]<1e-4)return
    bow.y+=elbows[i]*2.5
    reach(a,b,c,goal,bow);a.updateMatrixWorld(true);setRot(c,q);c.updateMatrixWorld(true)
  }
  return {
    get busy(){return on>0},
    forget(){for(const l of [feet,knees,hands,elbows,flats,walls])l.fill(0);hip=on=0},
    // `lie` is whether he sits, lies or gets up.
    update(dt,lie){
      if(!(dt>0))return
      on=clamp(on+(lie?dt/.12:-dt/.3),0,1)
      if(!on)return
      const w=smoothstep(on,0,1)
      // A knee is not swung aside further than a hip likes: he comes up for the rest.
      const knee=Math.max(...sides.map(s=>deep(pos(bones[s+'Leg']),KNEE)))-.09
      // Lying on a shoulder, all of him lies a little higher.
      const shoulder=Math.max(deep(pos(bones.LeftArm),.075),deep(pos(bones.RightArm),.075),deep(pos(bones.Spine2),.1))
      hip=ease2(hip,Math.max(deep(pos(bones.Hips),HIP),.7*shoulder,knee,Math.min(.2,crowded(0,w)),Math.min(.2,crowded(1,w)))*w,18,dt)
      if(hip>1e-4){model.position.y+=hip;model.updateMatrixWorld(true)}
      for(const i of [0,1]){leg(i,dt,w);arm(i,dt,w)}
    }
  }
}

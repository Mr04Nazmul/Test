import { R } from './physics.js'

export function createCharacter(physics, object, {
  feet = {x:0,y:0,z:0}, height = 1.7, radius = .27,
  walk = 1.3, run = 3.8, mass = 68, momentum = null
} = {}) {
  const {world} = physics
  const center = height / 2
  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
    .setTranslation(feet.x,feet.y+center,feet.z))
  let collider = world.createCollider(R.ColliderDesc.capsule(center-radius,radius).setCollisionGroups(0x0004fffd),body)
  const controller = world.createCharacterController(.015)
  controller.enableAutostep(.25,.24,false)
  controller.enableSnapToGround(.22)
  controller.setMaxSlopeClimbAngle(.75)
  controller.setApplyImpulsesToDynamicBodies(true)
  controller.setCharacterMass(mass)
  if(object)physics.bind(body,object)
  const axes = {x:0,z:0,run:false,jump:false}
  let x=0,z=0,y=0,held=false,grounded=false,speed=0,impact=0,hung=0
  return {
    axes,body,controller,momentum,
    // Downward speed at the last touchdown.
    get impact(){return impact},
    get velocity(){return {x,z}},
    get collider(){return collider},
    reset(next,ground=false){
      collider=next
      x=y=z=speed=hung=0;held=false;grounded=ground;momentum?.set(0,0)
      controller.enableSnapToGround(.22)
    },
    get grounded(){return grounded},
    get rise(){return y},
    get speed(){return speed},
    fixedUpdate(dt,speedLimit=Infinity){
      if(momentum){
        const v=momentum.speed
        // Captured footwork sets the pace of a hard stop.
        if(axes.drive!=null&&grounded&&v>.01)momentum.set(momentum.x/v*axes.drive,momentum.z/v*axes.drive)
        else momentum.step(dt,axes.x*speedLimit,axes.z*speedLimit,grounded,speedLimit)
        x=momentum.x;z=momentum.z
      }else{
      const scale=Math.min(speedLimit,axes.run?run:walk)/Math.max(1,Math.hypot(axes.x,axes.z))
      const dx=axes.x*scale-x,dz=axes.z*scale-z
      const change=Math.min(1,dt*(grounded?10:3)/Math.max(.0001,Math.hypot(dx,dz)))
      x+=dx*change;z+=dz*change
      }
      if((grounded||axes.grace)&&axes.jump&&!held){grounded=false;y=axes.leap||4.3;controller.disableSnapToGround()}
      held=axes.jump
      y=grounded?-.15:Math.max(-20,y-9.81*dt)
      // Round what lies on the ground and has no body of its own (labour.js).
      const go={x:x*dt,y:y*dt,z:z*dt};this.aside?.(go)
      controller.computeColliderMovement(collider,go,R.QueryFilterFlags.EXCLUDE_SENSORS,0x0004fffd,this.free)
      const move=controller.computedMovement(),p=body.translation()
      const vertical=y
      grounded=controller.computedGrounded()&&y<=0
      // Caught between a slope and something that stands on it he goes no further
      // down: that is standing, not falling for as long as it lasts.
      hung=!grounded&&y<-.1&&move.y>y*dt*.3?hung+dt:0
      if(hung>.04){grounded=true;hung=.04}
      if(grounded){if(y<-.5)impact=-y;y=0;controller.enableSnapToGround(.22)}
      else if(y>0&&move.y<y*dt*.5)y=0
      body.setNextKinematicTranslation({x:p.x+move.x,y:p.y+move.y,z:p.z+move.z})
      speed=Math.hypot(move.x,move.z)/dt
      const lost=momentum&&grounded?momentum.absorb(move.x/dt,move.z/dt):0
      return {d:move,vertical,ground:grounded,lost}
    },
    dispose(){
      world.removeCharacterController(controller)
      physics.remove(body)
    }
  }
}

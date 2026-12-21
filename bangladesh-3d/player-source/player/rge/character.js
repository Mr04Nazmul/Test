import { R } from './physics.js'

export function createCharacter(physics, object, {
  feet = {x:0,y:0,z:0}, height = 1.7, radius = .27,
  walk = 1.3, run = 3.8, mass = 68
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
  let x=0,z=0,y=0,held=false,grounded=false,speed=0
  return {
    axes,body,controller,
    get collider(){return collider},
    reset(next,ground=false){
      collider=next
      x=y=z=speed=0;held=false;grounded=ground
      controller.enableSnapToGround(.22)
    },
    get grounded(){return grounded},
    get speed(){return speed},
    fixedUpdate(dt,speedLimit=Infinity){
      const scale=Math.min(speedLimit,axes.run?run:walk)/Math.max(1,Math.hypot(axes.x,axes.z))
      const dx=axes.x*scale-x,dz=axes.z*scale-z
      const change=Math.min(1,dt*(grounded?10:3)/Math.max(.0001,Math.hypot(dx,dz)))
      x+=dx*change;z+=dz*change
      if((grounded||axes.grace)&&axes.jump&&!held){grounded=false;y=4.3;controller.disableSnapToGround()}
      held=axes.jump
      y=grounded?-.15:Math.max(-20,y-9.81*dt)
      controller.computeColliderMovement(collider,{x:x*dt,y:y*dt,z:z*dt},R.QueryFilterFlags.EXCLUDE_SENSORS,0x0004fffd)
      const move=controller.computedMovement(),p=body.translation()
      const vertical=y
      grounded=controller.computedGrounded()&&y<=0
      if(grounded){y=0;controller.enableSnapToGround(.22)}
      else if(y>0&&move.y<y*dt*.5)y=0
      body.setNextKinematicTranslation({x:p.x+move.x,y:p.y+move.y,z:p.z+move.z})
      speed=Math.hypot(move.x,move.z)/dt
      return {d:move,vertical,ground:grounded}
    },
    dispose(){
      world.removeCharacterController(controller)
      physics.remove(body)
    }
  }
}

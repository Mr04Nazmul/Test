import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion } from "three";
// Wheel coordinates and loaded radius measured from the GLBs, SI units.
const spec = {
  patrol:[1540,1.34,.79,22,.92,2.31],
  roadster: [18, 0.53, 0, 8.25, 0.24, 0.96],
  rickshaw: [72, 1.28, 0.62, 6.2, 0.66, 1.42],
  van: [62, 1.02, 0.62, 5.3, 0.66, 1.53],
  handcart: [34, 0, 0.62, 1.76, 0.66, 1.16],
};
const surfaces = {
  asphalt: [0.85, 0.013],
  concrete: [0.81, 0.017],
  brick: [0.66, 0.023],
  grass: [0.49, 0.054],
  // The village roads: earth trodden and driven hard.
  road: [0.68, 0.021],
  soil: [0.47, 0.049],
  mud: [0.34, 0.083],
  sand: [0.36, 0.12],
  wood: [0.56, 0.027],
};
const clamp = (a, b) => Math.max(-b, Math.min(a, b));
const up = new V(0, 1, 0);
// The wheels stand on the ground, not on somebody lying or standing there.
const people = new Set([0x2, 0x4, 0x10]), bare = (c) => !people.has(c.collisionGroups() >>> 16) && c.solverGroups() >>> 16 !== 0x10;
export function running(
  world,
  id,
  origin,
  yaw = 0,
  material = () => "asphalt",
) {
  const [empty, rear, track, top, width, halfLength] = spec[id],
    cart = id === "handcart";
  const patrol=id==="patrol"
  const wheels = track
    ? [
        [-track, -rear, "RearR"],
        [track, -rear, "RearL"],
      ]
    : [[0, -rear, "Rear"]];
  if(patrol) wheels.push([-.79,1.34,"FrontR"],[.79,1.34,"FrontL"])
  else if (!cart) wheels.push([0, 0.55, "Front"]);
  const axles = wheels.map(([x, z, name]) => ({
    x,
    z,
    name,
    spin: 0,
    ground: false,
    y: 0.35,
  }));
  const q = new Quaternion().setFromAxisAngle(up, yaw);
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...origin)
      .setRotation(q)
      .setCcdEnabled(true)
      .setAngularDamping(1.1),
  );
  const center = cart || patrol ? 0 : (0.55 - rear) * 0.5;
  const shell = world.createCollider(
    R.ColliderDesc.cuboid(cart||patrol ? width : 0.14, 0.175, halfLength * (patrol?1:.83))
      .setTranslation(0, cart ? 0.61 : 0.51, center)
      .setMass(empty)
      .setFriction(0.42),
    body,
  );
  if(patrol)world.createCollider(R.ColliderDesc.cuboid(.85,.58,1.19).setTranslation(0,1.22,-.24).setMass(0),body)
  if (track && !cart && !patrol)
    world.createCollider(
      // The bed of the van is as long and as high as one sees it.
      (id === "van" ? R.ColliderDesc.cuboid(0.65, 0.275, 0.66).setTranslation(0, 0.555, -1.06) : R.ColliderDesc.cuboid(0.65, 0.26, 0.51)
        .setTranslation(0, 0.55, -rear))
        .setMass(0),
      body,
    );
  // Envelope around the passenger hood and load deck.
  if (id === "rickshaw")
    world.createCollider(
      R.ColliderDesc.cuboid(0.51, 0.535, 0.37)
        .setTranslation(0, 1.23, -1.13)
        .setMass(0),
      body,
    );
  if (!cart)
    world.createCollider(
      R.ColliderDesc.cuboid(0.18, 0.198, 0.47)
        .setTranslation(0, 0.91, 0.12)
        .setMass(0),
      body,
    );
  // Front tyre and the two rear outer faces stop on wall contact even
  // when the narrow cycle frame would otherwise clear a corner.
  if (!cart)
    world.createCollider(
      R.ColliderDesc.cuboid(0.048, 0.135, 0.35)
        .setTranslation(0, 0.35, 0.55)
        .setMass(0),
      body,
    );
  if (!track)
    world.createCollider(
      R.ColliderDesc.cuboid(0.05, 0.135, 0.35)
        .setTranslation(0, 0.35, -rear)
        .setMass(0),
      body,
    );
  const handles = cart
    ? world.createCollider(
        R.ColliderDesc.cuboid(0.324, 0.026, 0.396)
          .setTranslation(0, 0.72, -1.15)
          .setMass(0),
        body,
      )
    : null;
  let mass = empty,
    steer = 0,
    crank = 0,
    hold = 0.68,
    climb = 0, // what held it back on its way up, in the step before
    speed = 0;
  function load(kg) {
    if (!Number.isFinite(kg) || kg < 0 || kg > 200)
      throw Error("Invalid ballast");
    mass = empty + kg;
    const h = 0.175 ** 2,
      l = (halfLength * 0.83) ** 2,
      b = width ** 2;
    shell.setMassProperties(
      mass,
      new V(),
      new V(l + h, l + b, b + h).multiplyScalar(mass / 3),
      new Quaternion(),
    );
    body.recomputeMassPropertiesFromColliders();
    body.wakeUp();
  }
  load(0);
  function step(
    dt,
    {
      walking = false,
      power = 0,
      turn = 0,
      brake = 0,
      wet = false,
      held = false,
      // Pushed backwards with the feet on the ground.
      foot = 0,
    } = {},
  ) {
    const rot = new Quaternion().copy(body.rotation()),
      p = new V().copy(body.translation());
    const axis = new V(0, 0, 1).applyQuaternion(rot),
      normal = up.clone().applyQuaternion(rot);
    const v = new V().copy(body.linvel()),
      omega = new V().copy(body.angvel());
    speed = v.dot(axis);
    // Bound target lateral acceleration on fast turns.
    // On pedals he leans or sits it out and goes round no faster than the ground
    // and three narrow wheels allow.
    const side=patrol?4.1:cart?9:Math.min(track?3:4.4,hold*9.81*.72)
    const lock=Math.min(.53,Math.atan(side*(rear+.55)/Math.max(1,speed*speed)))
    steer += clamp(clamp(turn, 1) * lock - steer, dt * (Math.abs(turn) * lock < Math.abs(steer) || turn * steer < 0 ? 3.4 : patrol ? 2.5 : 1.85));
    // Water over the hubs holds it back harder the deeper it is. Below that it
    // rolls no further down the bank.
    const deep = -p.y,
      downhill = new V();
    if (deep > 0.12) {
      const k = Math.exp(-dt * 9 * Math.min(1, (deep - 0.12) / 0.55));
      body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
      v.x *= k;
      v.z *= k;
    }
    let contacts = 0,
      grips = 0,
      rise = 0;
    for (const w of axles) {
      const start = new V(w.x, 0.63, w.z).applyQuaternion(rot).add(p);
      const hit = world.castRayAndGetNormal(
        new R.Ray(start, normal.clone().negate()),
        0.702,
        true,
        undefined,
        undefined,
        undefined,
        body,
        bare,
      );
      w.ground = !!hit && hit.normal.y > 0.45 && normal.y > 0.32;
      w.y = w.ground ? clamp(0.63 - hit.timeOfImpact, 0.085) + 0.35 : 0.278;
      if (!w.ground) continue;
      contacts++;
      downhill.add(new V(hit.normal.x, 0, hit.normal.z));
      const n = new V().copy(hit.normal),
        a = start.addScaledVector(normal, -hit.timeOfImpact);
      const velocity = omega.clone().cross(a.clone().sub(new V().copy(body.worldCom()))).add(v);
      const forward = axis
        .clone()
        .applyAxisAngle(normal, w.name.startsWith("Front") ? steer : 0)
        .projectOnPlane(n)
        .normalize();
      const side = n.clone().cross(forward),
        long = velocity.dot(forward);
      const supported =
        mass *
        (patrol?.25:cart ? 0.5 : w.name === "Front" ? 0.5 : 0.5 / (wheels.length - 1));
      const spring =
        Math.max(
          0,
          Math.min(
            45,
            9.81 + 370 * (0.63 - hit.timeOfImpact) - 26 * velocity.dot(n),
          ),
        ) * supported;
      const [mu, roll] = surfaces[material(hit.collider)] || surfaces.soil;
      const traction = spring * mu * (wet ? 0.63 : 1);
      grips += mu * (wet ? 0.63 : 1);
      let drive, resistance;
      if (patrol) {
        const motor=clamp(power,1)
        const demand=Math.min(3.25,Math.max(0,(Math.abs(motor)*top-Math.abs(speed))*2))
        drive=Math.sign(motor)*mass*(demand+Math.max(0,9.81*forward.y)+roll*9.81)/4
        const decel=Math.max(0,(Math.abs(speed)-top)*6,clamp(brake,1)*8)
        resistance=clamp(long*16,1)*(roll*spring+long*long*.018+supported*Math.min(decel,Math.abs(long)/dt))
      } else {
        const motor = cart ? clamp(power, 1) : Math.max(0, clamp(power, 1));
        const push =
          (walking
            ? 98
            : cart
              ? 128
              : // Pulling away, the rider puts his weight into it only bit by bit.
                Math.min(202, 450 / Math.max(1, Math.abs(speed))) *
                (0.67 + 0.33 * Math.min(1, Math.abs(speed) / 4.2) ** 3)) *
          motor *
          Math.max(0, 1 - (Math.abs(speed) / (walking ? 1.42 : top)) ** 4);
        drive = w.name === "Front" ? 0 : (push - foot * 150 * Math.max(0, 1 - (Math.min(0, speed) / 1.1) ** 2)) / (track ? 2 : 1);
        // Three wheels parked on the grass of the verge: he stands on the pedals to
        // get them on to the road. Faster than a walk that does not help.
        if (track && !cart && !walking && drive > 0)
          drive += 1.5 * Math.max(0, roll - 0.021) * spring * 0.9 * motor * Math.max(0, 1 - (speed / 3.4) ** 2)
            // The edge of the road is a hand high and steep: slowly, with all his weight.
            + 0.45 * climb * motor * Math.max(0, 1 - (speed / 2) ** 2);
        if (track) rise += spring * Math.max(0, forward.y);
        resistance =
          clamp(long * 16, 1) *
            (roll * spring +
              clamp(brake, 1) * supported * 6 * Math.min(1, Math.abs(long) * 4)) +
          long * Math.abs(long) * 0.18;
      }
      const tyre = forward
        .multiplyScalar(drive - resistance)
        .addScaledVector(side, -velocity.dot(side) * supported * 15)
        .clampLength(0, traction);
      if (!track) {
        // On two wheels the balance is kept separately. Acting at the ground,
        // this force rocked the light frame harder than it steadied it, and a
        // standing cycle crept away sideways.
        const hold = side.clone().multiplyScalar(tyre.dot(side));
        tyre.sub(hold);
        const high = new V().copy(body.worldCom()).sub(a).dot(normal);
        body.applyImpulseAtPoint(hold.multiplyScalar(dt), a.clone().addScaledVector(normal, high), true);
      }
      body.applyImpulseAtPoint(
        tyre.addScaledVector(n, spring).multiplyScalar(dt),
        a,
        true,
      );
      w.spin += (long * dt) / 0.35;
    }
    climb = rise;
    if (contacts) hold = grips / contacts;
    // On its side in the mud it stays where it is.
    if (deep > 0.62 && !contacts) {
      const go = body.linvel(),
        k = Math.exp(-dt * 14);
      body.setLinvel({ x: go.x * k, y: Math.max(-0.6, go.y), z: go.z * k }, true);
    }
    if (deep > 0.62 && downhill.lengthSq() > 1e-4) {
      const go = new V().copy(body.linvel()),
        on = go.dot(downhill.normalize());
      if (on > 0) body.setLinvel(go.addScaledVector(downhill, -on), true);
    }
    if (!cart && !walking && power > 0 && contacts)
      crank += (Math.max(0, speed) * dt) / (0.35 * 2.07);
    if (contacts && normal.y > 0.45) {
      const local = omega.applyQuaternion(rot.clone().invert());
      // Handle support and a bicycle balance assist. Trikes can roll freely.
      const torque = new V();
      if (cart) {
        const pitch = Math.asin(clamp(-axis.y, 1));
        torque.x =
          mass * clamp(((held ? 0.135 : 0) - pitch) * 44 - local.x * 7, 12);
        if (held) torque.y = mass * clamp(steer * 3 - local.y * 1.55, 2.5);
      }
      if (!track) {
        const lean = Math.atan2(
          speed * speed * Math.tan(steer),
          9.81 * (rear + 0.55),
        );
        torque.z =
          mass *
          clamp(
            (-new V(1, 0, 0).applyQuaternion(rot).y - clamp(lean, 0.38)) * 25 -
              local.z * 1.32,
            12,
          );
      }
      body.applyTorqueImpulse(
        torque.applyQuaternion(rot).multiplyScalar(dt),
        true,
      );
    }
    return contacts;
  }
  function sync(model) {
    model.position.copy(body.translation());
    model.quaternion.copy(body.rotation());
    for (const w of axles) {
      const o = model.getObjectByName(w.name);
      o.position.y = w.name === "Front" ? w.y - 0.35 : w.y;
      o.rotation.x = w.spin;
    }
    if (!cart) {
      model.getObjectByName("Fork").rotation.y = steer;
      model.getObjectByName("Crank").rotation.x = crank;
      for (const n of ["PedalL", "PedalR"])
        model.getObjectByName(n).rotation.x = -crank;
    }
  }
  return {
    body,
    handles,
    axles,
    load,
    step,
    sync,
    get limit(){return top},
    get steer(){return steer},
    get speed() {
      return speed;
    },
    get crank() {
      return crank;
    },
    // Turned backwards or forwards by a foot, the wheel running free.
    set crank(a) {
      crank = a;
    },
  };
}

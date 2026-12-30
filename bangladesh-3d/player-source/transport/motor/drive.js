// Motor vehicles on their own wheels: engine, clutch and gears, springs, brakes
// and tyres that let go when more is asked of them than the ground can give.
// SI units. The same calls as ../running.js, so either can stand under a model.
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion as Q } from "three";
const up = new V(0, 1, 0);
const bound = (a, b) => Math.max(-b, Math.min(a, b));
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

// Grip and rolling resistance of rubber tyres.
const surfaces = {
  asphalt: [0.9, 0.013], concrete: [0.9, 0.015], brick: [0.84, 0.02],
  grass: [0.62, 0.045], road: [0.84, 0.02], soil: [0.66, 0.04],
  mud: [0.42, 0.075], sand: [0.46, 0.1], wood: [0.7, 0.024],
};
// torque: [rpm, Nm]. gears include the final drive. com: [up, forward].
// brakes: greatest deceleration asked for (g), share of the front wheels.
// turn: greatest steering angle, sideways acceleration the driver allows himself.
const bike = {
  wheels: 2, width: 0.32, height: 1, lock: 0.62, sag: 0.062, damp: 0.42, brakes: [0.82, 0.68], hold: 0.62, drag: 0.32,
  boxes: [[0.15, 0.26, 0.6, 0, 0.56, -0.05], [0.33, 0.04, 0.06, 0, 0.98, 0.36], [0.2, 0.03, 0.05, 0, 0.36, -0.05]],
};
// How uneven the ground is, in metres, always the same at the same place.
const rough_ = { road: 0.0022, soil: 0.0045, grass: 0.006, mud: 0.005, sand: 0.004, brick: 0.0015 };
const uneven = (x, z) => 0.6 * Math.sin(x * 1.9 + z * 0.8) * Math.sin(z * 2.3 - x * 0.7) + 0.4 * Math.sin(x * 4.1 - z * 3.3);
const makes = {
  commuter: { ...bike, mass: 121, com: [0.56, 0.02], front: 0.635, rear: -0.635, r: 0.3, turn: 6.6, limit: 30, pep: 1.45,
    idle: 1350, red: 8800, torque: [[1300, 7], [3500, 9.4], [6000, 10.8], [7500, 10], [8800, 7.5]], gears: [29.5, 18.2, 13.2, 10.4], shift: 0.24 },
  naked: { ...bike, mass: 142, com: [0.55, 0.02], front: 0.675, rear: -0.675, r: 0.3, turn: 7.2, limit: 34, pep: 1.5,
    idle: 1400, red: 9800, torque: [[1400, 9.5], [4000, 12.6], [7000, 14.4], [8500, 13.6], [9800, 10]], gears: [31, 20.2, 14.9, 12, 10.1], shift: 0.2 },
  sport: { ...bike, mass: 144, com: [0.55, 0.04], front: 0.665, rear: -0.665, r: 0.3, turn: 7.8, limit: 39, pep: 1.6, brakes: [0.88, 0.7],
    idle: 1450, red: 11200, torque: [[1400, 9], [4500, 12.4], [8500, 14.8], [10000, 13.8], [11200, 10.5]], gears: [34, 22.6, 16.9, 13.8, 11.7, 10.2], shift: 0.16 },
  cng: { side: 0.98, at: 0.36, wheels: 3, mass: 405, com: [0.47, -0.3], front: 1.05, rear: -0.95, track: 0.555, r: 0.205, width: 1.24, height: 1.5,
    lock: 0.62, turn: 5, limit: 19, pep: 1.5, slides: 0.8, sag: 0.07, damp: 0.4, roll: 0.5, brakes: [0.58, 0.3], hold: 0.55, drag: 0.75, reverse: 24,
    idle: 1250, red: 5600, torque: [[1200, 13], [2500, 16.5], [3800, 17.6], [5000, 15], [5600, 11]], gears: [23.5, 14.2, 9.4, 6.6], shift: 0.32,
    boxes: [[0.6, 0.27, 1.2, 0, 0.52, -0.05], [0.56, 0.42, 0.92, 0, 1.24, -0.4]] },
  pickup: { wheels: 4, mass: 1890, com: [0.62, -0.06], front: 1.34, rear: -1.75, track: 0.79, r: 0.385, width: 1.8, height: 1.4,
    lock: 0.6, turn: 7.2, limit: 34, pep: 1.45, slides: 1, sag: 0.095, damp: 0.38, roll: 0.75, brakes: [0.88, 0.62], hold: 0.7, drag: 0.8, reverse: 15.2,
    idle: 800, red: 4300, torque: [[800, 190], [1600, 310], [2200, 325], [3400, 285], [4300, 190]], gears: [15.2, 8.7, 5.4, 3.75, 3.1], shift: 0.34,
    boxes: [[0.91, 0.37, 2.72, 0, 0.75, -0.29], [0.8, 0.36, 1.13, 0, 1.5, -0.27]] },
  // The car of a well-to-do family: the same frame, a stronger engine, softer springs.
  family: { wheels: 4, mass: 1780, com: [0.58, -0.1], front: 1.34, rear: -1.75, track: 0.79, r: 0.385, width: 1.8, height: 1.4,
    lock: 0.62, turn: 7.8, limit: 40, pep: 1.6, slides: 1, sag: 0.105, damp: 0.42, roll: 0.85, brakes: [0.92, 0.62], hold: 0.7, drag: 0.72, reverse: 15.2,
    idle: 750, red: 5600, torque: [[750, 190], [1600, 290], [2600, 330], [4200, 310], [5600, 215]], gears: [14.2, 8.6, 5.7, 4.1, 3.2], shift: 0.2,
    boxes: [[0.9, 0.37, 2.7, 0, 0.75, -0.3], [0.78, 0.36, 1.7, 0, 1.5, -1.05]] },
  // Battery rickshaws: a motor on the axle, one gear, all of its pull at once.
  easybike: { side: 0.96, at: 0.42, wheels: 3, mass: 340, com: [0.42, -0.24], front: 1.03, rear: -0.93, track: 0.51, r: 0.26, width: 1.3, height: 1.5, electric: true,
    lock: 0.62, turn: 4.6, limit: 14, pep: 1, slides: 0.7, sag: 0.07, damp: 0.42, roll: 0.6, brakes: [0.6, 0.32], hold: 0.55, drag: 0.8, reverse: 9,
    idle: 0, red: 6000, torque: [[0, 38], [2200, 38], [4200, 25], [6000, 13]], gears: [9.4], shift: 0.05,
    boxes: [[0.64, 0.25, 1.3, 0, 0.5, -0.05], [0.6, 0.45, 1.0, 0, 1.35, -0.3]] },
  porag: { side: 0.9, at: 0.28, wheels: 3, mass: 225, com: [0.4, -0.2], front: 0.93, rear: -0.79, track: 0.48, r: 0.23, width: 1.15, height: 1.3, electric: true,
    lock: 0.64, turn: 4.6, limit: 12.5, pep: 1, slides: 0.7, sag: 0.065, damp: 0.42, roll: 0.6, brakes: [0.6, 0.32], hold: 0.55, drag: 0.6, reverse: 9,
    idle: 0, red: 6000, torque: [[0, 25], [2200, 25], [4200, 17], [6000, 9]], gears: [9.4], shift: 0.05,
    boxes: [[0.55, 0.24, 1.08, 0, 0.47, -0.05], [0.5, 0.42, 0.42, 0, 1.3, -0.72]] },
  // Forty-five horses at a walk or a trot; the tiller behind it lifted on the road.
  tractor: { side: 1.02, at: 0.4, wheels: 4, mass: 1950, com: [0.68, -0.2], front: 1.31, rear: -0.67, track: 0.72, r: 0.735, rf: 0.435, width: 1.7, height: 1.5,
    lock: 0.72, turn: 4.4, limit: 11.5, pep: 1.15, sag: 0.05, damp: 0.5, roll: 0.7, brakes: [0.7, 0.45], hold: 0.6, drag: 1.4, reverse: 52, wheel: 1.7,
    idle: 700, red: 2400, torque: [[600, 150], [1300, 195], [1900, 175], [2400, 120]], gears: [58, 34, 21, 14.6], shift: 0.35,
    boxes: [[0.42, 0.42, 1.35, 0, 0.95, 0.55], [0.86, 0.5, 0.75, 0, 0.98, -0.7], [0.62, 0.5, 0.7, 0, 1.9, -0.4], [0.75, 0.32, 0.36, 0, 0.72, -2.0]] },
};
// The wheels stand on the ground, not on somebody lying or standing there.
const people = new Set([0x2, 0x4, 0x10]), bare = (c) => !people.has(c.collisionGroups() >>> 16) && c.solverGroups() >>> 16 !== 0x10;
export const motors = Object.keys(makes);
export const isMotor = (id) => id in makes;
export const make = (id) => makes[id];

export function driving(world, id, origin, yaw = 0, material = () => "asphalt") {
  const m = makes[id], two = m.wheels === 2, base = m.front - m.rear, [high, mid] = m.com;
  const share = (mid - m.rear) / base; // of the weight on the front axle, standing
  const pair = (z, name) => [[m.track, z, name + "L"], [-m.track, z, name + "R"]];
  const axles = (two ? [[0, m.front, "Front"], [0, m.rear, "Rear"]]
    : m.wheels === 3 ? [[0, m.front, "Front"], ...pair(m.rear, "Rear")]
    : [...pair(m.front, "Front"), ...pair(m.rear, "Rear")])
    .map(([x, z, name]) => ({ x, z, name, spin: 0, rate: 0, r: z > 0 ? m.rf || m.r : m.r, y: z > 0 ? m.rf || m.r : m.r, ground: false, slide: 0, front: z > 0, load: 0 }));
  const fronts = axles.filter((w) => w.front).length, rears = axles.length - fronts;
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...origin)
    .setRotation(new Q().setFromAxisAngle(up, yaw)).setCcdEnabled(true).setAngularDamping(0.25));
  const hull = m.boxes.map(([w, h, l, x, y, z]) => world.createCollider(
    R.ColliderDesc.cuboid(w, h, l).setTranslation(x, y, z).setMass(0).setFriction(0.1).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(0.12), body));
  if (two) for (const w of axles) world.createCollider(R.ColliderDesc.cuboid(0.045, 0.13, 0.27).setTranslation(0, 0.34, w.z).setMass(0).setFriction(0.45), body);

  let mass = m.mass, steer = 0, speed = 0, rpm = 0, gear = 1, shifting = 0, since = 9, brakes = 0, lost = false, over = 0, mu = 0.85,
    throttle = 0, skid = 0, stand = two ? 1 : 0, running = false, spinUp = 0,
    // How far the tail is out and kept there, 0 to 1; how sound it still is; which way a bent wheel pulls.
    drift = 0, whole = 1, pull_ = 0;
  const inertia = new V();
  function load(kg) {
    if (!Number.isFinite(kg) || kg < 0 || kg > 900) throw Error("Invalid load");
    mass = m.mass + kg;
    // A rider sits above the middle of a light machine and raises it.
    const h = high + (kg / mass) * (two ? 0.36 : m.wheels === 3 ? 0.3 : 0.2), l = base + 0.55, [, , , x, y, z] = m.boxes[0];
    inertia.set(m.height ** 2 + l * l, m.width ** 2 + l * l, m.width ** 2 + m.height ** 2).multiplyScalar(mass / 12);
    hull[0].setMassProperties(mass, new V(-x, h - y, mid - z), inertia, new Q());
    body.recomputeMassPropertiesFromColliders();
    body.wakeUp();
  }
  load(0);

  const pull = (n) => {
    const t = m.torque;
    if (n <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) if (n <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (n - t[i - 1][0]) / (t[i][0] - t[i - 1][0]));
    return 0;
  };
  // Force at the driven wheels, forward positive.
  function engine(dt, gas, back, rate) {
    since += dt;
    shifting = Math.max(0, shifting - dt);
    const ratioOf = (g) => (g < 0 ? m.reverse : m.gears[g - 1]);
    if (back) gear = -1;
    else if (gear < 0) gear = 1;
    const at = (g) => Math.abs(rate) * ratioOf(g) * 9.549;
    if (gear > 0 && !shifting && since > 0.55) {
      const u = lerp(0.42, 0.9, gas) * m.red, d = lerp(0.2, 0.44, gas) * m.red;
      let to = gear;
      if (gear < m.gears.length && at(gear) > u) to++;
      else if (gear > 1 && at(gear) < d && at(gear - 1) < 0.86 * m.red && at(gear - 1) < u * 0.96) to--;
      if (to !== gear) { gear = to; shifting = m.shift; since = 0; }
    }
    const ratio = ratioOf(gear), turned = at(gear);
    // The clutch slips until the wheels have caught up with the engine.
    const bite = m.idle + (0.36 * m.red - m.idle) * gas;
    const goal = shifting ? Math.max(m.idle, turned * 0.92) : Math.max(turned, bite) + spinUp;
    rpm += (Math.min(goal, m.red * 1.02) - rpm) * (1 - Math.exp(-dt * 14));
    if (shifting) return 0;
    const fade = lerp(1, 0, (Math.abs(speed) - (back ? 4.6 : m.limit * lerp(0.5, 1, whole * 1.4)) + 1.2) / 1.2);
    const force = gas * fade * pull(Math.max(turned, bite)) * (turned > m.red ? 0 : 1);
    const drag = turned > m.idle * 0.9 ? (1 - gas) * 0.17 * pull(0.6 * m.red) * lerp(0.4, 1.3, turned / m.red) : 0;
    const way = back ? -1 : 1;
    return ((force * 0.88 * (m.pep || 1) * lerp(0.55, 1, whole * 1.3) * way - drag * Math.sign(rate)) * ratio) / m.r;
  }

  // power -1..1 (below 0 only backs up), turn 1 = left, brake 0..1, hand: the rear wheels alone.
  // walking: led by hand, engine off.
  const gasOf = (p) => Math.abs(p);
  function step(dt, { power = 0, turn = 0, brake = 0, hand = 0, wet = false, walking = false } = {}) {
    const rot = new Q().copy(body.rotation()), p = new V().copy(body.translation()), com = new V().copy(body.worldCom());
    const dir = (x, y, z) => new V(x, y, z).applyQuaternion(rot);
    const axis = dir(0, 0, 1), normal = dir(0, 1, 0), left = dir(1, 0, 0);
    const v = new V().copy(body.linvel()), omega = new V().copy(body.angvel());
    speed = v.dot(axis);
    const local = omega.clone().applyQuaternion(rot.clone().invert());
    const lean = -Math.asin(bound(left.y, 1)), fast = Math.abs(speed);
    if (two) {
      if (normal.y < 0.62) lost = true;
      else if (lost && normal.y > 0.95 && fast < 3) lost = false, (over = 0);
    }
    const able = lost ? 0 : 1;
    // He turns no harder than the ground will bear.
    const beta = Math.atan2(v.dot(left), fast + 0.5) * (speed < 0 ? -1 : 1); // how far it goes sideways
    if (hand > 0.3 && fast > 4.5 && m.slides) drift = Math.min(1, drift + dt * 6);
    else drift = Math.max(0, drift - dt * (Math.abs(beta) > 0.13 && gasOf(power) > 0.2 && fast > 4 && Math.abs(turn) > 0.15 ? 0.35 : 2.4));
    const lock = Math.min(m.lock, Math.atan((base * m.turn * Math.min(1, mu / 0.8)) / Math.max(1, speed * speed)) + drift * 0.3);
    // Quick when it creeps, calm when it flies; and it comes back to straight sooner than it leaves it.
    const goal_ = bound(bound(turn, 1) * lock + pull_ * (1 - whole) * 0.05, m.lock), home = Math.abs(goal_) < Math.abs(steer) || goal_ * steer < 0;
    const need = goal_ - steer, rate_ = lerp(two ? 3.2 : 2.9, 1.1, fast / 26) * (home ? 1.7 : 1);
    steer += bound(need * Math.min(1, dt * 14), dt * rate_);
    brakes += bound(Math.min(1, Math.max(0, brake)) - brakes, dt * (brake > brakes ? 6.5 : 10));
    const gas = Math.abs(bound(power, 1)) * able * (brake > 0.05 ? 0 : 1), back = power < 0 && speed < 0.6;
    throttle += (gas - throttle) * (1 - Math.exp(-dt * 9));

    const deep = -p.y, downhill = new V();
    if (deep > 0.12) {
      const k = Math.exp(-dt * 7 * Math.min(1, (deep - 0.12) / 0.55));
      body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
      v.x *= k; v.z *= k;
    }

    // Springs first: the weight on each wheel decides what its tyre can do.
    const reach = 0.36, ks = 9.81 / m.sag, cs = 2 * m.damp * Math.sqrt(ks);
    let contacts = 0;
    for (const w of axles) {
      const from = new V(w.x, w.r + reach, w.z).applyQuaternion(rot).add(p);
      const hit = world.castRayAndGetNormal(new R.Ray(from, normal.clone().negate()), w.r + reach + m.sag, true, undefined, undefined, undefined, body, bare);
      w.ground = !!hit && hit.normal.y > 0.45 && normal.y > 0.35;
      w.part = mass * (w.front ? share / fronts : (1 - share) / rears);
      if (!w.ground) { w.press = -m.sag; w.y = w.r - m.sag; w.load = 0; continue; }
      contacts++;
      w.n = new V().copy(hit.normal);
      downhill.add(new V(hit.normal.x, 0, hit.normal.z));
      w.a = from.addScaledVector(normal, -hit.timeOfImpact);
      w.u = omega.clone().cross(w.a.clone().sub(com)).add(v);
      const under = material(hit.collider);
      w.press = w.r + reach - hit.timeOfImpact + (rough_[under] || 0) * uneven(w.a.x, w.a.z);
      w.y = w.r + Math.min(w.press, 0.1);
      w.kind = surfaces[under] || surfaces.soil;
    }
    for (const w of axles) if (w.ground) {
      const twin = m.roll && w.x ? axles.find((o) => o !== w && o.front === w.front && o.x) : null;
      const bar = twin ? m.roll * ks * (w.press - twin.press) * 0.5 : 0;
      const stop = Math.max(0, w.press - 0.075) * ks * 5;
      w.load = Math.max(0, Math.min(5 * 9.81, 9.81 + ks * w.press + bar + stop - cs * w.u.dot(w.n))) * w.part;
    }
    const driven = axles.filter((w) => !w.front);
    const wheelRate = driven.reduce((a, w) => a + (w.ground ? w.u.dot(axis) / m.r : w.rate), 0) / driven.length;
    // Backing a motorcycle out is done with the feet.
    let push = 0;
    if (walking) { rpm = 0; push = Math.max(0, power) * mass * Math.max(0, 1.3 - fast) * 1.4; }
    else if (two && back) push = -mass * Math.max(0, 0.8 + speed) * 1.6 * gas;
    else if (running) push = engine(dt, gas, back, wheelRate);
    else rpm += (0 - rpm) * (1 - Math.exp(-dt * 5));

    let asked = 0, slipped = 0, rough = 0;
    spinUp = 0;
    for (const w of axles) {
      if (!w.ground) {
        w.rate += ((w.front ? 0 : push * 0.02) - w.rate * (0.3 + 20 * brakes)) * dt;
        w.spin += w.rate * dt;
        w.slide = 0;
        continue;
      }
      const forward = axis.clone().applyAxisAngle(normal, w.front ? steer : 0).projectOnPlane(w.n).normalize(), side = w.n.clone().cross(forward);
      const long = w.u.dot(forward), lat = w.u.dot(side);
      const [grip, roll] = w.kind, most = w.load * grip * (wet ? 0.68 : 1);
      rough += grip / contacts;
      // In a bend the right foot and the brakes leave the tyre what it needs to
      // hold its line; only the hand brake throws the tail out.
      const bend = fast > 1.5 ? Math.min(1, Math.abs(steer) / Math.max(0.02, lock)) * Math.min(1, fast / 4) : 0;
      const drive = w.front ? 0 : bound(push / driven.length, most * lerp(lerp(0.94, 0.6, bend), 0.9, drift));
      const halt = Math.abs(long) * w.part * 0.5 / dt; // some of what brings it to rest within this step
      const wants = m.brakes[0] * 9.81 * mass;
      let hold = brakes * wants * (w.front ? m.brakes[1] / fronts : (1 - m.brakes[1]) / rears) + (w.front ? 0 : (hand * m.hold * (m.slides ? 0.62 : 1) * 9.81 * mass) / rears);
      // Fingers on the front brake feel it coming, and ease off the more it leans.
      if (!hand || w.front) hold = Math.min(hold, most * (two ? lerp(0.93, 0.3, Math.max(bend, Math.abs(lean) / 0.5)) : lerp(0.95, 0.68, bend)));
      const rolls = roll * w.load + (long * long * m.drag) / axles.length;
      let fx = drive - Math.sign(long) * Math.min(halt, hold + rolls);
      const free = most * 0.97;
      if (Math.abs(fx) > free) {
        // It locks, or it spins.
        const locked = drive === 0 || hold > Math.abs(drive);
        w.slide = Math.min(1, w.slide + dt * 9);
        fx = Math.sign(fx) * most * lerp(0.97, 0.8, w.slide);
        const to = locked ? 0 : long / w.r + Math.sign(drive) * Math.min(26, (Math.abs(drive) - most) / w.part * 5);
        w.rate += (to - w.rate) * (1 - Math.exp(-dt * 16));
        if (!locked) spinUp = Math.max(spinUp, Math.abs(w.rate - long / w.r) * m.gears[Math.max(0, gear - 1)] * 4);
        slipped = Math.max(slipped, w.slide * Math.min(1, fast / 2 + (locked ? 0 : 0.6)));
      } else {
        w.slide = Math.max(0, w.slide - dt * 6);
        w.rate += (long / w.r - w.rate) * (1 - Math.exp(-dt * 30));
      }
      // Sideways: grows with the slip angle, peaks near eight degrees, then falls off.
      const angle = Math.atan2(Math.abs(lat), Math.abs(long) + 0.4);
      const left_ = Math.sqrt(Math.max(0.09, 1 - (fx / (most + 1)) ** 2)) * (1 - (m.slides ? 0.35 : 0.6) * w.slide) * (w.front ? 1 : 1 - 0.52 * drift);
      const fy = -Math.sign(lat) * Math.min(most * left_ * Math.sin(1.5 * Math.atan(12 * angle)), (Math.abs(lat) * w.part * 0.55) / dt);
      if (angle > 0.17 && fast > 3) slipped = Math.max(slipped, Math.min(1, (angle - 0.17) * 5));
      if (w.front) asked = Math.max(asked, angle > 0.2 ? 1 : 0, w.slide);
      const flat = forward.multiplyScalar(fx), across = side.multiplyScalar(fy), stand_ = w.n.clone().multiplyScalar(w.load);
      if (two && !lost) {
        // The rider keeps the forces of the road in line with the weight;
        // how he does it is the balance below.
        const level = left.clone().projectOnPlane(w.n).normalize();
        const low = w.a.clone().addScaledVector(level, com.clone().sub(w.a).dot(level));
        body.applyImpulseAtPoint(flat.add(stand_).multiplyScalar(dt), low, true);
        body.applyImpulseAtPoint(across.multiplyScalar(dt), low.addScaledVector(w.n, com.clone().sub(low).dot(w.n)), true);
      } else body.applyImpulseAtPoint(flat.add(across).add(stand_).multiplyScalar(dt), w.a, true);
      w.spin += w.rate * dt;
    }
    if (contacts) mu = rough * (wet ? 0.68 : 1);
    skid += (slipped - skid) * (1 - Math.exp(-dt * 12));

    // Braked hard in a bend the light tail wants to overtake the front. A rider
    // catches that before it begins; with the hand brake he means it.
    if (contacts > 1 && !hand && !lost && fast > 0.8 && drift < 0.3) {
      const most = (rough * (wet ? 0.68 : 1) * 9.81) / fast, want = bound((speed * Math.tan(steer)) / base, most);
      const aside = Math.atan2(v.dot(left), fast + 0.5) - Math.atan2(want * (mid - m.rear), fast + 0.5);
      const calm = inertia.y * bound((two ? 20 : 9) * (want - local.y) + (two ? 40 : 14) * aside, two ? 60 : 16) * Math.min(1, fast / 2.5);
      if (two ? brakes > 0.1 || Math.abs(aside) > 0.12 : Math.sign(calm) !== Math.sign(want) || Math.abs(want) < 0.05) body.applyTorqueImpulse(normal.clone().multiplyScalar(calm * dt), true);
    }
    // Held in a slide: the nose goes where he steers, the tail hangs out as far as
    // he can still catch it, and the way it has is not lost at once.
    if (drift > 0.05 && contacts > 1) {
      const most = lerp(0.62, 0.36, fast / 34), want = bound(turn, 1) * lerp(2.1, 1.2, fast / 30) * m.slides + (Math.abs(beta) > most ? Math.sign(beta) * (Math.abs(beta) - most) * 13 : 0);
      body.applyTorqueImpulse(normal.clone().multiplyScalar(inertia.y * bound(9 * (want - local.y), 18) * drift * dt), true);
      const go = Math.hypot(v.x, v.z), help = mass * lerp(0.4, 3.4, throttle) * drift * dt * Math.min(1, Math.abs(beta) * 3);
      if (go > 3) body.applyImpulse({ x: (v.x / go) * help, y: 0, z: (v.z / go) * help }, true);
    }
    // On three or four wheels a bend alone never turns it over.
    if (!two && normal.y > 0.3 && (contacts || normal.y > 0.8)) {
      const tilt = left.y, over_ = Math.abs(tilt) - 0.11;
      if (over_ > 0) body.applyTorqueImpulse(axis.clone().multiplyScalar(inertia.z * bound(-Math.sign(tilt) * over_ * 60 - 5 * local.z, 26) * dt), true);
    }
    if (two && !lost && normal.y > 0.35) {
      // Leaning into the bend by as much as the bend asks for.
      const goal = bound(Math.atan2(speed * speed * Math.tan(steer), 9.81 * base), 0.72) * (contacts ? 1 : 0.4);
      // The front wheel gone in a bend, or knocked too far over: down it goes.
      over = asked > 0.6 && Math.abs(lean) > 0.3 && fast > 5 ? over + dt : Math.max(0, over - dt * 2);
      if (over > 1.1 || Math.abs(lean - goal) > 0.95) lost = true;
      const turnIn = inertia.z * bound(52 * (lean - goal) - 12.5 * local.z, 30);
      const flat = contacts ? 0 : inertia.x * bound(7 * axis.y - 2.2 * local.x, 5);
      body.applyTorqueImpulse(new V(flat, 0, turnIn).multiplyScalar(dt).applyQuaternion(rot), true);
    }
    if (deep > 0.62 && !contacts) {
      const go = body.linvel(), k = Math.exp(-dt * 14);
      body.setLinvel({ x: go.x * k, y: Math.max(-0.6, go.y), z: go.z * k }, true);
    }
    if (deep > 0.62 && downhill.lengthSq() > 1e-4) {
      const go = new V().copy(body.linvel()), on = go.dot(downhill.normalize());
      if (on > 0) body.setLinvel(go.addScaledVector(downhill, -on), true);
    }
    return contacts;
  }

  const parts = new WeakMap();
  function sync(model) {
    model.position.copy(body.translation());
    model.quaternion.copy(body.rotation());
    let q = parts.get(model);
    if (!q) {
      const get = (n) => model.getObjectByName(n);
      q = { fork: get("Fork"), slider: get("Slider"), swing: get("Swing"), stand: get("Stand"), wheels: axles.map((w) => { const o = get(w.name); return { w, o, y: o.position.y, x: o.rotation.x }; }) };
      q.slide = q.slider?.position.y;
      parts.set(model, q);
    }
    if (q.fork) q.fork.rotation.y = steer * (m.wheel || 1);
    for (const { w, o, y, x } of q.wheels) {
      const lift = w.y - w.r;
      if (w.front && q.slider) q.slider.position.y = q.slide + lift;
      else if (!w.front && q.swing) q.swing.rotation.x = Math.asin(bound(lift / 0.47, 0.4));
      else o.position.y = y + lift;
      if (m.wheels < 4) o.rotation.x = x + w.spin;
      else o.rotation.set(w.spin, w.front ? steer : 0, 0, "YXZ");
    }
    if (q.stand) {
      // Resting on its stand it leans to the left.
      q.stand.rotation.x = 1.42 * (1 - stand);
      if (!lost && stand > 0) model.quaternion.multiply(new Q().setFromAxisAngle(new V(0, 0, 1), -0.17 * stand));
    }
  }
  return {
    body, handles: null, axles, load, step, sync, kind: id, crank: 0,
    get limit() { return m.limit; },
    get steer() { return steer; },
    get speed() { return speed; },
    get rpm() { return rpm; },
    get revs() { return rpm / m.red; },
    get gear() { return gear; },
    get gas() { return throttle; },
    get braking() { return brakes; },
    get skid() { return skid; },
    get drift() { return drift; },
    get electric() { return !!m.electric; },
    // 1 as it left the workshop, 0 a wreck. Below that it is slower and pulls to one side.
    get whole() { return whole; },
    set whole(a) { if (a < whole && !pull_) pull_ = Math.random() < 0.5 ? -1 : 1; if (a === 1) pull_ = 0; whole = a; },
    half: [m.boxes[0][0], m.boxes[0][2], m.boxes[0][5]],
    get mass() { return mass; },
    get lost() { return lost; },
    get running() { return running; },
    set running(a) { if (a === running) return; running = a; gear = 1; if (a) rpm = m.idle * 0.6; },
    get stand() { return stand; },
    set stand(a) { stand = a; },
  };
}

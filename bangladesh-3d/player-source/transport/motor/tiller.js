// The power tiller: a diesel on one axle, tines behind it. Nobody sits on it, he
// walks behind and holds it by its two bars; the engine does the pulling. It is
// steered as the real one is, by letting go of the clutch of one wheel.
// The same calls as ../running.js, so either can stand under a model. SI units.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
const V = T.Vector3, Q = T.Quaternion, up = new V(0, 1, 0), { clamp, lerp } = T.MathUtils;
const MASS = 390, TRACK = 0.34, RADIUS = 0.35, REACH = 0.4, BACK = -0.85;
// Where he walks, and where the middle of each fist is.
export const BEHIND = -1.8, BAR = [0.445, 0.955, -1.4];
const surfaces = { asphalt: [0.85, 0.02], concrete: [0.82, 0.02], brick: [0.78, 0.025], road: [0.8, 0.03], wood: [0.65, 0.03], grass: [0.68, 0.06], soil: [0.72, 0.06], mud: [0.55, 0.1], sand: [0.52, 0.12] };
const soft = new Set(["grass", "soil", "mud", "sand"]);
// Metres a second on the road, with the tines in the earth, and backwards.
const ROAD = 2.35, FIELD = 0.95, ASTERN = 0.75;
const people = new Set([0x2, 0x4, 0x10]), bare = (c) => !people.has(c.collisionGroups() >>> 16) && c.solverGroups() >>> 16 !== 0x10;

export function tilling(world, id, origin, yaw = 0, material = () => "asphalt") {
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...origin).setRotation(new Q().setFromAxisAngle(up, yaw)).setCcdEnabled(true).setAngularDamping(0.8));
  const box = (x, y, z, h, d) => world.createCollider(R.ColliderDesc.cuboid(x, y, z).setTranslation(0, h, d).setMass(0).setFriction(0.4), body);
  const frame = box(0.3, 0.3, 0.58, 0.66, 0.76); // engine and what carries it
  box(0.4, 0.13, 0.33, 0.33, -0.8); // the hood over the tines
  box(0.41, 0.12, 0.33, 0.36, 0); // its wheels
  box(0.4, 0.03, 0.26, 0.96, -1.08); // the bars
  frame.setMassProperties(MASS, new V(0, -0.2, -0.76), new V(95, 88, 30), new Q());
  body.recomputeMassPropertiesFromColliders();
  const axles = [["RearL", TRACK], ["RearR", -TRACK]].map(([name, x]) => ({ name, x, z: 0, r: RADIUS, spin: 0, y: RADIUS, ground: false, slide: 0, front: false }));
  let speed = 0, go = 0, steer = 0, rpm = 0, gas = 0, low = 0, lowered = false, digging = false, running = false, rotor = 0, wheel = 0, clock = 0;
  const down = new V(), ray = (x, z, rot, p) => {
    const from = new V(x, RADIUS + REACH, z).applyQuaternion(rot).add(p);
    const hit = world.castRayAndGetNormal(new R.Ray(from, down), RADIUS + REACH + 0.3, true, undefined, undefined, undefined, body, bare);
    return hit && hit.normal.y > 0.45 ? { from, hit } : null;
  };
  function step(dt, { power = 0, turn = 0, brake = 0, held = false, wet = false } = {}) {
    const rot = new Q().copy(body.rotation()), p = new V().copy(body.translation()), com = new V().copy(body.worldCom());
    const axis = new V(0, 0, 1).applyQuaternion(rot), normal = up.clone().applyQuaternion(rot);
    const v = new V().copy(body.linvel()), omega = new V().copy(body.angvel());
    down.copy(normal).negate(); speed = v.dot(axis);
    clock += dt;
    // In deep water the engine drowns.
    const deep = -p.y, drowned = deep > 0.45;
    if (deep > 0.12) { const k = Math.exp(-dt * 8 * Math.min(1, (deep - 0.12) / 0.5)); body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); v.x *= k; v.z *= k; }
    const want = running && !drowned ? clamp(power, -1, 1) : 0;
    gas += (Math.abs(want) - gas) * (1 - Math.exp(-dt * 5));
    const back = ray(0, BACK, rot, p), under = back && material(back.hit.collider);
    digging = lowered && running && soft.has(under);
    low += clamp((digging ? 1 : 0) - low, -dt * 1.6, dt * 1.1);
    const top = want < 0 ? ASTERN : lerp(ROAD, FIELD, low), goal = brake > 0.05 ? 0 : want * top;
    // Belt and clutch take hold softly; let go of, it rolls out within a step.
    go += clamp(goal - go, -dt * (brake > 0.05 ? 4.5 : 2.2), dt * (goal < 0 && go > 0 ? 2.2 : 1.25));
    if (!held) go = 0;
    const load = clamp((goal - speed) * 0.5, 0, 0.4) + low * 0.25;
    rpm += ((running && !drowned ? 760 + 1240 * Math.max(gas, low * 0.8) - 160 * load : 0) - rpm) * (1 - Math.exp(-dt * (running ? 5 : 2.2)));
    // One wheel stands or slows, the other carries it round.
    const about = held ? clamp(turn, -1, 1) * Math.min(0.85, (Math.abs(want) > 0.05 ? 0.42 : 0.12) + Math.abs(speed) * 0.24) * (go < -0.05 ? -1 : 1) * lerp(1, 0.7, low) : 0;
    steer += (about - steer) * (1 - Math.exp(-dt * 5));
    let contacts = 0;
    for (const w of axles) {
      const g = ray(w.x, 0, rot, p);
      w.ground = !!g && normal.y > 0.35;
      const press = w.ground ? RADIUS + REACH - g.hit.timeOfImpact : -0.06;
      w.y = RADIUS + clamp(press, -0.06, 0.09);
      const aim = go - steer * w.x;
      if (!w.ground || press < -0.06) { w.ground = false; w.spin += aim / RADIUS * dt; continue; }
      contacts++;
      const n = new V().copy(g.hit.normal), a = g.from.addScaledVector(down, g.hit.timeOfImpact), part = MASS / 2;
      const u = omega.clone().cross(a.clone().sub(com)).add(v);
      const [grip, roll] = surfaces[material(g.hit.collider)] || surfaces.soil;
      const bear = clamp(9.81 + 230 * press + Math.max(0, press - 0.05) * 700 - 24 * u.dot(n), 0, 45) * part, most = bear * grip * (wet ? 0.72 : 1);
      const forward = axis.clone().projectOnPlane(n).normalize(), side = n.clone().cross(forward), long = u.dot(forward);
      // Held by its gears it follows the engine up and down a slope alike.
      const free = !running && held && brake < 0.05;
      const fx = clamp((aim - long) * part * 9 + 9.81 * part * forward.y, -most, most) * (free ? 0.3 : 1) - clamp(long * 16, -1, 1) * roll * bear;
      const force = forward.multiplyScalar(fx).addScaledVector(side, -u.dot(side) * part * 13).clampLength(0, most);
      const high = com.clone().sub(a).dot(normal);
      // The nose neither rears nor dives with the pull: he has it by the bars.
      body.applyImpulseAtPoint(force.multiplyScalar(dt), a.clone().addScaledVector(normal, high), true);
      body.applyImpulseAtPoint(n.multiplyScalar(bear * dt), a, true);
      w.slide = Math.min(1, Math.abs(aim - long) / 1.5);
      w.rate = lerp(long, aim, 0.35) / RADIUS;
      w.spin += w.rate * dt;
    }
    if (contacts && normal.y > 0.3) {
      const local = omega.applyQuaternion(rot.clone().invert());
      // Parked it rests on the hood behind; at work the tines are in; on the way he bears them up.
      const lift = held ? lerp(0.1, -0.015, low) : 0.015, gap = back ? back.hit.timeOfImpact - RADIUS - REACH : 0.3;
      const flat = -new V(1, 0, 0).applyQuaternion(rot).y;
      const torque = new V(95 * clamp((lift - gap) / 0.85 * 60 - local.x * 13, -26, 26), held ? 88 * clamp((steer - local.y) * 9, -7, 7) : -88 * local.y * 3, 30 * clamp(flat * 26 - local.z * 6, -20, 20));
      body.applyTorqueImpulse(torque.applyQuaternion(rot).multiplyScalar(dt), true);
    }
    wheel += rpm / 60 * Math.PI * 2 * dt * 0.42; // drawn slower, or it seems to stand still
    rotor += (digging ? 13 : 0) * low * dt;
    return contacts;
  }
  function sync(model) {
    model.position.copy(body.translation());
    model.quaternion.copy(body.rotation());
    // One big cylinder: it shivers on its tyres.
    if (rpm > 200) model.position.y += Math.sin(clock * 61) * 0.0016 * (1 + gas);
    for (const w of axles) { const o = model.getObjectByName(w.name); o.position.y = w.y; o.rotation.x = w.spin; }
    model.getObjectByName("Fly").rotation.x = model.getObjectByName("Pulley").rotation.x = wheel;
    model.getObjectByName("Rotor").rotation.x = rotor;
  }
  return {
    kind: id, body, axles, handles: null, mass: MASS, step, sync, load() {}, revs: 0,
    get speed() { return speed; }, get steer() { return steer; }, get limit() { return ROAD; },
    get rpm() { return rpm; }, get gas() { return Math.max(gas, low * 0.7); }, get gear() { return go < 0 ? -1 : low > 0.5 ? 1 : 2; },
    get running() { return running; }, set running(a) { running = a; },
    get lowered() { return lowered; }, set lowered(a) { lowered = a; },
    get digging() { return digging && low > 0.6; },
  };
}

// The earth it has turned: clods in rows behind it, the oldest taken for the new.
export function furrow(scene) {
  const N = 1600, geometry = new T.IcosahedronGeometry(1, 0), m = new T.Matrix4(), q = new Q(), s = new V(), at = new V(), tint = new T.Color();
  let mesh = null, next = 0;
  const last = new V(1e9, 0, 0);
  return function turn(model, ground, wet) {
    model.localToWorld(at.set(0, 0, -1.38));
    if (at.distanceToSquared(last) < 0.14 ** 2) return;
    last.copy(at);
    if (!mesh) {
      mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), N);
      mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = "furrow";
      scene.add(mesh);
    }
    for (let i = 0; i < 16; i++) {
      model.localToWorld(at.set((i / 15 - 0.5) * 0.72 + (Math.random() - 0.5) * 0.09, 0, -1.38 + (Math.random() - 0.5) * 0.16));
      const y = ground(at); if (y === undefined) continue;
      const k = 0.014 + Math.random() ** 2 * 0.03;
      at.y = y + k * 0.1;
      m.compose(at, q.setFromEuler(new T.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)), s.set(k * 1.7, k * 0.75, k * 1.3));
      mesh.setMatrixAt(next, m);
      mesh.setColorAt(next, tint.setHSL(0.055, 0.42, (wet ? 0.07 : 0.1) + Math.random() * 0.08));
      next = (next + 1) % N; mesh.count = Math.max(mesh.count, next || N);
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
}

import { glide } from "../player/between.js";
import { spray } from "../player/spray.js";
import { ripple as ring } from "../real.js";
import { time } from "../world.js";
import { key, say } from "../player/touch.js";
import {surface} from '../player/water-motion.js'
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { flotilla, launches, move, bank } from "../world";
import { createFigure } from "./figure.js";
import { fromInside, fromLand, fromShallows, fromWater, toLand, toShallows, toWater, LOW, RIM } from "./aboard.js";
import { swing } from "./swing.js";
import { aside } from "./way.js";
import { lay } from "../player/body/grip.js";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0),
  clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;
const samples = [-2.85, 0, 2.85].flatMap((z) =>
  [-0.58, 0.58].map((x) => new V(x, 0, z)),
);
function hull(group, world) {
  group.userData.physics = true;
  const bench=new T.Mesh(new T.BoxGeometry(1.43,.07,.32),new T.MeshStandardMaterial({color:0x81512d}))
  bench.position.set(0,.535,-1.94)
  bench.castShadow=bench.receiveShadow=true
  group.add(bench)
  const p = group.position,
    q = group.quaternion;
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(p.x, 0, p.z)
      .setRotation(q)
      .setCcdEnabled(true)
      .setAngularDamping(0.55),
  );
  for (const [z, w, d] of [
    [0, 0.91, 1.65],
    [-2.48, 0.62, 0.83],
    [2.48, 0.62, 0.83],
    [-3.76, 0.25, 0.45],
    [3.76, 0.25, 0.45],
  ]) {
    world.createCollider(
      R.ColliderDesc.cuboid(w, 0.34, d).setTranslation(0, 0.04, z).setMass(0),
      body,
    );
  }
  glide(body, false);
  const mass = 320;
  body.setAdditionalMassProperties(
    mass,
    new V(0, -0.14, 0),
    new V(610, 680, 96),
    new Q(),
  );
  body.recomputeMassPropertiesFromColliders();
  body.sleep();
  const point = (x, y, z) =>
    new V(x, y, z).applyQuaternion(body.rotation()).add(body.translation());
  // `load` is how much of a man the boat carries, and `place` where he is.
  function float(dt, t, load, anchor, place = [0, -1.94]) {
    const v = new V().copy(body.linvel());
    const f = new V(0, 0, 1).applyQuaternion(body.rotation()),
      right = new V(f.z, 0, -f.x);
    const apply = (force, at) =>
      body.applyImpulseAtPoint(force.multiplyScalar(dt), at, true);
    if (load) apply(new V(0, -72 * 9.81 * load, 0), point(place[0], 0.24, place[1]));
    for (const a of samples) {
      const at = point(a.x, 0, a.z),
        velocity = body.velocityAtPoint(at);
      const level = surface(at.x,at.z,t);
      const lift = clamp(
        (0.31 + level - at.y) * 31.65 - velocity.y * 5.9,
        0,
        33,
      );
      apply(new V(0, (lift * mass) / 6, 0), at);
    }
    const current = anchor ? 0 : 0.21;
    v.z -= current;
    const cross = v.dot(right),
      long = v.dot(f);
    const drag = right
      .multiplyScalar(-450 * cross)
      .addScaledVector(f, -long * (49 + 33 * Math.abs(long)));
    if (anchor) drag.addScaledVector(v, -900);
    body.applyImpulse(drag.multiplyScalar(dt), true);
    const yaw = body.angvel().y;
    body.applyTorqueImpulse(
      new V(0, -yaw * dt * (anchor ? 1650 : 580), 0),
      true,
    );
  }
  return { body, group, point, float, anchor: true };
}
function paddle() {
  const o = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x985325, roughness: 0.6 });
  const shaft = new T.Mesh(new T.CylinderGeometry(0.025, 0.034, 1, 10), wood);
  shaft.position.y = 0.5;
  o.add(shaft);
  const blade = new T.Mesh(new T.SphereGeometry(1, 12, 8), wood);
  blade.scale.set(0.11, 0.13, 0.035);
  blade.position.y = 0.95;
  o.add(blade);
  return o;
}
export function boats(scene, ph, s, man) {
  move(0);
  const fleet = [...launches, ...flotilla].map(({ group }) =>
    hull(group, ph.world),
  );
  const oars = [paddle(), paddle()];
  scene.add(...oars);
  const panel = document.createElement("div");
  panel.className = "cart-panel marine";
  panel.hidden = true;
  panel.innerHTML =
    '<button class="mount">নৌকায় উঠুন</button><output></output><button class="ride-brake">থামুন</button>';
  document.body.append(panel);
  const [button, read, stop] = panel.children;
  let hold = false,
    waited = 0;
  let boat = null,
    mode = "free",
    round = swing(),
    phase = 0;
  // The movement under way: its marks and time, the side he is on, and the shore
  // as it lay when he began, which does not rock with the boat.
  const figure = createFigure(man);
  let clip = null,
    t = 0,
    k = 1,
    shore = null,
    going = 0,
    spot = null,
    fade = 0,
    last = null;
  const level = (b) => {
    const f = new V(0, 0, 1).applyQuaternion(b.body.rotation());
    return new Q().setFromAxisAngle(up, Math.atan2(f.x, f.z));
  };
  // Aboard, places go with the boat, beside it they stay. Sitting on the gunwale
  // he has his legs outside, and they go with it as well (`astride`).
  const at = (u, y, z) => {
    const p = new V(k * u, y, z).applyQuaternion(shore.q).add(shore.p),
      edge = 0.95 + 0.45 * (clip?.astride?.(t) || 0);
    return boat ? p.lerp(boat.point(k * u, y, z), 1 - smooth(u, edge, edge + 0.25)) : p;
  };
  const ashore = (b) => (shore = { p: new V().copy(b.body.translation()), q: level(b) });
  const speed = (b) => {
    const v = b.body.linvel();
    return Math.hypot(v.x, v.z);
  };
  function nearby() {
    if (
      s.riding ||
      s.pushing ||
      s.jumpStage ||
      s.fall ||
      (!s.ground && !s.swim)
    )
      return;
    let best = 3.5,
      found;
    for (const b of fleet) {
      // Somebody works in it.
      if (b.crew || speed(b) > 0.65) continue;
      const at = b.point(0, 0.25, -1.94);
      const rel = s.p
        .clone()
        .sub(b.body.translation())
        .applyQuaternion(new Q().copy(b.body.rotation()).invert());
      if (rel.z > 1.4 || rel.z < -4.8 || Math.abs(rel.x) > 3.3) continue;
      const distance = Math.hypot(rel.x, rel.z + 1.94);
      if (distance >= best || s.p.y > 1.2) continue;
      const origin = s.p.clone();
      origin.y = 0.85;
      const d = at.clone().sub(origin);
      d.y = 0;
      const hit = ph.cast(origin, d.normalize(), distance);
      if (hit && hit.collider.parent() !== b.body) continue;
      best = distance;
      found = b;
    }
    return found;
  }
  // A place to stand beside the boat, in its own frame: near the open part, a
  // stride from the boards. `from` is where he is, when he is not aboard.
  function standing(b, from) {
    let best = null;
    const here = from && from.clone().sub(b.body.translation()).applyQuaternion(level(b).invert());
    for (const side of [1, -1])
      for (let z = -2.6; z <= 0.1; z += 0.15)
        for (let u = 1.15; u <= 2.3; u += 0.11) {
          const p = new V(side * u, 0, z).applyQuaternion(level(b)).add(b.body.translation());
          let cost = Math.abs(u - 1.25) + 0.75 * Math.abs(z + 1.5);
          if (here) cost += 0.45 * Math.hypot(here.x - side * u, here.z - z) + (here.x * side < 0 ? 3 : 0);
          if (best && cost >= best.cost) continue;
          p.y = b.body.translation().y + 0.55;
          const stand = ph.footing(p, b.body) || ph.footing(p.setY(p.y - 0.6), b.body) || ph.footing(p.setY(p.y - (from ? 0.36 : 0.26)), b.body);
          if (stand) best = { cost, k: side, u, z, p: stand };
        }
    if (!best || best.p.y - b.body.translation().y > LOW) return best;
    // In the shallows: right by the gunwale, if he can stand there as well.
    best.low = true;
    const p = new V(best.k * 1.26, -0.3, -1.5).applyQuaternion(level(b)).add(b.body.translation()),
      near = ph.footing(p, b.body);
    if (near && near.y - b.body.translation().y < LOW) Object.assign(best, { u: 1.26, z: -1.5, p: near });
    return best;
  }
  function water(b, sides, least = -3) {
    for (const side of sides) {
      const p = b.point(side * 1.6, 0, -1.5);
      if (bank(p.x, p.z) > least || ph.cast(new V(p.x, 1.9, p.z), new V(0, -1, 0), 3)) continue;
      p.y = -1.03;
      return { k: side, u: 1.6, z: -1.5, p, swim: true };
    }
  }
  function board() {
    k = spot.k;
    ashore(boat);
    const yaw = Math.atan2(...((f) => [f.x, f.z])(new V(0, 0, 1).applyQuaternion(shore.q)));
    const inside = (p) => p.clone().sub(shore.p).applyQuaternion(shore.q.clone().invert());
    const start = figure.stance(s, inside, yaw, k),
      here = inside(s.p);
    spot.y = here.y;
    clip = s.swim ? fromWater({ start }) : spot.aboard ? fromInside({ start }) : (spot.low ? fromShallows : fromLand)({ start, stand: [Math.max(1.1, here.x * k), here.y - 0.028, here.z] });
    t = 0;
    mode = "enter";
    s.boating = true;
    ph.onBoard(boat.body, -1.94);
    s.swim = false;
    boat.anchor = true;
  }
  function leave() {
    const land = standing(boat);
    spot = land || water(boat, [k, -k]) || water(boat, [k, -k], -0.9);
    if (!spot) {
      // Wedged between bank and boats: to the nearest ground that is free.
      const p = aside(ph, boat.body, { x: 0, z: -1.5 }, k, true);
      spot = p ? { k, u: 1.25, z: -1.5, p, over: true } : { k, u: 1.6, z: -1.5, p: boat.point(k * 1.6, 0, -1.5).setY(-1.03), swim: true };
    }
    k = spot.k;
    ashore(boat);
    spot.y = spot.p.y - shore.p.y;
    clip = spot.swim ? toWater() : (spot.low ? toShallows : toLand)({ stand: [spot.u, spot.y - 0.028, spot.z] });
    t = spot.over ? clip.time : 0;
    mode = "exit";
  }
  function toggle() {
    if (mode === "free") {
      boat = nearby();
      if (!boat) return;
      const rel = s.p.clone().sub(boat.body.translation()).applyQuaternion(level(boat).invert());
      const side = Math.sign(rel.x) || 1,
        land = s.swim ? null : standing(boat, s.p);
      // Who stands in the boat already just sits down.
      if (!s.swim && Math.abs(rel.x) < 0.8 && rel.y > 0.2 && (rel.z < -0.7 || !land)) spot = { k: side, u: 0, z: -1.45, aboard: true };
      else spot = s.swim ? { k: side, u: 1.4, z: -1.5 } : land || { k: side, u: Math.abs(rel.x), z: rel.z };
      going = s.swim ? 4 : 5;
      mode = "going";
      boat.anchor = true;
    } else if (mode === "going") {
      boat = null;
      mode = "free";
    } else if (mode === "pilot") {
      hold = true;
      boat.anchor = true;
      mode = "stop";
    }
  }
  // On his own legs, or swimming, to the place he gets in from.
  function approach(dt, input) {
    going -= dt;
    if (s.jumpStage || s.fall || s.action || s.riding || s.pushing || Math.hypot(input.x, input.y) > 0.2 || s.p.distanceTo(boat.body.translation()) > 6) {
      boat = null;
      mode = "free";
      return;
    }
    const goal = new V(spot.k * spot.u, 0, spot.z).applyQuaternion(level(boat)).add(boat.body.translation()),
      d = goal.sub(s.p).setY(0),
      l = d.length();
    // To the boat; his back to it where he sits down on the gunwale.
    const f = new V(spot.aboard ? 0 : spot.low ? spot.k : -spot.k, 0, spot.aboard ? 1 : 0).applyQuaternion(level(boat)),
      face = Math.atan2(f.x, f.z),
      off = Math.atan2(Math.sin(face - s.angle), Math.cos(face - s.angle));
    // Something is in the way: he gives it up rather than slide there.
    if (going <= 0 && l > 0.7) {
      boat = null;
      mode = "free";
      return;
    }
    if ((l < (s.swim ? 0.3 : 0.16) && Math.abs(off) < (s.swim ? 0.5 : 0.6) && (s.swim || s.speed < 0.44)) || going <= 0) return board();
    s.walkTo = {
      go: d.multiplyScalar(clamp(l * 2.6, l > 0.05 ? 0.26 : 0, 1.35) / Math.max(0.01, l)),
      face: l < 0.6 ? face : null,
    };
  }
  button.onclick = toggle;
  stop.onclick = () => {
    if (boat) {
      boat.anchor = true;
      hold = true;
    }
  };
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyB" && !e.repeat) toggle();
    if (e.code === "Space" && boat) stop.click();
  });
  function blade(b,side){
    return b.point(side*1.92,.22-.42*s.rowWet,-1.25-1.3*s.rowReach)
  }
  function tick(dt, input) {
    figure.restore();
    fade = Math.max(0, fade - dt / 0.5);
    const seated = mode === "pilot" || mode === "stop",
      moving = mode === "enter" || mode === "exit";
    for (const b of fleet) {
      if (b.crew) continue;
      if (b !== boat && s.p.distanceToSquared(b.body.translation()) > 28 ** 2) {
        if (!b.body.isSleeping()) b.body.sleep();
        continue;
      }
      const [u, , z] = b === boat && moving ? clip.hips(t) : [0, 0, -1.94];
      b.float(dt, s.t, b !== boat ? 0 : seated ? 1 : moving ? clip.load(t) : 0, b.anchor, [k * Math.min(u, 0.9), z]);
    }
    if (mode === "going") approach(dt, input);
    if (!boat || mode === "going") return false;
    ph.transport?.park?.(dt, input);
    const b = boat;
    waited = mode === "stop" ? waited + dt : 0;
    if (mode === "stop" && ((speed(b) < 0.22 && s.rowWeight < 0.08) || waited > 5)) leave();
    if (mode === "enter" || mode === "exit") {
      t += dt;
      if (t >= clip.time) {
        if (mode === "enter") mode = "pilot";
        else {
          const { u, z, turn } = clip.end;
          s.p.copy(spot.p);
          if (spot.swim) s.p.copy(at(u, 0, z)).setY(-1.03);
          s.angle = Math.atan2(...((f) => [f.x, f.z])(new V(0, 0, 1).applyQuaternion(shore.q))) - (k * turn * Math.PI) / 180;
          s.swim = !!spot.swim;
          s.ground = !s.swim;
          s.boating = false;
          s.rowWeight = 0;
          s.speed = 0;
          s.poles = null;
          mode = "free";
          last = boat;
          boat = null;
          fade = s.swim ? 1 : 0;
          ph.offBoard();
          ph.advanceRide();
          return true;
        }
      }
    }
    if (input.y <= 0.12) hold = false;
    const power =
      mode === "pilot" && !hold && input.y > 0.12 && s.stamina > 1
        ? clamp(input.y, 0, 1)
        : 0;
    if (power) {
      b.anchor = false;
    }
    const steer = mode === "pilot" ? clamp(input.x, -1, 1) : 0;
    const rate = power ? 0.6 + 0.45 * power : 0;
    phase = (phase + dt * rate) % 1;
    s.rowPhase = phase;
    s.rowWeight = T.MathUtils.damp(s.rowWeight || 0, power ? 1 : 0, 8, dt);
    // CMU pull from reach at frame 62 to release at frame 85.
    const wet = smooth(phase, 0.02, 0.16) * (1 - smooth(phase, 0.56, 0.72));
    s.rowWet=wet*s.rowWeight
    s.rowReach=.35+s.rowWeight*(.65-smooth(phase,0,.72)+smooth(phase,.72,1))
    for (const side of [-1, 1]) {
      const tip=blade(b,side)
      if (tip.y >= surface(tip.x,tip.z,s.t) || !power) continue;
      const force = new V(0, 0, -1).applyQuaternion(b.body.rotation());
      force.y = 0;
      b.body.applyImpulseAtPoint(
        force.multiplyScalar(dt * 405 * power * (1 - side * steer) * wet),
        tip,
        true,
      );
    }
    if (!b.anchor)
      b.body.applyTorqueImpulse(
        new V(0, -steer * dt * 410 * Math.min(1, speed(b)), 0),
        true,
      );
    s.stamina = clamp(s.stamina + dt * (power ? -1.9 : 3), 0, 100);
    ph.advanceRide();
    const now = mode === "enter" || mode === "exit";
    s.boardBlend = 1;
    s.boatRotation = new Q().copy(b.body.rotation());
    s.seatPoint = b.point(0, 0.67, -1.94);
    const axis = new V(0, 0, 1).applyQuaternion(b.body.rotation()),
      yaw = Math.atan2(axis.x, axis.z);
    if (now) {
      const [u, , z] = clip.hips(t);
      s.p.copy(at(u, 0, z));
      s.p.y = T.MathUtils.lerp(shore.p.y + spot.y, b.point(k * u, 0.24, z).y, clip.load(t));
      s.angle = yaw - (k * clip.pelvis(t)[0] * Math.PI) / 180;
    } else {
      s.p.copy(b.point(0, 0.24, -1.94));
      s.angle = yaw;
    }
    // The view comes round behind the boat as he sits down.
    if (mode !== "exit") round(s, -yaw, dt, mode === "enter" ? 1.8 : 4, mode === "enter" ? 1.7 : 4);
    s.speed = 0;
    s.ground = true;
    s.short = false;
    s.verticalSpeed = 0;
    return true;
  }
  const drops = spray(scene),
    wetOar = [false, false],
    dripping = [-9, -9];
  let lastStroke = -2,
    lastKick = -2,
    lastBow = -2,
    painted = time.value,
    was = false;
  const ripple = (p, k = 1) => ring(p.x, p.z, time.value, k);
  function paint() {
    document.body.classList.toggle("swimming", !!s.swim);
    const step = Math.min(0.05, Math.max(0, time.value - painted));
    painted = time.value;
    drops.update(step);
    if (s.swim !== was) {
      if (s.swim) {
        ripple(s.p, 1);
        drops.burst(s.p, 26, 2.6, 1.3);
      }
      was = s.swim;
    }
    const moving = s.speed > 0.2,
      ahead = new V(Math.sin(s.angle), 0, Math.cos(s.angle));
    if (s.swim && s.t - lastKick > (moving ? 0.42 : 1.3)) {
      lastKick = s.t;
      ripple(s.p.clone().addScaledVector(ahead, 0.45), moving ? 0.6 : 0.32);
      if (moving) {
        // The legs drive back and break the surface; the arms part it in front.
        const feet = s.p.clone().addScaledVector(ahead, -0.75);
        ripple(feet, 0.75);
        drops.burst(feet, 5, 1.1, 0.35, ahead.clone().multiplyScalar(-0.5));
      }
    }
    // Wading: the water closes behind each leg.
    if (!s.swim && !s.boating && s.p.y < -0.05 && s.speed > 0.25 && s.t - lastKick > 0.45) {
      lastKick = s.t;
      ripple(s.p, 0.6);
      drops.burst(s.p, s.speed > 2 ? 7 : 2, 0.7 + 0.35 * s.speed, 0.5, ahead.clone().multiplyScalar(0.5 * s.speed));
    }
    // A boat under way pushes a wave out from the stem.
    if (boat && Math.abs(speed(boat)) > 0.5 && s.t - lastBow > 0.55) {
      lastBow = s.t;
      const f = new V(0, 0, Math.sign(speed(boat))).applyQuaternion(boat.body.rotation());
      ripple(new V().copy(boat.body.translation()).addScaledVector(f, 2.1), 0.45);
    }
    for (const b of fleet) {
      b.group.position.copy(b.body.translation());
      b.group.quaternion.copy(b.body.rotation());
    }
    document.body.classList.toggle("afloat", !!boat);
    panel.hidden = !boat && !nearby();
    stop.hidden = mode !== "pilot";
    say(button, {
      free: "নৌকায় উঠুন" + key("B"),
      going: "বাতিল",
      enter: "উঠছেন…",
      exit: "নামছেন…",
      pilot: "নামুন" + key("B"),
      stop: "থামছে…",
    }[mode]);
    say(read, boat
          ? (speed(boat) * 3.6).toFixed(1) + " km/h"
          : "");
    const now = mode === "enter" || mode === "exit";
    if (boat && mode !== "going") {
      s.grips = {};
      s.poles = s.elbows = null;
    }
    // The oars lie along the boat until he takes them up. Before that they are in
    // the boat he is nearest to.
    const home = boat || (last = [...fleet].sort((a, b) => s.p.distanceToSquared(a.body.translation()) - s.p.distanceToSquared(b.body.translation()))[0]);
    const lift = now ? clip.lift(t) : boat && mode !== "going" ? 1 : 0;
    const looms = oars.map((o, i) => {
      const side = i ? 1 : -1;
      o.visible = s.p.distanceToSquared(home.body.translation()) < 45 ** 2;
      const rest = home.point(side * 0.56, 0.615, -1.77),
        along = home.point(side * 0.3, 0.5, -3.4).sub(rest);
      if (!lift) return { hand: rest, along };
      const hand = now
        ? home.point(side * 0.29, 0.88 + 0.09 * s.rowWet, -1.7 + 0.39 * s.rowReach)
        : man.bones[i ? "HandL" : "HandR"].getWorldPosition(new V());
      const shaft = blade(home, side).sub(hand);
      if (lift === 1) return { hand, along: shaft };
      const size = T.MathUtils.lerp(along.length(), shaft.length(), lift),
        turn = new Q().setFromUnitVectors(along.clone().normalize(), shaft.clone().normalize());
      along.normalize().applyQuaternion(new Q().slerp(turn, lift)).addScaledVector(up, 0.5 * Math.sin(Math.PI * lift));
      return { hand: rest.lerp(hand, lift).addScaledVector(up, 0.07 * Math.sin(Math.PI * lift)), along: along.normalize().multiplyScalar(size) };
    });
    const grasp = (i) => {
      // The fist lies over the loom with the knuckles ahead.
      const { hand, along } = looms[i],
        ahead = new V(0, -0.25, 1).applyQuaternion(home.body.rotation()).projectOnPlane(along.clone().normalize());
      const { fingers, palm, axis } = lay(i ? "Left" : "Right", along, new V(0, -1, -0.15).applyQuaternion(home.body.rotation()), { tilt: 0.12, toward: ahead });
      return { point: hand, fingers, palm, curl: 1, solid: { is: "rod", r: 0.0262, axis } };
    };
    if (now || fade) {
      const T0 = t,
        turned = (x, y, z) => new V(x, y, z).applyQuaternion(home.body.rotation());
      const blend = now ? clip.blend(T0) : fade;
      const arm = (which) => {
        const a = which === "outer" ? k : -k,
          i = a > 0 ? 1 : 0,
          out = mode === "exit" || !now || clip.back ? 1 : -1;
        const holds = [
          [clip.oar(T0), () => grasp(i)],
          [clip.bench(T0), () => ({ point: home.point(a * 0.42, 0.535, -1.94), fingers: turned(a * 0.2, -0.1, 0.95), palm: turned(0, -1, -0.12), solid: { is: "box", x: 0.715, y: 0.035, z: 0.16, turn: new Q().copy(home.body.rotation()), along: -0.155, aside: 0, thumb: "side" } })],
          [
            now ? clip.rim[which](T0) : 0,
            () => {
              // Over the edge from the side he is on, the thumb this side of it.
              const side = a > 0 ? "Left" : "Right";
              const { fingers, palm, axis } = lay(side, turned(0, 0, 1), turned(-k * out * 0.35, -1, 0), { tilt: 0.1, toward: turned(k * out, 0, 0) });
              return { point: home.point(k * RIM.u, RIM.y - 0.02, -1.51 + (which === "outer" ? -out : out) * 0.24), fingers, palm, solid: { is: "rod", r: 0.021, axis } };
            },
          ],
        ];
        const [w, make] = holds.reduce((m, h) => (h[0] > m[0] ? h : m));
        return { grip: w > 0 ? make() : null, w, out: clip.arms(T0) };
      };
      const foot = (which) => {
        const [pitch, face] = clip[which + "Foot"](T0);
        return { at: clip[which](T0), pitch, face, high: clip.high?.[which](T0) };
      };
      const f = new V(0, 0, 1).applyQuaternion(shore.q);
      const frame = (boat ? level(boat) : shore.q.clone()).slerp(new Q().copy(home.body.rotation()), boat ? 1 - blend : 0);
      figure.pose(s, {
        k,
        frame,
        at,
        body: new Q().setFromAxisAngle(up, now ? s.angle : Math.atan2(f.x, f.z) - (k * clip.end.turn * Math.PI) / 180),
        hips: clip.hips(T0),
        pelvis: clip.pelvis(T0),
        chest: clip.chest(T0),
        look: clip.look(T0),
        feet: { inner: foot("inner"), outer: foot("outer") },
        hands: { inner: arm("inner"), outer: arm("outer") },
        blend,
      });
      if (!now) s.poles = s.elbows = null;
      else if (blend < 0.5) s.poles = s.elbows = null;
    }
    for (const [i, o] of oars.entries()) {
      if (!o.visible) continue;
      const { hand, along } = looms[i];
      if (boat && lift === 1) {
        s.grips[i ? "L" : "R"] = { ...grasp(i), w: 1 };
        const tip = blade(boat, i ? 1 : -1);
        // Out of the water the blade drips for a moment.
        if (tip.y >= 0 && wetOar[i]) dripping[i] = s.t;
        if (tip.y >= 0 && s.t - dripping[i] < 0.7 && Math.random() < 0.35) drops.drip(tip);
        const entered = tip.y < 0 && !wetOar[i];
        if (entered) drops.burst(tip, 6, 1, 0.4);
        wetOar[i] = tip.y < 0;
        if (tip.y < 0 && s.t - lastStroke > 0.34) {
          ripple(tip, 0.55);
          if (i === 1) lastStroke = s.t;
        }
      }
      o.position.copy(hand);
      o.scale.y = along.length();
      o.quaternion.setFromUnitVectors(up, along.clone().normalize());
    }
  }
  return {
    tick,
    paint,
    fleet,
    toggle,
    get mode() {
      return mode;
    },
    get metrics() {
      return { mode, t, side: k, boat, spot };
    },
  };
}

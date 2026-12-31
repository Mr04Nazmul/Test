import { dazed, lurch, shaken, spill } from "./accident.js";
import { key, say } from "../player/touch.js";
import { barGrip } from "../player/body/grip.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import rideURL from "./ride.glb?url";
import { solve } from "../player/pose.js";
import { profile } from "../player/profile.js";
import { gettingOff, gettingOn, neutral, posture } from "./mount.js";
import { lifting, lying } from "./lift.js";
import { aside, leads } from "./way.js";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0);
let clipPack;
// m/s, and m/s lost within one physics step.
// Another vehicle gives way, so it takes more to throw him off there.
const THROW = { speed: 5.2, jolt: 4.6, give: 6.2 }, QUICK = 1.7; // and how much quicker than at leisure he gets on
export async function riding(s, ph, man, cart, model, id, local, near, panel, sides) {
  clipPack ??= new GLTFLoader(new T.LoadingManager()).loadAsync(rideURL);
  const clip = (await clipPack).animations[1];
  const mixer = new T.AnimationMixer(man.root);
  const seated = clip.clone();
  seated.tracks = seated.tracks.filter((t) => !t.name.endsWith(".position"));
  const saddle = mixer.clipAction(seated).play();
  saddle.paused = true;
  const bones = man.bones,
    wide = id !== "roadster";
  const trunk = ["Pelvis", "Spine", "Chest", "UpperChest", "Neck", "Head"];
  const saved = [
    ...new Set([
      ...seated.tracks.map((t) => bones[t.name.split(".")[0]]),
      ...[...trunk, "FootL", "FootR"].map((n) => bones[n]),
    ]),
  ].map((b) => [b, b.quaternion.clone()]);
  const straight = neutral(man.root, bones),
    upright = Object.fromEntries([...trunk, "FootL", "FootR"].map((n) => [n, straight(n)]));
  const fork = model.getObjectByName("Fork");
  const feet = ["PedalL", "PedalR"].map((k) => model.getObjectByName(k));
  const button = document.createElement("button");
  button.className = "mount";
  button.textContent = "চালান" + key("R");
  const readout = panel.querySelector("output");
  panel.firstElementChild.after(button);
  let state = "walk",
    t = 0,
    brake = false,
    stopWeight = 1,
    waited = 0,
    crash = 0,
    ringing = 0;
  // The movement under way, and the crank angle it began at.
  let moves = null,
    crank0 = 0;
  const forward = () => new V(0, 0, 1).applyQuaternion(cart.body.rotation());
  // Down beside the saddle, on the side he got on from if there is room.
  const exit = () => {
    for (const k of [sides.k, -sides.k]) {
      const stand = ph.foothold(local(k * 0.555, 0, -0.12), cart.body);
      if (stand && leads(ph, stand)) return { k, stand };
    }
  };
  const inside = (p) =>
    p.clone().sub(cart.body.translation()).applyQuaternion(new Q().copy(cart.body.rotation()).invert());
  // Height of the ground beside the vehicle, in the vehicle's own frame.
  const floor = (u, z) => {
    const at = local(sides.k * u, 0, z),
      hit = ph.floor(at, 0.3, 0.7);
    return hit ? T.MathUtils.clamp(hit.y - at.y, -0.14, 0.14) : 0;
  };
  const yawOf = () => {
    const f = forward();
    return Math.atan2(f.x, f.z);
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Foot of the given side at the bottom of its circle.
  function pedalDown(w) {
    const goal = sides.k > 0 ? Math.PI : 0;
    cart.crank = crank0 + wrap(goal - crank0) * w;
  }
  const active = () => state !== "walk";
  const lift = lifting(s, ph, man, cart, model, wide ? 1.75 : 0.95);
  // Standing on its wheels, or hung up on a step with one of them in the air.
  const atRest = () => {
    const v = cart.body.linvel();
    return Math.abs(cart.speed) < 0.16 && (cart.axles.every((w) => w.ground) || Math.hypot(v.x, v.y, v.z) < 0.12);
  };
  // `then`: what he wanted it upright for.
  // `most`: how far from the place meant for it he may be.
  function setUp(then, most) {
    if (state !== "walk" || s.pushing || !near(most) || !atRest() || !lift.begin(then)) return false;
    state = "lift";
    return true;
  }
  function toggle() {
    if (state === "walk") {
      if (s.pushing || lying(cart.body) || !near() || !atRest() || wet() > 0.35) return false;
      if (!ph.foothold(sides.stand(sides.k), cart.body)) return false;
      const k = sides.k,
        at = inside(s.p),
        turn = -k * wrap(s.angle - yawOf());
      // Begin from the feet he is standing on.
      const own = man.rge?.group.visible && man.rge.bones;
      const foot = (name, u) => {
        const p = own ? inside(own[name].getWorldPosition(new V())) : new V(k * (at.x * k + u), at.y + 0.1, at.z);
        return [p.x * k, p.y, p.z];
      };
      const hip = own ? inside(own.Hips.getWorldPosition(new V())) : new V(at.x, at.y + 0.9, at.z);
      moves = gettingOn({
        wide,
        floor,
        start: {
          hips: [hip.x * k, hip.y - 0.02, hip.z + 0.036],
          inner: foot(k > 0 ? "RightFoot" : "LeftFoot", -0.1),
          outer: foot(k > 0 ? "LeftFoot" : "RightFoot", 0.1),
          turn: turn / (Math.PI / 180),
        },
      });
      crank0 = cart.crank;
      stopWeight = 0;
      state = "mount";
      t = 0;
      s.riding = true;
      ph.onBoard(cart.body);
      cart.body.wakeUp();
      return true;
    }
    if (state === "ride") {
      state = "braking";
      return true;
    }
    return false;
  }
  button.onclick = toggle;
  function thrown(v, lift = 0.9) {
    s.poles = null;
    s.p.copy(local(0, 0.12, 0.1));
    ph.offBoard();
    cart.load(0);
    state = "walk";
    t = 0;
    brake = false;
    spill(s, ph, cart.body, { v: v.clone().multiplyScalar(0.8), speed: v.length(), lift, tips: !wide && lift > 0.3 });
  }
  // How deep the wheels stand in the water.
  const wet = () => -cart.body.translation().y;
  // To `spot`, or with no firm ground beside it off into the water.
  function leave(spot = local(sides.k * 0.7, 0.05, 0)) {
    s.poles = null;
    s.p.copy(spot);
    ph.offBoard();
    cart.load(0);
    state = "walk";
    t = 0;
    brake = s.riding = false;
    s.speed = 0;
  }
  const stop = document.createElement("button");
  stop.className = "ride-brake";
  stop.textContent = "ব্রেক";
  const bell = document.createElement("button");
  bell.className = "ride-bell";
  bell.textContent = "বেল" + key("N");
  bell.onclick = () => (s.bell = true);
  panel.append(stop, bell);
  stop.onpointerdown = (e) => {
    stop.setPointerCapture(e.pointerId);
    brake = true;
  };
  stop.onpointerup =
    stop.onpointercancel =
    stop.onlostpointercapture =
      () => (brake = false);
  window.addEventListener("blur", () => (brake = false));
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && state === "ride") brake = true;
    if (e.code === "KeyN" && !e.repeat && state === "ride") s.bell = true;
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") brake = false;
  });
  function tick(dt, input) {
    if (!active()) return false;
    if (state === "lift") {
      if (!lift.tick(dt)) state = "walk";
      return true;
    }
    if (dazed(s)) input = { x: 0, y: 0 };
    crash = Math.max(0, crash - dt);
    const pilot = state === "ride",
      backing = pilot && !brake && input.y < -0.5 && cart.speed < 0.15 && !input.brake,
      slow = !backing && (!pilot || brake || input.brake > 0 || input.y < -0.1);
    const power = slow ? 0 : Math.min(1, Math.max(0, input.y)) * (0.38 + 0.62 * T.MathUtils.smoothstep(s.stamina, 0, 30));
    const turn = pilot
      ? -input.x
      : 0;
    // Nobody rides on through deep water: he stops and gets off.
    if (pilot && wet() > 0.45) state = "braking";
    const before = new V().copy(cart.body.linvel());
    cart.step(dt, { power, turn, brake: slow ? 1 : 0, foot: backing ? 1 : 0, wet: !!s.wetGround });
    ph.wreck?.through(cart, dt);
    // Kept pressed, the bell rings again and again.
    ringing = input.horn && pilot ? ringing - dt : 0;
    if (input.horn && pilot && ringing <= 0) { s.bell = true; ringing = 0.55; }
    ph.advanceRide();
    // Brakes take off about .15 m/s in a tick. Losing far more than that is a
    // collision, and at speed the rider keeps going.
    const jolt = before.clone().sub(new V().copy(cart.body.linvel())).setY(0);
    if (jolt.length() > 1.6 && !crash) ph.wreck?.blow(cart, model, before);
    if ((pilot || state === "braking") && before.length() > THROW.speed && jolt.length() > (ph.yields?.(cart.body.translation()) ? THROW.give : THROW.jolt)) {
      thrown(before);
      return true;
    }
    // Less than that he holds: a jerk, and it is over.
    if (pilot && jolt.length() > 0.9 && !crash) {
      crash = 0.7;
      shaken(s, jolt.length());
    }
    // It goes over, and he goes with it.
    if (lying(cart.body)) {
      const over = up.clone().applyQuaternion(cart.body.rotation()).setY(0).normalize();
      thrown(new V().copy(cart.body.linvel()).setY(0).clampLength(0, 4).addScaledVector(over, 1.7), 0.15);
      return true;
    }
    // Where it will not come quite to rest he gets off all the same.
    waited = state === "braking" ? waited + dt : 0;
    if (state === "braking" && (atRest() || (waited > 5 && Math.abs(cart.speed) < 1.2))) {
      const way = exit();
      if (!way) {
        leave((wet() > 0.45 ? null : aside(ph, cart.body, { x: 0, z: -0.17 }, sides.k)) || undefined);
        return true;
      } else {
        state = "dismount";
        sides.k = way.k;
        moves = gettingOff({ wide, floor });
        crank0 = cart.crank;
        t = 0;
      }
    }
    if (state === "mount") {
      t = Math.min(moves.time, t + dt * QUICK);
      pedalDown(moves.crank(t));
      if (t === moves.time) {
        state = "ride";
        cart.load(profile.vehicleLoad);
      }
    } else if (state === "dismount") {
      t = Math.min(moves.time, t + dt * QUICK);
      pedalDown(moves.crank(t));
      if (t === moves.time) {
        const way = exit();
        s.p.copy(way ? way.stand : local(sides.k * 0.555, 0.03, -0.12));
        ph.offBoard();
        cart.load(0);
        state = "walk";
        s.riding = false;
        s.ground = true;
        s.speed = 0;
        s.poles = null;
        brake = false;
        return true;
      }
    }
    // He is wherever his hips are, over the ground.
    const moving = state === "mount" || state === "dismount";
    const [u, , z] = moving ? moves.hips(t) : [0, 0, -0.17];
    s.p.copy(local(sides.k * u, 0, z));
    s.angle = yawOf() - (moving ? (sides.k * moves.pelvis(t)[0] * Math.PI) / 180 : 0);
    const diff = Math.PI - s.angle - s.yaw;
    s.yaw +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 3));
    s.ground = true;
    s.speed = 0;
    s.verticalSpeed = 0;
    s.stamina = T.MathUtils.clamp(
      s.stamina + dt * (power ? -(1.1 + 2.6 * Math.max(0, 1 - Math.abs(cart.speed) / 5)) * power : 4),
      0,
      100,
    );
    stopWeight = T.MathUtils.damp(
      stopWeight,
      // Three wheels stand by themselves. On two he puts a foot down.
      !wide && state !== "dismount" && (state !== "mount" || t > 1.36) && Math.abs(cart.speed) < 0.26 && !power ? 1 : 0,
      state === "ride" && !power ? 7 : 9,
      dt,
    );
    return true;
  }
  let applied = false,
    handError = 0,
    footError = 0;
  function restore() {
    lift.restore();
    if (applied) for (const [b, q] of saved) b.quaternion.copy(q);
    applied = false;
  }
  function paint() {
    button.hidden = s.pushing;
    stop.hidden = bell.hidden = !active() || lift.active;
    if (!active()) {
      return false;
    }
    panel.hidden = false;
    say(button, {
      mount: "উঠছেন…",
      ride: "নামুন" + key("R"),
      braking: "থামছে…",
      dismount: "নামছেন…",
      lift: "তুলছেন…",
    }[state]);
    if (lift.active) {
      say(readout, "");
      lift.paint();
      return true;
    }
    say(readout, (Math.abs(cart.speed) * 3.6).toFixed(1) + " km/h");
    for (const [b, q] of saved) q.copy(b.quaternion);
    applied = true;
    const k = sides.k,
      moving = state === "mount" || state === "dismount",
      ride = moving ? moves.ride(t) : 1,
      at = (u, y, z) => local(k * u, y, z);
    // A cycle leans to the side of the foot on the ground.
    if (!wide) {
      const tilt = (moving ? moves.tilt(t)[0] : 0) + 9 * stopWeight;
      model.quaternion.multiply(new Q().setFromAxisAngle(new V(0, 0, 1), (-k * tilt * Math.PI) / 180));
      model.updateMatrixWorld(true);
    }
    const on = (x, y, z) => model.localToWorld(new V(x, y, z));
    saddle.time =
      saddle.getClip().duration *
      (0.5 - Math.abs(((s.t * 0.42) % 1) - 0.5)) *
      1.98;
    mixer.update(0);
    const root = man.root,
      frame = new Q().copy(cart.body.rotation());
    root.quaternion.setFromAxisAngle(up, s.angle).slerp(model.quaternion, ride);
    root.updateMatrixWorld(true);
    // Riding: bent towards the bars from the waist.
    const pivot = bones.Spine;
    const chest = bones.ArmL.getWorldPosition(new V())
      .lerp(bones.ArmR.getWorldPosition(new V()), 0.5)
      .sub(pivot.getWorldPosition(new V()))
      .normalize();
    const goal = forward()
      .multiplyScalar(0.46 + 0.55 * lurch(s))
      .addScaledVector(up, 0.89)
      .normalize();
    const worldQ = pivot.parent.getWorldQuaternion(new Q());
    pivot.quaternion.premultiply(
      worldQ
        .clone()
        .invert()
        .multiply(new Q().slerp(new Q().setFromUnitVectors(chest, goal), 0.83))
        .multiply(worldQ),
    );
    root.updateMatrixWorld(true);
    const seatQ = trunk.map((n) => bones[n].getWorldQuaternion(new Q()));
    // Foot down: off the saddle to that side, hip dropped, on the toes.
    const settle = new Q().setFromAxisAngle(new V(0, 0, 1), -k * 0.13 * stopWeight);
    seatQ[0].premultiply(frame.clone().multiply(settle).multiply(frame.clone().invert()));
    const hips = on(k * 0.04 * stopWeight, 0.99 - 0.06 * stopWeight, -0.168 + 0.02 * stopWeight);
    if (moving) {
      const low = posture(k, moves.pelvis(t)),
        high = posture(k, moves.chest(t)),
        [turn, down] = moves.look(t),
        head = posture(k, [turn, down, 0]);
      const parts = [low, low.clone().slerp(high, 0.36), low.clone().slerp(high, 0.72), high, high.clone().slerp(head, 0.5), head];
      trunk.forEach((n, i) => seatQ[i].slerp(frame.clone().multiply(parts[i]).multiply(upright[n]), 1 - ride));
      hips.lerp(at(...moves.hips(t)), 1 - ride);
    }
    trunk.forEach((n, i) => {
      const b = bones[n];
      b.quaternion.copy(b.parent.getWorldQuaternion(new Q()).invert().multiply(seatQ[i]));
      b.updateMatrixWorld(true);
    });
    root.position.add(hips.sub(bones.Pelvis.getWorldPosition(new V())));
    root.updateMatrixWorld(true);
    handError = footError = 0;
    s.grips = {};
    s.poles = {};
    s.elbows = {};
    const across = new V(1, 0, 0).transformDirection(fork.matrixWorld);
    const bar = new V(0, 0, 1).transformDirection(fork.matrixWorld);
    const above = new V(0, 1, 0).transformDirection(fork.matrixWorld);
    const facing = root.quaternion;
    for (const a of [1, -1]) {
      const n = a === 1 ? "L" : "R",
        outer = a === k,
        h = bones["Hand" + n],
        ankle = bones["Foot" + n];
      const wrist = fork.localToWorld(new V(0.268 * a, 0.797, -0.315));
      const contact = moving ? (outer ? moves.outerHand : moves.innerHand)(t) : 1;
      s.grips[n] = barGrip(
        a === 1 ? "Left" : "Right",
        fork.localToWorld(new V(0.27 * a, 0.769, -0.274)),
        bar,
        across.clone().multiplyScalar(a),
        above,
        contact,
      );
      if (moving)
        s.grips[n].free = {
          fingers: new V(a * 0.06, -1, 0.2).applyQuaternion(facing),
          palm: new V(-a, -0.1, -0.2).applyQuaternion(facing),
        };
      // An idle arm hangs from the shoulder. On its way to the bar it is
      // carried a little higher than the straight line.
      const hang = bones["Arm" + n]
        .getWorldPosition(new V())
        .add(new V(a * 0.07, -0.46, 0.1).applyQuaternion(facing));
      hang.lerp(wrist, contact).addScaledVector(up, 0.09 * Math.sin(Math.PI * contact));
      solve(
        bones["Arm" + n],
        bones["Forearm" + n],
        h,
        hang,
        // The elbow of a hanging arm points back, on the bar out and down.
        (s.elbows[n] = new V(a * 0.55, -0.1, -1).lerp(new V(a, -0.8, -0.42), contact).applyQuaternion(facing)).clone(),
      );
      if (contact === 1)
        handError = Math.max(
          handError,
          h.getWorldPosition(new V()).distanceTo(wrist),
        );
      const pedal = feet[a > 0 ? 0 : 1].localToWorld(new V(0, 0.099, -0.066));
      const foot = pedal.clone(),
        sole = new V(),
        knee = new V(0.31 * a, 0.25, 1);
      let toes = [4, 4];
      if (outer && stopWeight > 0) {
        // Off the pedal, out and down to the ground, not straight through it.
        const ground = at(0.36, 0.135 + floor(0.36, -0.13), -0.15);
        foot.lerp(ground, stopWeight).add(new V(k * 0.07 * Math.sin(Math.PI * stopWeight), 0, 0).applyQuaternion(frame));
        toes = [4 + 16 * stopWeight, 4 + 8 * stopWeight];
      }
      if (moving) {
        const w = (outer ? moves.outerRide : moves.innerRide)(t);
        foot.lerp(at(...(outer ? moves.outer : moves.inner)(t)), 1 - w);
        toes = (outer ? moves.outerFoot : moves.innerFoot)(t);
        // Up on the ball of the foot: the pedal stays under it, the heel rises.
        if (outer) foot.y += w * 0.13 * Math.sin((Math.max(0, toes[0] - 4) * Math.PI) / 180);
        if (!outer) {
          const [x, y, z] = moves.knee(t);
          knee.set(-k * x, y, z);
        } else knee.set(0.16 * a, 0.2, 1);
      }
      const turned = moving ? moves.pelvis(t)[0] * (outer ? 0.55 : 1) : 0;
      const orientation = frame
        .clone()
        .multiply(posture(k, [turned + (outer ? -toes[1] : toes[1]), toes[0], 0]))
        .multiply(upright["Foot" + n]);
      s.poles[n] = knee.applyQuaternion(moving ? frame : facing);
      solve(bones["Thigh" + n], bones["Shin" + n], ankle, foot, s.poles[n].clone());
      sole.copy(foot);
      ankle.quaternion.copy(
        ankle.parent.getWorldQuaternion(new Q()).invert().multiply(orientation),
      );
      if (!moving && stopWeight < 0.01)
        footError = Math.max(
          footError,
          ankle.getWorldPosition(new V()).distanceTo(sole),
        );
    }
    return true;
  }
  return {
    active,
    tick,
    paint,
    restore,
    toggle,
    setUp,
    lift,
    get metrics() {
      return { state, t: state === "walk" ? 0 : moves && (state === "mount" || state === "dismount") ? t / moves.time : 1, side: sides.k, handError, footError };
    },
  };
}

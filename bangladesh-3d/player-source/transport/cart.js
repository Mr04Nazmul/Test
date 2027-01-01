import { key, say, thumb } from "../player/touch.js";
import { glide } from "../player/between.js";
import { wayRound } from "./way.js";
import { barGrip } from "../player/body/grip.js";
import { parking, streamParking } from "./parking";
import { riding } from "./ride.js";
import { lying } from "./lift.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { running } from "./running.js";
import { standSign } from "./motor/stand.js";
import { driving, isMotor, make, motors } from "./motor/drive.js";
import { motoring } from "./motor/rider.js";
import { tilling, furrow, BEHIND, BAR } from "./motor/tiller.js";
import { beam } from "./headlight.js";
import { dress } from "./motor/paint.js";
import { loadModel } from "./models.js";
import pushURL from "./push.glb?url";
import { solve } from "../player/pose.js";
const V = T.Vector3,
  Y = new V(0, 1, 0);
// Driven from inside; the cars belong to player/police.js.
const CARS = new Set(["pickup", "family"]), LATE = new Set(["easybike", "porag", "tractor", "tiller"]);
const wide = (id) => isMotor(id) && make(id).wheels > 2;
// Half the width, front and back, and how far from it he walks round.
const AROUND = { cng: [0.72, 1.4, -1.42, 0.36], easybike: [0.7, 1.35, -1.32, 0.36], porag: [0.62, 1.2, -1.16, 0.36], tractor: [0.86, 2.0, -2.45, 0.36] };
let pushPack;
async function unit(scene, s, ph, man, id, offset) {
  // Walked behind, held by two bars: by hand, or pulled along by its own engine.
  const tiller = id === "tiller", pushing = tiller || id === "handcart", motor = isMotor(id), auto = motor && make(id).wheels > 2;
  const label = {
    roadster: "সাইকেল",
    rickshaw: "রিকশা",
    van: "ভ্যান",
    handcart: "ঠেলাগাড়ি",
    cng: "সিএনজি",
    easybike: "ইজিবাইক",
    porag: "অটোরিকশা",
    tractor: "ট্রাক্টর",
    tiller: "পাওয়ার টিলার",
    commuter: "মোটরসাইকেল",
    naked: "মোটরসাইকেল",
    sport: "মোটরসাইকেল",
  }[id];
  const [model, pack] = await Promise.all([
    loadModel(id),
    (pushPack ??= new GLTFLoader(new T.LoadingManager()).loadAsync(pushURL)),
  ]);
  scene.add(model);
  const cart = (tiller ? tilling : motor ? driving : running)(
    ph.world,
    id,
    id === "handcart" ? [-30.16, 2.195, 100] : [-32.01 + offset, -100, 99.37],
    Math.PI / 2,
    ph.surface,
  );
  glide(cart.body);
  const clip = pack.animations[0].clone();
  // Retain the player's measured gait below the waist. Blend captured pushing
  // through the torso and arms, then solve wrists to the moving handle tips.
  clip.tracks = clip.tracks.filter((t) =>
    /^(Spine|UpperChest|Chest|Arm|Forearm|Hand|Neck)/.test(t.name),
  );
  const layer = new T.AnimationMixer(man.root);
  const motion = layer.clipAction(clip).play();
  motion.paused = true;
  const clean = clip.tracks
    .map((t) => man.bones[t.name.split(".")[0]])
    .map((b) => [b, b.quaternion.clone()]);
  const gripBones = [];
  for (const side of ["L", "R"]) {
    for (let f = 2; f <= 5; f++)
      for (let j = 1; j <= 3; j++) {
        const bone = man.bones["finger" + f + "-" + j + side];
        if (bone)
          gripBones.push({
            side,
            bone,
            rest: bone.quaternion.clone(),
            joint: j,
          });
      }
  }
  const panel = document.createElement("div");
  panel.className = "cart-panel";
  panel.innerHTML = '<button type="button"></button><output></output>';
  document.body.append(panel);
  const button = panel.firstElementChild,
    info = panel.lastElementChild;
  const local = (x, y, z) =>
    new V(x, y, z)
      .applyQuaternion(cart.body.rotation())
      .add(cart.body.translation());
  // A cycle is taken from whichever side he is on: 1 is its left, -1 its right.
  // Only where there is no room to stand does he go to the other one.
  const sides = {
    k: -1,
    stand: (k) => (auto ? local(k * make(id).side, 0.01, make(id).at) : motor ? local(k * 0.6, 0.01, -0.12) : local(k * 0.63, 0.01, 0.01)),
    choose() {
      if (pushing || s.riding || s.pushing) return;
      const x = s.p.clone().sub(cart.body.translation()).applyQuaternion(new T.Quaternion().copy(cart.body.rotation()).invert()).x;
      if (Math.abs(x) > 0.12) sides.k = Math.sign(x);
      if (!ph.foothold(sides.stand(sides.k), cart.body) && ph.foothold(sides.stand(-sides.k), cart.body)) sides.k *= -1;
    },
  };
  const target = () =>
    ride && lying(cart.body) ? ride.lift.spot().p :
    pushing ? local(0, 0.02, tiller ? BEHIND : -1.84) : (sides.choose(), sides.stand(sides.k));
  const facing = () =>
    new V(0, 0, 1).applyQuaternion(cart.body.rotation()).setY(0).normalize();
  let parked = 0,
    grip = 0,
    phase = 0,
    releasing = false,
    stopping = false,
    error = 0;
  function near(most = 0.37) {
    return (
      s.ground &&
      !s.action &&
      !s.swim &&
      !s.fall &&
      !s.jumpStage &&
      !s.seat &&
      !s.short &&
      s.speed < 0.44 &&
      target().distanceTo(s.p) < (pushing ? 0.66 : most) &&
      Math.abs(cart.speed) < 0.16
    );
  }
  // The tiller has no saddle: what the others do with theirs is done on foot.
  let heave = 0, then = null, lit = false, lift = false;
  const earth = tiller && furrow(scene), glow = tiller && lights(model), spot = new V();
  const afoot = tiller && {
    toggle() { const was = !!s.pushing; toggle(); return !!s.pushing !== was || was; },
    setUp(next) { if (heave || s.pushing) return false; heave = 1.4; then = next; return true; },
    lift: { spot: () => ({ p: local(0, 0, 0).setY(s.p.y).add(s.p.clone().sub(local(0, 0, 0)).setY(0).setLength(1)), face: s.angle, model, solid: [], round: [] }), get active() { return heave > 0; } },
    get metrics() { return { state: s.pushing ? (releasing ? "dismount" : grip < 1 ? "mount" : stopping ? "braking" : "ride") : heave ? "righting" : "walk", t: grip, side: 1, down: 0 }; },
    tick: () => false, restore() {}, paint: () => false,
  };
  if (tiller) {
    const lower = document.createElement("button"); lower.type = "button"; lower.className = "tines"; lower.onclick = () => (cart.lowered = !cart.lowered);
    const lamp = document.createElement("button"); lamp.type = "button"; lamp.className = "ride-lamp"; lamp.textContent = "আলো" + key("L"); lamp.onclick = () => (lit = !lit);
    const mount = document.createElement("button"); mount.type = "button"; mount.className = "mount";
    panel.append(lower, lamp, mount);
    window.addEventListener("keydown", (e) => {
      if (e.repeat || !s.pushing || !panel.isConnected) return;
      if (e.code === "KeyF") lower.onclick(); else if (e.code === "KeyL") lamp.onclick();
    });
  }
  function attend(input) {
    // The view comes round behind him, as at any wheel.
    const f = facing(), diff = Math.PI - Math.atan2(f.x, f.z) - s.yaw;
    s.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-input * (Math.abs(cart.speed) > 0.5 ? 2.6 : 1.2)));
    if (!cart.digging) return;
    // The broken earth of a field is drawn a little above what bears him.
    earth(model, (p) => { const f = ph.floor(p.setY(s.p.y)); return f && f.y + (f.type === "soil" ? 0.065 : 0); }, s.wetGround);
    if (Math.random() < input * 7 && !s.wetGround) ph.wreck?.dust.emit(model.localToWorld(spot.set((Math.random() - 0.5) * 0.7, 0.1, -1.15)), new V((Math.random() - 0.5) * 0.4, 0.4, (Math.random() - 0.5) * 0.4), { size: 0.12, grow: 0.9, life: 1.1, alpha: 0.2 });
  }
  function shine() {
    const now = !!s.pushing;
    if (glow.LampHead) glow.LampHead.emissiveIntensity = lit && now ? 4 : 0;
    if (!now) { if (beam.owner === cart) { beam.intensity = 0; beam.owner = null; } return; }
    beam.owner = cart; beam.intensity = lit ? 90 : 0;
    model.getObjectByName("Lamp").getWorldPosition(beam.position);
    beam.target.position.copy(beam.position).addScaledVector(facing(), 10).addScaledVector(Y, -0.9); beam.target.updateMatrixWorld();
  }
  const ride = tiller ? afoot : pushing
    ? null
    : motor
      ? await motoring(s, ph, man, cart, model, id, local, near, panel, sides, scene)
      : await riding(s, ph, man, cart, model, id, local, near, panel, sides);
  const paintwork = motor ? dress(model, id) : null;
  function toggle() {
    if (s.riding || s.boating || auto) return;
    if (s.pushing) {
      stopping = true;
      return;
    }
    if (ride && lying(cart.body)) return ride.setUp(toggle);
    if (near()) {
      parked = 0;
      cart.body.wakeUp();
      s.pushing = true;
      stopping = releasing = false;
    }
  }
  button.onclick = toggle;

  function tick(dt, input, standby = false) {
    const delta = target().sub(s.p);
    delta.y = 0;
    if (heave) {
      // Four hundred kilos: whoever is about lends a hand.
      const q = new T.Quaternion().copy(cart.body.rotation()), e = new T.Euler().setFromQuaternion(q, "YXZ");
      heave = Math.max(0, heave - dt);
      cart.body.setRotation(q.slerp(new T.Quaternion().setFromAxisAngle(Y, e.y), 1 - Math.exp(-dt * 5)), true);
      cart.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      if (!heave) then?.();
    }
    if (standby || !s.pushing) {
      if (tiller) cart.running = false;
      if (parked >= 35 && cart.body.isSleeping()) return null;
      if (parked >= 35) parked = 0;
      const n = cart.step(dt, { brake: 1 });
      if (n === cart.axles.length && Math.abs(cart.speed) < 0.08) parked++;
      else parked = 0;
      if (parked >= 35) cart.body.sleep();
      return null;
    }
    if (delta.length() > (tiller ? 1.1 : 0.85) || lying(cart.body) || !s.ground || (!tiller && s.stamina < 1) || s.swim) {
      stopping = true;
      releasing = true;
    }
    if (stopping && Math.abs(cart.speed) < 0.14) releasing = true;
    const f = facing(),
      angle = Math.atan2(f.x, f.z);
    const turn = Math.atan2(
      Math.sin(angle - s.angle),
      Math.cos(angle - s.angle),
    );
    s.angle += T.MathUtils.clamp(turn, -dt * 4, dt * 4);
    const aligned = delta.length() < 0.115 && Math.abs(turn) < 0.13;
    if (!aligned && !grip && !releasing && delta.length() > 0.6)
      releasing = true;
    if (releasing) grip = Math.max(0, grip - dt * 2.2);
    else if (aligned || grip > 0.1) grip = Math.min(1, grip + dt * 2);
    if (!grip && releasing) {
      s.pushing = false;
      if (tiller) cart.running = cart.lowered = false;
      cart.step(dt, { brake: 1 });
      return new V();
    }
    const active = grip === 1 && !stopping && delta.length() < (tiller ? 0.45 : 0.24);
    const power = active ? T.MathUtils.clamp(input.y, tiller ? -1 : 0, 1) : 0;
    if (tiller) {
      if (grip === 1 && !cart.running && !stopping) { cart.running = true; s.ignition = true; }
      attend(dt);
    }
    if (motor) cart.stand = 1 - grip;
    cart.step(dt, {
      walking: !pushing,
      held: grip > 0.32,
      power,
      turn: active ? -input.x : 0,
      brake: tiller ? (active ? input.brake || 0 : 1) : power ? 0 : 1,
      wet: !!s.wetGround,
    });
    if (power && !tiller) s.stamina = Math.max(0, s.stamina - dt * 7);
    phase = (phase + (Math.max(0, cart.speed) * dt) / 1.51) % 1;
    const u = new V().copy(cart.body.velocityAtPoint(target())).setY(0);
    return delta.multiplyScalar(10).add(u).clampLength(0, tiller ? 3.1 : 1.67);
  }
  function restore() {
    ride?.restore();
    for (const { bone, rest } of gripBones) bone.quaternion.copy(rest);
    for (const [bone, q] of clean) bone.quaternion.copy(q);
  }
  function paint() {
    cart.sync(model);
    if (tiller) {
      shine();
      for (const b of panel.querySelectorAll(".tines,.ride-lamp")) b.hidden = !s.pushing;
      say(panel.querySelector(".tines"), (cart.lowered ? "ফাল তুলুন" : "ফাল নামান") + key("F"));
      panel.querySelector(".ride-lamp").classList.toggle("lit", lit);
    }
    panel.hidden = !s.pushing && !near();
    document.body.classList.toggle("cart-active", !!s.pushing);
    say(button, s.pushing
      ? stopping
        ? "থামছে…"
        : "থামুন ও ছাড়ুন" + key("G")
      : label + (lying(cart.body) ? " তুলুন" : " ধরুন") + key("G"));
    say(info, s.pushing
      ? releasing
        ? "ছাড়ছেন"
        : grip < 1
          ? "হাতল ধরছেন"
          : (Math.abs(cart.speed) * 3.6).toFixed(1) + " km/h" + (tiller && cart.lowered ? cart.digging ? " · চাষ হচ্ছে" : " · জমিতে নিন" : "") + (thumb || tiller ? "" : "  ·  ↑ W  ◀ A  D ▶")
      : "");
    for (const [bone, q] of clean) q.copy(bone.quaternion);
    button.hidden = !!s.riding;
    document.body.classList.toggle("riding", !!s.riding);
    if (ride?.paint()) return;
    if (!grip) return;
    motion.time = phase * clip.duration;
    if (pushing) layer.update(0);
    for (const [bone, q] of clean) bone.quaternion.slerp(q, 1 - 0.47 * grip);
    man.root.updateMatrixWorld(true);
    // Lean from the waist in the direction of the grips. Work in world space
    // because the imported spine has a rotated rest basis.
    const spine = man.bones.Spine;
    const shoulders = man.bones.ArmL.getWorldPosition(new V()).lerp(
      man.bones.ArmR.getWorldPosition(new V()),
      0.5,
    );
    const axis = shoulders.sub(spine.getWorldPosition(new V())).normalize();
    const want = facing()
      .multiplyScalar(tiller ? 0.1 : pushing ? 0.2 : 0.05)
      .addScaledVector(Y, pushing ? 0.98 : 1)
      .normalize();
    const bend = new T.Quaternion().setFromUnitVectors(axis, want);
    const parent = spine.parent.getWorldQuaternion(new T.Quaternion());
    spine.quaternion.premultiply(
      parent
        .clone()
        .invert()
        .multiply(new T.Quaternion().slerp(bend, grip))
        .multiply(parent),
    );
    man.root.updateMatrixWorld(true);
    error = 0;
    s.grips = {};
    const turned = (x, y, z) => new V(x, y, z).applyQuaternion(cart.body.rotation());
    // Leading a cycle: the hand next to it on the grip next to him.
    for (const a of pushing ? [1, -1] : [-sides.k]) {
      const k = a === 1 ? "L" : "R",
        b = man.bones,
        h = b["Hand" + k];
      const point = pushing
        ? model.localToWorld(tiller ? new V(BAR[0] * a, BAR[1], BAR[2]) : new V(0.32 * a, 0.72, -1.44))
        : motor
        ? model.getObjectByName(sides.k > 0 ? "GripL" : "GripR").getWorldPosition(new V())
        : model
            .getObjectByName("Fork")
            .localToWorld(new V(0.27 * sides.k, 0.769, -0.274));
      s.grips[k] = pushing
        ? barGrip(a === 1 ? "Left" : "Right", point, turned(0, 0, 1), turned(a, 0, 0), Y, grip, { r: tiller ? 0.019 : 0.0285, tilt: 0.5 })
        : barGrip(a === 1 ? "Left" : "Right", point, turned(0, 0, 1), turned(-a, 0, 0), Y, grip);
      const goal = h.getWorldPosition(new V()).lerp(point, grip);
      solve(
        b["Arm" + k],
        b["Forearm" + k],
        h,
        goal,
        new V(a, -0.4, -0.65).applyQuaternion(cart.body.rotation()),
      );
      // Orient the knuckles across each grip with the index toward the front.
      const wrist = h.getWorldPosition(new V());
      const sideAxis = new V(pushing ? -a : a, 0, 0).applyQuaternion(
        cart.body.rotation(),
      );
      const cross = new V().crossVectors(sideAxis, facing()).normalize();
      const palm = new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(
          cross.clone().negate(),
          sideAxis,
          facing().negate(),
        ),
      );
      h.quaternion.slerp(
        h.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(palm),
        grip,
      );
      for (const { side, bone, joint } of gripBones)
        if (side === k)
          bone.rotateZ((pushing ? -a : a) * grip * (joint === 1 ? 0.89 : 1.19));
      error = Math.max(error, wrist.distanceTo(point));
    }
  }
  return {
    id,
    label,
    dress: paintwork,
    sides,
    target,
    panel,
    near,
    button,
    ride,
    tick,
    paint,
    restore,
    toggle,
    cart,
    model,
    get grip() {
      return grip;
    },
    get error() {
      return error;
    },
  };
}

// Its own copy of the lamp, that it may be lit alone.
function lights(model) {
  const out = {};
  model.traverse((o) => { if (o.isMesh && /^Lamp/.test(o.material.name)) o.material = out[o.material.name] ??= o.material.clone(); });
  return out;
}
// One shared selector. Keep the selected vehicle pinned until release.
export async function manual(scene, s, ph, man, id) {
  if (id === "handcart") {
    const hand = await unit(scene, s, ph, man, id, 0);
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyG" && !e.repeat) hand.toggle();
    });
    return hand;
  }
  const list = parking(id);
  standSign(scene, ph);
  const all = await Promise.all(
    ["roadster", "rickshaw", "van", ...motors.filter((k) => !CARS.has(k) && !LATE.has(k))].flatMap((k) =>
      Array.from({ length: k === "sport" ? 2 : isMotor(k) ? 3 : 5 }, () => unit(scene, s, ph, man, k, 0)),
    ),
  );
  const stream = streamParking(all, list, s, ph);
  // These come when the game already runs: nobody waits for them.
  const late = (async () => {
    for (const id of LATE) for (let i = 0; i < (id === "tractor" ? 1 : 2); i++) {
      try {
        const u = await unit(scene, s, ph, man, id, 0);
        u.cart.body.setEnabled(false); u.model.visible = false; u.panel.hidden = true;
        u.panel.querySelector(".mount").onclick = mount;
        all.push(u); stream.look();
      } catch (e) { console.warn("No " + id, e); }
      await new Promise((go) => setTimeout(go, 60));
    }
  })();
  let current = all[0],
    forced = false,
    idle = 0,
    approach = 0;
  stream(current, false);
  current = list[0].live || all[0];
  let path = [];
  const distance = (u) =>
    !u.slot ? Infinity : Math.min(new V().copy(u.cart.body.translation()).distanceTo(s.p),
      // The tiller is reached at its bars, not at its wheels.
      u.id === "tiller" ? u.target().distanceTo(s.p) + 0.7 : Infinity);
  const available = () =>
    !s.jumpStage &&
    !s.action &&
    !s.fall &&
    !s.short &&
    !s.swim &&
    s.ground &&
    !s.pushing &&
    !s.boating &&
    !s.riding;
  // A vehicle put down here for him, whose it was before: he gets on it, or
  // it is only `left` standing there by one who ran.
  function deliver(id, at, yaw, bent, left = false) {
    const u = all.filter((u) => u.id === id && (u !== current || !(s.riding || s.pushing)))
      .sort((a, b) => !!a.slot - !!b.slot || distance(b) - distance(a))[0];
    if (!u) return false;
    stream.put(u, { id, bent, place: "taken", p: new V(at.x, at.y, at.z), q: new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), yaw), used: true });
    if (left) return true;
    current = u;
    path = route(u);
    approach = 9;
    return true;
  }
  function select() {
    if (approach || !available()) return;
    current = all.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  }
  // One that lies there is reached from its ends too, which are further from the saddle.
  const reach = (u) => (wide(u.id) || u.id === "tiller" || lying(u.cart.body) ? 2.8 : 2.15);
  function mount() {
    if (s.riding || (s.pushing && current.id === "tiller")) return current.ride.toggle();
    if (approach) {
      approach = 0;
      return;
    }
    select();
    if (!available() || distance(current) > reach(current)) return;
    if (current.ride.toggle() || (lying(current.cart.body) && current.ride.setUp(again))) return true;
    path = route(current);
    approach = lying(current.cart.body) ? 6 : 9;
    forced = false;
  }
  // Set up on its wheels, he gets on.
  function again() {
    // Out of the side he heaved an auto up from he may have to go round it.
    path = wide(current.id) ? route(current) : [];
    approach = wide(current.id) ? 5 : 3;
    forced = false;
  }
  // The way on foot to the side he gets on from, round the ends of the vehicle:
  // the cycle itself, and what it carries behind.
  function route(u) {
    if (lying(u.cart.body)) {
      const { p, model, solid, round } = u.ride.lift.spot();
      return wayRound(ph, model, u.cart.body, s.p, p, solid, round);
    }
    if (u.id === "tiller")
      return wayRound(ph, u.model, u.cart.body, s.p, u.target(), [[-0.46, 0.46, -1.5, 1.4]], [1, -1].flatMap((k) => [[k * 0.85, 1.75], [k * 0.88, 0], [k * 0.88, -1.8]]));
    if (isMotor(u.id)) {
      const [w, front, back, m] = AROUND[u.id] ? AROUND[u.id] : [0.42, 1.05, -1.08, 0.34];
      return wayRound(ph, u.model, u.cart.body, s.p, u.target(), [[-w, w, back, front]],
        [1, -1].flatMap((k) => [[k * (w + m), front + 0.4], [k * (w + m), 0], [k * (w + m), back - 0.4]]));
    }
    const w = u.id === "roadster" ? 0.2 : 0.66,
      back = u.id === "roadster" ? -1 : -1.75;
    return wayRound(
      ph,
      u.model,
      u.cart.body,
      s.p,
      u.target(),
      [[-0.3, 0.3, -0.45, 0.98], [-w, w, back, -0.42]],
      [1, -1].flatMap((k) => [[k * 0.72, 1.38], [k * (w + 0.36), -0.1], [k * (w + 0.36), back - 0.36]]),
    );
  }
  for (const u of all) {
    u.panel.hidden = true;
    u.panel.querySelector(".mount").onclick = mount;
  }
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "KeyR") mount();
    if (e.code === "KeyG" && current.slot && !approach) current.toggle();
  });
  function tick(dt, input) {
    if (!current.slot) return null;
    const speed = current.tick(dt, input);
    // One that falls over against him slides off him. Lying still it stays where it
    // is, and when he comes to set it up too: he pushed it along before him.
    const fallen = !s.riding && lying(current.cart.body), v = fallen && current.cart.body.linvel();
    ph.toppled = fallen ? current.cart.body : null;
    ph.heaving = fallen && !approach && Math.hypot(v.x, v.y, v.z) > 0.08;
    if (!approach) return speed;
    approach -= dt;
    // Standing there for a second and getting nowhere he has as good as run out of time.
    idle = s.speed < 0.15 && s.ground ? idle + dt : 0;
    if (idle > 1 && !forced && approach > 0.01) approach = idle = 0;
    // Wedged against a wall, a tree or the bank there may be no way to take hold of
    // it. He does not give up on it: it is put on its wheels, and he gets on.
    if (approach <= 0 && !forced && !s.fall && !s.action && !s.swim && s.ground && distance(current) < 3.2 && Math.hypot(input.x, input.y) <= 0.2) {
      const b = current.cart.body, down = lying(b), e = new T.Euler().setFromQuaternion(new T.Quaternion().copy(b.rotation()), "YXZ"), at = b.translation();
      forced = true;
      if (down) {
        const floor = ph.floor(new V(at.x, at.y + 0.6, at.z), 0.5, 2.5);
        b.setTranslation({ x: at.x, y: (floor?.y ?? at.y) + 0.04, z: at.z }, true);
        b.setRotation(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), e.y), true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      } else {
        const stand = ph.foothold(current.target(), b);
        if (stand) { s.p.copy(stand); ph.place(); }
      }
      path = route(current); approach = 5;
      return speed;
    }
    if (
      s.jumpStage ||
      s.fall ||
      s.action ||
      s.swim ||
      approach <= 0 ||
      Math.hypot(input.x, input.y) > 0.2
    ) {
      approach = 0;
      return speed;
    }
    // An auto on its side is not walked round: they heave it up from where they stand.
    if (wide(current.id) && lying(current.cart.body) && distance(current) < 3 && current.ride.setUp(again)) {
      approach = 0;
      return speed;
    }
    // He cannot get round to the place meant for it: from where he has got to.
    // Nor does he wade on through one that lies against him, pushing it along.
    if ((approach < 4 || ph.beneath) && lying(current.cart.body) && distance(current) < 2) {
      if (current.ride.setUp(again, 2)) approach = 0;
      return speed;
    }
    const last = !path.length,
      d = (path[0]?.clone() || current.target()).sub(s.p).setY(0),
      l = d.length();
    if (!last && l < 0.32) path.shift();
    // Beside it: half turned to the vehicle, and on without a pause.
    const f = new V(0, 0, 1).applyQuaternion(current.cart.body.rotation()),
      down = lying(current.cart.body),
      face = down ? current.ride.lift.spot().face : Math.atan2(f.x, f.z) - (current.id === "tiller" ? 0 : current.sides.k * 0.5),
      off = Math.atan2(Math.sin(face - s.angle), Math.cos(face - s.angle));
    if (last && l < 0.2 && Math.abs(off) < 0.6 && s.speed < 0.44 && (down ? current.ride.setUp(again) : current.ride.toggle())) {
      approach = 0;
      return speed;
    }
    // On his own legs: the walk he always has, steered from here.
    // Round one that lies there he goes with care, or he shoves it about.
    const pace = down ? 1.35 : 2.6;
    s.walkTo = {
      go: d.multiplyScalar((last ? T.MathUtils.clamp(l * 3.2, l > 0.05 ? 0.3 : 0, pace) : pace) / Math.max(0.01, l)),
      face: last && l < 0.55 ? face : null,
    };
    return speed;
  }
  let previous = current;
  return {
    list,
    all,
    list,
    late,
    deliver,
    park(dt, input) {
      stream(current, false);
      for (const u of all) if (u.slot) u.tick(dt, input, true);
    },
    tick,
    get cart() {
      return current.cart;
    },
    // What the button with the door offers (player/hud.js).
    board: {
      get going() {
        return !!approach && !s.riding;
      },
      get on() {
        return !s.riding && !s.pushing && available() && (!!approach || distance(current) <= reach(current));
      },
      get down() {
        return !!current.slot && lying(current.cart.body);
      },
      get far() {
        return distance(current);
      },
      get door() {
        return wide(current.id);
      },
      go: mount,
    },
    get id() {
      return current.id;
    },
    get model() {
      return current.model;
    },
    get grip() {
      return current.grip;
    },
    get error() {
      return current.error;
    },
    toggle: () => current.toggle(),
    ride: {
      toggle: mount,
      get metrics() {
        return current.ride.metrics;
      },
      get motor() {
        return s.riding && current.ride.motor ? current : null;
      },
      tick(dt, input) {
        stream(current, s.pushing || s.riding || approach);
        if (!current.slot) select();
        if (!current.slot) {
          for (const u of all) if (u.slot) u.tick(dt, input, true);
          return false;
        }
        for (const u of all)
          if (u.slot && u !== current) u.tick(dt, input, true);
        return current.ride.tick(dt, input);
      },
    },
    restore() {
      previous.restore();
    },
    paint() {
      select();
      if (!current.slot) return;
      for (const u of all)
        if (u.slot && u !== current) {
          u.panel.hidden = true;
          u.cart.sync(u.model);
        }
      current.paint();
      previous = current;
      if (!s.riding && !s.pushing) {
        current.panel.hidden =
          !available() || (!approach && distance(current) > reach(current));
        say(
          current.panel.querySelector(".mount"),
          approach ? "বাতিল" : current.label + " চালান" + key("R"),
        );
        current.panel.querySelector(".mount").hidden = true;
        current.button.hidden = !!approach || !current.near() || wide(current.id) || current.id === "tiller";
      }
    },
  };
}

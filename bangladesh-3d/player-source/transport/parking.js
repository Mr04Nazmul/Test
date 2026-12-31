import * as T from "three";
import layout from "../layout.json";
import { sites, fallow, roads as lanes } from "../land.js";
import { lying } from "./lift.js";
import spots from "./motor/spots.json";
import { isMotor, make } from "./motor/drive.js";
const V = T.Vector3,
  up = new V(0, 1, 0);
const roads = new Map(lanes.map((r) => [r.id, r.width]));
export function parking(primary) {
  const list = [];
  function add(id, place, x, z, yaw, first = false) {
    const p = new V(x, 2.15, z);
    const apart = (a) => (isMotor(id) && isMotor(a.id) ? 1.1 : isMotor(a.id) || isMotor(id) ? (id === "roadster" && isMotor(a.id) && make(a.id).wheels < 3 ? 2.2 : 2.9) : 3.85);
    if (list.some((a) => a.p.distanceTo(p) < apart(a))) return;
    list.push({
      id,
      place,
      p,
      q: new T.Quaternion().setFromAxisAngle(up, yaw),
      first,
    });
  }
  const types = ["roadster", "rickshaw", "van"];
  const cycle = isMotor(primary) ? "roadster" : primary;
  [cycle, ...types.filter((k) => k !== cycle), "roadster"].slice(0, 4).forEach(
    (id, i) =>
      add(id, "bazaar", -32.01 + [0, -5, 10, 16][i], 96.48, Math.PI / 2, true),
  );
  // Autos queue at their stand, motorcycles stand in rows between the shops, in
  // yards and before offices: each spot measured by motor/find-spots.mjs.
  for (const [id, place, x, z, yaw] of spots) if (id !== "family") add(id, place, x, z, yaw);
  // The tiller and the tractor stand on the land they are meant to plough.
  let field = 0;
  for (const b of sites) if (fallow(b)) {
    const at = (x, z) => [b.x + x * Math.cos(b.a) + z * Math.sin(b.a), b.z - x * Math.sin(b.a) + z * Math.cos(b.a)];
    add("tiller", b.id, ...at(4, 8.6), b.a + Math.PI);
    if (field++ % 2 === 0) add("tractor", b.id, ...at(9.4, 8), b.a + Math.PI);
  }
  if (isMotor(primary)) add(primary, "bazaar", -32.01, 98.9, Math.PI / 2, true);
  // Face along the road with the mounting side away from the building.
  let home = 0,
    shop = 0;
  for (const b of [...layout.buildings, ...sites]) {
    const kind = b.kind || b.type;
    if (kind === "graves" || kind === "board" || kind === "manor" || !b.access) continue;
    let id = "roadster";
    if (kind === "home") {
      if (home++ % 2) continue;
      if (home % 7 === 0) id = "van";
    } else if (
      kind === "farm" ||
      ["hardware", "rice", "agriculture", "fish"].includes(kind)
    )
      id = "van";
    else if (["primary", "secondary", "madrasa", "cycle"].includes(kind))
      id = "roadster";
    else if (
      [
        "stand",
        "bus",
        "clinic",
        "mosque",
        "masjid",
        "council",
        "hall",
        "eidgah",
      ].includes(kind)
    )
      id = "rickshaw";
    else {
      if (shop++ % 2) continue;
      id = types[shop % 3];
    }
    const [[gx, gz], [rx, rz]] = b.access;
    const angle = Math.atan2(rx - gx, rz - gz);
    const inward = new V(Math.sin(angle), 0, Math.cos(angle));
    const side = new V(inward.z, 0, -inward.x);
    const gap = Math.hypot(rx - gx, rz - gz);
    // Between the two rows of the market the way stays free: cycles only, at the wall.
    const lane = kind === "shop" && gap < 3;
    if (lane) id = "roadster";
    const verge = lane ? gap - 0.5 : Math.min(gap - 0.75, (roads.get(b.street) || 4) / 2 + 0.85);
    for (const shift of kind === "stand"
      ? [-3.5, 1, 5.5]
      : [kind === "home" ? (b.id === "home-136" ? -3.1 : 3.1) : lane ? 2.9 : 2.25]) {
      const pos = new V(rx, 0, rz)
        .addScaledVector(inward, -verge)
        .addScaledVector(side, shift);
      add(id, b.id, pos.x, pos.z, angle + Math.PI / 2);
      const own = list.at(-1);
      if (id !== "roadster" && own?.place === b.id && own.id === id) own.road = inward.clone();
    }
  }
  return list;
}

// So far off one is set out and taken away again: small enough there that nobody
// sees it come.
const IN = 34, OUT = 41;
export function streamParking(all, list, s, ph) {
  // Somebody has seen to the engine by the time he is back; the dents remain.
  const keep = (u) => { const a = ph.wreck?.wounds.get(u.cart)?.save(); if (a) a.whole = Math.max(0.6, a.whole); return a; };
  const zero = new V();
  let prior = null,
    again = 0;
  // Half as wide as it is, or as long where it may stand across.
  const SIZE = { roadster: 0.5, commuter: 0.6, naked: 0.6, sport: 0.6, tractor: 1.5, family: 1.5, pickup: 1.5 };
  // How far it can be ridden straight on: walls, trees and other vehicles count.
  function clear(p, q, own, here) {
    const hit = ph.world.castShape(
      { x: p.x, y: p.y + 0.75, z: p.z }, q, new V(0, 0, 1).applyQuaternion(q),
      new ph.R.Cuboid(0.62, 0.35, 0.3), 0, 8, true,
      ph.R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, own,
      (c) => { const b = c.parent(); return !b?.isDynamic() || !!b.userData?.vehicle; },
    );
    let free = hit ? hit.time_of_impact : 8;
    // One set out in this same step is not found by a cast, one farther off is not
    // there yet; both will be by the time he rides.
    const fw = new V(0, 0, 1).applyQuaternion(q);
    for (const o of list) {
      if (o.p === here || Math.abs(o.p.x - p.x) > 11 || Math.abs(o.p.z - p.z) > 11) continue;
      const d = o.p.clone().sub(p).setY(0), on = d.dot(fw), room = SIZE[o.id] || 0.95;
      if (on > 0 && Math.abs(d.x * fw.z - d.z * fw.x) < room + 0.62) free = Math.min(free, Math.max(0, on - 1.4 - room));
    }
    return free;
  }
  function activate(slot, u) {
    const { p, q } = slot;
    if (!slot.used && !slot.first) {
      // Query the loaded road tiles and solid geometry at both axles and entry.
      const probes = [
        [0, 0.55],
        [0, -(slot.id === "roadster" ? 0.53 : 1.16)],
        [-0.63, 0],
        [0, 0],
      ];
      if (isMotor(slot.id)) {
        const m = make(slot.id), w = m.track || 0.4;
        probes.splice(0, probes.length, [0, m.front], [0, m.rear], [-w - 0.42, 0], [0, 0], [w + 0.1, m.rear], [-w - 0.1, m.rear]);
      } else if (slot.id !== "roadster") probes.push([-0.62, -1.1], [0.62, -1.1]);
      const stand = (p, q) => {
        const ground = probes.map(([x, z]) =>
          ph.footing(new V(x, 0, z).applyQuaternion(q).add(p), u.cart.body),
        );
        return ground.some((g) => !g || g.y < 1.84 || g.y > 2.38) ? null : ground[3].y + 0.025;
      };
      if (slot.road) {
        // Three wheels cannot be lifted out of a row. They stand turned a little to
        // the road, so that straight ahead goes past whatever is parked in front.
        let best = null;
        for (const [turn, out, back = 0] of [[0.5, 0], [0.5, 0.45], [0.3, 0.2], [0.2, 0.6], [0.7, 0.8], [0, 0], [0.5, 1.1], [0.3, 1.4], [0.15, 1.4], [0.8, 1.4], [0.3, 0.2, 1.8], [0.5, 1.1, 1.8], [0, 0, 1.8]]) {
          const at = p.clone().addScaledVector(slot.road, out).addScaledVector(new V(0, 0, 1).applyQuaternion(q), -back),
            to = new T.Quaternion().setFromAxisAngle(up, -turn).multiply(q),
            y = stand(at, to);
          if (y === null) continue;
          at.y = y;
          const free = clear(at, to, u.cart.body, p);
          if (!best || free > best.free + 0.5) best = { at, to, free };
          if (free > 5.5) break;
        }
        if (!best) return false;
        // Its place by the road may only not be there yet: look again before it is
        // left behind something.
        if (best.free <= 5.5 && (slot.looked = (slot.looked || 0) + 1) < 3) return false;
        p.copy(best.at);
        q.copy(best.to);
      } else {
        const y = stand(p, q);
        if (y === null) return false;
        p.y = y;
      }
    }
    const body = u.cart.body;
    body.setEnabled(true);
    body.setTranslation(p, true);
    body.setRotation(q, true);
    body.setLinvel(zero, true);
    body.setAngvel(zero, true);
    u.slot = slot;
    slot.live = u;
    slot.used = true;
    u.model.visible = true;
    u.dress?.(slot);
    // As it was left there: the dents stay in it.
    const old = ph.wreck?.wounds.get(u.cart);
    if (old || slot.bent) ph.wreck?.wound(u.cart, u.model, u.id).mend(slot.bent);
    return true;
  }
  for (const u of all) {
    u.cart.body.setEnabled(false);
    u.model.visible = false;
    u.panel.hidden = true;
  }
  stream.look = () => (prior = null);
  // Takes `u` from wherever it stands and puts it into `slot`.
  stream.put = (u, slot) => {
    if (u.slot) {
      u.slot.p.copy(u.cart.body.translation());
      u.slot.q.copy(u.cart.body.rotation());
      u.slot.bent = keep(u);
      u.slot.live = null;
    }
    list.push(slot);
    activate(slot, u);
    prior = null;
  };
  return stream;
  function stream(current, locked) {
    // The ground may not have been there yet, or somebody stood in the way: look again.
    if (prior && prior.distanceToSquared(s.p) < 1 && !(again && !--again)) return;
    again = 0;
    prior = s.p.clone();
    for (const u of all) {
      if (!u.slot || (locked && u === current)) continue;
      const b = u.cart.body;
      u.slot.p.copy(b.translation());
      u.slot.q.copy(b.rotation());
      if (u.slot.p.distanceTo(s.p) > OUT) away(u);
    }
    function away(u) {
      const b = u.cart.body;
      {
        // Nobody leaves it lying in the road for long.
        if (lying(b)) u.slot.q.setFromAxisAngle(new V(0, 1, 0), new T.Euler().setFromQuaternion(u.slot.q, "YXZ").y);
        u.slot.bent = keep(u);
        u.slot.live = null;
        u.slot = null;
        u.model.visible = false;
        u.panel.hidden = true;
        b.setTranslation(new V(0, -100, 0), false);
        b.setEnabled(false);
      }
    }
    const dist = (a) => a.p.distanceToSquared(s.p);
    for (const slot of list
      .filter((a) => !a.live && dist(a) < IN ** 2)
      .sort((a, b) => dist(a) - dist(b))) {
      let vacant = all.find((u) => !u.slot && u.id === slot.id);
      // All of them stand further off: the furthest is taken for the one close by.
      if (!vacant && dist(slot) < 20 ** 2) {
        const far = all.filter((u) => u.slot && u.id === slot.id && u !== current && !u.slot.place?.startsWith("taken") && dist(u.slot) > 24 ** 2).sort((a, b) => dist(b.slot) - dist(a.slot))[0];
        if (far) { away(far); vacant = far; }
      }
      if (vacant && !activate(slot, vacant)) again = 40;
    }
  };
}

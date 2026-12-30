// What a crash does to things, before it does anything to him.
//
// A vehicle that runs into something is dented where it was hit: the sheet goes
// in, glass cracks and falls out, lamps go dark, bits fly off, and it is slower
// and smokes when it has had too much. A fence, a bench, a stall's table gives
// way and flies apart; a wall does not, but it loses plaster.
import * as T from "three";
import { breakAway } from "../districts.js";
import { fumes } from "../player/fumes.js";
const V = T.Vector3, Q = T.Quaternion, { clamp, lerp, smoothstep } = T.MathUtils, up = new V(0, 1, 0);
const { abs, hypot, random, min, max } = Math, any = (a) => a[(random() * a.length) | 0];
// How much of a blow each takes to heart, and what flies off it.
const FRAIL = { roadster: 1.5, rickshaw: 1.4, van: 1.3, handcart: 1, commuter: 1.15, naked: 1.1, sport: 1.15, cng: 1, easybike: 1, porag: 1.05, tractor: 0.35, tiller: 0.5, pickup: 0.7, family: 0.8 };
const BITS = 110, MARKS = 220;

export function wrecks(scene, ph, s) {
  // ---- pieces in the air and on the ground ---------------------------------
  const box = new T.BoxGeometry(1, 1, 1), bitM = new T.MeshStandardMaterial({ roughness: 0.75 });
  const flying = new T.InstancedMesh(box, bitM, BITS), bits = [], tmp = new T.Object3D(), tint = new T.Color();
  flying.name = "Bits"; flying.frustumCulled = false; flying.count = 0; flying.castShadow = true; flying.receiveShadow = true; flying.userData.preserve = true;
  flying.setColorAt(0, tint); scene.add(flying);
  const smoke = fumes(scene, [0.3, 0.29, 0.28]), dust = fumes(scene, [0.72, 0.62, 0.48]);
  function burst(at, dir, n, { size = [0.05, 0.02, 0.12], colour = ["#8a6a45"], speed = 3, spread = 1.6, high = 1.8, life = 26 } = {}) {
    const floor = ph.floor(at.clone(), 0.6, 3)?.y ?? at.y - 0.6;
    for (let i = 0; i < n; i++) {
      if (bits.length >= BITS) bits.shift();
      const k = 0.55 + random() * 0.9;
      bits.push({ p: at.clone().add(new V(random() - 0.5, (random() - 0.5) * 0.6, random() - 0.5).multiplyScalar(0.5)), v: dir.clone().multiplyScalar(speed * (0.35 + random() * 0.8)).add(new V((random() - 0.5) * 2 * spread, high * (0.3 + random()), (random() - 0.5) * 2 * spread)),
        q: new Q().random(), w: new V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(18), size: size.map((a) => a * k), colour: any(colour), floor, age: 0, life: life * (0.7 + random() * 0.5), still: false });
    }
  }
  const spin = new Q(), axis = new V();
  function pieces(dt) {
    for (let i = bits.length; i--; ) {
      const b = bits[i]; b.age += dt;
      if (b.age > b.life) { bits.splice(i, 1); continue; }
      if (b.still) continue;
      b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt);
      const w = b.w.length(); if (w > 0.01) b.q.premultiply(spin.setFromAxisAngle(axis.copy(b.w).divideScalar(w), w * dt));
      const low = b.floor + min(...b.size) * 0.5;
      if (b.p.y < low && b.v.y < 0) {
        b.p.y = low; b.v.y *= -0.28; b.v.x *= 0.55; b.v.z *= 0.55; b.w.multiplyScalar(0.4);
        if (hypot(b.v.x, b.v.y, b.v.z) < 0.35) {
          // It comes to rest on its flat side.
          const e = new T.Euler().setFromQuaternion(b.q, "YXZ"), flat = b.size.indexOf(min(...b.size));
          b.q.setFromEuler(new T.Euler(flat === 2 ? Math.PI / 2 : 0, e.y, flat === 0 ? Math.PI / 2 : 0, "YXZ")); b.still = true;
        }
      }
    }
    flying.count = bits.length; flying.visible = bits.length > 0;
    if (!bits.length) return;
    bits.forEach((b, i) => { const k = min(1, (b.life - b.age) * 1.5); tmp.position.copy(b.p); tmp.quaternion.copy(b.q); tmp.scale.set(b.size[0] * k, b.size[1] * k, b.size[2] * k); tmp.updateMatrix(); flying.setMatrixAt(i, tmp.matrix); flying.setColorAt(i, tint.set(b.colour)); });
    flying.instanceMatrix.needsUpdate = flying.instanceColor.needsUpdate = true;
  }
  // ---- what tyres leave on the road ---------------------------------------------
  const markM = new T.MeshBasicMaterial({ color: 0x14110e, transparent: true, opacity: 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), marks = new T.InstancedMesh(flat, markM, MARKS);
  marks.name = "Skids"; marks.frustumCulled = false; marks.count = 0; marks.userData.preserve = true; marks.renderOrder = 1; scene.add(marks);
  let nextMark = 0; const last = new WeakMap();
  function tyres(cart, dt) {
    const v = abs(cart.speed), slips = cart.skid || 0, b = cart.body, q = new Q().copy(b.rotation()), o = b.translation();
    for (const w of cart.axles || []) {
      const at = new V(w.x, 0, w.z).applyQuaternion(q).add(o), was = last.get(w);
      const on = w.ground && w.a && (slips > 0.3 || cart.drift > 0.25) && (!w.front || w.slide > 0.4) && v > 1.5;
      if (!on) { last.delete(w); continue; }
      if (!was) { last.set(w, at); continue; }
      const d = at.distanceTo(was); if (d < 0.22) continue;
      if (d < 2.4) {
        tmp.position.copy(at).lerp(was, 0.5); tmp.position.y = w.a.y + 0.012; tmp.rotation.set(0, Math.atan2(at.x - was.x, at.z - was.z), 0); tmp.scale.set(cart.axles.length < 3 ? 0.075 : 0.15, 1, d + 0.03); tmp.updateMatrix();
        marks.setMatrixAt(nextMark, tmp.matrix); nextMark = (nextMark + 1) % MARKS; marks.count = max(marks.count, nextMark); marks.instanceMatrix.needsUpdate = true;
        if (random() < 0.7) dust.emit(new V(at.x, w.a.y + 0.1, at.z), new V((random() - 0.5) * 0.8, 0.5, (random() - 0.5) * 0.8), { size: 0.12, grow: 0.9, life: 1.2, alpha: 0.26 });
      }
      last.set(w, at);
    }
    // Dry earth behind the wheels when it goes fast.
    if (v > 9 && random() < dt * (v - 6) * 1.3 && !s.wetGround) { const w = any(cart.axles), at = new V(w.x, 0.12, w.z - 0.3).applyQuaternion(q).add(o); if (w.ground) dust.emit(at, new V((random() - 0.5) * 0.6, 0.35, (random() - 0.5) * 0.6), { size: 0.1, grow: 1.1, life: 1.5, alpha: 0.13 }); }
  }

  // ---- a vehicle is hurt ------------------------------------------------------
  const wounds = new Map();
  let shattered;
  function cracked(m) {
    if (!shattered) {
      const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 256; g.fillStyle = "rgba(200,225,230,.22)"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(250,255,255,.95)";
      for (const [x, y] of [[70, 90], [185, 170]]) for (let i = 0; i < 17; i++) { let a = i / 17 * 6.283 + random() * 0.3, X = x, Y = y; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X, Y); for (let j = 0; j < 6; j++) { a += (random() - 0.5) * 0.7; X += Math.cos(a) * 18; Y += Math.sin(a) * 18; g.lineTo(X, Y); } g.stroke(); if (i % 5 === 0) { g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, 14 + i * 3.4, 0, 6.283); g.stroke(); } }
      shattered = new T.CanvasTexture(c); shattered.wrapS = shattered.wrapT = T.RepeatWrapping; shattered.colorSpace = T.SRGBColorSpace;
    }
    const n = m.clone(); n.map = shattered; n.color.set(0xffffff); n.opacity = 0.85; n.transparent = true; n.depthWrite = false; n.name = m.name; return n;
  }
  const NOT = /^(FrontL?|FrontR|RearL?|RearR|Front|Rear|Fork|Rotor|Fly|Pulley|Crank|PedalL|PedalR|Stand|Swing|Slider|whole|Painted boards)$/;
  // One for each vehicle: `model` as it is drawn, `cart` as it drives.
  function wound(cart, model, id = cart.kind) {
    let w = wounds.get(cart); if (w) return w;
    const parts = [], first = new Map(), list = [];
    const find = (o, skip) => { if (NOT.test(o.name)) return; if (o.isMesh && !skip) parts.push(o); for (const c of o.children) find(c, skip); };
    const inv = new T.Matrix4(), to = new T.Matrix4(), back = new T.Matrix4(), p = new V(), n = new V();
    function press([x, y, z], [dx, dy, dz], deep, R) {
      if (!parts.length) find(model);
      model.updateMatrixWorld(true); inv.copy(model.matrixWorld).invert();
      const at = new V(x, y, z), dir = new V(dx, dy, dz);
      for (const o of parts) {
        const g = o.geometry; if (!g.attributes.position) continue; if (!g.boundingSphere) g.computeBoundingSphere();
        to.multiplyMatrices(inv, o.matrixWorld); p.copy(g.boundingSphere.center).applyMatrix4(to); const big = to.getMaxScaleOnAxis();
        if (p.distanceTo(at) > g.boundingSphere.radius * big + R) continue;
        const name = o.material.name, glass = /^(Glass|Window)/.test(name), lamp = /^(Lamp|Lens)/.test(name);
        back.copy(to).invert(); let pos = g.attributes.position, own = o.userData.dented, near = 0;
        for (let i = 0, l = pos.count; i < l; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(to); const d = p.distanceTo(at); if (d >= R) continue;
          near++;
          if (!own) { first.set(o, first.get(o) || { g, m: o.material }); const a = new Float32Array(l * 3); for (let k = 0; k < l; k++) { a[k * 3] = pos.getX(k); a[k * 3 + 1] = pos.getY(k); a[k * 3 + 2] = pos.getZ(k); } const h = new T.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) h.setAttribute(k, v); h.setAttribute("position", pos = new T.BufferAttribute(a, 3)); if (g.attributes.normal) { const N = g.attributes.normal, b = new Float32Array(l * 3); for (let k = 0; k < l; k++) { b[k * 3] = N.getX(k); b[k * 3 + 1] = N.getY(k); b[k * 3 + 2] = N.getZ(k); } h.setAttribute("normal", new T.BufferAttribute(b, 3)); } h.setIndex(g.index); h.boundingSphere = g.boundingSphere.clone(); h.boundingBox = g.boundingBox; o.geometry = h; o.userData.dented = own = true; }
          // Sheet folds as it goes in: not every place gives way alike.
          const f = (1 - (d / R) ** 2) ** 2, fold = 0.72 + 0.5 * Math.sin(p.x * 23 + p.y * 9) * Math.sin(p.z * 19 - p.y * 17);
          const N = o.geometry.attributes.normal;
          if (N) { n.fromBufferAttribute(N, i).transformDirection(to); const s_ = dir.dot(n) * deep * 4 * (1 - (d / R) ** 2) / (R * R); n.addScaledVector(p, s_).addScaledVector(at, -s_).addScaledVector(dir, 0.35 * (fold - 0.72)).transformDirection(back); N.setXYZ(i, n.x, n.y, n.z); }
          p.addScaledVector(dir, deep * f * fold); p.y -= deep * 0.18 * f;
          p.applyMatrix4(back); pos.setXYZ(i, p.x, p.y, p.z);
        }
        if (!near) continue;
        pos.needsUpdate = true; if (o.geometry.attributes.normal) o.geometry.attributes.normal.needsUpdate = true;
        if (lamp && deep > 0.05) { first.set(o, first.get(o) || { g, m: o.material }); const m = o.material; m.userData.broken = true; m.emissiveIntensity = 0; }
        if (glass && deep > 0.04) { const f = first.get(o) || { g, m: o.material }; first.set(o, f); if (o.material === f.m) o.material = cracked(f.m); else if (deep > 0.09) o.visible = false; }
      }
      model.userData.bent = (model.userData.bent || 0) + 1;
    }
    w = {
      cart, id, list,
      get whole() { return cart.whole ?? 1; },
      // `dir` the way the blow goes, `from` where it struck, in the world.
      take(from, dir, jolt) {
        const hard = (jolt - 1.8) * (FRAIL[id] || 1); if (hard <= 0) return 0;
        const q = new Q().copy(cart.body.rotation()).invert(), at = from.clone().sub(cart.body.translation()).applyQuaternion(q), d = dir.clone().applyQuaternion(q).normalize();
        const deep = clamp(hard * 0.026, 0.012, 0.2), R = clamp(0.34 + hard * 0.05, 0.36, 0.85), dent = [at.toArray(), d.toArray(), deep, R];
        if (list.length < 14) { list.push(dent); press(...dent); }
        cart.whole = max(0, (cart.whole ?? 1) - 0.019 * hard ** 1.3);
        return deep;
      },
      save: () => (list.length || (cart.whole ?? 1) < 1 ? { whole: cart.whole ?? 1, list: list.slice() } : null),
      // As new, or as it was left there.
      mend(old) {
        if (list.length || first.size) { for (const [o, { g, m }] of first) { o.geometry = g; m.userData.broken = false; o.material = m; o.visible = true; o.userData.dented = false; } first.clear(); list.length = 0; model.userData.bent = (model.userData.bent || 0) + 1; }
        cart.whole = old?.whole ?? 1;
        for (const d of old?.list || []) { list.push(d); press(...d); }
      },
      model,
    };
    wounds.set(cart, w); return w;
  }

  // ---- things that stand in the way and give way -------------------------------
  const GLUED = /^(ground|road|surface|atmosphere|water|Bits|Skids|Smoke|whole)$/, m4 = new T.Matrix4(), i4 = new T.Matrix4(), c3 = new V(), e3 = new T.Box3();
  let still = [], stilled = -1;
  function standing() {
    if (stilled >= 0 && s.t - stilled < 20) return still;
    stilled = s.t; still = [];
    scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || GLUED.test(o.name) || !o.geometry?.attributes?.position || !o.geometry.index && !o.isInstancedMesh && o.geometry.attributes.position.count < 3) return; let r = o; while (r) { if (r.userData?.moves || r === flying) return; r = r.parent; } if (wounded.has(o)) return; still.push(o); });
    return still;
  }
  const wounded = { has: (o) => { for (const w of wounds.values()) { let r = o; while (r) { if (r === w.model) return true; r = r.parent; } } return false; } };
  // Takes out of the picture whatever is drawn inside this box. Gives how much, and its colour.
  function vanish(pos, half, q) {
    i4.compose(pos, q, new V(1, 1, 1)).invert(); let { n, colour } = breakAway(pos, half, q); const reach = half.length();
    const inside = (v, x = 0.05) => { v.applyMatrix4(i4); return abs(v.x) < half.x + x && abs(v.y) < half.y + x && abs(v.z) < half.z + x; };
    for (const o of standing()) {
      if (!o.parent || o.parent.name === "New neighbourhoods") continue; // drawn anew from its own lists
      if (o.isBatchedMesh) continue;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      if (o.isInstancedMesh) {
        const a = o.instanceMatrix.array, M = o.matrixWorld, r = g.boundingSphere.radius; if (r > 6) continue; let hit = false;
        for (let i = 0; i < o.count; i++) { const k = i * 16; if (abs(a[k + 12] + M.elements[12] - pos.x) > reach + 2 || abs(a[k + 14] + M.elements[14] - pos.z) > reach + 2 || !a[k] && !a[k + 1] && !a[k + 2]) continue; o.getMatrixAt(i, m4); m4.premultiply(M); c3.copy(g.boundingSphere.center).applyMatrix4(m4); if (r * m4.getMaxScaleOnAxis() > reach + 0.6 || !inside(c3)) continue; if (o.instanceColor) { o.getColorAt(i, tint); colour ??= "#" + tint.getHexString(); } m4.makeScale(0, 0, 0).setPosition(pos.x, -90, pos.z); o.setMatrixAt(i, m4); hit = true; n += 20; }
        if (hit) { o.instanceMatrix.needsUpdate = true; colour ??= "#" + o.material.color?.getHexString?.(); }
        continue;
      }
      c3.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const far = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (c3.distanceTo(pos) > far + reach) continue;
      const P = g.attributes.position, I = g.index; if (!I || Array.isArray(o.material)) continue;
      let list = null;
      for (let i = 0, l = I.count; i < l; i += 3) {
        const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (a === b) continue;
        c3.set((P.getX(a) + P.getX(b) + P.getX(c)) / 3, (P.getY(a) + P.getY(b) + P.getY(c)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3).applyMatrix4(o.matrixWorld);
        if (abs(c3.x - pos.x) > reach + 0.1 || abs(c3.z - pos.z) > reach + 0.1 || !inside(c3)) continue; (list ??= []).push(i);
      }
      if (!list) continue;
      if (!o.userData.holed) { const h = new T.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) h.setAttribute(k, v); h.setIndex(I.clone()); h.groups = g.groups; h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.userData = g.userData; o.geometry = h; o.userData.holed = true; }
      const X = o.geometry.index; for (const i of list) { X.setX(i + 1, X.getX(i)); X.setX(i + 2, X.getX(i)); } X.needsUpdate = true; n += list.length;
      const C = g.attributes.color, k = I.getX(list[0]); if (C) colour ??= "#" + tint.setRGB(C.getX(k), C.getY(k), C.getZ(k)).multiply(o.material.color ?? tint.clone().set(1, 1, 1)).getHexString(); else colour ??= "#" + (o.material.color?.getHexString() ?? "8a6a45");
    }
    return { n, colour };
  }
  const weight = ({ size: z, type }) => (type === "fence" ? 14 : clamp(z.x * z.y * z.z * 130, 4, 70));
  function gives({ size: z, type, q, pos }, low) {
    if (abs(q.x) + abs(q.z) > 0.25 || pos.y - z.y / 2 > low + 0.95) return false;
    const a = min(z.x, z.z), b = max(z.x, z.z);
    if (type === "fence") return z.y < 1.7;
    if (type !== "wood" || z.y < 0.12) return false;
    return a <= 0.17 && b <= 0.17 ? z.y <= 1.45 : a <= 0.2 ? z.y <= 1.6 && b < 4 : z.y <= 1.05 && a * b * z.y < 1.7;
  }
  const ahead = new V(), turn = new Q();
  // Just before the step of the world: what would stop it, does not.
  function through(cart, dt) {
    const v = cart.body.linvel(), speed = hypot(v.x, v.z), M = cart.mass || 160, least = M > 180 ? 3 : 5.2;
    if (speed < least || !ph.near) return 0;
    const q = turn.copy(cart.body.rotation()), h = cart.half || [0.35, 1, 0], o = cart.body.translation(), k = Math.min(0.5, speed * dt * 2 + 0.12);
    ahead.set(0, 0.62, h[2]).applyQuaternion(q).add(o); ahead.x += v.x / speed * k; ahead.z += v.z / speed * k;
    let lost = 0;
    for (const rec of ph.near(ahead, new V(h[0] + 0.06, 0.42, h[1] + 0.06), q)) {
      if (rec.firm || !gives(rec, o.y)) continue;
      const { pos, size, q: rq } = rec, long = max(size.x, size.z), alongX = size.x >= size.z;
      let at = pos.clone(), half = new V(size.x / 2, size.y / 2 + 0.12, size.z / 2), rest = [];
      if (long > 2.3) {
        // Of a long fence only the part goes that he drives through.
        const l = new V().copy(o).add(new V(v.x / speed, 0, v.z / speed).multiplyScalar(h[1])).sub(pos).applyQuaternion(new Q().copy(rq).invert()), c = clamp(alongX ? l.x : l.z, -long / 2, long / 2), g = h[0] + 0.45, a = max(-long / 2, c - g), b = min(long / 2, c + g);
        const piece = (x0, x1) => { const m = (x0 + x1) / 2, w = x1 - x0, off = new V(alongX ? m : 0, 0, alongX ? 0 : m).applyQuaternion(rq); return { pos: pos.clone().add(off), size: alongX ? new V(w, size.y, size.z) : new V(size.x, size.y, w), q: rq, type: rec.type }; };
        if (a > -long / 2 + 0.15) rest.push(piece(-long / 2, a)); if (b < long / 2 - 0.15) rest.push(piece(b, long / 2));
        const mid = piece(a, b); at = mid.pos; half = mid.size.clone().multiplyScalar(0.5); half.y += 0.12;
      }
      if (alongX) half.z += 0.07; else half.x += 0.07;
      const seen = vanish(at, half, rq); if (seen.n < 2) { rec.firm = true; continue; }
      ph.shatter(rec, rest);
      const m = weight(rec), dir = new V(v.x / speed, 0.1, v.z / speed), c = seen.colour && seen.colour !== "#ffffff" ? seen.colour : "#8d6b43", t = new T.Color(c);
      burst(at.clone(), dir, clamp(8 + m * 0.25, 8, 20) | 0, { size: rec.type === "fence" ? [0.035, 0.03, 0.5] : [0.07, 0.025, 0.34], colour: [c, "#" + t.clone().multiplyScalar(0.7).getHexString(), "#" + t.clone().lerp(new T.Color("#d8b98a"), 0.4).getHexString()], speed: speed * 0.75, high: 1.6 + speed * 0.12 });
      for (let i = 0; i < 5; i++) dust.emit(at.clone().add(new V(random() - 0.5, random() * 0.5, random() - 0.5)), new V(v.x * 0.15, 0.4, v.z * 0.15), { size: 0.18, grow: 0.9, life: 1.3, alpha: 0.3 });
      lost += m; s.broke = { at: at.clone(), k: min(1, 0.4 + speed * 0.05) }; api.broken.push({ at: at.clone(), t: s.t, m });
    }
    if (!lost) return 0;
    const keep = M / (M + lost * 0.9), b = cart.body.linvel(); cart.body.setLinvel({ x: b.x * keep, y: b.y, z: b.z * keep }, true);
    const w = wounds.get(cart); if (w && speed > 6) w.take(new V(0, 0.55, h[2] + h[1]).applyQuaternion(q).add(o), new V(-v.x, 0, -v.z), 2.2 + lost * 0.02 + speed * 0.05);
    return speed * (1 - keep);
  }
  // It has lost speed that no brake took: where, and what gave.
  function blow(cart, model, before) {
    const now = cart.body.linvel(), d = new V(now.x - before.x, 0, now.z - before.z), jolt = d.length(); if (jolt < 1.6) return 0;
    const w = wound(cart, model), q = turn.copy(cart.body.rotation()), h = cart.half || [0.3, 0.95, 0], push = d.clone().divideScalar(jolt), l = push.clone().negate().applyQuaternion(q.clone().invert());
    // The place on its outline that looks towards the blow.
    const k = min(h[0] / max(1e-3, abs(l.x)), h[1] / max(1e-3, abs(l.z))), side = (random() - 0.5) * 0.5, at = new V(clamp(l.x * k + (abs(l.z) > 0.7 ? side * h[0] : 0), -h[0], h[0]), 0.52 + random() * 0.25, clamp(l.z * k, -h[1], h[1]) + h[2]).applyQuaternion(q).add(cart.body.translation());
    const deep = w.take(at, push, jolt);
    if (deep) {
      const paint = colourOf(model); if (jolt > 2.6) burst(at, push, min(14, 2 + jolt * 0.9) | 0, { size: [0.045, 0.012, 0.075], colour: [paint, "#1b1d1f", "#c9d3d6", "#e8eef0"], speed: 1.2 + jolt * 0.2, high: 1.5 + jolt * 0.12, life: 18 });
      for (let i = 0; i < min(9, jolt); i++) dust.emit(at, new V((random() - 0.5) * 2, 0.7 * random(), (random() - 0.5) * 2).addScaledVector(push, 0.8), { size: 0.14, grow: 1, life: 1.3, alpha: 0.3 });
      // A wall loses plaster, and whoever stood parked there gets his share.
      if (jolt > 4) burst(at.clone().addScaledVector(push, -0.1), push, 5, { size: [0.05, 0.04, 0.06], colour: ["#a8957c", "#8f5a3f", "#b9ad9b"], speed: 1.4, high: 1.2, life: 20 });
      for (const u of ph.transport?.all || []) if (u.slot && u.cart !== cart && hit(u.cart, at)) wound(u.cart, u.model).take(at, push.clone().negate(), jolt * 0.9);
      for (const a of ph.police?.cars || []) if (a.car !== cart && hit(a.car, at)) wound(a.car, a.g).take(at, push.clone().negate(), jolt * 0.7);
    }
    return jolt;
  }
  const hit = (c, at) => { if (!c.body.isEnabled()) return false; const p = at.clone().sub(c.body.translation()).applyQuaternion(new Q().copy(c.body.rotation()).invert()), h = c.half || [0.3, 0.95, 0]; return abs(p.x) < h[0] + 0.45 && abs(p.z - h[2]) < h[1] + 0.45 && abs(p.y) < 2; };
  const coats = new WeakMap();
  function colourOf(model) { let c = coats.get(model); if (!c) { model.traverse((o) => { if (!c && o.isMesh && /^Paint/.test(o.material.name)) c = "#" + o.material.color.getHexString(); }); coats.set(model, c ??= "#6d7478"); } return c; }

  // ---- every step -----------------------------------------------------------------
  let puff = 0;
  function tick(dt) {
    if (!(dt > 0)) return;
    pieces(dt); smoke.update(dt); dust.update(dt);
    if (++puff % 3) return;
    for (const { cart, id } of wounds.values()) {
      const a = cart.whole ?? 1; if (a > 0.5 || !cart.body.isEnabled() || /^(roadster|rickshaw|van|handcart)$/.test(id)) continue;
      const o = cart.body.translation(); if (hypot(o.x - s.p.x, o.z - s.p.z) > 60) continue;
      if (random() < (0.6 - a) * 0.9) { const h = cart.half || [0.3, 0.9, 0], v = cart.body.linvel(), nose = /^(pickup|family|tractor)$/.test(id) ? h[1] * 0.72 : -h[1] * 0.4, at = new V((random() - 0.5) * h[0], 0.95, nose + h[2]).applyQuaternion(turn.copy(cart.body.rotation())).add(o); smoke.emit(at, new V(v.x * 0.5, 0.9, v.z * 0.5), { size: 0.16, grow: 1.3, life: 2.6, alpha: lerp(0.5, 0.2, a / 0.5) }); }
    }
  }
  const api = { wound, blow, through, tyres, burst, tick, wounds, vanish, broken: [], smoke, dust };
  return api;
}

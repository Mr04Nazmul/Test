// The hands of the player, for bake-joints.mjs. In the model every finger has three
// short bones that begin in the webs, a centimetre or two past the knuckles, and the
// skin of one finger hangs partly on its neighbour. Here the joints go where the
// folds of the palm are painted, and each finger is held by its own bones alone.
//
// Folds in millimetres from the wrist along the hand, read off the palms:
// knuckle (a phalanx length behind the middle joint), middle joint, end joint.
const folds = {
  Left: { Index: [105, 149, 175], Middle: [107, 154, 181], Ring: [101, 143, 169], Pinky: [86, 117, 136], Thumb: [27, 77, 105] },
  Right: { Index: [98, 141, 163.5], Middle: [96, 142.5, 169], Ring: [92, 134, 157.5], Pinky: [75, 105.5, 121], Thumb: [18, 67, 96] },
};
// The knuckles stand in a row, from the thumb's side to the other, in metres.
const across = { Index: 0.018, Middle: 0, Ring: -0.016, Pinky: -0.029 };
const step = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const sub = (a, b) => a.map((x, k) => x - b[k]),
  add = (a, b, s = 1) => a.map((x, k) => x + b[k] * s),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len = (a) => Math.hypot(...a),
  mix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);

// list: points {p, w, near}. inverse(name): 16 numbers, column by column.
export function bindHands(list, names, inverse) {
  const moved = [];
  for (const side of ["Left", "Right"]) {
    const m = inverse(side + "Hand"),
      own = (p) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]),
      back = (q) => {
        const d = [q[0] - m[12], q[1] - m[13], q[2] - m[14]];
        return [0, 1, 2].map((c) => m[4 * c] * d[0] + m[4 * c + 1] * d[1] + m[4 * c + 2] * d[2]);
      };
    const id = (n) => names.indexOf(side + "Hand" + n),
      palm = names.indexOf(side + "Hand");
    const old = (n) => {
      const b = inverse(side + "Hand" + n);
      return own([0, 1, 2].map((r) => -(b[4 * r] * b[12] + b[4 * r + 1] * b[13] + b[4 * r + 2] * b[14])));
    };
    const hand = [];
    list.forEach((q, i) => {
      const h = own(q.p);
      if (h[1] > -0.02 && h[1] < 0.24 && Math.abs(h[0]) < 0.09 && Math.abs(h[2]) < 0.14) hand.push([i, h]);
    });
    const place = new Map(hand),
      digits = ["Index", "Middle", "Ring", "Pinky", "Thumb"];
    // The line through the middle of each finger, from the skin itself.
    const line = {};
    const belongs = new Map();
    for (const d of digits) {
      const a = old(d + "1"),
        b = old(d + "4"),
        way = sub(b, a).map((x) => x / len(sub(b, a)));
      // The skin just beyond the last bone; from there to the very tip.
      const end = add(b, way, d === "Pinky" ? 0.006 : 0.016);
      let [i] = hand.reduce((m, [i, h]) => (len(sub(h, end)) < m[1] ? [i, len(sub(h, end))] : m), [0, 9]);
      for (;;) {
        const next = [...list[i].near.keys()].filter((j) => place.has(j)).reduce((m, j) => (dot(place.get(j), way) > dot(place.get(m), way) ? j : m), i);
        if (next === i) break;
        i = next;
      }
      const tip = [i];
      line[d] = { a, way, tip: place.get(tip[0]), root: tip[0] };
    }
    // Which finger a point is on: the nearest tip along the surface.
    const heap = [];
    const far = new Map();
    // A short finger starts later, or it would claim its neighbour's root.
    for (const d of digits) heap.push([0.12 - (line[d].tip[1] - folds[side][d][0] / 1000), line[d].root, d]);
    while (heap.length) {
      let k = 0;
      for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[k][0]) k = i;
      const [t, i, d] = heap.splice(k, 1)[0];
      if (far.has(i)) continue;
      far.set(i, t);
      belongs.set(i, d);
      if (t > 0.18) continue;
      for (const [j, l] of list[i].near) if (place.has(j) && !far.has(j)) heap.push([t + l, j, d]);
    }
    if (process.env.SHOW) for (const d of digits) console.log(side, d, 'tip', line[d].tip.map((x) => +(x * 1000).toFixed(1)), 'a', line[d].a.map((x) => +(x * 1000).toFixed(1)), 'way', line[d].way.map((x) => +x.toFixed(2)), 'n', [...belongs.values()].filter((x) => x === d).length, 'of', hand.length, 'lowest', Math.min(...hand.filter(([i]) => belongs.get(i) === d).map(([, h]) => h[1])).toFixed(3));
    const joints = {};
    for (const d of digits) {
      const mm = folds[side][d].map((x) => x / 1000),
        L = line[d];
      const ring = (y) => {
        // Middle of the skin of this finger around height y, across its own direction.
        const c = L.a.map((x, k) => x + (L.way[k] * (y - L.a[1])) / L.way[1]);
        const lo = [9, 9, 9],
          hi = [-9, -9, -9];
        let n = 0;
        // Where the edges of the surface cross that height.
        for (const [i, h] of hand)
          if (belongs.get(i) === d)
            for (const j of list[i].near.keys()) {
              if (belongs.get(j) !== d) continue;
              const g = place.get(j),
                s = dot(sub(h, c), L.way),
                t = dot(sub(g, c), L.way);
              if (s > 0 || t <= 0) continue;
              const x = mix(h, g, -s / (t - s));
              n++;
              for (let k = 0; k < 3; k++) (lo[k] = Math.min(lo[k], x[k])), (hi[k] = Math.max(hi[k], x[k]));
            }
        return n > 5 ? [0, 1, 2].map((k) => (k === 1 ? c[1] : (lo[k] + hi[k]) / 2)) : null;
      };
      const second = ring(mm[1]),
        third = ring(mm[2]),
        end = L.tip;
      const along = sub(second, third).map((x) => x / len(sub(second, third)));
      let first;
      if (d === "Thumb") {
        // The saddle joint at the wrist end of the ball of the thumb.
        first = [L.a[0] * 0.55, mm[0], side === "Left" ? 0.021 : 0.022];
      } else {
        // The knuckle: on in the line of the finger, a little nearer the back.
        first = second.map((x, k) => x + (along[k] * (mm[0] - second[1])) / along[1]);
        const middle = ring(mm[0] + 0.02);
        if (middle) first = mix(first, [middle[0], first[1], middle[2]], 0.5);
        first[2] = across[d] - (side === "Right" ? 0.001 : 0);
      }
      const tipped = add(end, sub(end, third).map((x) => x / len(sub(end, third))), -0.004);
      joints[d] = [first, second, third, tipped];
      joints[d].forEach((p, i) => moved.push({ name: side + "Hand" + d + (i + 1), p: back(p), id: id(d + (i + 1)) }));
    }
    // Holds. Along a finger the skin passes from bone to bone round each joint;
    // the palm gives way to the fingers between the knuckles and the webs.
    const chain = (d, h) => {
      const j = joints[d];
      let best = [9, 0];
      let run = 0;
      const at = [0];
      for (let k = 0; k < 3; k++) {
        const s = sub(j[k + 1], j[k]),
          l = len(s),
          t = dot(sub(h, j[k]), s) / l,
          c = Math.max(k ? 0 : -0.05, Math.min(k === 2 ? 0.05 : l, t)),
          off = len(sub(h, add(j[k], s, c / l)));
        if (off < best[0]) best = [off, run + c];
        at.push((run += l));
      }
      return { off: best[0], t: best[1], at };
    };
    const weight = new Map();
    for (const [i, h] of hand) {
      const w = {};
      const d = belongs.get(i);
      const q = list[i];
      // Only the hand: the forearm keeps what it has.
      const arm = q.w.reduce((s, x, b) => s + (b === palm || names[b].startsWith(side + "Hand") ? 0 : x), 0);
      const split = (d, share) => {
        const c = chain(d, h),
          wide = d === "Thumb" ? [0.02, 0.011, 0.008] : [0.013, 0.0075, 0.006];
        const free = d === "Thumb" ? step(c.t, -0.012, 0.03) * (1 - step(c.off, 0.02, 0.036)) : step(c.t, -0.008, 0.024);
        const b2 = step(c.t, c.at[1] - wide[1], c.at[1] + wide[1]),
          b3 = step(c.t, c.at[2] - wide[2], c.at[2] + wide[2]);
        const g = share * free;
        w[id(d + "1")] = (w[id(d + "1")] || 0) + g * (1 - b2);
        w[id(d + "2")] = (w[id(d + "2")] || 0) + g * b2 * (1 - b3);
        w[id(d + "3")] = (w[id(d + "3")] || 0) + g * b2 * b3;
      };
      if (d) {
        const mine = chain(d, h);
        const loose = d === "Thumb" ? 0 : 1 - step(mine.t, 0.012, 0.03);
        if (loose > 0 && d !== "Thumb") {
          // Between the knuckles two neighbours share the skin.
          const all = digits.slice(0, 4).map((n) => [n, Math.exp(-((chain(n, h).off / 0.009) ** 2))]),
            sum = all.reduce((s, x) => s + x[1], 0) || 1;
          for (const [n, x] of all) split(n, (loose * x) / sum + (n === d ? 1 - loose : 0));
        } else split(d, 1);
      }
      // The ball of the thumb goes with it, wherever the way along the skin led.
      if (d !== "Thumb") {
        const c = chain("Thumb", h);
        const k = step(c.t, 0, 0.03) * (1 - step(c.off, 0.014, 0.032)) * (1 - step(c.t, 0.05, 0.075)) * (1 - step(h[1], 0.07, 0.095));
        if (k > 0) {
          for (const b in w) w[b] *= 1 - k;
          w[id("Thumb1")] = (w[id("Thumb1")] || 0) + k;
        }
      }
      const sum = Object.values(w).reduce((a, b) => a + b, 0);
      weight.set(i, { arm, w, rest: Math.max(0, 1 - sum) });
    }
    for (const [i, { arm, w, rest }] of weight) {
      const q = list[i],
        next = q.w.map((x, b) => (names[b].startsWith(side + "Hand") ? 0 : x));
      const k = 1 - arm;
      next[palm] += k * rest;
      for (const b in w) next[b] += k * w[b];
      q.w = next;
    }
    // Evened out over a few millimetres of skin, never from finger to finger.
    for (let round = 0; round < 6; round++) {
      const next = hand.map(([i]) => {
        const q = list[i],
          d = belongs.get(i),
          m = new Float64Array(names.length);
        let sum = 0;
        for (const [j, l] of q.near) {
          if (!place.has(j)) continue;
          const other = belongs.get(j);
          if (other !== d && chain(d || "Middle", place.get(i)).t > 0.022) continue;
          const k = 1 / Math.max(0.002, l);
          sum += k;
          for (let b = 0; b < names.length; b++) m[b] += k * list[j].w[b];
        }
        return sum ? q.w.map((x, b) => x + 0.35 * (m[b] / sum - x)) : q.w;
      });
      hand.forEach(([i], n) => (list[i].w = next[n]));
    }
  }
  return moved;
}

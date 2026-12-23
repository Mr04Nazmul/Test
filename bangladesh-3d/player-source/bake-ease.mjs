// The last step of bake-joints.mjs. How much each bone holds each point is a
// guess as long as nobody looks what becomes of it. Here the skin is laid over
// ninety poses the player really gets into, squatting, rowing, falling, swimming,
// and wherever two neighbours are pulled apart the holds are shifted a little,
// again and again, until the pull is spread over the whole of the crotch, the
// armpit or the shoulder instead of opening one seam.
import fs from "node:fs";
const BODY = /^(Hips|Spine\d?|Neck|(Left|Right)(Shoulder|Arm|ForeArm|UpLeg|Leg))$/;

export function readPoses(file, names, parents) {
  const { names: own, poses } = JSON.parse(fs.readFileSync(file));
  if (own.join() !== names.join()) throw Error("the poses are of another skeleton");
  return poses.map((rows) => {
    const q = new Float64Array(names.length * 4),
      m = new Float64Array(names.length * 12);
    rows.forEach((r, j) => {
      let [x, y, z, w] = r.slice(0, 4).map((v) => v / 1e4);
      const l = Math.hypot(x, y, z, w),
        u = parents[j];
      let s = 1 / l;
      if (u >= 0 && x * q[4 * u] + y * q[4 * u + 1] + z * q[4 * u + 2] + w * q[4 * u + 3] < 0) s = -s;
      (x *= s), (y *= s), (z *= s), (w *= s);
      q.set([x, y, z, w], 4 * j);
      m.set([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), r[4] / 1e4, 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), r[5] / 1e4, 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), r[6] / 1e4], 12 * j);
    });
    return { q, m };
  });
}

// list: {p, near: Map(neighbour -> distance), top: [[bone, hold], ...], centre}
export function ease(list, names, poses, { rounds = 120, rate = 0.006, keep = 6, loyal = 0.02, even = 0.0006, cands = 8, press = 0.2, gentle = () => 1, seed = 1 } = {}) {
  const body = names.map((n) => BODY.test(n)),
    n = list.length;
  // Points of the trunk and the large limbs; hands, feet and face stay as they are.
  const ways = list.map((q) => gentle(q.p)),
    free = list.map((q, i) => ways[i] > 0 && q.top.every(([b, w]) => body[b] || w < 0.004));
  // Which bones may have a say: those that hold the point or skin close by.
  const say = list.map((q, i) => {
    if (!free[i]) return q.top.map(([b]) => b);
    const m = new Map(q.top.map(([b, w]) => [b, w + 1]));
    let ring = [i];
    const seen = new Set(ring);
    for (let r = 0; r < 4; r++) {
      const next = [];
      for (const a of ring) for (const b of list[a].near.keys()) if (!seen.has(b)) seen.add(b), next.push(b);
      ring = next;
      for (const a of ring) for (const [b, w] of list[a].top) if (body[b]) m.set(b, Math.max(m.get(b) || 0, w * 0.8 ** r));
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, keep < cands ? cands : keep).map(([b]) => b);
  });
  const K = Math.max(...say.map((s) => s.length)),
    W = new Float64Array(n * K),
    J = new Int32Array(n * K).fill(-1);
  say.forEach((s, i) => s.forEach((b, k) => ((J[K * i + k] = b), (W[K * i + k] = (list[i].top.find((t) => t[0] === b) || [0, 0])[1]))));
  const W0 = W.slice(),
    M1 = new Float64Array(n * K),
    M2 = new Float64Array(n * K),
    G = new Float64Array(n * K);
  // Only edges that touch a free point matter.
  const E = [],
    R = [];
  list.forEach((q, i) => {
    // The cloth as it lies now, not as it was before it was mended.
    for (const j of q.near.keys()) if (i < j && (free[i] || free[j])) E.push(i, j), R.push(Math.max(1e-4, Math.hypot(...q.p.map((x, k) => x - list[j].p[k]))));
  });
  const used = new Uint8Array(n);
  for (const i of E) used[i] = 1;
  const match = new Int32Array((E.length / 2) * K * 2).fill(-1);
  for (let e = 0; e < R.length; e++)
    for (const [x, y, o] of [[E[2 * e], E[2 * e + 1], 0], [E[2 * e + 1], E[2 * e], K]])
      for (let k = 0; k < K; k++) {
        const b = J[K * x + k];
        if (b >= 0) for (let l = 0; l < K; l++) if (J[K * y + l] === b) match[2 * K * e + o + k] = l;
      }
  const X = new Float64Array(3 * n),
    D = new Float64Array(3 * n),
    H = [0, 0, 0];
  const turn = (a, b, c, d, x, y, z) => {
    const s = 1 / (Math.sqrt(a * a + b * b + c * c + d * d) || 1);
    (a *= s), (b *= s), (c *= s), (d *= s);
    const tx = 2 * (b * z - c * y),
      ty = 2 * (c * x - a * z),
      tz = 2 * (a * y - b * x);
    H[0] = x + d * tx + b * tz - c * ty;
    H[1] = y + d * ty + c * tx - a * tz;
    H[2] = z + d * tz + a * ty - b * tx;
  };
  let random = seed;
  const next = () => (random = (random * 16807) % 2147483647) / 2147483647;
  const first = [],
    last = [];
  for (let t = 1; t <= rounds; t++) {
    G.fill(0);
    let energy = 0;
    const some = t === 1 || t === rounds ? poses.map((_, i) => i) : Array.from({ length: 24 }, () => Math.floor(next() * poses.length));
    for (const s of some) {
      const { q, m } = poses[s];
      for (let i = 0; i < n; i++) {
        if (!used[i]) continue;
        const c = list[i].centre || list[i].p,
          p = list[i].p;
        let x = 0,
          y = 0,
          z = 0,
          a = 0,
          b = 0,
          d = 0,
          w = 0;
        for (let k = 0; k < K; k++) {
          const g = W[K * i + k],
            j = J[K * i + k];
          if (!g) continue;
          const o = 12 * j;
          x += g * (m[o] * c[0] + m[o + 1] * c[1] + m[o + 2] * c[2] + m[o + 3]);
          y += g * (m[o + 4] * c[0] + m[o + 5] * c[1] + m[o + 6] * c[2] + m[o + 7]);
          z += g * (m[o + 8] * c[0] + m[o + 9] * c[1] + m[o + 10] * c[2] + m[o + 11]);
          (a += g * q[4 * j]), (b += g * q[4 * j + 1]), (d += g * q[4 * j + 2]), (w += g * q[4 * j + 3]);
        }
        turn(a, b, d, w, p[0] - c[0], p[1] - c[1], p[2] - c[2]);
        (X[3 * i] = x + H[0]), (X[3 * i + 1] = y + H[1]), (X[3 * i + 2] = z + H[2]);
      }
      D.fill(0);
      for (let e = 0; e < R.length; e++) {
        const i = 3 * E[2 * e],
          j = 3 * E[2 * e + 1],
          dx = X[i] - X[j],
          dy = X[i + 1] - X[j + 1],
          dz = X[i + 2] - X[j + 2],
          d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9,
          r = R[e];
        // Pulled apart counts, more the worse it is; pressed together a little.
        const u = (d - r) / (r + 0.006);
        const pull = u > 0 ? u + 1.5 * u * u * u : press * u;
        energy += u > 0 ? (u * u) / 2 + 0.375 * u ** 4 : 0.5 * press * u * u;
        const f = pull / d;
        (D[i] += f * dx), (D[i + 1] += f * dy), (D[i + 2] += f * dz);
        (D[j] -= f * dx), (D[j + 1] -= f * dy), (D[j + 2] -= f * dz);
      }
      for (let i = 0; i < n; i++) {
        if (!used[i] || !free[i]) continue;
        const gx = D[3 * i],
          gy = D[3 * i + 1],
          gz = D[3 * i + 2];
        if (!gx && !gy && !gz) continue;
        const c = list[i].centre || list[i].p,
          p = list[i].p;
        let a = 0,
          b = 0,
          d = 0,
          w = 0;
        for (let k = 0; k < K; k++) {
          const g = W[K * i + k],
            j = J[K * i + k];
          if (g) (a += g * q[4 * j]), (b += g * q[4 * j + 1]), (d += g * q[4 * j + 2]), (w += g * q[4 * j + 3]);
        }
        const rx = p[0] - c[0],
          ry = p[1] - c[1],
          rz = p[2] - c[2];
        turn(a, b, d, w, rx, ry, rz);
        const h0 = H[0],
          h1 = H[1],
          h2 = H[2];
        for (let k = 0; k < K; k++) {
          const j = J[K * i + k];
          if (j < 0) continue;
          const o = 12 * j;
          let v = gx * (m[o] * c[0] + m[o + 1] * c[1] + m[o + 2] * c[2] + m[o + 3]) + gy * (m[o + 4] * c[0] + m[o + 5] * c[1] + m[o + 6] * c[2] + m[o + 7]) + gz * (m[o + 8] * c[0] + m[o + 9] * c[1] + m[o + 10] * c[2] + m[o + 11]);
          turn(a + 0.02 * q[4 * j], b + 0.02 * q[4 * j + 1], d + 0.02 * q[4 * j + 2], w + 0.02 * q[4 * j + 3], rx, ry, rz);
          v += (gx * (H[0] - h0) + gy * (H[1] - h1) + gz * (H[2] - h2)) / 0.02;
          G[K * i + k] += v / some.length;
        }
      }
    }
    (t === 1 ? first : last).push(energy / some.length);
    // Neighbours are held alike.
    for (let e = 0; e < R.length; e++) {
      const i = K * E[2 * e],
        j = K * E[2 * e + 1],
        f = even / (R[e] + 0.004);
      for (let k = 0; k < K; k++) {
        const l = match[2 * K * e + k],
          g = match[2 * K * e + K + k];
        G[i + k] += f * (W[i + k] - (l < 0 ? 0 : W[j + l]));
        G[j + k] += f * (W[j + k] - (g < 0 ? 0 : W[i + g]));
      }
    }
    const pace = rate * (t < rounds * 0.6 ? 1 : 1 - (0.85 * (t - rounds * 0.6)) / (rounds * 0.4));
    for (let i = 0; i < n; i++) {
      if (!free[i] || !used[i]) continue;
      // Only what does not change the sum.
      let mean = 0,
        num = 0;
      for (let k = 0; k < K; k++) if (J[K * i + k] >= 0) (G[K * i + k] += loyal * (W[K * i + k] - W0[K * i + k])), (mean += G[K * i + k]), num++;
      mean /= num;
      let sum = 0;
      for (let k = 0; k < K; k++) {
        const o = K * i + k;
        if (J[o] < 0) continue;
        const g = G[o] - mean;
        M1[o] = 0.9 * M1[o] + 0.1 * g;
        M2[o] = 0.99 * M2[o] + 0.01 * g * g;
        W[o] = Math.max(0, W[o] - (pace * ways[i] * (M1[o] / (1 - 0.9 ** t))) / (Math.sqrt(M2[o] / (1 - 0.99 ** t)) + 0.02));
        sum += W[o];
      }
      for (let k = 0; k < K; k++) W[K * i + k] /= sum || 1;
    }
  }
  list.forEach((q, i) => {
    if (!free[i]) return;
    q.w.fill(0);
    for (let k = 0; k < K; k++) if (J[K * i + k] >= 0) q.w[J[K * i + k]] = W[K * i + k];
  });
  return { free: free.filter(Boolean).length, before: first[0], after: last.at(-1) };
}

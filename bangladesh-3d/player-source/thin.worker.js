// Makes thinner weaves of a figure or a machine, away from the game itself
// (efficiency.js): the same corners, fewer faces between them.
import { MeshoptSimplifier as S } from 'meshoptimizer'
onmessage = async ({ data: { key, at, ix, share, error } }) => {
  await S.ready
  const small = (a) => at.length / 3 < 65536 ? new Uint16Array(a) : a
  const list = share.map((s, i) => {
    try {
      const want = Math.floor(ix.length * s / 3) * 3
      // Along the seams of its picture first: going across them tears the cloth
      // (a face with one corner in the shirt and one in the hair).
      let out = S.simplify(ix, at, 3, want, error[i], [])[0]
      if (out.length > want * 1.35) out = S.simplify(ix, at, 3, want, error[i], ['Permissive'])[0]
      // Seen so small that only its outline counts.
      if (i && out.length > want * 1.7) out = S.simplifySloppy(ix, at, 3, null, want, .04)[0]
      return small(out)
    } catch (e) { console.warn(e); return null }
  })
  postMessage({ key, list }, list.filter(Boolean).map((a) => a.buffer))
}

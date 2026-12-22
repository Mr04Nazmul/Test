// Brings the view round to `to` (radians): it starts gently, never whips past
// `most` radians a second, and settles without swinging over.
export function swing() {
  let v = 0;
  return (s, to, dt, rate = 3, most = 4) => {
    const e = Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw)),
      want = Math.max(-most, Math.min(most, e * rate));
    v += (want - v) * (1 - Math.exp(-4 * rate * dt));
    s.yaw += v * dt;
  };
}

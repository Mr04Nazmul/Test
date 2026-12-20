const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const deltaAngle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const radians = (d) => d * Math.PI / 180;

// Seed each resident independently. Profiles change posture and timing, not walking speed.
function hash(key) {
  let n = 2166136261;
  for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
}
const styles = [
  { name: "even", speed: .94, sway: .009, tilt: .008, period: 7.6 },
  { name: "left-weight", speed: 1.04, sway: .017, tilt: -.021, period: 8.4 },
  { name: "right-weight", speed: .88, sway: .014, tilt: .019, period: 10.3 },
  { name: "at-ease", speed: 1.10, sway: .013, tilt: -.011, period: 6.8 },
  { name: "watchful", speed: .98, sway: .006, tilt: .004, period: 11.6 },
];
export function idleProfile(id, slot, police = false) {
  const seed = hash(id), r = seed / 4294967296;
  const profile = styles[police && slot % 2 === 0 ? 4 : slot % styles.length];
  return Object.freeze({ ...profile, phase: r * 12, speed: profile.speed * (.97 + .06 * r), notice: .22 + r * .43, limit: radians(police ? 59 : 53) });
}

export function makeLook() {
  return { yaw: 0, pitch: 0, waited: 0, held: 0, blocked: false, target: null };
}

// Forward is +Z (the asset offset is separate). An inactive target returns exactly to forward.
export function updateLook(look, profile, dt, yaw, eye, candidate) {
  const keep = candidate && candidate.visible && candidate.position;
  const pos = keep ? candidate.position : null;
  let desiredYaw = 0, desiredPitch = 0;
  if (!pos || (candidate.key ?? null) !== look.target) {
    look.target = pos ? candidate.key ?? null : null;
    look.waited = look.held = 0;
    look.blocked = false;
  }
  if (pos) {
    const x = pos.x - eye.x, z = pos.z - eye.z, distance = Math.hypot(x, z);
    const angle = deltaAngle(Math.atan2(x, z), yaw);
    const relevant = distance > .1 && distance <= (candidate.range || 4.8) && (candidate.explicit || Math.abs(angle) < profile.limit + .16);
    if (relevant) {
      look.waited += dt;
      if (look.waited >= (candidate.explicit ? .07 : profile.notice) && !look.blocked) {
        look.held += dt;
        // Street crossings earn a brief glance, not permanent tailing.
        if (!candidate.explicit && look.held > 1.4 + profile.notice) look.blocked = true;
        else {
          desiredYaw = clamp(angle, -profile.limit, profile.limit);
          desiredPitch = clamp(-Math.atan2(pos.y - eye.y, distance), radians(-21), radians(19));
        }
      }
    } else {
      look.waited = look.held = 0;
      look.blocked = false;
    }
  }
  const damp = 1 - Math.exp(-dt * (pos ? 9 : 6));
  look.yaw += (desiredYaw - look.yaw) * damp;
  look.pitch += (desiredPitch - look.pitch) * damp;
  if (Math.abs(look.yaw) < .0001) look.yaw = 0;
  if (Math.abs(look.pitch) < .0001) look.pitch = 0;
  return look;
}

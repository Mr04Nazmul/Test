// Puts the figure into a pose described in the frame of what he is getting into.
//
// Places are [u, up, forward] in metres: u is measured away from the middle of
// the vehicle on the side he is on, so one description serves both sides.
// Turns are degrees towards the vehicle.
import * as T from "three";
import { solve } from "../player/pose.js";
import { neutral, posture } from "./mount.js";
const V = T.Vector3,
  Q = T.Quaternion,
  rad = Math.PI / 180;
const trunk = ["Pelvis", "Spine", "Chest", "UpperChest", "Neck", "Head"];

export function createFigure(man) {
  const { bones, root } = man,
    straight = neutral(root, bones),
    upright = Object.fromEntries([...trunk, "FootL", "FootR"].map((n) => [n, straight(n)]));
  const limbs = ["L", "R"].flatMap((n) => ["Arm", "Forearm", "Hand", "Thigh", "Shin", "Foot"].map((b) => b + n));
  const saved = [...trunk, ...limbs].map((n) => [bones[n], new Q()]);
  let applied = false;
  return {
    restore() {
      if (applied) for (const [b, q] of saved) b.quaternion.copy(q);
      applied = false;
    },
    // Where he stands now, seen from the vehicle: a movement begins from there.
    stance(s, inside, yaw, k) {
      const own = man.rge?.group.visible ? man.rge.bones : null,
        here = inside(s.p);
      const turned = (a) => (-k * Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw))) / rad;
      const foot = (side, u) => {
        const p = own ? inside(own[side + "Foot"].getWorldPosition(new V())) : s.swim ? inside(bones["Foot" + side[0]].getWorldPosition(new V())) : here.clone().add(new V(k * u, 0.1, 0));
        let face = turned(s.angle);
        if (own) {
          const toe = own[side + "ToeBase"].getWorldPosition(new V()).sub(own[side + "Foot"].getWorldPosition(new V()));
          face = turned(Math.atan2(toe.x, toe.z));
        }
        return { at: [p.x * k, p.y, p.z], face };
      };
      const hip = own ? inside(own.Hips.getWorldPosition(new V())) : s.swim ? inside(bones.Pelvis.getWorldPosition(new V())) : here.clone().add(new V(0, 0.9, 0));
      return {
        hips: [hip.x * k, hip.y - 0.02, hip.z],
        turn: turned(s.angle),
        inner: foot(k > 0 ? "Right" : "Left", -0.1),
        outer: foot(k > 0 ? "Left" : "Right", 0.1),
      };
    },
    // `frame` turns the vehicle's directions into the world's, `at` its places.
    // feet and hands: {inner, outer}. A foot is {at, pitch, face, knee, high}
    // (high: the knee points up rather than forward), a hand
    // {grip, w, out}: what it holds, how firmly, and how far the arm is held
    // away from hanging down. `blend` keeps some of the pose he already had.
    pose(s, { k, frame, at, body, hips, pelvis, chest, look, feet, hands, blend = 1 }) {
      for (const [b, q] of saved) q.copy(b.quaternion);
      applied = true;
      const was = blend < 1 && { q: root.quaternion.clone(), hips: bones.Pelvis.getWorldPosition(new V()) };
      const world = (q) => frame.clone().multiply(q);
      root.quaternion.copy(body);
      root.updateMatrixWorld(true);
      const low = posture(k, pelvis),
        high = posture(k, chest),
        head = posture(k, look);
      const parts = [low, low.clone().slerp(high, 0.36), low.clone().slerp(high, 0.72), high, high.clone().slerp(head, 0.5), head];
      trunk.forEach((n, i) => {
        const b = bones[n];
        b.quaternion.copy(b.parent.getWorldQuaternion(new Q()).invert().multiply(world(parts[i]).multiply(upright[n])));
        b.updateMatrixWorld(true);
      });
      root.position.add(at(...hips).sub(bones.Pelvis.getWorldPosition(new V())));
      root.updateMatrixWorld(true);
      s.grips = {};
      s.poles = {};
      s.elbows = {};
      const facing = world(high);
      const report = { hand: 0, foot: 0 };
      for (const a of [1, -1]) {
        const n = a > 0 ? "L" : "R",
          which = a === k ? "outer" : "inner";
        const hand = hands[which],
          foot = feet[which];
        const shoulder = bones["Arm" + n].getWorldPosition(new V()),
          w = hand.grip ? hand.w : 0;
        const hang = shoulder.clone().add(new V(a * (0.07 + (hand.out?.[0] || 0)), -0.47 + (hand.out?.[1] || 0), 0.09 + (hand.out?.[2] || 0)).applyQuaternion(world(low.clone().slerp(high, 0.4))));
        const goal = hang.clone();
        s.grips[n] = {
          point: hand.grip ? hand.grip.point : hang,
          fingers: hand.grip ? hand.grip.fingers : new V(0, -1, 0),
          palm: hand.grip ? hand.grip.palm : new V(-a, 0, 0),
          w,
          curl: hand.grip?.curl ?? 1,
          solid: hand.grip?.solid,
          free: { fingers: new V(a * 0.06, -1, 0.2).applyQuaternion(facing), palm: new V(-a, -0.1, -0.2).applyQuaternion(facing) },
        };
        if (hand.grip) goal.lerp(hand.grip.point, w).addScaledVector(new V(0, 1, 0), 0.07 * Math.sin(Math.PI * w));
        s.elbows[n] = new V(a * 0.55, -0.1, -1).lerp(new V(a * 0.75, -1, -0.45), w).applyQuaternion(facing);
        solve(bones["Arm" + n], bones["Forearm" + n], bones["Hand" + n], goal, s.elbows[n].clone());
        const ankle = bones["Foot" + n],
          spot = at(...foot.at),
          way = posture(k, [foot.face * 0.6 + pelvis[0] * 0.4, 0, 0]);
        s.poles[n] = new V(...(foot.knee ? [-k * foot.knee[0], foot.knee[1], foot.knee[2]] : [a * 0.12, 0.2 + (foot.high || 0), 1])).applyQuaternion(world(foot.knee ? new Q() : way));
        report.foot = Math.max(report.foot, bones["Thigh" + n].getWorldPosition(new V()).distanceTo(spot));
        solve(bones["Thigh" + n], bones["Shin" + n], ankle, spot, s.poles[n].clone());
        ankle.quaternion.copy(
          ankle.parent.getWorldQuaternion(new Q()).invert().multiply(world(posture(k, [foot.face, foot.pitch, 0])).multiply(upright["Foot" + n])),
        );
      }
      if (was) {
        const now = bones.Pelvis.getWorldPosition(new V());
        for (const [b, q] of saved) b.quaternion.slerp(q, 1 - blend);
        root.quaternion.slerp(was.q, 1 - blend);
        root.updateMatrixWorld(true);
        root.position.add(was.hips.lerp(now, blend).sub(bones.Pelvis.getWorldPosition(new V())));
      }
      root.updateMatrixWorld(true);
      return report;
    },
  };
}
